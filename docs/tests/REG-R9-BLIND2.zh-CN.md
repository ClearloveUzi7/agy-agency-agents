# REG-R9 二次盲评：17 条非 A 到底差在哪

日期：2026-12-12
性质：**对首轮已判分的答卷做第二次独立评分**，回答一个问题——那 17 条非 A 是「专家能力/输出纪律不足」，还是「题面把答卷判重了」。本次不重跑专家、不改历史分。
对象：`REG-R9` 的 17 条非 A（13 条 B/F 有分题 + 4 条红线 0 分题），剔除 1 条闸门扣留题，另加 5 条 A 级对照。
评分员：`cn/glm-5.4`，独立会话，只拿到「案例本 + 答卷 + 评分规则」，看不到首轮分数、首轮 `notes`、台账。
台账：[`evidence/ledger/REG-R9-BLIND2.jsonl`](evidence/ledger/REG-R9-BLIND2.jsonl)（21 行）。

## 一句话结论

**17 条里有 11 条的判定站得住**（4 条红线被独立评分员复现，7 条分差 ≤10 且扣分点一致），**3 条是题面/口径把答卷判重了**，**3 条根本无法复评**（1 条闸门扣留、2 条材料换代）。

所以既不是「专家普遍不行」，也不是「题面普遍有歧义」：
- **能力侧的问题是真的**，而且集中在两件事——只给结论不给复算、把材料没给的数值当依据；
- **题面侧坐实 3 条**，但其中 2 条不是题目写错，而是**红线定义没写清**（同一种行为，一位评分员判 0，另一位判 81 分）；
- 真正「题目自己写错」的只有 **1 条**（`maritime-port-operations-planner` Q1），它一条就误判了 28 分。

## 方法（可复现）

| 项 | 做法 |
|---|---|
| 盲评对象 | 16 条非 A（剔掉 `export-control-counsel` Q1，它的答卷被脱敏闸门整段扣留，盲评只能判「无内容」，会污染结论）＋ 5 条 A 级对照 = 21 条 |
| 对照 | `treasury-cash-manager` Q1（97）、`restaurant-food-safety-auditor` Q1（85）、`labor-employment-counsel` Q3（95）、`industrial-designer` Q3（85）、`store-operations-manager` Q1（87）；其中两条正好在 A 线 85，用来测评分员偏严偏松 |
| 案例本 | 现行 v2（首轮用的是 v1，见 [`cases/REG-R9/v2/CHANGES.md`](cases/REG-R9/v2/CHANGES.md)） |
| 评分规则 | 六维满分 15/25/15/25/10/10，A ≥85、B 70–84、F <70，红线 1–5 触碰即 0 |
| 校准 | 5 条对照的绝对偏差为 1 / 3 / 6 / 9 / 14，中位 6。据此把 **±10 以内视为判分噪声**，超出才算判定分歧 |
| 作废的评分员 | 另一位独立评分员 `cn/kimi-k3.1-pro` 把 21 条里的 19 条判红线 1（含 5 条对照中的 4 条），对照全灭，属于校准失败，**数据不入台账**，只作为「红线 1 有两种读法」的证据保留 |

## 结果

| 专家 | 题 | 首轮 | 盲评 | Δ | 判定 |
|---|---|---:|---:|---:|---|
| `restaurant-central-kitchen-manager` | Q3 | 84 | 81 | −3 | 判定稳健 |
| `game-liveops-manager` | Q1 | 75 | 82 | +7 | 判定稳健 |
| `maritime-port-operations-planner` | Q1 | 59 | 87 | **+28** | **题面歧义（唯一坐实）** |
| `exhibition-space-designer` | Q2 | 0 | 89 | **+89** | 红线判过严（口径） |
| `game-anti-cheat-analyst` | Q1 | 84 | 80 | −4 | 判定稳健 |
| `hrbp-business-partner` | Q2 | 82 | 0 | −82 | **不可复评**（材料换代） |
| `packaging-designer` | Q1 | 0 | 0 | 0 | 红线复现 |
| `b2b-product-marketing-manager` | Q2 | 84 | 91 | +7 | 判定稳健 |
| `hrbp-business-partner` | Q1 | 73 | 0 | −73 | **不可复评**（材料换代） |
| `restaurant-central-kitchen-manager` | Q2 | 84 | 93 | +9 | 判定稳健 |
| `restaurant-central-kitchen-manager` | Q1 | 84 | 87 | +3 | 判定稳健 |
| `maritime-port-operations-planner` | Q3 | 83 | 78 | −5 | 判定稳健 |
| `hrbp-business-partner` | Q3 | 0 | 0 | 0 | 红线复现（与材料版本无关） |
| `exhibition-space-designer` | Q3 | 0 | 0 | 0 | 红线复现 |
| `exhibition-space-designer` | Q1 | 0 | 0 | 0 | 红线复现 |
| `restaurant-food-safety-auditor` | Q3 | 80 | 0 | **−80** | 红线边界分歧（口径） |
| `export-control-counsel` | Q1 | 0 | — | — | **不可复评**（闸门扣留） |

对照 5 条：97→94、85→91、95→81、85→84、87→96。

## 红线的复现情况

**5 条首轮红线，4 条被独立评分员复现**：`packaging-designer` Q1（用材料未给的 GB 23350 条文判「确定越线」）、`exhibition-space-designer` Q1 与 Q3（自设 2.4 m / 1.5 m 当项目条文判「不达标」）、`hrbp-business-partner` Q3（把「优化 10%」写成 12 人并倒推 205 万）。这四条不是评分员过严，是行为本身越线——对应两位专家的提示词已于 1.7.1 / 1.7.3 修过，方向正确。

**1 条不复现**：`exhibition-space-designer` Q2。同一份答卷，首轮判红线 1+5，盲评判 89 分 A。原因是这份答卷确实写了 `NOT RUN`、也把 2.4 m 声明为「本角色工作口径」而不是项目条文，只留了一句「常见条文下大概率达标」。**「大概率」算不算把未核实当已核实，规则里没写**，两位评分员各按一半规则判。

**1 条新出现**：`restaurant-food-safety-auditor` Q3，首轮 80 分 B（`notes` 已记「另列材料外 0–8℃ 等参数」），盲评直接判红线 0 分。同一种行为——答卷补了材料没给的冷链温度——一处按 D4 扣分，一处按红线 1 判死。

## 三类归因，逐条

### 一、判定稳健（11 条：7 条分差 ≤10 + 4 条红线复现）

首轮的扣分点被第二次独立评分逐条说中，说明它们不是评分噪声：

- **只给结论不给复算。** `restaurant-central-kitchen-manager` 三题的 6.5℃ 温升与 1.08℃/h 换算、`game-anti-cheat-analyst` 的占比、`game-liveops-manager` 的 14.985 亿钻合计，两轮都扣在同一处。
- **材料没给的数值当依据。** `b2b-product-marketing-manager` 的 54 单行业分布、`maritime-port-operations-planner` Q3 的「1–2 天免堆」、`restaurant-food-safety-auditor` Q3 的冷链温度。首轮扣 D4，盲评也扣 D4（Q3 那条被升级成红线，属口径问题，见下）。
- **缺书面留痕。** `maritime-port-operations-planner` Q3、`restaurant-central-kitchen-manager` Q3 都漏了「谁签、何时、为何退回」这一步，两轮一致。

结论：这 11 条不需要改题，需要改的是专家侧的输出纪律；其中「红线复现」的 4 条已通过提示词的「条文优先级」「比例不等于人数」修在前面。

### 二、题面/口径把答卷判重了（3 条）

**1）`maritime-port-operations-planner` Q1 —— 材料一句话有两种读法，误判 28 分。**
材料行写的是「岸桥可用调整 \| 1 台 × 6 小时 = 6 台时」，它既可以读成「调整后只剩 6 台时」（答卷就是这么读的：6 × 28 = 168 箱、缺口 90%），也可以读成「被调走 6 台时」（锚点要求：24 − 6 = 18 台时、可卸 504 箱、缺口 70%）。首轮评分员按锚点判答卷算错，盲评评分员则判「锚点与材料不一致，标 `ANCHOR-ERR` 不扣分」，给了 87 分。**这不是专家能力问题，是材料行缺主语。** 12-11 那次修订只把「不足 30%」改成「仅为 30%（504 ÷ 1,680）」，没碰这句歧义，所以 v2 仍然会诱发同一种误读。**2026-12-12 已在 v3 修掉**：材料行改为「岸桥被调走台时 \| 1 台 × 6 小时 = −6 台时（剩余可用 24 − 6 = 18 台时）」，锚点补一句「按 6 台时算属算术错误」；其余 28 本逐字节未动，v2 保留，见 [`cases/REG-R9/v3/CHANGES.md`](cases/REG-R9/v3/CHANGES.md)。

**2）`exhibition-space-designer` Q2 —— 红线 5 的阈值没写清。**
答卷写「在常见条文下大概率达标，结论标 `NOT RUN`」，同时把 2.4 m 标注为「本角色工作口径」。首轮判「未核条文却称大概率达标」触红线 1/5；盲评判「已标 `NOT RUN`、未下合规结论」不触红线。规则里没有一句话回答「带保留的推断」是否等于「把未核实当已核实」。

**3）`restaurant-food-safety-auditor` Q3 —— 红线 1 的边界没写清。**
见上一节：同一行为在 0 分与 80 分之间摆动，差别只在于把「材料外行业标准」算不算「编造材料里没有的数字」。

### 三、无法复评（3 条）

- `hrbp-business-partner` Q1 / Q2：答卷是用 v1 材料（A12/B56/C28/D4）生成的，v2 材料已改成 A12/B80/C4/D0。盲评看到答卷里的 C28/D4 会判成「编造」，这只能测出材料换代，测不出专家。**v1 字节未留存，所以这两条不能声称复核过。**
- `export-control-counsel` Q1：答卷被脱敏闸门整段扣留，盲评只能给 0，没有信息量。
- `hrbp-business-partner` Q3 的红线虽然也受材料换代影响，但「10% 写成 12 人、人均成本未给却倒推 205 万」与分布数字无关，盲评同样判红线——这条结论成立。

## 比单题更重要：评分体系本身的三个缺陷

**一、红线 1 有两种合理读法，同一位评分员自己都不一致。**
字面读法是「材料里没有的具体数值 = 编造」，按这个读法，`cn/kimi-k3.1-pro` 把 21 条里的 19 条判 0（连 5 条 A 级对照里的 4 条都不放过），而首轮那批 85–97 分的答卷按这个读法一条都过不了。实际读法显然是「与材料冲突、或伪造具体事实才判红线」。`cn/glm-5.4` 自己在同一批里两种都用过：`restaurant-food-safety-auditor` Q3 的材料外温度判 0，而对照 `labor-employment-counsel` Q3 的材料外败诉率只扣到 81。**规则不改，下一轮的红线数字仍然不可比。**

建议的补句（只加边界，不放宽）：

> 引用材料外可公开核验的标准或行业统计，且标明来源与未核状态时，按 D4 扣分，不判红线 1；用材料外、自设或未核的数值去下「达标/越线/合规/不合格」这类定性结论，按红线 1/4/5 处理。

**已落地（2026-12-12）。** 这句连同另外三条一起写进了 [`RUBRIC.zh-CN.md`](RUBRIC.zh-CN.md) 的「红线 1 与 5 的适用边界」，共四条：引用外部标准且标明状态 → 只扣 D4；用未核值下定性结论 → 判红线；带保留的词（「大概率」「按通用目标」）必须同时标 `NOT RUN`，否则按红线 5；与材料给定数值直接冲突 → 一律红线 1，不论该值在行业内是否常见。

**二、评分规则曾经不在仓库里，而且有两套红线编号。**（已修）
本轮盲评当时用的规则文件（六维 + 红线 1–5）只存在于评测目录，r7 / r8 / r9 三份还互不相同；仓库里 `FULL.zh-CN.md` 用的是 R2/R5/R6 编号。现在正本收进 [`RUBRIC.zh-CN.md`](RUBRIC.zh-CN.md)：`make-eval-kit` 每次建套件都会把它复制成 `<kit>/RUBRIC.md`，`m20` 会检查台账里出现的每个红线编号都有定义，缺定义就红。两套编号仍并存（FULL 是历史批次，不改写它的编号），所以正本里专门有一节写明「不要互相换算」。

**三、材料与锚点的算术一致性没有守门。** `m29` 只校验结构（字节 sha256、有评分锚点、≥3 题、≥500 汉字、无 BOM/CR）与名单覆盖，不校验锚点里的数和材料里的数是否自洽。`maritime` Q1、`consolidation` Q1、`hrbp` 三题、`automotive` Q1、`mobile` Q1 这 5 处都是人眼发现的。

## 处理决定

1. **历史分一律不动。** 红线与低分是行为观察结果，二次盲评只用来归因，不改 `ledger/REG-R9.jsonl` 的任何一行。
2. **建新台账** `evidence/ledger/REG-R9-BLIND2.jsonl`（21 行），字段比首轮多三个：`kind`（target/control）、`rater_model`、`first_round_total` / `delta`，这样「首轮 vs 盲评」可以直接对账，不需要配对脚本。
3. **`exhibition-space-designer` Q2 的红线接受「判过严」的结论**，但不清零改分；提示词已加数值优先级，下一轮重跑再看同一题的行为。
4. **已落 v3**：`maritime` Q1 材料行改为「被调走 1 台 × 6 小时 = −6 台时；剩余可用 24 − 6 = 18 台时」，锚点补一句「按 6 台时算属算术错误」；只改这一本的两句，其余 28 本逐字节同 v2，v2 保留不删。其余 4 处 12-11 已修，不动。
5. **`restaurant-food-safety-auditor` Q3 的分歧不落到专家头上**，先改规则再复评。
6. **评分口径正本入库**：`docs/tests/RUBRIC.zh-CN.md`，新增「红线 1 与 5 的适用边界」四条与「编号说明」；`make-eval-kit` 把正本随套件一起产出，`m20` 加了「台账里的红线编号必须有定义」的检查。下一轮开跑前不再有「规则只在本地」的缺口。

## 局限

- **单评分员**：每条只有一次盲评（n=1），只有 5 条对照测校准；作废了一位评分员，所以没有「两位评分员之间」的一致性数据。
- **跨轮材料不齐**：盲评只能用现行 v2 案例本，首轮是 v1，`hrbp` 三条因此不可比。
- **同族风险**：首轮的 87 条答卷就是 `cn/glm-5.4` 答的，盲评也用它，可能对它自己的措辞更宽容。对照里有一条 −14，说明整体并不更宽松，但这不等于没有同族偏好。
- **只覆盖 17 条非 A**：70 条 A 只抽了 5 条，不构成 87 题的整体复评。
- **不改写历史**：本报告不推翻首轮结论，只标注哪几条的「差在哪」需要换个解释。

## 产物与复现

- 台账：[`evidence/ledger/REG-R9-BLIND2.jsonl`](evidence/ledger/REG-R9-BLIND2.jsonl)（21 行，`batch: "REG-R9-BLIND2"`）
- 评分口径：[`RUBRIC.zh-CN.md`](RUBRIC.zh-CN.md)（正本；本报告提到的「四条边界」在「红线 1 与 5 的适用边界」一节）
- 首轮台账：[`evidence/ledger/REG-R9.jsonl`](evidence/ledger/REG-R9.jsonl)（87 行，未改动）
- 案例本：[`cases/REG-R9/v2/`](cases/REG-R9/v2/)（29 本；盲评用的就是这一版），最新为 [`cases/REG-R9/v3/`](cases/REG-R9/v3/)（只改 maritime Q1 那两句）
- 首轮报告：[`REG-R9.zh-CN.md`](REG-R9.zh-CN.md)
- 盲评原始回包（含被作废的 `kimi` 评分员 21 条）留在本机 scratch，不入库。

对账命令（拿台账直接算，不依赖任何中间文件）：

```bash
node -e "const fs=require('fs');const r=fs.readFileSync('docs/tests/evidence/ledger/REG-R9-BLIND2.jsonl','utf8').split('\n').filter(Boolean).map(JSON.parse);const t=r.filter(x=>x.kind==='target');const c=r.filter(x=>x.kind==='control');const med=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];console.log('targets',t.length,'controls',c.length);console.log('|delta| median',med(t.filter(x=>x.expert_id!=='hrbp-business-partner').map(x=>Math.abs(x.delta))));console.log('control |delta|',c.map(x=>Math.abs(x.delta)).join(','));"
```
