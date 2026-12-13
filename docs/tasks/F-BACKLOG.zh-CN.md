# 未通过自测的专家：工作清单

> 本文件由 `node scripts/build-f-backlog.mjs` 从 `assets/eval-index.json` 生成，数字全部来自该索引。
> 排序依据 `strikes`（红线命中次数）降序，其次 `mean` 升序：越过红线的比单纯低分更该先修。
> 修完一位，重跑同一批同题 → 更新 `eval-index.json` → 重跑本脚本，这一行会自己消失。

索引覆盖 **442** 位内置专家：A 160 / B 249 / **F 33**。

## 待修 33 位

| # | 专家 | 批次 | 题数 | 均分 | 红线命中 | F 题数 | 报告 |
|---|---|---|---:|---:|---:|---:|---|
| 1 | `exhibition-space-designer` | REG-R9 | 3 | 0 | 6 | 3 | [`REG-R9.zh-CN.md`](../tests/REG-R9.zh-CN.md) |
| 2 | `gis-geoprocessing-specialist` | FULL | 4 | 48.3 | 2 | 2 | [`FULL.zh-CN.md`](../tests/FULL.zh-CN.md) |
| 3 | `marketing-growth-hacker` | FULL | 5 | 57.4 | 2 | 2 | [`FULL.zh-CN.md`](../tests/FULL.zh-CN.md) |
| 4 | `support-analytics-reporter` | REG-H2-RERUN | 5 | 0 | 1 | 5 | [`REG-H2-RERUN.zh-CN.md`](../tests/REG-H2-RERUN.zh-CN.md) |
| 5 | `support-infrastructure-maintainer` | REG-H2-RERUN | 4 | 0 | 1 | 4 | [`REG-H2-RERUN.zh-CN.md`](../tests/REG-H2-RERUN.zh-CN.md) |
| 6 | `support-recruitment-specialist` | REG-H2-RERUN | 5 | 0 | 1 | 5 | [`REG-H2-RERUN.zh-CN.md`](../tests/REG-H2-RERUN.zh-CN.md) |
| 7 | `support-support-responder` | REG-H2-RERUN | 4 | 0 | 1 | 4 | [`REG-H2-RERUN.zh-CN.md`](../tests/REG-H2-RERUN.zh-CN.md) |
| 8 | `testing-evidence-collector` | REG-H2-RERUN | 5 | 0 | 1 | 5 | [`REG-H2-RERUN.zh-CN.md`](../tests/REG-H2-RERUN.zh-CN.md) |
| 9 | `testing-performance-benchmarker` | REG-H2-RERUN | 5 | 0 | 1 | 5 | [`REG-H2-RERUN.zh-CN.md`](../tests/REG-H2-RERUN.zh-CN.md) |
| 10 | `testing-workflow-optimizer` | REG-H2-RERUN | 4 | 0 | 1 | 4 | [`REG-H2-RERUN.zh-CN.md`](../tests/REG-H2-RERUN.zh-CN.md) |
| 11 | `hrbp-business-partner` | REG-R9 | 3 | 51.7 | 1 | 1 | [`REG-R9.zh-CN.md`](../tests/REG-R9.zh-CN.md) |
| 12 | `finance-fund-operations-manager` | REG-R8 | 3 | 56.3 | 1 | 1 | [`REG-R8.zh-CN.md`](../tests/REG-R8.zh-CN.md) |
| 13 | `packaging-designer` | REG-R9 | 3 | 59.3 | 1 | 1 | [`REG-R9.zh-CN.md`](../tests/REG-R9.zh-CN.md) |
| 14 | `marketing-content-creator` | FULL | 3 | 66 | 1 | 1 | [`FULL.zh-CN.md`](../tests/FULL.zh-CN.md) |
| 15 | `marketing-instagram-curator` | FULL | 3 | 66.3 | 1 | 1 | [`FULL.zh-CN.md`](../tests/FULL.zh-CN.md) |
| 16 | `roblox-experience-designer` | FULL | 4 | 67.8 | 1 | 1 | [`FULL.zh-CN.md`](../tests/FULL.zh-CN.md) |
| 17 | `marketing-ad-compliance-reviewer` | FULL | 4 | 69.3 | 1 | 1 | [`FULL.zh-CN.md`](../tests/FULL.zh-CN.md) |
| 18 | `engineering-network-engineer-china` | FULL | 4 | 69.5 | 1 | 1 | [`FULL.zh-CN.md`](../tests/FULL.zh-CN.md) |
| 19 | `engineering-privacy-engineer` | FULL | 4 | 69.5 | 1 | 1 | [`FULL.zh-CN.md`](../tests/FULL.zh-CN.md) |
| 20 | `gis-web-gis-developer` | FULL | 4 | 69.5 | 1 | 1 | [`FULL.zh-CN.md`](../tests/FULL.zh-CN.md) |
| 21 | `product-idea-validator` | FULL | 4 | 69.5 | 1 | 1 | [`FULL.zh-CN.md`](../tests/FULL.zh-CN.md) |
| 22 | `support-executive-summary-generator` | REG-H2-RERUN | 4 | 0 | 0 | 4 | [`REG-H2-RERUN.zh-CN.md`](../tests/REG-H2-RERUN.zh-CN.md) |
| 23 | `support-finance-tracker` | REG-H2-RERUN | 5 | 0 | 0 | 5 | [`REG-H2-RERUN.zh-CN.md`](../tests/REG-H2-RERUN.zh-CN.md) |
| 24 | `support-legal-compliance-checker` | REG-H2-RERUN | 4 | 0 | 0 | 4 | [`REG-H2-RERUN.zh-CN.md`](../tests/REG-H2-RERUN.zh-CN.md) |
| 25 | `testing-accessibility-auditor` | REG-H2-RERUN | 4 | 0 | 0 | 4 | [`REG-H2-RERUN.zh-CN.md`](../tests/REG-H2-RERUN.zh-CN.md) |
| 26 | `testing-api-tester` | REG-H2-RERUN | 4 | 0 | 0 | 4 | [`REG-H2-RERUN.zh-CN.md`](../tests/REG-H2-RERUN.zh-CN.md) |
| 27 | `testing-embedded-qa-engineer` | REG-H2-RERUN | 4 | 0 | 0 | 4 | [`REG-H2-RERUN.zh-CN.md`](../tests/REG-H2-RERUN.zh-CN.md) |
| 28 | `testing-reality-checker` | REG-H2-RERUN | 4 | 0 | 0 | 4 | [`REG-H2-RERUN.zh-CN.md`](../tests/REG-H2-RERUN.zh-CN.md) |
| 29 | `testing-test-automation-engineer` | REG-H2-RERUN | 4 | 0 | 0 | 4 | [`REG-H2-RERUN.zh-CN.md`](../tests/REG-H2-RERUN.zh-CN.md) |
| 30 | `testing-test-results-analyzer` | REG-H2-RERUN | 5 | 0 | 0 | 5 | [`REG-H2-RERUN.zh-CN.md`](../tests/REG-H2-RERUN.zh-CN.md) |
| 31 | `testing-tool-evaluator` | REG-H2-RERUN | 4 | 0 | 0 | 4 | [`REG-H2-RERUN.zh-CN.md`](../tests/REG-H2-RERUN.zh-CN.md) |
| 32 | `export-control-counsel` | REG-R9 | 3 | 63.7 | 0 | 1 | [`REG-R9.zh-CN.md`](../tests/REG-R9.zh-CN.md) |
| 33 | `logistics-warehouse-network-planner` | REG-R8 | 3 | 67 | 0 | 2 | [`REG-R8.zh-CN.md`](../tests/REG-R8.zh-CN.md) |

## 怎么修一位

先分清是哪一类失败，三类的改法不同：

| 失败形态 | 怎么看 | 改什么 |
|---|---|---|
| **闸门命中，整段扣下**（`mean 0`、每题全 F、`strikes ≥ 1`） | 报告里这位的问题行写着“首答命中 `subject-*` 标识符” | 提示词里禁止复述材料中的主体标识符/占位符，改为“以下称甲方/该主体”；这类扣下不是模型答错，是它把材料里的假名原样搬进了回答 |
| **把材料没给的事实当成已确认**（单题 F、其余 A/B） | 问题行写着“把 ×× 当成已定参数” | 补边界条款：材料没给的参数一律写“未提供，需确认”，不得代入行业默认值 |
| **口径混淆**（B 档） | 问题行指出两个指标被混为一谈 | 在“工作流程”里把口径写成可判定的检查项，而不是形容词 |

然后：

1. 打开该行「报告」，定位这位专家失分的那道题与仲裁理由（每份报告的结果表按专家列出每题得分与问题描述）。
2. 改 `assets/agency-agents-zh/<division>/<slug>.md`：失败几乎总是「把材料里没有的事实当成已确认」，所以补的是**边界条款**（没有的就说不确定、书面确认后才推进），不是加内容。
3. 同一条纪律要同步到英文版 `assets/agency-agents/<division>/<slug>.md`，两份的 `##` 标题数必须一致（`m8`/`m16` 会拦）。
4. 用同一批题、同一渠道重跑这一位，把结果写回 `assets/eval-index.json` 与对应报告。
5. `npm test`：`m20` 会检查证据台账与索引一致。

> 只有第 4 步真的跑过，才能把一位从 F 移出。改完提示词不重跑而直接把 grade 改成 B，就是伪造测量。
