# 专家库缺口核验与扩编建议

> 日期：2026-12-05　范围：`assets/agency-agents-zh/` 367 位专家 / 22 个部门
> 方法：先按 slug 全量落盘（基线 331 条）再做关键词与同义核验，逐条比对「报告提出的缺口」与「库里真实存在的最接近角色」；结论只写核验过的事实，未验证的标注出来。
> **执行状态（2026-12-05 晚）**：第一批 9 位已全部落库，中英各一份；三组合并已执行（删除 3 份重复文件）；国内网络两位改为分工；`specialized/prompt-engineer` 改名不改 slug。第二批新增 1 位（`design-landing-page-art-director` 落地页美术指导，源自 taste-skill 判定层提炼）；第三批新增 2 位（`design/design-creative-frontend-director` 创意前端总监、`legal/legal-software-copyright-specialist` 软著材料架构师）。第四批新增 26 位（法务 3、营销 6、设计 3、产品 1、研究 3、人力 1、工程 3、安全 1、垂直专项 5）已全部落库，第五批新增 1 位（`design/design-apple-hig-reviewer` 苹果平台设计审校官：方法改写自公开的 Apple HIG 审校 skill，只取审校方法与引用纪律，不搬指南条款原文）。最终计数 **367**（331 + 12 + 26 + 1 − 3）。

## 一、结论先行

1. 报告提出的 **16 个方向，13 个确属真实缺口**，2 个与现有专家高度重叠（应改造而非新增），1 个（CV/多模态）属于「部分覆盖但缺关键工序」。
2. 报告点名的 **4 组重复角色全部核实为真**，实测字数与章节差异见第五节；其中两组建议**合并**，两组建议**改名分工**（不删 slug）。
3. 建议分三批扩编：**第一批 8 位 + 1 位方法论型（声明核验）**，第二批 6 位，第三批 4 位。第一批全部落在 AGY 高频场景或国内刚需。
4. **Skill 转专家：只有 1 个值得新建**（`audit-claim-verification` → 声明核验）；其余要么注入现有专家当方法论（`security-audit`、`code-review`、`qss-design-review`、`game-security-research-rigor`），要么明确排除（交互式、空壳、依赖特定第三方服务、依赖宿主 GUI）。
5. 顺带在元数据扫描中发现 **1 处真实缺陷**：`marketing-wechat-official-account.md` 的 `emoji` 字段值是「公众号」而不是 emoji。（该文件已在三组合并中删除，缺陷随文件消失）

---

## 二、16 个方向的逐条核验

| # | 报告提案 | 库里最接近的现有角色 | 核验结论 | 建议 |
| --- | --- | --- | --- | --- |
| 1 | `engineering-llm-eval-engineer` | `specialized-model-qa`、`testing-tool-evaluator` | 真缺口：模型 QA 是「评模型」，工具评估是「评工具」，没有「评测集 + 裁判 + 回归门禁」的工程角色 | **第一批新增** |
| 2 | `engineering-context-memory-architect` | 无（全库无 memory/context 类 slug） | 真缺口 | **第一批新增** |
| 3 | `engineering-llm-inference-optimizer` | `engineering-llm-post-training-engineer` | 真缺口：后训练与推理部署是两套技能栈 | 第二批新增 |
| 4 | `engineering-cv-multimodal-engineer` | `engineering-voice-ai-integration-engineer`、`gis-geoai-ml-engineer` | 部分覆盖：语音与地理 ML 有，**OCR/版面解析/视频理解流水线没有** | 第二批新增（收窄到文档与多模态流水线） |
| 5 | `engineering-wecom-integration-developer` | `engineering-dingtalk-integration-developer`、`engineering-feishu-integration-developer` | 真缺口：三足鼎立缺企业微信 | **第一批新增** |
| 6 | `engineering-harmonyos-developer` | 无（移动端只有 iOS/Android/RN/Flutter/小程序） | 真缺口 | **第一批新增** |
| 7 | `engineering-xinchuang-migration-specialist` | 无国产库/中间件迁移专项（全库无 kingbase/dameng/oceanbase/tidb/信创 slug） | 真缺口 | **第一批新增** |
| 8 | `engineering-cn-payment-tax-engineer` | `engineering-payments-billing-engineer`、`finance-tax-strategist` | 真缺口：支付工程偏国际收单，税务专家偏筹划，缺「验签/分账/数电票接口」实现层 | 第二批新增 |
| 9 | `engineering-web-scraping-automation-engineer` | `testing-test-automation-engineer` | 真缺口：E2E 测试与数据采集是不同目标与不同对抗面 | **第一批新增** |
| 10 | `engineering-browser-extension-engineer` | 无 | 真缺口（MV3 生命周期是独立知识域） | **第一批新增** |
| 11 | `engineering-uniapp-taro-developer` | `engineering-wechat-mini-program-developer` | 重叠度高：多端框架 80% 的日常就是小程序开发 | **改造现有**，不新增：补「多端编译/条件编译/API 抹平」章节 |
| 12 | `engineering-legacy-modernization-architect` | `engineering-codebase-onboarding-engineer`、`security-ai-generated-code-auditor` | 真缺口：onboarding 是「读懂」，这是「安全拆分 + 防腐层 + 特征测试」 | 第二批新增 |
| 13 | `product-indie-hacker-advisor` | `product-manager`、`marketing-growth-hacker`（增长向） | 真缺口：一人公司/微型 SaaS 的验证、定价、全球收款没有对应角色 | 第二批新增 |
| 14 | `legal-global-compliance-architect` | `security-compliance-auditor`、`support-legal-compliance-checker` | 真缺口：法务部仅 2 人，无出海数据/无障碍/应用商店合规 | 第二批新增 |
| 15 | `finance-personal-wealth-planner` | 财务部 9 人全为企业财务 | 真缺口，但**必须写死「非投资建议、不推荐具体标的」边界** | 第三批新增 |
| 16 | `engineering-open-source-maintainer` | `marketing-developer-community-builder`（社群向） | 真缺口：版本语义、Changelog、Issue/PR 分流、CLA、协议选型 | **第一批新增** |

补充核验（报告未提但同类）：`engineering-ai-engineer`、`engineering-rag-pipeline-engineer`、`engineering-multi-agent-systems-architect`、`specialized-mcp-builder`、`specialized-agents-orchestrator` 已存在，**不要**再建通用「AI 工程师 / Agent 架构师」，否则重复。

---

## 三、第一批新增（9 位，已落库）

> 状态：9 位均已在 `assets/agency-agents-zh/` 与 `assets/agency-agents/` 各写入一份；台账见 `docs/audits/expert-specialization/additions-2026-12-05.json`。

| # | 部门 | slug | 一句话职责 | 与现有角色的边界 |
| --- | --- | --- | --- | --- |
| 1 | engineering | `engineering-llm-eval-engineer` | 建评测集、LLM-as-judge 裁判、幻觉/工具调用回归门禁 | 不评「模型厂商选型」（模型 QA 的事），只管「这次改动有没有变差」 |
| 2 | engineering | `engineering-context-memory-architect` | 上下文分层、压缩、记忆读写策略、token 预算 | 不写业务 prompt（Prompt 工程师），不改模型权重（后训练） |
| 3 | engineering | `engineering-open-source-maintainer` | 版本语义、Changelog、Issue/PR 分流、CLA、协议选型 | 不做社群运营与增长（社区建设专家） |
| 4 | engineering | `engineering-wecom-integration-developer` | 企微自建应用、会话存档、外部群机器人、互通账号 | 不与钉钉/飞书专家混写，各留各的 API 差异 |
| 5 | engineering | `engineering-browser-extension-engineer` | MV3 Service Worker 生命周期、Content Script 隔离、Side Panel、跨标签状态 | 不做网页抓取策略（爬虫专家），不做 E2E 测试 |
| 6 | engineering | `engineering-web-scraping-automation-engineer` | 动态渲染采集、反爬对抗、指纹与验证码、结构化清洗 | 明确「仅授权目标 + 遵守 robots/条款」，不写绕过他人访问控制的教程 |
| 7 | engineering | `engineering-xinchuang-migration-specialist` | 达梦/金仓/OceanBase/TiDB + 麒麟/统信 + 国产中间件的语法兼容与迁移 | 不做通用 DBA 调优，聚焦「替换与迁移的坑」 |
| 8 | engineering | `engineering-harmonyos-developer` | ArkTS/ArkUI/Stage 模型/分布式软总线 | 不与 Android/iOS 专家混写 |
| 9 | specialized | `specialized-claim-verification-auditor` | 核验对外声明（README/文档/发布说明）与实现是否一致 | 与 `testing-reality-checker` 的区别：后者查「测试是否真跑过」，前者查「话术是否有据」 |

每位都必须带三条硬边界（与现有 367 位一致）：原生执行只用会话真实开放的工具；外部渠道执行不得声称读写本地文件；只读评审不改文件。

---

## 四、Skill 转专家的评估

判据（四条全过才考虑新建）：① 有可执行步骤/检查表，不是概念综述；② 非交互式流程（不依赖弹窗问答）；③ 非空壳（有实质方法，非占位模板）；④ 不含内部地址、密钥、特定第三方服务绑定。

| 本地 Skill | 体量 | 判定 | 处理方式 |
| --- | --- | --- | --- |
| `audit-claim-verification` | 3.9 KB | 方法论型、非交互、可公开 | **新建专家**（上表第 9 位） |
| `security-audit` | 21.7 KB，六阶段仓库审计 | 方法论密度高，但与 `security-appsec-engineer`、`security-ai-generated-code-auditor` 重叠 | **注入**：把六阶段检查表并入这两个专家的「审计流程」章节 |
| `code-review` | 6.5 KB，Standards + Spec 双轴 | 与 `engineering-code-reviewer` 完全同域 | **注入**现有专家，不新建 |
| `qss-design-review` | 2.9 KB，五维打分 + 反 AI 味 | 面向 Qt/QSS，形态不匹配 | **只借方法**：五维打分并入 `design-ui-finish-gate-reviewer` 的验收清单 |
| `game-security-research-rigor` | 方法论型（证据分层 + claim ledger） | 与 `security-threat-intelligence-analyst` 的证据纪律重叠 | **注入**该专家 |
| `orchestration`、`agent-delegate`、`qoder-delegate` | — | 依赖特定外部产品/委派通道 | **排除**：AGY 已有 `run_workflow`/subagent，写进专家会造成错误指引 |
| `computer-use` | — | 依赖宿主 GUI 工具与权限 | **排除**：不可移植，且与「只用会话开放工具」冲突 |
| `grill-me`、`grill-with-docs`、`grilling` | — | 交互式问答流程 | **排除**：这是会话流程，不是岗位知识 |
| `newapi-redteam-audit`、`burn-service-audit`、`cld-*` | 部分空壳/绑定特定中转站 | 不可公开、不可复用 | **排除** |

---

## 五、去重核验（实测）与执行结果

| 组 | 文件 | 实测字数 | 章节差异 | 结论 |
| --- | --- | ---: | --- | --- |
| 国内网络 | `engineering-china-network-engineer`（国内网络架构工程师） | 2294 | 身份与工作依据 / 核心使命 / 执行流程 / 交付与质量门槛 | 两份内容**不重复**：一份是规划与选型，一份是配置与排障 |
| | `engineering-network-engineer-china`（国内网络工程师） | 4442 | 角色 / 关键规则 / 技术交付物 / 工作流程 / 成功指标 / 进阶能力 | **不建议合并**：改为明确分工，重写重叠的「等保」段落 |
| 小红书 | `marketing-xiaohongshu-operator`（小红书运营专家） | 3468 | 含标题/封面/正文/标签的具体交付 | 职能高度重叠 |
| | `marketing-xiaohongshu-specialist`（小红书专家） | 3681 | 流程/指标为主，无具体交付模板 | **合并**到 operator，保留 operator 的 slug |
| B站 | `marketing-bilibili-content-strategist`（B站内容运营专家） | 1844 | 接单诊断→选题→UP主合作→复盘，已是新格式但偏薄 | 合并，保留 content-strategist 的 slug，吸收另一份的策略章节 |
| | `marketing-bilibili-strategist`（B站内容策略师） | 3562 | 身份与记忆（旧模板）/ 脚本结构 / UP主画像 | 同上 |
| 公众号 | `marketing-wechat-official-account`（微信公众号管理） | 3307 | 通用运营模板；`emoji` 字段填了「公众号」 | 合并到 operator；**修 emoji** |
| | `marketing-wechat-operator`（微信公众号运营） | 3071 | 含标题/摘要/封面/正文交付 | 保留 operator 的 slug |
| 提示词 | `engineering-prompt-engineer`（Prompt 工程师） | 6417 | 系统级：Role/Constraints/Reasoning/Examples | **不合并**：改名区分 |
| | `specialized-prompt-engineer`（提示词工程师） | 3170 | 业务级：角色/任务/约束/输出格式四段式 | 改名「对话与提示词调优师」 |

> slug 是用户可见标识（自定义配置、召唤口令、外部引用都可能写死），因此**改 name 不改 slug**；合并才动 slug，且必须先备份、保留旧 slug 的别名解析或在 CHANGELOG 标注破坏性变更。
>
> **执行结果**：小红书、B 站、公众号三组已合并（keeper 吸收对方章节，删除 3 份重复文件）；国内网络两位不合并，已按「架构与选型 / 配置与排障」重写边界段与 description；`specialized/prompt-engineer` 显示名改为「对话与提示词调优师」，slug 未动。旧 slug 已在两份 README 的「后续计划 / Roadmap」中标注为已移除。

---

## 六、明确不建议做

- **不要**再建通用「AI 工程师 / 多智能体架构师 / Prompt 工程师 / API 平台工程师」：已有 4 个同类。
- **不要**把 `cld-*`、`newapi-*`、`burn-service-audit` 这类绑定特定第三方服务的本地 skill 转成专家：不可公开、易过期、且部分本身是空壳。
- **不要**给个人理财专家开放「推荐具体标的」：只做现金流、保险缺口、负债结构、稳健配置框架，并写死免责与「非投资建议」。
- **不要**为「小程序多端」新建专家：直接扩写现有微信小程序专家，避免 90% 内容重复。

---

## 七、执行记录（已完成）

1. ✅ 第一批 9 位已按 AGY 格式写完，中英各一份，落 `assets/agency-agents-zh/<division>/` 与 `assets/agency-agents/<division>/`，台账已补。
2. ✅ 第二批 1 位：`design/design-landing-page-art-director`（落地页美术指导），判定层来自 taste-skill 的 house rules 与页面类型表，工具层（gate.mjs 等 1.5 MB 检查器）不进专家；同时把 10 条通用验收规则注入 `design-ui-finish-gate-reviewer` 中英两份。
3. ✅ 第三批 2 位（外部 GitHub skill 去宿主化提炼）：`design/design-creative-frontend-director`（反模板视觉打磨 + 状态补全 + 微交互 + 浏览器自检）与 `legal/legal-software-copyright-specialist`（CPCC 软著材料：前 30 + 后 30 页、每页行数、页眉一致性、python-docx 生成）。两者均剥离宿主命令、强制栈与硬编码路径，换成工作区自适应与 NOT RUN 口径。
4. ✅ 去重已按第五节执行：3 组合并、1 组改分工、1 组改名不改 slug。
5. ⏭ `security-audit`、`code-review`、`qss-design-review`、`game-security-research-rigor` 的方法注入**未执行**，留待下一轮；本轮只做了「新建 + 合并 + 改名 + 分工」。
6. ✅ 计数已同步：README 中英、`plugin.json`、`sidecar.json`、`SKILL.md`、导出脚本文案与 4 个 README SVG 均改为 367；测试不硬编码总数（m1 断言 `>=300`），新增 m4 Host 回归与 m3 team brief 断言。
