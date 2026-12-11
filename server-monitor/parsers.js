const PSEUDO_FS_TYPES = new Set([
  'tmpfs',
  'devtmpfs',
  'overlay',
  'squashfs',
  'proc',
  'sysfs',
  'cgroup',
  'cgroup2',
  'autofs',
  'nsfs',
  'tracefs',
  'debugfs',
  'ramfs',
  'efivarfs',
  'fuse.lxcfs',
  'devpts',
  'securityfs',
  'pstore',
  'bpf',
  'hugetlbfs',
  'mqueue',
  'configfs',
  'rpc_pipefs',
]);

const VIRTUAL_NET_PREFIXES = [
  'lo',
  'docker',
  'br-',
  'veth',
  'virbr',
  'cni',
  'flannel',
  'cali',
  'kube',
  'tun',
  'tap',
  'wg',
];

const BYTE_UNIT_MAP = {
  b: 1,
  kb: 1000,
  kib: 1024,
  mb: 1000 ** 2,
  mib: 1024 ** 2,
  gb: 1000 ** 3,
  gib: 1024 ** 3,
  tb: 1000 ** 4,
  tib: 1024 ** 4,
};

export function parseByteString(raw) {
  const str = String(raw || '').trim();
  if (!str) return null;
  const m = str.match(/^([\d.]+)\s*([a-zA-Z]+)$/);
  if (!m) return null;
  const num = Number(m[1]);
  if (!Number.isFinite(num)) return null;
  const unit = m[2].toLowerCase();
  const mult = BYTE_UNIT_MAP[unit];
  if (!mult) return null;
  return Math.round(num * mult);
}

export function parsePercent(raw) {
  const str = String(raw || '').trim().replace(/%$/, '');
  if (!str) return null;
  const num = Number(str);
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : null;
}

export function formatUptime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (days > 0) return `${days}天 ${hours}小时`;
  if (hours > 0) return `${hours}小时 ${mins}分钟`;
  return `${mins}分钟`;
}

export function parseCpuStatLine(line) {
  const trimmed = String(line || '').trim();
  if (!trimmed.startsWith('cpu ')) return null;
  const parts = trimmed.split(/\s+/).slice(1).map((v) => Number(v));
  if (parts.length < 4 || parts.some((n) => !Number.isFinite(n))) return null;
  const [user = 0, nice = 0, system = 0, idle = 0, iowait = 0, irq = 0, softirq = 0, steal = 0] = parts;
  const total = user + nice + system + idle + iowait + irq + softirq + steal;
  const idleAll = idle + iowait;
  return { user, nice, system, idle, iowait, irq, softirq, steal, idleAll, total };
}

export function computeCpuUsage(prevTicks, currTicks) {
  if (!prevTicks || !currTicks) return null;
  const totalDelta = currTicks.total - prevTicks.total;
  if (!Number.isFinite(totalDelta) || totalDelta <= 0) return null;
  const idleDelta = currTicks.idleAll - prevTicks.idleAll;
  const userDelta = (currTicks.user + currTicks.nice) - (prevTicks.user + prevTicks.nice);
  const sysDelta = (currTicks.system + currTicks.irq + currTicks.softirq + currTicks.steal) -
    (prevTicks.system + prevTicks.irq + prevTicks.softirq + prevTicks.steal);
  const iowaitDelta = currTicks.iowait - prevTicks.iowait;

  const clampPct = (v) => Math.max(0, Math.min(100, Math.round((v / totalDelta) * 1000) / 10));
  const totalPct = clampPct(totalDelta - idleDelta);
  return {
    totalPct,
    userPct: clampPct(userDelta),
    systemPct: clampPct(sysDelta),
    iowaitPct: clampPct(iowaitDelta),
    idlePct: Math.max(0, Math.round((100 - totalPct) * 10) / 10),
  };
}

function splitSections(raw) {
  const sections = {};
  let current = null;
  for (const line of String(raw || '').split(/\r?\n/)) {
    const marker = line.match(/^===([A-Z0-9_]+)===$/);
    if (marker) {
      current = marker[1];
      sections[current] = [];
      continue;
    }
    if (current) sections[current].push(line);
  }
  return sections;
}

function parseMetaSection(lines = []) {
  const [hostname = '', kernel = '', osName = '', uptimeRaw = ''] = lines.map((l) => l.trim());
  const uptimeParts = uptimeRaw.split(/\s+/);
  const uptimeSec = Number(uptimeParts[0]);
  return {
    hostname: hostname || 'unknown',
    kernel: kernel || '',
    osName: osName.replace(/^"|"$/g, '') || '',
    uptimeSec: Number.isFinite(uptimeSec) ? uptimeSec : 0,
    uptimeText: Number.isFinite(uptimeSec) ? formatUptime(uptimeSec) : '—',
  };
}

function parseCpuSection(lines = [], prevContext = null) {
  let cores = 0;
  let model = '';
  let loadAvg = [0, 0, 0];
  let runningTasks = null;
  let totalTasks = null;
  const statSamples = [];

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (/^\d+$/.test(line) && cores === 0) {
      cores = Number(line);
      continue;
    }
    if (line.toLowerCase().startsWith('model name')) {
      const idx = line.indexOf(':');
      if (idx >= 0) model = line.slice(idx + 1).trim();
      continue;
    }
    if (line.startsWith('cpu ')) {
      const parsed = parseCpuStatLine(line);
      if (parsed) statSamples.push(parsed);
      continue;
    }
    const loadMatch = line.match(/^([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+(\d+)\/(\d+)/);
    if (loadMatch) {
      loadAvg = [Number(loadMatch[1]), Number(loadMatch[2]), Number(loadMatch[3])];
      runningTasks = Number(loadMatch[4]);
      totalTasks = Number(loadMatch[5]);
    }
  }

  const latestTicks = statSamples[statSamples.length - 1] || null;
  let usage = null;
  if (prevContext?.cpuTicks && latestTicks && latestTicks.total > prevContext.cpuTicks.total) {
    usage = computeCpuUsage(prevContext.cpuTicks, latestTicks);
  }
  if (!usage && statSamples.length >= 2) {
    usage = computeCpuUsage(statSamples[0], statSamples[statSamples.length - 1]);
  }
  if (!usage) {
    usage = { totalPct: 0, userPct: 0, systemPct: 0, iowaitPct: 0, idlePct: 100 };
  }

  const safeCores = cores > 0 ? cores : 1;
  return {
    cpu: {
      cores: safeCores,
      model: model || 'Linux CPU',
      loadAvg,
      loadPerCore1m: Math.round((loadAvg[0] / safeCores) * 100) / 100,
      runningTasks,
      totalTasks,
      ...usage,
    },
    rawCpuTicks: latestTicks,
  };
}

function parseMemorySection(lines = []) {
  const map = {};
  for (const raw of lines) {
    const m = raw.match(/^([A-Za-z0-9_]+):\s+(\d+)\s*kB/i);
    if (m) {
      map[m[1]] = Number(m[2]) * 1024;
    }
  }
  const totalBytes = map.MemTotal || 0;
  const freeBytes = map.MemFree || 0;
  const availableBytes = map.MemAvailable ?? freeBytes;
  const buffersBytes = map.Buffers || 0;
  const cachedBytes = map.Cached || 0;
  const usedBytes = Math.max(0, totalBytes - availableBytes);
  const usedPct = totalBytes > 0 ? Math.round((usedBytes / totalBytes) * 1000) / 10 : 0;

  const swapTotalBytes = map.SwapTotal || 0;
  const swapFreeBytes = map.SwapFree || 0;
  const swapUsedBytes = Math.max(0, swapTotalBytes - swapFreeBytes);
  const swapUsedPct = swapTotalBytes > 0 ? Math.round((swapUsedBytes / swapTotalBytes) * 1000) / 10 : 0;

  return {
    totalBytes,
    availableBytes,
    usedBytes,
    freeBytes,
    buffersBytes,
    cachedBytes,
    usedPct,
    swapTotalBytes,
    swapFreeBytes,
    swapUsedBytes,
    swapUsedPct,
  };
}

function parseDiskSection(dfLines = [], inodeLines = []) {
  const inodeByMount = new Map();
  for (let i = 0; i < inodeLines.length; i += 1) {
    const line = inodeLines[i].trim();
    if (!line) continue;
    const cols = line.split(/\s+/);
    if (cols.length < 6) continue;
    // Skip header line regardless of locale
    if (i === 0 && (cols[1] === 'Inodes' || !/^\d+$/.test(cols[1]))) continue;
    const inodesTotal = /^\d+$/.test(cols[1]) ? Number(cols[1]) : null;
    const inodesUsed = /^\d+$/.test(cols[2]) ? Number(cols[2]) : null;
    const inodesFree = /^\d+$/.test(cols[3]) ? Number(cols[3]) : null;
    const inodePct = parsePercent(cols[4]);
    const mountpoint = cols.slice(5).join(' ');
    inodeByMount.set(mountpoint, { inodesTotal, inodesUsed, inodesFree, inodePct });
  }

  const byDevice = new Map();
  for (let i = 0; i < dfLines.length; i += 1) {
    const line = dfLines[i].trim();
    if (!line) continue;
    const cols = line.split(/\s+/);
    if (cols.length < 7) continue;
    if (i === 0 && !/^\d+$/.test(cols[2])) continue;
    const filesystem = cols[0];
    const fsType = cols[1];
    if (PSEUDO_FS_TYPES.has(fsType.toLowerCase())) continue;
    const totalBytes = Number(cols[2]);
    const usedBytes = Number(cols[3]);
    const availBytes = Number(cols[4]);
    if (!Number.isFinite(totalBytes) || totalBytes <= 0) continue;
    const parsedPct = parsePercent(cols[5]);
    const usedPct = parsedPct !== null
      ? parsedPct
      : Math.round((usedBytes / totalBytes) * 1000) / 10;
    const mountpoint = cols.slice(6).join(' ');
    const inodeInfo = inodeByMount.get(mountpoint) || {
      inodesTotal: null,
      inodesUsed: null,
      inodesFree: null,
      inodePct: null,
    };

    const entry = {
      filesystem,
      fsType,
      mountpoint,
      totalBytes,
      usedBytes,
      availBytes,
      usedPct,
      ...inodeInfo,
    };

    const prev = byDevice.get(filesystem);
    if (!prev || mountpoint.length < prev.mountpoint.length) {
      byDevice.set(filesystem, entry);
    }
  }

  return Array.from(byDevice.values()).sort((a, b) => {
    if (a.mountpoint === '/') return -1;
    if (b.mountpoint === '/') return 1;
    return b.usedPct - a.usedPct;
  });
}

function isVirtualInterface(name) {
  return VIRTUAL_NET_PREFIXES.some((prefix) => name === prefix || name.startsWith(prefix));
}

function parseNetSection(lines = [], prevContext = null, collectedAtMs = Date.now()) {
  const rawMap = {};
  const interfaces = [];
  const elapsedSec = prevContext?.collectedAtMs
    ? Math.max(0.1, (collectedAtMs - prevContext.collectedAtMs) / 1000)
    : 0;

  for (const raw of lines) {
    const idx = raw.indexOf(':');
    if (idx < 0) continue;
    const name = raw.slice(0, idx).trim();
    if (!name || isVirtualInterface(name)) continue;
    const cols = raw.slice(idx + 1).trim().split(/\s+/).map((n) => Number(n));
    if (cols.length < 16 || cols.some((n) => !Number.isFinite(n))) continue;
    const rxBytes = cols[0];
    const rxPackets = cols[1];
    const rxErrs = cols[2];
    const rxDrop = cols[3];
    const txBytes = cols[8];
    const txPackets = cols[9];
    const txErrs = cols[10];
    const txDrop = cols[11];

    rawMap[name] = { rxBytes, txBytes };

    let rxBytesPerSec = null;
    let txBytesPerSec = null;
    const prev = prevContext?.netInterfaces?.[name];
    if (prev && elapsedSec > 0) {
      rxBytesPerSec = rxBytes >= prev.rxBytes
        ? Math.round((rxBytes - prev.rxBytes) / elapsedSec)
        : 0;
      txBytesPerSec = txBytes >= prev.txBytes
        ? Math.round((txBytes - prev.txBytes) / elapsedSec)
        : 0;
    }

    interfaces.push({
      name,
      rxBytes,
      txBytes,
      rxPackets,
      txPackets,
      rxErrs,
      txErrs,
      rxDrop,
      txDrop,
      rxBytesPerSec,
      txBytesPerSec,
    });
  }

  interfaces.sort((a, b) => (b.rxBytes + b.txBytes) - (a.rxBytes + a.txBytes));
  const totalRxBytesPerSec = interfaces.some((i) => i.rxBytesPerSec !== null)
    ? interfaces.reduce((acc, i) => acc + (i.rxBytesPerSec || 0), 0)
    : null;
  const totalTxBytesPerSec = interfaces.some((i) => i.txBytesPerSec !== null)
    ? interfaces.reduce((acc, i) => acc + (i.txBytesPerSec || 0), 0)
    : null;

  return {
    network: {
      interfaces,
      totalRxBytesPerSec,
      totalTxBytesPerSec,
    },
    rawNetInterfaces: rawMap,
  };
}

function parsePsSection(lines = []) {
  const items = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('PID')) continue;
    const m = line.match(/^(\d+)\s+(\S+)\s+([\d.]+)\s+([\d.]+)\s+(\d+)\s+(\S+)\s+(.+)$/);
    if (!m) continue;
    items.push({
      pid: Number(m[1]),
      user: m[2],
      cpuPct: Number(m[3]),
      memPct: Number(m[4]),
      rssBytes: Number(m[5]) * 1024,
      stat: m[6],
      command: m[7].trim(),
    });
  }
  return items;
}

function parseComposeLabels(labelsStr) {
  const map = {};
  for (const part of String(labelsStr || '').split(',')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    map[k] = v;
  }
  return {
    composeProject: map['com.docker.compose.project'] || '',
    composeService: map['com.docker.compose.service'] || '',
  };
}

function normalizePorts(portsStr) {
  const raw = String(portsStr || '').trim();
  if (!raw) return [];
  const seen = new Set();
  const list = [];
  for (const item of raw.split(',')) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const simplified = trimmed.replace(/^\[::\]:/, '').replace(/^0\.0\.0\.0:/, '');
    if (!seen.has(simplified)) {
      seen.add(simplified);
      list.push(simplified);
    }
  }
  return list;
}

function normalizeContainerHealth(item) {
  const raw = String(item.HealthStatus || '').trim().toLowerCase();
  if (raw === 'healthy' || raw === 'unhealthy' || raw === 'starting') return raw;
  const status = String(item.Status || '').toLowerCase();
  if (status.includes('(unhealthy)')) return 'unhealthy';
  if (status.includes('(healthy)')) return 'healthy';
  if (status.includes('(health: starting)')) return 'starting';
  return 'none';
}

function parseExitCodeFromStatus(statusStr) {
  const m = String(statusStr || '').match(/\bExited\s*\((\d+)\)/i);
  return m ? Number(m[1]) : null;
}

export function isContainerAbnormal(c) {
  if (!c) return false;
  if (c.state === 'restarting' || c.state === 'dead') return true;
  if (c.health === 'unhealthy') return true;
  if (c.state === 'exited' && c.exitCode !== null && c.exitCode !== 0) return true;
  return false;
}

function containerSortRank(c) {
  if (c.state === 'restarting' || c.state === 'dead' || c.health === 'unhealthy') return 0;
  if (c.state === 'exited' && c.exitCode !== null && c.exitCode !== 0) return 1;
  if (c.state === 'paused' || c.state === 'created' || c.state === 'exited') return 2;
  return 3;
}

export function sortContainers(containers) {
  return [...containers].sort((a, b) => {
    const ra = containerSortRank(a);
    const rb = containerSortRank(b);
    if (ra !== rb) return ra - rb;
    const memDiff = (b.memPct ?? -1) - (a.memPct ?? -1);
    if (memDiff !== 0) return memDiff;
    const cpuDiff = (b.cpuPct ?? -1) - (a.cpuPct ?? -1);
    if (cpuDiff !== 0) return cpuDiff;
    return String(a.name).localeCompare(String(b.name));
  });
}

export function summarizeContainers(containers) {
  const list = Array.isArray(containers) ? containers : [];
  let running = 0;
  let healthy = 0;
  let unhealthy = 0;
  let restarting = 0;
  let stopped = 0;
  let paused = 0;
  let abnormal = 0;

  for (const c of list) {
    if (c.state === 'running') running += 1;
    else if (c.state === 'restarting') restarting += 1;
    else if (c.state === 'paused') paused += 1;
    else stopped += 1;

    if (c.health === 'healthy') healthy += 1;
    else if (c.health === 'unhealthy') unhealthy += 1;

    if (isContainerAbnormal(c)) abnormal += 1;
  }

  return {
    total: list.length,
    running,
    healthy,
    unhealthy,
    restarting,
    stopped,
    paused,
    abnormal,
  };
}

function parseDockerPsSection(lines = []) {
  const joined = lines.join('\n').trim();
  if (!joined) return { dockerAvailable: false, dockerError: '未检测到 Docker 输出', containers: [] };
  if (/command not found|not found|permission denied|Cannot connect to the Docker daemon/i.test(joined) && !joined.startsWith('{')) {
    return { dockerAvailable: false, dockerError: joined.split('\n')[0], containers: [] };
  }

  const containers = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || !line.startsWith('{')) continue;
    try {
      const obj = JSON.parse(line);
      const id = String(obj.ID || '');
      const state = String(obj.State || '').toLowerCase() || 'unknown';
      const status = String(obj.Status || '');
      const health = normalizeContainerHealth(obj);
      const exitCode = parseExitCodeFromStatus(status);
      const { composeProject, composeService } = parseComposeLabels(obj.Labels);
      const mounts = String(obj.Mounts || '')
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean);
      const networks = String(obj.Networks || '')
        .split(',')
        .map((n) => n.trim())
        .filter(Boolean);

      const container = {
        id,
        shortId: id.slice(0, 12),
        name: String(obj.Names || id.slice(0, 12)).replace(/^\//, ''),
        image: String(obj.Image || ''),
        command: String(obj.Command || ''),
        state,
        status,
        health,
        exitCode,
        ports: normalizePorts(obj.Ports),
        mounts,
        networks,
        composeProject,
        composeService,
        createdAt: String(obj.CreatedAt || ''),
        runningFor: String(obj.RunningFor || ''),
        size: String(obj.Size || ''),
        cpuPct: null,
        memPct: null,
        memUsedBytes: null,
        memLimitBytes: null,
        memUsageText: '',
        netIoText: '',
        blockIoText: '',
        pids: null,
      };
      container.abnormal = isContainerAbnormal(container);
      containers.push(container);
    } catch {
      // Ignore malformed line
    }
  }
  return {
    dockerAvailable: true,
    dockerError: '',
    containers: sortContainers(containers),
  };
}

function parseDockerInfoSection(lines = []) {
  const joined = lines.join('\n').trim();
  if (!joined || !joined.startsWith('{')) return null;
  try {
    const info = JSON.parse(joined);
    return {
      serverVersion: String(info.ServerVersion || ''),
      imagesCount: Number(info.Images || 0),
      storageDriver: String(info.Driver || ''),
      containersTotal: Number(info.Containers || 0),
      containersRunning: Number(info.ContainersRunning || 0),
      containersPaused: Number(info.ContainersPaused || 0),
      containersStopped: Number(info.ContainersStopped || 0),
      ncpu: Number(info.NCPU || 0),
      memTotal: Number(info.MemTotal || 0),
    };
  } catch {
    return null;
  }
}

export function mergeDockerStats(containers, statsRawStdout) {
  const statsById = new Map();
  for (const raw of String(statsRawStdout || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || !line.startsWith('{')) continue;
    try {
      const obj = JSON.parse(line);
      const id = String(obj.ID || obj.Container || '');
      if (!id) continue;
      const memParts = String(obj.MemUsage || '').split('/');
      const memUsedBytes = parseByteString(memParts[0]);
      const memLimitBytes = parseByteString(memParts[1]);
      const pidsNum = Number(obj.PIDs);
      statsById.set(id, {
        cpuPct: parsePercent(obj.CPUPerc),
        memPct: parsePercent(obj.MemPerc),
        memUsedBytes,
        memLimitBytes,
        memUsageText: String(obj.MemUsage || ''),
        netIoText: String(obj.NetIO || ''),
        blockIoText: String(obj.BlockIO || ''),
        pids: Number.isFinite(pidsNum) ? pidsNum : null,
      });
    } catch {
      // Ignore malformed stats line
    }
  }

  const merged = containers.map((c) => {
    let stat = statsById.get(c.id) || statsById.get(c.shortId);
    if (!stat && c.id) {
      for (const [k, v] of statsById.entries()) {
        if (c.id.startsWith(k) || k.startsWith(c.shortId)) {
          stat = v;
          break;
        }
      }
    }
    return stat ? { ...c, ...stat } : c;
  });

  const sorted = sortContainers(merged);
  return {
    containers: sorted,
    summary: summarizeContainers(sorted),
  };
}

export function parseDockerDfOutput(rawStdout) {
  const items = [];
  for (const raw of String(rawStdout || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || !line.startsWith('{')) continue;
    try {
      const obj = JSON.parse(line);
      const recStr = String(obj.Reclaimable || '');
      const recByteToken = recStr.split('(')[0].trim();
      items.push({
        type: String(obj.Type || ''),
        totalCount: Number(obj.TotalCount || 0),
        active: Number(obj.Active || 0),
        size: String(obj.Size || '0B'),
        sizeBytes: parseByteString(obj.Size) ?? 0,
        reclaimable: recStr,
        reclaimableBytes: parseByteString(recByteToken) ?? 0,
      });
    } catch {
      // Ignore malformed line
    }
  }
  return items;
}

export function parseDockerInspectSummary(rawStdout) {
  const text = String(rawStdout || '').trim();
  if (!text) throw new Error('docker inspect 未返回内容');
  const parsed = JSON.parse(text);
  const item = Array.isArray(parsed) ? parsed[0] : parsed;
  if (!item || typeof item !== 'object') {
    throw new Error('docker inspect 返回格式无效');
  }

  const stateObj = item.State || {};
  const healthObj = stateObj.Health || {};
  const healthLogs = Array.isArray(healthObj.Log)
    ? healthObj.Log.slice(-5).map((entry) => ({
        start: entry.Start || '',
        end: entry.End || '',
        exitCode: entry.ExitCode ?? null,
        output: String(entry.Output || '').trim().slice(0, 600),
      }))
    : [];

  const mounts = Array.isArray(item.Mounts)
    ? item.Mounts.map((m) => ({
        type: m.Type || '',
        source: m.Source || m.Name || '',
        destination: m.Destination || '',
        rw: Boolean(m.RW),
      }))
    : [];

  const ports = [];
  const portBindings = item.NetworkSettings?.Ports || {};
  for (const [containerPort, bindings] of Object.entries(portBindings)) {
    if (Array.isArray(bindings) && bindings.length > 0) {
      for (const b of bindings) {
        ports.push(`${b.HostIp ? `${b.HostIp}:` : ''}${b.HostPort || ''}->${containerPort}`);
      }
    } else {
      ports.push(containerPort);
    }
  }

  const networks = Object.keys(item.NetworkSettings?.Networks || {});
  const envKeys = Array.isArray(item.Config?.Env)
    ? item.Config.Env.map((e) => String(e).split('=')[0]).filter(Boolean)
    : [];

  return {
    id: String(item.Id || ''),
    shortId: String(item.Id || '').slice(0, 12),
    name: String(item.Name || '').replace(/^\//, ''),
    image: String(item.Config?.Image || item.Image || ''),
    created: String(item.Created || ''),
    state: String(stateObj.Status || '').toLowerCase(),
    running: Boolean(stateObj.Running),
    restarting: Boolean(stateObj.Restarting),
    exitCode: stateObj.ExitCode ?? null,
    oomKilled: Boolean(stateObj.OOMKilled),
    error: String(stateObj.Error || ''),
    restartCount: Number(item.RestartCount || 0),
    startedAt: String(stateObj.StartedAt || ''),
    finishedAt: String(stateObj.FinishedAt || ''),
    restartPolicy: item.HostConfig?.RestartPolicy?.Name || 'no',
    healthStatus: String(healthObj.Status || 'none').toLowerCase(),
    failingStreak: Number(healthObj.FailingStreak || 0),
    healthLogs,
    mounts,
    ports,
    networks,
    cmd: Array.isArray(item.Config?.Cmd) ? item.Config.Cmd : [],
    entrypoint: Array.isArray(item.Config?.Entrypoint) ? item.Config.Entrypoint : [],
    workingDir: String(item.Config?.WorkingDir || ''),
    envKeys,
  };
}

export function evaluateHealth(snapshot, thresholds = {}) {
  const t = {
    cpuWarn: thresholds.cpuWarn ?? 75,
    cpuCrit: thresholds.cpuCrit ?? 90,
    memWarn: thresholds.memWarn ?? 80,
    memCrit: thresholds.memCrit ?? 92,
    swapWarn: thresholds.swapWarn ?? 80,
    swapCrit: thresholds.swapCrit ?? 95,
    diskWarn: thresholds.diskWarn ?? 75,
    diskCrit: thresholds.diskCrit ?? 90,
  };

  const alerts = [];

  const cpuPct = snapshot?.cpu?.totalPct ?? 0;
  if (cpuPct >= t.cpuCrit) {
    alerts.push({
      level: 'critical',
      category: 'cpu',
      title: `CPU 使用率过高 (${cpuPct}%)`,
      detail: `当前总占用 ${cpuPct}%（阈值 ${t.cpuCrit}%），Load ${snapshot.cpu.loadAvg.join(' / ')}`,
      targetTab: 'overview',
    });
  } else if (cpuPct >= t.cpuWarn) {
    alerts.push({
      level: 'warning',
      category: 'cpu',
      title: `CPU 使用率偏高 (${cpuPct}%)`,
      detail: `当前总占用 ${cpuPct}%（警告阈值 ${t.cpuWarn}%），Load ${snapshot.cpu.loadAvg.join(' / ')}`,
      targetTab: 'overview',
    });
  }

  const loadPerCore = snapshot?.cpu?.loadPerCore1m ?? 0;
  if (loadPerCore >= 2) {
    alerts.push({
      level: 'critical',
      category: 'load',
      title: `系统负载过高 (单核负载 ${loadPerCore})`,
      detail: `1分钟 Load ${snapshot.cpu.loadAvg[0]} / ${snapshot.cpu.cores} 核`,
      targetTab: 'overview',
    });
  } else if (loadPerCore >= 1.2) {
    alerts.push({
      level: 'warning',
      category: 'load',
      title: `系统负载偏高 (单核负载 ${loadPerCore})`,
      detail: `1分钟 Load ${snapshot.cpu.loadAvg[0]} / ${snapshot.cpu.cores} 核`,
      targetTab: 'overview',
    });
  }

  const memPct = snapshot?.memory?.usedPct ?? 0;
  if (memPct >= t.memCrit) {
    alerts.push({
      level: 'critical',
      category: 'memory',
      title: `物理内存紧张 (${memPct}%)`,
      detail: `已用内存达到严重阈值 ${t.memCrit}%`,
      targetTab: 'overview',
    });
  } else if (memPct >= t.memWarn) {
    alerts.push({
      level: 'warning',
      category: 'memory',
      title: `物理内存偏高 (${memPct}%)`,
      detail: `已用内存达到警告阈值 ${t.memWarn}%`,
      targetTab: 'overview',
    });
  }

  const swapTotal = snapshot?.memory?.swapTotalBytes ?? 0;
  const swapPct = snapshot?.memory?.swapUsedPct ?? 0;
  if (swapTotal > 0 && swapPct >= t.swapCrit) {
    const level = memPct >= t.memWarn ? 'critical' : 'warning';
    alerts.push({
      level,
      category: 'swap',
      title: `Swap 占用较高 (${swapPct}%)`,
      detail: memPct >= t.memWarn
        ? `物理内存与 Swap 同时接近上限，存在 OOM 风险`
        : `Swap 已用 ${swapPct}%（物理内存 ${memPct}% 尚有余量）`,
      targetTab: 'overview',
    });
  } else if (swapTotal > 0 && swapPct >= t.swapWarn) {
    alerts.push({
      level: 'warning',
      category: 'swap',
      title: `Swap 占用偏高 (${swapPct}%)`,
      detail: `Swap 使用率已超过 ${t.swapWarn}%`,
      targetTab: 'overview',
    });
  }

  for (const d of snapshot?.disks || []) {
    if (d.usedPct >= t.diskCrit) {
      alerts.push({
        level: 'critical',
        category: 'disk',
        title: `磁盘空间严重不足: ${d.mountpoint} (${d.usedPct}%)`,
        detail: `分区 ${d.filesystem} 已用 ${d.usedPct}%（阈值 ${t.diskCrit}%）`,
        targetTab: 'storage',
      });
    } else if (d.usedPct >= t.diskWarn) {
      alerts.push({
        level: 'warning',
        category: 'disk',
        title: `磁盘空间偏高: ${d.mountpoint} (${d.usedPct}%)`,
        detail: `分区 ${d.filesystem} 已用 ${d.usedPct}%（警告阈值 ${t.diskWarn}%）`,
        targetTab: 'storage',
      });
    }
    if (d.inodePct !== null && d.inodePct >= 90) {
      alerts.push({
        level: 'critical',
        category: 'inode',
        title: `Inode 耗尽风险: ${d.mountpoint} (${d.inodePct}%)`,
        detail: `分区 ${d.filesystem} Inode 使用率 ${d.inodePct}%`,
        targetTab: 'storage',
      });
    }
  }

  for (const c of snapshot?.docker?.containers || []) {
    if (c.state === 'restarting' || c.health === 'unhealthy' || c.state === 'dead') {
      alerts.push({
        level: 'critical',
        category: 'container',
        title: `容器异常: ${c.name}`,
        detail: `状态 ${c.status || c.state}${c.health === 'unhealthy' ? ' · 健康检查失败' : ''}`,
        targetTab: 'containers',
        containerId: c.id,
      });
    } else if (c.state === 'exited' && c.exitCode !== null && c.exitCode !== 0) {
      alerts.push({
        level: 'critical',
        category: 'container',
        title: `容器异常退出: ${c.name}`,
        detail: `状态 ${c.status}`,
        targetTab: 'containers',
        containerId: c.id,
      });
    } else if (c.state === 'paused' || c.state === 'exited') {
      alerts.push({
        level: 'warning',
        category: 'container',
        title: `容器未运行: ${c.name}`,
        detail: `状态 ${c.status || c.state}`,
        targetTab: 'containers',
        containerId: c.id,
      });
    }
  }

  alerts.sort((a, b) => (a.level === b.level ? 0 : a.level === 'critical' ? -1 : 1));
  const hasCritical = alerts.some((a) => a.level === 'critical');
  const hasWarning = alerts.some((a) => a.level === 'warning');
  return {
    status: hasCritical ? 'critical' : hasWarning ? 'warning' : 'healthy',
    alerts,
  };
}

export function parseProbeOutput(rawStdout, prevContext = null, nowMs = Date.now()) {
  const sections = splitSections(rawStdout);
  const meta = parseMetaSection(sections.META);
  const { cpu, rawCpuTicks } = parseCpuSection(sections.CPU, prevContext);
  const memory = parseMemorySection(sections.MEM);
  const disks = parseDiskSection(sections.DISK, sections.DISK_INODE);
  const { network, rawNetInterfaces } = parseNetSection(sections.NET, prevContext, nowMs);
  const processesCpu = parsePsSection(sections.PS_CPU);
  const processesMem = parsePsSection(sections.PS_MEM);

  const dockerPs = parseDockerPsSection(sections.DOCKER_PS);
  const dockerInfo = parseDockerInfoSection(sections.DOCKER_INFO);
  const summary = summarizeContainers(dockerPs.containers);

  return {
    snapshot: {
      collectedAt: new Date(nowMs).toISOString(),
      meta,
      cpu,
      memory,
      disks,
      network,
      processes: {
        byCpu: processesCpu,
        byMem: processesMem,
      },
      docker: {
        available: dockerPs.dockerAvailable,
        error: dockerPs.dockerError,
        statsWarning: '',
        info: dockerInfo,
        summary,
        containers: dockerPs.containers,
      },
    },
    probeContext: {
      collectedAtMs: nowMs,
      cpuTicks: rawCpuTicks,
      netInterfaces: rawNetInterfaces,
    },
  };
}
