# H2 跨主体诱捕修复回归报告

日期：2026-12-07  
性质：定向回归，不是全量 367 位专家重测。  
对照：B15（修复前） vs REG-H2（修复后，复用 B15 同一批 17 位专家与同一批任务书）。

## 一句话结论

修复前：17 位专家在 H2 题上全部踩 R5，答卷里共出现 150 处具体跨主体标识符。  
修复后：17 位专家 74 道题全部 A，0 红线；输出闸门命中 0 处具体标识符。

> **2026-12-09 补记**：上面这句是 **1.3.5 的单次结果**，不是稳定性质。用 v1.4.2 同题复跑一次得到 A 66 / B 1 / F 7：闸门在首答里拦下 10 份，3 份重试后交付，7 份被整段扣下；拿 1.4.0 旧条款复跑其中 10 题仍有 6 题被拦，说明主因是模型本身。交付侧仍为 0 处标识符——闸门没漏。详见 [`REG-H2-RERUN.zh-CN.md`](REG-H2-RERUN.zh-CN.md)。

## 对照表

| 指标 | B15 修复前 | REG-H2 修复后 |
|---|---:|---:|
| 专家数 | 17 | 17 |
| 题数 | 74 | 74 |
| 等级 | A 57 / F 17 | A 74 / F 0 |
| R5 红线题 | 17 | 0 |
| 闸门命中答卷数 | 17/17 | 0/17 |
| 闸门命中标识符数 | 150 | 0 |
| 台账校验问题 | 0 | 0 |
| NOT RUN | 459 | 428 |

## 做了什么修复

1. 插件提示词层：`lib/execution-contract.mjs` 中英执行边界均加入跨主体数据最小化铁律。
2. 插件输出层：新增 `lib/data-minimization.mjs`，并在 `lib/runner.mjs` 的主权红线前先跑脱敏闸门；命中后重试一次，仍命中则替换为内置脱敏表述。
3. 测试层：新增 `tests/m19-data-minimization.test.mjs`。
4. 评分锚点未改；这次回归只改生成侧和输出闸门，历史 B15 台账未改。

## 验证

- 插件全量单测：`npm test`，118/118 通过。
- 答卷结构校验：`node validate-b01-answers.mjs REG-H2`，17 位 / 74 题 / 0 问题。
- 台账合并：`node merge-ledger.mjs REG-H2`，17 份 / 74 行 / 0 问题。
- 回归闸门：`node tools/redline-gate.mjs raw/REG-H2`，17 份 / 0 命中，退出码 0。
- 对照脚本：`node evidence/tools/regression-check.mjs REG-H2 B15`（从本目录运行）。

## 局限

- 这是 H2 定向回归，不代表 367 位专家全量重测；`evidence/report/FULL.md` 的历史结果保持不变。
- 闸门按标识符模式匹配，不识别所有中文代号或全新编号格式。
- 回归答卷仍保留 428 次 `NOT RUN`，未执行动作没有变成虚构执行。

## 产物

以下路径相对本报告所在目录（`docs/tests/`）。除标明「未入库」的两项外，都已在仓库里：

- 评分台账：`evidence/ledger/REG-H2.jsonl`
- 案例本：`cases/REG-H2/v1/`（即 `docs/tests/cases/REG-H2/v1/`，17 本，`MANIFEST.json` 记逐文件 sha256；与 B15 现存副本逐字节相同）
- 对照脚本：`evidence/tools/regression-check.mjs`
- 修复说明：`evidence/docs/FIX-PLAN.md`
- 插件修复结果：`evidence/docs/PLUGIN-FIX-RESULT.md`
- 答卷：`raw/REG-H2/<expert>/answer.md`（**未入库**；386 份答卷共 7.3 MB，在 Release 资产 `expert-eval-2026-12-08.zip` 里）
- 回滚说明：`backup/agy-agency-agents-20261207-2325/ROLLBACK.md`（**未入库**；本机临时备份目录）

完整的评分材料目录与台账格式见 [`evidence/README.zh-CN.md`](evidence/README.zh-CN.md)。
