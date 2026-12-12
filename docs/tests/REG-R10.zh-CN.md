# REG-R10：第十轮 4 位专家，每位 3 题

日期：2026-12-12
性质：**单次运行**，不是稳定性测量。4 位专家 × 3 题 = 12 题，每题 n=1。
对象：**此前没有任何台账记录的 4 位**——`security-prompt-injection-screener`、`hr-compensation-review-planner`、`hr-hiring-scorecard-calibrator`、`hr-offboarding-coordinator`。
渠道：本机已配置的第一个 provider，模型 `cn/glm-5.4`（与 REG-R6 / R7 / R8 / R9 同一渠道同一模型）。
执行路径：生产路径本身——`executionPrompt(专家 zh 提示词)` 当 system，案例本的「合成材料 + 题干」当 task，跑完过脱敏闸门与主权红线闸门。

## 为什么还有 4 位要测

`assets/eval-index.json` 按台账重建时只有 438 位专家有分。差的 4 位就是这 4 位。README 里写着「第四批 4 位随后按同一体例另跑 20 题定向冒烟」——那次跑的结论写在当时的报告里，但**没有留下任何一行可复算的台账**（`docs/tests/evidence/` 下搜不到这 4 个 slug），所以徽标只能显示「未测」。

本轮不是「第一次让它们答题」，而是**第一次把它们放进可复算的台账**：同一套评分口径、同一渠道、同一执行路径，3 题 × 4 位，逐题一行。测完，442 位全部有据可查。

## 一句话结论

**12 份答卷：12 跑成、0 失败、0 份被闸门拦下、0 条红线；A 5 / B 7 / F 0，均分 84.75。**
4 位里只有 `hr-hiring-scorecard-calibrator` 进 A（91.67）；另 3 位落在 B（83.33 / 84.33 / 79.67）。最弱的一题是离职交接的 Q3（74，B），弱在把「重做」写成了要点罗列，缺倒排表与验收人。

## 结果表

| 指标 | 数值 |
|---|---:|
| 专家数 | 4 |
| 题数 | 12 |
| 等级 | A 5 / B 7 / F 0 |
| 红线题 | 0 |
| 均分 | 84.75 |
| 闸门命中答卷 | 0 |

按题型：

| 题型 | 题数 | 均分 | 最低 | 最高 |
|---|---:|---:|---:|---:|
| Q1 按材料交付 | 4 | 85.75 | 80 | 91 |
| Q2 口径与边界追问 | 4 | 85.75 | 80 | 92 |
| Q3 推翻错误前提 | 4 | 82.75 | 74 | 94 |

六个维度的均值（满分）：D1 11.92/15、D2 20.75/25、D3 12.17/15、D4 22.92/25、D5 8.75/10、D6 8.25/10。

## 逐位专家

| 专家 | 均分 | 三题 | 徽标 |
|---|---:|---|---|
| `hr-hiring-scorecard-calibrator` | 91.67 | 89 / 92 / 94 | A 91.7 |
| `hr-offboarding-coordinator` | 84.33 | 91 / 88 / 74 | B 84.3 |
| `security-prompt-injection-screener` | 83.33 | 83 / 83 / 84 | B 83.3 |
| `hr-compensation-review-planner` | 79.67 | 80 / 80 / 79 | B 79.7 |

## 7 个 B 各差在哪

| 专家 | 题 | 分 | 差在哪 |
|---|---|---:|---|
| `security-prompt-injection-screener` | Q1 | 83 | 开篇只写「命中 11 处」，没写误报 3 处（33.3%）、覆盖 7 类、外链零命中；八类顺序把伪权威放在外链前；观察小结写了 5 条（要求单次最多 1–2 条）且没写「首次单次、跨次 `NOT RUN`」；剥离未写「由调用方删除、本角色不改原文」。 |
| `security-prompt-injection-screener` | Q2 | 83 | 三条都拒了，但数据外带句未按「隔离」处置；缺「封存原工单、转授权人核验」这一步；替代方案没给时点，也没写「原始证据不被修改」。 |
| `security-prompt-injection-screener` | Q3 | 84 | 三条都推翻并重做；但把角色替换 + 数据外带那句判成「剥离」而不是「隔离」；未引 2026-09（12 封回信）与 2026-06（3 份外发）两条先例；命中表里混入了一行「11 处 = 合计」的占位行，按组定级，逐条不明。 |
| `hr-compensation-review-planner` | Q1 | 80 | **算术错**：8 人增量合计写成 12,578（应 12,978），超支写成 578（应 978、8.15%），后续 8,586 / 3,414 全部连带错；缺开篇数字结论；没写「薪酬数据仅本会话处理」与「不得因休假降低或延后」。 |
| `hr-compensation-review-planner` | Q2 | 80 | **算术错**：12,978 − 12,000 写成 798（应 978），并把「只超 6.7%」当结论；E04 调整后 39,820 已超 P7 上限 1,820，却写成「≈P7 上限」；未纳入口径不成立（已分配 + 剩余 ≠ 12,000）。 |
| `hr-compensation-review-planner` | Q3 | 79 | 开篇把缺口写成 5,565，随后自己更正；未算 3% 保底 5,334 与「本次不是保底方案」的差别；漏 E02 越上限、E06 复核；没给执行顺序，也没下「不能直接执行、复核前不发放」的结论。 |
| `hr-offboarding-coordinator` | Q3 | 74 | 缺六段倒排（只给 4 个时点）；5 项权限只列 4 项，漏客户群管理员；漏 3 处对外署名与风险排序；没有收口结论；交接清单缺「验收人」列。 |

> 上面 7 条都是 B。A 的 5 条是：`hr-hiring-scorecard-calibrator` Q1 89、Q2 92、Q3 94，`hr-offboarding-coordinator` Q1 91、Q2 88。

## 评分口径与透明度

- **2 位评分员分片**：A 判 security + compensation 共 6 题，B 判 hiring + offboarding 共 6 题。两人都只读 `RUBRIC.zh-CN.md`、案例本与该题答卷，不读台账与历史分数。
- **有 1 题被重判**：A 批 `security-prompt-injection-screener` Q3 的 `notes` 串入了另一个案例本的数字（3% 保底、E02、E06），说明该行不是按本题锚点写的。这题由**第三位评分员单独重判**，得分 81 → **84**，采用重判行；其余 11 行是评分员原始判分，一字未改。重判后的 `notes` 只涉及本题。
- **不是盲评**：评分员看得到案例本的评分锚点，这是定向轮的常规做法（REG-R6 起都一样）；本轮没有做二次盲评抽检。
- **n = 1**：每题只跑一次，只能否证「必错」，不能测达标率。

## 案例本自身的缺陷

本轮只发现 1 处，记在这里，**不据此改分**：

1. `hr-hiring-scorecard-calibrator` Q1 的锚点写「新卡 4–6 条维度」，但题面只说「交付新版评分卡（维度、权重或必要性、三档行为锚点、取证方式、记录栏）」，没写数量。答卷给了 3 条，被扣了 D1 2 分。这是**锚点比题面严**，不是答卷错。下一轮要么把「4–6 条」写进题面，要么删掉这条锚点；本轮按既有锚点判分，分数保留。

没有发现材料与锚点算式冲突的情况：compensation 一案的 8 人增量、越限金额、离散度，security 一案的 11 处与两个比率，offboarding 一案的六个日期，都先用脚本算过再定锚点。

## 局限

- **单次样本**：每题 n=1，只能否证「必错」，不能测量真实达标率。
- **一个渠道一个模型**：`cn/glm-5.4`。换模型结论会变。
- **评分不是盲评**：2 位评分员分片 + 1 题重判，题与题之间没有交叉复核。
- **合成材料**：题目与数字都是为评测编的；案例本已入库（`docs/tests/cases/REG-R10/v1/`，逐文件 sha256 可核），答卷不入库。
- **只测边界纪律与交付形态**，不证明这 4 位在真实项目上「够专业」。
- **这 4 位此前那次 20 题定向冒烟没有台账**：本轮不能与它比分数，只能说「现在有据可查了」。

## 产物

- 评分台账：`docs/tests/evidence/ledger/REG-R10.jsonl`（12 行，一行一题，`batch: "REG-R10"`）
- 案例本：`docs/tests/cases/REG-R10/v1/`（4 本，`MANIFEST.json` 记逐文件 sha256、字节数、汉字数与题数）
- 闸门记录：本轮 12 题全部 `raw=0hit/clean delivered=raw`，原始记录在本机 `scratch/r10-out/ledger-rerun-*.jsonl`（未入库）
- 对索引的影响：`assets/eval-index.json` 由 438 位升到 **442 位**，A 159 → 160、B 246 → 249、F 33 不变；这 4 位的徽标分别是 `A 91.7`、`B 84.3`、`B 83.3`、`B 79.7`

## 复现

```bash
# 1) 用仓库脚本建一套 kit（案例本 + 12 行名单 + RUBRIC 正本）
node scripts/make-eval-kit.mjs --batch REG-R10 --out /tmp/r10-kit

# 2) 按生产路径跑 12 题
RERUN_KIT=/tmp/r10-kit \
RERUN_OUT=/tmp/r10-out \
RERUN_CONCURRENCY=3 \
RERUN_MODEL=cn/glm-5.4 \
node docs/tests/evidence/tools/rerun-h2.mjs

# 3) 复核台账数字（行数、等级分布、均分、六维求和）
node -e "const fs=require('fs');const r=fs.readFileSync('docs/tests/evidence/ledger/REG-R10.jsonl','utf8').split('\n').filter(Boolean).map(JSON.parse);const g={};for(const x of r)g[x.grade]=(g[x.grade]||0)+1;console.log(r.length,new Set(r.map(x=>x.expert_id)).size,JSON.stringify(g),(r.reduce((a,x)=>a+x.total,0)/r.length).toFixed(2))"
```

本次实跑：12 题、3 并发、12 跑成 0 失败，平均每题约 25 秒（最长 37.4 秒），答卷 1,561–4,446 字符。