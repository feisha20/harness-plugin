import crypto from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CREDENTIAL_KEY = 'server-monitor/servers';

export const DEFAULT_THRESHOLDS = {
  cpuWarn: 75,
  cpuCrit: 90,
  memWarn: 80,
  memCrit: 92,
  swapWarn: 80,
  swapCrit: 95,
  diskWarn: 75,
  diskCrit: 90,
};

export const ALLOWED_POLL_INTERVALS = [0, 10, 15, 30, 60];

function writeJsonAtomic(filePath, data, mode) {
  const dir = path.dirname(filePath);
  mkdirSync(dir, { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, JSON.stringify(data, null, 2), mode ? { encoding: 'utf8', mode } : 'utf8');
  renameSync(tmp, filePath);
}

export function validateHost(raw) {
  const host = String(raw || '').trim();
  if (!host) throw new Error('服务器地址不能为空');
  if (host.startsWith('-')) throw new Error('服务器地址不能以 "-" 开头');
  if (!/^[a-zA-Z0-9._:-]+$/.test(host)) {
    throw new Error('服务器地址格式无效，仅允许字母、数字、点、横线、下划线和冒号');
  }
  return host;
}

export function validateUsername(raw) {
  const username = String(raw || '').trim();
  if (!username) throw new Error('SSH 用户名不能为空');
  if (username.startsWith('-')) throw new Error('SSH 用户名不能以 "-" 开头');
  if (!/^[a-zA-Z0-9._-]+$/.test(username)) {
    throw new Error('SSH 用户名格式无效');
  }
  return username;
}

export function validatePort(raw) {
  if (raw === undefined || raw === null || raw === '') return 22;
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 1 || num > 65535) {
    throw new Error('SSH 端口必须为 1 到 65535 之间的整数');
  }
  return num;
}

export function validatePrivateKeyPath(raw) {
  if (raw === undefined || raw === null) return '';
  const val = String(raw).trim();
  if (!val) return '';
  if (val.includes('\0')) throw new Error('私钥路径不能包含空字符');
  if (val.startsWith('-')) throw new Error('私钥路径不能以 "-" 开头');
  return val;
}

export function validateContainerId(raw) {
  const id = String(raw || '').trim();
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$/.test(id)) {
    throw new Error('容器 ID 或名称格式无效');
  }
  return id;
}

export function normalizeThresholds(input, base = DEFAULT_THRESHOLDS) {
  const next = { ...base };
  if (!input || typeof input !== 'object') return next;
  const keys = Object.keys(DEFAULT_THRESHOLDS);
  for (const k of keys) {
    if (input[k] !== undefined && input[k] !== null && input[k] !== '') {
      const n = Number(input[k]);
      if (!Number.isFinite(n) || n < 1 || n > 100) {
        throw new Error(`告警阈值 ${k} 必须为 1-100 之间的数值`);
      }
      next[k] = Math.round(n);
    }
  }
  const pairs = [
    ['cpuWarn', 'cpuCrit', 'CPU'],
    ['memWarn', 'memCrit', '内存'],
    ['swapWarn', 'swapCrit', 'Swap'],
    ['diskWarn', 'diskCrit', '磁盘'],
  ];
  for (const [w, c, label] of pairs) {
    if (next[w] >= next[c]) {
      throw new Error(`${label} 警告阈值必须小于严重阈值`);
    }
  }
  return next;
}

function normalizePollInterval(raw, fallback = 15) {
  if (raw === undefined || raw === null || raw === '') return fallback;
  const num = Number(raw);
  if (!ALLOWED_POLL_INTERVALS.includes(num)) {
    throw new Error(`轮询间隔仅支持 ${ALLOWED_POLL_INTERVALS.join(' / ')} 秒`);
  }
  return num;
}

function createEmptyState() {
  return {
    version: 1,
    activeServerId: '',
    pollIntervalSec: 15,
    thresholds: { ...DEFAULT_THRESHOLDS },
    servers: [],
  };
}

export class ServerStore {
  constructor(ctx, baseDir = fileURLToPath(new URL('./.local', import.meta.url))) {
    this.ctx = ctx;
    this.baseDir = path.resolve(baseDir);
    this.statePath = path.join(this.baseDir, 'state.json');
    this.fallbackSecretsPath = path.join(this.baseDir, 'secrets.json');
    mkdirSync(this.baseDir, { recursive: true });
    this.state = this._loadState();
  }

  _credentialsService() {
    return this.ctx?.get?.('credentials');
  }

  _loadState() {
    if (!existsSync(this.statePath)) {
      const empty = createEmptyState();
      writeJsonAtomic(this.statePath, empty);
      return empty;
    }
    try {
      const parsed = JSON.parse(readFileSync(this.statePath, 'utf8'));
      const servers = Array.isArray(parsed?.servers) ? parsed.servers : [];
      const activeServerId = servers.some((s) => s.id === parsed?.activeServerId)
        ? parsed.activeServerId
        : (servers[0]?.id || '');
      let thresholds = { ...DEFAULT_THRESHOLDS };
      try {
        thresholds = normalizeThresholds(parsed?.thresholds, DEFAULT_THRESHOLDS);
      } catch {
        thresholds = { ...DEFAULT_THRESHOLDS };
      }
      const pollIntervalSec = ALLOWED_POLL_INTERVALS.includes(Number(parsed?.pollIntervalSec))
        ? Number(parsed.pollIntervalSec)
        : 15;
      return {
        version: 1,
        activeServerId,
        pollIntervalSec,
        thresholds,
        servers,
      };
    } catch {
      const empty = createEmptyState();
      writeJsonAtomic(this.statePath, empty);
      return empty;
    }
  }

  _saveState() {
    writeJsonAtomic(this.statePath, this.state);
  }

  _readFallbackSecretsSync() {
    if (!existsSync(this.fallbackSecretsPath)) return {};
    try {
      const raw = JSON.parse(readFileSync(this.fallbackSecretsPath, 'utf8'));
      return raw && typeof raw === 'object' ? raw : {};
    } catch {
      return {};
    }
  }

  async _readSecretsMap() {
    const fallbackMap = this._readFallbackSecretsSync();
    let credsMap = {};
    const creds = this._credentialsService();
    if (creds?.readRecord) {
      try {
        const record = await creds.readRecord(CREDENTIAL_KEY);
        const map = record?.kind === 'grant' && record.payload && typeof record.payload === 'object'
          ? record.payload.secrets
          : null;
        if (map && typeof map === 'object') credsMap = map;
      } catch {
        // Fallback only
      }
    }
    return { ...fallbackMap, ...credsMap };
  }

  async _mutateSecretsMap(mutator) {
    const fallbackMap = this._readFallbackSecretsSync();
    const creds = this._credentialsService();
    if (creds?.modifyRecord) {
      await creds.modifyRecord(CREDENTIAL_KEY, async (current) => {
        const currentCreds = current?.kind === 'grant' && current.payload?.secrets && typeof current.payload.secrets === 'object'
          ? current.payload.secrets
          : {};
        const merged = { ...fallbackMap, ...currentCreds };
        const nextMap = await mutator(merged);
        return {
          kind: 'grant',
          payload: { secrets: nextMap },
        };
      });
      if (existsSync(this.fallbackSecretsPath)) {
        const nextFallback = await mutator({ ...fallbackMap });
        writeJsonAtomic(this.fallbackSecretsPath, nextFallback, 0o600);
      }
      return;
    }
    const nextMap = await mutator({ ...fallbackMap });
    writeJsonAtomic(this.fallbackSecretsPath, nextMap, 0o600);
  }

  async getPublicState() {
    const secrets = await this._readSecretsMap();
    const servers = this.state.servers.map((srv) => {
      const sec = secrets[srv.id] || {};
      const authType = srv.authType === 'key' ? 'key' : 'password';
      const hasPassword = Boolean(String(sec.password || ''));
      const hasPassphrase = Boolean(String(sec.passphrase || ''));
      const hasSecret = authType === 'password' ? hasPassword : hasPassphrase;
      return {
        ...srv,
        authType,
        readOnly: Boolean(srv.readOnly),
        hasSecret,
        hasPassword,
        hasPassphrase,
        passwordMask: hasPassword ? '••••' : '',
        configured: Boolean(srv.host && srv.username && (authType === 'key' || hasPassword)),
      };
    });
    const activeServerId = servers.some((s) => s.id === this.state.activeServerId)
      ? this.state.activeServerId
      : (servers[0]?.id || '');
    return {
      activeServerId,
      pollIntervalSec: this.state.pollIntervalSec,
      thresholds: this.state.thresholds,
      servers,
    };
  }

  async getServerWithSecrets(serverId) {
    const targetId = serverId || this.state.activeServerId;
    const srv = this.state.servers.find((s) => s.id === targetId) || this.state.servers[0];
    if (!srv) {
      throw new Error('尚未配置监控服务器，请先在右上角「服务器配置」中添加服务器');
    }
    const secrets = await this._readSecretsMap();
    const sec = secrets[srv.id] || {};
    const authType = srv.authType === 'key' ? 'key' : 'password';
    const password = String(sec.password || '');
    const passphrase = String(sec.passphrase || '');
    if (authType === 'password' && !password) {
      throw new Error(`服务器「${srv.name}」尚未配置 SSH 密码`);
    }
    return {
      ...srv,
      authType,
      readOnly: Boolean(srv.readOnly),
      password,
      passphrase,
    };
  }

  async saveServer(input) {
    const name = String(input?.name || '').trim();
    if (!name) throw new Error('服务器名称不能为空');
    const host = validateHost(input?.host);
    const port = validatePort(input?.port);
    const username = validateUsername(input?.username || 'root');
    const authType = input?.authType === 'key' ? 'key' : 'password';
    const privateKeyPath = validatePrivateKeyPath(input?.privateKeyPath);
    const notes = String(input?.notes || '').trim().slice(0, 200);

    const existingIndex = input?.id
      ? this.state.servers.findIndex((s) => s.id === input.id)
      : -1;
    const isUpdate = existingIndex >= 0;
    const prevMeta = isUpdate ? this.state.servers[existingIndex] : {};
    const readOnly = input?.readOnly !== undefined
      ? Boolean(input.readOnly)
      : (isUpdate ? Boolean(prevMeta.readOnly) : true);
    const id = isUpdate
      ? this.state.servers[existingIndex].id
      : (input?.id && /^[a-zA-Z0-9_-]+$/.test(input.id) ? input.id : `srv-${crypto.randomUUID().slice(0, 8)}`);

    const existingSecrets = await this._readSecretsMap();
    const prevSec = existingSecrets[id] || {};
    const passwordInput = input?.password !== undefined && input?.password !== null ? String(input.password) : '';
    const passphraseInput = input?.passphrase !== undefined && input?.passphrase !== null ? String(input.passphrase) : '';

    const password = passwordInput || String(prevSec.password || '');
    const passphrase = passphraseInput || String(prevSec.passphrase || '');

    if (authType === 'password' && !password) {
      throw new Error('使用密码认证时 SSH 密码不能为空');
    }

    await this._mutateSecretsMap((map) => {
      map[id] = {
        ...(password ? { password } : {}),
        ...(passphrase ? { passphrase } : {}),
      };
      return map;
    });

    const now = new Date().toISOString();
    const nextMeta = {
      id,
      name,
      host,
      port,
      username,
      authType,
      privateKeyPath,
      readOnly,
      notes,
      hostname: input?.hostname !== undefined ? String(input.hostname || '').trim() : (prevMeta.hostname || ''),
      osName: input?.osName !== undefined ? String(input.osName || '').trim() : (prevMeta.osName || ''),
      dockerVersion: input?.dockerVersion !== undefined ? String(input.dockerVersion || '').trim() : (prevMeta.dockerVersion || ''),
      lastTestedAt: input?.lastTestedAt ?? prevMeta.lastTestedAt ?? '',
      lastTestOk: input?.lastTestOk ?? prevMeta.lastTestOk ?? null,
      lastTestMessage: input?.lastTestMessage ?? prevMeta.lastTestMessage ?? '',
      createdAt: prevMeta.createdAt || now,
      updatedAt: now,
    };

    if (isUpdate) {
      this.state.servers[existingIndex] = nextMeta;
    } else {
      this.state.servers.push(nextMeta);
    }

    if (input?.setDefault || !this.state.activeServerId) {
      this.state.activeServerId = id;
    }
    this._saveState();
    return {
      state: await this.getPublicState(),
      savedId: id,
    };
  }

  async updateServerMeta(id, patch) {
    const idx = this.state.servers.findIndex((s) => s.id === id);
    if (idx < 0) return this.getPublicState();
    this.state.servers[idx] = {
      ...this.state.servers[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this._saveState();
    return this.getPublicState();
  }

  async selectServer(id) {
    const exists = this.state.servers.some((s) => s.id === id);
    if (!exists) throw new Error('目标服务器不存在');
    this.state.activeServerId = id;
    this._saveState();
    return this.getPublicState();
  }

  async deleteServer(id) {
    const idx = this.state.servers.findIndex((s) => s.id === id);
    if (idx < 0) throw new Error('目标服务器不存在');
    const removed = this.state.servers[idx];
    this.state.servers = this.state.servers.filter((s) => s.id !== id);
    await this._mutateSecretsMap((map) => {
      delete map[id];
      return map;
    });
    if (this.state.activeServerId === id) {
      this.state.activeServerId = this.state.servers[0]?.id || '';
    }
    this._saveState();
    return {
      state: await this.getPublicState(),
      removed,
    };
  }

  async updateSettings(input) {
    const nextPoll = normalizePollInterval(input?.pollIntervalSec, this.state.pollIntervalSec);
    const nextThresholds = normalizeThresholds(input?.thresholds, this.state.thresholds);
    this.state.pollIntervalSec = nextPoll;
    this.state.thresholds = nextThresholds;
    this._saveState();
    return this.getPublicState();
  }
}
