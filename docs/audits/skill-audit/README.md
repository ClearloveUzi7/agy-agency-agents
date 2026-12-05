# Skill 审计：方法、分工与验收口径

本轮审计用本机已装的四个方法论 Skill 对被审计仓库做**只读**体检，产出只写发现，不动既有文件；复核、修复、复验由主控完成。

| 审计方 | Skill 来源 | 覆盖对象 | 输出 |
| --- | --- | --- | --- |
| 声明核验 | `~/.gemini/config/skills/audit-claim-verification` | README、plugin.json、SKILL.md、兼容性文档中的对外声明 | `audit-claim-verification.md` |
| 安全审计 | `~/.gemini/config/skills/security-audit`（六阶段防御性仓库审计） | MCP 服务、Sidecar HTTP 服务、toolbar 脚本、路径与密钥处理 | `security-audit.md` |
| 代码评审 | `~/.gemini/config/skills/code-review`（Standards + Spec 双轴） | `mcp-server.mjs`、`lib/*.mjs`、`scripts/`、`tests/` | `code-review.md` |
| 界面评审 | `~/.dsh/skills/qss-design-review`（五维打分 + 反 AI 味；本项目为 Web，按等价方式适配） | `sidecars/studio/index.html` 与选择器交互 | `qss-design-review.md` |

## 验收口径

每条发现按下列规则处理，结论记入 `docs/audits/skill-audit/review-ledger.json`：

1. **可复现**：能在给定位置找到证据（原文或行号），否则退回。
2. **真实影响**：说明会导致什么后果（功能失效、越权、误导用户、维护成本）。说不清影响的降级为 P3。
3. **不重复**：与同批其他审计重复的合并计一条，保留更精确的那条。
4. **修法与代价**：必修项必须给出最小改法；牵一发动全身的（例如改 slug、改协议）本轮不动，转为待批项。
5. **未验证项**：真实 AGY 会话行为、外部模型调用、浏览器渲染效果一律标 `未验证`，不因审计报告写了就当作已验证。

## 已知的审计环境限制

- 外部编排通道的 `worker_execute` 在本会话被禁用（`tool worker_execute is not enabled`），审计由工作流智能体执行，未使用外部模型通道。
- 审计期间 README 由主控重写，若发现指向旧版措辞，先对照当前文件再定级。
- 没有浏览器渲染与截图能力，界面评审只能做静态代码判断，视觉效果标 `未验证`。

## 完成情况（2026-12-05）

- 4 路审计全部落盘：`audit-claim-verification.md` 12 条、`security-audit.md` 9 条、`code-review.md` 12 条、`qss-design-review.md` 12 条，合计 45 条（含跨报告重复）。
- 复核去重与定级后记入 `review-ledger.json` 共 37 条：**fixed 23 / partially-fixed 7 / deferred 6 / open 1**。本轮追加 `CODE-10`（Host 校验过严导致面板 403，已修并有 m4 回归）、`EXP-01`（新增 9 位 / 合并 3 组 / 改名 1 位 / 分工 2 位）、`EXP-02`（taste-skill 判定层转化：新增落地页美术指导 + 注入 10 条验收规则）、`EXP-03`（外部 skill 第三批：创意前端总监 + 软著材料架构师）、`EXP-04`（MCP 构建器 AGY 适配）、`EXP-05`（3 位工具型专家抽查）与 `EXP-06`（152 位全量分诊，仅 3 位需宿主层）。
- 已修并实测：密钥外泄与跨主机复用、Host 校验、原型链 slug、内置专家被覆盖、Gemini key 入 URL、重定向跟随、内置团误标与删除 500、后台分页截断、剪贴板覆写、搜索防抖、键盘可达性、relay 序号与 undefined、英文元数据回落、编辑团队丢 role、编辑渠道丢 models、README 团队模式/双语范围/open_ui/tests/toolbar 披露。
- 待批或留待下轮：MCP 入参与 HTTP 路由长度上限（`SEC-05`）、postMessage 目标源（`SEC-06`）、Studio 视觉体系（`UI-06`/`UI-07`）、`state.json` 损坏恢复（`CODE-06`）、`getExpertPrompt` 索引化（`CODE-08`）、前端测试基座与协议细节（`CODE-09`）。
- 未验证项不变：真实 AGY 会话、外部模型调用、浏览器渲染效果。
