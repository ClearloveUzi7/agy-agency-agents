# 外部专家包 + 开源专家库 → AGY 专家：合并目录 v2

> 本文件取代早期的 10 位版本（v1 口径过窄，只覆盖了 Tier A 的一部分）。
> 输入：一份经脱敏处理的外部专家提示词包（本机处理，不入库）、其脱敏映射与脱敏报告，以及 5 个开源 agent 库的 GitHub 树
> 本机分析产物（不入库）：`agy-agency-agents-backups\20261205-triage\`（`similarity-body.tsv`、`all-repo-agents.tsv` 等）
> 日期：2026-12-05

## 一、先把「为什么只有 10 位」说清

v1 的 10 位是**保守砍出来的**，不是筛出来的上限。完整漏斗：

| 步骤 | 剩余 | 说明 |
|---|---:|---|
| 提示词块 | 636 | `## /plugins/...` 块 |
| 唯一 slug | 581 | 55 块重复收录 |
| 有正文（≥600 字符） | 266 | 315 块是空壳（frontmatter + 身份指令后就结束） |
| 正文 ≥1,200 字符 | 151 | 可当素材的下限 |
| 正文 ≥1,500 字符 | 138 | 实际取用的阈值 |
| 去掉 40 个专家团主理人块 | 118 | 团主理人是编排，不是专家 |
| 去掉与现有 340 重合 | **114** | 按「去部门前缀」slug 匹配到 79 位；这 118 里只有 4 位命中 |
| 按你的口径删平台绑定 13 + 荐股 12 | 89 | 见第五节 |
| 合并近义角色 | **26** | 12 个教育→1、16 个学术→5、6 个 HR→1、8 个内容→4、15 个工程→0 净增 |

所以：**上限 26，v1 只取了 10**。其中 4 个国别顾问各要写 2 份（中英），10 位已经是一轮的合理批量。

### 关于「用 agency-agents 原文补 54 个插件」

这条路不成立，原因是**我们就是上游的移植版**：`assets/agency-agents` 已有 340 份英文原文 + 1 份上游索引（`UPSTREAM.md`），上游没有的，GitHub 也补不出来。

证据（MinHash 正文相似度，双方各取 96 维）：

| 区间 | 块数 | 判读 |
|---|---:|---|
| ≥0.55（同一篇） | 0 | — |
| 0.30–0.55（改写/压缩） | 18 | `xr-interface-architect`、`document-generation-expert`、`git-workflow-expert` 等 |
| 0.15–0.30 | 180 | 同主题不同写法 |
| <0.15 | 383 | 本地化原创，或正文被截断成空壳 |

再叠加一个事实：该专家包把 315 个上游 persona 的正文**删成了空壳**（只留 frontmatter + 一句身份指令），所以「按正文找回英文原版」在源文件里根本无从比对。

## 二、暂缓的四个，原因逐条

| 项 | 为什么当时暂缓 | 现在怎么处理 |
|---|---|---|
| A 股新股分析师 | 与 `finance-investment-researcher` 重叠；且紧邻你刚删掉的荐股地带 | **继续暂缓**。如要做只允许「招股书事实核对 + 发行规则」，禁止买卖建议与目标价 |
| 考试备考规划师 | 与 `academic-study-planner` 重叠；NCRE/KET 面向低龄考证，通用性弱 | **不做** |
| 个人知识库架构师 | 与 `zk-steward` 边界未定，且必须绑定 Obsidian/Zotero 才有增量 | 降为 **Tier B**，先划边界再写 |
| AI 视频脚本导演 | 与 `design-video-prompt-engineer`（提示词/分镜）+ `marketing-short-video-editing-coach`（剪辑）三方交集 | 升入 **Tier A**，提示词里写死三方分工 |

## 三、伦理两项：按你的要求保留，但改写法

1. `ai-humanizer` → **`marketing-ai-text-naturalizer`（AI 文本自然化编辑）**
   保留「去模板腔、口语化、节奏改写、句长分布」这套手法；明确禁止用于规避学术检测/查重/AI 检测，不承诺任何「检测率下降」。这是可辩护的编辑服务，不是作弊工具。
2. `deaigc-reviewer` → 拆成两半：**审稿模拟**保留为 `research-peer-review-simulator`（审稿人视角打分、意见分级、 rebuttal 演练）；**降 AIGC 率**那半删掉。
3. 关于「论文代写」：源包里**没有**真正的代写角色——`academic-writer` 是写作辅导，`long-manuscript-expert` 是长稿结构。所以「保留」不涉及代写；学术写作教练里写明「不代写、不承诺录用」。

## 四、合并目录（26 位，全部无 slug 冲突）

### Tier A — 中国本地化 / 合规 / 出海 / 内容（17 位）

| # | 部门 | slug | 中文名 | 来源块（合并） | 增量 |
|---|---|---|---|---|---|
| 1 | legal | `legal-intellectual-property-strategist` | 知识产权策略师 | `ip-expert` | 专利/商标/著作权/商业秘密的布局、检索、FTO、侵权比对、预警 |
| 2 | legal | `legal-listed-company-disclosure-advisor` | A 股信披与董秘顾问 | `board-secretary-assistant`（去产品名） | 沪深北交易所定期报告/临时公告、内幕信息、关联交易、投资者关系 |
| 3 | legal | `legal-china-legal-research-assistant` | 中国法规检索助手 | `legal-search-pro` | 条文定位、效力层级、新旧法衔接、检索式与出处核验 |
| 4 | marketing | `marketing-ad-compliance-reviewer` | 广告合规审查官 | `marketing-reviewer` | 广告法、绝对化用语、功效宣称、促销规则、种草披露；只读评审 |
| 5 | specialized | `specialized-brazil-market-entry-advisor` | 巴西市场进入顾问 | `brazil-company-query` + `brazil-legal` | 准入/实体/税/劳工签证/渠道/数据红线/90 天清单 |
| 6 | specialized | `specialized-indonesia-market-entry-advisor` | 印尼市场进入顾问 | `indonesia-bd-expert` + `indonesia-digital-law-expert` + `indonesia-pa-expert` | OSS 许可、负面清单、本地持股、TKDN、政府关系 |
| 7 | specialized | `specialized-malaysia-market-entry-advisor` | 马来西亚市场进入顾问 | `malaysia-hr-admin` + `malaysia-finance-tax` | SSM、SST、外籍配额、州级差异、薪酬合规 |
| 8 | specialized | `specialized-egypt-market-entry-advisor` | 埃及市场进入顾问 | `egypt-strategic-advisory` + `egypt-marketing` + `egypt-public-affairs` | GAFI、自贸区、外汇管制、本地化比例 |
| 9 | hr | `hr-job-search-coach` | 求职教练 | `resume-assistant` + `interview-simulator` + `job-companion-*`（4 块） | 简历定位、STAR/案例面、offer 谈判、入职 90 天 |
| 10 | marketing | `marketing-ai-text-naturalizer` | AI 文本自然化编辑 | `ai-humanizer` | 去模板腔、口语化、节奏与句长；禁止规避检测 |
| 11 | research | `research-peer-review-simulator` | 同行评审模拟器 | `deaigc-reviewer`（仅审稿半） | 审稿人视角、意见分级、rebuttal 演练 |
| 12 | research | `research-causal-inference-analyst` | 因果推断分析师 | `causal-analyst` + `robustness-auditor` | DID/IV/RDD/合成控制、平行趋势、安慰剂、规范曲线 |
| 13 | research | `research-academic-writing-coach` | 学术写作与投稿教练 | `academic-writer` | 引言公式、贡献陈述、表格规范、审稿回应、选刊 |
| 14 | marketing | `marketing-whitepaper-architect` | 白皮书与行业报告架构师 | `long-manuscript-expert` | 长稿结构、章节预算、连续性台账、图表与引用一致性 |
| 15 | marketing | `marketing-ai-video-script-director` | AI 视频脚本导演 | `ai-video-script` + `kidd-content-expert` | 脚本结构、口播、镜头表、跨镜一致性；提示词归 `design-video-prompt-engineer`，剪辑归 `marketing-short-video-editing-coach` |
| 16 | design | `design-html-deck-designer` | HTML 幻灯片设计师 | `frontend-slides` | 网页 deck 的版式、动效、导出 PDF/图片、可访问性 |
| 17 | specialized | `specialized-personal-knowledge-architect` | 个人知识库架构师 | `personal-knowledge-architect` | 采集/标注/检索/复盘闭环；先与 `zk-steward` 划边界 |

### Tier B — 角色级工程/设计缺口（9 位，来自开源库）

| # | 部门 | slug | 中文名 | 来源 | 为什么值得 |
|---|---|---|---|---|---|
| 18 | engineering | `engineering-powershell-automation-engineer` | PowerShell 自动化工程师 | VoltAgent `powershell-5.1/7-expert`、`powershell-module-architect` | 我们 340 位里没有一位讲 PS 5.1/7 差异、模块设计、`$PSScriptRoot`、执行策略与签名 |
| 19 | engineering | `engineering-docs-drift-editor` | 文档漂移校对师 | VoltAgent `docs-drift-editor` | 代码改了文档没改是高频事故；可落成「差异扫描 + 待改清单」 |
| 20 | engineering | `engineering-legacy-modernizer` | 遗留系统现代化工程师 | VoltAgent / wshobson `legacy-modernizer` | 与 `senior-developer` 不同：先做绞杀者模式、依赖冻结、回归护栏 |
| 21 | design | `design-wcag-accessibility-auditor` | 无障碍审计师 | VoltAgent `accessibility-tester` | 现有 `section-508` 只覆盖美国政务；缺 WCAG 2.2 AA 的实测清单 |
| 22 | design | `design-ux-microcopy-reviewer` | 界面文案审查师 | VoltAgent `ux-microcopy-reviewer` | 中文界面文案（按钮/错误/空状态）没有专门角色，`微文案` 全库 0 命中 |
| 23 | security | `security-malware-analyst` | 恶意样本分析师 | wshobson `malware-analyst` | 现有 12 位安全专家没有样本分析（静态/动态/家族归因） |
| 24 | product | `product-idea-validator` | 创业想法验证师 | VoltAgent `project-idea-validator` + wshobson `startup-analyst` | 与 `product-manager` 不同：先证伪（需求/渠道/单位经济），再谈路线图 |
| 25 | marketing | `marketing-landing-page-copywriter` | 落地页文案师 | VoltAgent `landing-page-copywriter` | 我们有美术指导，没有文案：主张、证据、异议处理、CTA 层级 |
| 26 | marketing | `marketing-editorial-quality-editor` | 内容质量编辑 | VoltAgent `content-quality-editor` + `ai-writing-auditor` | 发布前的结构/事实/口径/一致性终审，与自然化编辑分工 |

## 五、明确不转的（数量与规则）

| 类别 | 数量 | 例子 | 规则 |
|---|---:|---|---|
| 栈级/语言级 | ~300 | `golang-pro`、`rust-expert`、`vue-expert`、`postgres-pro`、`django-expert` | 模型自带；我们的 82 位 engineering 按「角色」划分，不按语言堆人 |
| 平台/厂商绑定 | 13 | 绑定单一客户端或 SaaS 平台的角色（客户端、通信录、内容生成工具等） | 你已确认删掉 |
| 荐股/交易人格 | 12 | 以具体人名人格出现的投资顾问与荐股角色 | 你已确认删掉 |
| 已有覆盖 | 一批 | SEO 全家桶（我们有 `seo-specialist`/`aeo-foundations`/`agentic-search`/`ai-citation`/`baidu-seo`）、隐私（`data-privacy-officer`）、身份认证（`identity-access-engineer`）、向量库（`rag-pipeline-engineer`）、可观测（`sre`）、MCP（`specialized-mcp-builder`）、评估（`llm-eval-engineer`） | 不重复造 |
| 低通用性 | 6 | 家庭教育、健身、NGO、校园社交、地方招商、私域（已有 `marketing-private-domain-operator`） | 需求出现再做 |

## 六、批次与工作量

| 批次 | 内容 | 文件数 | 建议 |
|---|---|---:|---|
| 1 | Tier A 的 1–9 + 14（4 国别 + IP + 信披 + 法规检索 + 广告合规 + 求职教练 + 白皮书） | 20 | 最不可替代，先发 |
| 2 | Tier A 的 10–13 + 15–17（自然化、审稿、因果、学术写作、视频脚本、HTML deck、PKM） | 14 | 内容/研究向 |
| 3 | Tier B 18–26 | 18 | 工程/设计/安全向 |
| 4 | 两个专家团：出海落地团（relay）、实证研究团（parallel） | 改 `lib/teams.mjs` | 成员全部复用已有 slug |

全部落地后 **340 → 366**；README 算式 `366 = 331 + 12 + 26 − 3`。

## 七、验收口径（每批都走一遍）

1. `npm run docs:review` → `experts: 366, teams: 4（或 6）, skills: 1`
2. `npm test` → 42/42（若加团则含新断言）
3. 中英 slug 集合差集 0；英文正文 CJK 字符 0
4. 全量镜像插件 + 逐文件 SHA256 0 差异，提示「需重启 Antigravity」
5. `CHANGELOG.md` 按批记 `[1.1.0]` / `[1.2.0]`

## 八、已确认的取舍

- 批次 1、2、3 合并为一次执行（Tier A 17 位 + Tier B 9 位，共 26 位），两个专家团（批次 4）不在本轮范围。
- 平台/产品绑定 13 个、荐股人格 12 个：不进库。
- 源材料中带真实人名、公司名与产品名的部分一律脱敏；角色以职能重写，不保留来源人格名。

## 九、执行结果（2026-12-05）

| 项 | 结果 |
|---|---|
| 新增专家 | **26 位**，中英各一份（52 文件），slug 一一对应 |
| 专家总数 | **366**（`assets/agency-agents-zh` 366 / `assets/agency-agents` 366 + 1 份 `UPSTREAM.md`） |
| 部门变化 | engineering 82→85、specialized 70→75、marketing 42→48、design 13→16、legal 3→6、product 6→7、research 1→4、hr 2→3、security 12→13 |
| 格式校验 | 52 文件全部通过：frontmatter 可解析、必含章节齐全、中文 1600–4400 字符、英文 2800–9000 字符且正文 CJK=0 |
| 借鉴注入 | 4 处（内容创作平台改写矩阵、小红书负评分级、前端真实数据与发布前自检、会议纪要决议台账） |
| 台账 | `docs/audits/expert-specialization/additions-2026-12-05-r2.json`、`injections-2026-12-05-r2.json` |
| 计数同步 | README 中英、4 个 README SVG、`plugin.json`、`sidecar.json`、`SKILL.md`（仍 892 字符）、导出脚本、`docs/EXPERT_GAP_ANALYSIS.md` |
| 脱敏 | 全部新专家与注入章节不含任何来源人名、公司名、产品名；未逐句复制源文本 |

**NOT RUN**：26 位专家在真实 Antigravity 会话中的任务表现未实测；四国法规的当日有效性未逐条核实（提示词内已要求执行时复核）；WCAG 与样本分析均未在真实环境跑过实测步骤。
