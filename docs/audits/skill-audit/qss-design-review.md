---
title: 侧边栏工作室（Agency Agents Studio）界面质量评审报告
target_repo: <repo>
audit_mode: read-only
skill_applied: <host-skills>\qss-design-review\SKILL.md
date: 2026-12-05
status: completed
---

# 侧边栏工作室（Agency Agents Studio）界面质量评审报告

## 1. 审计范围与事实核验基线

### 1.1 实际审阅文件清单

本次只读审计直接完整阅读并核验了以下文件（未修改仓库内任何既有文件）：

- 评审方法论：`<host-skills>\qss-design-review\SKILL.md` 及其参考文档 `references/anti-ai-slop-qss.md`、`references/tokens-and-spacing.md`、`references/design-review.md`
- 工作室界面与服务端：`sidecars/studio/index.html`（全文件 2,846 行；未拆出独立 `.css` / `.js`）、`sidecars/studio/server.mjs`（801 行）、`sidecars/studio/sidecar.json`（21 行）
- 宿主注入工具栏：`toolbar/preload-buttons.js`（312 行）、`toolbar/install.mjs`（65 行）、`toolbar/apply.mjs`（32 行）
- 技能与品牌资产：`skills/agency-agents/SKILL.md`（12 行）、`assets/icon.svg`（26 行）、`plugin.json`（14 行）、`README.zh-CN.md`（84 行）
- 界面直接依赖的数据与执行模块：`lib/catalog.mjs`（339 行）、`lib/teams.mjs`（356 行）、`lib/state.mjs`（249 行）、`lib/providers.mjs`（291 行）、`lib/runner.mjs`（1–260 行）、`mcp-server.mjs`（1–300、470–620 行）
- 相关测试约束：`tests/m4-studio.test.mjs`、`tests/m7-selection.test.mjs`、`tests/m10-selection-feedback.test.mjs`

### 1.2 实测元数据规模（只读脚本采样）

通过只读执行 `lib/catalog.mjs` 的 `listExperts()` 实测当前内置专家库状态：
- 专家总数：`331` 位（无重名），覆盖 `22` 个领域（`division`）。
- 领域分布极度不均：前三大领域 `engineering`（74）、`specialized`（69）、`marketing`（45）合计 `188` 人（占 `56.8%`）；末尾 `research`（1）、`legal`（2）、`hr`（2）、`healthcare`（3）。
- 全部 `331` 位专家均包含 `color`（如 `#0D9488`、`#2563EB`、`green`、`indigo` 等）、`emoji`、`description` 字段。
- 专家名称最长 `22` 字符（`Unity Shader Graph 美术师`），简介最长 `167` 字符（`安全架构师`）。

---

## 2. QSS 评审方法论到 Web（Sidecar + 浮窗）的等价适配说明

`qss-design-review` 原面向 PySide6/QSS 桌面端（参考规范中含「天煞·劫」与「思图维声·字相」两套基线示例）。遵照 `SKILL.md`「视觉基线自校准」原则，**禁止直接套用原技能示例色值（如 `#E0399B` 品红或 `#f4f3f0` 纸灰）**，而是先从本仓库抽取真实视觉基线，再将 QSS 概念等价映射到 HTML/CSS WebView 场景：

### 2.1 本项目视觉基线提取（自校准结果）

- **产品定位与宿主容器**：Antigravity 辅助侧栏（`sidecar.json:17`，`SIDECAR_UI_ENTRYPOINT_AUX_PANE`）及聊天输入栏右上角嵌入浮窗（`toolbar/preload-buttons.js:9-10`，固定 `390×520px` Iframe）。
- **宣称风格**：`index.html:178` 注释声明 `Quick Picker View (DSH 1:1 Aesthetic)`，`README.zh-CN.md:83` 标明灵感源自 `MichengAI/dsh-agency-agents`。
- **实际 `:root` 令牌**（`index.html:8-36`）：
  - 深色底板：`--bg: #18181b`、`--bg-elevated: #1f1f23`、`--surface: #27272a`、`--surface-hover: #2f2f35`、`--surface-active: #34343c`
  - 边框与文字：`--border: #3f3f46`、`--border-subtle: rgba(255, 255, 255, 0.08)`、`--text: #f4f4f5`、`--text-secondary: #a1a1aa`、`--text-muted: #71717a`
  - 强调与语义色：`--blue: #3b82f6`、`--green: #10b981`、`--amber: #f59e0b`、`--red: #ef4444`、`--purple: #8b5cf6`
  - 圆角与阴影：`--radius-sm: 6px`、`--radius-md: 10px`、`--radius-lg: 12px`、`--shadow-sm`、`--shadow-lg`
  - 字体栈：`index.html:47` 为 `-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`（`13px / 1.45`）；`preload-buttons.js:101,142` 为 `system-ui, "Microsoft YaHei", sans-serif`。
- **品牌资产与实际样式裂痕**：`assets/icon.svg` 为紫蓝渐变学士帽+西装领结+金色流苏（`#8B5CF6 -> #6366F1 -> #4F46E5` + `#F59E0B`），但 `index.html:1051` 未引用该 SVG，而是使用 `🎓` Emoji 放在 `#6366f1 -> #3b82f6` 渐变方块内。

### 2.2 QSS → Web 等价映射表

| QSS 原规范维度 | Web 端（Sidecar / Iframe）等价检查项 |
|---|---|
| `theme.py TOKENS` 唯一权威 | `:root` CSS Custom Properties（颜色、字阶、4/8px 间距、圆角、字体栈）；检查组件 CSS 与 JS 内联 `style` 是否存在野生 Hex/px 值 |
| `qlineargradient(...)` 禁紫蓝渐变 | CSS `linear-gradient(...)` 与 SVG `<linearGradient>` 禁止 `#8B5CF6 / #6366F1 -> #3B82F6` 通用 AI 蓝紫渐变 |
| `QIcon` + SVG 替代 Emoji | 使用内联 `<svg stroke="currentColor">`（受 CSS `color` 控制）替代无法随主题着色的 OS Emoji（`🎓 ⚡ ⚙️ 🔍 👥`） |
| `QFrame#card` 描边与质感一致性 | 统一玻璃态/实体层次与悬停物理反馈；补齐 `color-scheme: dark` 确保 Chromium 原生 `<select>` / `<input>` 不退化为亮白控件 |
| 窗口最小尺寸（`960×640`）与 `QSplitter` | 适配真实宿主视口：**`390×520px` 浮窗**（`preload-buttons.js:9-10`）、**`320~420px` 窄侧栏**与宽屏标签页；禁止无下限保护的 `minmax(300px, 1fr)` 溢出 |
| 桌面键盘焦点与点击目标（`≥28×28px`） | 原生可聚焦语义标签（`<button>` / `tabindex="0"` + `Enter/Space`）、全站 `:focus-visible` 焦点环、弹窗焦点陷阱与还原、搜索框快捷键流 |
| `QT_QPA_PLATFORM=offscreen` 离屏截图 | 本次为只读源码静态审计，**真实像素渲染、滚动裁切与弹窗截图均标记为 `未验证`**（详见第 5 节） |

---

## 3. 五维界面评审总表

| 维度 | 得分 | 评级 | 核心问题摘要 | 是否必修（<7 分） |
|---|---:|---|---|---|
| 1. 哲学一致性 | **5 / 10** | 平庸拼盘 | 虽无空洞欢迎页与左侧色条，但全盘复用 Tailwind Zinc+Blue 默认色；`topbar` 玻璃态与实体卡片混搭；`expert-card` 与 `team-card` 悬停物理不一致；缺 `color-scheme: dark` 致原生下拉框白底割裂；`assets/icon.svg`、`index.html`、`preload-buttons.js` 三端品牌分裂 | **是（必修）** |
| 2. 视觉层级 | **5 / 10** | 层级扁平 | 标题 `14px` 与正文 `13px` 仅差 `1px`，全站被 `10~11.5px` 微型文字主导；搜索框在非聚焦态常亮蓝色光环抢夺第一焦点；后台默认展开 `<details open>` 22 张领域卡把真正核心列表挤出首屏；浮窗形成外壳+iframe 双顶栏 | **是（必修）** |
| 3. 工艺细节 | **4 / 10** | 毛边明显 | `:root` 缺失间距与字阶令牌；全站混用 11 种字号（含 `.5px`）、12+ 野生色值、7 种圆角（`--radius-sm` 定义却零使用）、大量非 4/8px 网格间距；多个按钮仅 `22~24px`；`390px` 浮窗下顶栏折行、`<328px` 网格溢出、抽屉三重嵌套滚动 | **是（必修）** |
| 4. 功能性 | **4 / 10** | 存在明确缺陷 | **内置团被误判为自建且删除报错 500**；后台列表截断 150 条无法翻页、团队选人截断 80 条无提示且无调序；331 卡片零键盘可达性与无防抖重绘；`selectCommand` 成功时仍覆写剪贴板；Token 模式下浮窗 `no-cors` 探针误判导致 403；空态无快捷引导 | **是（必修）** |
| 5. 原创性 | **3 / 10** | 明显 AI 模板味 | 命中反 AI 味第 1 条（紫蓝渐变）与第 2 条（Emoji 充当图标，`🔍` 设蓝无效）；丢弃 331 位专家自带的 `color` 元数据，仅用 36 张通用卡通图哈希轮播；缺少选人台/协作流（`parallel/review/relay`）的签名视觉细节 | **是（必修）** |

> **严重级别统计**：`P0` 0 项 · `P1` 6 项 · `P2` 6 项 · `P3` 1 项（共 13 项，5 个维度均低于 7 分，全部进入必修清单）。

---

## 4. 逐条发现与可执行改法

### F-01 [P1 · 功能性] 内置专家团属性判断错误，误标「自建」且点击「删除」触发 500 报错

- **位置**：`sidecars/studio/index.html:2230, 2246, 2258-2279`；关联 `lib/teams.mjs:20, 158, 247, 351-353` 与 `sidecars/studio/server.mjs:451-460, 685-688`
- **证据**：
  - `lib/teams.mjs:20, 247` 返回给 `/api/teams` 的内置团队对象字段为 `isBuiltin: true`（无 `builtin` 也无 `isCustom` 字段）。
  - `sidecars/studio/index.html:2230` 却写为：
    ```js
    const isCustom = team.isCustom !== false && !team.builtin;
    ```
  - 当 `team.isCustom === undefined` 且 `team.builtin === undefined` 时，`isCustom` 恒为 `true`。
- **为什么是问题**：
  1. 全部 4 个内置团（`tech-review`、`product-launch`、`security-audit`、`fullstack-delivery`）在「后台管理 → 专家团管理」中全部错误显示紫色 `自建` 徽章，而非 `内置`。
  2. 每个内置团都会渲染 `编辑` 和 `删除` 按钮；用户点击 `删除` 并二次确认后，调用 `DELETE /api/teams/tech-review`，触发 `lib/teams.mjs:352` 抛出 `Cannot delete built-in team: tech-review`，而 `server.mjs:451-460` 的 `mapErrorStatus` 未匹配 `Cannot delete`，最终返回 **HTTP 500** 错误弹窗。
- **具体改法**：
  1. 修正 `sidecars/studio/index.html:2230` 的判断逻辑，同时兼容 `isBuiltin` 与 `builtin` 字段：
     ```js
     // sidecars/studio/index.html:2230
     const isBuiltin = Boolean(team.isBuiltin || team.builtin);
     const isCustom = !isBuiltin && team.isCustom !== false;
     ```
  2. 对 `isBuiltin` 的团队隐藏 `删除` 按钮，将 `编辑` 改为只读「查看 / 克隆为自建团」或明确提示「基于内置模板另存」，避免无意间写入 `teams.json` 覆盖内置定义（见 `lib/teams.mjs:236`）。
  3. 同步在 `sidecars/studio/server.mjs:458` 补充 `Cannot delete built-in` 状态映射为 `400`（或 `403`）而非 `500`。

---

### F-02 [P1 · 功能性] 331 位专家在后台管理与团队编排中被硬截断，且无分页/调序能力

- **位置**：`sidecars/studio/index.html:2033-2114`（后台专家列表）、`sidecars/studio/index.html:2332-2373`（`openTeamEditorModal`）；关联 `sidecars/studio/server.mjs:423-425`
- **证据**：
  - `index.html:2034`：`const visible = matched.slice(0, 150);`（无翻页、无「加载更多」按钮）。
  - `index.html:2354`：`const matched = filterExpertsList(filterInput.value, "", true).slice(0, 80);`（团队成员选择器静默截断前 80 名，无任何截断提示、无领域筛选下拉框）。
  - `server.mjs:424-425`：`review` 模式下默认把 `members` 数组**最后一位**当作 Reviewer，`relay` 模式按数组顺序接力；而 `index.html:2332-2350` 的已选成员仅提供删除 `×`，无上移/下移按钮，也未说明末尾成员角色。
- **为什么是问题**：
  - 331 位专家按默认字母序仅前 150 位可见，后台「全库浏览」时第 151–331 位专家（超过 54% 的专家，含多个高频领域）**在 UI 上完全无法触达**；创建专家团时更有 251 位专家被静默藏匿。
  - 在需要调整 `relay` 顺序或指定 `review` 终审专家时，用户必须删除重选全部后续成员，操作成本极高且极易出错。
- **具体改法**：
  1. 后台列表改为增量分页（例如每页 `60` 条，点击「加载更多（剩余 N 位）」或滚动到底自动追加）：
     ```js
     // 在 state 中维护 adminRenderLimit: 60（筛选条件变化时重置为 60）
     const visible = matched.slice(0, state.adminRenderLimit);
     if (matched.length > visible.length) {
       listNode.appendChild(
         el("button", {
           type: "button",
           class: "btn btn-sm",
           style: { alignSelf: "center", marginTop: "8px" },
           text: `加载更多（已显示 ${visible.length} / ${matched.length} 位）`,
           onClick: () => {
             state.adminRenderLimit += 60;
             renderAdminExperts();
           }
         })
       );
     }
     ```
  2. 在 `openTeamEditorModal` 中增加领域 `<select>` 过滤、显式截断提示与成员 `↑ / ↓` 排序按钮，并在 `modeSelect.value === "review"` 时于 `selectedChipsBox` 下方渲染明确说明（`"评审模式说明：最后一位成员将作为综合评审官（Reviewer）"`）：
     ```js
     // selectedSlugs 顺序按钮片段
     const move = (from, to) => {
       if (to < 0 || to >= selectedSlugs.length) return;
       const [picked] = selectedSlugs.splice(from, 1);
       selectedSlugs.splice(to, 0, picked);
       renderSelectedChips();
     };
     ```

---

### F-03 [P1 · 功能性 / 工艺细节] 键盘导航、焦点环与模态框焦点管理系统性缺失

- **位置**：`sidecars/studio/index.html:368-390, 507-523, 757-798, 1065-1092, 1140, 1367-1447, 1563-1598, 1656-1687`；`toolbar/preload-buttons.js:268-274`
- **证据**：
  - 检索 `index.html` 全文，**`:focus-visible` 出现 0 次，`tabindex` 出现 0 次**。
  - 331 张 `.expert-card`（`1564`）与全部 `.team-card`（`1657`）均为裸 `<div>` 绑定 `onClick`，既无 `tabindex="0"` / `role="button"`，也不响应 `Enter` / `Space`。
  - `.switch input`（`765-769`）设 `opacity: 0; width: 0; height: 0;` 后未写 `.switch input:focus-visible + .slider` 样式，键盘 `Tab` 到开关时焦点完全隐身。
  - `#tabExpertsBtn`/`#tabTeamsBtn`（`1065-1068`）与 `.studio-tabs`（`1088-1092`）缺 `aria-selected` 与 `role="tab"`（后台标签缺 `role="tab"`）；`.mini-icon-btn`（`1586, 1673`）缺 `aria-label`。
  - `#quickSearchInput` 仅支持 `/` 聚焦（`1443`），按 `Esc` 不清空搜索词，按 `↓`/`Enter` 不能选中首条/上下切换卡片。
  - `openModal`（`1367-1389`）打开弹窗时不将焦点移入弹窗，关闭时不还原焦点至触发元素，且无 `Tab` 焦点循环拦截；另外当焦点在 `<iframe>` 内时，`preload-buttons.js:268-274` 监听父窗口 `Escape` 无法触发关闭。
- **为什么是问题**：
  - 「快选面板」的核心定位是高频键盘快选台，却无法用纯键盘完成「`/` 搜索 → `↓`/`Enter` 选人召唤 → `Esc` 关闭/清空」的最短工作流；残障/键盘用户完全无法触达 331 张专家卡片。
- **具体改法**：
  1. 为全站交互元件补充统一的 `:focus-visible` 与开关焦点环 CSS：
     ```css
     :is(button, input, select, textarea, summary, [tabindex]):focus-visible {
       outline: 2px solid var(--blue);
       outline-offset: 2px;
     }
     .switch input:focus-visible + .slider {
       outline: 2px solid var(--blue);
       outline-offset: 2px;
     }
     ```
  2. 为 `.expert-card` 与 `.team-card` 补全语义及键盘触发（`tabindex="0"`, `role="button"`, `aria-label`），或直接将卡片主体改为 `<button type="button">` 并把右侧动作按钮置于兄弟层避免嵌套交互元素：
     ```js
     card.setAttribute("tabindex", "0");
     card.setAttribute("role", "button");
     card.setAttribute("aria-label", `选择专家 ${expert.name}（${divLabel}）`);
     card.addEventListener("keydown", (e) => {
       if (e.key === "Enter" || e.key === " ") {
         e.preventDefault();
         card.click();
       }
     });
     ```
  3. 搜索框内支持 `ArrowDown` 跳入首张卡片、`Enter` 直接触发当前唯一/首张可见结果（或加高亮态）、`Escape` 在有词时先清空关键词；在 `iframe` 内按 `Escape` 且无弹窗、无搜索词时向父窗口发 `postMessage({ type: "agy-agency-close" })`，由 `preload-buttons.js` 响应 `closePanel()`。
  4. `openModal` 记录 `lastFocusedEl = document.activeElement` 并聚焦第一个可聚焦元素；`closeModal` 将焦点归还 `lastFocusedEl`。

---

### F-04 [P1 · 功能性] `selectCommand` 成功填框后仍覆写剪贴板，且浮窗 `no-cors` 探针会在 Token 鉴权下误判 403

- **位置**：`sidecars/studio/index.html:1268-1295`；`toolbar/preload-buttons.js:204-209`；`sidecars/studio/server.mjs:784-790`
- **证据**：
  - `sidecars/studio/index.html:1291`：
    ```js
    const [ok, copied] = await Promise.all([inserted, copyText(text)]);
    if (ok) showToast("已填入对话框，请在冒号后输入任务");
    ```
    无论 `postMessage` 插入是否成功，`copyText(text)` 都会并发执行。
  - `toolbar/preload-buttons.js:205-209`：
    ```js
    fetch(targetUrl + "api/health", { mode: "no-cors", cache: "no-store" })
      .then(() => { frame.src = targetUrl; body.append(frame); })
    ```
  - `sidecars/studio/server.mjs:784-790`：仅当 `actualPort !== 18799` 时才启动免 Token 的 `bridgeServer`；若主服务自身监听 `18799` 且启用了 `ANTIGRAVITY_SIDECAR_UI_TOKEN`，`18799` 将强制校验 Token。
- **为什么是问题**：
  1. 开发者常用工作流是「先复制一段报错日志/代码路径 → 点浮窗选一位专家 → 自动填入 `[专家召唤] xxx：` 后直接 `Ctrl+V` 粘贴任务」。当前 `Promise.all` 在自动填入成功后仍**静默覆盖系统剪贴板**，直接破坏用户原本复制好的任务上下文！
  2. 若 18799 端口运行带 Token 校验的实例，浏览器对 `mode: "no-cors"` 的 403 响应同样会走 `.then()` 分支把 `iframe` 挂上去，随后 `index.html` 首屏接口全部 403，界面卡在「加载失败」。
- **具体改法**：
  1. 调整 `selectCommand`（**注意**：`tests/m10-selection-feedback.test.mjs:6` 按函数签名字符串切片，改写时需保留 `async function selectCommand(text)` 与 `async function copyText(text)` 边界，或同步更新该测试）：
     ```js
     async function selectCommand(text) {
       // ...inserted promise 保持不变...
       const ok = await inserted;
       if (ok) {
         showToast("已填入对话框，请在冒号后输入任务");
         return;
       }
       const copied = await copyText(text);
       if (copied) showToast("已复制召唤指令；请在对话框按 Ctrl+V，再输入任务");
       else showToast(`无法自动填入或复制，请手动输入：${text}`, true);
     }
     ```
  2. `server.mjs` 在暴露 `18799` 供 `preload-buttons.js` 调用时应明确允许本地无 Token 的 `GET /api/health`（或返回明确可识别提示），避免仅依赖 `no-cors` 盲探。

---

### F-05 [P1 · 功能性] 331 项长列表无防抖全量同步重建 DOM，窄窗浏览定位效率低

- **位置**：`sidecars/studio/index.html:1449-1483, 1505-1612, 2045, 2781-2805`；关联 `lib/catalog.mjs:150-204`、`lib/state.mjs:125`
- **证据**：
  - `index.html:2802-2805`：`quickSearchInput` 每次 `input` 事件**无防抖**直接调用 `renderQuickView()`。
  - `renderQuickView()`（`1512-1612`）：先 `clearNode(strip)` 与 `clearNode(container)`，再循环 22 个分组同步创建 **331 张卡片（约 3,300+ 个 DOM 节点 + 331 个 `<img>` 元素 + 23 个分类 chip）**；仅 `engineering` 单个分组就有 `74` 张卡，在 `390px` 单列视口中拉出数千像素纵向滚动条。
  - `setView()`（`2787`）调用 `renderAll()`，切换视图时会把**处于 `.hidden` 状态的另一套视图也重新构建一遍**。
  - `renderAdminExperts` 单条开关切换（`2045`）会触发 `await loadAllData()`，不仅在服务端重新同步读取磁盘上 331 份 `.md` frontmatter（`catalog.mjs:150-204`），还把整个列表 DOM 摧毁重建，导致滚动位置与按钮焦点丢失。
  - `quickDivisionStrip`（`1528-1540`）只展示中文领域名，不显示数量（`74` 与 `1` 视觉完全一样），且未接入后端 `lib/state.mjs:125` 已预留的 `favorites`（常用/收藏专家置顶）。
- **为什么是问题**：
  - 在宿主 WebView（尤其中低端 Windows 核显或高缩放桌面环境）快速键入中文拼音/英文时，每敲一个字符都摧毁重建 3,300+ DOM 节点会导致输入卡顿丢帧；`22` 个领域按固定键序排布、`390px` 宽度下横向滚动条仅 `4px` 且无计数，找小众领域或翻过 `engineering (74)` 极耗体力。
- **具体改法**：
  1. 为搜索加 `120ms` 防抖，且分离「领域筛选条」与「列表区」渲染，避免每次打字销毁重绑 23 个 `.div-chip`：
     ```js
     let searchTimer = 0;
     elCache.quickSearchInput.addEventListener("input", () => {
       state.quickQuery = elCache.quickSearchInput.value;
       elCache.quickSearchClear.classList.toggle("hidden", !state.quickQuery);
       clearTimeout(searchTimer);
       searchTimer = setTimeout(() => renderQuickListOnly(), 120);
     });
     ```
  2. `setView()` 按需只渲染目标视图，不再调用双视图重绘 `renderAll()`；开关切换成功时优先局部更新 `expert.enabled`、`brandCount` 与对应领域计数，不整页重置滚动条。
  3. 列表采用**分批挂载（每帧/chunk 60 张）或默认折叠超过 20 人的大分组/展开切换**，并在 `.div-chip` 上显示人数（如 `工程 74`、`研究 1`），把「已绑定专属模型 / 常用收藏（接入 `state.favorites`）」置于快速入口顶部。

---

### F-06 [P1 · 原创性 / 哲学一致性] 命中「反 AI 味铁律」第 1 条（紫蓝渐变）与第 2 条（Emoji 当图标且无法着色）

- **位置**：`sidecars/studio/index.html:107, 226-232, 1051, 1056-1057, 1070, 1340, 1857, 1936, 2150-2151`；`assets/icon.svg:3-10`；`toolbar/preload-buttons.js:6`
- **证据**：
  - 违反规则 1（禁紫蓝渐变）：`index.html:107` 写有 `background: linear-gradient(135deg, #6366f1, #3b82f6);`；`assets/icon.svg:3-10` 写有 `#8B5CF6 -> #6366F1 -> #4F46E5` 紫蓝渐变。
  - 违反规则 2（禁 Emoji 当图标）：顶栏 Logo `🎓`（`1051`）、主导航 `⚡ 快选面板`（`1056`）与 `⚙️ 后台管理`（`1057`）、搜索图标 `🔍`（`1070`）、兜底头像 `👤`（`1340`）、团队弹窗标题 `👥`（`1936`）全部为 OS Emoji。
  - **客观失效证据**：`index.html:229` 给 `.search-icon` 设置了 `color: var(--blue);`，但由于容器内是彩色 Emoji `🔍`，**`color` 属性在 Chromium/Windows 下完全不生效**，直接印证了 `anti-ai-slop-qss.md` 指出的「无法随主题着色、跨平台渲染不一致」。
- **为什么是问题**：
  - 紫蓝渐变 + Emoji 导航是典型 AI 生成后台的识别特征，而且在已提供矢量图标 `assets/icon.svg` 的前提下却在页面里用 `🎓` Emoji 替代，造成视觉粗陋与主色失控。
- **具体改法**：
  1. 剔除 `.brand-mark` 的 `#6366f1 -> #3b82f6` 紫蓝渐变，改用仓库既有的品牌标识与实色/主题色徽章；搜索、导航、关闭、执行、团队图标全部替换为 `16×16px` 单色线性 SVG（`stroke="currentColor"`）：
     ```css
     .brand-mark {
       width: 28px;
       height: 28px;
       border-radius: var(--radius-sm);
       background: var(--surface);
       border: 1px solid var(--border);
       display: inline-flex;
       align-items: center;
       justify-content: center;
       color: var(--accent);
       flex-shrink: 0;
     }
     .search-icon svg {
       width: 15px;
       height: 15px;
       display: block;
     }
     ```
     ```html
     <!-- 搜索框图标（可真实随 --accent 着色） -->
     <span class="search-icon" aria-hidden="true">
       <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75">
         <circle cx="8.5" cy="8.5" r="5.5" />
         <path d="M13 13l4 4" stroke-linecap="round" />
       </svg>
     </span>
     ```

---

### F-07 [P2 · 功能性] 模型渠道弹窗存在状态撕裂与交互反直觉，专家抽屉未标识已禁用渠道

- **位置**：`sidecars/studio/index.html:1723-1730, 1887-1891, 2646-2771`；关联 `lib/providers.mjs:208-211`、`lib/runner.mjs:246-255`
- **证据**：
  - `index.html:2648-2652` & `2684-2711`：新建渠道时点击「获取模型」会触发 `autoSaveAndFetch()`，该函数内部直接篡改 `existing`、`idInput.value` 与 `saveBtn.textContent = "保存渠道"`，且 `finally` 在异步 `fetchModelsBtn.click()` 完成前就重置了保存按钮，弹窗标题仍停留在 `"添加外部模型渠道"`、`idInput.disabled` 仍为 `false`。
  - `index.html:2666-2668`：若 `selectedModels.size === 0`，获取模型后**自动全选所有返回模型**（大型中转站可能返回上百个模型）。
  - `index.html:2736-2738`：标签 `默认模型 *`（`2755`）标星必填，但后端 `providers.mjs:211` 允许空值；保存时如果 `modelInput` 为空，代码先 `closeModal()` 弹「已保存」，紧接着又 `openProviderModal(saved?.provider)` **闪回重开编辑弹窗**。
  - `index.html:1723-1730` & `1887-1891`：专家抽屉和团队试跑的 `providerSelect` 列出所有 `state.providers` 却不标识 `!p.enabled`，而 `lib/runner.mjs:246-255` 会直接拒绝已禁用渠道（`Provider is disabled`）。
- **为什么是问题**：
  - 新增渠道流程出现「标题说添加、按钮变保存、点一次保存关闭又突然弹出编辑框」的精神分裂交互；选了已禁用渠道却在点击试跑后才报错，破坏操作预期。
- **具体改法**：
  1. 去掉 `2736-2738` 保存后自动重开弹窗的逻辑，并在 `默认模型` 标签去掉强制 `*` 或改为「默认模型（可先留空，保存后点获取模型选择）」。
  2. 将 `autoSaveAndFetch` 改为显式的单次保存并刷新弹窗视图，禁止手工篡改半套 DOM 状态；获取模型后仅默认选中第一项（或保留用户手选），不再全选全部列表。
  3. 在 `openExpertDrawer` 与 `openTeamRunnerModal` 的渠道下拉项中显式标注状态并禁用已停用项或排至末尾：
     ```js
     text: `${p.name} (${p.protocol}${p.model ? ` · ${p.model}` : ""})${p.enabled ? "" : " [已禁用]"}`,
     disabled: !p.enabled
     ```

---

### F-08 [P2 · 功能性 / 哲学一致性] 自建专家 `Emoji` 输入框被强行遮蔽，331 位专家头像高度同质

- **位置**：`sidecars/studio/index.html:1338-1356, 2147-2152, 2201`；`lib/catalog.mjs:113-119, 174, 196`
- **证据**：
  - `openCustomExpertModal` 专门提供 `Emoji 图标` 输入框（默认 `"🧠"`，占位符 `"🛡️"`，`2147-2152`）。
  - 然而 `lib/catalog.mjs:196` 为自建专家同样执行 `avatar: assignAvatar(custom.slug, brandingFiles)`，而 `createAvatarNode`（`index.html:1341-1351`）只要检测到 `item.avatar` 非空就渲染 `<img src="/branding/expert-cartoon-xx.jpg">`，`item.emoji` 仅作为图片 `error` 时的兜底。
  - 全库 `331` 位专家共用 `assets/branding/` 下 `36` 张 `expert-cartoon-*.jpg`，平均每 9 位毫无关系的专家（如安全专家与财务专家）撞脸同一张头像；而 331 位专家 100% 携带的 `expert.color` 在前端完全未被引用。
- **为什么是问题**：
  - 用户精心为自建专家填写了 `🛡️` 图标，保存后卡片却显示一张随机卡通人脸，属于清晰的「表单字段无效 / 虚假反馈」；36 张图循环导致视觉记忆锚点失效。
- **具体改法**：
  1. 自建专家若显式填写了非默认 `emoji`（且未上传自定义图片），卡片头像直接渲染该徽记配主题底色；或在 `createAvatarNode` 中优先尊重 `item.isCustom && item.emoji`。
  2. 为内置专家引入基于 `expert.division` / `expert.color` 的**领域色点 / 边框微光 + 专业徽记角标**，降低撞脸带来的辨识混乱。

---

### F-09 [P2 · 工艺细节] 设计令牌体系大量失守：11 种字号、野生色值、偏离 4/8px 网格与闲置圆角令牌

- **位置**：`sidecars/studio/index.html:8-36, 48-1040` 及 `1393, 1668-1669, 2476-2615`；`toolbar/preload-buttons.js:83-202`
- **证据**：
  - **字体与字阶失控**：`:root` 未定义 `--font-*` 与 `--font-size-*`。全文共混用 **11 种字号**（`10px`, `10.5px`, `11px`, `11.5px`, `12px`, `12.5px`, `13px`, `13.5px`, `14px`, `15px`, `18px`）；`brand-title`（`14px`）与正文（`13px`）仅差 `1px`，而绝大部分元数据使用 `10~11.5px` 超小字号。
  - **4/8px 间距网格被打破**：出现 `3px`, `5px`, `6px`, `7px`, `9px`, `10px`, `11px`, `14px`, `15px`, `18px`, `35px`, `36px`（如 `.view-btn` `5px 11px`、`.picker-tab` `5px 18px`、`.search-input` `9px 36px 9px 35px`、`.topbar` `10px 14px`）。
  - **野生硬编码色值（`:root` 之外）**：`#3f3f46`（硬编码 4 次未引用 `--border`）、`#52525b`、`#6366f1`、`#60a5fa`、`#93c5fd`、`#c4b5fd`、`#fcd34d`、`#6ee7b7`、`#fca5a5`、`#f87171`、`#e4e4e7`、`#111827`（`.toast` 跳出 Zinc 体系变成 Slate）、`#2b1215`、`#fecaca`。
  - **圆角令牌形同虚设**：`:root` 定义了 `--radius-sm: 6px`、`--radius-md: 10px`、`--radius-lg: 12px`，但全文件 **`var(--radius-sm)` 使用次数为 0**，反而散落 `4px`, `5px`, `6px`, `8px`, `9px`, `10px`, `14px` 共 7 套圆角数值。
- **为什么是问题**：
  - 工艺失真令页面在细节处显露明显「拼凑感」；`10~11.5px` 汉字在 Windows 100% DPI 屏幕下发虚难读；野生色值导致无法统一微调对比度或切换高亮主题。
- **具体改法**：
  在 `:root` 补齐间距、字阶、字体与衍生文字色令牌，并统一约束组件引用（**注意**：`tests/m7-selection.test.mjs:44-46` 正则硬匹配 `.division-strip` 的 `scrollbar-color: #3f3f46 transparent`、`height: 4px` 及 `background: #3f3f46`，该三行暂需保留或同步改测）：
  ```css
  :root {
    --font-sans: "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", system-ui, sans-serif;
    --font-mono: ui-monospace, "Cascadia Code", Consolas, monospace;
    --fs-xs: 11px;   /* 辅助徽章，尽量少用 10px */
    --fs-sm: 12px;   /* 次级标签、说明 */
    --fs-base: 13px; /* 正文、卡片名、输入框 */
    --fs-md: 15px;   /* 分组/弹窗标题 */
    --fs-lg: 18px;   /* 工作台主标题 */
    --space-1: 4px;  --space-2: 8px;  --space-3: 12px;
    --space-4: 16px; --space-5: 24px;
    --radius-sm: 6px; --radius-md: 8px; --radius-lg: 12px;
    --accent: #0ea5e9; /* 或收口后主强调色，替代混合蓝紫 */
    --text-info: #7dd3fc; --text-ok: #6ee7b7; --text-warn: #fcd34d; --text-err: #fca5a5;
  }
  ```

---

### F-10 [P2 · 工艺细节 / 视觉层级] 窄侧栏与 `390×520` 浮窗适配失衡：双顶栏折行、网格溢出、抽屉三重嵌套滚动与白底原生下拉框

- **位置**：`sidecars/studio/index.html:42-51, 81-164, 364, 503, 803, 944-968, 1098, 1104-1109`；`toolbar/preload-buttons.js:9-10, 145-174`；`sidecars/studio/sidecar.json:17`
- **证据**：
  - **浮窗双顶栏 + 顶栏折行**：`preload-buttons.js:9-10` 创建 `390×520px` 浮窗并自带 `32px` 标题栏（`145-156`）；内部 `index.html:81-94` `.topbar` 又有「🎓 专家工作台 + `331 / 331 位专家` + `⚡ 快选面板 / ⚙️ 后台管理`」合计宽度约 `413px > 390px`，触发 `flex-wrap: wrap` 折成两行，吃掉约 `90px` 垂直高度，留给专家列表的实际视口不足 `300px`。
  - **窄边栏横向溢出风险**：`.expert-grid`（`minmax(230px, 1fr)`）、`.team-grid`（`minmax(280px, 1fr)`）、`.provider-grid`（`minmax(300px, 1fr)`）均未写 `min(..., 100%)` 保护。在 `<328px` 的 Antigravity 辅助侧栏中，`300px` 最小列宽叠加 `.main-content` 左右 `28px` 内边距会撑出横向滚动条。
  - **后台首屏被折叠面板吞没**：`index.html:1104-1109` `<details open>` 默认展开 `22 个领域批量启用 / 禁用`，在 `390px` 单列下会堆叠成 **22 行高卡片（约 1,100px 高）**，将真正高频使用的 `#adminExpertsList` 彻底推离首屏。
  - **抽屉多重滚动**：在 `520px` 高浮窗内打开 `openExpertDrawer`，`.modal-panel` 最大高仅 `468px`（`90vh`），其中 `.modal-body` 内部叠加 `prompt-preview`（`max-height: 200px`）与 `run-output`（`max-height: 240px`），产生「弹窗外滚动 + body 滚动 + 代码块/输出框内滚动」三重滚轮冲突。
  - **缺 `color-scheme: dark`**：`index.html` 全文无 `color-scheme: dark`，Windows Chromium/WebView 下 `<select>` 弹出菜单呈刺眼白底，原生复选框风格不统一。
- **具体改法**：
  1. 声明暗色主题协议，修正所有栅格防溢出：
     ```css
     :root { color-scheme: dark; }
     .expert-grid { grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr)); }
     .team-grid { grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr)); }
     .provider-grid { grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr)); }
     ```
  2. 为 `preload-buttons.js` 的嵌入模式加参数 `?embed=popup`（或 `@media (max-width: 440px)` 紧凑规则）：顶栏隐藏重复标题文字或压缩 `brand-count` 为紧凑数字 `331`，确保 `390px` 下顶栏严格单行（`≤44px`）。
  3. 将 `<details open>`（`1104`）改为**默认收起**（`<details>` 去掉 `open`），并添加折叠指示箭头与当前启用统计摘要。
  4. `openExpertDrawer` 在小视口下将「Prompt 预览 / 模型绑定 / 面板试跑」拆为抽屉内三个紧凑子 Tab（或默认折叠 `prompt-preview` 到 `96px` 可展开），消除三重嵌套滚动条。

---

### F-11 [P2 · 工艺细节 / 视觉层级] 点击热区偏小、焦点光环常亮抢戏、悬停物理与玻璃态材质矛盾、空态缺少行动引导

- **位置**：`sidecars/studio/index.html:85-86, 237-238, 259-260, 382-386, 479-481, 519-522, 996-1003, 1666-1684, 2057, 2337-2346`；`toolbar/preload-buttons.js:160-161`
- **证据**：
  - **低于 28×28px 准则的点击目标**：`.mini-icon-btn`（`479-481`）为 `24×24px`；`.search-clear`（`259-260`）与浮窗关闭按钮（`preload-buttons.js:160-161`）为 `22×22px`；团队编辑器移除成员 `×` 按钮（`2337-2346`）`padding: 0 2px` 仅约 `12×16px`。
  - **层级抢占**：`.search-input`（`237-238`）在**未聚焦常态**即带有 `border: 1.5px solid var(--blue); box-shadow: 0 0 0 3px var(--blue-ring);`，视觉权重甚至压过选中态按钮和卡片。
  - **材质与动效分裂**：`.topbar` 与 `.modal-backdrop` 使用 `backdrop-filter: blur(...)` 玻璃态，卡片与面板却是全不透明实底；`.expert-card:hover`（`385`）有 `translateY(-1px)` 上浮，同级的 `.team-card:hover`（`519-522`）却静止不动；`team-card-top` 左侧文本容器（`1667`）及 `admin-row` 文本容器（`2057`）缺少 `flex: 1; min-width: 0`，长标题可能挤压右侧徽章或无法正确省略号截断。
  - **空态干瘪**：7 处 `.empty-state` 均仅有一句纯文本，如筛选无结果或无渠道时无对应操作按钮。
- **具体改法**：
  1. 放大触控/点击区至 `≥ 28×28px`，搜索框常态回归 `1px solid var(--border)`，仅在 `:focus` / `:focus-visible` 亮起聚焦光环：
     ```css
     .mini-icon-btn, .search-clear { width: 28px; height: 28px; }
     .search-input {
       border: 1px solid var(--border);
       box-shadow: none;
     }
     .search-input:focus {
       border-color: var(--accent);
       box-shadow: 0 0 0 3px var(--blue-ring);
     }
     .team-card:hover { transform: translateY(-1px); }
     .team-card-top > :first-child,
     .admin-row-main > :last-child { flex: 1; min-width: 0; }
     ```
  2. 为空态补齐主行动按钮：搜索无匹配时提供「清空筛选」按钮；领域下全禁用时提示「当前领域已全部禁用」+「去后台开启」跳转按钮；渠道为空时在虚线框内直接放「+ 添加模型渠道」主按钮。

---

### F-12 [P2 · 原创性 / 哲学一致性] 缺少「专家调度台」视觉签名细节，未衔接 `SKILL.md` 轻选人与 `favorites` 能力

- **位置**：`sidecars/studio/index.html:8-36, 531-542, 1563-1688`；`lib/state.mjs:125`；`skills/agency-agents/SKILL.md:8-12`
- **证据**：
  - 全站视觉停留在通用 Zinc-900 + Blue-500 管理模板；遮住左上角「专家工作台」四字后无法辨认产品品类。
  - `team-card`（`531-542`）对协作模式仅渲染生硬全大写英文 `PARALLEL` / `REVIEW` / `RELAY`，缺少中文拓扑说明（并行并发 / 主审会审 / 顺序接力）与执行流节点示意图。
  - `lib/state.mjs:125` 已持久化 `favorites: string[]`，但 Studio UI 与 `server.mjs` 均未暴露收藏置顶；`skills/agency-agents/SKILL.md:9` 强调「不确定时查 3~5 位供选择」，但 Quick Picker 没有「加入对比 / 多选组建临时团队 / 常用置顶」等选人台专属交互。
- **为什么是问题**：
  - 缺少代表「专家调度台 / 多专家编排台」的签名细节（Signature Detail），使得 331 名专家与 4 种协作模式沦为普通列表 CRUD。
- **具体改法**：
  1. 引入「领域色谱标记 + 协作拓扑微缩图」作为工作台签名细节：
     - 专家卡片左侧或头像外环映射所属领域主题色（规范化 `expert.color` 到低饱和色阶），右上角展示简明能力标签。
     - 团队卡片把 `PARALLEL / REVIEW / RELAY` 改造为双语模式标签 + 成员连线示意（例如 `relay` 显示 `A → B → C` 接力链路，`review` 高亮末位 `[审] C`）。
  2. 打通 `state.favorites` 星标收藏接口并在快选顶部渲染「常用专家」快捷条（最多 6~8 枚胶囊，一键直填指令），真正发挥「选人台」的高频效率优势。

---

### F-13 [P3 · 工程与交互体验建议] 单文件内联体量膨胀、弹窗缺提交锁与行内校验、试跑结果缺少一键复制

- **位置**：`sidecars/studio/index.html:1153-2844`、`2166-2190`、`2379-2402`、`2714-2743`、`1805-1844`、`1897-1933`
- **证据**：
  - `index.html` 单文件达 `2,846` 行（CSS `1,038` 行 + JS `1,690` 行）；同时 `tests/m7-selection.test.mjs:11,43-47` 与 `tests/m10-selection-feedback.test.mjs:5-6` 直接按正则和函数边界截取 `index.html` 字符串。
  - `openCustomExpertModal`（`2166`）、`openTeamEditorModal`（`2379`）、`openProviderModal`（`2714`）的保存按钮均未设置提交期 `disabled` 防重入锁，且全部依赖 `2.6s` 自动消失的顶部 Toast 报后端校验错，无字段级红色内联提示。
  - 专家抽屉与团队试跑的 `.run-output`（`1805, 1897`）输出长文本后没有「复制结果」按钮。
- **具体改法**：
  1. 为三个创建/编辑弹窗增加统一 `submitWithLock(btn, fn)` 封装（提交中置灰并改文案为「保存中…」）与表单顶部/字段下方内联 `.form-error` 容器，错误不再仅靠 2.6 秒 Toast 一闪而过。
  2. 为 `.run-output` 右上角增加「复制输出」按钮（调用 `copyText`）。
  3. 后续拆分 `studio.css` / `studio.js` 时，需同步调整 `server.mjs` 静态资源白名单路由以及 `m7-selection.test.mjs`、`m10-selection-feedback.test.mjs` 的读取路径断言。

---

## 5. 未验证项清单

遵循「只依据实际读到的内容下结论，不编造未观察输出」原则，以下内容在本轮只读源码审计中**未验证**：

1. **真实运行时截图与像素对比度实测**：`未验证`（未启动服务或使用无头浏览器在 `390×520`、`360×720`、`1280×800` 视口中截图检验真实字体回退、高 DPI 模糊、截断溢出与滚动条表现）。
2. **`assets/branding/expert-cartoon-01.jpg` ~ `36.jpg` 视觉质量与风格一致性**：`未验证`（仅确认了目录存在 36 个 `.jpg` 文件及哈希分配代码，未加载图片像素内容做人眼/视觉审美审查）。
3. **测试套件当前执行结果（`npm test`）**：`未验证`（本次只读审计仅静态阅读了 `tests/m4-studio.test.mjs`、`m7-selection.test.mjs`、`m10-selection-feedback.test.mjs`，未执行测试命令）。
4. **Antigravity 宿主页 `azure-orbit` `customPreload.js` 真实 DOM 结构对 `toolbar/preload-buttons.js` 的挂载兼容性**：`未验证`（`findModelTrigger()` 与 `findComposerInput()` 依赖宿主 DOM，未在真实运行态 Electron 窗口中观测）。
