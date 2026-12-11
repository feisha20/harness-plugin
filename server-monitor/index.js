import { ServerMonitorService } from './monitor.js';
import { ServerStore } from './store.js';

export const inject = ['webServer', 'tools'];

const API_PREFIX = '/api/server-monitor';

function sendJson(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(body));
}

async function readJsonBody(req, maxBytes = 128 * 1024) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) {
      throw new Error('请求体超出大小限制');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('请求体不是有效的 JSON');
  }
}

export function apply(ctx) {
  const store = new ServerStore(ctx);
  const monitor = new ServerMonitorService(store);

  ctx.effect(() => () => {
    monitor.dispose().catch(() => {});
  });

  async function resolveServerInputForTest(body) {
    const id = String(body?.id || '').trim();
    const stored = id ? await store.getServerWithSecrets(id).catch(() => null) : null;
    return {
      id,
      host: body?.host || stored?.host || '',
      port: body?.port ?? stored?.port ?? 22,
      username: body?.username || stored?.username || 'root',
      authType: body?.authType || stored?.authType || 'password',
      privateKeyPath:
        body?.privateKeyPath !== undefined ? body.privateKeyPath : (stored?.privateKeyPath || ''),
      readOnly: body?.readOnly !== undefined ? Boolean(body.readOnly) : (stored ? Boolean(stored.readOnly) : true),
      password: body?.password || stored?.password || '',
      passphrase: body?.passphrase || stored?.passphrase || '',
    };
  }

  ctx.effect(() =>
    ctx.tools.register({
      name: 'server_health_monitor',
      description:
        '只读查询已配置测试服务器的健康状态：CPU、负载、内存/Swap、磁盘空间/Inode、网络吞吐、Top 进程以及 Docker 容器运行状态、日志与诊断详情。',
      parameters: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: [
              'list_servers',
              'snapshot',
              'container_logs',
              'container_inspect',
              'docker_disk_usage',
            ],
            description: '只读查询操作类型',
          },
          serverId: {
            type: 'string',
            description: '目标服务器 ID 或名称，省略时使用当前默认服务器',
          },
          containerId: {
            type: 'string',
            description: '容器 ID 或名称（container_logs / container_inspect 时必填）',
          },
          tail: {
            type: 'number',
            description: '日志行数（10-500，默认 120）',
          },
          fresh: {
            type: 'boolean',
            description: '是否跳过缓存强制重新采集',
          },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_, value) => [{ type: 'text', text: JSON.stringify(value) }],
      },
      async execute(args) {
        if (args.action === 'list_servers') {
          return store.getPublicState();
        }
        const state = await store.getPublicState();
        let targetId = args.serverId;
        if (targetId && !state.servers.some((s) => s.id === targetId)) {
          const byNameOrHost = state.servers.find(
            (s) => s.name === targetId || s.host === targetId,
          );
          if (byNameOrHost) targetId = byNameOrHost.id;
        }
        switch (args.action) {
          case 'snapshot':
            return monitor.getSnapshot(targetId, { fresh: Boolean(args.fresh) });
          case 'container_logs':
            return monitor.getContainerLogs(targetId, args.containerId, {
              tail: args.tail || 120,
            });
          case 'container_inspect':
            return monitor.inspectContainer(targetId, args.containerId);
          case 'docker_disk_usage':
            return monitor.getDockerDiskUsage(targetId, { fresh: Boolean(args.fresh) });
          default:
            throw new Error(`未知操作: ${args.action}`);
        }
      },
    }),
  );

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'prefix',
      path: API_PREFIX,
      async handler(req, res) {
        if (
          req.headers['sec-fetch-site'] === 'cross-site' ||
          (req.headers.origin && req.headers.origin !== ctx.webServer.getOrigin())
        ) {
          return sendJson(res, 403, { error: '请从 DSH 看板访问' });
        }

        const url = new URL(req.url || '/', 'http://127.0.0.1');
        let subPath = url.pathname;
        if (subPath.startsWith(API_PREFIX)) {
          subPath = subPath.slice(API_PREFIX.length) || '/';
        }
        const method = (req.method || 'GET').toUpperCase();

        try {
          if (method === 'GET' && (subPath === '/' || subPath === '/state')) {
            return sendJson(res, 200, await store.getPublicState());
          }
          if (method === 'GET' && subPath === '/snapshot') {
            const serverId = url.searchParams.get('serverId') || '';
            const fresh = url.searchParams.get('fresh') === '1';
            const includeStats = url.searchParams.get('stats') !== '0';
            return sendJson(
              res,
              200,
              await monitor.getSnapshot(serverId, { fresh, includeStats }),
            );
          }
          if (method === 'GET' && subPath === '/docker/df') {
            const serverId = url.searchParams.get('serverId') || '';
            const fresh = url.searchParams.get('fresh') === '1';
            return sendJson(res, 200, await monitor.getDockerDiskUsage(serverId, { fresh }));
          }
          if (method === 'GET' && subPath === '/containers/logs') {
            const serverId = url.searchParams.get('serverId') || '';
            const containerId = url.searchParams.get('id') || '';
            const tail = Number(url.searchParams.get('tail') || 120);
            return sendJson(
              res,
              200,
              await monitor.getContainerLogs(serverId, containerId, { tail }),
            );
          }
          if (method === 'GET' && subPath === '/containers/inspect') {
            const serverId = url.searchParams.get('serverId') || '';
            const containerId = url.searchParams.get('id') || '';
            return sendJson(res, 200, await monitor.inspectContainer(serverId, containerId));
          }

          if (method !== 'POST') {
            return sendJson(res, 405, { error: '请求方法无效' });
          }

          const body = await readJsonBody(req);

          if (subPath === '/servers/test') {
            const candidate = await resolveServerInputForTest(body);
            const probe = await monitor.testConnection(candidate);
            if (candidate.id) {
              await store.updateServerMeta(candidate.id, {
                hostname: probe.hostname,
                osName: probe.osName,
                dockerVersion: probe.dockerVersion,
                lastTestedAt: new Date().toISOString(),
                lastTestOk: true,
                lastTestMessage: `连接成功 (${probe.latencyMs}ms)`,
              });
            }
            return sendJson(res, 200, probe);
          }

          if (subPath === '/servers/save') {
            const prevServer = body?.id
              ? await store.getServerWithSecrets(body.id).catch(() => null)
              : null;
            let probe = null;
            if (body?.autoTest !== false) {
              try {
                const candidate = await resolveServerInputForTest(body);
                probe = await monitor.testConnection(candidate);
              } catch (err) {
                probe = { ok: false, error: err?.message || '连接测试失败' };
              }
            }
            if (prevServer) {
              await monitor.closeControlMaster(prevServer);
              monitor.clearServerRuntime(prevServer.id);
            }
            const { state: nextState, savedId } = await store.saveServer({
              ...body,
              ...(probe?.ok
                ? {
                    hostname: probe.hostname,
                    osName: probe.osName,
                    dockerVersion: probe.dockerVersion,
                    lastTestedAt: new Date().toISOString(),
                    lastTestOk: true,
                    lastTestMessage: `连接成功 (${probe.latencyMs}ms)`,
                  }
                : probe
                  ? {
                      lastTestedAt: new Date().toISOString(),
                      lastTestOk: false,
                      lastTestMessage: probe.error,
                    }
                  : {}),
            });
            return sendJson(res, 200, { state: nextState, savedId, testResult: probe });
          }

          if (subPath === '/servers/select') {
            return sendJson(res, 200, await store.selectServer(body?.serverId));
          }

          if (subPath === '/servers/delete') {
            const { state: nextState, removed } = await store.deleteServer(body?.serverId);
            await monitor.closeControlMaster(removed);
            monitor.clearServerRuntime(removed.id);
            return sendJson(res, 200, nextState);
          }

          if (subPath === '/settings') {
            const nextState = await store.updateSettings(body);
            if (nextState.activeServerId) {
              monitor.invalidateServerCache(nextState.activeServerId);
            }
            return sendJson(res, 200, nextState);
          }

          if (subPath === '/containers/action') {
            return sendJson(
              res,
              200,
              await monitor.containerAction(body?.serverId, body?.containerId, body?.action),
            );
          }

          return sendJson(res, 404, { error: '接口路径不存在' });
        } catch (err) {
          return sendJson(res, 400, { error: err?.message || '操作失败' });
        }
      },
    }),
  );
}
