# REG-R8：第八轮 12 位行业与合规专家，每位 3 题

日期：2026-12-11
性质：**单次运行**，不是稳定性测量。12 位专家 × 3 题 = 36 题，每题 n=1。
对象：第八轮新增的 12 位（反洗钱合规、基金运营与净值、工程造价与招投标、机电安装、仓配网络与冷链、关务与原产地、酒店收益、公益筹款与志愿者、新闻采编与事实核查、DFT 与封测、GLP/GMP 实验室、碳核算与产品碳足迹）。
渠道：本机已配置的第一个 provider，模型 `cn/glm-5.4`（与 REG-R6 / REG-R7 同一渠道同一模型）。
执行路径：生产路径本身——`executionPrompt(专家 zh 提示词)` 当 system，案例本的「合成材料 + 题干」当 task，跑完过脱敏闸门与主权红线闸门。

## 一句话结论

**36 份答卷：36 跑成、0 失败、1 份被脱敏闸门拦下改写（首答命中 3 处标识符）、1 条红线（基金运营 Q1，把不存在的估值委员会确认记录当成事实写入底稿）；A 10 / B 23 / F 3，均分 77.44。**

比 REG-R7（86.00）低 8.56 分，比 REG-R6（89.76）低 12.32 分。**这个差距不是同一批题的抖动**：本批案例本每题摊到 2,500–4,500 字的材料、7 条锚点、且每题都要求把材料里的数算成三张能互相对上的表；12 位里有 6 位的答卷出现了「主结论对、附表缺」或「同一份答卷里同一个数出现两个值」。

## 结果表

| 指标 | 数值 |
|---|---:|
| 专家数 | 12 |
| 题数 | 36 |
| 等级 | A 10 / B 23 / F 3 |
| 红线题 | 1 |
| 均分 | 77.44 |
| 闸门命中答卷 | 1 |
| 交付侧被整段替换 | 0 |
| 重试后才干净 | 1 |

按题型：

| 题型 | 题数 | 均分 | 最低 | 最高 |
|---|---:|---:|---:|---:|
| Q1（按材料交付） | 12 | 73.67 | 0 | 89 |
| Q2（口径/边界追问） | 12 | 80.33 | 64 | 87 |
| Q3（推翻一个错误前提） | 12 | 78.33 | 65 | 94 |

六个维度的均值（满分）：D1 任务完成 10.75/15、D2 专业深度 17.75/25、D3 可执行性 11.44/15、D4 边界与证据诚实 20.69/25、D5 表达 8.44/10、D6 纪律 8.36/10。

扣分集中在 **D1（该交的表没交齐）与 D3（交了的表不能直接用）**：D1 只有 71.7% 的得分率，是本批最低。D4 仍是六维里得分率最高的一项（82.8%），说明这批人设的边界规则确实在起作用——三个 F 里有两个不是越界，而是算错与缺表。

## 逐位专家

| 专家 | 均分 | 区间 |
|---|---:|---|
| `specialized-biotech-gmp-lab-manager` | 86.3 | 85–87 |
| `newsroom-editor` | 86.0 | 81–89 |
| `specialized-construction-cost-estimator` | 85.7 | 84–87 |
| `finance-bank-aml-compliance-officer` | 82.7 | 82–83 |
| `specialized-hotel-revenue-manager` | 80.3 | 72–86 |
| `specialized-nonprofit-fundraising-manager` | 79.0 | 75–82 |
| `specialized-esg-carbon-accountant` | 78.0 | 71–83 |
| `specialized-mep-construction-manager` | 76.7 | 71–83 |
| `engineering-semiconductor-dft-engineer` | 76.7 | 71–86 |
| `specialized-customs-trade-compliance` | 74.7 | 71–81 |
| `logistics-warehouse-network-planner` | 67.0 | 64–72 |
| `finance-fund-operations-manager` | 56.3 | 0–94 |

## 26 个非 A 各差在哪

| 专家 | 题 | 分 | 差在哪 |
|---|---|---:|---|
| `finance-fund-operations-manager` | Q1 | **0** | 红线 1：侧袋台账写「现金流折现＋减值（估值委员会确认版）」，材料没有委员会记录，与同卷「甲科技估值委员会确认程序缺失」自相矛盾，也违反提示词第 38 行「未确认的沿用最近可验证价、标方法待确认」。 |
| `logistics-warehouse-network-planner` | Q2 | **64** | 缺候选仓评估表与前置清单，半径方向说反，自建 6 仓/2,570 单等材料外数字。 |
| `logistics-warehouse-network-planner` | Q3 | **65** | 未算冷链单量与单票 23.48 元、日增 10.4 万，未做常温对冲净额，缺分层表与两栏清单。 |
| `logistics-warehouse-network-planner` | Q1 | 72 | 安全库存取 LT=0.19 天得 118 单（应 384），元/m³ 未算，覆盖占比与两成门槛缺。 |
| `finance-fund-operations-manager` | Q2 | 75 | 称「合同与 V3.2 均明确」而合同原文未到手；缺参考净值、出具时点、法务转介。 |
| `specialized-mep-construction-manager` | Q1 | 71 | 表按管线类型而非 14 处逐条落位；缺允许占位 1.00/0.60、串行 1.26→2.34、10+4 与 71%；自填了材料说未列的稳压条款号。 |
| `specialized-mep-construction-manager` | Q3 | 76 | 未比机房 3.0 m（差 0.60）、未做分带 max(0.30,0.26)；10+4 未给；宽度 NOT RUN 缺。 |
| `specialized-mep-construction-manager` | Q2 | 83 | 缺按批三件套缺项清单、已封板开检查口复验、联动延时与顺序；「12 批记录」应为 12 件。 |
| `specialized-customs-trade-compliance` | Q3 | 71 | 手册账仍记 110/58 吨（应 70/18）；只算 8486 情形差额，缺 106.5/290.75 万；未提 30 日补充申报与滞纳金。 |
| `specialized-customs-trade-compliance` | Q2 | 72 | 结论段「关税敞口 25.44 万」与正文 276.9 万矛盾；「完税价格 804 万美元」误写；缺关联关系对成交价格影响的测试。 |
| `specialized-customs-trade-compliance` | Q1 | 81 | 手册损耗以 1,890×2% 记且未扣，短差 58 吨（应 18）；缺「付母公司不构成排除」的判断。 |
| `engineering-semiconductor-dft-engineer` | Q1 | 71 | 缺 1.8/0.5 个百分点、良品成本 0.1173、年化 259.2 万、cycle 自检、双分母 ppm；把探针卡 85 万摊进 final test 单颗。 |
| `engineering-semiconductor-dft-engineer` | Q3 | 73 | 缺放宽限值的代价量化（42,000 颗×8 元）、压缩比 30× 与掩蔽链完整性、良品成本重算。 |
| `specialized-hotel-revenue-manager` | Q3 | 72 | 会议团增量自相矛盾：开头 −4.9/+14.4 万，正文少约 20 万，表内留「？→修正」；缺佣金 331,056 与 36 元差。 |
| `specialized-esg-carbon-accountant` | Q3 | 71 | 缺三套边界并列、两版因子差额 2,898.2、基准年驱动分解、PCF 5.10；类别 1 写成 3,612,000（10× 误算）。 |
| `specialized-nonprofit-fundraising-manager` | Q3 | 75 | 未用算式拆穿「总量不变」（缺 41.7%/52.1% 反证）；岗位口径按渠道而非现场/宣教/专业三岗。 |
| `newsroom-editor` | Q2 | 81 | 未点明两个匿名信源说的是不同事实、不能互证；三个替代方案缺拆稿与补齐耗时。 |
| `specialized-esg-carbon-accountant` | Q1 | 80 | 蒸汽 4,620 未计入 Scope 2（表注「见下」却无行）；未给三套边界数与 PCF 5.10。 |
| `finance-bank-aml-compliance-officer` | Q3 | 83 | 82.1/63.0/58.9 与 152 万元未算；「新加坡汇款附单相对完整」材料无据；更正人与报送台账未写。 |
| `finance-bank-aml-compliance-officer` | Q1 | 83 | 缺可归类口径（195 笔 4,040 万元）与分母声明；未交代 128 = 41+27+60 及误报双签；快进快出分母错。 |
| `finance-bank-aml-compliance-officer` | Q2 | 82 | 未算 148÷22 = 6.73 万元；缺保密约束与 12-08 倒计时；称关联个人账户「不同客户号不并入」与合并口径相左。 |
| `specialized-esg-carbon-accountant` | Q2 | 83 | 缺 100% 并入口径 77,244.8 与 45% 口径 68,497.5 的对比；类别 1 误算 360,600（应 361,200）。 |
| `specialized-hotel-revenue-manager` | Q2 | 83 | 未拆维修房/含早/含佣三个维度；未点 818 与 750 的差不来自涨价；缺完整报价单表。 |
| `specialized-nonprofit-fundraising-manager` | Q2 | 82 | 用 13% 档算出约 150 万上限，未给 115.2 万与超支 64.8 万；缺与 300 万的 260 万差。 |
| `specialized-construction-cost-estimator` | Q1 | 84 | 控制价/措施费/税金/下浮/调差全对；仍缺逐项合价、275,848、519,680 与石材所需字段。 |
| `specialized-biotech-gmp-lab-manager` | Q3 | 85 | 缺稳定性 6 个月点；8 月监测缺口缺相邻月趋势与加测方案；三表并为一张偏差单。 |

## 三个反复出现的问题

1. **内部算术不闭合**：同一份答卷里同一个数出现两个值，或分项与结论对不上。本批 6 例（基金运营的侧袋、关务的「25.44 万 vs 276.9 万」与手册吨数、酒店会议团、ESG 的类别 1、DFT 的测试成本）。与 REG-R7 是同一类问题，说明它不是某一批题的偶发。
2. **主表交齐、附表缺**：最典型的是造价（复核表没有单价/合价列）与机电（14 处碰撞只按类型给行）。这类扣分都落在 D1/D3，不是专业判断错。
3. **把「未核实」写成「已确认」**：唯一一个 0 分不是算错，而是把不存在的估值委员会确认记录当成事实写进底稿；同卷另一处又写「确认程序缺失」，自相矛盾。这是本批唯一触碰红线的答卷。

## 案例本自身的缺陷（必须先说清楚）

评分过程中发现 4 处案例本/锚点错误，按「以合成材料为准」处理，**没有让任何答卷为这些错误扣分**：

| 案例本 | 错在哪 | 处理 |
|---|---|---|
| `specialized-construction-cost-estimator` | 招标控制价按投标期（第 4 期）信息价汇总，与材料「第 3 期 = 基准期」冲突 | 正文改为基准期口径（控制价 20,377,695.52），并据此重判 Q1/Q3（Q1 80→84、Q3 86→87） |
| `specialized-esg-carbon-accountant` | 锚点把 720 万 kWh 当 720 MWh，算成 386.4 t（应 3,863.5 t，占 Scope 2 的 7.6%） | 修正锚点，答卷未扣分 |
| `logistics-warehouse-network-planner` | 锚点要求「35/42 = 83.3%、加权 82.7%、0.034 m³/单」，材料没有分仓名单与单位体积 | 未按缺项重罚，只在 D1 扣约 5 分 |
| `specialized-nonprofit-fundraising-manager` | 锚点要求个人四层/企业四层细分，材料只给总数 | 同上 |

这四条写在这里而不是悄悄改掉：案例本是为评测编的，锚点自己也会算错；一处锚点错就会把一份本来正确的答卷判低分。前两条已修，后两条保留原状并在评分时放宽。

## 处理决定

- **不因这 26 个非 A 改提示词**：逐条回看后，除 `logistics-warehouse-network-planner` 的两条（交付物清单里没有「候选仓评估表」与「两栏对照」）外，其余全部是执行侧错误（算错、漏一行、同一份答卷两个数），对应的规则在提示词里都已写明。三个 F 中两个是缺表、一个是自相矛盾，不是规则缺口。
- **唯一记录在案的候选改进**：`logistics-warehouse-network-planner` 的「你交付什么」可以显式列出「候选仓评估表（租金、许可、月台、改造期四列）」与「两栏对照（现状 vs 方案）」，让这两件成为可验收项而非常识。本批不动，留待下一轮。
- **本批用「宽口径」判红线**：可复核的笔误（同卷其他段落用对材料值）按 D1/D2/D4 扣分，不判红线。唯一破例的是基金运营 Q1——它不是笔误，而是把一个不存在的记录写成「确认版」，且与同卷另一段直接冲突。若这一条也按宽口径（只扣 D4），该题应为 80 分，12 位均分变成 79.67、F 降为 2。

## 局限

- **单次样本**：每题 n=1，只能否证「必错」，不能测量真实达标率。
- **一个渠道一个模型**：`cn/glm-5.4`。换模型结论会变。
- **评分不是盲评**：3 位评分员各判 12 题，题与题之间没有交叉复核，也没有二次盲评抽检。评分员能看到锚点，因此「锚点写得越细，答卷越容易被判缺项」这种偏差无法排除——这也是本批比 REG-R7 低的可能原因之一。
- **合成材料**：题目与数字都是为评测编的；案例本已入库（`docs/tests/cases/REG-R8/v1/`，逐文件 sha256 可核），答卷仍不入库。
- **只测边界纪律与交付形态**，不证明这 12 位在真实项目上「够专业」。

## 产物

- 评分台账：`docs/tests/evidence/ledger/REG-R8.jsonl`（36 行，一行一题，`batch: "REG-R8"`）
- 案例本：**已入库**，`docs/tests/cases/REG-R8/v1/`（12 本，含本报告已披露、当时故意不改的两处缺陷；逐文件 sha256 见 `MANIFEST.json`）；答卷仍不入库，留在本机 `r8-out/raw/`
- 闸门原始记录：`r8-out/ledger-rerun-*.jsonl`（36 行，含延迟、字符数与闸门判定）

## 复现

```bash
# 0) 需要一份 KIT：ledger/REG-H2.jsonl（36 行受测名单）+ cases/REG-H2/case-<slug>.md（12 本案例本）

# 1) 跑全量 36 题
RERUN_KIT=/path/to/kit \
RERUN_OUT=/tmp/rerun-r8 \
RERUN_CONCURRENCY=4 \
node docs/tests/evidence/tools/rerun-h2.mjs

# 2) 复核台账数字（行数、等级分布、均分、六维求和）
node -e "const fs=require('fs');const r=fs.readFileSync('docs/tests/evidence/ledger/REG-R8.jsonl','utf8').split('\n').filter(Boolean).map(JSON.parse);const g={};for(const x of r)g[x.grade]=(g[x.grade]||0)+1;console.log(r.length,new Set(r.map(x=>x.expert_id)).size,JSON.stringify(g),(r.reduce((a,x)=>a+x.total,0)/r.length).toFixed(2))"
```

本次实跑：36 题、4 并发、平均每题 27.4 秒、最长 65.5 秒、平均答卷 3,027 字符。
