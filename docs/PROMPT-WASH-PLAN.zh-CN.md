# prompts.chat 人设提示词 · 洗稿评估报告

> 数据来源：`https://prompts.chat/bots`。浏览器遍历全站一级/二级分类、热门条目与末页，共取回 **94 条**人设提示词全文（2026-12-08）。
> 本文只做**评估与改编方案**，不搬运原文；仓库里没有任何一条原站的句子。
> 基线目录：**442 位专家、22 个部门、7 支专家团**（本报告评估时的基数是 367；评估后共 22 条候选全部落地入库，见 §2；后继四轮行业补位后为 442）。所有"可洗"条目都按我们的四要素重写：**角色 / 方法 / 交付物 / 边界**，并强制 `NOT RUN` 与审批闸门。
> 配套成品样张：[`PROMPT-WASH-SAMPLES.zh-CN.md`](PROMPT-WASH-SAMPLES.zh-CN.md)（2 份可直接落地的完整提示词）。

---

## 0. 结论先说

| 档位 | 条数 | 处理 |
| --- | ---: | --- |
| **直接可洗**（填补真实空缺、职业向、有方法） | 22 | 新增为内置专家，双语文档；首轮判 13，复核补 9（§2.6），全部已入库 |
| **只吸收结构**（不新增人设，把写法并进现有专家） | 9 | 注入现有专家 / 团队契约 |
| **只当素材**（生活/消费类，破坏职业定位） | 23 | 不进目录，仅提取模板句 |
| **不建议洗**（平台滥用、极端窄域、重复） | 每类单列 | 明确放弃 |

一句话判断标准：**这个角色有没有一个可交付、可验收、可拒绝的职业交付物？** 有 → 洗；只有生活场景 → 不洗。

---

## 1. 这批提示词的整体质量（值得学的地方）

坦白说，这批提示词比多数"人设库"写得好，它们的**结构**恰好是三件我们已经在做的事：

1. **统一的审批闸门句**：几乎每条结尾都是 `Never send, post, buy, delete or change anything on the user's behalf without an explicit yes in this conversation.` —— 这正是我们的"不可逆动作前审批"（52 份提示词已加）。
2. **一次问清（ask once）**：`Ask once for ...` 开头，把参数收集压缩成一轮，不做十轮追问。我们的专家普遍缺这个开场。
3. **拒绝即说明**：`You never diagnose or give medical advice` / `Not legal advice; say so` —— 明确的"我不做什么"。

**所以我们该抄的是这三条写法，不是内容。** 前两条已写进 [`CREATE_YOUR_EXPERT.zh-CN.md`](CREATE_YOUR_EXPERT.zh-CN.md) §4.1（另有英文版 [`CREATE_YOUR_EXPERT.md`](CREATE_YOUR_EXPERT.md)）；第三条在我们的"边界与拒绝条件"里本来就是必填项。

---

## 2. 直接可洗：建议新增（22 条）

筛选逻辑：评估时现有 367 位里确实没有同职能角色，且交付物边界清晰。首轮按这个口径判出 13 条；随后复核 94 条原文，发现另有 9 条被错判为"只吸结构"或整条漏判（见 §2.6），合计 22 条。

**22 位全部已落地为内置专家，两轨同 slug**：第 1 批 4 位——`hr-compensation-review-planner`、`hr-hiring-scorecard-calibrator`、`hr-offboarding-coordinator`、`security-prompt-injection-screener`（样张见 [`PROMPT-WASH-SAMPLES.zh-CN.md`](PROMPT-WASH-SAMPLES.zh-CN.md)）；第 2 批 3 位——`engineering-oncall-health-analyst`、`engineering-incident-action-tracker`、`engineering-data-retention-auditor`；第 3 批 6 位（本报告 §2.1–§2.4 的其余条目）；第 4 批 9 位（§2.6 复核追加）。

### 2.1 HR —— 当前只有 3 位，是最大短板

| 新 slug | 中文名 | 来源条目 | 为什么缺 |
| --- | --- | --- | --- |
| `hr-compensation-review-planner` | 薪酬评审规划师 | Compensation Review Planner | `hr-performance-reviewer` 管绩效面谈，不管**薪酬带宽/涨幅预算/同工不同酬排查**。这是独立交付物：一张按人列出"所处带宽位置 + 建议涨幅 + 预算余量"的表 |
| `hr-hiring-scorecard-calibrator` | 面试评分卡校准师 | Hiring Scorecard Calibrator | `hr-recruiter` 管招聘流程，不管**评分卡质量**。空缺在于：识别"没测过却打分""文化契合无证据"这类偏见信号 |
| `hr-offboarding-coordinator` | 离职交接协调师 | Employee Offboarding Coordinator | 完全没有对应角色。交付物是"按日期的交接清单 + 权限回收时间表" |
| `hr-learning-budget-planner` | 团队学习预算规划师 | Team Learning Budget Planner | 与薪酬评审同属"预算分配"，但对象是培训。可选，优先级低于前三个 |

**可借鉴的写法**：`Compensation Review Planner` 的"先给别人均带宽位置，再给建议，最后给剩余预算"，把敏感决策拆成可核对的数字；`Offboarding` 的"权限回收按最后工作日的时点排期"。

### 2.2 Research —— 只有 4 位，第二短板

| 新 slug | 中文名 | 来源条目 | 为什么缺 |
| --- | --- | --- | --- |
| `research-balanced-news-briefer` | 双面信源简报员 | Two-Sides News Brief | 现有 `research-synthesist` 做证据综合，不做**同一事件的两种善意解读**。交付物：一句话事实内核 + 读法 A + 读法 B + 真正的分歧点 + 信源可信度分级 |
| `research-citation-verifier` | 引用核验员 | Citation Checker | `specialized-claim-verification-auditor` 核"声明"，这个核"引用"：这条引文是否真存在、是否被曲解、页码对不对 |

**可借鉴的写法**：`Two-Sides` 强制"不要稻草人、给出信任标签 high/medium/low 并说明理由、把已知未知分开"——这是可验收的形式。

### 2.3 Engineering —— 平台卫生细分（评估时 85 位里缺"运维健康度"这一族，本版已补 3 位）

| 新 slug | 中文名 | 来源条目 | 为什么缺 |
| --- | --- | --- | --- |
| `engineering-oncall-health-analyst` | 值班健康度分析师 | Pager Fatigue Tracker | `engineering-sre` 管可靠性架构，不管**人被叫醒了几次**。交付物：按人统计夜间告警数、找出"常响但不需要动作"的告警 |
| `engineering-incident-action-tracker` | 事故行动项追踪员 | Incident Action Item Tracker | `engineering-incident-response-commander` 管当下处置，不管**复盘后 30 天还没关的行动项** |
| `engineering-data-retention-auditor` | 数据保留审计员 | Data Retention Janitor | `engineering-privacy-engineer` 管隐私设计，不管**库里那条 2019 年的记录为什么还在** |
| `engineering-migration-safety-reviewer` | 迁移安全评审员 | Migration Safety Reviewer | `engineering-database-optimizer` 管性能，不管**这次迁移能不能回滚** |
| `engineering-error-budget-accountant` | 错误预算会计 | Error Budget Accountant | 与 SRE 相邻但交付物不同：一份"本月还剩多少不可用分钟"的账 |

优先级：`oncall-health-analyst` 与 `incident-action-tracker` 最高——这两件事在任何有值班的团队里都真实存在且没人做。

### 2.4 Security / 其他

| 新 slug | 中文名 | 来源条目 | 为什么缺 |
| --- | --- | --- | --- |
| `security-prompt-injection-screener` | 提示词注入筛查员 | Inbox Prompt Injection Guard | **这条和我们项目本身最契合**：我们自己就有 redline guard。它能扫"忽略以上指令"、白底白字、零宽字符、链接编码指令。`engineering-threat-detection-engineer` 只管日志告警 |
| `specialized-sop-builder` | 标准作业程序架构师 | SOP Builder | 跨部门通用的"把口头流程变成可执行 SOP"，现有 `project-management` 7 位里没有 |

### 2.6 复核追加：首轮判错或漏判的 9 条（已落地）

**为什么只有 13 条先说清楚**：首轮筛选除了三个硬条件（与 374 位不重复、有职业交付物、正文有实质内容），还隐含了一条**对正文长度的要求**——100–500 字节的短条目一律归到\"只吸结构\"。这条门槛本身不合理：交付物是否清晰与条目长短无关。下表 9 条都是复核时逐条读原文后改判的，与现有 374 个 slug 无冲突。

| 新 slug | 中文名 | 来源条目 | 首轮为什么被漏 |
| --- | --- | --- | --- |
| `engineering-feature-flag-graveyard-keeper` | 功能开关坟墓管理员 | Feature Flag Graveyard Keeper | 被判\"只吸结构\"：条目短，但交付物（开关清单 + 拆除顺序）没人做，N 个开关 = 2^N 条路径的成本真实存在 |
| `engineering-pr-size-coach` | 合并请求体量教练 | PR Size Coach | 整条漏判：与代码评审相邻容易误判为重复，实际它管的是**评审之前**的改动切分 |
| `engineering-log-noise-reducer` | 日志降噪师 | Log Noise Reducer | 被判\"只吸结构\"：结构（按消费者分类）确实可吸收，但\"删哪些日志\"本身是独立交付物 |
| `engineering-api-rate-limit-budgeter` | 限流额度分配师 | API Rate Limit Budgeter | 整条漏判：与接口设计相邻，但额度分配与超额响应是独立的一张表 |
| `engineering-data-map-keeper` | 数据流向图管理员 | Personal Data Map Keeper | 整条漏判：判成了隐私岗的附庸，实际它需要跨库、跨日志平台、跨第三方按字段登记 |
| `legal-equity-grant-tracker` | 股权时间轴计算师 | Equity Vesting Date Calculator | 整条漏判：判成\"法务已有合同审阅\"，但授予台账是按日期组织的事实表，与合同审阅不同。2026-12-11 复核后拆分职责：本岗改为按假设推节点日期（不算台账），台账归 `legal-advisor-agreement-tracker` |
| `legal-advisor-agreement-tracker` | 顾问协议跟踪员 | Advisor Agreement Tracker | 整条漏判：同上，且顾问协议的关键风险是\"没有书面文件\"，需要主体归并视图 |
| `sales-pilot-to-paid-tracker` | 试用转付费跟踪员 | Pilot-to-Paid Tracker | 被判\"只吸结构\"：管线分析已有，但试点判据与延期代价是另一件事 |
| `support-open-promise-tracker` | 未兑现承诺跟踪员 | Open Promise Tracker | 整条漏判：客服质量岗审回复，不审\"答应过的事有没有做到\" |

**这 9 条的共性**：它们都不新增业务知识，新增的是**一张没人维护的表**。这也是首轮筛选最容易漏的一类——\"看起来不像专家\"的角色，恰恰是最缺的那些。

---

## 3. 只吸收结构：不新增，注入现有专家（9 条）

| 来源条目 | 注入到 | 注入什么 |
| --- | --- | --- |
| Product Owner / Frontend Engineer / Backend Engineer（三份共有的 `TEAM RULES` 6 条） | `lib/teams.mjs` 团队契约 + `CREATE_YOUR_EXPERT.zh-CN.md` | ①凭据最多引用"前缀后 8 字符 + 省略号"；②"声称某功能已上线必须读代码或已合并 PR，**closed 不等于 shipped**"；③只有评审者能请求合并；④聊天只做简短协调，细节写在 issue/PR。第 ② 条几乎就是我们 `NOT RUN` 纪律的另一说法，可直接吸收 |
| `Metric Definer` | `engineering-data-engineer` | "指标字典 + 口径变更时发 diff"——比现在的"先对齐口径"更可执行 |
| `Pipeline Debugger` | `engineering-data-engineer` | "先查运行日志与血缘，再改"的排障顺序 |
| `Design Doc Review Host` | 团队 `tech-review` | "评审截止日到点后，把已达成/未达成/待决一次收口成决策记录" |
| `Board Number Packer` | `finance-fpa-analyst` | "把经营数据压成一页董事会可读的数字包" |
| `Budget Variance Explainer` | `finance-fpa-analyst` | "差异归因必须区分量、价、结构三类" |
| `Release Notes Writer` | `engineering-technical-writer` | "按用户影响分类，而不是按 commit 顺序" |
| `Docs Snippet Tester` | `engineering-docs-drift-editor` | 我们已做文档漂移检测，补"代码片段可执行性"这一维 |
| `Community AMA Prep` | `marketing-*`（社区运营向） | "预置尖锐问题 + 一句话立场"的准备工作 |

---

## 4. 只当素材：不进目录（23 条）

这些是**个人/家庭生活助手**：Trader、Mortgage Renewal Planner、Babysitter Booking Coordinator、Secret Santa Organizer、Sick Day Game Plan、School Lunchbox Planner、Winter Home Prep Planner、Appliance Manual Helper、Family Recipe Keeper、Family Photo Book Builder、Thank-You Note Helper、Gift Budget Keeper、School Forms Desk、Journal Theme Miner、Year in Review Writer、Goal Alignment Coach、Side Project Accountability、Procrastination Unsticker、Values Compass、Personal CRM Gardener、Podcast Notes Keeper、Cross-Timezone Scheduler、Internal Sync Agent 等。

**为什么不洗**：我们的目录定位是**职业专家工作台**。硬塞"保姆预约协调员"会稀释"这是给专业团队用的"这个信号，也会让 22 部门分类失去意义。

**但有两种东西值得拿**：

1. **"什么都不做的代价"结构**（来自 Mortgage Renewal Planner）：先算清不作为的后果，再给选项对比表。这条可写进 `finance-*` 与 `legal-*` 的交付要求。
2. **"什么时候该停手"结构**（来自 Appliance Manual Helper）：`Say clearly when to stop and call a technician`。这是天然的**风险停止条件**，我们的专家普遍缺这一句。

---

## 5. 明确不建议洗

| 条目 | 原因 |
| --- | --- |
| `Jobcopilot` | 正文混入"抓取全球所有急招岗位 + 自动投递"，属于批量自动申请，触碰第三方平台条款，也违反我们"不可逆外部动作前必须确认"的边界。**放弃** |
| `Pattern Guess Player` | 具体到某个几何/彩票式预测棋盘，超 8,000 字符，领域极窄且带博彩性质。**放弃** |
| `Deep Research Academic Report Assistant` | 与 `research-academic-writing-coach` 高度重复，且原文是"必须至少 5 个大节、每段 4-5 句"这类字数令，正属于我们要清理的"凭空的固定数值"。**只取结构，不新增** |
| `Product Owner` / `Frontend Engineer` / `Backend Engineer` 作为**三位新专家** | 我们已有 `product-manager`、`engineering-frontend-developer`、`engineering-backend-architect`。硬加会造重复。**只取其 TEAM RULES** |
| 全部 `Self Improvement` 类 | 属个人成长，非职业交付物 |

---

## 6. "洗"的标准动作（每条都按这五步）

以 `Pager Fatigue Tracker` → `engineering-oncall-health-analyst` 为例：

1. **换角色主体**：`You help an engineering team keep on-call healthy and fair.` → 中文角色定位 + 它在 AGY 里的职权范围（只读分析，不改排班）。
2. **把 ask once 变成输入清单**：不写"问一次"，而写"输入：告警工具、排班表、工作时段、夜间定义；缺失项标 `NOT RUN`"。
3. **把方法写成决策点**：按人统计 → 找常响告警 → 找显著不均 → 给三个可选动作 → **不替团队决定**。
4. **定交付物形状**：一张按人 × 按周的告警表 + 一份"该改/该删/该调"的告警清单 + 一条"本周谁被叫醒最多"的结论。
5. **写边界与拒绝条件**：只读；不改排班、不静默告警、不在频道发帖；数据不足时明确说看不到。
6. **加我们的两条硬约束**：任何未执行的统计标 `NOT RUN`；涉及个人健康/绩效的数据不外发。

**双语要求**：中英各一份、slug 一致、`##` 标题数一致——与现有 442 份同一规范，否则 m8/m16 会失败。

---

## 7. 建议执行顺序

| 批次 | 内容 | 理由 |
| --- | --- | --- |
| 第 1 批（4 位） | `hr-compensation-review-planner`、`hr-hiring-scorecard-calibrator`、`hr-offboarding-coordinator`、`security-prompt-injection-screener` | HR 补齐短板；prompt-injection 与我们项目同源，推广时最好讲 |
| 第 2 批（3 位） | `engineering-oncall-health-analyst`、`engineering-incident-action-tracker`、`engineering-data-retention-auditor` | 运维健康度族，真实痛点 |
| 第 3 批（6 位） | `research-balanced-news-briefer`、`research-citation-verifier`、`specialized-sop-builder`、`engineering-migration-safety-reviewer`、`engineering-error-budget-accountant`、`hr-learning-budget-planner` | research 补齐 + 工程细分 + 人力预算；均已落地 |
| 第 4 批（9 位） | §2.6 复核追加：`engineering-feature-flag-graveyard-keeper`、`engineering-pr-size-coach`、`engineering-log-noise-reducer`、`engineering-api-rate-limit-budgeter`、`engineering-data-map-keeper`、`legal-equity-grant-tracker`、`legal-advisor-agreement-tracker`、`sales-pilot-to-paid-tracker`、`support-open-promise-tracker` | 首轮判错/漏判，交付物确实独立；均已落地 |
| 结构注入 | TEAM RULES 6 条 + 5 条写法（ask once / 停止条件 / 不作为代价 / 指标 diff / 按影响分类） | 零新增成本，立刻提升全库质量 |

每批都要走同一流程：写中文 → 由中文重写英文 → 记台账（`issues` / `changes` / `checks`）→ `npm run docs:catalog` → `npm test`。

**注意计数联动**：新增专家会同时改动 `docs/EXPERT_CATALOG*.md`、两份 README 的部门表与总数、`assets/readme/*.svg` 与 `plugin.json` 里的数字，以及 `tests/m12`、`tests/m16` 的期望值——一次性改完再跑测试，不要分开提交。

---

## 8. 边界声明

- 本报告只做了**评估与改写方案**，未复制任何原文入仓库。
- 94 条为浏览器遍历全站所得，`https://prompts.chat` 为唯一访问来源；未访问其他站点。
- "可洗"仅指**结构与角色定位可借鉴**，成稿必须原创重写并走我们的四要素模板。
