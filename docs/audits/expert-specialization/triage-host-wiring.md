# 工具型专家全量分诊：谁真的需要「挂到宿主才生效」

> 范围：`engineering`（82）+ `specialized`（70）= **152** 位，中英各一份
> 时间：2026-12-05　数据：[triage-host-wiring.json](./triage-host-wiring.json)
> 结论：**只有 3 位需要宿主挂载知识，且 3 位都已具备；其余 149 位不需要新增宿主层。**

## 一、判据：什么叫「必须挂到宿主才生效」

不是「专家提到 webhook / 定时任务 / 环境变量」就算，而是**交付物必须被某个外部进程加载、注册或常驻，代码本身才起作用**。按此定义设三档信号：

| 档 | 信号 | 含义 |
|---|---|---|
| 强 | `mcp_config.json` / `mcpServers`；`plugin.json` / `sidecar.json` / `manifest.json`；加载已解压扩展 / `chrome://extensions`；守护进程 / systemd / systemctl / pm2 / nssm / daemon；`app.listen` / uvicorn / gunicorn / 监听端口；crontab / 任务计划程序 / `at -f`；webhook 注册或回调地址登记 | 光有代码不够，还要有人把它接上或一直跑着 |
| 中 | 部署到 / 上线到 / 发布到 / 构建产物；生命周期钩子；常驻后台服务 | 需要发布流程，但不需要改宿主配置 |
| 弱 | 环境变量 / `.env` | 遍地都是，不能作为判据 |

分层规则：出现任一强信号 → 一档；两条中信号 → 二档；一条中信号 → 三档；都没有 → 四档（纯知识/纯代码交付）。

## 二、结果

| 层 | 数量 | 占比 |
|---|---:|---:|
| 一档（需挂载） | 19 | 12.5% |
| 二档 | 0 | — |
| 三档（只需发布流程） | 4 | 2.6% |
| 四档（无需宿主层） | 129 | 84.9% |

## 三、一档 19 位逐条判定

**真正需要宿主挂载知识（3 位，均已具备）**

| 专家 | 已有内容 | 来源 |
|---|---|---|
| `specialized-mcp-builder` | 「AGY 专项适配」：三形态能力表、`mcp_config.json` 结构、Windows `npx` 是 `.cmd`、重启才加载、`mcp-server.mjs` 与 m3 契约 | 本轮 `EXP-04` |
| `engineering-browser-extension-engineer` | 「AGY 本地验证」：`chrome://extensions` 加载未打包、SW 手动 Stop 后唤醒、`extension/` 与 `dist/` | 本轮 `EXP-05` |
| `accounts-payable-agent` | 「配置说明」明确「安装与凭据应由用户通过当前宿主支持的插件管理流程完成，不直接修改其他客户端配置」；先核对宿主开放工具，未提供时只出待人工执行的付款建议 | 既有 |

**误报：域内概念，不是宿主接线（16 位）**

| 专家 | 命中信号 | 实际是什么 | 判定 |
|---|---|---|---|
| `specialized-workflow-architect` | webhook 字样 | 状态表里列「Payment fails → Payment webhook」作为故障场景 | 设计文档，不挂载 |
| `engineering-wordpress-performance` | 定时任务 | 审计 WP 站点时检查 `wp-cron` / Action Scheduler 积压 | 被审对象的属性 |
| `engineering-feishu-integration-developer` | 监听端口 / webhook | 它**做的就是**飞书机器人回调与事件订阅；已写法务级验签、重放防护、发布到应用市场 | 产品本身 |
| `engineering-drupal-shopping-cart` | webhook | 支付网关 IPN 验签与幂等 | 产品本身 |
| `engineering-dingtalk-integration-developer` | webhook | 钉钉开发者后台回调地址、宜搭触发器 | 产品本身 |
| `engineering-identity-access-engineer` | 回调地址 | OAuth 重定向 URL 精确匹配 | 协议要求 |
| `engineering-wechat-mini-program-developer` | 定时任务 | 云函数触发器 | 平台内配置 |
| `engineering-desktop-app-engineer` | daemon | 无匹配行；命中的是打包/更新语义 | 误报（文件 38 行但内容完整） |
| `engineering-technical-writer` | webhook | 技术文档示例里的「订阅 order.confirmed」 | 写作素材 |
| `engineering-developer-tooling-engineer` | 定时任务 | 无匹配行；命中的是「配置优先级」 | 误报（文件 39 行但内容完整） |
| `report-distribution-agent` | 定时任务 | 有一节「定时任务配置」，讲按区域与截止时间分发报告 | 交付物的运行方式，已含沙箱与重试 |
| `lsp-index-engineer` | 守护进程 | 它**要建的就是**索引守护进程；已写「授权时才启动服务器，权限/监听变化单独确认」 | 产品本身 |
| `engineering-codebase-onboarding-engineer` | 定时任务 | 读代码时识别「后台 Worker / 定时任务在哪里改变流程」 | 只读分析 |
| `engineering-wecom-integration-developer` | 回调地址 | 企微回调 HTTPS、加解密、内网穿透提醒 | 产品本身 |
| `engineering-xinchuang-migration-specialist` | 定时任务 | 迁移清点时把数据库定时任务列为对象 | 迁移清单项 |
| `specialized-claim-verification-auditor` | plugin.json | 拿 `plugin.json` 做清单一致性核验；已写「本地通过不等于宿主通过」 | 核验手段，已含宿主口径 |

## 四、三档 4 位

`multi-agent-systems-architect`、`solidity-smart-contract-engineer`、`specialized-developer-advocate`、`engineering-threat-detection-engineer`——都只是「部署/发布」措辞：合约上链、规则下发、社区发版。属于交付流程，不需要改宿主配置，判定不改。

## 五、本轮的实际改动

**专家文件：0 处修改。**

两处曾考虑但判定不改：

1. `accounts-payable-agent` 的示例用 `"command": "npx"`，Windows 上宿主直接 spawn 会 ENOENT。但它同一段已写明「由用户通过宿主支持的插件管理流程完成，不直接修改客户端配置」——给出手改 `cmd /c npx` 的写法等于鼓励绕开插件管理，反而更差。判定：不改，记录在此。
2. `engineering-webassembly-engineer`（1,245 字符）与 `desktop-app-engineer`（38 行）、`developer-tooling-engineer`（39 行）看着薄，实际是密排短段：输入界定、实现方法、验收三节齐全，有 ABI 契约、COOP/COEP 影响、跨平台验收矩阵。判定：不是空壳，不改。

**新增文件：** 本报告 + `triage-host-wiring.json`（含分层名单与信号命中，可复跑）。

## 六、这次分诊测不到的东西

本轴只回答「要不要挂载」。它测不到另一个轴：**专家是否利用了宿主已有的能力**——例如会话浏览器可用于侦察、终端可用于跑构建。`engineering-web-scraping-automation-engineer` 缺的正是这一类（已在 `EXP-05` 补上），但它在本次分诊里落在四档，因为它的交付物不需要挂载。

要覆盖第二轴，判据应换成「专家的验收动作是否依赖宿主能力」：需要看渲染、看网络、看构建产物，却没写「用会话工具验证」的，才需要补。这需要另一套扫描，不在本轮。

**NOT RUN**：宿主重启后新专家在真实会话中的表现；`triage-host-wiring.json` 的阈值未经第二人复核，属启发式分诊，19 位一档已逐条人工判读，其余 133 位仅按信号归档。
