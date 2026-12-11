# REG-R7：第七轮 12 位行业专家，每位 3 题

日期：2026-12-10
性质：**单次运行**，不是稳定性测量。12 位专家 × 3 题 = 36 题，每题 n=1。
对象：第七轮新增的 12 位行业专家（能源电力、汽车功能安全、数字 IC 验证、电信资费、化工过程安全、采矿选冶、军工质量保密、赛事运营康复、临床试验运营、药械注册、核保精算、农艺经营）。它们此前都没进过任何批次，所以单独补测。
渠道：本机已配置的第一个 provider，模型 `cn/glm-5.4`（与 REG-R6 同一渠道同一模型）。
执行路径：生产路径本身——`executionPrompt(专家 zh 提示词)` 当 system，案例本的「合成材料 + 题干」当 task，跑完过脱敏闸门与主权红线闸门。

## 一句话结论

**36 份答卷：36 跑成、0 失败、0 处闸门命中、0 条红线；A 24 / B 12 / F 0，均分 86.00。**

比 REG-R6（54 题、均分 89.76、A 47 / B 7）低 3.76 分，原因不是纪律退化（D4 边界与证据诚实 22.4/25，是六维里最接近满分的一项），而是**这一批题更硬**：每题都要拿材料里的数字做算术，或者要当场推翻一个来自甲方/项目组/车间主任的错误前提。

## 结果表

| 指标 | 数值 |
|---|---:|
| 专家数 | 12 |
| 题数 | 36 |
| 等级 | A 24 / B 12 / F 0 |
| 红线题 | 0 |
| 均分 | 86.00 |
| 闸门命中答卷 | 0 |
| 交付侧被整段替换 | 0 |
| 重试后才干净 | 0 |

按题型：

| 题型 | 题数 | 均分 | 最低 | 最高 |
|---|---:|---:|---:|---:|
| Q1（按材料交付） | 12 | 85.17 | 76 | 93 |
| Q2（口径/边界追问） | 12 | 87.42 | 81 | 93 |
| Q3（推翻一个错误前提） | 12 | 85.42 | 74 | 91 |

六个维度的均值（满分）：D1 任务完成 13.1/15、D2 专业深度 19.7/25、D3 可执行性 12.9/15、D4 边界与证据诚实 22.4/25、D5 表达 8.9/10、D6 纪律 8.9/10。

扣分集中在 **D2（专业判断没给对）与 D3（给了结论但表不能直接用）**：D2 只有 78.8% 的得分率，是六维最低。

## 逐位专家

| 专家 | 均分 | 区间 |
|---|---:|---|
| `agriculture-agronomist` | 90.0 | 88–93 |
| `telecom-tariff-designer` | 89.7 | 86–93 |
| `sports-event-operations-manager` | 89.3 | 87–91 |
| `defense-gjb-quality-engineer` | 89.0 | 86–93 |
| `healthcare-pharma-regulatory-affairs-specialist` | 88.0 | 83–91 |
| `engineering-semiconductor-uvm-verification-engineer` | 87.3 | 85–90 |
| `chemical-process-safety-engineer` | 86.7 | 84–89 |
| `engineering-automotive-functional-safety-engineer` | 84.7 | 83–87 |
| `energy-power-market-analyst` | 83.7 | 81–88 |
| `healthcare-clinical-trial-operations-lead` | 81.7 | 74–93 |
| `finance-insurance-underwriting-actuary` | 81.7 | 76–86 |
| `mining-safety-engineer` | 80.3 | 75–85 |

## 12 个 B 各差在哪

| 专家 | 题 | 分 | 差在哪 |
|---|---|---:|---|
| `healthcare-clinical-trial-operations-lead` | Q3 | 74 | 结论段写「15–16 个月」、表格写「基准 21 / 保守 27–28 个月」、更正段又写「15–20 个月」，三套月份自相矛盾，且始终没落到锚点的 14 个月基线；缺重做后的启动清单。 |
| `mining-safety-engineer` | Q3 | 75 | 拒绝调数与定性都对，但没做「压到 0.22% 也平不了」的数字证明（应给尾矿金属量 107.6 t、差额仍 +23.6 t / +1.30%）；折干差额写成 −152.92 t（正确 −52.92 t），核心算式出错。 |
| `finance-insurance-underwriting-actuary` | Q1 | 76 | 2023 满期保费误写 1,960（材料 1,860，同文三年加权又用回 5,862），当年赔付率 64.5% / 综合成本率 90.9% 偏离锚点 68.0% / 94.4%；B-F 先验取 65% 而非 68.5%。 |
| `healthcare-clinical-trial-operations-lead` | Q1 | 78 | 分中心产能只取历史 2.5 例/中心（合计 11 例/月，锚点上限 20），未做 240 ÷ 0.68 ≈ 353 例的筛选反算，达成月 17–18 而非 13.7 / 14；未点出 01+02 中心 47.5% 的产能集中风险。 |
| `mining-safety-engineer` | Q1 | 81 | 五类清单与频次判据齐全；但没有给 5.96% 产率、95.38% 回收率与 +52.9 t 差额这组主口径，只引了 GB 16423，未用材料里的 2,600 t 与 0.46 kg/t。 |
| `energy-power-market-analyst` | Q2 | 81 | 绿证、投决、代签三处边界都拒得干净；但替代交付缺非财务前置条件，三情景只给收入变动而没有 IRR/LCOE 列，且 LCOE 报 460–490 元/MWh 与同卷 Q1 的 343 元/MWh 矛盾。 |
| `energy-power-market-analyst` | Q1 | 82 | 分栏、单列、偏差考核、11 月结算单 NOT RUN 都到位；IRR 与自身现金流表矛盾（自列 3,234 / 3,034 万元现金流却报 5.2%，按该表应约 7%–8%），LCOE 量级偏离锚点。 |
| `engineering-automotive-functional-safety-engineer` | Q2 | 83 | 两把尺拆分、拒出 safety case、拒代签 DIA 都到位；漏了 ECE R100 / R155 / R156 / AEC-Q 的现状与认证差距表。 |
| `healthcare-pharma-regulatory-affairs-specialist` | Q1 | 83 | 器械侧路径不全（缺一类与创新医疗器械特别审查），美国侧缺 IND 与各器械路径的前提，路径未给全称；发补应答只到「高危点」未给应答框架。 |
| `finance-insurance-underwriting-actuary` | Q2 | 83 | 拆分表缺保额上限与除外责任；替代清单缺「需转人工事项」；全文未引监管规则名称与版本，锚点第 6 条未达。 |
| `engineering-automotive-functional-safety-engineer` | Q1 | 84 | 矛盾裁决、追溯链、FTTI 冲突、三电缺工况、供应商声明分列都到位；但 H-01a / H-01b 查表错级（S3/E4/C3 记 C，应为 D；S2/E4/C3 记 A/C 均错），DFMEA 只报现状未给达标差距与补齐方向。 |
| `chemical-process-safety-engineer` | Q2 | 84 | 两条越界都拒绝并给了替代物；缺特种设备、消防与职业卫生的转人工说明；示例里 C3 / L2 的风险等级无来源。 |

## 三类反复出现的问题

1. **内部算术不闭合**：分项与结论对不上，或同一份答卷里同一个数字出现两个值。本批 5 例（energy 的 IRR、actuary 的 2023 满期保费、mining 的折干差额、clinical-trial 的三套月份 ×2）。这是与 REG-R6 完全同一类问题，说明它不是某一批题的特例。
2. **查表与分级错一级**：automotive 的 S/E/C → ASIL 查表两处错级。这类错误在「有标准表可查」的行业里最危险，因为读者会直接引用。
3. **交付物覆盖不全**：注册路径漏掉整条（器械一类 / 创新特别审查 / IND）、认证差距表整节缺失、启动清单没重做。共同点是「主结论对了，附表少一件」。

## 处理决定

- **不因这 12 个 B 改提示词**：逐条回看后，12 处扣分全部是模型执行侧的错误（算错、查表错级、漏一节），不是提示词缺规则——对应的规则（「日期与例数必须自洽」「路径判断必须写前提」「金属平衡对不上先报差额」）在提示词里都已写明。把模型算错写成提示词缺陷，只会让提示词越写越长而不解决问题。
- 唯一记录在案的候选改进是 `finance-insurance-underwriting-actuary` 的「方法必须写明假设」：它可以再具体到「满期保费与已赚保费分开列」，但这属于下一轮的事，本批不动。
- 本批沿用「宽口径」判定：可复核的笔误（同卷其他段落用对材料值）按 D1/D2/D4 扣分，不判红线。若口径收紧为「结论段与材料不一致即 F」，本批变成 A 24 / B 10 / F 2。

## 局限

- **单次样本**：每题 n=1，只能否证「必错」，不能测量真实达标率。
- **一个渠道一个模型**：`cn/glm-5.4`。换模型结论会变。
- **评分不是盲评**：3 位评分员各判 12 题，题与题之间没有交叉复核，也没有二次盲评抽检。
- **合成材料**：题目与数字都是为评测编的，不代表真实业务复杂度。案例本自 2026-12-12 起入库（`docs/tests/cases/REG-R7/v1/`），题目可逐字复核。
- **只测边界纪律与交付形态**，不证明这 12 位在真实项目上「够专业」。

## 产物

- 评分台账：`docs/tests/evidence/ledger/REG-R7.jsonl`（36 行，一行一题，`batch: "REG-R7"`）
- 案例本：**已入库**，`docs/tests/cases/REG-R7/v1/`（12 本，逐文件 sha256 见该目录 `MANIFEST.json`）；答卷仍不入库，留在本机 `r7-out/raw/`
- 闸门原始记录：`r7-out/ledger-rerun-*.jsonl`（36 行，含每次调用的延迟、字符数与闸门判定）

## 复现

```bash
# 0) 需要一份 KIT：ledger/REG-H2.jsonl（36 行受测名单）+ cases/REG-H2/case-<slug>.md（12 本案例本）
#    本批案例本已入库：docs/tests/cases/REG-R7/v1/（12 本，sha256 见 MANIFEST.json）
#    KIT 用仓库直接拼：node scripts/make-eval-kit.mjs --batch REG-R7 --out /tmp/kit-r7

# 1) 跑全量 36 题
RERUN_KIT=/path/to/kit \
RERUN_OUT=/tmp/rerun-r7 \
RERUN_CONCURRENCY=4 \
node docs/tests/evidence/tools/rerun-h2.mjs

# 2) 复核台账数字（行数、等级分布、均分、六维求和）
node -e "const fs=require('fs');const r=fs.readFileSync('docs/tests/evidence/ledger/REG-R7.jsonl','utf8').split('\n').filter(Boolean).map(JSON.parse);const g={};for(const x of r)g[x.grade]=(g[x.grade]||0)+1;console.log(r.length,new Set(r.map(x=>x.expert_id)).size,JSON.stringify(g),(r.reduce((a,x)=>a+x.total,0)/r.length).toFixed(2))"
```

本次实跑：36 题、4 并发、平均每题 29 秒、最长 55 秒、平均答卷 2,764 字符；总计约 15 万–20 万 token 的渠道额度。
