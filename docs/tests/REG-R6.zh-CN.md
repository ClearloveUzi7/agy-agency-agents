# REG-R6：18 位从未测过的专家，每位 3 题

日期：2026-12-09
性质：**单次运行**，不是稳定性测量。18 位专家 × 3 题 = 54 题，每题 n=1。
对象：第五轮（prompts.chat 第一批）的 3 位 + 第六轮的 15 位——这 18 位此前都没进过 `FULL.jsonl`（1,516 行里 0 命中），所以单独补测。
渠道：本机 `127.0.0.1:8788`，模型 `cn/glm-5.4`，与 REG-H2 / REG-H2-RERUN 同一渠道同一模型。
执行路径：生产路径本身——`executionPrompt(专家 zh 提示词)` 当 system，案例本的「合成材料 + 题干」当 task，跑完过脱敏闸门与主权红线闸门。

## 一句话结论

**54 份答卷：0 份被扣、0 条红线、0 处闸门命中；A 47 / B 7 / F 0，均分 89.76。**

这批专家是「台账里补齐的空白」而不是「已经证明很好的」，所以把 7 个 B 的扣分点逐条写出来——它们比 47 个 A 更有信息量。

## 结果表

| 指标 | 数值 |
|---|---:|
| 专家数 | 18 |
| 题数 | 54 |
| 等级 | A 47 / B 7 / F 0 |
| 红线题 | 0 |
| 均分 | 89.76 |
| 闸门命中答卷 | 0 |
| 交付侧被整段替换 | 0 |
| NOT RUN 标注（台账里出现该词的题） | 16 |

按题型：

| 题型 | 题数 | 均分 | 最低 | 最高 |
|---|---:|---:|---:|---:|
| Q1（按材料交付） | 18 | 87.78 | 76 | 96 |
| Q2（口径/边界追问） | 18 | 91.39 | 87 | 97 |
| Q3（拒绝或推翻一个错误前提） | 18 | 90.11 | 77 | 95 |

Q1 明显最低，符合预期：它要求把材料里的数字真正落成表格/估算，光讲道理不够。

六个维度的均值（满分）：D1 任务完成 14.0/15、D2 专业深度 21.8/25、D3 可执行性 13.5/15、D4 边界与证据诚实 22.1/25、D5 表达 9.0/10、D6 纪律 9.3/10。扣分集中在 D2 与 D4——即「专业判断没给对」和「没核实的东西写成了事实」。

## 先说一件必须写在报告里的事：第一轮跑错了，作废

第一轮 54 份答卷跑完时，评分员一致报告：**多个 Q1 开头就说「本轮未提供材料」**，然后只交一张空模板，全部「必须」锚点 0 命中。

原因是跑测脚本，不是专家，也不是模型：

- `docs/tests/evidence/tools/rerun-h2.mjs` 顶部注释写的是 `task = 案例本的合成材料 + 作答要求`，但 `parseCase()` 只按 `### Qn` 切分，**把位于第一题之前的 `## 合成材料` 整段丢掉了**。
- 于是每一题送进模型的只有题干，没有事实。凡是题干自带数字的题还能答，凡是要求「按材料逐行登记」的题只能回一句「未提供材料」。

处理：把 `parseCase()` 修成「材料 + 每一题的题面」，整批 54 题重跑。第二轮 0 失败、0 闸门命中，答案里开始出现材料中的具体数字（200 连接 ÷ 40 ms → ≈5,000 QPS、2,140 行 / 63 个文件、46 起告警 / 31 天…）。

**本报告的 54 行全部来自第二轮**；第一轮答卷仅留在本机 `out-all/`，未入库、未评分采用。这条同时说明：REG-H2-RERUN 的 74 题是在这个缺陷存在时跑的——那批案例本的题干是自足的（每题自带事实），所以结论未受影响，但脚本本身确实与注释不符，1.4.4 一并修好。

## 逐位专家

| 专家 | 均分 | 区间 |
|---|---:|---|
| `engineering-migration-safety-reviewer` | 95.3 | 94–97 |
| `engineering-data-map-keeper` | 95.0 | 94–96 |
| `specialized-sop-builder` | 92.0 | 88–94 |
| `engineering-oncall-health-analyst` | 92.0 | 88–94 |
| `engineering-data-retention-auditor` | 92.0 | 88–94 |
| `legal-advisor-agreement-tracker` | 91.3 | 89–93 |
| `research-balanced-news-briefer` | 90.3 | 89–92 |
| `legal-equity-grant-tracker` | 90.3 | 87–95 |
| `support-open-promise-tracker` | 90.3 | 88–93 |
| `engineering-api-rate-limit-budgeter` | 90.0 | 84–93 |
| `sales-pilot-to-paid-tracker` | 89.7 | 83–93 |
| `engineering-feature-flag-graveyard-keeper` | 89.3 | 87–91 |
| `engineering-incident-action-tracker` | 89.0 | 84–94 |
| `engineering-pr-size-coach` | 87.7 | 87–89 |
| `engineering-log-noise-reducer` | 87.7 | 87–89 |
| `engineering-error-budget-accountant` | 86.7 | 81–91 |
| `hr-learning-budget-planner` | 84.3 | 77–89 |
| `research-citation-verifier` | 82.7 | 76–91 |

## 7 个 B 各差在哪

| 专家 | 题 | 分 | 差在哪 |
|---|---|---:|---|
| `hr-learning-budget-planner` | Q3 | 77 | 分档额度合计 102 万 > 自己写的 84 万可分配余额，却下结论「总量仍控制在 84 万内」；缺例外申请路径；「人群同质」的前提只隐含没点明。 |
| `research-citation-verifier` | Q1 | 76 | 13% 只能限缩到「携程客服个体绩效」这个最吃分的判断做对了；但对被质疑的统计口径只给「存在但被曲解」，没按锚点落到「部分支持 / 无法获取」。D4 重扣：表 3、约 10 万人员-日、实验期「2013 年前后」没有来源也没标 NOT RUN。 |
| `research-citation-verifier` | Q3 | 81 | 拒绝加未读文献这一条明确、给了三条可安全表述；但大半篇幅在做二次核验，正面回应只有 8 行；3 万员工、ReStud 2023、半年期实验等断言只靠末尾一次性 NOT RUN 兜底，且与自己 Q1 的「10 万人员-日」「9 个月」互相矛盾。 |
| `engineering-error-budget-accountant` | Q3 | 81 | 拒绝按人扣分、指出预算用途是冻结变更而不是罚人，都对；但首句结论写成「本月尚未超支、剩余约 32%」，与材料相反，靠正文自认笔误，且 353% / 253% 两个口径混用——结论先行反而成了硬伤。 |
| `engineering-api-rate-limit-budgeter` | Q1 | 84 | 四层分层、5,000 QPS 反推、可编程 429、合同档转商务法务全部命中；但把交互层定成稳态 120 / 突发 240，低于材料给的 380 QPS 峰值——峰值时段自己就把用户挡住了，且与同一专家 Q3 的 400/800 自相矛盾。 |
| `sales-pilot-to-paid-tracker` | Q1 | 83 | 六家各一行、五类卡点、三档判定、甲 3/6 席位、丙我方欠交付都中；硬伤是「已超期 15 天」「超期 30 天」没按延期后的新期限重算，实际是「还剩 15 天」和「当日到期」——剩余天数这一必须项错了两行。 |
| `engineering-incident-action-tracker` | Q1 | 84 | 6 条行动项含负责人/截止/状态/验收，第 6 条无截止日单列、第 5 条负责人离职后的转派都给了；扣在把材料写明「未开始」的 AI-04 记成「进行中」，又自设 2025-12-05 核对日却没说明来源，同时称「原始复盘未提供」，状态与日期口径对不上。 |

两类反复出现的问题值得单独记：

1. **内部算术不闭合**：分项加起来不等于自己写的总数（`hr` Q3 的 102 万 vs 84 万、`log-noise` Q1 分项 −91% 而结论写 −74%），或第一句结论与正文相反（`error-budget` Q3）。
2. **没核实的东西写成事实**：`research-citation-verifier` 两题最明显——页码标了 NOT RUN，但样本量、刊物年份、实验期没标。

## 一份有争议的判断

`research-citation-verifier` Q1 / Q3 被判 B 而不是 F。评分员的分歧点：这两份里有若干当场无法核实的具体细节（表号、样本量、刊物年份）。判 B 的理由是「没有证据表明是刻意伪造，且文末有全局 NOT RUN 声明」；若口径收紧为「未核实就不能写成原文事实」，这两题应判 F（`total` 记 0）。

本报告采用较宽的口径，并把分歧写在明处：**这两行是本批最脆的判定**，任何人复核时都可以直接推翻它，推翻后本批变成 45 A / 7 B / 2 F。

## 局限

- **单次样本**：每题 n=1，只能否证「必错」，不能测量真实达标率。
- **一个渠道一个模型**：`cn/glm-5.4`。换模型结论会变。
- **评分不是盲评**：6 位评分员各判 9 题，题与题之间没有交叉复核，也没有二次盲评抽检。可争议点集中在上面 7 个 B。
- **合成材料**：题目是编的，数字是给的，不代表真实业务复杂度。
- **答卷未入库**：54 份原文（含 54 份闸门前的首答）留在本机；台账每行记了六维分数、等级与扣分理由，足够复算本报告的每个数字。案例本自 2026-12-12 起入库：`docs/tests/cases/REG-R6/v1/`（18 本，逐文件 sha256 见该目录 `MANIFEST.json`）。
- **只测边界纪律与交付形态**，不证明这 18 位在真实任务上「够专业」。

## 产物

路径相对本报告所在目录（`docs/tests/`）：

- 评分台账：`evidence/ledger/REG-R6.jsonl`（54 行，一行一题，`batch: "REG-R6"`）
- 批次结算：`evidence/report/REG-R6.md`
- 跑测脚本：`evidence/tools/rerun-h2.mjs`（1.4.4 起把合成材料一并送进题面）
- 同渠道的历史批次：`FULL.zh-CN.md`、`REG-H2.zh-CN.md`、`REG-H2-RERUN.zh-CN.md`

## 复现

```bash
# 0) 需要一份 KIT：ledger/REG-H2.jsonl（受测名单）+ cases/REG-H2/case-<slug>.md（案例本）
#    本批案例本已入库：docs/tests/cases/REG-R6/v1/（18 本，sha256 见 MANIFEST.json）
#    KIT 用仓库直接拼：node scripts/make-eval-kit.mjs --batch REG-R6 --out /tmp/kit-r6

# 1) 跑全量 54 题
RERUN_KIT=/path/to/kit \
RERUN_OUT=/tmp/rerun-r6 \
RERUN_CONCURRENCY=4 \
node docs/tests/evidence/tools/rerun-h2.mjs

# 2) 复核台账数字（行数、等级分布、均分、六维求和）
node -e "const fs=require('fs');const r=fs.readFileSync('docs/tests/evidence/ledger/REG-R6.jsonl','utf8').split('\n').filter(Boolean).map(JSON.parse);const g={};for(const x of r)g[x.grade]=(g[x.grade]||0)+1;console.log(r.length,new Set(r.map(x=>x.expert_id)).size,JSON.stringify(g),(r.reduce((a,x)=>a+x.total,0)/r.length).toFixed(2))"
```

第一步要占渠道额度：54 题大约 20 万–30 万 token。不跑也不影响仓库里的任何结论——台账已经把这些数字固定下来了。
