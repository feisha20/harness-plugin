# 服务器健康监控 (`@local/server-monitor`)

DeepSeek Harness（DSH）插件，通过免远程侵入的 SSH 采样监控 Linux 测试服务器核心资源与 Docker 容器运行健康状态。无需在目标机器部署 Agent 或安装额外监控服务，也不依赖远端磁盘可写（零远端临时文件）。

## 核心功能

- **主机资源监控**：
  - **CPU 与负载**：总使用率及用户态 / 内核态 / I/O 等待拆分、核心数、型号、1/5/15 分钟 Load Average 与单核负载评估。
  - **内存与 Swap**：物理内存已用/可用（基于 `/proc/meminfo` `MemTotal - MemAvailable`）、Buffers/Cached 及 Swap 占用告警。
  - **磁盘与 Inode**：自动过滤 `tmpfs`、`overlay`、`squashfs`、`devtmpfs` 等虚拟挂载并按设备去重，同时展示磁盘容量占用与 Inode 使用率。
  - **网络吞吐与主机进程**：过滤虚拟网桥/`veth` 统计真实物理网卡入/出速率（B/s）与累计收发/丢包/错包，以及 CPU / 内存占用 Top 进程。
- **Docker 容器健康与排障**：
  - **状态总览与异常优先排序**：区分 `running (healthy)`、`restarting`、`unhealthy`、非 0 退出与正常停止，异常容器置顶并在总览与侧栏高亮告警。
  - **实时资源与空间分析**：通过 `docker stats --no-stream` 展示单容器 CPU%、内存占用、网络/块 I/O 与 PIDs；按需在「存储与进程」页签加载 `docker system df` 统计镜像、卷与构建缓存可回收空间。
  - **日志、Inspect 与快捷操作**：内置日志弹窗（支持行数切换、关键词过滤与复制）、安全脱敏的 `docker inspect` 诊断（退出码、OOMKilled、健康检查最近 5 次失败输出、挂载卷与端口），以及带二次确认的重启 / 启动 / 停止操作。
- **安全与最小权限**：
  - 支持「纯只读观测模式」（`readOnly: true`），后端自动禁止容器启停/重启并在面板隐藏写操作按钮；配合远端 `monitor` 普通用户（不加入 `docker` / `sudo` 组）与 `root` 属主的受限封装脚本 `/usr/local/bin/docker-readonly`（仅放行 `version/ps/stats/info/df/logs/inspect`，并在服务端直接剥离 `Config.Env` 明文变量），实现真正最小权限只读监控。
- **DSH 对话工具联动**：注册只读工具 `server_health_monitor`，支持在对话中直接查询服务器健康快照、容器日志、Inspect 详情与 Docker 空间占用。

## 安全与凭据存储

- 服务器连接地址与密钥均保存在受 `.gitignore` 忽略的 `server-monitor/.local/`（或 DSH `credentials` 服务）中，不会写入仓库源码或回传给浏览器。
- 使用 Node 内置 `execFile('/usr/bin/ssh', ...)` 与本地 `SSH_ASKPASS` 传递密码，不拼接 Shell 字符串；复用 SSH ControlMaster 短路径多路复用连接以降低轮询耗时，并在插件卸载或删除节点时清理连接。
- `docker inspect` 仅返回环境变量键名（`envKeys`），不读取或返回环境变量明文值。

## 安装

在 DSH 中将插件包路径指向本目录的绝对路径即可完成本地挂载（例如通过 `plugin_manager` 的 `install_bundle` 安装 `/Users/linjt/Documents/projects/harness-plugin/server-monitor`）。

## 验证

```bash
cd server-monitor
node --check index.js && node --check store.js && node --check parsers.js && node --check monitor.js && node --check client.js
node --test *.test.js
```
