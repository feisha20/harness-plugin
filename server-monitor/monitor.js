import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  evaluateHealth,
  mergeDockerStats,
  parseDockerDfOutput,
  parseDockerInspectSummary,
  parseProbeOutput,
} from './parsers.js';
import {
  validateContainerId,
  validateHost,
  validatePort,
  validatePrivateKeyPath,
  validateUsername,
} from './store.js';

const execFileAsync = promisify(execFile);

const SNAPSHOT_TTL_MS = 5000;
const DOCKER_DF_TTL_MS = 5 * 60 * 1000;
const MAX_HISTORY_POINTS = 60;
const MAX_LOG_BYTES = 200 * 1024;
const ALLOWED_CONTAINER_ACTIONS = new Set(['restart', 'start', 'stop']);

function sanitizeErrorMessage(rawMessage, secrets = []) {
  let msg = String(rawMessage || '未知错误').trim();
  for (const secret of secrets) {
    if (secret && typeof secret === 'string' && secret.length >= 2) {
      msg = msg.split(secret).join('***');
    }
  }
  return msg.split(/\r?\n/).slice(0, 4).join(' | ').slice(0, 400);
}

function wrapDockerCommand(wrapperArgs, directCmd, { preferReadOnly = false } = {}) {
  const wrapperExec = `sudo -n /usr/local/bin/docker-readonly ${wrapperArgs}`;
  if (preferReadOnly) {
    return `if [ -x /usr/local/bin/docker-readonly ]; then ${wrapperExec}; elif command -v docker >/dev/null 2>&1; then ${directCmd}; else echo "docker command not found"; fi`;
  }
  return `if [ -x /usr/local/bin/docker-readonly ] && [ ! -w /var/run/docker.sock ]; then ${wrapperExec}; elif command -v docker >/dev/null 2>&1; then ${directCmd}; else echo "docker command not found"; fi`;
}

function buildProbeCommand({ needCpuSleep, readOnly = false }) {
  const cpuStatSnippet = needCpuSleep
    ? 'head -n 1 /proc/stat; sleep 0.25; head -n 1 /proc/stat'
    : 'head -n 1 /proc/stat';
  const dockerPsCmd = wrapDockerCommand(
    'ps 2>&1',
    'docker ps -a --no-trunc --format "{{json .}}" 2>&1',
    { preferReadOnly: readOnly },
  );
  const dockerInfoCmd = wrapDockerCommand(
    'info 2>/dev/null || true',
    'docker info --format "{{json .}}" 2>/dev/null || true',
    { preferReadOnly: readOnly },
  );
  return [
    'LC_ALL=C sh -c \'',
    'echo ===META===;',
    'hostname 2>/dev/null; uname -sr 2>/dev/null; (. /etc/os-release 2>/dev/null && printf "%s\\n" "$PRETTY_NAME") || echo Linux; cat /proc/uptime 2>/dev/null;',
    'echo ===CPU===;',
    'nproc 2>/dev/null || grep -c "^processor" /proc/cpuinfo 2>/dev/null; grep -m1 "model name" /proc/cpuinfo 2>/dev/null || true; cat /proc/loadavg 2>/dev/null;',
    `${cpuStatSnippet};`,
    'echo ===MEM===;',
    'grep -E "^(MemTotal|MemFree|MemAvailable|Buffers|Cached|SwapTotal|SwapFree):" /proc/meminfo 2>/dev/null || true;',
    'echo ===DISK===;',
    '(df -PTB1 -x tmpfs -x devtmpfs -x overlay -x squashfs -x efivarfs 2>/dev/null || df -PTB1 2>/dev/null);',
    'echo ===DISK_INODE===;',
    '(df -Pi -x tmpfs -x devtmpfs -x overlay -x squashfs -x efivarfs 2>/dev/null || df -Pi 2>/dev/null);',
    'echo ===NET===;',
    'cat /proc/net/dev 2>/dev/null || true;',
    'echo ===PS_CPU===;',
    'ps -eo pid,user,%cpu,%mem,rss,stat,comm --sort=-%cpu 2>/dev/null | head -n 9 || true;',
    'echo ===PS_MEM===;',
    'ps -eo pid,user,%cpu,%mem,rss,stat,comm --sort=-%mem 2>/dev/null | head -n 9 || true;',
    'echo ===DOCKER_PS===;',
    `${dockerPsCmd};`,
    'echo ===DOCKER_INFO===;',
    `${dockerInfoCmd}`,
    '\'',
  ].join(' ');
}

export class ServerMonitorService {
  constructor(store) {
    this.store = store;
    this.askpassPath = path.join(this.store.baseDir, 'ssh-askpass.sh');
    this.snapshotCache = new Map();
    this.inFlightSnapshots = new Map();
    this.probeContextByServer = new Map();
    this.historyByServer = new Map();
    this.dockerDfCache = new Map();
  }

  _ensureAskpass() {
    mkdirSync(this.store.baseDir, { recursive: true });
    const script = '#!/bin/sh\nprintf \'%s\\n\' "$SERVER_MONITOR_SSH_PASS"\n';
    writeFileSync(this.askpassPath, script, { encoding: 'utf8', mode: 0o700 });
    return this.askpassPath;
  }

  _controlSocketPath(server) {
    const hash = crypto
      .createHash('sha256')
      .update(`${server.username}@${server.host}:${server.port || 22}`)
      .digest('hex')
      .slice(0, 12);
    return `/tmp/dsh-sm-${hash}.sock`;
  }

  _buildSshArgs(server, remoteCommand, { controlSocketPath, useControlMaster = true } = {}) {
    const host = validateHost(server.host);
    const username = validateUsername(server.username);
    const port = validatePort(server.port);
    const privateKeyPath = validatePrivateKeyPath(server.privateKeyPath);
    const authType = server.authType === 'key' ? 'key' : 'password';

    const args = [
      '-p',
      String(port),
      '-o',
      'StrictHostKeyChecking=no',
      '-o',
      'UserKnownHostsFile=/dev/null',
      '-o',
      'ConnectTimeout=8',
      '-o',
      'ServerAliveInterval=15',
      '-o',
      'ServerAliveCountMax=2',
      '-o',
      'LogLevel=ERROR',
    ];

    if (useControlMaster && controlSocketPath) {
      args.push(
        '-o',
        'ControlMaster=auto',
        '-o',
        'ControlPersist=120',
        '-o',
        `ControlPath=${controlSocketPath}`,
      );
    }

    if (authType === 'password') {
      args.push(
        '-o',
        'PubkeyAuthentication=no',
        '-o',
        'PreferredAuthentications=password,keyboard-interactive',
        '-o',
        'NumberOfPasswordPrompts=1',
      );
    } else {
      args.push('-o', 'BatchMode=yes');
      if (privateKeyPath) {
        args.push('-i', privateKeyPath);
      }
    }

    args.push(`${username}@${host}`, remoteCommand);
    return args;
  }

  async _runSsh(server, remoteCommand, { timeoutMs = 15000, useControlMaster = true } = {}) {
    const authType = server.authType === 'key' ? 'key' : 'password';
    const sockPath = useControlMaster ? this._controlSocketPath(server) : '';
    const secretsToMask = [server.password, server.passphrase].filter(Boolean);

    const invokeOnce = async () => {
      const env = { ...process.env, LC_ALL: 'C' };
      if (authType === 'password') {
        const askpass = this._ensureAskpass();
        env.SSH_ASKPASS = askpass;
        env.SSH_ASKPASS_REQUIRE = 'force';
        env.DISPLAY = env.DISPLAY || ':0';
        env.SERVER_MONITOR_SSH_PASS = server.password || '';
      }
      const args = this._buildSshArgs(server, remoteCommand, {
        controlSocketPath: sockPath,
        useControlMaster,
      });
      return execFileAsync('/usr/bin/ssh', args, {
        env,
        timeout: timeoutMs,
        maxBuffer: 8 * 1024 * 1024,
        windowsHide: true,
      });
    };

    try {
      const { stdout, stderr } = await invokeOnce();
      return { stdout: stdout || '', stderr: stderr || '' };
    } catch (err) {
      const stderr = String(err?.stderr || err?.message || '');
      const isControlMuxError =
        useControlMaster &&
        sockPath &&
        (err?.code === 255 || /ControlSocket|mux_client|Connection reset|Broken pipe/i.test(stderr)) &&
        !/Permission denied|Authentication failed/i.test(stderr);

      if (isControlMuxError) {
        rmSync(sockPath, { force: true });
        try {
          const { stdout, stderr: retryStderr } = await invokeOnce();
          return { stdout: stdout || '', stderr: retryStderr || '' };
        } catch (retryErr) {
          throw new Error(this._friendlySshError(retryErr, secretsToMask));
        }
      }
      throw new Error(this._friendlySshError(err, secretsToMask));
    }
  }

  _friendlySshError(err, secrets = []) {
    const raw = String(err?.stderr || err?.message || 'SSH 执行失败');
    if (/Permission denied|Authentication failed/i.test(raw)) {
      return 'SSH 认证失败，请检查用户名、密码或私钥配置';
    }
    if (/timed out|Operation timed out|ETIMEDOUT/i.test(raw) || err?.killed) {
      return 'SSH 连接或采集超时，请确认服务器地址与网络连通性';
    }
    if (/Connection refused/i.test(raw)) {
      return '目标服务器拒绝 SSH 连接（端口未监听或防火墙拦截）';
    }
    if (/No route to host|Could not resolve hostname|Network is unreachable/i.test(raw)) {
      return '无法连接到目标服务器（主机不可达或域名解析失败）';
    }
    return sanitizeErrorMessage(raw, secrets);
  }

  async closeControlMaster(server) {
    if (!server?.host || !server?.username) return;
    const sockPath = this._controlSocketPath(server);
    if (!existsSync(sockPath)) return;
    try {
      await execFileAsync(
        '/usr/bin/ssh',
        ['-O', 'exit', '-o', `ControlPath=${sockPath}`, `${server.username}@${server.host}`],
        { timeout: 3000, windowsHide: true },
      );
    } catch {
      // Ignore exit error
    } finally {
      rmSync(sockPath, { force: true });
    }
  }

  async dispose() {
    const state = await this.store.getPublicState().catch(() => ({ servers: [] }));
    await Promise.allSettled((state.servers || []).map((srv) => this.closeControlMaster(srv)));
    rmSync(this.askpassPath, { force: true });
  }

  async testConnection(serverInput) {
    const candidate = {
      id: serverInput?.id || '',
      host: validateHost(serverInput?.host),
      port: validatePort(serverInput?.port),
      username: validateUsername(serverInput?.username || 'root'),
      authType: serverInput?.authType === 'key' ? 'key' : 'password',
      privateKeyPath: validatePrivateKeyPath(serverInput?.privateKeyPath),
      readOnly: serverInput?.readOnly !== undefined ? Boolean(serverInput.readOnly) : true,
      password: String(serverInput?.password || ''),
      passphrase: String(serverInput?.passphrase || ''),
    };
    if (candidate.authType === 'password' && !candidate.password) {
      throw new Error('请填写 SSH 密码后再测试连接');
    }

    const t0 = Date.now();
    const dockerVerCmd = wrapDockerCommand(
      'version 2>/dev/null || echo ""',
      'docker version --format "{{.Server.Version}}" 2>/dev/null || echo ""',
      { preferReadOnly: candidate.readOnly },
    );
    const cmd = `LC_ALL=C sh -c 'hostname 2>/dev/null; (. /etc/os-release 2>/dev/null && printf "%s\\n" "$PRETTY_NAME") || uname -sr; (${dockerVerCmd})'`;
    const { stdout } = await this._runSsh(candidate, cmd, { timeoutMs: 10000, useControlMaster: false });
    const latencyMs = Date.now() - t0;
    const lines = stdout.split(/\r?\n/).map((l) => l.trim());
    return {
      ok: true,
      latencyMs,
      hostname: lines[0] || candidate.host,
      osName: (lines[1] || '').replace(/^"|"$/g, '') || 'Linux',
      dockerVersion: lines[2] || '',
    };
  }

  invalidateServerCache(serverId) {
    this.snapshotCache.delete(serverId);
    this.dockerDfCache.delete(serverId);
  }

  clearServerRuntime(serverId) {
    this.invalidateServerCache(serverId);
    this.probeContextByServer.delete(serverId);
    this.historyByServer.delete(serverId);
  }

  _appendHistory(serverId, snapshot) {
    const list = this.historyByServer.get(serverId) || [];
    const maxDiskPct = snapshot.disks?.length
      ? Math.max(...snapshot.disks.map((d) => d.usedPct || 0))
      : 0;
    const point = {
      ts: snapshot.collectedAt,
      cpuPct: snapshot.cpu?.totalPct ?? 0,
      memPct: snapshot.memory?.usedPct ?? 0,
      swapPct: snapshot.memory?.swapUsedPct ?? 0,
      load1m: snapshot.cpu?.loadAvg?.[0] ?? 0,
      maxDiskPct,
      rxBps: snapshot.network?.totalRxBytesPerSec ?? null,
      txBps: snapshot.network?.totalTxBytesPerSec ?? null,
      runningContainers: snapshot.docker?.summary?.running ?? 0,
      abnormalContainers: snapshot.docker?.summary?.abnormal ?? 0,
    };
    const next = [...list, point].slice(-MAX_HISTORY_POINTS);
    this.historyByServer.set(serverId, next);
    return next;
  }

  async getSnapshot(serverId, { fresh = false, includeStats = true } = {}) {
    const server = await this.store.getServerWithSecrets(serverId);
    const resolvedId = server.id;

    if (!fresh) {
      const cached = this.snapshotCache.get(resolvedId);
      if (cached && Date.now() - cached.cachedAt < SNAPSHOT_TTL_MS) {
        return {
          ...cached.data,
          cached: true,
        };
      }
    }

    const existingPromise = this.inFlightSnapshots.get(resolvedId);
    if (existingPromise) {
      return existingPromise;
    }

    const promise = this._collectSnapshot(server, { includeStats }).finally(() => {
      this.inFlightSnapshots.delete(resolvedId);
    });
    this.inFlightSnapshots.set(resolvedId, promise);
    return promise;
  }

  async _collectSnapshot(server, { includeStats = true } = {}) {
    const t0 = Date.now();
    const prevContext = this.probeContextByServer.get(server.id) || null;
    const prevFreshEnough =
      prevContext?.cpuTicks && Date.now() - prevContext.collectedAtMs < 120 * 1000;
    const readOnly = Boolean(server.readOnly);
    const probeCmd = buildProbeCommand({ needCpuSleep: !prevFreshEnough, readOnly });
    const statsCmd = `LC_ALL=C sh -c '${wrapDockerCommand(
      'stats',
      'docker stats --no-stream --no-trunc --format "{{json .}}"',
      { preferReadOnly: readOnly },
    )}'`;

    const sockPath = this._controlSocketPath(server);
    const isWarmSocket = existsSync(sockPath);

    let probeStdout = '';
    let statsResult = null;

    if (isWarmSocket && includeStats) {
      const [probeSettled, statsSettled] = await Promise.allSettled([
        this._runSsh(server, probeCmd, { timeoutMs: 15000 }),
        this._runSsh(server, statsCmd, { timeoutMs: 10000 }),
      ]);
      if (probeSettled.status === 'rejected') {
        throw probeSettled.reason;
      }
      probeStdout = probeSettled.value.stdout;
      statsResult = statsSettled;
    } else {
      const probeRes = await this._runSsh(server, probeCmd, { timeoutMs: 15000 });
      probeStdout = probeRes.stdout;
    }

    const nowMs = Date.now();
    const parsed = parseProbeOutput(probeStdout, prevContext, nowMs);
    this.probeContextByServer.set(server.id, parsed.probeContext);
    const snapshot = parsed.snapshot;

    if (!isWarmSocket && includeStats && snapshot.docker.available && snapshot.docker.summary.running > 0) {
      try {
        const res = await this._runSsh(server, statsCmd, { timeoutMs: 10000 });
        statsResult = { status: 'fulfilled', value: res };
      } catch (err) {
        statsResult = { status: 'rejected', reason: err };
      }
    }

    if (statsResult) {
      if (statsResult.status === 'fulfilled') {
        const merged = mergeDockerStats(snapshot.docker.containers, statsResult.value.stdout);
        snapshot.docker.containers = merged.containers;
        snapshot.docker.summary = merged.summary;
      } else if (snapshot.docker.available && snapshot.docker.summary.running > 0) {
        snapshot.docker.statsWarning = `实时容器资源统计获取超时或失败（${statsResult.reason?.message || '未知错误'}），当前仅展示容器基础状态`;
      }
    }

    const health = evaluateHealth(snapshot, this.store.state.thresholds);
    const history = this._appendHistory(server.id, snapshot);
    const latencyMs = Date.now() - t0;

    const payload = {
      server: {
        id: server.id,
        name: server.name,
        host: server.host,
        port: server.port,
        username: server.username,
        readOnly,
      },
      latencyMs,
      cached: false,
      ...snapshot,
      health,
      history,
    };

    this.snapshotCache.set(server.id, {
      cachedAt: Date.now(),
      data: payload,
    });

    this.store
      .updateServerMeta(server.id, {
        hostname: snapshot.meta.hostname,
        osName: snapshot.meta.osName,
        dockerVersion: snapshot.docker.info?.serverVersion || '',
        lastTestedAt: snapshot.collectedAt,
        lastTestOk: true,
        lastTestMessage: `采集成功 (${latencyMs}ms)`,
      })
      .catch(() => {});

    return payload;
  }

  async getDockerDiskUsage(serverId, { fresh = false } = {}) {
    const server = await this.store.getServerWithSecrets(serverId);
    if (!fresh) {
      const cached = this.dockerDfCache.get(server.id);
      if (cached && Date.now() - cached.cachedAt < DOCKER_DF_TTL_MS) {
        return { ...cached.data, cached: true };
      }
    }

    const dfCmd = `LC_ALL=C sh -c '${wrapDockerCommand(
      'df',
      'docker system df --format "{{json .}}"',
      { preferReadOnly: Boolean(server.readOnly) },
    )}'`;
    const { stdout } = await this._runSsh(server, dfCmd, { timeoutMs: 20000 });
    const items = parseDockerDfOutput(stdout);
    const data = {
      serverId: server.id,
      collectedAt: new Date().toISOString(),
      items,
      cached: false,
    };
    this.dockerDfCache.set(server.id, { cachedAt: Date.now(), data });
    return data;
  }

  async getContainerLogs(serverId, containerId, { tail = 120, timestamps = true } = {}) {
    const server = await this.store.getServerWithSecrets(serverId);
    const safeId = validateContainerId(containerId);
    const safeTail = Math.max(10, Math.min(500, Math.round(Number(tail) || 120)));
    const tsFlag = timestamps ? '-t' : '';
    const cmd = `LC_ALL=C sh -c '${wrapDockerCommand(
      `logs ${safeId} ${safeTail}`,
      `docker logs --tail ${safeTail} ${tsFlag} ${safeId} 2>&1`,
      { preferReadOnly: Boolean(server.readOnly) },
    )}'`;
    const { stdout } = await this._runSsh(server, cmd, { timeoutMs: 12000 });
    const buf = Buffer.from(stdout, 'utf8');
    const truncated = buf.length > MAX_LOG_BYTES;
    const text = truncated ? buf.subarray(buf.length - MAX_LOG_BYTES).toString('utf8') : stdout;
    return {
      serverId: server.id,
      containerId: safeId,
      tail: safeTail,
      truncated,
      logs: text,
      fetchedAt: new Date().toISOString(),
    };
  }

  async inspectContainer(serverId, containerId) {
    const server = await this.store.getServerWithSecrets(serverId);
    const safeId = validateContainerId(containerId);
    const cmd = `LC_ALL=C sh -c '${wrapDockerCommand(
      `inspect ${safeId}`,
      `docker inspect ${safeId}`,
      { preferReadOnly: Boolean(server.readOnly) },
    )}'`;
    const { stdout } = await this._runSsh(server, cmd, {
      timeoutMs: 10000,
    });
    return {
      serverId: server.id,
      container: parseDockerInspectSummary(stdout),
      fetchedAt: new Date().toISOString(),
    };
  }

  async containerAction(serverId, containerId, action) {
    if (!ALLOWED_CONTAINER_ACTIONS.has(action)) {
      throw new Error(`不支持的容器操作: ${action}`);
    }
    const server = await this.store.getServerWithSecrets(serverId);
    if (server.readOnly) {
      throw new Error('当前服务器已启用纯只读观测模式，禁止执行容器重启或启停操作');
    }
    const safeId = validateContainerId(containerId);
    await this._runSsh(server, `LC_ALL=C docker ${action} ${safeId}`, { timeoutMs: 30000 });
    this.invalidateServerCache(server.id);
    return {
      ok: true,
      serverId: server.id,
      containerId: safeId,
      action,
      executedAt: new Date().toISOString(),
    };
  }
}
