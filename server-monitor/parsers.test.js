import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeCpuUsage,
  evaluateHealth,
  mergeDockerStats,
  parseByteString,
  parseCpuStatLine,
  parseDockerDfOutput,
  parseDockerInspectSummary,
  parsePercent,
  parseProbeOutput,
} from './parsers.js';

const SAMPLE_PROBE = `===META===
admin1-VMware20-1
Linux 7.0.0-30-generic
Ubuntu 24.04.4 LTS
8864446.41 33270806.49
===CPU===
4
model name\t: Intel(R) Xeon(R) Gold 6148 CPU @ 2.40GHz
0.48 0.65 0.85 2/1001 51200
cpu  1000 100 500 8000 400 0 0 0
cpu  1020 100 510 8060 410 0 0 0
===MEM===
MemTotal:        8000000 kB
MemFree:         1000000 kB
MemAvailable:    5000000 kB
Buffers:          200000 kB
Cached:          3000000 kB
SwapTotal:       4000000 kB
SwapFree:         400000 kB
===DISK===
文件系统       类型        1的块        已用        可用 容量 挂载点
/dev/sda3      ext4 100000000000 79000000000 21000000000  79% /
overlay        overlay 100000000000 79000000000 21000000000  79% /var/lib/docker/rootfs/overlayfs/abc
tmpfs          tmpfs   800000000   1000000   799000000   1% /run/user/0
/dev/sda2      vfat   1000000000   10000000  990000000   1% /boot/efi
===DISK_INODE===
Filesystem      Inodes   IUsed   IFree IUse% Mounted on
/dev/sda3      6455296 1364838 5090458   22% /
/dev/sda2            0       0       0     - /boot/efi
===NET===
Inter-|   Receive                                                |  Transmit
 face |bytes    packets errs drop fifo frame compressed multicast|bytes    packets errs drop fifo colls carrier compressed
    lo: 1000 10 0 0 0 0 0 0 1000 10 0 0 0 0 0 0
 ens33: 5000000 1000 0 5 0 0 0 0 2000000 500 0 0 0 0 0 0
docker0: 999999 100 0 0 0 0 0 0 999999 100 0 0 0 0 0 0
vethabc123: 8888 10 0 0 0 0 0 0 8888 10 0 0 0 0 0 0
===PS_CPU===
    PID USER     %CPU %MEM   RSS STAT COMMAND
  612301 root      9.0  5.1 421232 Ssl python
===PS_MEM===
    PID USER     %CPU %MEM   RSS STAT COMMAND
  612301 root      9.0  5.1 421232 Ssl python
===DOCKER_PS===
{"ID":"aaa111222333444","Names":"pwtest-container","Image":"pwtest-app","State":"running","Status":"Up 10 minutes (healthy)","HealthStatus":"healthy","Ports":"0.0.0.0:3001->3000/tcp, [::]:3001->3000/tcp","Labels":"com.docker.compose.project=kst-pwtest,com.docker.compose.service=pwtest","Mounts":"pwtest-data","Networks":"kst-pwtest_default","CreatedAt":"2026-12-11","RunningFor":"10 minutes ago","Size":"1MB"}
{"ID":"bbb111222333444","Names":"pwtest-assistant","Image":"pwtest-assistant:0.5.0","State":"restarting","Status":"Restarting (1) 13 seconds ago","HealthStatus":"unhealthy","Ports":"","Labels":"com.docker.compose.project=kst-pwtest,com.docker.compose.service=pwtest-assistant","Mounts":"pwtest-assistant-data","Networks":"kst-pwtest_default","CreatedAt":"2026-12-11","RunningFor":"10 minutes ago","Size":"1MB"}
{"ID":"ccc111222333444","Names":"old-job","Image":"alpine","State":"exited","Status":"Exited (0) 2 days ago","HealthStatus":"none","Ports":"","Labels":"","Mounts":"","Networks":"","CreatedAt":"2026-12-09","RunningFor":"2 days ago","Size":"0B"}
===DOCKER_INFO===
{"ServerVersion":"29.6.2","Images":20,"Driver":"overlayfs","Containers":3,"ContainersRunning":1,"ContainersPaused":0,"ContainersStopped":2}`;

test('parseByteString and parsePercent parse Docker human units', () => {
  assert.equal(parseByteString('104.3MiB'), Math.round(104.3 * 1024 * 1024));
  assert.equal(parseByteString('7.75GiB'), Math.round(7.75 * 1024 ** 3));
  assert.equal(parseByteString('2.11GB'), Math.round(2.11 * 1000 ** 3));
  assert.equal(parseByteString('0B'), 0);
  assert.equal(parseByteString('invalid'), null);
  assert.equal(parsePercent('5.07%'), 5.07);
  assert.equal(parsePercent('-'), null);
});

test('CPU stat parsing and delta computation', () => {
  const s1 = parseCpuStatLine('cpu  1000 100 500 8000 400 0 0 0');
  const s2 = parseCpuStatLine('cpu  1020 100 510 8060 410 0 0 0');
  const usage = computeCpuUsage(s1, s2);
  assert.equal(usage.totalPct, 30);
  assert.equal(usage.userPct, 20);
  assert.equal(usage.systemPct, 10);
  assert.equal(usage.iowaitPct, 10);
});

test('parseProbeOutput parses Chinese df, filters virtual FS/NICs, and merges network rates', () => {
  const t1 = 1000000;
  const r1 = parseProbeOutput(SAMPLE_PROBE, null, t1);
  assert.equal(r1.snapshot.meta.hostname, 'admin1-VMware20-1');
  assert.equal(r1.snapshot.cpu.cores, 4);
  assert.equal(r1.snapshot.cpu.totalPct, 30);
  assert.equal(r1.snapshot.memory.usedPct, 37.5);
  assert.equal(r1.snapshot.memory.swapUsedPct, 90);
  assert.equal(r1.snapshot.disks.length, 2);
  assert.equal(r1.snapshot.disks[0].mountpoint, '/');
  assert.equal(r1.snapshot.disks[0].inodePct, 22);
  assert.equal(r1.snapshot.disks[1].inodePct, null);
  assert.deepEqual(
    r1.snapshot.network.interfaces.map((i) => i.name),
    ['ens33'],
  );
  assert.equal(r1.snapshot.network.totalRxBytesPerSec, null);

  // Second sample 10 seconds later with updated bytes
  const secondProbe = SAMPLE_PROBE
    .replace('ens33: 5000000 1000 0 5 0 0 0 0 2000000', 'ens33: 5500000 1050 0 5 0 0 0 0 2200000');
  const r2 = parseProbeOutput(secondProbe, r1.probeContext, t1 + 10000);
  assert.equal(r2.snapshot.network.totalRxBytesPerSec, 50000);
  assert.equal(r2.snapshot.network.totalTxBytesPerSec, 20000);
  assert.equal(r2.snapshot.processes.byCpu[0].command, 'python');
  assert.equal(r2.snapshot.processes.byCpu[0].rssBytes, 421232 * 1024);
});

test('mergeDockerStats merges stats, deduplicates ports, and sorts abnormal containers first', () => {
  const { snapshot } = parseProbeOutput(SAMPLE_PROBE, null, 1000000);
  const statsOut = [
    JSON.stringify({
      ID: 'aaa111222333444',
      CPUPerc: '0.14%',
      MemPerc: '1.31%',
      MemUsage: '104.3MiB / 7.75GiB',
      NetIO: '1.3MB / 533kB',
      BlockIO: '30.3MB / 0B',
      PIDs: '11',
    }),
  ].join('\n');

  const merged = mergeDockerStats(snapshot.docker.containers, statsOut);
  assert.equal(merged.containers[0].name, 'pwtest-assistant');
  assert.equal(merged.containers[0].abnormal, true);
  assert.equal(merged.containers[1].name, 'old-job');
  assert.equal(merged.containers[2].name, 'pwtest-container');
  assert.deepEqual(merged.containers[2].ports, ['3001->3000/tcp']);
  assert.equal(merged.containers[2].composeProject, 'kst-pwtest');
  assert.equal(merged.containers[2].cpuPct, 0.14);
  assert.equal(merged.summary.abnormal, 1);
  assert.equal(merged.summary.running, 1);
  assert.equal(merged.summary.stopped, 1);
});

test('parseDockerDfOutput and parseDockerInspectSummary redact Env values', () => {
  const df = parseDockerDfOutput(
    '{"Active":"12","Reclaimable":"609.9MB (4%)","Size":"12.79GB","TotalCount":"20","Type":"Images"}',
  );
  assert.equal(df[0].type, 'Images');
  assert.equal(df[0].totalCount, 20);
  assert.ok(df[0].reclaimableBytes > 600_000_000);

  const inspectJson = JSON.stringify([
    {
      Id: '2315c1bed4b0b446',
      Name: '/pwtest-assistant',
      Created: '2026-12-11T03:52:55Z',
      Config: {
        Image: 'pwtest-assistant:0.5.0',
        Cmd: ['dsh', 'web'],
        Entrypoint: ['/opt/assistant/entrypoint.sh'],
        WorkingDir: '/opt/assistant',
        Env: ['SECRET_TOKEN=super-secret-do-not-leak', 'NODE_ENV=production'],
      },
      State: {
        Status: 'restarting',
        Running: false,
        Restarting: true,
        ExitCode: 1,
        OOMKilled: false,
        Health: {
          Status: 'unhealthy',
          FailingStreak: 3,
          Log: [{ Start: '2026-12-11', End: '2026-12-11', ExitCode: 1, Output: 'connection refused' }],
        },
      },
      RestartCount: 5,
      HostConfig: { RestartPolicy: { Name: 'unless-stopped' } },
      Mounts: [{ Type: 'volume', Name: 'pwtest-assistant-data', Destination: '/data', RW: true }],
      NetworkSettings: { Ports: { '3000/tcp': [{ HostIp: '0.0.0.0', HostPort: '3001' }] }, Networks: { default: {} } },
    },
  ]);

  const summary = parseDockerInspectSummary(inspectJson);
  assert.equal(summary.name, 'pwtest-assistant');
  assert.equal(summary.exitCode, 1);
  assert.equal(summary.failingStreak, 3);
  assert.deepEqual(summary.envKeys, ['SECRET_TOKEN', 'NODE_ENV']);
  assert.equal(JSON.stringify(summary).includes('super-secret-do-not-leak'), false);
});

test('evaluateHealth raises appropriate alerts for disk, swap, and abnormal containers', () => {
  const { snapshot } = parseProbeOutput(SAMPLE_PROBE, null, 1000000);
  const health = evaluateHealth(snapshot, {
    cpuWarn: 75,
    cpuCrit: 90,
    memWarn: 80,
    memCrit: 92,
    swapWarn: 80,
    swapCrit: 95,
    diskWarn: 75,
    diskCrit: 90,
  });
  assert.equal(health.status, 'critical');
  assert.ok(health.alerts.some((a) => a.category === 'container' && a.level === 'critical'));
  assert.ok(health.alerts.some((a) => a.category === 'disk' && a.level === 'warning'));
  assert.ok(health.alerts.some((a) => a.category === 'swap' && a.level === 'warning'));
});
