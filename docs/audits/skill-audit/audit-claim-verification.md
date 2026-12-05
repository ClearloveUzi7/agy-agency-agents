---
title: 对外声明与实现一致性只读审计（audit-claim-verification）
target: <repo>
audit_skill: <host-skills>\audit-claim-verification\SKILL.md
audit_date: 2026-12-05
mode: read-only
---

# `agy-agency-agents` 对外声明与实现一致性只读审计报告

## 总结论

- **审计目标**：核验 `README.md`、`README.zh-CN.md`、`plugin.json`、`sidecars/studio/sidecar.json`、`skills/agency-agents/SKILL.md`、`assets/readme/*.svg` 及 `docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md`（头部/抽样）中的所有对外声明，是否得到当前仓库源码、资产目录与可运行测试的真实支撑。
- **当前放行建议**：**存在 1 项 P0 安全设计边界缺失、6 项 P1 实质失实或功能缺陷、4 项 P2 说明与实现偏差、2 项 P3 建议项**；若对外宣称“支持中英双目录各自审计”“安全托管本地密钥”“产品上线团包含支持/法务评审”“扫描零残留”或“完全无外部插件耦合工作流”，建议先修正声明偏差与关键缺陷后再放量分发。
- **核心验证统计**：
  - 核验声明主题 **16 项**：`成立` **5 项**、`部分成立` **8 项**、`不成立` **3 项**（另附明确列出的 `未验证` 宿主端交互/真机调用项）。
  - 自动化测试实测：在全仓最近变更（`2026-12-04T21:19:33Z`）之后实跑 `npm test`，结果 **11 suites / 41 tests / 41 pass / 0 fail / 0 skipped**（耗时 `55993.79ms`）。

---

## 一、审计范围

本次只读审计严格依据**当前磁盘内容**（含 `2026-12-04T21:09Z–21:19Z` 期间刚更新的 `README.md`、`README.zh-CN.md`、`lib/*.mjs`、`sidecars/studio/server.mjs` 与 `sidecars/studio/index.html`），覆盖：

1. **对外文档与清单**：`README.md`（200 行）、`README.zh-CN.md`（200 行）、`plugin.json`、`mcp_config.json`、`package.json`、`NOTICE`、`LICENSE`、`assets/icon.svg`、`assets/readme/*.svg`（10 个 SVG 文本节点）。
2. **Skill 与审查文档**：`skills/agency-agents/SKILL.md`、`docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md`（仅读第 1–320 行、中段与结尾抽样及关键字流式扫描，未整读 4MB 全文）、`docs/tasks/expert-specialization-contract.md`、`docs/tasks/expert-specialization-progress.md`、`docs/audits/expert-specialization/*`（58 份台账统计与 `review-fixes.md`、`independent-review.json` 抽样）。
3. **资产目录**：`assets/agency-agents-zh/`（22 部门 331 份）与 `assets/agency-agents/`（22 部门 331 份 + `UPSTREAM.md`）、`assets/branding/`（36 张 `.jpg`）。
4. **运行时与工具链代码**：`mcp-server.mjs`（765 行）、`lib/catalog.mjs`（344 行）、`lib/execution-contract.mjs`（19 行）、`lib/frontmatter.mjs`（112 行）、`lib/providers.mjs`（324 行）、`lib/runner.mjs`（558 行）、`lib/state.mjs`（262 行）、`lib/teams.mjs`（356 行）、`sidecars/studio/sidecar.json`（21 行）、`sidecars/studio/server.mjs`（823 行）、`sidecars/studio/index.html`（2,896 行）、`toolbar/*.mjs` 与 `toolbar/preload-buttons.js`、`scripts/export-agy-review.mjs`、`tests/m1`–`m10`（10 个测试文件）。

> **只读守则执行情况**：未修改、删除、移动或重命名仓库内任何既有文件，未更改任何外部 provider / API Key / 本机插件配置；全部临时核对脚本均置于会话隔离目录执行，唯一写入仓库的文件为本报告。

---

## 二、审计方法与等价适配说明

本审计遵循 `audit-claim-verification SKILL.md` 的核心方法，并将其“VPS 源码 vs 现网部署态对拍”框架按本仓库形态做如下等价适配：

| 原 Skill 方法要求 | 本仓库等价适配做法 |
| --- | --- |
| **不凭记忆，落到 `file:line` 与实测值** | 所有声明均逐一对照最新磁盘行号与只读 Node 脚本实测计数；不转抄 `review-fixes.md` / `progress.md` 中的历史结论当作当前无残留证明。 |
| **源码 vs 现网部署态对拍**（对应 `ss`/`ufw`/密钥掩码） | 等价对拍三层：<br>1. **文档声称行为 vs 运行时代码分支**（如 `lib/teams.mjs` 模式与成员、`mcp-server.mjs` `relay` 与 `review` 分支、`sidecars/studio/server.mjs` 端口监听与鉴权分支）；<br>2. **真实本地服务进程与 stdio MCP 实测**（运行 `npm test` 验证真实 JSON-RPC 与 HTTP API）；<br>3. **静态全文扫描计数**（枚举全部 24 个 `.mjs/.js` 文件的 `import`/`process.env`、全量比对 662 份中英提示词与 58 份审修台账）。 |
| **数量类主张必实算** | 编程遍历 22 部门目录文件数、计算 `SKILL.md` 字符/字节数、统计英文 `description` 中文占比及上游 `Memory` 段数、核对 52 批次台账唯一路径数。 |
| **区分“缺陷”与“设计取舍”** | 对文档主动声明的限制（如 `README.zh-CN.md:177` 声明“逐人在真实 Antigravity 会话里的任务质量仍未实测”、`SKILL.md:11` 声明“不调用 `swarm` 工具”）予以认可，只打击与实现/现网矛盾或安全边界不足之处。 |
| **五类判定映射** | 按任务要求以 `成立`、`部分成立`、`不成立`、`未验证` 给出逐条判定，并映射“夸大 / 误导 / 已在最新代码缓解（如 `team.isBuiltin` 与 `baseUrl` 换源阻断）”的现场实情。 |

---

## 三、核验结论总表

| # | 对外声明主题 | 声明出处（示例） | 判定 | 严重级别 | 一句话结论 |
| --- | --- | --- | --- | --- | --- |
| 1 | 专家数量 331、部门 22 及各部门分布 | `README.md:6,12-13,48-62`、`plugin.json:5` | **成立** | — | 中英目录各 22 部门 331 文件，slug 一一对应，各部门计数 0 误差。 |
| 2 | Skill < 1,000 字符 | `README.md:32,161`、`README.zh-CN.md:32,161` | **成立** | — | `skills/agency-agents/SKILL.md` 实测 892 字符（CRLF）/ 880 字符（LF）。 |
| 3 | 零第三方运行时依赖（Node >= 20） | `README.md:14,17,103`、`package.json` | **成立** | — | 24 份源码 0 个第三方 npm 导入，仅用 `node:*` 与原生 `fetch`。 |
| 4 | `npm test` 存在且可跑（41 项） | `README.md:129,182-186` | **成立** | P3 | 最近改动后实测 11 suites / 41 tests 全过（55.99s）；`m6` 未删临时目录且新缺陷缺回归用例。 |
| 5 | `v3` 全集导出与未逐人实测说明 | `docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md:6`、`README.md:175-177` | **成立** | — | 52 份台账确覆盖 331 路径，`independent-review.json` 含 44 条，且诚实标明未逐人实测任务表现。 |
| 6 | **4 支内置专家团的名称、模式与成员** | `README.md:66-71`、`README.zh-CN.md:66-71` | **不成立** | **P1** | `product-launch` 与 `security-audit` 的 `mode` 写反，且 `product-launch` 无“支持/法务”成员。 |
| 7 | **中英双语且“两份目录各自审计过”** | `README.md:17,34,62`、`README.zh-CN.md:17,34` | **不成立** | **P1** | 仅中文目录做过 AGY 审读重写；英文目录 259 份保留上游跨会话记忆/外端残留，且 `en` 元数据返回中文摘要。 |
| 8 | **外部客户端依赖残留扫描结果为 0** | `README.md:174`、`README.zh-CN.md:174` | **不成立** | **P1** | 中文 `specialized/zk-steward.md:228` 仍残留 `Cursor 规则集...贡献用于 Claude Code、Cursor、Aider`。 |
| 9 | Sidecar 密钥本地脱敏与安全边界 | `README.md:104,141`、`README.zh-CN.md:104,141` | **部分成立** | **P0** | 磁盘明文存储、非官方 Gemini 走 query `?key=`，且未披露 `127.0.0.1:18799` **无 Token 鉴权**桥接端口允许任意本地脚本伪造回环 `Origin` 改配置与消耗额度。 |
| 10 | 团队执行机制（`relay`/`review`/`native_swarm`） | `README.md:33,88,100-105`、`flow.*.svg` | **部分成立** | **P1** | 混合 `relay` 向下一棒传 `"undefined"` 与硬编码“第 1 棒”；`review` 在 MCP（全员并行）与 Sidecar（N-1+1 串行终审）语义分裂；SVG 流程图仍画 `swarm`。 |
| 11 | 无外部插件依赖 vs `toolbar/` 目录 | `README.md:111,152-166`、`README.zh-CN.md:111,152-166` | **部分成立** | **P1** | 文档虽未写“不依赖其他插件”，但漏列根目录 `toolbar/`，其安装与直插功能硬耦合外部插件 `azure-orbit` 并重打包 `app.asar`。 |
| 12 | Sidecar Studio 双视图与能力对称 | `README.md:75-78,100-105`、`sidecar.json:6` | **部分成立** | **P2** | 团队 `isBuiltin` 与 150 条列表分页已修，但 Studio `/api/summon` **不回退原生执行**（直接 400 报错），且选人下拉硬截断 80 条、直插依赖外部 preload。 |
| 13 | MCP 工具表（7 个工具） | `README.md:80-90`、`README.zh-CN.md:80-90` | **部分成立** | **P2** | 工具名与 `agency_manage` 全部 8 个 action 与实现相符，但 `agency_open_ui` 并不直接拉起 UI，仅返回 Markdown 链接文本。 |
| 14 | 环境变量说明完整度 | `README.md:145-148`、`README.zh-CN.md:145-148` | **部分成立** | **P2** | 仅记录 2 个变量，遗漏其余 7 个实际读取变量；`AGENCY_CATALOG_ROOT` 直接指向部门目录时只覆盖 `zhRoot` 不覆盖 `enRoot`。 |
| 15 | 审计计数（53/150/8）与目录描述滞后 | `README.md:163,173`、`README.zh-CN.md:163,173` | **部分成立** | **P3** | 53/150/8 与台账吻合；但目录树写 `tests/ m1–m8`，实际已有 `m1`–`m10` 共 10 个测试文件。 |
| 16 | 宿主真实点击/联网 API/真机表现 | `README.md:134-139,177` | **未验证** | — | 未在 Antigravity 桌面端加载插件、未调用真实收费模型 Key、未对 331 位专家跑真实业务任务。 |

---

## 四、逐条声明核验与发现清单（按严重级别排序）

### 【P0】1. 未披露的 `127.0.0.1:18799` 无 Token 桥接服务导致本地越权读写与密钥存储/Query 暴露风险（判定：**部分成立**）

- **对外声明**：
  - `README.md:104` / `README.zh-CN.md:104`：“`providers.json` 在你的数据目录里；MCP 接口与界面只返回脱敏后的 key（形如 `sk-…abcd`）。”
  - `README.md:141` / `README.zh-CN.md:141`：“密钥只留在本地数据目录，界面与接口一律脱敏显示。”
- **核验证据（源码与实测）**：
  1. `lib/providers.mjs:33-41, 108-120` 与 `lib/runner.mjs:14-43` 确实在返回列表与报错清洗中脱敏 API Key；`lib/providers.mjs:227-233` 也在近期加入了防护：把 `baseUrl` 换到不同 Origin 时若不重传明文 Key 会抛出错误（已缓解旧版换源劫持密钥漏洞）。
  2. **P0 核心缺口**：`sidecars/studio/server.mjs:805-811` 在 Sidecar 主服务监听之后，只要主端口不是 `18799`，就会在 `127.0.0.1:18799` 启动第二个服务器实例：`bridgeServer = createStudioServer({ allowNoToken: true })`。该服务专门供未写进 README 的 `toolbar/preload-buttons.js` 调用。
     - `server.mjs:531-535` 在 `allowNoToken: true` 下**完全跳过 `ANTIGRAVITY_SIDECAR_UI_TOKEN` 校验**，仅调用 `isAllowedLocalOrigin(req, "", { requireOriginForWrites: true })`。
     - `server.mjs:60-92` 的 `isAllowedLocalOrigin` 只检查可任意伪造的 HTTP 请求头 `Origin` 与 `Host`（`server.mjs:485-494`）：任何本机进程或脚本无需 Token，空 `Origin` 即可读取全部 `GET /api/*`（包含 `/api/providers`、`/api/experts`、`/api/teams`）；只要带上 `Host: 127.0.0.1:18799`、`Origin: http://127.0.0.1` 和 `Content-Type: application/json`，即可无鉴权调用全部写接口（篡改/删除自定义专家与团队、批量禁用全部专家、或调用 `/api/summon`、`/api/providers/:id/test` 消耗已绑定外部模型 API Key 额度）。
  3. **密钥持久化与传输暴露面**：`lib/providers.mjs:81` 以明文 JSON 写盘 `providers.json`（POSIX `mode: 0o600` 在 Windows NTFS 上不构成有效 ACL 隔离）；`lib/runner.mjs:99-114` 对非 `*.googleapis.com` 域名（`!isGoogleGeminiHost(clean)`）的 Gemini 兼容网关仍把明文 `apiKey` 拼入 URL `?key=${encodeURIComponent(apiKey)}` query 参数，易留在代理服务器/抓包或 HTTP 访问日志中。
- **修复建议**：
  1. 下线 `server.mjs:805-811` 的 `allowNoToken: true` 无鉴权双端口，或要求 `18799` 桥接端口至少通过随机本地会话密钥 / 系统凭证（如启动期临时共享 secret）完成握手校验，并在 README 透明披露监听端口与安全模型。
  2. 在 README 中明确说明密钥采用本地明文存储且依赖操作系统账户目录隔离，不夸大加密等级；对自定义 Gemini 端点默认改用 Header 传 Key 或显式标注 `?key=` 兼容开关。

---

### 【P1】2. 内置专家团 `product-launch` 与 `security-audit` 的执行模式及成员描述与实现不符（判定：**不成立**）

- **对外声明**：
  - `README.md:66-71` / `README.zh-CN.md:66-71`：
    - `product-launch 产品上线评审团` | 形态：`review` | 适用：“上线前会审：**产品、营销、支持、法务**”（`Launch readiness: product, marketing, support, legal`）
    - `security-audit 安全红蓝对抗团` | 形态：`parallel` | 适用：“同一份设计，攻防两侧同时读”（`Offensive and defensive reading of the same design`）
- **核验证据**：
  - `lib/teams.mjs:29-41` 实际定义：`product-launch` 的 `mode` 为 **`"parallel"`**（不是 `review`），其 5 名 `members` 为 `product-manager`、`design-ux-architect`、`engineering-frontend-developer`、`testing-reality-checker`、`marketing-growth-hacker`——**成员中既没有 `support` 部门专家，也没有 `legal` 部门专家**。
  - `lib/teams.mjs:43-54` 实际定义：`security-audit` 的 `mode` 为 **`"review"`**（不是 `parallel`），包含 4 名安全专家（3 攻防侧 + 1 `security-architect` 收敛优先级）。
- **修复建议**：
  - 统一文档与实现：若以 `lib/teams.mjs` 为真源，立即将 `README.md:69-70` 与 `README.zh-CN.md:69-70` 的形态互换为 `product-launch -> parallel`、`security-audit -> review`，并把 `product-launch` 适用描述修正为“产品、交互、前端、上线验收与增长”；若确实要让 `product-launch` 会审合规与支持，则应补充 `support-*` / `legal-*` 成员并修改 `mode`。

---

### 【P1】3. “中英双语 / 保留为两份各自审计过的目录（各 331 份）”声明与事实严重不符（判定：**不成立**）

- **对外声明**：
  - `README.md:17` / `README.zh-CN.md:17`：“Bilingual prompt bodies (`zh` / `en`)...” / “中英双份提示词...”。
  - `README.md:34` / `README.zh-CN.md:34`：“Kept as two audited catalogs (331 each), so the same slug resolves in either language” / “保留为两份各自审计过的目录（各 331 份），同一 slug 在两种语言下都能解析”。
  - `plugin.json:5`：“内置 331 名中英文领域专家与 22 个专业部门...”。
- **核验证据**：
  1. **英文目录根本未做 AGY 兼容审计**：
     - `docs/tasks/expert-specialization-contract.md:5` 明文写：“英文原稿仅用于澄清原意；本批交付范围是插件默认使用的中文提示词，**不宣称英文版已同步优化**。”
     - `docs/tasks/expert-specialization-progress.md:9-10` 明文写：“中文专家提示词：`assets/agency-agents-zh/<division>/*.md`，共 331 份。不改英文原稿”。
     - 实测全量扫描 331 份 `assets/agency-agents/`（`en`）：含 `NOT RUN` 标记 **0/331**、含 AGY 执行边界（`本次提供`/`invoke_subagent` 等）**0/331**；而**259/331** 份英文文件仍保留上游 `"Identity & Memory"` / `"Memory**:"` / `"across the conversation"` / `"every session"` 虚假记忆模板（例如 `assets/agency-agents/academic/academic-anthropologist.md:14-17`）；仍残留 `Codex` 示例前缀（`assets/agency-agents/project-management/project-management-jira-workflow-steward.md:78`）、`Cursor/Claude Code compatible` 与 `.cursor/skills/` 指示（`assets/agency-agents/specialized/zk-steward.md:208,212`），且 `assets/agency-agents/engineering/engineering-ats-validator-architect.md:269-289` 仍含葡萄牙语段落。
  2. **调用英文 `locale: "en"` 仍返回中文名称与中文描述（代码缺陷）**：
     - 全量扫描 331 份 `assets/agency-agents/*.md`，其中 **328 份**的 YAML frontmatter `description:` 字段是中文（如 `assets/agency-agents/academic/academic-anthropologist.md:3`），英文摘要写在 `descriptionEn:`（第 4 行）。
     - `lib/frontmatter.mjs:104-110` 仅返回 `{ name, description, emoji, color, body }`，**完全丢弃了 `descriptionEn`**；导致实测调用 `getExpertPrompt("academic-anthropologist", "en")` 返回 `name: "人类学家"`、`description: "文化体系、仪式、亲属关系..."`（全中文），只有 `body` 为英文。
  3. **自定义专家与界面/团队非双语**：`lib/catalog.mjs:318-328` 与 `sidecars/studio/index.html:2147-2205` 显示自定义专家仅存储单一 `prompt` 且新建/编辑窗无 `nameEn` 输入框，`locale="en"` 仅回显 `"en"` 字段并原样返回同一段 `prompt`；4 支内置团队、`SKILL.md`、`plugin.json` `suggestedPrompts`、Sidecar Studio UI 亦均为纯中文。
- **修复建议**：
  1. 将 `README.md:34` / `README.zh-CN.md:34` 改为如实表述：“仅中文目录（`assets/agency-agents-zh/`）已完成全量 331 份 AGY 兼容审计与重写；英文目录（`assets/agency-agents/`）目前仅作为上游 MIT 原文对照保留，尚未完成 AGY 边界与跨会话记忆改写”。
  2. 在 `lib/frontmatter.mjs:104-110` 补充解析并返回 `descriptionEn`，并在 `lib/catalog.mjs` 的 `getExpertPrompt(slug, "en")` 中优先返回英文 `nameEn` 与 `descriptionEn`。

---

### 【P1】4. 混合渠道 `relay` 专家团会向后续成员注入 `"undefined"`，且与 `review` 模式双端语义分裂（判定：**部分成立**）

- **对外声明**：
  - `README.md:88,100-105` / `README.zh-CN.md:88,100-105` 宣称 `agency_summon_team` 编排 `parallel` / `review` / `relay`，未绑定渠道回退原生子智能体，两条通道共用同一契约。
- **核验证据**：
  1. **`relay` 模式混绑漏洞（`mcp-server.mjs:372-409` & `173-182`）**：在 `teamObj.mode === "relay"` 的 `for` 循环中，若前置成员未绑定外部渠道（`!member.providerId`），代码向 `results` 推入 `{ mode: "native_subagent", slug, name, role, prompt, task, instruction }`（**无 `ok` 与 `text` 字段**）后直接 `continue` 执行下一棒。下一棒调用 `buildStepTask(args.task, member.role, results)`：
     - 第 174 行 `previousSteps.slice(-1)` 只取上一步，回调函数里 **`index` 恒为 `0`**，导致第 2、3、4 棒拿到的前置标题永远错写为 `### 第 1 棒`；
     - 第 177 行 `const body = step.ok === false ? ... : step.text;` 因 `step.ok` 为 `undefined` 且 `step.text` 为 `undefined`，直接将字面量 **`"undefined"`** 拼入下一位外部模型成员的 `task` prompt 中送往远端 API！
  2. **`review` 模式语义双端分裂**：
     - MCP 入口 `mcp-server.mjs:410-446` 未区分 `review` 与 `parallel`，全员同时并发调用 `runWithProvider`，所有成员仅对照原始 `args.task` 各自输出。
     - Sidecar Studio 入口 `sidecars/studio/server.mjs:423-434` 在 `mode === "review" && memberDescriptors.length >= 2` 时，先并发执行前 `N-1` 名成员（`producers`），再把所有输出聚合喂给最后 1 名成员（`reviewer`）做串行综合终审。两套入口跑同一 `tech-review` 或 `security-audit` 团队会得出不同工作流结果。
- **修复建议**：
  1. 在 `mcp-server.mjs:372-409` 的 `relay` 模式中，一旦遇到首个未绑定渠道的成员（`!member.providerId`），应停在当前可执行的边界：返回已完成的外部前缀步骤，以及待原生 `invoke_subagent` 接力的后续步骤模板与交接说明（或要求全部成员均有渠道才自动连续接力），禁止把 `undefined` 传给下游成员；同时用 `previousSteps.length` 修正 `第 K 棒` 编号。
  2. 统一 `mcp-server.mjs` 与 `sidecars/studio/server.mjs` 对 `review` 模式的定义（全员独立评审并由调用方汇总，或均采用 `N-1 + 1` 架构），并更新文档准确描述 `review` 运行方式。

---

### 【P1】5. “外部客户端依赖残留扫描结果为 0”声明不成立（判定：**不成立**）

- **对外声明**：
  - `README.md:174` / `README.zh-CN.md:174`：“外部客户端依赖残留扫描（Claude/Cursor/Codex 路径、`TodoWrite`、硬编码绝对路径、「记得每一次会话」）结果为 0。”（`Residual scan for foreign-client assumptions (Claude/Cursor/Codex paths, TodoWrite, hard-coded absolute paths, "remember every session") returns zero.`）
- **核验证据**：
  - 虽 `docs/tasks/expert-specialization-progress.md:38` 实际只扫了 `.cursor/skills`、`claude_desktop_config.json`、`codex/feature/` 等窄词表，但 `README` 将其泛化宣称为通用外端残留扫描“结果为 0”。
  - 实测扫描全量 `assets/agency-agents-zh/` 发现：`assets/agency-agents-zh/specialized/zk-steward.md:228` 仍直接包含未清除的外端归属说明：
    `*起源*：从 Cursor 规则集（core-entry）中抽象而来，用于 Luhmann 风格的 Zettelkasten。贡献用于 Claude Code、Cursor、Aider 和其他智能体工具。适用于使用原子笔记和显式链接来构建或维护个人知识库的场景。`
  - 另按 `NOT RUN` 关键词统计，331 份中文专家中有 330 份含 `NOT RUN`，仅 `assets/agency-agents-zh/specialized/grant-writer.md` 未出现该字样（经查其第 467–481 行已完成场景化改写，使用“未满足项明确列出”“实际未做标记”类语义，属正文写法差异而非漏改）。
- **修复建议**：
  1. 清理 `assets/agency-agents-zh/specialized/zk-steward.md:228` 中与客户端绑定相关的旧说明。
  2. 修改 `README.md:174` / `README.zh-CN.md:174`，写明实际扫描的具体关键词/路径集合（来自 `progress.md:38`），并在 `tests/` 增加基于宽词表（`Claude Code`/`Cursor`/`Codex`/`TodoWrite` 等带排除白名单）的 CI 守门测试。

---

### 【P1】6. 漏列根目录 `toolbar/` 及对外部插件 `azure-orbit` 的隐性硬耦合（判定：**部分成立**）

- **对外声明**：
  - 文档未直接写出“不依赖其他插件”的字面原话，但 `README.md:111,152-166`、`README.zh-CN.md:111,152-166` 宣称仅需 Node.js `>= 20.0.0` 与 Antigravity，且 `Project layout / 目录结构` 树状图仅列出 `assets/`、`lib/`、`sidecars/studio/`、`skills/agency-agents/`、`scripts/`、`tests/`、`mcp-server.mjs`、`plugin.json · mcp_config.json`，完全未提及 `toolbar/`。
- **核验证据**：
  1. 仓库根目录存在 `toolbar/apply.mjs`（33 行）、`toolbar/install.mjs`（66 行）、`toolbar/uninstall.mjs`（41 行）及 `toolbar/preload-buttons.js`（312 行）。
  2. `toolbar/install.mjs:13-31` 与 `toolbar/uninstall.mjs:7-22` 默认读取 `process.env.AGY_ORBIT_PRELOAD` 或硬编码路径 `~/.gemini/config/plugins/azure-orbit/runtime/dist/customPreload.js`，未安装 `azure-orbit` 时直接报错退出：`Please install/enable azure-orbit first, or set AGY_ORBIT_PRELOAD.`（第 30 行）。
  3. `toolbar/apply.mjs:12, 29-30` 直接调用 `~/.gemini/config/plugins/azure-orbit/runtime/scripts/deploy.mjs`，执行修改并重新打包 Antigravity 的 `app.asar`（高风险宿主补丁操作）。
  4. `sidecars/studio/index.html:1286-1295` 的快选插入（`postMessage({ type: "agy-agency-insert", ... })`）与 `server.mjs:805-811` 的 `18799` 端口正是为了配合 `toolbar/preload-buttons.js:259-266`；脱离 `azure-orbit` 注入时，点击专家无法直插聊天框，只能回退剪贴板。
- **修复建议**：
  1. 在 `README.md` / `README.zh-CN.md` 的目录结构与可选安装说明中补全 `toolbar/`：明确说明核心 MCP + Sidecar 不依赖其他插件即可独立运行，而可选的工具栏快捷按钮与“点击直插对话框”功能依赖于 `azure-orbit` 插件（或 `AGY_ORBIT_PRELOAD`）并会重打 `app.asar`，给出完整风险提示与 `node toolbar/uninstall.mjs` 回滚命令。

---

### 【P2】7. 流程图 SVG 仍保留 `swarm` 与正文禁令自相矛盾（判定：**部分成立**）

- **对外声明与正文**：
  - `README.md:33` / `README.zh-CN.md:33`、`skills/agency-agents/SKILL.md:11`、`lib/execution-contract.mjs:16` 均反复强调：`native_swarm` 仅是结果模式名，不构成调用 `swarm` 工具的授权，一律通过 `invoke_subagent` 执行。
- **核验证据**：
  - 实测提取 `assets/readme/flow.en.svg` 与 `assets/readme/flow.zh.svg` 的全部 `<text>` 节点，两张图仍在核心分支框里醒目展示 **`"invoke_subagent / swarm"`**，与正文执行契约自相矛盾，易误导阅读者或代理误调 `swarm`。
- **修复建议**：将 `assets/readme/flow.en.svg` 与 `assets/readme/flow.zh.svg` 中的 `"invoke_subagent / swarm"` 改为 `"invoke_subagent"` 或 `"invoke_subagent (native_swarm shape)"`。

---

### 【P2】8. Sidecar Studio “通道一致/原生回退”及管理功能不对等（判定：**部分成立**）

- **对外声明**：
  - `README.md:75-78, 100-105` / `README.zh-CN.md:75-78, 100-105` 宣称：快选面板 + 后台管理（按 22 部门批量启停、自定义专家与团队、配置外部渠道与测试）；并称“两条通道吃同一份专家提示词”“未绑定渠道时退化为原生子智能体执行”。
- **核验证据**：
  1. **近期已修复部分（确认不再成立的旧问题）**：对照最新代码，Sidecar 后台团队列表的“内置/自建”识别（`sidecars/studio/index.html:2265-2266` 已改为 `const isBuiltinTeam = Boolean(team.isBuiltin || team.builtin)`，内置团队正确显示 `内置` 且隐藏编辑/删除按钮）及后台专家列表分页（`sidecars/studio/index.html:2056-2057, 2138` 已加入 `adminRenderLimit` 加载更多，不再死锁 150 条）均已修复。
  2. **仍存在的文档与能力偏差**：
     - **Sidecar 无原生回退**：`sidecars/studio/server.mjs:321-325`（单专家）与第 391 行（专家团）规定一旦专家未绑定或未传入 `providerId`，直接抛出 HTTP 400 错误 `"No provider configured or selected"` / `"No provider configured"`，**不像 MCP 那样回退原生执行**；文档应说明“原生回退仅发生在对话/MCP 侧，工作台内直跑试算必须先配置外部渠道”。
     - **能力不对等**：按 22 部门批量启停（`POST /api/experts/division-toggle`，`server.mjs:591-620`）与拉取渠道可用模型列表（`GET /api/providers/:id/models`）及渠道增删改测仅 Sidecar 具备，MCP `agency_manage` 不支持；团队编辑器里的成员挑选列表存在 `matchedAll.slice(0, 80)`（`sidecars/studio/index.html:2391`）静默截断，在 331 人中未提示还有剩余人选需搜索。
- **修复建议**：在 README 明确区分对话 MCP 入口与 Sidecar 面板内试跑的前置条件差异；在 `index.html:2391` 处增加截断数量提示或分组筛选提示。

---

### 【P2】9. `agency_open_ui` 工具实际不主动打开面板（判定：**部分成立**）

- **对外声明**：
  - `README.md:82-90` / `README.zh-CN.md:82-90` MCP 工具表：`agency_open_ui` -> “打开 Sidecar 工作台面板”（`Open the Sidecar Studio panel.`）；`mcp-server.mjs:128` 描述相同。
- **核验证据**：
  - `mcp-server.mjs:28-133` 确含 7 个同名工具，其中 `agency_manage` 的 `enum`（第 107–116 行）及 `handleManage`（第 462–549 行）已完整实现了文档声明的 `enable` / `disable` / `upsert_expert` / `delete_expert` / `upsert_team` / `delete_team` / `bind_model` / `list_providers` 全部操作，README 中 `agency_manage` 一行的描述**成立**。
  - 然而 `mcp-server.mjs:584-593` 中 `agency_open_ui` 并未执行任何进程启动、端口打开或 Antigravity 宿主 RPC 调用，仅仅返回纯文本：
    `"已在侧栏打开 [专家工作台](sidecar://agy-agency-agents/studio/)。"`（第 589 行）。
    它实际依赖 `skills/agency-agents/SKILL.md:12` 要求模型把 `sidecar://agy-agency-agents/studio/` 链接输出到回复中由宿主前端解析。
- **修复建议**：将 README 与 `mcp-server.mjs:128` 中 `agency_open_ui` 的描述修正为“返回 Sidecar 工作台的 `sidecar://` 打开链接指引，由支持该协议的 Antigravity 前端渲染或拉起侧栏”。

---

### 【P2】10. 环境变量文档漏记 7 个变量，且 `AGENCY_CATALOG_ROOT` 直接指部门目录时不覆盖英文库（判定：**部分成立**）

- **对外声明**：
  - `README.md:145-148` / `README.zh-CN.md:145-148` 仅列出 `AGENCY_CATALOG_ROOT` 与 `AGY_AGENCY_DATA_DIR` 两个环境变量。
- **核验证据**：
  1. 全仓 `.mjs`/`.js` 代码扫描显示 `process.env` 实际读取 **9 个** 环境变量：
     - 已记录（2 个）：`AGENCY_CATALOG_ROOT`（`lib/catalog.mjs:73`）、`AGY_AGENCY_DATA_DIR`（`lib/providers.mjs:14`、`lib/state.mjs:13`、`lib/teams.mjs:77`）。
     - 未记录（7 个）：`ANTIGRAVITY_SIDECAR_UI_TOKEN`、`ANTIGRAVITY_SIDECAR_AUTH_TOKEN`、`ANTIGRAVITY_SIDECAR_WEB_TOKEN`（`sidecars/studio/server.mjs:44-46`）、`SIDECAR_PORT`、`PORT`、`ANTIGRAVITY_SIDECAR_WEB_PORT`（`sidecars/studio/server.mjs:792-794`）、`AGY_ORBIT_PRELOAD`（`toolbar/install.mjs:13`、`toolbar/uninstall.mjs:7`）。
  2. `lib/catalog.mjs:87-99` 中，当用户按常见直觉把 `AGENCY_CATALOG_ROOT` 直接设为某个不含 `agency-agents-zh/` 子目录的自定义部门根目录时，`resolveAssetRoots()` 只将 `zhRoot` 设为 `resolvedOverride`，而 **`enRoot` 仍默默回退到插件自带的 `defaultEn`**（而非空目录或同步覆盖），可能导致跨库混读。
- **修复建议**：补全 README 环境变量表（区分用户级与 Sidecar/Toolbar 运行时变量），并明确提示 `AGENCY_CATALOG_ROOT` 若需同时覆盖中英文库必须包含 `agency-agents-zh/` 与 `agency-agents/` 子目录。

---

### 【P3】11. 文档目录描述 `tests/ m1–m8` 滞后于实际 `m1–m10`（判定：**部分成立**）

- **核验证据**：
  - `README.md:163` / `README.zh-CN.md:163` 的项目结构树仍写 `tests/ m1–m8 suites (node:test)` / `tests/ m1–m8 测试（node:test）`；而 `tests/` 目录实际包含 `m1-catalog.test.mjs` 至 `m10-selection-feedback.test.mjs` 共 **10 个**测试文件。
- **修复建议**：同步更新目录描述为 `m1–m10`。

---

### 【P3】12. 测试覆盖盲区与 `m6` 临时目录残留（判定：**成立**（`npm test` 存在且通过））

- **核验证据**：
  - 最近修改后运行 `npm test` 输出 `tests 41 / suites 11 / pass 41 / fail 0 / skipped 0 / duration_ms 55993.7866`（其中 `M8` 全文比对耗时 `55458.74ms`）。
  - 但存在两处测试工程瑕疵：
    1. `tests/m6-models.test.mjs` 使用 `fs.mkdtempSync` 创建隔离临时目录（源码中 `has rmSync=false`），跑完未清理 `os.tmpdir()/agy-agency-models-*`。
    2. 现有 41 个用例未覆盖上述 P0/P1 缺陷：未测 `18799` 端口鉴权隔离、未测混合渠道 `relay` 传递 `undefined`、未测 `getExpertPrompt(..., "en")` 英文摘要字段、未测 `BUILTIN_TEAMS` 与 README 表格一致。
- **修复建议**：在 `tests/m6-models.test.mjs` 补充 `after(() => fs.rmSync(...))`；为 `relay` 混合中断、`frontmatter` `descriptionEn`、团队清单校验与 `18799` 鉴权补全单测。

---

## 五、已确认“成立”的核心声明证据索引

为避免误杀已认真做好的工作，下列重要声明经本轮实测完全匹配：

1. **部门与专家规模（`成立`）**：`assets/agency-agents-zh/` 与 `assets/agency-agents/` 下均为 22 个部门、331 份 `.md` 文件、slug 集合完全相等（`onlyZh: []`, `onlyEn: []`）；`listExperts()` 返回 331；22 部门各自计数与 `README.md:50-60` / `README.zh-CN.md:50-60` 完全一致（`engineering: 74, specialized: 69, marketing: 45, game-development: 21, gis: 13, security: 12, design: 11, testing: 10, finance: 9, sales: 9, academic: 7, paid-media: 7, project-management: 7, support: 7, company: 6, product: 6, spatial-computing: 6, supply-chain: 4, healthcare: 3, hr: 2, legal: 2, research: 1`）。
2. **Skill 篇幅上限（`成立`）**：`skills/agency-agents/SKILL.md` 实测 892 字符（CRLF）/ 880 字符（LF）、1,634 UTF-8 字节，小于 1,000 字符上限。
3. **零第三方运行时依赖（`成立`）**：`package.json` 无 `dependencies` / `devDependencies` 字段；全仓 24 个 `.mjs/.js` 文件 0 个第三方 npm 导入，HTTP 协议调用基于 Node 原生 `fetch`。
4. **中文专家审读台账数量与局部修复数字（`成立`）**：`docs/audits/expert-specialization/` 共 58 个文件，52 个分片 JSON 共 331 条且全部唯一对应 331 份中文文件、状态全部为 `revised`；`diff-stats.json` 含 331 条；`independent-review.json` 含 44 条（`ok: 25, issues: 19`）；`markdown-lint.json` 含 150 条修复；`review-fixes.md:37-39` 明确记载 53 / 150 / 8 全局修复项且已验证抽样代表（如 `security-threat-intelligence-analyst.md` 损坏 frontmatter 确已修复）。
5. **合规资产与许可文件（`成立`）**：`LICENSE`（Apache-2.0）、`NOTICE`、`plugin.json`、`mcp_config.json`、`sidecars/studio/sidecar.json`、`assets/icon.svg`、`assets/branding/`（36 张 `.jpg`）均实测存在有效。

---

## 六、未验证项（`未验证` / `NOT RUN`）

受“只读审计、不修改外部配置与宿主文件、不伪造真实执行结果”规则限制，以下声明未进行真机/在线实测，统一标为 **`未验证`**：

1. **Antigravity 宿主插件加载与面板联动**：重启 Antigravity 后 `plugin.json`、`mcp_config.json`、`sidecars/studio/sidecar.json`、`skills/agency-agents/SKILL.md` 的真实识别注册流程，以及聊天中输出 `sidecar://agy-agency-agents/studio/` 链接在 Antigravity 宿主 UI 中的实际点击/自动弹开表现（`NOT RUN`）。
2. **Sidecar Web UI 真实浏览器交互**：`sidecars/studio/index.html` 在真实浏览器/WebView 中的 DOM 渲染、样式与交互点击（仅经由 `m4-studio.test.mjs` 验证 HTTP API 及脚本静态核查源码，未做无头浏览器 E2E，`NOT RUN`）。
3. **真实外部商业模型 API 调用与 `modelList` 拉取**：`m2`/`m4`/`m6` 测试均使用本地 HTTP mock，未使用真实 OpenAI / Anthropic / Gemini 密钥发起公网请求（`NOT RUN`）。
4. **`toolbar/apply.mjs` 写入本机 Antigravity `app.asar` 的效果**：遵循只读铁律未执行安装或解包重打脚本（`NOT RUN`）。
5. **331 位专家在真实 Antigravity 对话中的业务任务产出质量**：`README.md:177` / `README.zh-CN.md:177` 自身亦声明该项未逐人实测（`NOT RUN`）。
6. **`v3` 全文 80,656 行与 `v1`/`v2` 历史文档逐行通读**：按范围要求仅读 `docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md` 开头 320 行及中/尾段抽样并用脚本检索关键字，且 `m8-review-doc.test.mjs` 通过实测；`v1`/`v2` 历史审查稿未展开审计（`未验证`）。

---

## 七、可复现实测命令汇总（均在 2026-12-04T21:19Z 最后变更后验证）

```powershell
# 1. 在仓库根目录执行全部 41 项测试（退出码 0，耗时约 56s）
Push-Location '<repo>'; npm test; Pop-Location
```
