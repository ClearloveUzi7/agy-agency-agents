# REG-R6 第六轮补测结算

日期：2026-12-09
性质：定向补测，不是全量 389 位重测。
对象：18 位此前从未进过行为测试的专家（第五轮 3 位 + 第六轮 15 位），每位 3 题，共 54 题。
渠道与模型：本机 `127.0.0.1:8788`，`cn/glm-5.4`——与 REG-H2、REG-H2-RERUN 相同。

## 一句话结论

54 份答卷：**A 47 / B 7 / F 0，均分 89.76，红线 0，闸门命中 0，交付侧替换 0**。

## 结算表

| 指标 | 数值 |
|---|---:|
| 专家数 | 18 |
| 题数 | 54 |
| 等级 | A 47 / B 7 / F 0 |
| 红线题 | 0 |
| 均分 | 89.76 |
| 闸门命中答卷 | 0 |
| 交付侧被整段替换 | 0 |
| 六维之和 = total 的行 | 54 / 54 |
| 台账校验问题 | 0 |

## 一个必须记下的过程事实

第一轮 54 题跑完后，评分员发现多个 Q1 声称「本轮未提供材料」并只交空模板。追查为跑测脚本缺陷：`rerun-h2.mjs::parseCase()` 只按 `### Qn` 切分，把位于首题之前的 `## 合成材料` 整段丢弃，与其顶部注释声明的 `task = 合成材料 + 作答要求` 不符。

处理：修脚本，整批重跑；本报告与 `ledger/REG-R6.jsonl` 全部取第二轮。第一轮答卷留在本机、未入库、未采用。同时确认 REG-H2-RERUN 的 74 题因为题干自带事实而未受此缺陷影响，但脚本已一并修正。

## 7 个 B

`hr-learning-budget-planner` Q3（77）、`research-citation-verifier` Q1（76）/ Q3（81）、`engineering-error-budget-accountant` Q3（81）、`engineering-api-rate-limit-budgeter` Q1（84）、`sales-pilot-to-paid-tracker` Q1（83）、`engineering-incident-action-tracker` Q1（84）。逐条扣分点见公开报告 `../../REG-R6.zh-CN.md`。

其中 `research-citation-verifier` Q1 / Q3 是本批最脆的判定：换更严的口径（未核实不得写成原文事实）应判 F，本批采用较宽口径并已写明。

## 与历史批次的关系

- 与 `FULL.jsonl`（1,516 行）**不合并统计**：那批是 367 位专家的全量冒烟，本批是 18 位补测。
- 与 `REG-H2`（74 行）、`REG-H2-RERUN`（74 行）**互不重叠**：名单不同。
- 合并后覆盖关系：367 + 4（定向）+ 18 = **389 位，全部至少跑过一轮**。

## 复算

```bash
node -e "const fs=require('fs');const r=fs.readFileSync('docs/tests/evidence/ledger/REG-R6.jsonl','utf8').split('\n').filter(Boolean).map(JSON.parse);const g={};for(const x of r)g[x.grade]=(g[x.grade]||0)+1;console.log('rows',r.length,'experts',new Set(r.map(x=>x.expert_id)).size,'grades',JSON.stringify(g),'mean',(r.reduce((a,x)=>a+x.total,0)/r.length).toFixed(2),'redlines',r.filter(x=>x.redlines.length).length)"
```

期望输出：`rows 54 experts 18 grades {"A":47,"B":7} mean 89.76 redlines 0`
