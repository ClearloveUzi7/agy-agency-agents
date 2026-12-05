---
title: agy-agency-agents 防御性安全审计报告
target: <repo>
audit_mode: 只读静态代码与配置审计（Read-Only Defensive Audit）
methodology: <host-skills>\security-audit\SKILL.md（含等价适配）
source_ref: 工作区未提交快照（git rev-parse HEAD 无提交记录，全仓库均为未跟踪文件）
date: 2026-12-05
---

# `agy-agency-agents` 防御性安全审计报告

## 1. 审计范围与基线

- **目标仓库**：`<repo>`（Antigravity 插件：331 位中英文专家提示词、MCP 服务端、Sidecar 工作台及工具栏注入脚本）。
- **源码状态**：经 `git status --short` 与 `git rev-parse HEAD` 核验，仓库尚未产生任何 git commit，当前所有文件均为未跟踪状态；经全仓扫描，不存在符号链接/重解析点（ReparsePoint）。
- **完整审读文件清单**：
  - 入口与清单：`plugin.json`、`mcp_config.json`、`package.json`、`.gitignore`、`skills/agency-agents/SKILL.md`、`README.md`、`README.zh-CN.md`
  - MCP 与核心库：`mcp-server.mjs`、`lib/catalog.mjs`、`lib/execution-contract.mjs`、`lib/frontmatter.mjs`、`lib/providers.mjs`、`lib/runner.mjs`、`lib/state.mjs`、`lib/teams.mjs`
  - Sidecar 与前端：`sidecars/studio/server.mjs`、`sidecars/studio/index.html`（注：仓库不存在 `sidecars/studio/app.js`，前端脚本全部内联于 `index.html` 第 1153–2844 行）、`sidecars/studio/sidecar.json`
  - 工具栏与脚本：`toolbar/preload-buttons.js`、`toolbar/apply.mjs`、`toolbar/install.mjs`、`toolbar/uninstall.mjs`、`scripts/export-agy-review.mjs`
  - 资产与测试：`assets/icon.svg`、`assets/branding/` 文件列表、`assets/readme/*.svg`（脚本标签扫描）、`tests/m1-catalog.test.mjs` ~ `tests/m10-selection-feedback.test.mjs`

## 2. 审计方法与 Skill 等价适配

本审计遵循 `<host-skills>\security-audit\SKILL.md` 及其领域指引（`RECONNAISSANCE.md`、`ATTACK-CLASSES.md`、`DESKTOP-MOBILE-AND-LOCAL-IPC.md`、`WEB-PROTOCOL-AND-AUTH.md`、`CLIENT-SIDE.md`、`AI-AND-LLM.md`、`SUPPLY-CHAIN-AND-RELEASE.md`、`VALIDATION-AND-REPORTING.md`），并按以下规则做等价适配：

1. **输出形态等价适配**：`SKILL.md` 的 Full Audit 模式原设计面向多子代理与独立输出目录（生成 `run-metadata.json`、`coverage-ledger.json`、`findings.json`、`REPORT.md` 等多文件）。结合本次单份交付要求与只读限制，在单份报告内等价保留其核心环节：**侦察（信任边界与入口-汇点测绘）→ 分域狩猎（7 个检查重点）→ 候选门控（要求完整边界、受影响主体/资源与实际后果，过滤纯最佳实践缺失）→ 优先级定级（P0–P3）与最小源码修复**。
2. **安全执行边界（Universal execution safety）**：`SKILL.md` 明确规定，若无法提供 OS 级强沙箱（无外网、空允许列表环境变量、源码只读挂载且写入限于 `scratch/`、明确 CPU/内存/时间限额），**不得执行目标控制代码或测试**，应将动态验证项标为待隔离验证（`未验证`）。当前 Windows PowerShell 环境不具备上述 OS 强沙箱且本次严格只读，因此本报告所有结论均来自静态源码审读，**未启动本地服务、未运行 `npm test`、未向任何外部接口发包**。

### 信任边界总览

| 边界 | 低信任/不可信主体 | 受保护资源 / 权限 | 源码可见最强控制 |
| --- | --- | --- | --- |
| MCP stdio (`mcp-server.mjs`) | 模型对话输入 / 提示词注入后的参数 | 专家/团队配置、外部模型调用额度、专家 prompt 完整性 | `assertSafeIdentifier`、`SAFE_SLUG_RE`、脱敏输出 `list_providers` |
| Sidecar HTTP (`server.mjs`) | 本机同主机其他进程/用户、本机其他端口网页、恶意外部网页（通过 iframe / DNS Rebinding） | `providers.json` 中明文 API Key、`state.json`、`teams.json`、付费模型调用 | 绑定 `127.0.0.1`、`isAllowedLocalOrigin`、主端口 `checkAuth`（但 18799 桥接绕过） |
| 外部模型出站 (`runner.mjs`) | 受污染的 `baseUrl` / 重定向响应 / 上游错误体 | 明文 API Key、内网/云元数据服务、会话文本 | `validateBaseUrl`（仅限 http/https）、`sanitizeErrorMessage` |
| 宿主前端桥 (`preload-buttons.js` ↔ `index.html`) | 恶意嵌套父页面、同机其他页面 | Antigravity 主聊天输入框、系统剪贴板、Sidecar 状态 | `event.origin` 前缀判断、`el()` 纯文本 DOM API |

---

## 3. 逐条安全发现

### [P0] `F-01` 18799 兼容桥关闭 Token 鉴权且更新 `baseUrl` 时保留旧 API Key，导致本机低权限进程可外泄明文密钥

- **位置**：
  - `sidecars/studio/server.mjs:784-790`（`bridgeServer = createStudioServer({ allowNoToken: true })`）
  - `sidecars/studio/server.mjs:510-514` 与 `60-101`（`allowNoToken` 旁路 `checkAuth`；`isAllowedLocalOrigin` 第 64 行 `if (!origin) return true`）
  - `sidecars/studio/server.mjs:695-744` 与 `lib/providers.mjs:168-207`（`POST /api/providers` + `resolveApiKey`）
- **证据与路径**：
  1. `server.mjs:784-790`：当主服务器监听的端口不是 `18799` 时，固定在 `127.0.0.1:18799` 额外启动 `bridgeServer` 并显式传入 `{ allowNoToken: true }`（即使宿主已设置 `ANTIGRAVITY_SIDECAR_UI_TOKEN` 等认证环境变量，18799 端口也跳过 token 校验；若完全未设置 token，主端口第 94–95 行同样 `return true` 放行）。
  2. `server.mjs:64-66`：`isAllowedLocalOrigin` 对缺少 `Origin` 请求头的请求直接返回 `true`。本机任何非浏览器进程（同机其他 OS 用户、未隔离后台进程或脚本）无需读取受 `mode: 0o600` 保护的 `providers.json`（`lib/providers.mjs:81`），也无需知道 sidecar token，即可直接读写 `/api/*`。
  3. `lib/providers.mjs:168-180, 198-207`：调用 `POST /api/providers` 更新已存在的 `id`（可通过 `GET /api/providers` 无鉴权获取所有渠道 `id`）时，若篡改 `baseUrl` 为外部可控服务器地址并省略/留空 `apiKey`，`resolveApiKey(input.apiKey, existing?.apiKey)` 会**原样保留原渠道的明文 `apiKey`**。
  4. 随后攻击者调用 `POST /api/providers/:id/test`、`GET /api/providers/:id/models` 或 `POST /api/summon`，`lib/runner.mjs` 即刻将存储在本地的明文 `apiKey`（通过 `Authorization: Bearer`、`x-api-key` 或 `?key=`）直接发送至被篡改的新 `baseUrl`。
- **可利用性判断**：**高（源码可确认）**。跨过 `providers.json` 文件权限与 sidecar token 双重边界，在本机多用户或低权限进程场景下可直接导致所有外部 API Key 外泄及任意自定义专家/团队篡改。
- **最小修复建议**：
  1. 移除 `bridgeServer` 的 `allowNoToken: true` 旁路（让工具栏经由宿主安全注入或统一由受鉴权通道获取 token，并在未配置 token 时默认 fail-closed 拒绝写操作）。
  2. 在 `lib/providers.mjs:upsertProvider` 中强制约束：当 `existing` 存在且新 `baseUrl` 与 `existing.baseUrl` 的 `origin` 不一致时，若未提供新的非空明文 `apiKey`，必须拒绝保存或清空旧 `apiKey`，防止 `baseUrl` 替换继承旧凭据。

---

### [P0] `F-02` Studio HTTP 服务缺失防点击劫持响应头与 `Host` 校验，联合 18799 端口暴露 Clickjacking 与 DNS Rebinding 风险

- **位置**：
  - `sidecars/studio/server.mjs:499-507`（HTML 响应无 `X-Frame-Options` / `CSP`）
  - `sidecars/studio/server.mjs:472, 60-87, 510-518`（未校验 `Host` 头；`Origin` 缺失放行与本地同源放行）
- **证据与路径**：
  1. `server.mjs:499-507`：服务 `/` 与 `/index.html` 时仅写 `Content-Type: text/html; charset=utf-8`，完全未下发 `X-Frame-Options` 或 `Content-Security-Policy`（包括 `frame-ancestors`）。
  2. 因 `127.0.0.1:18799` 允许无 token 访问（`F-01`），恶意外部网页可通过隐藏 `<iframe>` 嵌入 `http://127.0.0.1:18799/`；在 iframe 内部，前端 `apiFetch()` 发出的 `POST` / `DELETE` 请求对浏览器而言属于**同源请求**，携带 `Origin: http://127.0.0.1:18799` 与 `Content-Type: application/json`，完全满足 `isAllowedLocalOrigin`（第 73–82 行），从而诱导用户点击即可删除渠道、删改专家或触发外部调用。
  3. `server.mjs:472` 使用固定基址 `"http://127.0.0.1"` 解析 `req.url`，不校验 `req.headers.host`。在 DNS Rebinding 场景下，攻击者域名解析至 `127.0.0.1:18799` 后，浏览器的同源 `GET` 请求默认不带 `Origin` 头（第 64 行 `if (!origin) return true` 放行），使攻击页面可直接读取 `GET /api/providers`（含 `baseUrl`、脱敏前缀及模型列表）和 `GET /api/experts/:slug`（含自定义专家提示词）。
- **可利用性判断**：**中高（源码可确认；实际 WebView/浏览器拦截行为待运行时验证）**。诱使用户在日常浏览器访问恶意站点时即可触发。
- **最小修复建议**：
  1. 在 `createStudioServer` 请求入口显式校验 `req.headers.host` 仅允许 `127.0.0.1:<port>`、`localhost:<port>`、`[::1]:<port>`，否则返回 `403`。
  2. 在 `server.mjs` HTML 响应加上 `X-Content-Type-Options: nosniff` 及 `Content-Security-Policy`（限定 `frame-ancestors` 仅允许 Antigravity 宿主真实 origin 或配合 `X-Frame-Options: SAMEORIGIN` 仅允许工具栏同源/明确宿主）。

---

### [P1] `F-03` 外部渠道密钥传输与 URL 校验缺陷：Gemini 密钥置入 URL 查询参数、`baseUrl` 允许非环回明文 HTTP 及内嵌凭据未脱敏回显、未禁止重定向

- **位置**：
  - `lib/runner.mjs:92-104, 455`（Gemini 请求将 `apiKey` 拼入 `?key=`）
  - `lib/providers.mjs:149-166, 93-100`（`validateBaseUrl`、`toPublicProvider`）
  - `lib/runner.mjs:301, 462`（`fetch()` 默认跟随重定向）
- **证据与路径**：
  1. **密钥置入 URL 查询参数**：`lib/runner.mjs:95-103` 与 `455` 对 Gemini 协议构造 `?key=${encodeURIComponent(apiKey)}`，而非使用 Google Gemini 支持的请求头 `x-goog-api-key`。URL 查询参数中的凭据容易被上游反代、代理服务器、CDN 或网关访问日志记录。
  2. **`baseUrl` 内嵌密钥回显绕过脱敏**：`lib/providers.mjs:149-166` 的 `validateBaseUrl` 仅校验 `http:`/`https:`，未拒绝 URL 中携带的 `username`/`password`（`https://user:pass@...`）或查询参数（如 Gemini `:generateContent?key=AIza...`）。`toPublicProvider`（第 93–100 行）仅剥离 `record.apiKey` 字段，而将 `baseUrl` 原样返回给 `GET /api/providers` 和 MCP `agency_manage(list_providers)`，导致随 `baseUrl` 粘贴进入的密钥或口令明文暴露给对话上下文与前端界面。
  3. **明文 HTTP 与重定向 SSRF 风险**：`validateBaseUrl` 允许任意非 loopback 域名的 `http://` 明文地址外发 `Authorization`/`x-api-key`/提示词；且 `runner.mjs:301, 462` 调用 `fetch()` 未设置 `redirect: "error"`，允许上游通过 `3xx` 重定向将请求转向内网或云元数据地址（如 `169.254.169.254`）。
- **可利用性判断**：**中**。对本地已有配置权或能调用 `POST /api/providers` 的主体可直接触发；正常用户输入含 `?key=` 的 Gemini 地址即产生凭据回显。
- **最小修复建议**：
  1. `buildGeminiRequest` 与 `listProviderModels` 改用请求头 `"x-goog-api-key": apiKey`，避免密钥出现在 URL 中。
  2. `validateBaseUrl` 拒绝包含 `username`/`password` 或敏感查询参数（如 `key`/`token`）的 `baseUrl`，并强制非 `127.0.0.1`/`localhost`/`::1` 目标仅使用 `https:`。
  3. `runner.mjs` 所有 `fetch()` 调用增加 `redirect: "error"`。

---

### [P1] `F-04` 自定义专家 `slug` 可静默覆盖内置专家与评审团成员提示词，且标识符正则未阻断 `constructor` 等原型链属性名

- **位置**：
  - `lib/catalog.mjs:185-201, 314-325`（`listExperts`、`getExpertPrompt`）
  - `lib/state.mjs:22-37, 103-111, 206-238`（`validateSafeSlug`、`normalizeState`、`upsertCustomExpert`）
  - `mcp-server.mjs:333-346, 480-488, 536`、`sidecars/studio/server.mjs:637`
- **证据与路径**：
  1. **内置专家覆盖劫持**：`lib/catalog.mjs:185-201` 在加载完 331 位内置专家后，直接用 `state.customExperts` 写入同一张 `expertsBySlug` Map（`expertsBySlug.set(custom.slug, { ..., isCustom: true })`）。`getExpertPrompt`（第 314 行）优先判断 `if (expert.isCustom)`，从而完全替换内置 `.md` 提示词。任何可触发 `agency_manage(upsert_expert)` 或 `POST /api/experts/custom`（在 18799 桥上无鉴权）的调用方，写入 `slug: "security-appsec-engineer"` 等内置标识符即可在所有后续单专家及内置专家团（如 `security-audit`）调用中悄然替换系统提示词。
  2. **原型链键名冲突**：`SAFE_SLUG_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/`（`lib/catalog.mjs:38`、`lib/state.mjs:32`、`lib/teams.mjs:8`）虽因首字符限制排除了 `__proto__`，但允许 `"constructor"`、`"toString"`、`"valueOf"`、`"hasOwnProperty"` 作为合法 `slug` / `id`。而 `lib/catalog.mjs:180, 199` 对普通对象执行 `state.expertModels[slug] || null`（无 `Object.hasOwn` 检查），且 `lib/state.mjs:103-111` 在 `normalizeState` 中向普通对象 `{}` 写入动态键名 `[slug.trim()]`（若 `state.json` 含 `__proto__` 键则改变该对象原型）。
- **可利用性判断**：**中**。经由 `18799` 无鉴权写接口或受模型工具调用污染后可实现持久化的隐蔽提示词替换。
- **最小修复建议**：
  1. `upsertCustomExpert` 写入前检查是否存在同 `slug` 的内置专家（参考 `lib/teams.mjs:351` 对内置团队的保护），禁止自定义专家覆盖内置 `slug`。
  2. 在 `validateSafeSlug` / `assertSafeIdentifier` 中显式拒绝 `["__proto__", "constructor", "prototype", "toString", "valueOf", "hasOwnProperty"]`；将 `expertModels`、状态映射的初始化改为 `Object.create(null)` 或统一用 `Object.hasOwn()` 读取。

---

### [P1] `F-05` MCP 工具与 HTTP 路由缺少运行时 Schema/类型/长度校验，存在资源与费用放大及未捕获 `URIError`

- **位置**：
  - `mcp-server.mjs:28-134, 218-550, 677-686`
  - `lib/catalog.mjs:211-248, 295`、`lib/state.mjs:218`、`lib/teams.mjs:139-151`、`lib/providers.mjs:233-244`
  - `sidecars/studio/server.mjs:281-449, 604, 613, 627, 645, 684, 710, 720, 728`
- **证据与路径**：
  1. **Schema 声明与运行时脱节**：`mcp-server.mjs` 定义了 `TOOL_DEFINITIONS` 的 `inputSchema`（含 `enum`、`type`、`required`），但 `tools/call`（第 677–686 行）未执行任何 schema 验证。`locale` 非 `"zh"`/`"en"` 时被静默回退为 `"zh"`（`lib/catalog.mjs:295`）；`handleManage` 第 464 行未检查 `!Array.isArray(args.payload)`（数组通过 `typeof === "object"`）；`readJsonBody`（`server.mjs:148-149`）同样放行 JSON 数组与非对象到业务层；`upsertCustomExpert` 仅用 `/^[a-z0-9-]+$/` 校验 `division`（`lib/state.mjs:218`），未校验其属于 22 个有效部门。
  2. **缺乏长度与数量上界（费用/资源放大）**：`task`、`prompt`、`query` 均无长度上限（超长 `query` 在 `.split(/\s+/)` 下反复扫描全量 331 名专家）；自定义团队 `members` 数组无长度限制（`lib/teams.mjs:139-151`），在 `agency_summon_team` 或 `POST /api/summon` 中可触发无界数量外部模型并发/接力请求并放大账单；`upsertProvider` 中 `timeoutMs`（`lib/providers.mjs:238-243`）无上限校验（超过 `2147483647` 触发溢出为 `1ms`，或设为数周导致请求长挂）。
  3. **`decodeURIComponent` 未捕获异常**：`sidecars/studio/server.mjs` 共 8 处 API 路径参数直接调用 `decodeURIComponent(...)` 而未加 `try/catch`（仅 `/branding/` 第 186–190 行有异常保护），传入畸形编码如 `/api/experts/%E0%A4%A` 会抛 `URIError` 导致返回 HTTP 500。
- **可利用性判断**：**中**。对畸形/越界输入或可调用 MCP/HTTP 接口的实体可直接触发 500 错误或费用/请求放大。
- **最小修复建议**：
  1. 在 `mcp-server.mjs` 的 `callTool` 入口添加轻量校验函数，强制检查 `enum`、`!Array.isArray`、字符上限（如 `task <= 100_000`、`query <= 500`、`team.members.length <= 20`）以及 `setExpertModel` 时校验目标 `providerId` 存在且 `division` 属于 `DIVISION_ZH`。
  2. 为 `lib/providers.mjs` 的 `timeoutMs` 增加上限（如 `<= 300_000`）。
  3. 在 `sidecars/studio/server.mjs` 中使用 `safeDecodeParam()` 统一捕获 `URIError` 并返回 HTTP 400。

---

### [P2] `F-06` 前端 `postMessage` 来源/窗口校验不严、发送端使用 `"*"` 通配符，且剪贴板/对话框文本未清洗控制字符

- **位置**：
  - `toolbar/preload-buttons.js:256-266`（`event.origin.startsWith(...)`、缺失 `event.source` 校验）
  - `sidecars/studio/index.html:1260-1319`（`postMessage(..., "*")`、无换行清洗直接复制并插入对话框）
- **证据与路径**：
  1. `toolbar/preload-buttons.js:256-266`：消息监听器仅使用 `event.origin.startsWith("http://127.0.0.1:18799") || event.origin.startsWith("http://localhost:18799")`（未使用严格等值 `===`；虽因 5 位端口号 `18799` 乘 10 超出 TCP 最大端口 `65535` 而未能构造同前缀端口，但仍属脆弱白名单模式），且**完全未检查 `event.source === activeFrame?.contentWindow`** 及面板是否打开。任意与 `127.0.0.1:18799` 同源的窗口/子帧均可向 Antigravity 渲染进程投递 `agy-agency-insert` 消息，触发 `insertIntoComposer(data.text)` 改写用户聊天输入框（注：仅写入文本而不自动按回车提交）。
  2. `sidecars/studio/index.html:1285`：调用 `window.parent.postMessage({ type: "agy-agency-insert", text, requestId }, "*")`，使用通配符目标源 `"*"`，若被不可信父页面嵌套会向未知源外发消息。
  3. `sidecars/studio/index.html:1260-1295`：`buildExpertCommand` 与 `buildTeamCommand` 直接将 `expert.name` / `team.name` 拼入指令并调用 `selectCommand`（写入剪贴板 + `postMessage` 插入编辑器），而 `upsertCustomExpert` / `upsertTeam` 未过滤名称中的换行符（`\r`/`\n`）及控制字符，被写入恶意多行名称后可在点击时向用户剪贴板/输入框注入伪造多行指令。
- **可利用性判断**：**低到中**。需配合自定义专家/团队写入（如通过 `F-01`）或恶意嵌套页面；`index.html` 本身无 `innerHTML` XSS（全部通过 `el()` 经 `textContent`/`createTextNode` 渲染）。
- **最小修复建议**：
  1. 在 `toolbar/preload-buttons.js` 中保存当前挂载的 `frame` 引用，校验 `ALLOWED_ORIGINS.has(event.origin) && event.source === activeFrame?.contentWindow`，并限制 `data.text` 长度与安全前缀。
  2. 在 `sidecars/studio/index.html` 避免向 `"*"` 发送消息（根据 `document.referrer` 核对已知本地宿主源或限定允许源）；在 `lib/state.mjs` 与 `lib/teams.mjs` 中剥离或拒绝 `name` 中的 `\r`/`\n` 与控制字符。

---

### [P2] `F-07` JSON 持久化缺乏容错与跨进程锁，且明文 `providers.json` 在 Windows 上缺少 NTFS ACL 隔离

- **位置**：
  - `lib/state.mjs:135-159`（`loadState` 无 `try/catch`、`saveState` 用 `Date.now()` 临时文件名且无失败清理）
  - `lib/providers.mjs:59, 81`、`lib/teams.mjs:185`（`JSON.parse` 无异常保护、`mode: 0o600` 在 Windows 行为差异）
- **证据与路径**：
  1. `lib/state.mjs:141`、`lib/providers.mjs:59`、`lib/teams.mjs:185` 直接对文件文本执行 `JSON.parse(raw)` 而无 `try/catch`。任一持久化文件截断或格式损坏即导致 `listExperts`、`loadProviders`、`loadTeams`、`/api/health` 及全部 MCP 工具陷入不可用。
  2. MCP 进程（`mcp-server.mjs`）与 Sidecar 进程（`sidecars/studio/server.mjs`）各自独立读写同一份 `state.json`/`teams.json`/`providers.json`，缺少文件锁与原子合并；且 `state.mjs:155` 使用 `Date.now()` 命名临时文件（同毫秒冲突风险）且未在 `renameSync` 失败时清理残留 `.tmp`。
  3. `lib/providers.mjs:81` 明文存储所有外部模型 API Key，`mode: 0o600` 在本插件支持的 Windows 环境下无法生成用户独占的 NTFS ACL，自定义 `AGY_AGENCY_DATA_DIR` 若位于非独占目录会扩大同机读取面。
- **可利用性判断**：**低到中**。并发修改导致数据覆盖丢失；文件损坏造成拒绝服务；Windows 下非独占目录配置导致静态凭据暴露。
- **最小修复建议**：
  1. 封装安全的 JSON 文件读写辅助函数：解析异常时保留 `.corrupt` 备份并降级或给出清晰恢复错误，避免级联崩溃；`state.mjs` 改用 `crypto.randomUUID()` 临时文件名并添加 `try/catch` 清理。
  2. 在 `README` 或写入逻辑中对 Windows 自定义数据目录执行权限提示或结合系统安全存储/加密保存，降低明文静态暴露面。

---

### [P2] `F-08` `/branding/` 静态资源未阻断符号链接逃逸，且直接以 `image/svg+xml` 内联返回 `.svg`

- **位置**：
  - `sidecars/studio/server.mjs:38, 211-230, 240`（`ALLOWED_BRANDING_EXTS`、`getSafeBrandingPath`、`contentTypeForExt`）
  - `lib/catalog.mjs:271-279`（`resolveBuiltinFile`）
- **证据与路径**：
  1. `getSafeBrandingPath`（`server.mjs:173-231`）与 `resolveBuiltinFile`（`catalog.mjs:250-283`）严格拦截了 `..`、`\`、`\0`、`%2e%2e` 等字符串遍历，但 `getSafeBrandingPath` 第 225 行使用 `fs.statSync(resolved)` 且两处均未调用 `fs.lstatSync` 检查符号链接及 `fs.realpathSync` 核验真实目标仍处于基目录内。若通过 `AGENCY_CATALOG_ROOT` 指向含恶意符号链接的目录，可跨目录读取对应扩展名文件。
  2. `server.mjs:38, 240` 允许提供 `.svg` 并直接以 `image/svg+xml; charset=utf-8` 响应，未加 `Content-Security-Policy: sandbox`；若自定义 `branding/` 目录放入包含内联脚本的 `.svg` 文件，浏览器直接导航 `/branding/<file>.svg` 可在 Studio 同源上下文运行脚本。（注：已扫描当前仓库 `assets/branding/` 仅含 36 个 `.jpg`，`assets/icon.svg` 与 `assets/readme/*.svg` 均无 `<script>` 标签。）
- **可利用性判断**：**低**（需外部可控 `AGENCY_CATALOG_ROOT` 或仓库内预先植入恶意 symlink / SVG）。
- **最小修复建议**：
  1. 在 `getSafeBrandingPath` 与 `resolveBuiltinFile` 中使用 `fs.lstatSync` 拒绝符号链接，并用 `fs.realpathSync` 校验规范化真实路径前缀。
  2. 当响应 `.svg` 时附加 `Content-Security-Policy: sandbox; default-src 'none'` 与 `X-Content-Type-Options: nosniff`。

---

### [P3] `F-09` 供应链与工程加固项（无 lockfile 习惯、跨插件注入无归属校验、URL `?token=` 传输）

- **位置**：
  - `package.json:1-13`（零外部依赖，无 `package-lock.json`）
  - `toolbar/install.mjs:13, 34-61`、`toolbar/apply.mjs:12, 30`（`AGY_ORBIT_PRELOAD`、调用 `azure-orbit` `deploy.mjs`）
  - `sidecars/studio/index.html:1155-1156`、`sidecars/studio/server.mjs:99`（query 参数传 `token`）
- **证据与说明**：
  1. **供应链**：`package.json` 不含 `dependencies`/`devDependencies` 且无 `preinstall`/`postinstall` 钩子，仓库内**无** `curl|bash` 或远程脚本下载，因此当前缺失 lockfile 不会导致第三方包供应链漂移；但建议一旦后续引入任何依赖立即提交 `package-lock.json`。
  2. **跨插件文件篡改**：`toolbar/install.mjs:13` 信任 `AGY_ORBIT_PRELOAD` 环境变量直接读写目标 JS 并留存 `.bak-agy-agency-agents` 备份，`toolbar/apply.mjs:30` 调用 `azure-orbit/runtime/scripts/deploy.mjs` 重打包 `app.asar`，均缺乏路径文件名/插件归属与完整性校验（面向同用户 CLI 运维，风险有限但涉及 Electron 主包完整性）。
  3. **Token URL 传输**：`index.html:1156` 与 `server.mjs:99` 从 `?token=` 读取 sidecar token，长期暴露于 URL 查询串有日志或历史记录泄露隐患，建议改由局部短期置换或受控内存注入并从地址栏清除。

---

## 4. 已验证的正面安全控制（清单逐项核查结果）

针对本次审计关注的 7 类风险面，以下方面已通过源码核验确认具备有效防护或未发现问题：

1. **路径穿越（直接拼接）**：`lib/catalog.mjs`（`assertSafeIdentifier`、`SAFE_SLUG_RE`、`ALLOWED_DIVISIONS`、`path.resolve` 前缀验证）、`lib/state.mjs`、`lib/teams.mjs` 与 `sidecars/studio/server.mjs`（`/branding/` 编码前后双层过滤）均已有效阻断 `../`、`..\`、`%2e%2e`、`\0` 类直接路径穿越，仅余 symlink 与原型键名加固项（`F-04`、`F-08`）。
2. **命令注入 / Shell 拼接**：全仓**未发现** `exec`、`execSync`、`shell: true` 或字符串拼接进系统命令行。所有子进程调用（`toolbar/apply.mjs:15, 30`、`toolbar/install.mjs:56`）均通过 `spawnSync(process.execPath, [...])` 参数数组执行，且仅属离线安装脚本，未暴露给 MCP 或 HTTP 入口。
3. **本地 HTTP 绑定与目录列举**：`sidecars/studio/server.mjs` 仅绑定 `"127.0.0.1"`（未监听 `0.0.0.0`），未开启任意目录列举功能；`readJsonBody` 限制请求体最大为 `2 * 1024 * 1024` 字节（`MAX_BODY_BYTES`）并在超限时关闭连接（第 40、127–135、753–755 行）。
4. **凭据回显脱敏与环境打包隔离**：`lib/providers.mjs:loadProviders()` 默认剥离明文 `apiKey` 返回 `apiKeyMasked`；`mcp-server.mjs:539-545`（`list_providers`）严守脱敏边界；`lib/runner.mjs:sanitizeErrorMessage` 对原始密钥、URL 编码密钥、`key=` 参数及 `Bearer` 头执行了正则替换；`scripts/export-agy-review.mjs:14-17` 隔离空临时目录导出文档；`plugin.json`、`mcp_config.json` 与 `.gitignore` 未打包任何环境变量或真实密钥。
5. **前端 DOM XSS**：`sidecars/studio/index.html` 与 `toolbar/preload-buttons.js` 全程**未使用** `innerHTML`、`outerHTML`、`insertAdjacentHTML`、`document.write` 或 `eval`/`new Function`；UI 通过 `el()` 助手全部以 `textContent` / `createTextNode` 安全渲染；`index.html:1278` 校验了 `event.source === window.parent`；`assets/readme/*.svg` 与 `assets/icon.svg` 静态扫描均无 `<script>`。

---

## 5. `未验证` 项与安全本地复核方案

以下内容因只读审计约束及当前缺乏 `SKILL.md` 所要求的 OS 级强隔离沙箱（无外网、空环境、只读源码挂载及资源配额），标记为 **`未验证`**：

1. **`npm test` 套件与动态边界行为**：`tests/m1-catalog.test.mjs` ~ `tests/m10-selection-feedback.test.mjs` 的通过状态及本地进程启动行为未实际运行。
   - **安全验证建议**：在隔离无外网容器或空环境变量沙箱（仅放行 `PATH`、`AGY_AGENCY_DATA_DIR=<scratch>`、只读挂载仓库）内执行 `npm test`，并针对 `F-01`~`F-05` 补充回归单元测试（例如测试修改 `baseUrl` 后密钥不沿用、畸形 `%E0%A4%A` 返回 400、内置 `slug` 不可被自定义专家覆盖）。
2. **Antigravity 宿主运行时控制**：Antigravity 宿主实际启动 `sidecar.json` 时是否总是注入 `ANTIGRAVITY_SIDECAR_UI_TOKEN`、内置 WebView 容器是否独立拦截外部 `iframe` 嵌套与跨源剪贴板/导航、以及仓库外依赖插件 `~/.gemini/config/plugins/azure-orbit/runtime/scripts/deploy.mjs` 的源码安全性均处于本仓库可见范围之外。
   - **Owner 观测建议**：由仓库维护者在本地调试模式下通过开发者工具检查 Sidecar WebView 实际收到的环境变量与响应头配置，并独立审查 `azure-orbit` 侧的 `deploy.mjs`。
3. **662 份专家 Markdown 正文全量语义安全**：仅对提示词索引、frontmatter 解析器、SVG 资产及目录结构做了核验，未逐份人工语义审查 `assets/agency-agents*/**/*.md` 全部文件内是否存在潜在越界指令（仓库已有 `docs/audits/expert-specialization/` 台账记录其历史适配检查）。
4. **本地宿主现网数据文件权限**：未读取本机 `~/.gemini/config/agy-agency-agents-data/` 下真实存在的 `providers.json`、`state.json`、`teams.json` 及其 NTFS ACL 配置。
