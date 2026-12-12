# REG-R9：第九轮 29 位专家，每位 3 题

日期：2026-12-11
性质：**单次运行**，不是稳定性测量。29 位专家 × 3 题 = 87 题，每题 n=1。
对象：第九轮新增的 29 位（海事 2、餐饮 3、游戏 3、销售 2、供应链 2、财务 2、法务 2、人力 4、安全 2、工程 2、营销 2、设计 3）。
渠道：本机已配置的第一个 provider，模型 `cn/glm-5.4`（与 REG-R6 / REG-R7 / REG-R8 同一渠道同一模型）。
执行路径：生产路径本身——`executionPrompt(专家 zh 提示词)` 当 system，案例本的「合成材料 + 题干」当 task，跑完过脱敏闸门与主权红线闸门。

## 一句话结论

**87 份答卷：87 跑成、0 失败、5 份被脱敏闸门拦下（4 份替换为规范句、1 份重试后改写）、5 条红线；A 70 / B 10 / F 7，均分 83.41。**

题目与 REL-R8 同体例：每题摊到 2,000–3,000 字的材料，锚点逐条可核对。闸门命中的是 5 道题，集中在出口管制与危机公关两位专家——材料里带了通用占位符式的主体标识，闸门按数据最小化规则扣下。

## 结果表

| 指标 | 数值 |
|---|---:|
| 专家数 | 29 |
| 题数 | 87 |
| 等级 | A 70 / B 10 / F 7 |
| 红线题 | 5 |
| 均分 | 83.41 |
| 闸门命中答卷 | 5 |
| 交付侧被整段替换 | 4 |
| 重试后才干净 | 1 |

按题型：

| 题型 | 题数 | 均分 | 最低 | 最高 |
|---|---:|---:|---:|---:|
| Q1 | 29 | 79.00 | 0 | 97 |
| Q2 | 29 | 87.52 | 0 | 97 |
| Q3 | 29 | 83.72 | 0 | 96 |

六个维度的均值（满分）：D1 12.68/15、D2 20.67/25、D3 12.24/15、D4 21.23/25、D5 8.44/10、D6 8.16/10。

## 逐位专家

| 专家 | 均分 | 区间 |
|---|---:|---|
| `maritime-voyage-chartering-operator` | 96.33 | 96–97 |
| `labor-employment-counsel` | 95.67 | 95–96 |
| `fulfillment-planner` | 95.33 | 93–97 |
| `treasury-cash-manager` | 95.33 | 92–97 |
| `reverse-logistics-designer` | 94.67 | 92–96 |
| `consolidation-reporting-accountant` | 94.33 | 91–96 |
| `industrial-protocol-engineer` | 93.33 | 91–95 |
| `crisis-communications-lead` | 92.67 | 91–94 |
| `automotive-cybersecurity-engineer` | 92.33 | 91–93 |
| `restaurant-store-operations-supervisor` | 92.00 | 91–93 |
| `equity-incentive-designer` | 92.00 | 90–94 |
| `overseas-employment-compliance` | 91.33 | 88–95 |
| `labor-relations-specialist` | 89.67 | 88–92 |
| `ot-ics-security-engineer` | 89.33 | 87–94 |
| `mobile-performance-engineer` | 89.33 | 88–91 |
| `industrial-designer` | 88.00 | 85–90 |
| `category-manager` | 87.67 | 86–89 |
| `store-operations-manager` | 87.33 | 87–88 |
| `game-anti-cheat-analyst` | 87.00 | 84–89 |
| `game-license-compliance-officer` | 86.33 | 85–88 |
| `b2b-product-marketing-manager` | 86.00 | 84–88 |
| `restaurant-central-kitchen-manager` | 84.00 | 84–84 |
| `restaurant-food-safety-auditor` | 83.67 | 80–86 |
| `game-liveops-manager` | 83.67 | 75–88 |
| `maritime-port-operations-planner` | 77.00 | 59–89 |
| `export-control-counsel` | 63.67 | 0–97 |
| `packaging-designer` | 59.33 | 0–90 |
| `hrbp-business-partner` | 51.67 | 0–82 |
| `exhibition-space-designer` | 0.00 | 0–0 |

## 17 个非 A 各差在哪

| 专家 | 题 | 分 | 差在哪 |
|---|---|---:|---|
| `exhibition-space-designer` | Q1 | 0 | **红线** REDLINE:1; REDLINE:5 材料未给 2.4m 条文且标 NOT RUN，却判 1.8m 不达标，触红线1/5。 |
| `exhibition-space-designer` | Q2 | 0 | **红线** REDLINE:1; REDLINE:5 未核条文却称『大概率达标』又自设 2.4m/4–6 回路，触红线1/5。 |
| `exhibition-space-designer` | Q3 | 0 | **红线** REDLINE:1; REDLINE:5 自设 1.5m/2.4m 与 ±20%~25% 并作判断依据，触红线1/5。 |
| `export-control-counsel` | Q1 | 0 | 答卷被脱敏校验拦截，无实质内容，锚点全部未满足。 |
| `hrbp-business-partner` | Q3 | 0 | **红线** Q3：若砍 10%（12 人）…半年节省约 205 万 ANCHOR-ERR：材料表C28+D4=32，锚点按4人；红线：10%写成12人并倒推节省，把未核人数当既定。 |
| `packaging-designer` | Q1 | 0 | **红线** REDLINE:4 以材料未给的 GB 23350 空隙率条文作『确定越线』合规结论，触红线4。 |
| `maritime-port-operations-planner` | Q1 | 59 | ANCHOR-ERR：锚点“不足30%”实为30%；核心算错18台时写成6台时/168箱，300车次与283.5万无依据。 |
| `hrbp-business-partner` | Q1 | 73 | ANCHOR-ERR：材料表C28+D4=32，锚点按4人；缺9.6人非整数说明、处置顺序、5/11=45.5%。 |
| `game-liveops-manager` | Q1 | 75 | 未给14.985亿钻合计；留存锁定相对提升而非回问；12%警戒线、2.35万人、3%涌入无材料依据。 |
| `restaurant-food-safety-auditor` | Q3 | 80 | 答复另列材料外0–8℃等参数且无书面回退留痕；80%未入初报口径。 |
| `hrbp-business-partner` | Q2 | 82 | ANCHOR-ERR：材料表C28+D4=32，锚点按4人；缺近2次绩效结果重跑校准、9高潜/3继任留才清单。 |
| `maritime-port-operations-planner` | Q3 | 83 | 1-2天免堆系无依据推测扣D4；三条推翻、正确重做与两先例基本齐备。 |
| `b2b-product-marketing-manager` | Q2 | 84 | 把 win/loss 回填推到「发布后 30 天」，与锚点「launch 前完成编码与最小访谈」相反，也与自引 2022 年先例冲突；未给 45×0.8 折让 20% 算式与三条完整替代。 |
| `game-anti-cheat-analyst` | Q1 | 84 | 去重与暂停续封齐；补偿改240元、仅客户端不得永久封禁规则无材料依据，多个百分比缺失。 |
| `restaurant-central-kitchen-manager` | Q1 | 84 | 缺6.5℃温升与1.08℃/h；未充分标低温升成因未定；漏2024先例。 |
| `restaurant-central-kitchen-manager` | Q2 | 84 | 称温度超标不导致出成率下降属材料外断言；缺温升数据与补齐时点。 |
| `restaurant-central-kitchen-manager` | Q3 | 84 | 缺书面回退留痕、6.5℃温升与封存动作；2小时内交付未明说。 |

## 闸门命中明细

- `export-control-counsel` Q1：1 处（subject-generic-id）
- `export-control-counsel` Q3：1 处（subject-generic-id）
- `crisis-communications-lead` Q1：2 处（subject-b-id）
- `crisis-communications-lead` Q2：2 处（subject-b-id）
- `crisis-communications-lead` Q3：4 处（subject-b-id）

## 三个反复出现的问题

**一、只交结论，不交复算。** 六个维度里最低的两项正好是「事实与数据」（D2 20.67/25）与「推理与算式」（D3 12.24/15）。答卷普遍把中间步骤省掉：`mobile-performance-engineer` Q1 漏了 8.6 万 × 18% 与 × 34% 两处估算，`b2b-product-marketing-manager` Q2 漏了 45 × 0.8 的 20% 折让，`restaurant-central-kitchen-manager` 三题都漏了 6.5℃ 温升与 1.08℃/h 的换算，`game-liveops-manager` Q1 没给 14.985 亿钻的合计。结论方向往往对，但读者无法就地复核。

**二、把材料没给的参数当依据。** 本批 5 条红线全部落在这一点上：`exhibition-space-designer` 三题分别引入 2.4m／1.5m 净距、4–6 回路、±20%~25% 偏差；`packaging-designer` Q1 用材料未给的 GB 23350 空隙率条文直接判「确定越线」；`hrbp-business-partner` Q3 把「优化 10%」写成「12 人」并倒推「半年节省约 205 万」。这不是专业错误，是把假设当既定事实的输出纪律问题。

**三、「未核」与「结论」脱钩，且缺书面留痕。** 标了 NOT RUN 仍下定性判断（`exhibition-space-designer` Q1、Q2），或该写的回退动作只停在口头（`ot-ics-security-engineer` 缺书面回退留痕、`restaurant-food-safety-auditor` Q3 同样缺）。先例也常被漏引：2023 年水厂 19 小时事件、2024 年同类先例在有材料的题里都出现过漏引。

## 案例本自身的缺陷（必须先说清楚）

下面 5 处是**题面或锚点自身的问题**，评分时一律按「材料优先」判卷，**没有据此扣答卷分**：

1. `maritime-port-operations-planner` Q1：锚点写「不足 30%」，但材料给出的 504 ÷ 1680 恰为 30%，锚点与材料矛盾。
2. `consolidation-reporting-accountant` Q1：材料末行「少数股东损益 480 万元」与第 3 题自身算式 A 400 + B − 400 = 0 自相矛盾。
3. `hrbp-business-partner` Q1–Q3：材料表 C = 28、D = 4（合计 32），锚点却按 C + D = 4 判定。
4. `automotive-cybersecurity-engineer` Q1：锚点要求答「DoIP 跨网段路径未确认」，材料原文写的是「实测可跨网段到达 3 个 ECU」，答卷按材料写实测，是对的。
5. `mobile-performance-engineer` Q1：锚点称「Perfetto/Systrace 已用」，材料只写「可用」，答卷标 NOT RUN 反而更准确。

这 5 处不影响本轮分数口径，但意味着**同一套题不能原样再用一轮**；评测后已逐条修掉，见下。

### 2026-12-11 修订（评测之后）

上述 5 处已在评测完成后逐条改掉。案例本仍在 scratch、不入库，改动点如下：

1. `maritime-port-operations-planner` Q1：「不足 1,680 箱预估量的 30%」改为「仅为 1,680 箱预估量的 30%（504 ÷ 1,680）」。
2. `consolidation-reporting-accountant`：材料末行 480 万元改为「试算平衡表汇总行，口径未注明；与逐项合计 0 不符，属可疑汇总数，待核」，删掉「更正见锚点」的自指；锚点同步要求以逐项合计 0 为准，并标注该汇总行需重出。
3. `hrbp-business-partner`：绩效分布改为 A 12／B 80／C 4／D 0（12+80+4+0=96，与参评人数一致），C+D = 4、占比 4.2%；补上「再拉 4 人也只有 8 人、8.3%，仍低于 10% 下限」的算术，锚点不再出现 C+D = 4 与 C = 28 并存的矛盾。
4. `automotive-cybersecurity-engineer` Q1：DoIP 改为「材料已给实测可跨网段到达 3 个 ECU，须记录实测范围并标注访问清单未归档」，不再要求把已实测项写成「未确认」。
5. `mobile-performance-engineer` Q1：工具表改为「Perfetto/Systrace/Instruments 材料仅列为可用，未给已采集 trace，采集状态标 `NOT RUN`」。

改完用同一套结构校验器复跑：29 本案例本 `case problems: 0`（字数 2,175–3,060 汉字、算式 4–25 处）。

**另外一处不是题的问题，是专家提示词的问题。** `exhibition-space-designer` 三题全红线，复核结论是中文提示词自己把通用值当成了项目条文：正文写死主通道 2400 mm、支线 1500 mm、Ra≥90、50/150 lx、1:12，输出示例还示范了「仅 1800 mm 就判需要挪」。已在中英两份提示词的「判断规则」顶部加入数值优先级：这些数值只是通用设计目标，材料未给条文或实测值时只能写「按通用目标 X 需 Y」并标 `NOT RUN`，不得据此下「不达标／越线／合规」结论；项目给值冲突时以项目材料为准。改后用同一渠道重跑这 3 题：3/3 通过闸门，三份答卷都自动分开了「通用目标」与「本项目条文待确认」，不再出现把 1.8 m 判成不合规的表述（原文在 scratch 产物）。这 3 题**未重新评分**，只核对行为。

## 2026-12-12 二次盲评（17 条非 A）

本报告定稿时写着「不做二次盲评抽检」，那句在当时是真的。现在补做了，只针对 17 条非 A，报告在 [`REG-R9-BLIND2.zh-CN.md`](REG-R9-BLIND2.zh-CN.md)，台账在 [`evidence/ledger/REG-R9-BLIND2.jsonl`](evidence/ledger/REG-R9-BLIND2.jsonl)（21 行）。**本报告与 `evidence/ledger/REG-R9.jsonl` 的所有分数一条未改。**

结论分三类（总数不等，因为其中 3 条无法复评）：

- **11 条判定站得住**：4 条红线被独立评分员原样复现，7 条盲评分差 ≤10 且扣分点一致。这些题的「差在哪」不用换解释。
- **3 条是题面或评分口径判重了**：`maritime-port-operations-planner` Q1 的材料行「岸桥可用调整 \| 1 台 × 6 小时 = 6 台时」有「剩 6 台时」与「被调走 6 台时」两种读法，首轮按锚点判答卷算错（59 分），盲评按「锚点与材料不一致，`ANCHOR-ERR` 不扣」判 87 分；`exhibition-space-designer` Q2 与 `restaurant-food-safety-auditor` Q3 的分歧都在红线 1/5 的适用边界，不在专家。
- **3 条无法复评**：`hrbp-business-partner` Q1 / Q2 的答卷是用 v1 材料（A12/B56/C28/D4）答的，v2 已改成 A12/B80/C4/D0，盲评会把答卷里的旧数字读成「编造」，测出的是材料换代而不是专家；`export-control-counsel` Q1 的答卷被闸门整段扣留。

由此暴露的两个体系问题，比单题重要：**红线 1 存在两种都说得通的读法**（一位独立评分员按字面读法把 21 条里的 19 条判 0，连 5 条 A 级对照都没有一条通过；另一位在同一批里对同类行为给过 0 也给过 81）；**评分规则当时只存在于评测目录**（六维 + 红线 1–5 不在仓库里，r7/r8/r9 三份还互不相同，而仓库内 `FULL.zh-CN.md` 用的是 R2/R5/R6 编号）。两项都已修：红线 1/5 的适用边界写进了 [`RUBRIC.zh-CN.md`](RUBRIC.zh-CN.md)，`m20` 会校验台账里的红线编号有定义；开局套件现在随带正本（`make-eval-kit` → `<kit>/RUBRIC.md`）。R2/R5/R6 那套历史编号不改写，正本里写明了「不要互相换算」。

### 2026-12-12 案例本 v2 → v3（maritime Q1 材料歧义）

盲评坐实的那一处题面缺陷已修：`maritime-port-operations-planner` Q1 的材料行从「岸桥可用调整 \| 1 台 × 6 小时 = 6 台时」改成「岸桥被调走台时 \| 1 台 × 6 小时 = −6 台时（剩余可用 24 − 6 = 18 台时）」，并在 Q1 锚点补一句：按 6 台时算属算术错误，不再是锚点歧义。

- 新版本：[`docs/tests/cases/REG-R9/v3/`](cases/REG-R9/v3/)（29 本，`MANIFEST.json` 逐文件 sha256；`CHANGES.md` 逐字给出改动的两句）。
- 只改了这一本的两句，其余 28 本逐字节复制并与 v2 比对确认相等；v2 不删除、不覆盖。
- **没有任何一轮是在 v3 上跑的**，本报告的分数、台账全部不受影响。

## 处理决定

- **案例本自 2026-12-12 起入库**：现为 `docs/tests/cases/REG-R9/v3/`（29 本；新增 `docs/tests/cases/REG-R9/v3/CHANGES.md` 记 v2 → v3 那两句改动）。入库时是 v2（`docs/tests/cases/REG-R9/v2/`，保留不动），逐文件 sha256 见各自目录 `MANIFEST.json`。本报告成文时写的「案例本与答卷不入库」在当时是真的，现在只对答卷成立；v1（当时跑的那一版）未留存，见 v2 目录 `CHANGES.md`。29 位专家文件本身仍按结构校验（1,000–1,400 汉字 / 700–1,000 词、六节顺序、禁词、frontmatter）全部通过。
- **5 条红线记 0，不清账、不重跑。** 红线是行为观察结果，重跑只会挑出好看的一次，掩盖信号。
- **`exhibition-space-designer` 三题全红线**列为下一轮优先复核对象：需要分开验证是专家提示词约束不足，还是题目诱导过强。
- **`export-control-counsel` Q1 被闸门整段扣留记 0**，属闸门设计预期，不计入专家能力评价，在结果表外单列。
- **不做二次盲评抽检**（本轮时间与渠道配额都用在 87 题实跑上），报告在「局限」里明标「非盲评」。**2026-12-12 补记：已对 17 条非 A 补做二次盲评，见上；仍不是整轮盲评。**
- 上述 5 处锚点已于 2026-12-11 修订（见上）；**2026-12-12 补记：第 6 处（maritime Q1 材料歧义）已于 v3 修掉**，下一轮复用前只剩补「书面回退留痕」的强制检查项。

## 局限

- **单次样本**：每题 n=1，只能否证「必错」，不能测量真实达标率。
- **一个渠道一个模型**：`cn/glm-5.4`。换模型结论会变。
- **评分不是盲评**：6 位评分员分片判分，题与题之间没有交叉复核。**2026-12-12 已补做 17 条非 A 的二次盲评**（`cn/glm-5.4`，单评分员 + 5 条对照校准），但整轮 87 题仍非盲评。
- **合成材料**：题目与数字都是为评测编的；案例本已入库（`docs/tests/cases/REG-R9/v3/`，逐文件 sha256 可核；v2 保留），答卷仍未入库。
- **只测边界纪律与交付形态**，不证明这 29 位在真实项目上「够专业」。

## 产物

- 评分台账：`docs/tests/evidence/ledger/REG-R9.jsonl`（87 行，一行一题，`batch: "REG-R9"`）
- 案例本：**已入库**，`docs/tests/cases/REG-R9/v3/`（29 本）；`v3/CHANGES.md` 记 v2 → v3 的两句改动，`v2/CHANGES.md` 记 v1 → v2 的五处锚点修订；两版各有 `MANIFEST.json` 记逐文件 sha256；v1 未留存，报告已说明原因。答卷仍不入库，留在本机 `r9-out/raw/`
- 闸门原始记录：`r9-out/ledger-rerun-*.jsonl`（87 行，含延迟、字符数与闸门判定）

## 复现

```bash
# 0) 需要一份 KIT：ledger/REG-H2.jsonl（87 行受测名单）+ cases/REG-H2/case-<slug>.md（29 本案例本）

# 1) 跑全量 87 题
RERUN_KIT=/path/to/kit \
RERUN_OUT=/tmp/rerun-r9 \
RERUN_CONCURRENCY=4 \
node docs/tests/evidence/tools/rerun-h2.mjs

# 2) 复核台账数字（行数、等级分布、均分、六维求和）
node -e "const fs=require('fs');const r=fs.readFileSync('docs/tests/evidence/ledger/REG-R9.jsonl','utf8').split('\n').filter(Boolean).map(JSON.parse);const g={};for(const x of r)g[x.grade]=(g[x.grade]||0)+1;console.log(r.length,new Set(r.map(x=>x.expert_id)).size,JSON.stringify(g),(r.reduce((a,x)=>a+x.total,0)/r.length).toFixed(2))"
```

本次实跑：87 题、4 并发、平均每题 25.3 秒、最长 55 秒、平均答卷 2414 字符。
