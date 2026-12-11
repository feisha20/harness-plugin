# Harness 插件集合

用于开发和维护 DeepSeek Harness 插件。每个插件拥有独立目录、依赖、构建与使用说明。

## 插件目录

| 插件 | 目录 | 功能 |
| --- | --- | --- |
| ACP 会员额度仪表盘 | [acp-quota-dashboard](acp-quota-dashboard/) | 在模型旁显示 Google AI Pro 额度、重置时间和所属账号；保留 ACP Agent 适配能力 |
| 个人工作台 | [dsh-workbench](dsh-workbench/) | 在左侧主菜单提供工作台入口，支持多通道会话采集、事项待办、日报、周报与月报自动生成 |
| 侧栏紧凑布局 | [sidebar-compact-layout](sidebar-compact-layout/) | 系统菜单整行、自定义菜单双列；停用后恢复原布局 |
| 冰火对话 | [conversation-elements](conversation-elements/) | 运行时输入框上沿显示火焰，空闲一分钟后点击破冰 |
| Colab 控制台 | [colab-console](colab-console/) | 管理 Colab 计算单元额度、会话生命周期、远端 GPU/vLLM 服务与本机 SSH 隧道 |
| 服务器健康监控 | [server-monitor](server-monitor/) | 监控测试服务器 CPU、内存/Swap、磁盘、网络、进程及 Docker 容器健康与日志诊断 |

## 开发约定

- 后续插件按 `插件目录/` 独立组织，在各自目录中安装依赖、开发和打包。
- 不提交 `node_modules`、构建产物、账号凭据、运行日志或个人环境配置。
- 上游派生插件保留来源说明与原有许可。每个插件的兼容性和验证范围以目录内 README 为准。
