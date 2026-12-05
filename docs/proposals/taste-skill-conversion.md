# taste-skill 能不能转成专家：判定、边界与落地方案

> 对象：<https://github.com/Leonxlnx/taste-skill>（MIT，`tasteskill 2.5.1`）
> 结论先行：**能转，但只能转「判断层」；工具层要留在 skill 里，不能塞进专家提示词。**

## 一、先看它到底是什么（实测体积）

拉取仓库树后的真实构成：

| 组成 | 规模 | 性质 |
|---|---:|---|
| `skills/taste-skill/SKILL.md` | 31 KB | 规则与流程（**可提炼**） |
| `references/*.md`（21 份：layout-v4、sections-library、copy-*、motion、photos、gate…） | ≈ 450 KB | 美术指导知识库（**可提炼**） |
| `library/palettes.json` + `type.json` | 66 KB | 配色/字体配对数据（**可转成选型规则**） |
| `scripts/*.mjs`（gate、consistency 1 MB、shoot、photos、perf、copy-lint…） | ≈ 1.5 MB | 可执行检查器（**不可转**） |
| `assets/`（components、backgrounds、ui fragments、motion） | 数百文件 | 组件与素材包（**不可转**） |
| `tests/` + `.github/workflows/check-skills.yml` | 小 | 仓库自检（与我们无关） |

它的能力不是"一段人设"，而是 **规则 + 知识库 + 浏览器检查器 + 组件库** 四件套。其中只有前两件是专家能承载的。

## 二、判定矩阵：什么样的 skill 能转、怎么转

| skill 的构成 | 处理方式 | 理由 |
|---|---|---|
| 纯文字判断规则、检查表、决策表 | **转专家**（或注入现有专家） | 这就是岗位知识，专家提示词能完整承载 |
| 领域知识库（references、词表、配对表） | **提炼成规则/表**，不是复制原文 | 专家文件装不下 450 KB；摘成可执行判据才有用 |
| 可执行脚本、CLI、hook | **留在 skill**；专家只写"何时调用、如何读报告" | 外部模型执行时没有 shell；专家声称"我跑了检查"就是撒谎 |
| 组件/素材/字体/图片包 | **留在 skill 或 assets** | 提示词无法传递二进制与大文件 |
| 依赖特定宿主（Claude Code hooks、`CLAUDE_SKILL_DIR`、Codex marketplace） | **改写成宿主中立描述**，或排除 | 我们分发的是 Antigravity 插件，不能假设 Claude 的环境变量 |

一句话：**专家负责"该做成什么样、怎么判断做对了"；skill 负责"把检查跑起来"。**

## 三、把它落到我们的库里：三件事

### 3.1 新增 1 位专家（真缺口）

现有设计部 11 人里：

| 现有角色 | 它管什么 | 与"落地页美术指导"的边界 |
|---|---|---|
| `design-ui-designer` | 设计系统、组件库、像素级界面 | 管**产品界面**，不管营销站的整体叙事与行业门禁 |
| `design-ux-architect` | 信息架构、用户流程 | 管**结构与路径**，不管视觉方向与素材策略 |
| `design-ui-finish-gate-reviewer` | 发布前视觉验收、整改清单 | 管**评审打分**，不产出美术方向 |
| `design-brand-guardian` | 品牌一致性 | 管**品牌资产**，不管单页转化叙事 |
| `design-visual-storyteller` | 视觉叙事 | 偏内容叙事，不管可交付的页面计划 |

**没有"从 brief 到整站页面计划 + 视觉方向 + 完成门禁"的角色。** 这正是 taste-skill 的核心价值所在，值得单独成岗：`design-landing-page-art-director`（落地页美术指导）。

草稿已写好，且已按用户决定入册：

- 中文：`assets/agency-agents-zh/design/design-landing-page-art-director.md`
- 英文：`assets/agency-agents/design/design-landing-page-art-director.md`

### 3.2 注入 1 处（不新建）

把 taste-skill 的九条 house rules 里**通用**的部分，注入 `design-ui-finish-gate-reviewer`，作为「营销/落地页专项核查表」。补丁文本：

```markdown
## 营销页与落地页专项核查（可选，仅当被评审对象是公司站/产品页/门店页时启用）

先判定页面类型（software / gaming / tech / product / service / place），类型决定后面哪些项适用：
效果、场景、循环、暗色只对 tech 类成立；门店与服务业只用照片、平色、字体、真实图标。

1. 一屏一节：1440×900 下首屏只有 hero，任何一节不超过 1–2 屏，下一节标题不得露头。
2. 左右内容边缘等宽；用测量值说明偏差，不靠目测。
3. 图片、渲染、视觉下方不得有说明文字；授权署名统一放页脚一行。
4. 每个视觉在 1440 / 1024 / 768 / 390 四个宽度都要真实渲染，不允许空底。
5. 悬停微动：卡片抬升 ≤2px、照片在框内放大 1.02–1.03、按钮有按下态；禁止 tilt、轮播、定时切换标签。
6. 每页有且仅有 1 个"被安排的瞬间"（长页 2 个）；hero 只入场一次；`prefers-reduced-motion` 下必须静默。
7. 图标用真实产品图标，不用手绘替代；卡片内示意图最多 1 张。
8. 地址只到街道与区，不写门牌、邮编、坐标；不写注册号/VAT；示例联系方式用 `.example`。
9. 文案：不用"赋能/一站式/引领"等空词，同一修辞手法不得反复使用，同一事实不得在多个 section 重复。
10. 报告每条给：定位、断点、观察、依据（本节条目号）、影响、整改方向、复验条件。工具未运行时标 NOT RUN，不写"已通过检查"。
```

### 3.3 skill 本体：作为可选的第二个 Skill，而不是塞进专家

如果要把 `scripts/` 那套检查器真正用起来，正确载体是 `skills/taste-frontend/`（随插件分发的第二个 skill），而不是专家文件：

- 专家写"若本地装有 taste-skill，按其 gate 运行并把报告粘进交付物；否则按上面的手工清单逐条核"。
- 这样 Claude/Codex 专属的 hook、`CLAUDE_SKILL_DIR` 之类不会污染我们的提示词。
- 许可证是 MIT，可以随包分发，但必须在 `NOTICE` 加一行署名与仓库链接；我们**只提炼规则、不复制原文**，则连署名义务都不触发（仍建议在文档里注明灵感来源）。

## 四、不推荐的方案：整包塞进一个专家

把 31 KB 的 SKILL.md 直接改成"你是 taste 专家"会得到三个后果：

1. **超长但不可执行**：450 KB 参考文档读不完，模型只会记住前几条；真实检查器一次也跑不了。
2. **虚假能力**：提示词里写"运行 gate.mjs"，外部渠道执行时没有文件系统，专家会编造报告。
3. **行业门禁丢失**：这套 skill 最值钱的是"按行业决定能不能上效果"，压成一段人设后最容易丢。

## 五、已确认（2026-12-05 晚）

已入册：两份草稿已移入 `assets/agency-agents-zh/design/` 与 `assets/agency-agents/design/`，总数 337 → **338**，并已同步 README 两版 / 4 个 SVG / `plugin.json` / `sidecar.json` / `SKILL.md` / 缺口分析 / 台账。

仍未做（待定）：把 skill 本体以 `skills/taste-frontend/` 形式随插件分发——需先实测 Antigravity 是否加载多个 skill 目录（`plugin.json` 无 `skills` 字段）。
