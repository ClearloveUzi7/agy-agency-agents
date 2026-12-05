# 独立复核与格式修复记录（2026-12-05）

## 抽样范围

风险抽样 44 份：原 45 个通用模板中的短稿、删减幅度最大的 20 份、每个领域随机 1 份。

## 发现与处理

复核返回 19 份需修（共 19 条问题 + 若干附带项），逐项处理如下：

| 文件 | 问题 | 处理 |
|---|---|---|
| engineering/engineering-platform-engineer.md | 描述称“成倍提升”与正文冲突 | 改为“提升研发交付效能、推进工程标准化” |
| product/product-dx-engineer.md | 标题“身份与记忆”诱导虚构记忆 | 改为“身份与定位” |
| engineering/engineering-pdf-engine-architect.md | 描述使用未定义“欧几里得尺寸” | 改为“按内容边界动态计算页面尺寸” |
| specialized/specialized-focus-music-architect.md | 描述宣称“诱导深度心流” | 删除疗效暗示，改为低干扰背景音设计 |
| security/security-threat-intelligence-analyst.md | frontmatter 重复且分隔符损坏 | 合并为单一合法 frontmatter |
| security/security-senior-secops.md | 无条件扫描承诺；私钥样例错误；无工具仍称自动扫描；表格 `||` 破坏列 | 4 项全部修正 |
| spatial-computing/xr-interface-architect.md | `## #` 标题层级错误 | 改为 `###`（同类问题全局排查） |
| marketing/marketing-multi-platform-publisher.md | 描述承诺“一键发布/主通道/兜底” | 改为候选工具 + 草稿优先 |
| finance/finance-tax-strategist.md | 描述承诺“完全合规”“最小化税负” | 改为不保证完全合规或最低税负 |
| hr/hr-recruiter.md | 表格紧跟列表项，GFM 不渲染 | 补空行 |
| marketing/marketing-carousel-growth-engine.md | 描述称“病毒式”“自动发布到抖音” | 改为已授权渠道、不保证传播 |
| game-development/unity-editor-tool-developer.md | 描述称“每周节省数小时”，列出未覆盖的 ScriptedImporter | 按实测口径重写，删去未覆盖项 |
| design/design-ui-designer.md | CSS 类名双反斜杠转义且缺 `display: grid` | 单反斜杠 + 补 `display: grid` |
| game-development/blender-addon-engineer.md | 空选择被报“Validation passed”；标题残留“记忆” | 增加空选择守卫；改标题 |
| finance/finance-investment-researcher.md | `###研究工具与数据` 缺空格 | 补空格 |
| paid-media/paid-media-auditor.md | 描述与正文声称“200+ 检查点”但无清单 | 改为按适用清单评估，不标固定数量 |
| support/support-recruitment-specialist.md | 标题/列表缺空格；“48 小时/下降 40%”与正文冲突；竞业条款一律拒绝 | 4 项全部修正 |
| spatial-computing/xr-cockpit-interaction-specialist.md | `## #` 标题层级错误 | 改为 `###` |
| supply-chain/supply-chain-vendor-evaluator.md | 有序列表 `2.` 后缺空格 | 补空格 |

## 全局同类排查

复核暴露的是“类别问题”，因此对全部 331 份做了同类扫描：

- 修复 `## #`/`# #` 等多余井号标题 **53 处**（涉及 6 个 spatial-computing 文件）。
- 修复代码块外标题缺空格、无序/有序列表缺空格 **150 处**。
- 修复 8 份 specialized 文件 frontmatter 分隔符被写成 `- --`。
- 复验：代码块外无标题/列表格式缺陷；frontmatter 全部可解析；代码围栏成对。

## 验证状态

- `npm test`：见最终回归结果。
- 真实 AGY 会话中的专家输出质量：NOT RUN。
