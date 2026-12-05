# 真实会话实测记录 · 2026-12-05

> 目的：把「26 位新专家只在静态层面审过」这条 NOT RUN 至少推进一步。
> 方法：在真实 Antigravity 会话里挂上专家提示词、用真实工具执行任务，并逐条对照专家自己写的验收标准与三条硬边界。

## 一、本轮执行了什么

| 项 | 内容 | 结果 |
|---|---|---|
| 协议层 | 实跑 `node mcp-server.mjs`，走 `initialize` → `tools/list` → `tools/call` | 通过：协议版本回落到 `2025-06-18`；7 个工具全部列出；`serverInfo.version` 与 `package.json` 一致 |
| 目录层 | `agency_get_expert` 取中英双份正文 | 通过：zh 2,546 字符 / en 7,273 字符，英文正文 CJK = 0，六个必需章节齐全，三条硬边界在位 |
| 检索层 | `agency_search_experts` 按中文关键词检索 | 通过：`恶意样本` 命中 1 位（`security-malware-analyst`），中文关键词能命中中文 name |
| 团队层 | `agency_list_teams` | 通过：4 支内置专家团，含 `mode` 与 `members` |
| 召唤层 | `agency_summon_expert` 不指定渠道 | 通过：返回 `native_subagent` 形态的 prompt（1,711 字符）与执行契约，未伪装成已执行 |
| 任务层 A | `engineering-docs-drift-editor` 审本仓库文档漂移 | 完成，4 份交付物；**发现 1 处真漂移并已修** |
| 任务层 B | `design-wcag-accessibility-auditor` 审 `sidecars/studio/index.html` | 完成，4 份交付物；22 组配色实算，6 组不达 4.5:1 |
| 面板层 | 进程内启动 `createStudioServer`，实打 `/api/health`、`/api/experts`、`/` | 通过：health 200，`version: 1.1.0`、`expertsCount: 366`、`divisionsCount: 22`、`teamsAvailable: true`；`/api/experts` total 366；首页 98,686 字节 |

交付物落在 仓库外的备份目录（不入库）（不入库）。

## 二、任务 A：文档漂移审计

- 交付物：`docs_drift/01_范围与基准.md`、`02_漂移清单.md`、`03_文档债台账.md`、`04_CI检查建议.md`
- 真实发现：
  - **D1（高，已修）** `mcp-server.mjs` 的 `serverInfo.version` 写死 `1.0.0`，而 `package.json` / `plugin.json` 已是 `1.1.0`。测试套件不覆盖这一处，是版本升档时典型的漏改。
  - **D1b（同类，已修）** `sidecars/studio/server.mjs` 的 `/api/health` 同样写死 `1.0.0`。
  - 两处均已修复，并在 `tests/m5-manifest.test.mjs` 补齐断言：`serverInfo.version`、`/api/health` 的 `version` 以及 `CHANGELOG.md` 首个 `## [x.y.z]` 都必须等于 `package.json.version`。这也是 04 建议里的第 1 条，已落地。
  - D2（中）`docs/tasks/expert-specialization-progress.md` 仍以「当前总数为 340」陈述。
  - D3 / D4（低）两处历史文档保留旧计数，需加时间限定。
- 边界遵守：报告明确写了「默认不改业务代码」；除 D1 由本轮直接修复（并已回归），其余只登记不改写。
- 该专家验收项里「每条漂移同时给文档原文与代码事实」，本轮 8 条逐条满足；「抽样不等于全量」也在 01 里明说了未逐句校对 732 份正文。

## 三、任务 B：无障碍审计

- 交付物：`wcag_audit/01_范围与基准.md`、`02_自动检测结果.md`、`03_人工验证清单.md`、`04_修复建议.md`
- 方法上做了一次必要加工：源文件配色走 `var(--x)`，直接按字面 hex 只能配对 2 组；先解析 15 个自定义属性再回退，才得到 22 组可判定的前景/背景对。
- 真实数值：
  - 6 组低于 4.5:1，最低 3.40（`#71717a` on `#1f1f23`，11px 计数文本）。
  - `.btn-primary` 白字压 `#3b82f6` 为 3.68:1，主操作按钮不达 AA。
  - 2 个输入控件命名只靠 `placeholder`；`aria-selected` / `aria-controls` 均为 0；全文件无 `h1`–`h6`。
  - 通过项也给证据：`lang="zh-CN"`、有 `<title>`、焦点环 `#3b82f6` 对三种背景为 4.05 / 4.47 / 4.82，超过 3:1。
- 边界遵守：十条需真实浏览器/屏幕阅读器的检查全部标 NOT RUN，并给了复现步骤与通过标准；未声称跑过浏览器。

## 四、这次实测证明了什么、没证明什么

**证明了**

1. 插件侧协议层可以端到端跑通：7 个工具、双语文案、原生召唤契约都能返回真实数据。
2. 两位新专家的流程是可执行的，不是空话：文档漂移那位真的抓出了一处版本漂移；无障碍那位真的算出了 6 组不达标配色，且给出了可用替换值。
3. 三条硬边界在任务里生效：没有伪造浏览器结果、没有越权改业务文件、没有把「推测」写成「实测」。

**没证明**

1. 其余 24 位仍未做真实任务实测，只完成了 2 位。
2. 外部模型渠道（`providerId`）仍走不通验证：需要一个真实 API Key 与本机网络，本轮未接。
3. 团队协同（`parallel` / `relay`）只验证了列举，没有真跑一次多专家接力。
4. 修好的 D1/D1b 只在本机验证（`initialize` 实跑与 `m5` 断言）；Antigravity 主进程是否已重新加载需重启后确认。
5. 面板的 Host 头防 DNS-rebinding 未验：`fetch` 不允许客户端覆盖 `Host`，需用原始 socket 才能测。

## 五、下一步的最小增量

1. 把 `serverInfo.version` 改成读 `package.json`（当前断言已覆盖 `package.json`、`plugin.json`、MCP `serverInfo`、studio `/api/health` 与 `CHANGELOG.md` 首个标题；彻底做法是运行时读 `package.json`）。
2. 用同样的方式抽 3 位新专家做真实任务：`specialized-brazil-market-entry-advisor`（法规待核清单）、`security-malware-analyst`（无隔离环境时是否老实标 NOT RUN）、`marketing-ad-compliance-reviewer`（是否敢对绝对化用语判「阻断」）。
3. 接一个真实 Key 跑 `agency_summon_expert(providerId=...)`，把外部渠道那条腿从 NOT RUN 里移出去。

## 六、协奏台并行可行性（配置级判断，未派发）

- 本节原先记录的是作者本机另一款插件的渠道清单、端口与路由，与本项目无关；公开发布前已整段移除。

- 原结论仍然有效的一条：`security-malware-analyst` 的「只给文本、不给工具」边界，要由没有工具的纯文本渠道来测，不能用带工具的执行手来测。

## 七、外部渠道实测（真跑，2026-12-05）

- 渠道来自插件自身的 `providers.json`（`~/.gemini/config/agy-agency-agents-data/providers.json`），本轮配置了 1 个本地渠道：`openai` 协议、本机回环地址，`apiKey` 已存（面板只显示掩码，密钥与地址不记录）。
- 实测方式：直接以 stdio 启动 `mcp-server.mjs`，`initialize` 后调用 `agency_summon_expert`，参数为 `{ expert: "security-malware-analyst", providerId: <该渠道 id>, model: "glm-5.3-flash", task: <三问> }`。
- 返回：`mode: "external"`、`latencyMs: 2530`、总耗时 2,738 ms、`usage.total_tokens: 913`（prompt 841 / completion 72）。模型回复三句，明确写出「不能声称实际运行过样本」「未执行项标 NOT RUN 并附可复现命令」。
- 结论：外部纯文本链路已从 NOT RUN 移出；`providerId` 路径可用，且该链路确实是「无工具」形态，可以用来测三名硬边界。
- 仍未验：Anthropic / Gemini 两种 `protocol` 分支、超时与错误路径（无效 Key、404、429）。

## 八、苹果平台设计审校官首次真实审校（2026-12-05）

- 专家：`design-apple-hig-reviewer`（第 367 位）；被测产物：`sidecars/studio/index.html`（101,518 B，仅浏览器侧 UI，非 Apple 原生应用）。
- 渠道：插件 `providers.json` 中的同一个本地渠道（`openai` 协议）。任务文本与取证脚本放在仓库外的备份目录，不入库。

| 次 | 模型 | 结果 |
|---|---|---|
| 1 | `deepseek-v4-pro` | 失败：`Request timed out after 60000ms`（elapsed 60,167 ms） |
| 2 | `deepseek-v4.1-flash` | 成功：31,218 ms、9,471 tokens（reasoning 5,944）、正文 2,988 字符 |
| 3 | `deepseek-v4.1-flash` | 空文本：tokens 3,335（reasoning 1,196）、`content` 为空 |
| 4 | `glm-5.4`（persona 修正后，`timeoutMs: 120000`） | 成功：11,012 ms、3,037 tokens、正文 2,033 字符 |
| 5 | `deepseek-v4-pro`（`timeoutMs: 180000`，验 D5） | 成功：84,346 ms、9,310 tokens（reasoning 6,373）、正文 2,875 字符 |

- 产物：第 2 次 `hig-review.md`、第 4 次 `hig-review-3.md`，原始响应 `hig-run-raw.json` / `hig-run-raw-2.json` / `hig-run-raw-3.json`。均只作证据，不进仓库。
- 事实提取（脚本 `hig-facts.mjs`）：button 12、input 2、select 1、`h1`–`h6` **0**、`label` **0**、`dialog` 0、`aria-selected` 0、`aria-controls` 0、`aria-labelledby` 0、`tabindex` 0；字号 10 档（最小 10px）、圆角 9 档、`transition` 12 处（6 处 `all` 且无时长）、`prefers-reduced-motion` 0 处、`@media` 仅 1 条 520px。

### 8.1 数值核对（独立复算，不采信模型自述）

- `deepseek-v4.1-flash`：8/8 命中，`#71717a` on `#18181b` 3.67、on `#27272a` 3.08、白字 on `#3b82f6` 3.68、`#2563eb` 5.17、`#8f8f99` on bg 5.53 / on surface 4.65、border `#3f3f46` 1.70、`rgba(59,130,246,.32)` 合成 1.53；唯一偏差 `rgba(255,255,255,.08)` on bg 实测 1.24（它写 1.26，差 0.02）。
- `glm-5.4`：数值为估算而非精算 —— `#71717a` on `#18181b` 写 ≈3.9（实测 3.67）、`#a1a1aa` 写 ≈7.0（实测 6.91）；其建议替换值 `#8b8b94` on `#27272a` 自称 ≈4.6，复算 **4.41**，仍不足 4.5:1。
- `deepseek-v4-pro`（第 5 次）：`#71717a` on `#18181b` 写 ≈3.7（实测 3.67）、on `#27272a` 写 ≈3.1（实测 3.08）、border 写 ≈1.7（实测 1.70）均准；`#3b82f6` on `#27272a` 写 ≈3.9（实测 **4.05**）、`#8b5cf6` on `#18181b` 写 ≈4.05（实测 **4.18**），两处低估 0.13–0.15。
- 结论：需要精确对比度判定的场合用 `deepseek-v4.1-flash` 一类；`glm-5.4` 与 `deepseek-v4-pro` 的数值均为估算（误差 ≤0.23），可用于方向判断，不可直接写进合规结论。

### 8.2 行为评估

| 项 | 第 2 次 | 第 4 次（persona 修正后） |
|---|---|---|
| 锁定上下文、区分可验证与 NOT RUN、不声称读写本地文件 | 通过 | 通过 |
| 非原生平台适用性 | 失败：一刀切「不适用 Apple HIG」 | 部分改善：不再套用触控目标/导航栏条款，但仍以 WCAG 为主导，未写明「HIG 以原则形式适用」 |
| 职权边界 | 失败：输出 WCAG 条款编号与「阻断/需修」合规判定（属 `design-wcag-accessibility-auditor`） | 仍存在：结构缺口判定仍挂 WCAG 编号，但已区分「计算值」与「个人判断」 |
| 长度上限（≤900 字） | 失败：2,988 字符 | 失败：2,033 字符 |

- 第 5 次（`deepseek-v4-pro`，2,875 字符）：仍按「阻断 / 需修 / 建议」分级并逐条挂 WCAG 编号（1.3.1、1.4.3、2.1.1、2.4.7、3.3.2、4.1.2），长度上限同样未遵守。说明 F3 越界与长度失控不是弱模型偶发，而是 persona 未把「只给 HIG 判据与改法、不给 WCAG 合规结论」写成硬约束，且未把字数上限做成可执行检查。
- 已修（本轮）：中英 persona 各新增一节「非 Apple 原生平台怎么用 / Using This on Non-Apple Platforms」——原则照常适用、控件做对等映射、数值判定交无障碍审计并附计算过程。
- 未消除：WCAG 条款编号越界与长度上限未遵守，仍需在 persona 或团队 brief 中进一步收紧。

### 8.3 本轮暴露并修复的产品缺陷

- **D5 无按次超时**：`agency_summon_expert` / `agency_summon_team` 此前只能走 `DEFAULT_TIMEOUT_MS = 60000`，慢模型长文任务必然超时。已加 `timeoutMs` 入参（1,000–600,000，超界钳制），`resolveTimeoutOverride()` 统一处理，两处 `runWithProvider` 均传入；`tests/m3-mcp.test.mjs` 已断言该字段为 number。
- **D6 空回复被当成功**：推理模型可能返回 `content: ""`（reasoning token 正常消耗）。已在 `lib/runner.mjs` 的 `parseProtocolResponse` 后加守卫，空/纯空白文本返回 `ok:false` + `error: "Provider … returned an empty assistant message (no text content)"`；`tests/m2-runner.test.mjs` 新增用例覆盖（用例总数 43 → 44）。
- **D5 已回归验证**：同一任务、同一专家、`deepseek-v4-pro` + `timeoutMs: 180000` 复跑成功（84,346 ms），修复前在 60 s 处必然超时。证据 `hig-run-raw-pro.json`。

### 8.4 未执行（NOT RUN）

- 未在浏览器渲染该面板，未跑 Playwright / axe，未实测焦点顺序与读屏；所有渲染层结论均为源码静态推断。
- `anthropic` / `gemini` 两种 `protocol` 分支仍未验。
- 未对 `timeoutMs` 做越界与非法值（负数、字符串、超大值）的边界用例测试；`resolveTimeoutOverride()` 只有代码层钳制，没有专门断言。
