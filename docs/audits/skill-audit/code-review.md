---
title: agy-agency-agents Standards + Spec 双轴只读代码评审报告
target_repo: <repo>
skill: code-review
snapshot_note: 基于 2026-12-05 05:19:44 后当前磁盘全量只读快照（含 05:17:49 五个核心文件及 05:19:44 index.html 修订）
test_verification: node --test tests/*.test.mjs -> 41/41 pass, 0 fail, 65405.45ms (run after final disk edits)
---

# `agy-agency-agents` Standards + Spec 双轴代码评审报告

## 1. 审计范围与事实基线

- **仓库性质**：零外部 npm 依赖的 Node.js ESM (`"type": "module"`, `engines.node >= 20.0.0`) Antigravity 插件仓库，包含 331 位中/英双语专家提示词（共 662 份 Markdown）、MCP Stdio 服务端（7 个工具）、Studio HTTP Sidecar 工作台、工具栏注入脚本、审查文档导出脚本与 `node:test` 测试集（`m1`–`m10`）。
- **核心必读与实读文件范围**：
  - 配置与规格：`package.json` (13L)、`plugin.json` (14L)、`mcp_config.json` (8L)、`sidecars/studio/sidecar.json` (21L)、`skills/agency-agents/SKILL.md` (12L, UTF-16 原文 **892 字符** / LF 规范化 **880 字符** / **1634 字节**)、`README.md` (200L)、`README.zh-CN.md` (200L)
  - 服务端与核心库：`mcp-server.mjs` (764L)、`lib/catalog.mjs` (343L)、`lib/execution-contract.mjs` (19L)、`lib/frontmatter.mjs` (111L)、`lib/providers.mjs` (323L)、`lib/runner.mjs` (557L)、`lib/state.mjs` (261L)、`lib/teams.mjs` (356L)
  - 脚本与工作台：`scripts/export-agy-review.mjs` (199L)、`sidecars/studio/server.mjs` (822L)、`sidecars/studio/index.html` (2895L，已按 `05:19:44` 修订版复核关键交互与请求路径)
  - 未入规格工具链：`toolbar/preload-buttons.js` (312L)、`toolbar/apply.mjs` (32L)、`toolbar/install.mjs` (65L)、`toolbar/uninstall.mjs` (40L)
  - 测试套件：`tests/m1-catalog.test.mjs` ~ `tests/m10-selection-feedback.test.mjs`（全部 10 个测试文件）
- **实测测试基线**（基于 `05:19:44` 最新磁盘文件实跑 `node --test tests/*.test.mjs`）：
  - `tests 41 / suites 11 / pass 41 / fail 0 / skipped 0 / duration_ms 65405.4512`（其中 `m8-review-doc.test.mjs` 单项耗时 `64936.11ms`）。
- **严重级别定义**：
  - `P0`：导致核心功能失效、安全漏洞或数据泄露/损坏
  - `P1`：明确逻辑缺陷、虚假声明或规格违背
  - `P2`：需修正的工程质量、协议一致性或健壮性问题
  - `P3`：结构清理、命名或可延后改进建议

## 2. 审计方法与 `code-review` Skill 等价适配说明

依据 `<host-skills>\code-review\SKILL.md` 执行 **Standards + Spec 双轴严格分离评审**，针对本仓库实际形态作如下等价适配：

1. **固定基点适配（Step 1）**：经核查本仓库当前尚无 Git 提交历史（`HEAD` 未提交，工作区为当前完整代码快照），无法执行 `git diff <fixed-point>...HEAD`。等价适配为对**当前磁盘全量快照（特别是核心运行时与 UI 代码）**做全量静态评审，并以 `05:17:49` 与 `05:19:44` 修订后的最终文本与行号作为唯一事实依据。
2. **Standards 来源适配（Step 3）**：仓库根目录不存在 `CODING_STANDARDS.md`、`CONTRIBUTING.md` 或 lint 配置。等价适配为两层标准来源：
   - **显式工程规范（由任务与 `package.json` 锚定）**：ESM 模块规范、Node >= 20 兼容（含 Windows 路径与编码）、错误显式传播不吞异常、异步/Promise 正确等待、Server/Timer/临时文件资源清理、零依赖自实现解析/并发/原子的边界健壮性、DRY（避免重复实现）。
   - **Martin Fowler《重构》第 3 章 12 项代码坏味道基线**：作为**判断型启发式（Judgement Call）**独立对照，避免与硬性缺陷混淆。
3. **Spec 来源适配（Step 2）**：仓库使用多份声明文档充当事实契约，包括 `README.md` / `README.zh-CN.md`、`plugin.json`、`mcp_config.json`、`sidecars/studio/sidecar.json`、`skills/agency-agents/SKILL.md`、以及 `mcp-server.mjs` 中对外暴露的 7 个 MCP 工具 `name / description / inputSchema`，并结合 `tests/m1`–`m10` 验证测试是否真实守住了上述承诺。
4. **双轴分离输出（Step 5 & Why two axes）**：下文严格分列 `## Standards` 与 `## Spec` 两节并各自给出总结与本轴最严重问题，**不在分析阶段跨轴合并重排**，防止“测试全绿 / 规格写对但工程实现漏洞百出”或“代码优雅但与 README/Schema 不符”互相掩盖；文末另附按整改优先级（必修 / 可延后）索引及 `未验证项`。

---

## Standards

> 评估维度：命名一致性、错误处理、异步与并发正确性、资源生命周期与清理、Node.js (>=20) 与 Windows 兼容、零依赖实现健壮性、重复代码，以及 Fowler 12 项坏味道基线。

### STD-01 [P0 · 必修 · 硬缺陷] 内置专家团删除接口抛出未映射异常返回 HTTP 500，且允许覆盖内置 ID 造成死锁

- **位置**：`sidecars/studio/server.mjs:456-464, 705-715`；`lib/teams.mjs:244-249, 294-333, 351-353`
- **证据与问题**：
  1. `lib/teams.mjs:351-353` 在 `deleteTeam(id)` 中对内置 ID 抛出：
     ```js
     if (BUILTIN_TEAMS.some((t) => t.id === safeId)) {
       throw new Error(`Cannot delete built-in team: ${safeId}`);
     }
     ```
  2. 而 `sidecars/studio/server.mjs:456-464` 的 `mapErrorStatus(err)` 仅匹配：
     - `/not found/i` → `404`
     - `/ambiguous/i` → `409`
     - `/invalid|unsafe|required|unsupported|traversal/i` → `400`
     并不匹配 `"built-in"` 或 `"Cannot delete"`。因此当客户端或 API 调用 `DELETE /api/teams/product-launch` 时，`server.mjs:705-715` `catch` 块中的 `mapErrorStatus(err)` 返回默认 `500`，使 `707-709` 行本意返回 `"Team not found or built-in"` 的 404/400 分支成为永远走不到的死逻辑。
  3. 同时，`lib/teams.mjs:294-333` (`upsertTeam`) 未禁止使用与 `BUILTIN_TEAMS` 相同的 `id` 创建自定义覆盖；且 `loadTeams()` (`244-249`) 将 `teams.json` 中的同 ID 记录强制设回 `isBuiltin: true`。这意味着一旦通过 `POST /api/teams` 写入同 ID 配置，不仅会替换内置团队内容，后续 UI 因 `isBuiltin: true` 隐藏编辑/删除按钮（`index.html:2265-2266`），API 的 `deleteTeam` 也因匹配 `BUILTIN_TEAMS` 而永久拒绝删除，陷入无法通过正常工作流清理的死锁。
- **怎么改**：
  1. 在 `lib/teams.mjs` 的 `upsertTeam` 开头校验：若 `BUILTIN_TEAMS.some((t) => t.id === safeId)`，抛出 `new Error(\`Cannot modify built-in team: \${safeId}\`)`（或在需要支持覆盖时提供独立重置/删除自定义覆盖层逻辑，禁止写入死锁）。
  2. 在 `sidecars/studio/server.mjs:456-464` 的 `mapErrorStatus` 中增加 `/built-in|cannot delete|cannot modify/i` 映射为 `400`（或 `403`）。

---

### STD-02 [P0 · 必修 · 安全边界失效] `18799` 端口无条件开启 `allowNoToken: true` 桥接服务，可完全绕过配置的 Sidecar Token

- **位置**：`sidecars/studio/server.mjs:60-88, 482-494, 530-548, 805-811`
- **证据与问题**：
  ```js
  // sidecars/studio/server.mjs:530-539
  if (pathname.startsWith("/api/")) {
    if (allowNoToken) {
      if (!isAllowedLocalOrigin(req, "", { requireOriginForWrites: true })) {
        ...
  // sidecars/studio/server.mjs:805-811
  if (actualPort !== 18799) {
    bridgeServer = createStudioServer({ allowNoToken: true });
    ...
    bridgeServer.listen(18799, "127.0.0.1");
  }
  ```
  即便在 `05:17:49` 新增了 `Host` 校验（`482-494`）和写请求 `requireOriginForWrites: true`（`532`），该无鉴权桥接模式仍存在两处严重问题：
  1. **完整旁路 Token 鉴权**：当用户显式设置 `ANTIGRAVITY_SIDECAR_UI_TOKEN` 启动主服务时，主进程仍无条件在 `127.0.0.1:18799` 另起一个 `allowNoToken: true` 的 HTTP 实例。任何本机进程（无需 `Origin`）即可直接 `GET /api/providers`、`/api/teams`、`/api/experts`；任何能构造本地 `Host: 127.0.0.1:18799`、`Origin: http://127.0.0.1:18799` 与 `Content-Type: application/json` 请求头的本机客户端或恶意脚本，即可绕过 Token 校验执行 `POST /api/providers`、`POST /api/summon`（消耗已绑定外部 API Key 额度）与全部删除/启停操作。
  2. **反向主端口自相矛盾**：`805` 行仅在 `actualPort !== 18799` 时起桥接服务。若主服务恰巧通过环境变量占用 `18799` 且启用了 Token，`toolbar/preload-buttons.js:205` 以无 Token 方式向 `http://127.0.0.1:18799` 发起 `no-cors` 探测并嵌入 `iframe`，将全部因 `401 Unauthorized` 失效。
- **怎么改**：
  - 废除无条件的 `allowNoToken: true` 双监听桥接架构；统一由单端口监听（固定或随机端口），并通过扩展宿主向 Webview/iframe 注入短生命周期只读/会话 Token（或仅在未设置 `ANTIGRAVITY_SIDECAR_UI_TOKEN` 的明确显式参数下才允许无 Token 本机访问）。

---

### STD-03 [P0 · 必修 · 前后端契约冲突] 浏览器端全部 3 处 `DELETE` 请求因缺 CSRF 校验头在无 Token / `18799` 桥接模式下必然返回 `403`

- **位置**：`sidecars/studio/server.mjs:78-88, 532`；`sidecars/studio/index.html:1334-1348, 2112, 2309, 2546`
- **证据与问题**：
  - 服务端 `05:17:49` 在 `isAllowedLocalOrigin`（`sidecars/studio/server.mjs:78-88`）增加了防 CSRF 校验：
    ```js
    if (isWrite && !token) {
      const contentType = String(req.headers?.["content-type"] || "").toLowerCase();
      const xrw = String(req.headers?.["x-requested-with"] || "").trim();
      return contentType.includes("application/json") || Boolean(xrw);
    }
    ```
    并且 `18799` 桥接路由（`532` 行）固定传入 `token = ""`，因此 `!token` 在 `18799` 与未设 Token 的本地运行时恒为 `true`。
  - 然而，浏览器（Chromium/Electron Webview）对同源 `fetch(..., { method: "DELETE" })` 会自动附加 `Origin` 头。查看前端 `apiFetch`（`sidecars/studio/index.html:1334-1348`）：
    ```js
    if (options.body !== undefined && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
    ```
    只有 `options.body !== undefined` 时才设置 `Content-Type`，且从未设置 `X-Requested-With`。
  - 前端全部三处删除操作——删除自定义专家（`index.html:2112` `DELETE /api/experts/custom/...`）、删除专家团（`index.html:2309` `DELETE /api/teams/...`）、删除模型渠道（`index.html:2546` `DELETE /api/providers/...`）——均只传 `{ method: "DELETE" }`（无 `body`），于是请求带着 `Origin`、却不带 `Content-Type` 或 `X-Requested-With` 打到 `server.mjs`，直接被 `isAllowedLocalOrigin` 拦截返回 **`403 Forbidden` (`Forbidden origin`)**。
- **怎么改**：
  - 在 `sidecars/studio/index.html:1335-1343` 的 `apiFetch` 中，对非 `GET`/`HEAD` 请求统一附加 `headers["X-Requested-With"] = "XMLHttpRequest"`（或同时对 `DELETE` 请求补充预设头）；同时在 `tests/m4-studio.test.mjs` 中为 `DELETE` 用例显式传入 `Origin: http://127.0.0.1:<port>` 验证浏览器行为。

---

### STD-04 [P1 · 必修 · 无依赖存储健壮性/并发安全性] `lib/state.mjs` 存在空文件崩溃、临时文件名碰撞与加载阶段跳过标识校验问题

- **位置**：`lib/state.mjs:79-141, 147-170`
- **证据与问题**：
  1. **空文件/TOCTOU 崩溃**：`loadState()` (`147-155`) 先 `fs.existsSync(filePath)` 再 `fs.readFileSync`，未检查 `raw.trim() === ""` 即执行 `JSON.parse(raw)`（一旦前次中断或人工留空 `state.json` 即抛出 `SyntaxError` 导致全站/MCP 启动与读取失败；对比同类模块 `lib/providers.mjs:55` 与 `lib/teams.mjs:181` 均已对空字符串做了安全防护）。
  2. **非隔离临时文件名与清理缺失**：`saveState()` (`165-170`) 使用 `${filePath}.tmp.${process.pid}.${Date.now()}` 生成临时文件名，同一毫秒内多次并发写入（如快速连点或并发测试）将相互覆盖同一个 `.tmp` 路径引发 `ENOENT` 或写入串扰；且缺少 `try { renameSync } catch (err) { rm/unlinkSync(tmp); throw err; }` 失败清理，报错后会遗留孤儿 `.tmp` 文件（对比 `lib/providers.mjs` 已用 `crypto.randomUUID()`，仍缺跨进程互斥，单 `state.mjs` 甚至连 `randomUUID` 都未用）。
  3. **磁盘恢复绕过安全校验**：`normalizeState` / `normalizeCustomExpert` (`79-141`) 直接把磁盘中的 `customExperts` 成员与 `expertModels` 键值带入内存，未像写路径一样经过 `validateSafeSlug` / `ALLOWED_DIVISIONS` 校验；此外 `upsertCustomExpert` (`230`) 仅要求 `division` 为非空字符串而未限制在 `ALLOWED_DIVISIONS`（22 个合法部门）内，导致无效部门进入列表。
- **怎么改**：
  - `loadState()` 改用 `try/catch ENOENT` + `if (!raw.trim()) return createDefaultState();`。
  - `saveState()` 改用 `crypto.randomUUID()` 生成临时文件名，加 `try/catch` 在 `renameSync` 失败时清理 `.tmp`，并为异步入口增补进程内串行写队列（防止连续启停/绑定后写覆盖前写）。
  - 在 `normalizeCustomExpert` 与 `upsertCustomExpert` 中强制校验 `validateSafeSlug(slug)` 且校验 `ALLOWED_DIVISIONS.has(division)`。

---

### STD-05 [P1 · 必修 · Node/Windows 兼容与生命周期清理] `sidecars/studio/server.mjs` 存在 Windows 主模块启动失效、未等待关闭即退出、URL 解码崩溃及 `HEAD` 全量读盘

- **位置**：`sidecars/studio/server.mjs:135, 154, 265-269, 507-513, 625-755, 786-788, 814-819`
- **证据与问题**：
  1. **Windows 盘符大小写启动失效 (`786-788`)**：
     ```js
     const isMainModule =
       process.argv[1] &&
       pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
     ```
     在 Windows 下，若通过小写盘符启动（如 `node e:\...\server.mjs`）或经由目录符号链接/Junction 启动，`pathToFileURL(...)` 生成 `file:///e:/...`，而 ESM 原生 `import.meta.url` 为 `file:///E:/...`，严格相等失败，导致 Sidecar 静默退出、端口永不监听（注意 `mcp-server.mjs:746-760` 已经采用 `realpathSync` + Windows 小写比对修复了同一问题，但 `server.mjs` 未同步）。
  2. **优雅退出竞争 (`814-819`)**：`shutdown()` 调用 `bridgeServer.close()` 后未等待回调完成，仅把退出逻辑挂在主 `server.close(() => process.exit(0))` 之内，若桥接服务器存在 Keep-Alive 连接将直接强制杀进程。
  3. **未捕获 `URIError` (`625, 634, 648, 666, 705, 731, 741, 749`)**：8 处动态路由参数直接调用 `decodeURIComponent(...)` 而未包裹 `try/catch`，传入非法编码如 `/api/experts/%E0%A4%A` 直接抛 `URIError` 并被外层当作 `500` 内部错误。
  4. **`HEAD` 请求读入整个文件 (`507-513`)**：静态资源 `GET`/`HEAD` 对 `HEAD` 仍执行 `fs.readFileSync(fullPath)` 读取整张图片到内存再丢弃。
  5. **请求体与路由小缺陷**：`135` 行在请求体超过 2MB 限制后调用 `req.resume()` 继续耗尽客户端大流量而非 `req.destroy()` 断流；`154` 行 `parseJsonBody` 未拒绝顶层 JSON 数组（`Array.isArray(parsed)`）；`265-269` 行 `resolveDefaultProvider` 在未指定渠道时若所有渠道被禁用会退回 `providers[0]`（已禁用的渠道）；`658` 行读取 `nextState.expertModels[slug]` 用未 `trim()` 的原路径参数，而 `setExpertModel` 写入的是 `trim()` 后的键；`743` 行 `GET /api/providers/:id/models` 对 `"Provider not found"` 硬返回 `502` 而非 `404`。
- **怎么改**：
  - 抽取与 `mcp-server.mjs` 一致的 `isMainModule(import.meta.url)` 规范实现；
  - 新增 `safeDecodeParam(seg)` 捕获 `URIError` 转 `400 Bad Request`；
  - `HEAD /branding/*` 改用 `fs.statSync(fullPath).size`；`shutdown()` 使用 `Promise.all` 等待两 server `close()` 并对 `bridgeServer` 调用 `closeAllConnections?.()`；
  - `parseJsonBody` 拒绝非普通对象（含数组），超 2MB 时 `req.destroy()`；`resolveDefaultProvider` 只选择 `enabled !== false` 渠道；`658` 使用 `trim()` 后的键；`743` 调用 `mapErrorStatus(err)` 或识别 `not found` 返回 `404`。

---

### STD-06 [P1 · 必修 · 性能退化与死代码逻辑] `lib/catalog.mjs` 的 `getExpertPrompt()` 对精确查找仍做 `O(N)` 全目录扫描导致批量流程 `O(N^2)`

- **位置**：`lib/catalog.mjs:190, 301`（波及 `scripts/export-agy-review.mjs:168`、`tests/m8-review-doc.test.mjs:24`）
- **证据与问题**：
  1. `getExpertPrompt(slugOrName)` (`lib/catalog.mjs:301`) 无论调用方是否已传入合法内置 `slug`（如 `engineering-ai-engineer`），一律先调用 `listExperts()` 同步读取并解析 `331 zh + 331 en` 全部 662 份 Markdown 文件。当 `scripts/export-agy-review.mjs:168` 与 `tests/m8-review-doc.test.mjs:24` 遍历 331 名专家逐个调 `getExpertPrompt(expert.slug)` 时，引发 `331 × 662 ≈ 21.9 万次`同步文件读取，直接导致 `tests/m8-review-doc.test.mjs` 单测试耗时 **`64.94 秒`**（占整套 41 个测试总耗时 `65.41 秒` 的 **99.3%**）。
  2. `lib/catalog.mjs:190` 存在明显笔误导致的死分支三元表达式：
     ```js
     ALLOWED_DIVISIONS.has(custom.division) ? custom.division : custom.division
     ```
     两个分支返回值完全相同，失去非内置部门的兜底中文名与合法化作用。
- **怎么改**：
  - 在 `getExpertPrompt()` 中优先检查 `state.customExperts` 精确匹配 slug，随后对合法 slug 按所有可能 `division` 目录（或从 slug 前缀推导，注意如 `spatial-computing-*`、`paid-media-*`、`supply-chain-*` 的多词部门前缀匹配）做直接 `existsSync/readFileSync` 命中后即返回，仅在精确文件未命中或按中文/英文姓名查找时回退 `listExperts()`（或为同进程只读扫描增加 `mtime`/单次批处理辅助入口）。
  - 修正 `190` 行的死分支，确保 `divisionZh` 对自定义非内置部门按 `DIVISION_ZH[division] || division` 正常兜底并阻止非法 `division` 写入。

---

### STD-07 [P1 · 必修 · 前端状态丢失] Studio 编辑团队会剥离成员 `role`，编辑模型渠道会抹除 `provider.models` 数组

- **位置**：`sidecars/studio/index.html:2322-2325, 2430-2438`；`sidecars/studio/index.html:2622-2624, 2708-2716, 2729-2776`
- **证据与问题**：
  1. **团队编辑丢失 `role` (`2322-2325, 2437`)**：`openTeamEditorModal(existing)` 将 `existing.members`（格式为 `[{ slug, role }]`）提取为纯字符串数组 `selectedSlugs`，保存时直接发送 `members: selectedSlugs` (`2437`)。修改团队名称/描述或增删单个成员后，原有成员的 `role` 职责标签在 `teams.json` 中被全部清空为空字符串。
  2. **渠道编辑丢失 `models` (`2622-2624, 2774`)**：`openProviderModal(existing)` 声明了 `existingModels` 集合（`2623`），但随后仅 `if (existing?.model) selectedModels.add(existing.model)`（`2624`），未把 `existingModels` 并入 `selectedModels`。若用户未点击「获取模型」，直接修改渠道名称/Key/默认模型并点击保存（`2774` 发送 `models: Array.from(selectedModels)`），此前拉取保存的多模型列表会被截断为仅剩单个默认模型。
  3. **新建点“获取模型”误改按钮文案内状态 (`2729-2756`)**：`autoSaveAndFetch` 先不带 `models` 提交保存、将对象赋值入 `existing` 后模拟 `fetchModelsBtn.click()`，但在 `finally`（`2754`）中直接写死 `saveBtn.textContent = "保存渠道"`（此前新建按钮应为 `"添加渠道"` `2762`），且在 `2757` 行遗留了无意义的 `void autoSaveAndFetch;`（已在 `2695` 调用）。
- **怎么改**：
  - `openTeamEditorModal` 使用 `Map<slug, role>` 或保留 `{ slug, role }` 对象数组编辑，保存时原样带回每个成员的 `role`（并可增加角色名输入框）。
  - `openProviderModal` 在初始化 `selectedModels` 时加入 `for (const m of existingModels) selectedModels.add(m)`；清理 `void autoSaveAndFetch;`，并从结构上分离“保存”与“拉取模型”，防止中间失败留下一条不完整的新渠道记录。

---

### STD-08 [P2 · 可延后（其中 Runner/Provider 建议必修）· 无依赖健壮性与脚本安全性] 超时溢出、未保护 `JSON.parse`、Frontmatter 解析差异与 `toolbar/` 跨组件缺陷

- **位置**：`lib/providers.mjs:207-210, 270-275`；`lib/runner.mjs:281, 476-477, 496`；`lib/frontmatter.mjs:56-111`；`toolbar/preload-buttons.js:3, 13, 56-75, 205-257, 311`；`toolbar/install.mjs:34-35, 48-52`；`toolbar/uninstall.mjs:38`
- **证据与问题**：
  1. **`lib/providers.mjs` 标识与亚毫秒校验不足**：`upsertProvider` 在创建新渠道且调用方显式传入 `input.id` 时（`207-210`）未校验 `SAFE_ID_RE`（仅校验非空字符串，允许空白/特殊字符进入 `providers.json` 并污染 URL 路径）；`normalizeTimeoutMs` (`270-275`) 对 `timeoutMs: 0.5` 先判断 `num <= 0`（false），再 `Math.floor(0.5)` 变为 **`0`** 导致立即超时。
  2. **`lib/runner.mjs` 定时器溢出与 HTML 异常裸抛**：`normalizeTimeoutMs` 未限制 `<= 2_147_483_647`（传 `Infinity` 仍被允许或导致 Node.js `TimeoutOverflowWarning` 并降级为 `1ms`）；`listProviderModels` (`476-496`) 忽略 `provider.timeoutMs` 固定写死超时且对响应文本直接执行未包裹 `try/catch` 的 `JSON.parse(raw)`（`496`），当网关/反代返回 HTTP 200 HTML 拦截页或截断响应时直接抛出未包装的 `SyntaxError`（缺少上下文与状态码，或被误认为内部崩溃）。
  3. **`lib/frontmatter.mjs:56-111` 解析不一致**：存在 frontmatter 返回 5 个键 `{ name, description, emoji, color, body }`，缺失时仅返回 `{ body }`（1 个键）；第 `100` 行左右仅允许单层缩进/空格继续且将 block scalar（`|`/`>`）的多行换行直接折叠为空格拼入单行字符串。
  4. **`toolbar/` 注入脚本异步与脆弱 DOM 耦合**：
     - `toolbar/preload-buttons.js` (`56-64`) 外层 `try-catch` 包裹非 `await` 的异步逻辑无法捕获后续 Promise 拒绝；`69-75` 硬依赖宿主窗口内部 DOM 类名定位挂载工具栏；`205-226` 使用 `fetch(..., { mode: "no-cors" })` 探测侧栏服务健康，对 401/404/500 返回不透明响应同样视为“服务在线”且失败后无重试；`228-249` 注册 `window.addEventListener("message", ...)` 与 `postMessage` 交互且 `257`/`311` 在反复开关或卸载时缺完整清理与严格 origin 绑定；`3, 13` 等常量与宿主 `azure-orbit` 耦合。
     - `toolbar/install.mjs:34-35, 48-52` 与 `toolbar/uninstall.mjs:38` 对宿主目录探测与 `asar` 操作失败后的回滚处理脆弱（未完整检查写权限/备份存在性）。
- **怎么改**：
  - `providers.mjs` 对自定义 `input.id` 增加 `SAFE_ID_RE` 检查；`normalizeTimeoutMs` 先取 `Math.floor` 再截断区间 `[1000, 600_000]`。
  - `runner.mjs` `listProviderModels` 使用 `provider.timeoutMs` 并为 `JSON.parse(raw)` 加 `try/catch`，失败时附带截取前 200 字符的错误提示（需脱敏处理）。
  - `frontmatter.mjs` 统一返回 5 键对象（缺失则置默认空字符串），按 YAML `|` / `>` 规则保留 `|` 换行符。
  - 若保留 `toolbar/` 工具，增加独立 `try/catch` 包裹异步、替换 `no-cors` 探测或显式处理非 2xx、补全安装前校验与卸载回滚。

---

### STD-09 [P2 · 可延后 · MCP JSON-RPC 协议规范性] `mcp-server.mjs` 参数边界与 Notification 错误回包违背 JSON-RPC 2.0

- **位置**：`mcp-server.mjs:219, 449-459, 677-680, 730-742`
- **证据与问题**：
  1. **`limit: null` 边界 (`219`)**：`searchExperts` / `handleSearchExperts` 中 `Number(null)` 为 `0`，经限制夹逼反常变为 `1` 而非默认上限；应优先判断 `args.limit !== undefined && args.limit !== null`。
  2. **非对象 `params.arguments` 静默回退 (`677-680`)**：当 `tools/call` 收到 `arguments: []` 或 `"bad"` 时，代码静默回退为空对象 `{}` 而不是按 JSON-RPC 2.0 规范返回 `-32602 Invalid params`。
  3. **Notification 出错仍发送 `id: null` 响应 (`730-742`)**：对于不带 `"id"` 字段的 JSON-RPC Notification（按协议服务端禁止回复任何内容），若分发异步执行进入 `.catch()`，代码无条件构造 `{ jsonrpc: "2.0", id: message?.id ?? null, error: ... }` 写回 stdout，破坏协议状态机。
  4. **全失败团队返回 `isError: false` (`449-459`)**：当 `agency_summon_team` 的全部外部成员执行均失败（所有 `res.ok === false`）时，外层仍返回 `{ ok }` 未提供（无汇总状态字段）且 `callTool` (`574-578`) 仍设置 `isError: false`。
- **怎么改**：
  - 在 `730-742` `.catch()` 中检查 `if (message && Object.hasOwn(message, "id") && message.id !== undefined)` 才回包；
  - `677-680` 对存在且非 plain object 的 `params.arguments` 抛出 `-32602`；
  - `agency_summon_team` 返回体补充 `ok` 布尔汇总并在全部外部执行失败时返回 `isError: true`（或显式标注错误）。

---

### STD-10 [P3 · 可延后 · 代码整理与可维护性] 冗余导出/死字段与语法风格不统一

- **位置**：`sidecars/studio/server.mjs:251-263, 782-784`；`lib/teams.mjs:327`；`lib/state.mjs:137`；`mcp-server.mjs:3`；`lib/execution-contract.mjs:1-19`
- **证据与问题**：
  - `sidecars/studio/server.mjs:251-263` 定义了从未被调用的动态导入辅助函数 `loadTeamsModule()`；`782-784` `saveCustomExpertCompat` 仅转调单一逻辑属于无意义中间人；
  - `lib/state.mjs:137` 维护从未被 UI/MCP/测试读写的死字段 `favorites: []`；
  - `lib/teams.mjs:327` 在 `upsertTeam` 写回时仅保存 `isBuiltin: undefined`（依赖 JSON 序列化隐式抹除），并且返回团队成员数组未 `Object.freeze`（对比内置 `BUILTIN_TEAMS` 冻结不可变）；
  - `mcp-server.mjs:3` 导入顺序混杂（先本地 `./lib/` 后 `node:` 内置模块）且混用 `Object.prototype.hasOwnProperty.call` 与 `Object.hasOwn`。
- **怎么改**：清理未调用函数 `loadTeamsModule`、`saveCustomExpertCompat` 与死字段 `favorites`（或实现收藏功能）；统一先 `node:` 内置模块后相对模块的 import 排序。

---

### Standards 轴 · Martin Fowler 12 项代码坏味道基线检查表

> 按 `code-review/SKILL.md` Step 3 约定：以下 12 项为**判断型启发式（Judgement Call）**，不与上述硬性故障混为一谈。

| Fowler 坏味道 | 本仓库是否出现 | 定位证据与说明 | 建议处理策略 |
| :--- | :--- | :--- | :--- |
| **1. Duplicated Code（重复代码）** | **明显存在（高）** | ① `getDataDir()` 在 `lib/providers.mjs:12`、`lib/state.mjs:11`、`lib/teams.mjs:75` 三重拷贝；② 原子写盘（`.tmp` + `renameSync`）在 `providers.mjs:69`、`state.mjs:167`、`teams.mjs:203` 三重拷贝且实现参差不齐；③ 标识符安全校验在 `catalog.mjs:40`、`state.mjs:31`、`teams.mjs:89` 三处重复；④ 团队成员模型解析与执行编排在 `mcp-server.mjs:187, 365-445` 与 `sidecars/studio/server.mjs:271, 390-445` 重复并已分叉；⑤ `tests/m2`/`m3`/`m4` 各自拷贝 `readRequestBody`；⑥ `toolbar/install.mjs` 与 `uninstall.mjs` 重复常量。 | **建议抽共享库 `lib/storage.mjs`（数据目录、原子写、ID 校验）与 `lib/orchestrator.mjs`（团队编排）** |
| **2. Repeated Switches（重复分支）** | **存在（中）** | `lib/runner.mjs:184-208`（构造请求头/体/URL）与 `442-474`（`listProviderModels`）两处对 `openai` / `anthropic` / `gemini` 重复 `switch/if` 级联。 | 提取统一的 `PROVIDER_ADAPTERS` 策略映射表 |
| **3. Divergent Change（发散式变化）** | **存在（中）** | `sidecars/studio/server.mjs` (822L) 同时因 HTTP 路由、CSRF/Host/Token 安全门控、专家/团队 CRUD 与多模型运行逻辑变化；`sidecars/studio/index.html` (2895L) 单文件承载全部 CSS/HTML/状态管理/5 个弹窗。 | 将 `server.mjs` 按路由处理器拆分、将 `index.html` 拆分为 ES 模块前端脚本 |
| **4. Shotgun Surgery（霰弹式修改）** | **存在（中）** | 新增一个团队模式或修改 `relay` 交接协议，必须同步改动 `lib/teams.mjs`、`mcp-server.mjs`、`sidecars/studio/server.mjs`、`sidecars/studio/index.html` 与 `skills/agency-agents/SKILL.md`（实际 `relay` 和 `review` 目前已因此出现双端分裂）。 | 团队编排收敛至单一纯函数库，由 MCP 与 Sidecar 共同调用 |
| **5. Feature Envy（依恋情结）** | **存在（中）** | `sidecars/studio/server.mjs:590-619`（`division-toggle` 路由直接遍历 `catalog` + `state` 手工批改）；`mcp-server.mjs:489-498`（`delete_expert` 手动触发重算汇总）。 | 将批量部门启停下沉至 `lib/state.mjs` 的 `setDivisionEnabled()` 方法 |
| **6. Primitive Obsession（基本类型偏执）** | **存在（中）** | `sidecars/studio/server.mjs:456-464` 用正则表达式匹配异常 `Error.message` 反推 HTTP 状态码（直接导致 `STD-01` 漏匹配变 500）；团队成员在代码间混用 `string` slug 与 `{ slug, role }` 对象。 | 引入带 `status` / `code` 属性的领域错误类；在接口边界后统一使用 `{ slug, role }` 结构 |
| **7. Data Clumps（数据泥团）** | **轻微** | `{ providerId, model, baseUrl, apiKey }` 与 `{ member, expert, providerId, model }` 在多函数参数间零散传递，但规模尚可控。 | 可延后 |
| **8. Mysterious Name（神秘命名）** | **轻微** | `toolbar/apply.mjs` / `index.html` 中 `selectedModels` vs `existingModels`（已声明却在编辑态仅用作条件筛选而非初始化，易误解）、`team.builtin` vs `team.isBuiltin` 历史别名并存、`saveCustomExpertCompat`。 | 移除旧别名 `team.builtin` 与 `*Compat` 包装 |
| **9. Middle Man（中间人）** | **轻微** | `sidecars/studio/server.mjs:782-784` `saveCustomExpertCompat` 仅直接转发调库；`mcp-server.mjs:611-620` 浅层转发包装较多。 | 删除无意义中间函数 |
| **10. Speculative Generality（过度设计）** | **轻微** | `lib/state.mjs:137` 预留了从未实装的 `favorites: []` 字段；`sidecars/studio/server.mjs:251-263` 保留了未使用的动态加载模块逻辑。 | 删除死代码与未使用预留字段 |
| **11. Message Chains（过长消息链）** | 未明显发现 | 调用链普遍保持在 1–2 层属性访问。 | — |
| **12. Refused Bequest（被拒绝的遗赠）** | 不适用 | 代码库全程采用函数式模块与纯对象组合，未使用 ES Class 继承体系。 | — |

### Standards 轴结论摘要
- **统计**：共发现 **10 项工程标准缺陷（P0: 3 项，P1: 4 项，P2: 2 项，P3: 1 项）**，外加 Fowler 坏味道基线命中 6 项显著结构性可改善点（以 Duplicated Code 与 Primitive Obsession/Repeated Switches 为主）。
- **Standards 轴最严重问题**：`STD-02`（`sidecars/studio/server.mjs:805-811` 在 `18799` 端口无条件起无鉴权 `allowNoToken: true` 桥接实例，配合伪造本地 `Origin` + `Content-Type: application/json` 可彻底旁路配置的 Sidecar Token 进行全量读取、篡改与外部 API Key 消耗；同时与 `STD-03` 前端 `DELETE` 无头被拒共同破坏本地安全与功能一致契约）。

---

## Spec

> 评估维度：README / plugin.json / sidecar.json / SKILL.md 承诺与代码行为是否一致；MCP 工具 `name / description / inputSchema` 是否与实际参数和行为一致；`skills/agency-agents/SKILL.md` `< 1000` 字符上限是否由测试严格守住；`tests/`（`m1`–`m10`）是否真实验证了承诺，还是存在假安全/存在性测试。

### SPEC-01 [P0 · 必修 · 承诺功能失效] README 承诺的 Studio 后台专家/团队/渠道“删除”操作在浏览器侧全部失效

- **规格来源**：`README.md:78` (`Admin Studio — batch enable/disable 22 divisions, manage custom experts and teams, configure providers`)、`README.zh-CN.md:78` (`⚙️ 后台管理——按 22 个部门批量启停、管理自定义专家与专家团、配置外部渠道并测试连通性`)
- **偏离位置**：`sidecars/studio/index.html:1334-1348, 2112, 2309, 2546` 与 `sidecars/studio/server.mjs:78-88, 532`
- **证据与问题**：
  - 尽管 `05:19:44` 在 `index.html:2265-2266` 已修复内置团队的 UI 标记错判（`const isBuiltinTeam = Boolean(team.isBuiltin || team.builtin)`，内置团队现已正常显示 `内置` 并隐藏编辑/删除按钮），但**所有 3 处自定义资源删除按钮**（自定义专家 `2112`、自定义团队 `2309`、外部渠道 `2546`）在浏览器发起同源 `DELETE` 时因既无 Token（在 `18799` 桥接或默认无 Token 启动下），`apiFetch` 又只在 `body !== undefined` 时才加 `Content-Type`，导致请求被后端 `05:17:49` 新增的反 CSRF 校验拦为 `403 Forbidden`，页面完全无法删除任何记录。
  - 同时直接调用 `DELETE /api/teams/<内置团队id>` 违反正常 `4xx` 语义返回 `500`（见 `STD-01`）。
- **怎么改**：补齐 `apiFetch` 对写操作的 `X-Requested-With` 头，修正 `DELETE /api/teams/:id` 异常映射，并在测试中附带浏览器 `Origin` 请求头复现验证。

---

### SPEC-02 [P1 · 必修 · 双语文档虚假声明 & 未入规格跨插件修改] README 内置团队模式/成员、`tests/` 清单、Key 脱敏格式不实，且未披露 `toolbar/` 入侵 `azure-orbit`

- **规格来源**：`README.md:66-71, 104, 150-166`；`README.zh-CN.md:66-71, 104, 150-166`；`plugin.json:1-14`
- **偏离位置**：`lib/teams.mjs:29-54`、`lib/providers.mjs`、`toolbar/apply.mjs:12, 30`、`tests/m9-*.test.mjs`、`tests/m10-*.test.mjs`
- **证据与问题**：
  1. **内置团队表格完全张冠李戴**（`README.md:69-70` & `README.zh-CN.md:69-70` vs `lib/teams.mjs:32-46`）：
     | 团队 ID | README 承诺模式与成员说明 | `lib/teams.mjs` 实际实现 |
     | :--- | :--- | :--- |
     | `product-launch` | `review`（产品、营销、支持、法务） | **`mode: "parallel"`**（成员仅 `product/design/engineering/testing/marketing`，**无 support、无 legal**，且文件内 4 个内置团第 2 个实为 `parallel`） |
     | `security-audit` | `parallel`（同一设计攻防两侧同时读） | **`mode: "review"`**（文件定义先攻防评估再复核） |
  2. **文档目录清单过时（漏 `m9`/`m10` 与 `toolbar/`）**：`README.md:163` / `README.zh-CN.md:163` 仍写 `m1–m8 suites (node:test)`，漏掉了实际存在的 `tests/m9-execution-compat.test.mjs` 与 `tests/m10-selection-feedback.test.mjs`。
  3. **未文档化的 Scope Creep / 跨插件入侵（`toolbar/`）**：仓库中存在完整 `toolbar/` 目录（`preload-buttons.js`、`install.mjs`、`uninstall.mjs`、`apply.mjs`），其中 `apply.mjs:12, 30` 会修改并重打包另一独立插件 `azure-orbit` 的 `app.asar` 文件；但 `README.md`、`README.zh-CN.md`、`plugin.json`、`package.json` 对该高风险修改行为**只字未提**。
  4. **小处表述偏差**：`README.md:104` / `README.zh-CN.md:104` 示例脱敏形式为 `sk-…abcd`，实际 `maskApiKey` 输出为 `sk-1****abcd`（见 `tests/m2-runner.test.mjs:55` 验证）。
- **怎么改**：
  - 将 `README.md` 与 `README.zh-CN.md` 中 `product-launch` / `security-audit` 表格行及测试清单（`m1–m10`）同步为代码一致事实；
  - 在 README 显式记录 `toolbar/` 的用途、前置条件与回滚方法（或将其移出本插件主目录），同步补充 `maskApiKey` 示例格式。

---

### SPEC-03 [P1 · 必修 · 核心业务规格断裂] 外部团队 `executionPrompt` 双重覆盖冲突、`relay` 永远写“第 1 棒”、MCP 与 Studio 执行逻辑分裂

- **规格来源**：`skills/agency-agents/SKILL.md:11` (`parallel/review并行，review只读；relay按顺序传原任务、累计关键决定、接口、产物路径和未决项，不重复全历史`)；`README.zh-CN.md:71, 100` (`relay 串行交付，带明确的交接契约` / `两条通道吃同一份专家提示词，所以交付形态与权限边界不会漂移`)
- **偏离位置**：`mcp-server.mjs:174-180, 376-387, 392, 411-445`、`lib/runner.mjs:297`、`sidecars/studio/server.mjs:402, 414-439`
- **证据与问题**：
  1. **外部专家团双重自相矛盾的系统提示词**：在 `agency_summon_team`（`mcp-server.mjs:392, 428`）中，代码对**将发给外部模型**的 `systemPrompt` 先调用 `executionPrompt(member.expert.prompt, { review: ... })`（默认 `external: false`，注入「允许用本机原生工具」规则），紧接着 `lib/runner.mjs:297` 在外层再套一次 `executionPrompt(systemPrompt, { external: true })`（注入「仅有纯文本能力、无原生工具」规则），最终发往外部模型的 `systemPrompt` 同时包含两段互相矛盾的 `## 本次执行边界` 区块！
  2. **`relay` 编号错误且混合运行崩坏**：
     - `mcp-server.mjs:174-180` 构造接力上下文时对 `previousSteps.slice(-1)`（永远只有 1 个元素）做 `.map((step, index) => "### 第 ${index + 1} 棒：...")`，因此第 2 棒、第 3 棒、第 4 棒交接标题**永远写“第 1 棒”**，且只传递上一步全文（而不是 `SKILL.md:11` 要求的「累计关键决定、接口、产物路径和未决项」）。
     - `mcp-server.mjs:376-387` 在混合节点（前一棒未绑外部模型走原生 `native_subagent`、下一棒已绑外部模型）时，原生占位记录仅含 `{ mode: "native_subagent", slug, ... }` 而无 `ok`/`text` 字段，`step.text` 求值为 **`undefined`**，直接以字面 `"undefined"` 塞给下一棒外部模型！
  3. **MCP vs Studio 语义严重撕裂**：
     - `mcp-server.mjs:411-445` 为 `review` 最后一名成员注入 `{ review: true }` 且传递全部前置人员 `role`；
     - 而 `sidecars/studio/server.mjs:402, 414-439` 的 `review` 成员缺少 `review: true` 约束（只读约束失效）；`relay` 丢失 `role` 字段，且当某成员执行失败（`res.ok === false`）时 `if (res.ok && res.text)` 不更新 `contextText`，导致再下一棒收到**更早一位成功专家的陈旧输出**，并被错署成失败前一棒的输出（`memberDescriptors[i - 1].name`）！
- **怎么改**：
  - 将 `mcp-server.mjs:392, 428` 针对外部调用的 `executionPrompt` 显式传入 `{ external: true, review: ... }`，并确保 `runner.mjs:297` 对已带执行边界的文本去重或不二次包裹；
  - 将 `relay` 交接逻辑改用真实的 1-based 全局步骤索引，混合团队遇原生前置节点时显式中断外部自动接力或退回全套 `native_swarm` 手动接力指引，Studio 失败节点显式将 `[执行失败: ...]` 传给下一棒而非保留陈旧 `contextText`；
  - 将团队编排抽入共享模块消除 MCP 与 Studio 的双份分叉实现。

---

### SPEC-04 [P1 · 必修 · MCP `tools/list` Schema 与参数契约不一致] `agency_manage` `payload` 黑盒、`bind_model` 静默解绑、`agency_open_ui` 与 `locale` 偏离

- **规格来源**：`mcp-server.mjs:44-134` (`TOOLS` 定义)；`skills/agency-agents/SKILL.md:12`；`README.md:82-90`
- **偏离位置**：`mcp-server.mjs:119-122, 264-271, 295, 324-331, 467-538, 584-593`；`lib/catalog.mjs:299`
- **证据与问题**：
  1. **`agency_manage` `payload` Schema 缺失（黑盒契约）**：`mcp-server.mjs:119-122` 仅声明 `payload: { type: "object", description: "操作参数载荷（list_providers 可省略）" }`，未定义任何子属性（如 `slug`/`expert`/`providerId`/`model`/`binding`/`division`/`name`/`systemPrompt`/`id`/`members`/`mode`），LLM 客户端仅看 `tools/list` Schema 无法合法构造调用；且实现代码中还额外接受未写进 Schema 的别名参数 `expert` (`480, 520`)、`slugs`/`experts` (`471`)、`enable` (`509`)、`team` (`515`)。
  2. **`bind_model` 静默清空模型绑定**：`mcp-server.mjs:519-538` 当调用方传错字段名（例如误传 `provider` 而不是 `providerId` 或漏传 `binding`）时，走入 `else { binding = null; }`，**直接将专家已绑定的模型解绑为 `null`** 而非抛出参数缺失错误；同时 `enable`/`disable`/`bind_model` 不校验专家 `slug` 或目标 `providerId` 是否真实存在。
  3. **错误聚合与静默违约**：`README.md:105` / `README.zh-CN.md:105` 明确承诺「渠道报错就报错，不会被静默吞掉」，但 `mcp-server.mjs:449-459` `agency_summon_team` 在所有外部成员均报错失败时既无 `ok: false` 汇总字段，外层 `callTool` (`574-578`) 也返回 `isError: false`。
  4. **英文 `locale` 与 `agency_open_ui` 行为偏差**：`agency_get_expert` / `agency_summon_expert` 承诺支持 `locale: "en"`（`51, 77`），但自定义专家分支 (`lib/catalog.mjs:299`) 硬返回 `"en"` 哪怕正文为中文，且对未校验的非法 `locale` 字符串直接回退 `zh` 而不报错；另外 `mcp-server.mjs:264-271, 324-331` 当任务命中 `isIdentityQuery` 且指定 `locale: "en"` 时仍硬编码返回中文身份说明。`agency_open_ui` (`127-133, 584-593`) 无任何参数且仅静态返回一句 Markdown 链接字符串，并不探测或确认 Studio Sidecar 进程处于可访问状态。
- **怎么改**：
  - 为 `agency_manage.inputSchema.properties.payload` 补全全部受支持字段说明（或使用 JSON Schema 联合体说明各 `action` 必填字段），显式要求 `bind_model` 解绑必须显式传 `binding: null` 或 `{ action: "bind_model", payload: { slug, unbind: true } }`，缺字段一律返回参数校验错误并验证 `slug`/`providerId` 存在性；
  - 统一 `locale` 严格枚举校验与 `isIdentityQuery` 双语响应。

---

### SPEC-05 [P1 · 必修 · 测试盲区与虚假安全] `m1`–`m10` 漏测所有已定位的 P0/P1 主流程，UI 测试依赖源码正则切片而非真实 DOM 执行

- **规格来源**：项目验证承诺 `README.md:182-186`、`README.zh-CN.md:182-186`、`package.json:10` 及本次 Spec 轴测试审查目标
- **证据与问题**：
  1. **`SKILL.md` `< 1000` 字符上限（正面守住，附余量预警）**：`tests/m5-manifest.test.mjs:49-53` 显式读取 `skills/agency-agents/SKILL.md` 并执行 `assert.ok(content.length < 1000)` 且校验了 YAML frontmatter 与 5 个 MCP/Ask 工具名。当前磁盘实测 UTF-16 原文 **892 字符**（LF 880 字符），上限确由测试真实守住（余量仅 **108 字符**，需警惕 CRLF 换行下微小增补即越线）。
  2. **API 集成测试未加 `Origin` 头掩盖全部 P0 浏览器删除故障**：`tests/m4-studio.test.mjs:147, 214` 使用 Node 原生 `fetch` 调用 `DELETE /api/experts/custom/...` 与 `DELETE /api/providers/...` 时**不带 `Origin` 请求头**，从而恰好躲过 `sidecars/studio/server.mjs:78-88` 在浏览器场景下拦截无头 `DELETE` 返回 `403` 的致命 Bug；同时 `m4` 完全未测 `POST/DELETE /api/teams`（以及内置团队删除 500 故障）、`/api/division-toggle`、`/api/providers/:id/models`、团队 `/api/summon`、端口 `18799` 桥接鉴权绕过、`Host`/`Origin`/`ANTIGRAVITY_SIDECAR_UI_TOKEN` 校验与 `413` 请求超限。
  3. **MCP 工具核心分支全盲区**：`tests/m3-mcp.test.mjs` 对 `agency_manage` 只在首个混合用例浅测了 `list_providers`/`bind_model`，**完全未测试 `enable`/`disable`/`upsert_expert`/`delete_expert`/`upsert_team`/`delete_team` 与错误 `bind_model`**；`agency_summon_team` 未验证外部 `review` 提示词内容与混合多步 `relay`（因而错失 `"第 1 棒"` 与 `"undefined"` 交接缺陷及双重冲突 `executionPrompt`）；也未测 JSON-RPC `-32601`/`-32600` 与 Notification 出错不回包。
  4. **前端测试退化为源码文本正则与脆性字符串切片**：
     - `tests/m7-selection.test.mjs:14-47` 仅对 `sidecars/studio/index.html` 做正则匹配和 `new vm.Script()` 语法编译，无法发现运行时逻辑破坏；
     - `tests/m10-selection-feedback.test.mjs:6` 用 `html.slice(html.indexOf('async function selectCommand(text)'), html.indexOf('async function copyText(text)'))` 在 `vm` 中模拟运行（无 `-1` 检查，且纯 mock `parent`/`copyText`），对编辑器弹窗逻辑（`role` 丢失、`models` 截断、表单按钮错乱）完全零覆盖。
  5. **测试清理泄露与零覆盖区域**：`tests/m6-models.test.mjs:8-9, 62` 创建临时目录与修改全局 `process.env.AGY_AGENCY_DATA_DIR` 后**没有 `after`/清理代码**（遗留 `os.tmpdir()` 垃圾目录）且 `server.close()` 未等关闭；`toolbar/*.js/*.mjs` 整套工具**零测试覆盖**。
- **怎么改**：
  - 为 `m4` 增加携带 `Origin`、Token、错误 `Host`、`18799` 桥接、`DELETE /api/teams/product-launch` 与团队召唤的全覆盖用例；
  - 为 `m3` 增加 `agency_manage` 8 个 `action` 的正反例、多步 `relay` 与混合模式断言、以及检查发送给 Mock HTTP Server 的 `messages[0]` 不重复 `executionPrompt`；
  - 在 `m6` 增加 `try/finally` 清理 `tmpDir`、恢复 `AGY_AGENCY_DATA_DIR` 并 `await new Promise(r => server.close(r))`；
  - 使用轻量 DOM 适配（或把 `index.html` 纯状态函数抽离至 `.mjs` 模块导出供 `node:test` 直接单测）替代 `m7`/`m10` 的源码正则切片匹配。

---

### SPEC · MCP 7 工具契约一致性与测试覆盖核对矩阵

| MCP Tool (`mcp-server.mjs`) | Schema 声明参数与限制 | 实际处理与偏差结论 | 测试覆盖 (`m3`) |
| :--- | :--- | :--- | :--- |
| `agency_search_experts` | `{ query?, division?, enabledOnly?, limit? }` | 缺对 `limit: null` 判断（`219` 变 `1`） | 有基本测试，缺边界值 |
| `agency_get_expert` | `required: ["expert"]`, `locale: zh\|en` | 非法 `locale` 不校验直接回退 `zh`；自定义专家硬标记 `locale: "en"` (`catalog.mjs:299`) | 有基本与越权测试 |
| `agency_list_teams` | `{ query? }` | 与实现基本一致 | 有基本测试 |
| `agency_summon_expert` | `required: ["expert", "task"]`, `providerId?`, `model?`, `locale?` | 命中身份查询 (`264-271`) 在 `locale: "en"` 下仍回中文 | 有原生/外部与身份查询测试 |
| `agency_summon_team` | `required: ["team", "task"]`, `providerId?`, `model?`, `locale?` | **偏差严重**：外部团队双重套用冲突 `executionPrompt`；`relay` 永远 `"第 1 棒"`；混合 `relay` 传 `undefined`；全失败仍 `isError: false` | **有盲区**：未查消息正文、未测 3 步以上与混合 `relay` |
| `agency_manage` | `required: ["action"]`, `payload?: object` | **Schema 不透明**：无 `payload` 子属性定义、隐含别名字段；`bind_model` 错参数静默解绑；未校验 `slug`/`providerId` 存在 | **严重不足**：未测 6 个核心 CRUD/启停 action |
| `agency_open_ui` | `{}`（空 properties） | 仅静态拼接并返回一个固定 `sidecar://` 字符串，不验证 Sidecar 状态 | 仅做文案正则匹配 |

---

### Spec 轴结论摘要
- **统计**：共发现 **5 项高密度规格审计主题（含 P0: 1 项，P1: 4 项）**，逐一覆盖了 README 声明、Manifest、`SKILL.md` 字符预算（**已实测确认 892 < 1000 且有 `m5` 真实守护**）、7 个 MCP 工具 Schema 与 `m1`–`m10` 测试深度问题。
- **Spec 轴最严重问题**：`SPEC-01`（P0）与 `SPEC-03`（P1）：浏览器界面宣传的三大后台删除管理能力在无 Token/`18799` 桥接路径下全部 `403` 失效（并被不含 `Origin` 的 `m4` 测试掩盖），同时核心卖点“原生与外部共享不漂移的 `relay` / `review` 专家团”在实际代码中存在双重矛盾系统提示词、错写 `"第 1 棒"`、传入 `undefined` 与 MCP/Studio 行为分裂。

---

## 3. 必修 / 可延后整改清单汇总

> 下表按紧急度归纳前述双轴发现以便排期（未改变原双轴独立结论）：

| 优先级 | 编号 | 所在轴 | 定位（文件:行） | 整改要点 |
| :--- | :--- | :--- | :--- | :--- |
| **必修 (P0)** | `STD-01` | Standards | `sidecars/studio/server.mjs:456-464`, `lib/teams.mjs:244-249, 294-353` | 阻止 `upsertTeam` 覆盖内置 ID；`mapErrorStatus` 映射内置团队错误为 `400` 消除 `500` |
| **必修 (P0)** | `STD-02` | Standards | `sidecars/studio/server.mjs:805-811, 530-539` | 移除 `18799` 无条件 `allowNoToken: true` 旁路或改用受控短 Token 握手 |
| **必修 (P0)** | `STD-03` / `SPEC-01` | 双轴 | `sidecars/studio/index.html:1334-1348, 2112, 2309, 2546` vs `server.mjs:78-88` | 前端 `apiFetch` 写请求统一加 `X-Requested-With` 修复浏览器 `DELETE` 403 故障 |
| **必修 (P1)** | `SPEC-03` | Spec | `mcp-server.mjs:174-180, 376-387, 392, 428`, `lib/runner.mjs:297`, `server.mjs:402, 414-439` | 消除外部团队双重矛盾 `executionPrompt`；修复 `"第 1 棒"`、`undefined` handoff 与 Studio `review`/`relay` 行为撕裂 |
| **必修 (P1)** | `SPEC-02` | Spec | `README.md:69-70, 163`, `README.zh-CN.md:69-70, 163`, `toolbar/*` | 修正 `product-launch`/`security-audit` 表格、更新 `m1–m10` 目录与披露 `toolbar/` |
| **必修 (P1)** | `SPEC-04` | Spec | `mcp-server.mjs:119-122, 449-538, 264-271` | 补全 `agency_manage.payload` schema；阻止 `bind_model` 误清空；校验实体存在性 |
| **必修 (P1)** | `STD-04` | Standards | `lib/state.mjs:79-170, 230` | `loadState` 空文件保护、`crypto.randomUUID()`+清理、`ALLOWED_DIVISIONS`/`validateSafeSlug` 强化 |
| **必修 (P1)** | `STD-05` | Standards | `sidecars/studio/server.mjs:507-513, 625-755, 786-788, 814-819` | 修复 Windows 盘符大小写 `isMainModule`、补充 `safeDecodeParam`、`HEAD` 改 `statSync`、等待 `close` 退出 |
| **必修 (P1)** | `STD-06` | Standards | `lib/catalog.mjs:190, 301` | 优化 `getExpertPrompt` 按 slug 直读（破除 `O(N^2)` 64.9s 耗时）；修正 190 行死分支 |
| **必修 (P1)** | `STD-07` | Standards | `sidecars/studio/index.html:2322-2325, 2437, 2622-2624, 2729-2776` | 编辑团队保留 `role`、编辑渠道保留 `models` 列表并清理异常流程状态 |
| **必修 (P1)** | `SPEC-05` | Spec | `tests/m3`, `tests/m4`, `tests/m6`, `tests/m7`, `tests/m10` | 补充带 `Origin`/Token/错误分支端到端测试、清理 `m6` 临时目录、替换文本正则静态测试 |
| **可延后 (P2)** | `STD-08` | Standards | `lib/providers.mjs:207, 270`, `lib/runner.mjs:281, 476, 496`, `lib/frontmatter.mjs`, `toolbar/*` | `provider.id` 正则约束、超时上下限、`JSON.parse` 保护与 `toolbar/` 健壮性加固 |
| **可延后 (P2)** | `STD-09` | Standards | `mcp-server.mjs:219, 449-459, 677-680, 730-742` | `limit: null`、非对象 `arguments` 报 `-32602`、JSON-RPC Notification 出错禁止回包 |
| **可延后 (P3)** | `STD-10` | Standards | `lib/*`, `sidecars/studio/*`, `mcp-server.mjs` | 收敛重复存储/编排代码（`lib/storage.mjs`、`lib/orchestrator.mjs`）、清理死代码与 `favorites` |

---

## 4. 未验证项（`NOT RUN` / `未验证`）

1. **真实 Antigravity IDE + Chromium Webview 端到端交互**：`未验证`（只读审计与无头条件限制，未启动真实 Antigravity 客户端加载插件窗口并点击界面按钮、验证 `postMessage` 与实际 `Origin` 响应，前端 `DELETE` `403`、编辑丢 `role`/`models` 为基于 `index.html` 与 `server.mjs` 源码行级静态追踪与逻辑推导）。
2. **`toolbar/apply.mjs` 对本机 `azure-orbit` 插件 `app.asar` 的实际安装与卸载**：`NOT RUN`（因涉及修改宿主外部插件资产，严禁在只读审计中执行）。
3. **外部 LLM API 真实网络连通性**：`NOT RUN`（未配置或触发真实外部 OpenAI / Anthropic / Gemini 密钥请求；现有 `tests/m2`/`m3`/`m4`/`m6` 均运行于本地 `127.0.0.1` Mock HTTP 服务之上）。
4. **`npm run docs:review` 实际写入生成流程**：`NOT RUN`（按只读规则未重新生成覆盖 `docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md`，仅读取了脚本源码 `scripts/export-agy-review.mjs` 与校验了已存在产物通过 `tests/m8-review-doc.test.mjs`）。
5. **Node.js 精确最低版本 `20.0.0` 回归**：`未验证`（本机仅运行了当前系统已安装 Node 运行时下的测试套件；`package.json` 声明 `>=20.0.0` 依赖的 `Object.hasOwn` / `fetch` / `crypto.randomUUID` 在 Node >= 20 标准库存在性按标准特性确认，未在独立 Node 20.0.0 容器中运行）。
6. **331×2 份专家 Markdown 提示词全量语义质量审计**：`未验证`（超出代码与 Spec 结构评审范围，仅抽核格式解析器 `lib/frontmatter.mjs` 与目录测试结果）。
