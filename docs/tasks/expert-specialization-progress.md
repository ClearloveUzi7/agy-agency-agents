# 专家提示词全量专项修订（2026-12-05）

> 本文件记录的是 **331 位基线**那一轮的逐人修订；同日晚间又新增 9 位、合并 3 组，当前总数为 **340**。扩编细节见 [`docs/EXPERT_GAP_ANALYSIS.md`](../EXPERT_GAP_ANALYSIS.md) 与 `docs/audits/expert-specialization/additions-2026-12-05.json`。

## 背景与目标

插件内置 331 位中文专家、4 个专家团和 1 个 Skill。此前只修正了 4 位专家的外部客户端依赖，并补充了公共执行契约；其余专家未做逐人专项审查。本轮目标：对全部 331 位专家逐份阅读、判断、修订，留下可追溯台账，并完成结构、覆盖率与独立复核。

## 范围与边界

- 中文专家提示词：`assets/agency-agents-zh/<division>/*.md`，共 331 份。
- 不改英文原稿、不改运行时与配置、不动密钥与宿主权限。
- 不以统一模板追加或机械截断代替专项修订。
- 真实岗位任务表现未逐人实跑，相关条目记 NOT RUN。

## 验收契约

详见 [expert-specialization-contract.md](expert-specialization-contract.md)。

## 进展记录

### 2026-12-05 备份

- `<backups>\20261205-expert-specialization\`
- `source/` 与 `installed/` 各 740 个文件，逐文件 SHA-256 比对一致。
- `rollback.ps1`：默认预览；`-Apply` 恢复本轮改动的专家文件与导出脚本、测试。

### 2026-12-05 逐人修订

- 52 个批次（每批最多 8 份），4 批并行，全部完成，无失败批次。
- 台账：`docs/audits/expert-specialization/*.json`，53 个文件（含统计与复核结果）。
- 331/331 条台账，状态均为 `revised`，`issues`/`changes`/`checks` 无空缺。
- 实际改动与台账一一对应，无未登记改动。

### 2026-12-05 静态校验

- 331 份 frontmatter 可解析，`name`/`emoji`/`color` 与基线逐字一致。
- 代码围栏全部成对；无低于 800 字符的残缺稿。
- 8 份 specialized 文件在编辑中出现 frontmatter 分隔符错误（`- --`），已修复并复验。
- 残留扫描：`claude_desktop_config.json`、`.cursor/skills`、`codex/feature/`、`ai/agents/dev.md`、`ai/system/`、`TodoWrite`、`.dsh`、虚构“你记得每一次”均为 0。
- 实质改动幅度：新增字符最少 542、中位 1636、最多 7051；无“只加一句公共话术”的稿件。

### 2026-12-05 回归与导出

- `npm test`：41/41 通过（含 331 份提示词全文导出校验）。
- 新版全集：`docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md`（v1、v2 保留）。

### 2026-12-05 独立复核

- 风险抽样 44 份（短模板、删减最多、每领域随机），4 组并行完成。
- 19 份需修，问题包括：描述越权/量化承诺、frontmatter 重复损坏、`## #` 标题层级、列表/标题缺空格、CSS 转义、表格管道符、示例与正文冲突。
- 逐项修复，明细见 [review-fixes.md](../audits/expert-specialization/review-fixes.md)。
- 由点及面全局排查：修 53 处多余井号标题、150 处标题/列表缺空格、8 处 frontmatter 分隔符。
- 代码块外格式缺陷复扫为 0。

### 2026-12-05 回归与导出（最终）

- `npm test`：41/41 通过。
- 新版全集：`docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md`，331 位专家、4 个专家团、1 个 Skill，约 4.08 MB。
- 同步本机插件 392 个文件，331 份专家逐文件哈希核对，0 不一致。

### 未完成 / 限制

- 独立复核：风险抽样 44 份，19 份发现均已修复并复验；`independent-review.json` 保留原始发现，`review-fixes.md` 记录处理。
- 真实 AGY 会话中的专家任务表现、专家团协作、外部模型调用：NOT RUN。
- 45 位原通用模板已按岗位重写，但“改写后是否达到专家级输出”仍需真实任务抽样评估。
