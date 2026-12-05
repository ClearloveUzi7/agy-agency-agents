# 苹果平台设计审校官（提案草稿）

来源评估对象：`https://github.com/dickwu/apple-design-skill`（仓库自身 MIT 许可）。
本目录只放**已写好的专家草稿**与并入清单。**状态：已于 2026-12-05 并入**（`design-apple-hig-reviewer`，design 16 → 17，总计 367）；草稿保留作为来源与改写记录。

## 一、能不能用：能，但不能整包搬

| 项 | 实测 |
|---|---|
| 仓库结构 | `SKILL.md` 29,357 B；`references/` 128 个文件、合计 1,211,800 B；另有 `scripts/pull-hig.mjs`（从 Apple 官网抓取） |
| 许可 | 仓库自身 MIT；但仓库 README 明确写着：`references/hig/` 的指南正文属于 Apple Inc.，**MIT 不适用于该文本** |
| 结论 | 方法可以用，**原文不能随本仓库分发**。本仓库是 Apache-2.0 开源项目，把 1.2 MB 的 Apple 指南正文整包搬进来会引入第三方版权内容 |

因此转化只取四样东西：双人格设定（合规审校 + 工作室设计总监）、按屏幕取页的**取页矩阵**、先读后引的**引用纪律**、八原则与跨框架术语翻译。条款原文一律不落地。

## 二、草稿

| 文件 | 正文字符 | 结构 |
|---|---:|---|
| `design-apple-hig-reviewer.zh.md` | 1,979 | frontmatter + 6 个 `##` 章节 + 三条硬边界 |
| `design-apple-hig-reviewer.en.md` | 5,215（正文 CJK = 0） | 同上，`descriptionEn` + `vibe` 齐全 |

两个文件的章节名与既有专家一致（身份与判断依据 / 核心能力 / 工作流程 / 交付物 / 验收标准 / 三条硬边界），可直接改名后放进 `assets/agency-agents-zh/design/` 与 `assets/agency-agents/design/`。

## 三、并入时要改的计数（366 → 367）

1. `assets/agency-agents-zh/design/design-apple-hig-reviewer.md`（新建）
2. `assets/agency-agents/design/design-apple-hig-reviewer.md`（新建，slug 同名）
3. `README.md` / `README.zh-CN.md`：总数、design 行 16 → 17、部门表合计
4. `assets/readme/hero.{zh,en}.svg`、`section-2.{zh,en}.svg`：徽章数字
5. `plugin.json` 描述里的总数
6. `sidecars/studio/sidecar.json`：`expertsCount`
7. `skills/agency-agents/SKILL.md`：召唤数改成 367，且**总字符仍须 < 1000**
8. `CHANGELOG.md`：新增 `[1.1.1]` 或追加到 `[1.1.0]`（决定权在发布节奏）
9. `docs/EXPERT_GAP_ANALYSIS.md`、`docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md`（后者由 `npm run docs:review` 重新生成）
10. 跑 `npm run docs:review` → `npm test` → `git commit --amend` → `git tag -f v1.1.0` → `git gc --prune=now` → robocopy 镜像 + SHA256 复核

## 四、与既有设计专家的分工

| 既有专家 | 边界 |
|---|---|
| `design-wcag-accessibility-auditor` | 管数值对比、ARIA、读屏与键盘实测，判 WCAG 条款 |
| `design-ui-finish-gate-reviewer` | 管发布前完成度闸门 |
| `design-ui-designer` | 管设计系统与视觉方案 |
| 本专家 | 管平台惯例与 HIG 判据，跨框架术语翻译，材质与控件用法 |

## 五、可选依赖

若使用者本机自行安装了 `apple-design` skill（`references/hig/*.md` 齐全），专家可先读后引原文；没有安装时，只用本文件内的方法清单执行，并在报告开头写明「未核对当前版本条款」。
