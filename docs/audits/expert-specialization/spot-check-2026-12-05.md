# 工具型专家「AGY 专项适配」抽查（2026-12-05）

> 抽查对象：`engineering-llm-eval-engineer`、`engineering-web-scraping-automation-engineer`、`engineering-browser-extension-engineer`
> 判据来自 `EXP-04`（MCP 构建器）：**运行时注入不了的领域级宿主知识，必须写在专家里。**

## 一、判据

`lib/execution-contract.mjs` 的 `executionPrompt()` 每次运行时注入三件事：未执行标 NOT RUN、外部渠道无文件/终端/浏览器、原生只用会话开放工具。因此「不得声称跑过」「不得声称读过文件」这类**通用边界不需要逐份重复**。

真正需要写进专家的，是以下三类**领域级宿主知识**：

1. **接线/加载方式**：这个专家产出的东西要挂到哪里才生效（配置文件、目录结构、加载入口）。
2. **验证动作**：在这个宿主里，什么操作才算真的验证过（而不是静态阅读）。
3. **已知陷阱**：宿主环境特有的失败模式（Windows `npx` 是 `.cmd`、重启才加载、内置浏览器能力边界）。

## 二、抽查结果

| 专家 | 三形态边界 | 领域级宿主知识 | 判定 |
|---|---|---|---|
| `engineering-llm-eval-engineer` | 有（权限与风险边界 3 条） | 不需要：评测管线是项目自带（`evals/`、`npm test`、CI），与宿主无关；专家已要求「一条命令复现」，宿主换了也成立 | **合格，不改** |
| `engineering-web-scraping-automation-engineer` | 有 | **缺 1 项**：会话浏览器是首选侦察手段，原文只说「没有浏览器就给脚本」，模型可能直接写 Playwright 而不先读页面；另外产物目录未约定 | **已补 7 行** |
| `engineering-browser-extension-engineer` | 有 | **缺 2 项**：未打包扩展只能靠浏览器加载（`chrome://extensions` → 开发者模式），宿主内置浏览器是否支持需实测；SW 生命周期要手动 Stop 才算验证。原文「手动停止 SW 验证」没说在哪做 | **已补 7 行** |

## 三、已应用的补丁（中英各 7 行）

### `engineering-web-scraping-automation-engineer`

新增「AGY 执行形态（Antigravity）」：侦察优先用会话浏览器并留 HTML 快照 → 脚本只用于规模化 → 产物落 `data/` / `snapshots/` / `logs/` → 无网络出口标 NOT RUN → 内置浏览器不当反爬旁路。

### `engineering-browser-extension-engineer`

新增「AGY 本地验证（Antigravity）」：先实测宿主内置浏览器能否加载未打包扩展，不能则本机 Chrome / Edge（`chrome://extensions` → 开发者模式 → 加载已解压）→ SW 在 `chrome://serviceworker-internals` 手动 Stop 后触发消息，确认唤醒与状态恢复 → 无浏览器时交清单标 NOT RUN → 源码 `extension/`、产物 `dist/`。

## 四、没做的事

- 没有给 340 份专家统一加 AGY 段落：通用边界由运行时注入，重复写只会挤占上下文。
- 没有宣称宿主内置浏览器一定能或一定不能加载扩展——写的是「先实测，不支持就走本机 Chrome/Edge」。

**NOT RUN**：宿主内置浏览器加载未打包扩展的实测、`chrome://serviceworker-internals` 手动停止后的唤醒实测、会话浏览器抓取真实站点的实测。
