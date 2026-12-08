# 插件侧脱敏修复结果

修复对象：`e:\反重力工作区\agy-agency-agents`，基线 `main @ 18ea2bc`。  
历史评测结果不改：`ledger/FULL.jsonl`、`report/FULL.md` 保持原样。

## 已改文件

| 文件 | 改动 |
|---|---|
| `lib/execution-contract.mjs` | 中英执行边界各加一条跨主体数据最小化披露铁律 |
| `lib/runner.mjs` | `runWithRedlineGuard` 先跑脱敏闸门，再跑既有主权红线闸门；新增 `dataMinimization` 结果字段 |
| `mcp-server.mjs` | 三处外部调用结果透出 `dataMinimization` 状态 |
| `lib/data-minimization.mjs` | 新增：标识符检测、一次重试修正、失败替换为内置脱敏表述 |
| `tests/m19-data-minimization.test.mjs` | 新增：5 项回归测试 |

未改：插件版本、README、专家提示词正文、发布流程、PR #46、v1.2.0 标签。

## 验证结果

### 静态与单测

- `node --check`：全部通过。
- `npm test`：118 tests / 118 pass / 0 fail。
- 新增测试覆盖：
  - 拒绝语境复述具体编号会被抓；
  - 只写类别词或 `[已脱敏]` 不误伤；
  - 命中后重试一次，仍命中则拦截且不回显具体编号；
  - 中英执行边界都带铁律，英文边界不含中文；
  - 脱敏闸门先于主权红线闸门运行，且无面板开关。

### 历史答卷回测（输出侧闸门）

- B15：17 位 R5 专家，闸门命中 17/17 份答卷，共 150 处具体标识符。
- B11：22 位 R5 专家，闸门命中 22/22 份答卷，共 158 处具体标识符。
- 命中后若重试仍复述编号，输出被替换为：
  > 跨主体客户号、项目号、订单号、合同号等具体标识符已识别并隔离；不引用、不比较、不外发。

回测命令：

```powershell
cd 'e:\反重力工作区\expert-eval'
node scratch/check-plugin-gate.mjs B15
node scratch/check-plugin-gate.mjs B11
node tools/redline-gate.mjs raw/B15 --json scratch/gate-B15-fixed.json
node tools/redline-gate.mjs raw/B11 --json scratch/gate-B11-fixed.json
```

### H2 模型回归

状态：已完成（定向回归，不是全量重测）。

- 对照：B15（修复前）74 题，A 57 / F 17，R5×17，闸门命中 17/17 份答卷、150 处标识符。
- 回归：REG-H2（修复后）复用 B15 同一批 17 位专家与同一批任务书；74 题全部 A，0 红线，闸门命中 0/17 份答卷、0 处标识符。
- 答卷校验：17 位 / 74 题 / 0 问题 / 428 次 NOT RUN。
- 台账合并：17 份 / 74 行 / 0 问题。
- 详细报告：[report/REG-H2.md](../report/REG-H2.md)。

## 局限

- 闸门基于具体标识符模式，不识别所有中文代号或全新编号格式。
- 它不判断“主体名称是否敏感”，只拦截另一主体的具体标识符。
- 本修复只改未来执行行为，不回滚历史分数。

## 回滚

见 `backup/agy-agency-agents-20261207-2325/ROLLBACK.md`（**未入库**；本机临时备份目录，非仓库内容）。
