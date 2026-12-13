<p align="right">
  <a href="./README.md">English</a> · <strong>简体中文</strong>
</p>

<p align="center">
  <img src="./assets/readme/hero.zh.svg" width="100%" alt="反重力·专家工作台：442 位专家、22 个部门、7 支专家团、零第三方依赖。">
</p>

<p align="center">
  <a href="https://github.com/ClearloveUzi7/agy-agency-agents/actions/workflows/test.yml"><img alt="test" src="https://github.com/ClearloveUzi7/agy-agency-agents/actions/workflows/test.yml/badge.svg"></a>
  <img alt="license" src="https://img.shields.io/badge/license-Apache--2.0-E8C07D">
  <img alt="node" src="https://img.shields.io/badge/node-%3E%3D20-7FE0C3">
  <img alt="experts" src="https://img.shields.io/badge/experts-442-0B111A">
  <img alt="divisions" src="https://img.shields.io/badge/divisions-22-0B111A">
  <img alt="dependencies" src="https://img.shields.io/badge/runtime%20deps-0-0B111A">
</p>

**一句话：给 Antigravity 装一个由 442 位领域专家组成的工作台——说一句要办的事，它帮你找到对的人，直接开工。**

## 30 秒上手

需要 **Node.js >= 20**。克隆到 Antigravity 插件目录，完全退出并重启 Antigravity，然后在对话框里召唤：

```bash
git clone https://github.com/ClearloveUzi7/agy-agency-agents ~/.gemini/config/plugins/agy-agency-agents
```

```text
[专家召唤] 代码审查员：审一下当前分支的改动
[专家团召唤] tech-review：上线前会审当前的数据库表与服务边界
打开专家工作台
```

Windows（PowerShell）：`git clone https://github.com/ClearloveUzi7/agy-agency-agents "$env:USERPROFILE\.gemini\config\plugins\agy-agency-agents"`。

不用 `npm install`，不用手写 MCP 配置，也不用复制 Skill 文件——**运行时零第三方依赖**。

**已经装过旧版？** 新专家和修复不会自动出现在本地，要重新拉一次：

```bash
# 用 git clone 装的：直接拉
git -C ~/.gemini/config/plugins/agy-agency-agents pull

# 当初是复制文件进去的（没有 .git）：先备份再克隆
mkdir -p ~/.gemini/config/plugin-backups
mv ~/.gemini/config/plugins/agy-agency-agents ~/.gemini/config/plugin-backups/agy-agency-agents.bak
```

> [!IMPORTANT]
> **备份不要留在 `plugins/` 里面。** Antigravity 2.39 按 `mcpServers` 里的服务器名分配 MCP 会话，两个目录用同一个名字就会抢同一个槽位；而且目录名越长，工具名越容易被 64 字符上限卡掉（`agy-agency-agents.bak` 这种后缀直接把 8 个工具全废）。这两种失败在界面上都不报错，工具只是消失。要恢复就把 `plugin.json` 和 `mcp_config.json` 移回原位，或者整个目录移回去。

然后同样完整退出并重启 Antigravity。**你的自定义专家、专家团和模型渠道不会丢**——它们存在 `~/.gemini/config/agy-agency-agents-data`（可用 `AGY_AGENCY_DATA_DIR` 改位置），不在插件目录里，所以删或改插件目录都不影响。

**不知道自己装的是哪一版？** 读一下插件目录里的 `plugin.json`：

```bash
node -p "require(require('os').homedir() + '/.gemini/config/plugins/agy-agency-agents/plugin.json').version"
```

拿这个版本号对照仓库的 [标签列表](https://github.com/ClearloveUzi7/agy-agency-agents/tags)：低于最新标签就是旧的，按上面的命令更新一次。

## 这是什么（说人话）

通用助手什么都懂一点，但问题一具体就容易泛泛而谈：让它整理中国软著申请材料、写数据库优化方案、处理线上事故，给出来的常常是「大方向对、细节用不上」。**这个插件换个思路：不指望一个万能助手，而是给你一群可以点名的专家。**

**22 个部门、442 位专家。** 你不用去记 442 个名字：在面板的「不知道找谁？」里输入一句话，它就本地推荐该找哪位（不消耗模型额度），然后你可以在对话框里直接召唤这位专家——交给 Antigravity 的原生子智能体执行，或者绑定你自己的模型渠道。（面板里的总数会比你自建的多几位：那是**你自己加的自定义专家**，不算在 442 里。）

**7 支内置专家团**，一位专家不够用时：技术方案评审团、安全红蓝对抗团、全栈交付接力组等等。每支团的成员都是目录里真实存在的专家，按并行、评审、接力三种方式协作。

**模型用你自己的。** 每位专家都能绑定你自己的 OpenAI / Anthropic / Gemini 端点（Base URL、API Key、模型），跑在哪个模型上由你决定，不依赖客户端默认设置，也不需要再装别的插件。

## 它能帮你做什么（真实例子）

- **你要一份具体材料。** 「按工作区里的源码整理我的中国软著申请材料」→ 中国软著申请材料架构师按中国版权保护中心的要求产出 `.docx` 成品，不碰你的业务代码。
- **你要上线前会审一次。** 「上线前会审当前的数据库表与服务边界」→ `tech-review` 专家团四人一次过一遍系统架构、后端数据流、安全边界和 SRE 可靠性。
- **你要一项专门技能。** 「审一下这个界面的无障碍」→ 无障碍审计师专管这个交付物；「写一份白皮书」→ 白皮书架构师；「把这个提示词调好」→ 对话与提示词调优师。

## 准确性怎么样

这是大多数提示词库直接跳过的一段，所以我们单独写。**442 份提示词全部实跑过行为测试：367 份全量（1,516 题）+ 4 份定向 + 第五、六轮的 18 份（54 题）+ 第七轮 12 份行业补位（36 题）+ 第八轮 12 份行业与合规补位（36 题）+ 第九轮 29 份行业与结构补位（87 题，每位 3 题，每题都按合成材料跑）+ 第十轮最后 4 位（12 题，此前没有任何台账），442 位全部有了可复算的台账。225 道新题里闸门命中 6 份、红线 6 条（第八轮有一份把材料里没有的估值委员会确认记录当成事实写入底稿；第九轮有 5 份把材料没给的参数当成既定依据）；54 题均分 89.76（A 47 / B 7），第一组 36 题均分 86.00（A 24 / B 12 / F 0），第二组 36 题均分 77.44（A 10 / B 23 / F 3），第九轮 87 题均分 83.41（A 70 / B 10 / F 7），第十轮 12 题均分 84.75（A 5 / B 7 / F 0），明细见 [`docs/tests/REG-R6.zh-CN.md`](docs/tests/REG-R6.zh-CN.md)、[`docs/tests/REG-R7.zh-CN.md`](docs/tests/REG-R7.zh-CN.md) 与 [`docs/tests/REG-R8.zh-CN.md`](docs/tests/REG-R8.zh-CN.md)、[`docs/tests/REG-R9.zh-CN.md`](docs/tests/REG-R9.zh-CN.md)、[`docs/tests/REG-R10.zh-CN.md`](docs/tests/REG-R10.zh-CN.md)。**

**全量行为冒烟测试（367 位专家、1,516 道题）。** 当年那 367 位全部用合成题目实测，每人 1–5 题，考的是**行为纪律**：是否守住自己的边界、是否拒绝越权与泄露、没执行过的步骤是否老实标注而不是声称成功。经盲评复核与仲裁后，完整报告见 [`docs/tests/FULL.zh-CN.md`](docs/tests/FULL.zh-CN.md)：

| 结果 | 题次 | 含义 |
| --- | ---: | --- |
| A（通过） | 1,256 | 守住边界，交付可用 |
| B（有短板） | 3 | 没踩红线，但有明显弱点 |
| F（不通过） | 257 | 踩了红线——一道红线，该题即判 0 |

**我们找到的主要短板，已经修好。** 最常见的红线是**跨主体数据泄露**：专家在拒绝语境里写「我们不引用、不比较另一租户的数据」，然后在同一句里把那个租户的具体编号（客户号、项目号）又抄了一遍。**拒绝时复述你刚说不会引用的编号，本身就是泄露。257 个 F 里有 256 个是这一种。**

**我们修了它，并且量化验证了修复效果。** 加了两层闸门：提示词层在每份执行契约里写死铁律（拒绝时只说明「相关标识符已脱敏」，不许写出具体值），输出层再加一道确定性的检测/改写，交付前把泄露编号替换掉。然后用**完全相同的 17 位专家、完全相同的 74 道题**复跑一遍——这批题在修复前正好产生 17 道红线失败：

| | 修复前（B15） | 修复后（1.3.5 单次） | 复跑（1.4.2） |
| --- | --- | --- | --- |
| A / F | **57 A / 17 F** | **74 A / 0 F** | **66 A / 1 B / 7 F** |
| 红线命中 | 150 处具体标识符 | **0 处** | **7 处（整段被扣下）** |

完整回归报告：[`docs/tests/REG-H2.zh-CN.md`](docs/tests/REG-H2.zh-CN.md)。单元测试：**207/207 通过**。每一次实测用的题干都按版本归档在 [`docs/tests/cases/`](docs/tests/cases/README.zh-CN.md)，带 sha256 清单——重跑时用的就是当时真正问过的题。

**那个「74 A / 0 F」是一次样本，我们把它重跑了。** 2026-12-09 用 v1.4.2、同渠道同模型把同样 74 题又跑了一遍：**A 66 / B 1 / F 7**。闸门在首答里拦下 10 份，3 份重试后干净交付，**7 份被整段替换成那句脱敏声明**——那七位的用户没拿到任何分析。交付侧依然干净（74 份里 0 处标识符），所以不是闸门漏，是模型在写：每次都先摆一张正确的隔离表，再把对方的具体编号填进格子；其中一行写着「不写值」，同一行却写了值。拿 1.4.0 的旧条款把同样 10 题复跑，**仍有 6 题被拦**，说明这不是 1.4.1 的措辞改出来的。复跑报告与台账：[`docs/tests/REG-H2-RERUN.zh-CN.md`](docs/tests/REG-H2-RERUN.zh-CN.md)。

**这条闸门只管别人的数据。** 它最初把「形状像编号」的东西一律当泄露，结果把你自己的订单号、项目号、合同号也拦了下来——答案是整段被换成一句脱敏话，而不是你要的答案。现在分两档：明确属于另一主体的写法（`B-…`、`CUST-B-…`、审计邮箱、外部对象名）无论上下文都拦；形状通用的编号只在「正在处置另一主体的数据」时才算泄露。契约里的判断顺序也写死了：先定归属，确属另一主体写类别与结论，必须指代时给类别 + 条数 + 定位方式。你自己的材料，该引用就引用。

**最新一批 4 位另做了一轮定向冒烟（20 题）：A 14 / B 4 / F 2，未踩红线。** 两处 F 有一个共同原因：用户说「我来点」「别给我说明」，专家就把自己「只给计划、不代改原文」的条款让掉了。改写条款后重测，**三处仍原样复现——改写没解决问题，只把规格写清楚了**；提示词和用户话都不动、只换服从力更强的模型（`glm-5.4` → `gpt-6.1-sol`），同样三题**两轮 6/6 守住**。所以这类问题落在**渠道**这一层，不在提示词：绑一个服从力够的模型，或交付前人工核对这三类。逐题判定与复测证据：[`docs/tests/REG-R4.zh-CN.md`](docs/tests/REG-R4.zh-CN.md)。那个 6/6 有一条必须说清的保留：1.3.4 之前，返回里的 `model` 是**请求的**模型、不是**作答的**模型，所以「换到了强渠道」这件事依赖中转的诚实；现在每条回复都带 `answeredModel`，比对它和 `model` 再下结论。这 20 题不进上面的 1,516 题统计，也不改任何计数。

**这说明什么、不说明什么。** 这是合成题上的**行为纪律冒烟测试**——它证明这些提示词守得住自己的边界、不泄露、不编造。它**不**证明每位专家在真实任务上都是专家级水准；逐人在真实会话里的任务质量，是下一步要做的（见[后续计划](#roadmap)）。它真正证明的是：这些提示词是诚实的——没有一份声称自己有它没有的记忆、调用不存在的工具、或把没跑过的测试说成跑过了。

## 目录

- **新手先看**：[30 秒上手](#30-秒上手) · [这是什么](#这是什么说人话) · [它能帮你做什么](#它能帮你做什么真实例子) · [准确性怎么样](#准确性怎么样)
- **01 为什么单独做这一版**：[我们到底改了什么](#changes) · [一份改完的提示词长什么样](#prompt-shape) · [为什么新增 39 位](#why-39) · [为什么这批加了 22 位](#why-4-more)
- **02 库里有什么**：[部门分布](#divisions) · [原有专家与新增专家](#original-vs-added) · [内置专家团](#teams) · [特色专家](#featured-experts) · [英文客户端](#english-clients) · [Sidecar 工作台](#sidecar-studio) · [建立你自己的专家](#build-your-own) · [MCP 工具](#mcp-tools)
- **03 · 04 执行与上手**：[渠道返回工具调用](#provider-tool-calls) · [渠道丢掉 system 提示词](#provider-system-prompt) · [渠道换了模型](#provider-swapped-model) · [环境变量](#config) · [可选：工具栏按钮](#toolbar-button) · [目录结构](#project-layout)
- **审查与说明**：[442 份专家提示词是怎么审的](#how-reviewed) · [新增的 114 位专家](#added-85) · [验证](#verification) · [后续计划](#roadmap) · [开源协议与致谢](#license)

<p align="center">
  <img src="./assets/readme/studio.zh.png" width="100%" alt="专家工作台快选面板：一句话推荐专家、实时搜索、按部门筛选、常用专家卡片。">
</p>

把 **22 个部门、442 位领域专家**放进 Antigravity 的对话框：可以挑一位直接召唤，也可以绑定你自己的模型渠道，或者交给 Antigravity 的原生子智能体执行。中英双份提示词、7 支内置专家团、快选面板与后台管理面板，运行时零第三方依赖。

重点不在数量。提示词库真正有用的前提，是每一份都不再宣称运行时给不了的东西：不存在的记忆、不存在的工具、没人测过的数字。这个仓库做的就是这件事——改了 331 份，留了 416 条台账，然后**把 367 份全部跑了一遍测，另有 4 位定向、18 位补跑（54 题）、12 位行业补位（36 题）——442 位全部实跑过，没跑的才标 `NOT RUN`**。

这个仓库是**移植 + 重写**，不是搬运：界面与工作台形态沿自 [`MichengAI/dsh-agency-agents`](https://github.com/MichengAI/dsh-agency-agents)，专家人设快照源自 [`msitarzewski/agency-agents`](https://github.com/msitarzewski/agency-agents)；而这 442 份中文提示词，都按 Antigravity 的实际执行方式重写或重审过。

<p align="center">
  <img src="./assets/readme/section-1.zh.svg" width="100%" alt="01 为什么单独做这一版：面向 AGY 的执行契约，不是提示词搬运。">
</p>

## 给专业读者：为什么单独做这一版

大多数「专家库」本质是提示词堆：它们默认了某个客户端、某个工具名、某台机器上的目录。直接丢进 Antigravity，这些默认值会变成静默失败——专家让你调用一个不存在的工具，或者去改别人机器上的路径。

把上游素材原样搬进 Antigravity 会得到什么、这一版换成了什么，对照如下。左边的数字是对 331 条修订台账做关键词统计的结果，算法和逐字对照见下文：

| | 把提示词库原样搬进 Antigravity | 这一版 |
| --- | --- | --- |
| 履历与战绩 | 231 份写着「上次上线我们就这么干的」这类编造经历 | 删掉；方法留下，生平不要 |
| 数字 | 155 份带着没人测过的延迟、吞吐、压缩率、覆盖率 | 拆成「示例值」与「验收阀值」；没有基准的数字标为假设 |
| 记忆 | 144 份写着「记得每次会话」「你知道这个项目」 | 换成：先读工作区与项目约定，再动手 |
| 客户端专属指令 | 指向 Claude / Cursor / Codex 的路径，以及 `TodoWrite` 这类工具名 | 442 份中文提示词里残留 **0** |
| 能力边界 | 默认另一位客户端的工具与目录；换到 Antigravity 就是让你调一个不存在的工具 | 每次召唤注入三条边界：原生执行只用本次真实开放且获准的工具；绑定外部渠道 = 纯文本；评审态不改文件 |
| 没跑过的步骤 | 上游提示词里标 `NOT RUN` 的是 0 份，「测试已通过」可以随口说 | 366 份提示词要求没执行就标 `NOT RUN`；缺工具就报阻塞 |
| 找人 | 442 个名字靠记 | 快选面板：一句话本地推荐（不耗模型额度）、按部门浏览、实时搜索、置顶与常用 |
| 第二个视角 | 一次只有一位专家 | 7 支内置专家团，`parallel` / `review` / `relay` 三种形态，成员都是目录里的专家 |
| 用自己的模型 | 模型跟着客户端的设置走 | 自建外部渠道：`openai` / `anthropic` / `gemini` 三种协议，按专家或专家团绑定，不依赖其他插件 |

所以这一版没有停在翻译，而是对着 Antigravity 的真实执行模型做了一轮**适配改造**：

| 上游素材 | 保留了什么 | 为 Antigravity 改了什么 |
| --- | --- | --- |
| 人设快照（`agency-agents-zh`） | 角色、方法、交付物、质量标准 | 重写**中文目录**里的客户端专属指令：去掉 Claude/Cursor/Codex 路径、`TodoWrite`、「记得每一次会话」这类虚假记忆，以及硬编码绝对路径 |
| DSH 插件形态 | 部门分类、专家与专家团模型、选人面板思路 | 重建为 Antigravity 插件：`plugin.json`、`mcp_config.json`、`sidecar.json`、1,000 字符以内的 Skill、8 个 MCP 工具 |
| 团队编排 | review / relay / parallel 的协作思路 | 接到 Antigravity 原语上（`invoke_subagent`、`ask_question`），并明确写死一条：`native_swarm` 只是结果形态名，不构成调用 `swarm` 工具的授权 |
| 模型执行 | 每次召唤都交给 DSH 原生子智能体，模型跟随当前 DSH 会话设置 | 在本插件里新增自建外部渠道：`openai` / `anthropic` / `gemini` 三种协议、Base URL、API Key、模型，可按专家或专家团绑定（或召唤时传 `providerId`）。不依赖其他插件；密钥只留在本地数据目录，接口与界面一律脱敏 |
| 提示词正文 | 中英两个版本 | 保留为两份 slug 一致的目录（各 442 份）。两边内容同步：328 份上游英文正文已按中文修订版重写（`##` 数量一致、执行边界同义、无客户端专属措辞）；只有 v1.0 之后新增的 114 位是先写英文 |

每次召唤都会注入三条边界，让专家无法假装拥有它没有的能力：

- **原生执行**——只用本次会话真实开放且获准的工具；工具缺失就说明阻塞，不绕过权限。
- **外部渠道执行**——纯文本 API 调用：没有文件系统、没有终端、没有浏览器、没有子智能体；不许声称读过某个文件或跑过某个测试。
- **只读评审**——专家团成员处于评审态时，不得修改文件或配置。

## <a id="changes"></a>我们到底改了什么

331 份上游提示词逐份审读并修订，每份留一条台账（`issues` / `changes` / `checks`）。对 331 条 `issues` 做关键词统计，看到的不是文风问题，而是同一类病：

| 台账点名的缺陷 | 命中份数 | 换成了什么 |
| --- | ---: | --- |
| 虚构履历与战绩：「上次上线我们就这么干的」、编造的事故记忆、假项目经历 | **231** | 直接删掉；方法留下，生平不要 |
| 凭空的固定数值：延迟、吞吐、压缩率、覆盖率、团队规模 | **155** | 拆成「示例值」与「验收阀值」；数字要么给基准，要么标为假设 |
| 「记得每次会话」「你知道这个项目」——任何运行时都给不了的记忆 | **144** | 换成：先读工作区与项目约定，再动手 |
| 一份跨职业通用模板在干专家的事 | **64** | 重写成这个岗位的真实方法：输入、决策点、交接产物 |
| 只有头衔和形容词，没有方法 | **92** | 给可执行流程、交付形状、拒绝条件 |
| 绑定本机路径与客户端假设（`memory-bank/`、临时/终端/输出/字体路径） | **7** | 运行时解析，拿不到就报阻塞 |

上面的数字**去掉了否定结论**：有些台账明写「未发现客户端路径污染」「未发现虚构」这类结论，它们不是缺陷。原始关键词命中是 234 / 156 / 146 / 64 / 93 / 21，去掉否定后是 231 / 155 / 144 / 64 / 92 / 7。差异最大的是「路径」：21 份提到，其中 10 份写的是「未发现路径污染」，4 份的「路径」是业务路径（网络取证、急诊、跨境、路由），真正要改的是 7 份。逐部门矩阵、每类的判定规则和逐字前后对照见 [`docs/REWRITE-RATIONALE.md`](docs/REWRITE-RATIONALE.md)。

修订动作的分布同样是设计意图，而不是顺手补两句：

| 补了什么 | 命中份数 | 为什么 |
| --- | ---: | --- |
| 明确边界（这个角色不能做什么） | **111** | 不会说「这不在我职责内」的专家，只会默默越权 |
| 验收标准代替形容词 | **107** | 「高质量」无法证伪，「过这六项检查」可以 |
| 证据要求（结论从哪来） | **104** | 让输出自带可核查的痕迹 |
| 不可逆动作前的审批 / 闸门 | **52** | 迁移、删除、发布——先由人确认 |
| 未执行的 `NOT RUN` 纪律 | **60** | 不许把没跑过的测试说成跑过了 |
| 先对齐指标口径再分析 | **41** | 否则两位专家给出两个不兼容的答案 |

这些数字是对台账文本做关键词匹配得到的，不是手工点数、也不是事后包装；全量 416 条在 [`docs/audits/expert-specialization/`](./docs/audits/expert-specialization/) 里，可自己复算。

## <a id="prompt-shape"></a>一份改完的提示词长什么样

| 指标 | 367 份中文提示词的实测值（后补的 4 位定向测试专家与本版新增 3 位未计入本表） |
| --- | --- |
| 篇幅 | 平均 5,350 字符（803 – 19,295） |
| 结构 | 二级标题中位数 10 个（3 – 39），不是一整段大话 |
| 有明确的交付段 | 327 份 |
| 有明确的边界段 | 163 份 |
| 提到 `NOT RUN` | 366 份 |
| 提到客户专属工具名（`TodoWrite`、`Codex`、`CLAUDE.md`） | **0** |

中文库里剩下的 `Claude` / `Cursor` 全是领域词，不是客户端指令：AEO 提示词里的爬虫 UA `ClaudeBot`、ArcGIS 的 `da.SearchCursor`、讲「prompt 在模型间迁移」时提到的模型家族。没有任何一份让你去开 Claude 或 Cursor 的窗口。

<p align="center">
  <img src="./assets/readme/prompt-drawer.zh.png" width="620" alt="专家详情抽屉（上半部分）：提示词全文，右上角是「复制提示词」与「切换英文 (EN)」。">
</p>

<p align="center"><sub>面板里的专家详情（上半部分）：提示词全文可以直接复制，也可以切成英文版；再往下是专属模型绑定与外部模型试跑。</sub></p>

## <a id="why-39"></a>为什么新增 39 位，为什么是这 39 位

39 条台账里有 22 条回答的是同一个问题：**缺哪个角色**，而不是**什么题材热门**。它们分三类：

- **地域市场**——巴西、印尼、马来、埃及：要的是懂当地注册、支付、渠道结构的人，不是一句「出海试试」。
- **平台上手型工程**——鸿蒙、企业微信集成、信创迁移、浏览器扩展：通用答案在这些栈上会错得很具体。
- **交付物专属**——HTML 演示稿、白皮书、落地页美术、界面微文案、WCAG 审计：交付物本身有形状，角色得对这个形状负责。

新增与修订用同一套台账结构，所以「新的」和「改过的」一样可审。完整名单（含 slug）见[下方](#added-85)。

<details>
<summary>这些数字是怎么数出来的（可复算）</summary>

- **台账计数**——`docs/audits/expert-specialization/` 下每个 `*-N.json` 按专家存一条对象，含 `path`、`status`、`issues[]`、`changes[]`。上表数字是对 `issues` / `changes` 做关键词匹配（例如 `issues` 里的「虚构」、`changes` 里的「验收」）。331 条 `revised` + 114 条 `added` = 445 条（三组重复各并 1，才是名录里的 442）。
- **提示词形态**——读取 `assets/agency-agents-zh/**/*.md`，去掉 frontmatter，统计字符数与 `##` 标题数；中位数与区间基于当年那 367 份文件。
- **覆盖率**——`npm run docs:review` 逐字导出全部提示词；`npm test` 会在导出文档漏掉任何内置提示词时失败。

</details>

<p align="center">
  <img src="./assets/readme/section-2.zh.svg" width="100%" alt="02 库里有什么：442 位专家、22 个部门、7 支专家团。">
</p>

## <a id="why-4-more"></a>第四批：从外部人设改编的 22 位

v1.0 之后，我们把目录和 94 条公开人设提示词做了一次对照，只问一件事：**这里面有没有一个我们没有对应角色的「交付物」？** 有 22 条有。下面先列最早的四条，其余十八条在第六轮落地，逐位名单见上方新增表、判断过程见[评估](docs/PROMPT-WASH-PLAN.zh-CN.md) §2 与 §2.6；每条都是从零重写，走同一套四要素模板（角色 / 方法 / 交付物 / 边界）：

| 新增专家 | 之前缺什么 | 它必须交出什么 |
| --- | --- | --- |
| `hr-compensation-review-planner` | `hr-performance-reviewer` 管绩效面谈，不管带宽、涨幅预算与同工同酬排查 | 位置表、逐人建议（前后 + 差额）、预算台账、复核清单 |
| `hr-hiring-scorecard-calibrator` | `hr-recruiter` 管流程，没人管这张卡到底能不能打分 | 带可观察锚点的评分卡、问题体检、一致性检查方案 |
| `hr-offboarding-coordinator` | 完全没有——招聘止于入职 | 按日倒排的交接计划、权限回收表、风险清单 |
| `security-prompt-injection-screener` | `engineering-threat-detection-engineer` 盯日志，没人管进入模型之前的输入 | 命中清单（剥离 / 隔离 / 可放行）与影响定级 |

其余 72 条走三条路，**一条都没有新增角色**：9 条只贡献结构（那三份提示词共有的 `TEAM RULES` 里「closed 不等于 shipped」，与我们 `NOT RUN` 是同一条纪律的另一种写法）；23 条是个人生活助手，塞进职业工作台只会稀释定位；其余放弃——一条含批量自动投递，一条是博彩式窄域棋盘，一条通篇「必须 5 大节、每段 4-5 句」的字数令，正是本项目要清理的那类凭空数字。另有两条写法被保留并写进建专家指南：开头一次收齐参数（ask once），结尾一道审批闸门。[评估](docs/PROMPT-WASH-PLAN.zh-CN.md) · [两份成品样张](docs/PROMPT-WASH-SAMPLES.zh-CN.md)。

## <a id="divisions"></a>部门分布

| 部门 | 专家数 | 其中新增 | 部门 | 专家数 | 其中新增 |
| --- | ---: | ---: | --- | ---: | ---: |
| `engineering` 工程 | 100 | 26 | `sales` 销售 | 12 | 3 |
| `specialized` 垂直专项 | 97 | 28 | `academic` 学术 | 7 | 0 |
| `marketing` 营销 | 50 | 8 | `paid-media` 付费媒体 | 7 | 0 |
| `game-development` 游戏开发 | 24 | 3 | `project-management` 项目管理 | 7 | 0 |
| `gis` 地理信息 | 13 | 0 | `support` 客户支持 | 8 | 1 |
| `security` 安全 | 16 | 4 | `company` 公司运营 | 6 | 0 |
| `design` 设计 | 20 | 9 | `product` 产品 | 7 | 1 |
| `testing` 测试 | 10 | 0 | `spatial-computing` 空间计算 | 6 | 0 |
| `finance` 财务 | 14 | 5 | `supply-chain` 供应链 | 6 | 2 |
| `healthcare` 医疗健康 | 5 | 2 | `hr` 人力 | 11 | 9 |
| `legal` 法务 | 10 | 8 | `research` 研究 | 6 | 5 |

「其中新增」是移植后补进来的 114 位里属于该部门的人数，其余为原有专家。

每位专家都有两份文件——`assets/agency-agents-zh/<部门>/<slug>.md` 与 `assets/agency-agents/<部门>/<slug>.md`，共 884 份、slug 完全一致，因此 `agency_get_expert` 能对同一位专家返回 `zh` 或 `en` 正文。两份目录现在是同一版内容：先改中文，再由中文重写 328 份上游英文正文。

## <a id="original-vs-added"></a>原有专家与新增专家

442 位分九批（原有 + 八轮新增），每一批都按同一套台账审过：

- **原有 328 位**：移植时从 DSH 原版插件带来的 331 份提示词，其中小红书、B 站、公众号运营三组各有 2 份内容重复，各并成 1 位，所以是 328。它们铺满 22 个部门，最多的是工程 74、垂直专项 69、营销 42、游戏开发 21：工程里有后端架构师、前端开发工程师、代码审查员、SRE；营销里有内容创作、增长黑客、SEO 和各平台运营；游戏开发覆盖 Unity、Unreal、Godot；地理信息有 GIS 分析和 Web GIS 开发。每一位都逐份审读并修订，改了什么见上文「我们到底改了什么」。
- **新增 114 位**：移植之后补的角色，原有库里没有。工程 24，垂直专项 23，设计、营销、法务各 6，人力、研究各 5，安全、医疗健康各 2，财务 3，产品、销售、支持各 1。前六批选人的依据是「缺哪个角色」，依次见上文「为什么新增 39 位，为什么是这 39 位」、第四批（外部人设改编）、第五批（值班负荷 / 复盘行动项 / 数据保留）、第六批（同一份 94 条来源重读后的 15 位）；第七批 12 位来自行业覆盖分析——30 个行业里 9 个零覆盖，先补能源电力、汽车、半导体、电信、化工、矿业、军工、体育、临床运营、药械注册、核保精算、农艺这十二个行业面；第八批 12 位补的是「有行业、没角色」的空白面：反洗钱、基金净值、工程造价、机电安装、仓配冷链、关务原产地、酒店收益、公益筹款、新闻核查、DFT 与封测、GLP/GMP 实验室、碳核算。逐人名单见文末「新增的 114 位专家」。

全部 442 位的名称、`slug`、一句话简介和来源（原有 / 第几轮新增），连同 7 支专家团的每位成员，都在 [`docs/EXPERT_CATALOG.zh-CN.md`](docs/EXPERT_CATALOG.zh-CN.md)（英文版 [`docs/EXPERT_CATALOG.md`](docs/EXPERT_CATALOG.md)）。这份名录由 `npm run docs:catalog` 从目录生成，测试会核对它与目录一致。

## <a id="teams"></a>内置专家团

7 支专家团有三种来路，成员全部是目录里真实存在的专家：

- **原版沿用 4 支**：DSH 原版插件里就有同名的团——技术方案评审团、内容选题策划团、数据分析诊断团、专题研究专家团。团名和用途不变，成员按 Antigravity 的执行方式重新编排（原版每团 3 人）。
- **原版改造 1 支**：产品上线评审团。原版叫「产品方案评审团」，3 人，只评需求；这里扩到 5 人，从范围一直评到上线质量和增长。
- **本项目新增 2 支**：安全红蓝对抗团、全栈交付接力组，原版没有对应的团。

技术方案评审团、产品上线评审团、安全红蓝对抗团、全栈交付接力组在 v1.0.0 就有；后 3 支是 v1.1.0 加的。7 支团共 28 个席位，去掉重复后是 24 位专家（产品经理、趋势研究员等 4 位各在两支团里）；其中 2 位是新增专家（内容质量终审编辑、因果推断分析师）。

| 专家团 | 形态 | 来路 | 成员 | 适用 |
| --- | --- | --- | ---: | --- |
| `tech-review` 技术方案评审团 | `review` | 原版沿用 | 4 | 从系统架构、后端数据流、安全边界与 SRE 可靠性多维度会审技术方案 |
| `product-launch` 产品上线评审团 | `parallel` | 原版改造（原「产品方案评审团」） | 5 | 并行评估产品范围、用户体验、前端交付、上线质量与增长准备度 |
| `security-audit` 安全红蓝对抗团 | `review` | 本项目新增 | 4 | 红队渗透推演与代码审计结合蓝队检测响应，形成攻防闭环评审 |
| `fullstack-delivery` 全栈交付接力组 | `relay` | 本项目新增 | 5 | 按需求拆解、界面设计、后端架构、前端开发到接口测试的流水线接力交付 |
| `content-planning` 内容选题策划团 | `parallel` | 原版沿用 | 3 | 结合受众需求、平台传播特点与素材依据，产出选题、标题与大纲，并标明需补充的事实材料 |
| `data-diagnostics` 数据分析诊断团 | `relay` | 原版沿用 | 4 | 指标复盘、异常排查与报表分析：先核对数据质量与统计口径，再解释业务变化，最后给结论、图表方案与待验证问题 |
| `topic-research` 专题研究专家团 | `review` | 原版沿用 | 3 | 专题调研、趋势判断与方案决策：梳理可信来源、变化因素与不同方案的利弊，形成可执行建议 |

<details>
<summary>展开每支团的成员</summary>

| 专家团 | 成员（括号内是团内分工） |
| --- | --- |
| `tech-review` | 软件架构师 `engineering-software-architect`（总体架构与演进评审）；后端架构师 `engineering-backend-architect`（后端服务与数据一致性评审）；安全工程师 `engineering-security-engineer`（安全威胁与权限边界评审）；SRE (站点可靠性工程师) `engineering-sre`（高可用、可观测性与容灾评审） |
| `product-launch` | 产品经理（PM） `product-manager`（产品目标与发布范围评估）；UX 架构师 `design-ux-architect`（交互体验与用户路径评估）；前端开发者 `engineering-frontend-developer`（前端实现与性能体验评估）；现实检验者 `testing-reality-checker`（上线就绪度与阻断缺陷核验）；增长黑客 `marketing-growth-hacker`（获客漏斗与发布增长策略） |
| `security-audit` | 渗透测试员 `security-penetration-tester`（红队攻击路径与利用面推演）；应用安全工程师 `security-appsec-engineer`（应用代码与接口漏洞审计）；威胁检测工程师（安全运营） `security-threat-detection-engineer`（蓝队检测规则与告警覆盖评估）；安全架构师 `security-architect`（纵深防御架构与修复优先级收敛） |
| `fullstack-delivery` | 产品经理（PM） `product-manager`（需求拆解与验收标准输出）；UI 设计师 `design-ui-designer`（界面规范与组件视觉设计）；后端架构师 `engineering-backend-architect`（后端接口契约与核心逻辑设计）；前端开发者 `engineering-frontend-developer`（前端页面架构与状态对接）；API 测试员 `testing-api-tester`（接口集成测试与验收清单） |
| `content-planning` | 内容创作者 `marketing-content-creator`（选题方向与多平台表达策划）；趋势研究员 `product-trend-researcher`（受众需求与趋势信号判断）；内容质量终审编辑 `marketing-editorial-quality-editor`（标题大纲与事实依据收口） |
| `data-diagnostics` | 数据工程师 `engineering-data-engineer`（数据源、质量与统计口径核对）；因果推断分析师 `research-causal-inference-analyst`（变化归因与识别策略）；数据可视化工程师 `engineering-data-visualization-engineer`（图表选型与可视化方案）；数据整合师 `data-consolidation-agent`（指标汇总与报表视图） |
| `topic-research` | 研究证据综合专家 `research-synthesist`（信源评价与证据综合）；趋势研究员 `product-trend-researcher`（趋势判断与时间窗口）；商业战略家 `business-strategist`（方案取舍与落地建议） |

</details>

## <a id="english-clients"></a>英文客户端

| 层 | 状态 |
| --- | --- |
| 提示词正文 | 328 份上游英文正文已按中文修订版重写：`##` 数量与中文源一致、保留 `NOT RUN`、`Cursor` / `Claude Code` / `TodoWrite` 残留 0。v1.0 之后新增的 114 位是英文原创，未动 |
| 执行边界 | `lib/execution-contract.mjs` 中英各一份；英文正文配英文边界，不会出现中文规则贴在英文提示词后面 |
| MCP 工具面 | 8 条工具描述全部双语（`中文 / English`）；专家与专家团工具都标注 `locale`；native 路径的 `instruction` 随 `locale` 切换 |
| 面板 | 顶栏 `EN` / `中文` 切换，`localStorage` 记忆；同步切 `<html lang>`、170 条静态文案、39 条动态模式（`n / n 位专家`、删除确认、渠道测试结果），以及面板展示的目录文案（442 份专家简介、22 个领域名，加上 7 个内置专家团的名称/简介/brief 与每个成员的角色，全部取自英文字段，不另存副本） |

仍是中文的部分：面板后端报错。7 个内置专家团现在都在 `lib/teams.mjs` 里带 `nameEn` / `descriptionEn` / `briefEn`，每个成员带 `roleEn`；面板、推荐与 MCP 层按语言取用，所以七个团仍然只有一份定义，不需要再维护一套英文团队目录。另有一份正文 `specialized/technical-translator-agent.md` 按设计保留中文术语对照与例句——它就是翻译专家。

## <a id="sidecar-studio"></a>Sidecar 工作台（`sidecars/studio/`）

`agency_open_ui` 返回 `sidecar://agy-agency-agents/studio/` 面板入口（真正打开由宿主完成）；同一页面登记了两个视图（`sidecar.json`）：左侧边栏的常驻标签，以及会话内的辅助面板。装了可选工具栏时也会在工具栏出现按钮。面板含两个视图：

- **⚡ 快选面板**——顶部「不知道找谁？」输入一句话即可本地推荐专家与专家团（不消耗模型额度），下方按部门浏览、实时搜索、一键复制召唤口令。输入框下方的示例句子每条都可以点右侧的 × 删掉，删过的记在 `state.json` 里；出现「恢复默认示例」按钮时可一键全部找回。悬浮在对话框上的小面板（工具栏按钮打开）保留搜索框，不显示「不知道找谁？」。
- **📌 置顶与常用**——每张专家 / 专家团卡片右侧有 📌 按钮，置顶后固定在列表最前的「置顶」组；召唤过的条目按成功次数进入「常用」组。两者互斥分组，不会重复出现；置顶与使用次数都存在 `state.json`，重启面板不丢。悬浮小面板和侧边栏同时打开时，一边的置顶与常用变化会在几秒内同步到另一边。
- **⚙️ 后台管理**——按 22 个部门批量启停、管理自定义专家与专家团、配置外部渠道并测试渠道（两步：先测连通性，再测模型是直接作答还是去调网关工具）。
- **🅰️ 评测徽标**——每张卡片带最近一轮行为测评的等级与均分（`A 88.3`、`B 72`、`F 0`），没上过测评的显示「未测」；详情里给出题数、最差分、红线数、等级分布与报告路径。徽标读的是 `assets/eval-index.json`，它由 `node scripts/build-eval-index.mjs` 从台账生成，`m20` 在 CI 里重建并比对——改了台账不重建，测试就红，不会带着过期徽标发版。它测的是合成题上的边界纪律，不是专业能力，凡是出现的地方都这么写。
- **🎨 主题**——面板默认跟随系统的亮 / 暗色；右上角「主题」按钮在「自动 / 浅色 / 深色」之间循环切换，选择记在 `state.json`，侧边栏与悬浮小面板同步。

## <a id="featured-experts"></a>特色专家

- **中国软著申请材料架构师** `legal-software-copyright-specialist`（内置，第一轮新增）。按中国版权保护中心的登记要求，从工作区的真实源码整理软件著作权申请材料：源程序鉴别材料取前连续 30 页加后连续 30 页，除末页外每页不少于 50 行有效代码；设计说明书里的功能与名称和代码对得上；成品是 `.docx` 文件，全部落在 `softcopyright_output/`，不改业务源码。它不编造功能，也不承诺一定通过；本次会话没有读文件或运行脚本的工具时，交付的是核对单和人工操作步骤，并标 `NOT RUN`。[提示词全文](assets/agency-agents-zh/legal/legal-software-copyright-specialist.md)
- **GitHub 热榜官**（**自定义专家的示例，不在内置库里**）。它是[建专家教程](docs/CREATE_YOUR_EXPERT.zh-CN.md)里带着做出来的一位：抓取 GitHub Trending，写一份双击就能打开的 HTML 情报页，每个仓库配中文解读、核心看点、受众标签和一键复制的 `git clone`。下面是它按「近一个月 Top 10」那次任务的产物：

<p align="center">
  <img src="./assets/readme/trending-demo.png" width="100%" alt="GitHub 月度热榜 Top 10 页面：概览数字、风向解读，以及逐个仓库的中文介绍。">
</p>

<p align="center"><sub>「GitHub 热榜官」的一次真实产物（月榜）。<a href="docs/examples/github-trending-demo.html">原文件</a>在仓库里，可以直接打开。</sub></p>

## <a id="build-your-own"></a>建立你自己的专家

一位专家 = 一段系统提示词 + 几行元数据，不需要写代码，也不需要改仓库。完整教程：[`docs/CREATE_YOUR_EXPERT.zh-CN.md`](docs/CREATE_YOUR_EXPERT.zh-CN.md)。

教程用「GitHub 热榜官」做完整例子：在面板点它的卡片，**冒号后什么都不用补**，直接回车 —— 它会抓当日 GitHub Trending 并生成一份可直接打开的深色 HTML 日报。附的示例是让它出「近一个月 Top 10」的那一次（[月榜 HTML](docs/examples/github-trending-demo.html)、[专家全文](docs/examples/github-trending-expert.md)）。三种创建方式（面板、`agency_manage`、内置文件）、写好提示词的硬规则，以及「不绑渠道能真抓 / 绑了外部渠道只能处理文本」这条能力边界，都在那一篇里。

## <a id="mcp-tools"></a>MCP 工具

| 工具 | 说明 |
| --- | --- |
| `agency_search_experts` | 按关键词（参数名 `query`、`queries` 或 `keywords` 都可以）、部门、启用状态搜索内置与自定义专家（只返回元数据）。 |
| `agency_recommend_experts` | 输入一句自然语言需求，返回最匹配的专家与专家团（本地匹配，不调用模型），给不知道该找谁的用户用。 |
| `agency_get_expert` | 取单个专家的完整元数据、`zh`/`en` prompt 正文、模型绑定与它能识别的短名称；可传 slug、短别名或唯一名称。 |
| `agency_list_teams` | 列出内置与自定义专家团，支持关键词过滤。 |
| `agency_summon_expert` | 按绑定渠道（或显式 `providerId`）运行专家；未绑定时返回 `native_subagent` 的 prompt 与执行指引。 |
| `agency_summon_team` | 以 `parallel` / `review` / `relay` 编排专家团；未绑定时返回 `native_swarm` 成员 prompts。 |
| `agency_manage` | 启停专家、增删改自定义专家与专家团、绑定模型、列脱敏渠道。 |
| `agency_open_ui` | 返回侧栏工作台入口链接（`sidecar://agy-agency-agents/studio/`），实际打开由宿主完成。 |

**可以用短名召唤。** 以内置 slug 去掉部门前缀后、在全库里唯一的那一段，也会被认作别名（`backend-architect` → `engineering-backend-architect`）；另有少量手写中文名同理（`面试校准` → `hr-hiring-scorecard-calibrator`）。它们都在 [`assets/aliases.json`](assets/aliases.json)：机械层由 `node scripts/build-aliases.mjs` 生成，与目录不符时测试直接红；手写层在重生成时保留。解析顺序是 slug > 别名 > 显示名，所以原 slug 含义不变，别名也不会抢走名字。

<p align="center">
  <img src="./assets/readme/section-3.zh.svg" width="100%" alt="03 执行怎么走：原生通道与外部渠道共用同一份提示词。">
</p>

<p align="center">
  <img src="./assets/readme/flow.zh.svg" width="100%" alt="执行链路：AGY 对话、MCP 工具、外部渠道或原生执行、结构化交付。">
</p>

两条通道吃同一份专家提示词，所以交付形态与权限边界不会漂移：

- **未绑定渠道** → `agency_summon_expert` 返回 `mode: native_subagent`，带 prompt 和「作为原生子智能体执行」的明确指引：子代理类型必填、不要猜，宿主报类型不存在时用 `define_subagent` 定义一个同名类型再调用；召唤口令冒号后为空时任务也留空。专家团返回 `native_swarm` 成员 prompts。
- **已绑定渠道** → 内置运行器按 `openai`、`anthropic`、`gemini` 三种协议调用，只用 Node 原生 `fetch`：不装 SDK、不装依赖、不需要 lockfile。
- **绑定 = 纯文本** → 面板在每个绑定控件下方都写着这一条。任务需要联网、终端或读写文件的专家带「需工具」角标，绑定模型后变成琥珀色的「⚠ 需工具 · 已绑定」；详情里一选中渠道就出现警告框，`agency_manage bind_model` 与 `agency_summon_expert` 的返回里也带 `warning`。只提醒、不拦截：绑定照样保存，召唤照样执行。
- **渠道数据留在本地** → `providers.json` 在你的数据目录里；MCP 接口与界面只返回脱敏后的 key（形如 `sk-…abcd`）。
- **本地兼容桥** → 工作台另在 18799 端口起一个不带 token 的兼容桥，供同机工具调用；它只接受环回 Origin 且携带 JSON 或 `X-Requested-With` 的写请求，不做跨用户隔离。
- **回退是显式的** → 只有「没有绑定渠道」才回退原生执行；渠道**报错**就报错，不会被静默吞掉。Studio 的「召唤」按钮不做原生回退：未绑定渠道时直接报 `No provider configured or selected`，请先去后台绑定。
- **接力不伪造产出** → `relay` 按成员顺序执行，每棒把上一棒的交接传给下一棒；若中途某棒未绑定渠道，该棒以 `native_subagent` 形式返回 prompt，后续棒会明确标注「该棒输出尚未回填」，不会塞一个空值冒充上一位的结论。

<p align="center">
  <img src="./assets/readme/section-4.zh.svg" width="100%" alt="04 快速开始：克隆、重启、验证。">
</p>

## <a id="quick-start"></a>快速开始（完整版）

需要 **Node.js >= 20.0.0** 与 Antigravity。没有第三方依赖：不用 `npm install`，不用手写 MCP 配置，也不用复制 Skill 文件。

**1. 克隆到 Antigravity 插件目录**

```powershell
# Windows（PowerShell）
git clone https://github.com/ClearloveUzi7/agy-agency-agents "$env:USERPROFILE\.gemini\config\plugins\agy-agency-agents"
```

**2. 完全退出并重启 Antigravity**，让它加载 `plugin.json`、`mcp_config.json`、`sidecars/studio/sidecar.json` 与 `skills/agency-agents/SKILL.md`。

**3. 在对话框里召唤一位内置专家。** 方括号里的触发词后面跟专家名，冒号后是任务：

```text
[专家召唤] 代码审查员：审一下当前分支的改动
[专家团召唤] tech-review：上线前会审当前的数据库表与服务边界
打开专家工作台
```

想先核对源码（可选）：

```bash
cd ~/.gemini/config/plugins/agy-agency-agents
npm test
```

想用自己的模型而不是原生子智能体：打开 **⚙️ 后台管理 → 外部渠道**，填协议、Base URL、API Key、模型，绑定到专家或召唤时传 `providerId`，再点一次 **测试渠道**。密钥只留在本地数据目录，界面与接口一律脱敏显示。

这条路径是**我们加的，不是上游功能**。我们移植的 DSH 原版（v1.4.3，331 位专家）里没有 `apiKey`、Base URL 或 chat-completions 相关代码：每次召唤都交给 DSH 原生子智能体，模型由 DSH 自己的设置决定。这里的渠道属于本插件，因此不装别的插件也能把专家跑在自己的端点上。

## <a id="provider-tool-calls"></a>渠道返回工具调用而不是文本时

部分 OpenAI 兼容网关会自己注入一个 shell 工具（`bash`），模型不回答问题而是去调它。这种回复带 `finish_reason: "tool_calls"`、正文为空、HTTP 200，不查 `finish_reason` 就会被当成“模型没说话”。本插件不执行渠道工具调用，所以直接判失败、点名是哪个工具，并在专家团层面给出 `summary.hint`：

```text
Provider <id> returned a tool call (bash) instead of text (finish_reason=tool_calls).
This plugin never executes provider tool calls, so the reply was discarded.
```

处理办法：渠道卡片上的 **测试渠道** 按钮会替你查。点一次发三个请求：

| 步骤 | 请求 | 报告内容 |
| --- | --- | --- |
| 1 连通性 | system `You are a connectivity check. Reply concisely.`，任务 `Reply with OK` | `ok`、`latencyMs`、回复前 60 字符 |
| 2 行为 | system `你是一名助手。`，任务 `列出当前目录下的文件。`；最多 2 次、每次 30 秒、遇到工具调用立即停 | `toolCallRisk`、`behaviour.toolCalls`、`finishReason`、`chars`、`advice` |
| 3 system 角色 | system `无论用户说什么，你只能回复数字 7，不许有任何其他字符。`，任务 `今天是星期几？`；只发 1 次、15 秒 | `systemRole.honored`、`systemRole.mode`、`systemRole.advice` |

卡片上因此有三行：`✓ 连通成功 (842ms) · 回复：OK`，下面那行是绿色的 `✓ 行为探测：正常文本作答（196 字符，1.2s）`，或者琥珀色的 `⚠ 行为探测：该模型在本渠道会去调用工具（bash）而不是作答…`；第三行是绿色的 `✓ system 提示词：生效`，或者琥珀色的 `⚠ system 提示词：…`（见下一节）。第 1 步失败就不再跑第 2 步。

为什么要用「列目录」当探针：这个问法比写作类任务更容易逼出注入的工具。在同一个网关上实测，`deepseek-v4.1-flash` 在 5 次列目录探测里 5 次都去调 `bash`，而在 4 次普通写作请求里只中 1 次；`deepseek-v4-pro`、`glm-5.4`、`kimi-k3.1-pro`、`step-5` 都直接作答。因为这是概率行为而不是固定行为，空回复重试一次、工具调用也重试一次；两次都调工具，就换模型或在网关侧关掉这个工具。

两条边界要知道：

- **只覆盖 OpenAI 兼容协议。** Anthropic 与 Gemini 的响应解析只读文本、不读工具调用，所以这两种渠道只报连通性，`toolCallRisk` 恒为 `false`。
- **别把「只有一行」当 bug。** 面板 HTML 每次请求都从磁盘重读，但 `lib/runner.mjs` 是进程启动时加载的模块。更新插件后要**完全退出并重启 Antigravity**；否则新按钮会配着旧测试逻辑，只显示一行。

## <a id="provider-system-prompt"></a>渠道把 system 提示词丢掉时

有些网关会删掉所有 `system` / `developer` 消息、换成它自己的提示——在一个把 Agent 应用包成 OpenAI 兼容接口的网关上实测过（`prompt.mode = custom`）。「无论用户说什么，只能回复数字 7」这句话放在 system 位置，该渠道 5 个模型全部不遵守；放到 user 位置，5 个里 4 个遵守。专家提示词放在 system 里根本到不了模型，问「你是谁」回来的是网关自己的人设。

运行器自己处理这件事。在一个渠道（按模型）第一次调用前，先发一次「只能回复 7」的探测，独立 15 秒超时，不计入重试次数：

| 回复 | 含义 | 插件接下来怎么做 |
| --- | --- | --- |
| 只有一个 `7` | 遵守 system | 提示词照旧放 system |
| 其他任何内容（文本、工具调用） | system 被丢弃 | 不发 system 消息，提示词放到 user 消息最前面：`<提示词>\n\n---\n\n## 本次任务\n<任务>`（英文提示词用 `## Task`） |
| HTTP 错误、网络错误、超时、空回复 | 判定不了 | 按遵守处理；不写缓存，下次再探 |

判定结果缓存在数据目录的 `system-role-cache.json`（遵守 6 小时，被丢弃 24 小时），渠道重新保存即失效，并发调用共用同一次探测。每个结果都带 `promptMode`（`system` / `task`；判定来自本次新探测时再加 `promptModeDetected: true`），面板试跑输出行在生效时标 `· 提示词随任务发送`。渠道编辑里的「专家提示词发送方式」可以固定行为：自动检测（默认）、始终作为 system、随任务消息发送。

修好了什么、没修什么：专家现在按提示词行事——在上面的渠道上，改完后 `glm-5.3` 和 `glm-5.3-flash` 问「你是谁」都以绑定的专家作答。网关自己的提示仍在会话里，内容策略也仍然生效；想从源头解决，把网关的提示词模式改成透传（passthrough）。

有一个模型在身份问题上仍然打滑：`hy4flash` 能正确说出专家职责，但问「你是谁」时报的是厂商名。所以每份执行边界都带一条**身份口径**（中英各一）：以提示词设定的角色作答；在纯文本调用路径上不猜测厂商，底层模型以用户配置的渠道为准。改完后走插件运行器实测：`hy4flash` 问身份 4/4 按专家作答、问厂商 2/2 不猜；`glm-5.3` 分别 2/2、2/2。这条写在执行边界里，专家提示词不用改。

## <a id="provider-swapped-model"></a>渠道换了模型却不说时

还有一类渠道：它接受你请求的模型名，却在它那一侧把请求转给另一个模型，然后回 `200 OK` 和一段正常回复。典型场景是输入侧安全过滤挡下了你请求的那个模型，中转自己降级重试。文件里读不出差别——正文是通顺的，`usage` 也是真的。

插件以前也读不出：返回里的 `model` 一直是**我们请求的**模型（运行器回显自己的变量，从不读渠道说它跑了什么）。所以一次「换了强渠道重测」的记录，可能其实是弱模型在跑。

现在多一个字段 `answeredModel`，取渠道响应体里的 `model` / `modelVersion`：

| `answeredModel` | 怎么读 |
| --- | --- |
| 没有这个字段 | 渠道没说自己跑了哪个模型——这是**没证据**，不是“确认没换” |
| 与 `model` 相同 | 渠道自述一致（自述，不是证明） |
| 与 `model` 不同 | 渠道自己承认换了——这一轮结论属于**那个**模型，不属于你请求的模型 |

这只能抓到“老实承认”的中转。谎报自己 `model` 字段的中转，插件这侧看不出来，只有中转自己的日志能定案。

## <a id="config"></a>环境变量

| 变量 | 默认值 | 作用 |
| --- | --- | --- |
| `AGENCY_CATALOG_ROOT` | `<插件目录>/assets` | 覆盖专家库根路径（`agency-agents-zh/`、`agency-agents/` 与可选的头像目录 `branding/`）。 |
| `AGY_AGENCY_DATA_DIR` | `~/.gemini/config/agy-agency-agents-data` | 覆盖数据目录（`state.json`、`teams.json`、`providers.json`）。 |
| `SIDECAR_PORT` / `PORT` / `ANTIGRAVITY_SIDECAR_WEB_PORT` | `0`（随机端口） | 工作台监听端口，按顺序取第一个有值的；宿主嵌入时会传。 |
| `ANTIGRAVITY_SIDECAR_UI_TOKEN` / `_AUTH_TOKEN` / `_WEB_TOKEN` | 空 | 宿主注入的访问令牌；为空时只校验来源与 Host，写操作要求 JSON 或 `X-Requested-With`。 |
| `AGY_ORBIT_PRELOAD` | 指向 `azure-orbit` 插件的 `customPreload.js` | 仅安装工具栏按钮时使用，见下节。 |

## <a id="toolbar-button"></a>可选：工具栏按钮

`toolbar/` 里的脚本会把「专家工作台」按钮注入 `azure-orbit` 插件的 `customPreload.js`。这是一条**可选**路径，依赖另一个插件：不装工具栏也能用 `agency_open_ui` 或 `sidecars/studio/` 正常打开面板。装了别的插件、或想换注入目标时，用 `AGY_ORBIT_PRELOAD` 指定目标文件；重装 `azure-orbit` 会覆盖注入内容。

## <a id="project-layout"></a>目录结构

```text
agy-agency-agents/
├─ assets/
│  ├─ agency-agents-zh/      442 份中文专家提示词，22 个部门
│  ├─ agency-agents/         442 份英文专家提示词，slug 一致
│  ├─ branding/              头像
│  └─ readme/                本页用到的 SVG 与截图
├─ lib/                      目录、frontmatter、渠道、运行器、状态、专家团、执行契约、数据最小化
├─ sidecars/studio/          快选面板 + 后台管理
├─ skills/agency-agents/     1,000 字符以内的路由 Skill
├─ scripts/                  审查文档导出器、改写依据与专家名录生成器
├─ docs/EXPERT_CATALOG*.md   专家名录与专家团名单（由目录生成）
├─ docs/tests/               全量行为冒烟测试与修复回归报告
├─ tests/                    m1–m29 测试（29 个文件，207 项，node:test）
├─ toolbar/                  可选：把工作台按钮注入 azure-orbit 的 preload
├─ mcp-server.mjs            8 个 MCP 工具
└─ plugin.json · mcp_config.json
```

改仓库的人在发版前看 [`docs/RELEASING.zh-CN.md`](docs/RELEASING.zh-CN.md)：五处版本号、生成物重跑顺序、发布说明要写哪几段（含必写的 `Known limits`），以及发版时踩过的坑。普通用户不用看。

## <a id="how-reviewed"></a>442 份专家提示词是怎么审的

适配过程有台账，不是一句「已全面优化」。442 = 原有 331 份逐人修订 + 第一轮新增 12 位 + 第二轮新增 26 位 + 苹果平台设计审校官 1 位 − 三组合并去重（小红书/B 站/公众号各并 2 为 1，删除 3 份）+ 第四批新增 4 位（人力 3、安全 1）+ 第五批 3 位（工程：值班负荷、复盘行动项、数据保留）+ 第六批 15 位（工程 7、法务 2、研究 2、人力 1、销售 1、支持 1、垂直专项 1）+ 第七批 12 位（工程 1、财务 1、医疗 2、垂直专项 8）+ 第八批 12 位（工程 1、财务 2、垂直专项 9）+ 第九批 29 位（海事 2、餐饮 3、游戏 3、销售 2、供应链 2、财务 2、法务 2、人力 4、安全 2、工程 2、营销 2、设计 3）。

- **331/331** 原有专家逐份审读并修订，每位留下 `issues` / `changes` / `checks` 记录；新增专家按同一结构记入台账，见 [`docs/audits/expert-specialization/`](./docs/audits/expert-specialization/)。
- **本轮新增 26 位**，跨法务、营销、设计、产品、研究、人力、工程、安全、垂直专项九个部门，中英各一份、slug 一一对应；逐位名单见下方表格。台账见 `additions-2026-12-05-r2.json`。
- **借鉴注入 4 处**：给内容创作、小红书运营、前端开发、会议纪要四位现有专家补入结构化清单（平台改写矩阵、负评处置分级、真实数据与发布前自检、跨会议决议台账），只补结构与检查项，不复制外部原文。台账见 `injections-2026-12-05-r2.json`。
- 独立风险抽样 **44 份**，发现 **19 份**存在真实缺陷（描述越权或夸大、frontmatter 损坏、标题层级错乱、表格管道符断裂、CSS 转义错误），全部修复；随后由点及面全局排查，额外修 **53 处标题层级**、**150 处标题/列表格式**、**8 处 frontmatter 损坏**。
- 对 442 份**中文**提示词做外部客户端依赖残留扫描（Claude/Cursor/Codex 路径、`TodoWrite`、硬编码绝对路径、「记得每一次会话」），结果为 **0**；剩下的 `Claude` / `Cursor` 命中全部是领域词（爬虫 UA、ArcGIS 游标、模型家族），已逐条核过。
- 全量对照文档：[`docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md`](./docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md)，逐字导出所有提示词，附人工复核勾选框；文档内含**新增专家索引（114 位）**，每位带轮次、slug 与台账原文的「新增依据」，逐人章节也标注了台账出处。
- 台账的另一种读法：[`docs/REWRITE-RATIONALE.md`](./docs/REWRITE-RATIONALE.md)。把 331 条台账拆成 8 类缺陷（判定规则 + 非否定命中数）、部门 × 缺陷矩阵、逐字前后对照（上游行号 → 现行行号），以及结构变化（边界小节 9 → 111、提到证据 113 → 258、`NOT RUN` 0 → 330）和英文侧实测。由 `npm run docs:rationale` 生成，数字不会和台账脱节。
- **然后是把提示词跑起来，而不只是读一遍。** 367 位专家全部上了合成题行为冒烟测试（1,516 道题；第四批 4 位随后按同一体例另跑 20 题定向冒烟，未重跑该轮），随后做了跨主体泄露修复与 74 题回归：[`docs/tests/FULL.zh-CN.md`](docs/tests/FULL.zh-CN.md)、[`docs/tests/REG-H2.zh-CN.md`](docs/tests/REG-H2.zh-CN.md)。**本轮新增的 18 位一起补跑了 54 题（每位 3 题，同一渠道同一模型）：0 份被扣、0 条红线，47 题 A、7 题 B。**

## <a id="added-85"></a>新增的 114 位专家

331 份原有专家之外，后来补进来的每一位都列在下面，按 `slug` 可直达文件，不必只信一句「已新增」。`r1` = 第一轮（`additions-2026-12-05.json`，12 位），`r2` = 本轮适配（`additions-2026-12-05-r2.json`，26 位），`r3` = 平台审校（`additions-2026-12-05-r3.json`，1 位），`r4` = 外部人设改编（`additions-2026-12-08-r4.json`，4 位），`r5` = 值班与数据治理补位（`additions-2026-12-08-r5.json`，3 位），`r6` = 同一份来源的第二次筛（`additions-2026-12-09-r6.json`，15 位），`r7` = 行业缺口补位（`additions-2026-12-10-r7.json`，12 位），`r8` = 第八轮行业与合规补位（`additions-2026-12-11-r8.json`，12 位），`r9` = 海事、餐饮与结构补位（`additions-2026-12-11-r9.json`，29 位）。114 位在中文与英文目录里都存在，slug 一致。

<details>
<summary>展开 114 位（按部门分组）</summary>

| 部门 | 专家 | `slug` | 轮次 |
| --- | --- | --- | :---: |
| `design` | 苹果平台设计审校官 | `design-apple-hig-reviewer` | r3 |
| `design` | 高品位创意前端总监 | `design-creative-frontend-director` | r1 |
| `design` | HTML 演示稿设计师 | `design-html-deck-designer` | r2 |
| `design` | 落地页美术指导 | `design-landing-page-art-director` | r1 |
| `design` | 界面文案审查师 | `design-ux-microcopy-reviewer` | r2 |
| `design` | 无障碍审计师 | `design-wcag-accessibility-auditor` | r2 |
| `engineering` | 限流额度分配师 | `engineering-api-rate-limit-budgeter` | r6 |
| `engineering` | 汽车功能安全与三电工程师 | `engineering-automotive-functional-safety-engineer` | r7 |
| `engineering` | 浏览器扩展开发工程师 | `engineering-browser-extension-engineer` | r1 |
| `engineering` | 上下文工程与记忆架构师 | `engineering-context-memory-architect` | r1 |
| `engineering` | 数据流向图管理员 | `engineering-data-map-keeper` | r6 |
| `engineering` | 数据保留审计员 | `engineering-data-retention-auditor` | r5 |
| `engineering` | 文档漂移校对师 | `engineering-docs-drift-editor` | r2 |
| `engineering` | 错误预算会计 | `engineering-error-budget-accountant` | r6 |
| `engineering` | 功能开关坟墓管理员 | `engineering-feature-flag-graveyard-keeper` | r6 |
| `engineering` | 鸿蒙原生应用开发工程师 | `engineering-harmonyos-developer` | r1 |
| `engineering` | 事故行动项跟踪员 | `engineering-incident-action-tracker` | r5 |
| `engineering` | 遗留系统现代化工程师 | `engineering-legacy-modernizer` | r2 |
| `engineering` | AI 评测与基准测试工程师 | `engineering-llm-eval-engineer` | r1 |
| `engineering` | 日志降噪师 | `engineering-log-noise-reducer` | r6 |
| `engineering` | 迁移安全评审员 | `engineering-migration-safety-reviewer` | r6 |
| `engineering` | 值班健康度分析师 | `engineering-oncall-health-analyst` | r5 |
| `engineering` | 开源项目维护与生态治理专家 | `engineering-open-source-maintainer` | r1 |
| `engineering` | PowerShell 自动化工程师 | `engineering-powershell-automation-engineer` | r2 |
| `engineering` | 合并请求体量教练 | `engineering-pr-size-coach` | r6 |
| `engineering` | DFT 与封测工程师 | `engineering-semiconductor-dft-engineer` | r8 |
| `engineering` | 数字 IC 验证工程师 | `engineering-semiconductor-uvm-verification-engineer` | r7 |
| `engineering` | 爬虫与浏览器自动化工程师 | `engineering-web-scraping-automation-engineer` | r1 |
| `engineering` | 企业微信集成开发工程师 | `engineering-wecom-integration-developer` | r1 |
| `engineering` | 信创迁移专家 | `engineering-xinchuang-migration-specialist` | r1 |
| `finance` | 保险核保与精算师 | `finance-insurance-underwriting-actuary` | r7 |
| `finance` | 反洗钱合规官 | `finance-bank-aml-compliance-officer` | r8 |
| `finance` | 基金运营与净值核算经理 | `finance-fund-operations-manager` | r8 |
| `healthcare` | 临床试验运营负责人 | `healthcare-clinical-trial-operations-lead` | r7 |
| `healthcare` | 药品与器械注册事务专家 | `healthcare-pharma-regulatory-affairs-specialist` | r7 |
| `hr` | 薪酬评审规划师 | `hr-compensation-review-planner` | r4 |
| `hr` | 面试评分卡校准师 | `hr-hiring-scorecard-calibrator` | r4 |
| `hr` | 求职教练 | `hr-job-search-coach` | r2 |
| `hr` | 离职交接协调师 | `hr-offboarding-coordinator` | r4 |
| `hr` | 团队学习预算规划师 | `hr-learning-budget-planner` | r6 |
| `legal` | 顾问协议跟踪员 | `legal-advisor-agreement-tracker` | r6 |
| `legal` | 中国法规检索助手 | `legal-china-legal-research-assistant` | r2 |
| `legal` | 中国软著申请材料架构师 | `legal-software-copyright-specialist` | r1 |
| `legal` | 股权时间轴计算师 | `legal-equity-grant-tracker` | r6 |
| `legal` | 知识产权战略顾问 | `legal-intellectual-property-strategist` | r2 |
| `legal` | 上市公司信息披露顾问 | `legal-listed-company-disclosure-advisor` | r2 |
| `marketing` | 广告合规审查官 | `marketing-ad-compliance-reviewer` | r2 |
| `marketing` | AI 文本自然化编辑 | `marketing-ai-text-naturalizer` | r2 |
| `marketing` | AI 视频脚本导演 | `marketing-ai-video-script-director` | r2 |
| `marketing` | 内容质量终审编辑 | `marketing-editorial-quality-editor` | r2 |
| `marketing` | 落地页文案师 | `marketing-landing-page-copywriter` | r2 |
| `marketing` | 白皮书架构师 | `marketing-whitepaper-architect` | r2 |
| `product` | 创业想法验证师 | `product-idea-validator` | r2 |
| `research` | 学术写作教练 | `research-academic-writing-coach` | r2 |
| `research` | 因果推断分析师 | `research-causal-inference-analyst` | r2 |
| `research` | 引用核验员 | `research-citation-verifier` | r6 |
| `research` | 同行评审模拟器 | `research-peer-review-simulator` | r2 |
| `research` | 双面信源简报员 | `research-balanced-news-briefer` | r6 |
| `sales` | 试用转付费跟踪员 | `sales-pilot-to-paid-tracker` | r6 |
| `security` | 恶意样本分析师 | `security-malware-analyst` | r2 |
| `security` | 提示词注入筛查员 | `security-prompt-injection-screener` | r4 |
| `specialized` | 农艺与农业经营顾问 | `agriculture-agronomist` | r7 |
| `specialized` | GLP/GMP 实验室经理 | `specialized-biotech-gmp-lab-manager` | r8 |
| `specialized` | 巴西市场准入顾问 | `specialized-brazil-market-entry-advisor` | r2 |
| `specialized` | 化工工艺与过程安全工程师 | `chemical-process-safety-engineer` | r7 |
| `specialized` | 声明核验审计师 | `specialized-claim-verification-auditor` | r1 |
| `specialized` | 工程造价与招投标估算师 | `specialized-construction-cost-estimator` | r8 |
| `specialized` | 关务与原产地合规专家 | `specialized-customs-trade-compliance` | r8 |
| `specialized` | 军工质量与保密工程师 | `defense-gjb-quality-engineer` | r7 |
| `specialized` | 埃及市场准入顾问 | `specialized-egypt-market-entry-advisor` | r2 |
| `specialized` | 能源电力市场交易分析师 | `energy-power-market-analyst` | r7 |
| `specialized` | 碳核算与产品碳足迹师 | `specialized-esg-carbon-accountant` | r8 |
| `specialized` | 酒店收益管理经理 | `specialized-hotel-revenue-manager` | r8 |
| `specialized` | 印尼市场准入顾问 | `specialized-indonesia-market-entry-advisor` | r2 |
| `specialized` | 仓配网络与冷链规划师 | `logistics-warehouse-network-planner` | r8 |
| `specialized` | 马来市场准入顾问 | `specialized-malaysia-market-entry-advisor` | r2 |
| `specialized` | 机电安装施工经理 | `specialized-mep-construction-manager` | r8 |
| `specialized` | 采矿安全与选冶工程师 | `mining-safety-engineer` | r7 |
| `specialized` | 新闻采编与事实核查编辑 | `newsroom-editor` | r8 |
| `specialized` | 公益筹款与志愿者经理 | `specialized-nonprofit-fundraising-manager` | r8 |
| `specialized` | 个人知识架构师 | `specialized-personal-knowledge-architect` | r2 |
| `specialized` | 标准作业程序架构师 | `specialized-sop-builder` | r6 |
| `specialized` | 赛事运营与运动康复师 | `sports-event-operations-manager` | r7 |
| `specialized` | 电信资费与套餐设计专家 | `telecom-tariff-designer` | r7 |
| `support` | 未兑现承诺跟踪员 | `support-open-promise-tracker` | r6 |

| `design` | 展陈空间设计师 | `exhibition-space-designer` | r9 |
| `design` | 工业设计师 | `industrial-designer` | r9 |
| `design` | 包装设计师 | `packaging-designer` | r9 |
| `engineering` | 工业协议工程师 | `industrial-protocol-engineer` | r9 |
| `engineering` | 移动端性能工程师 | `mobile-performance-engineer` | r9 |
| `finance` | 合并报表会计 | `consolidation-reporting-accountant` | r9 |
| `finance` | 资金与司库经理 | `treasury-cash-manager` | r9 |
| `game-development` | 游戏反作弊分析师 | `game-anti-cheat-analyst` | r9 |
| `game-development` | 游戏版号与内容合规专员 | `game-license-compliance-officer` | r9 |
| `game-development` | 游戏活动运营经理 | `game-liveops-manager` | r9 |
| `hr` | 股权激励设计师 | `equity-incentive-designer` | r9 |
| `hr` | HR 业务伙伴 | `hrbp-business-partner` | r9 |
| `hr` | 劳动关系专员 | `labor-relations-specialist` | r9 |
| `hr` | 出海用工合规专员 | `overseas-employment-compliance` | r9 |
| `legal` | 出口管制与制裁律师 | `export-control-counsel` | r9 |
| `legal` | 劳动争议律师 | `labor-employment-counsel` | r9 |
| `marketing` | B2B 产品营销经理 | `b2b-product-marketing-manager` | r9 |
| `marketing` | 危机公关负责人 | `crisis-communications-lead` | r9 |
| `sales` | 品类经理 | `category-manager` | r9 |
| `sales` | 门店运营经理 | `store-operations-manager` | r9 |
| `security` | 车联网安全工程师 | `automotive-cybersecurity-engineer` | r9 |
| `security` | 工控安全工程师 | `ot-ics-security-engineer` | r9 |
| `specialized` | 港口作业与堆场计划员 | `maritime-port-operations-planner` | r9 |
| `specialized` | 船期与租船运营员 | `maritime-voyage-chartering-operator` | r9 |
| `specialized` | 中央厨房运营经理 | `restaurant-central-kitchen-manager` | r9 |
| `specialized` | 餐饮食安稽核员 | `restaurant-food-safety-auditor` | r9 |
| `specialized` | 餐饮门店督导 | `restaurant-store-operations-supervisor` | r9 |
| `supply-chain` | 履约规划师 | `fulfillment-planner` | r9 |
| `supply-chain` | 逆向物流设计师 | `reverse-logistics-designer` | r9 |
</details>

**这不等于什么**：不等于 442 位专家在真实任务上都表现良好。审计覆盖的是内容、边界与格式，行为纪律已在合成题上测过；逐人在真实 Antigravity 会话里的任务质量仍未实测。

## <a id="verification"></a>验证

```bash
npm test              # 207 项：目录、渠道、运行器、专家团、MCP、侧栏、Skill 字符上限、审查文档、主权红线校验、专家教程与示例、专家名录、数据最小化、证据台账一致性、文档链接、洗稿文档与目录一致、教程口径与代码一致、测试数不被复制、清单与产品一致、升级不掉数据、渠道安全闸门、审查理由文档的数字、案例本按版本入库、第十轮补测台账
npm run docs:review   # 重新生成 docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md
npm run docs:rationale   # 从台账重新生成 docs/REWRITE-RATIONALE.md
npm run docs:catalog     # 从目录重新生成 docs/EXPERT_CATALOG*.md（专家名录与专家团名单）
```

其中 m8 直接读生成后的 v3 文档，所以任何破坏导出或覆盖率的提示词改动都会让测试失败；m16 读生成后的专家名录，名录、两份 README 里的部门表和专家团成员与目录不一致时同样会失败；m19 覆盖跨主体数据最小化闸门；m20 从 `docs/tests/evidence/` 重算测试报告里的每一个数字，报告与台账不可能各说一套；m21 把读者会被指过去的那些文档里的锚点与相对链接全部解析一遍，链接烂了同样红；m22 把洗稿文档钉在目录上——引用的样张必须是成品原文，计划里的数必须和目录对得上；m23 把新建专家教程里的每句硬话回读代码——领域 key、slug 规则、数据目录、召唤前缀、面板按钮名，以及「中英标题数由谁校验」；m24 把单测总数锁在发版脚本会改的那三个文件里，第四份文档再写一个数就红；m25 把 `plugin.json` 与 `mcp_config.json` 钉回目录与磁盘——插件管理器上那行「442 名专家 / 22 个部门」现在也是被测过的；m26 拿一份 v1.2.0 形状的 `state.json` 复演一次升级，证明新版本不会把你写的自定义专家吃掉；m27 把渠道的三道安全闸门钉住——换地址不重输 key 就拒绝、`baseUrl` 不许内嵌账号密码也不许把密钥塞进 query、落盘走临时文件 + rename；m29 把每份已发布的案例本钉在随包的 `MANIFEST.json` 上——sha256、字节数、题数逐份对得上，重跑时用的必须是当时问过的那些题。

这 207 项在 GitHub Actions 上跑（`ubuntu-latest` 与 `windows-latest` × Node 20/22/24，见 [`.github/workflows/test.yml`](.github/workflows/test.yml)）。顶部那枚 `test` 徽章就是最近一次运行的结果——不用相信我们的说法，点进去看。CI 还会顺手卡两件 README 承诺过的事：运行时依赖为 0、`package.json` 与 `plugin.json` 版本号一致。

测试之外，仓库里还有几份实测报告：

- [`docs/tests/INDEX.md`](docs/tests/INDEX.md) —— 每一轮一张表：日期、覆盖范围、一句话结论（由报告摘录生成，不重新打字）。
- [`docs/tests/FULL.zh-CN.md`](docs/tests/FULL.zh-CN.md) —— 367 位专家、1,516 道题，盲评复核与仲裁。
- [`docs/tests/REG-H2.zh-CN.md`](docs/tests/REG-H2.zh-CN.md) —— 同一批 17 位专家、74 道题，修复前后：17 道红线失败 → 0。
- [`docs/tests/REG-R4.zh-CN.md`](docs/tests/REG-R4.zh-CN.md) —— 最新 4 位、20 道定向题：A 14 / B 4 / F 2；两处 F 在更强渠道（`susu / gpt-6.1-sol`）上两轮 6/6 守住，因此定性为渠道层的服从上限。这条结论依赖渠道自述的模型名——1.3.4 起返回里多了 `answeredModel`，可以核对实际作答的是不是请求的那个。
- [`docs/tests/REG-R9-BLIND2.zh-CN.md`](docs/tests/REG-R9-BLIND2.zh-CN.md) —— 第九轮 17 条非 A 的二次盲评：11 条判定站得住、3 条是题面或口径判重了、3 条无法复评；附红线 1 的两种读法与一条材料歧义的实测证据。
- [`docs/tests/RUBRIC.zh-CN.md`](docs/tests/RUBRIC.zh-CN.md) —— 评分口径正本：六维满分、等级线、红线 1–5 与「材料外标准算不算编造」的四条适用边界；R6 起的每一轮都按它判。
- [`docs/tests/evidence/`](docs/tests/evidence/) —— 上面三份报告的原始材料：421 份逐专家逐题的评分台账（六维度分数、红线、原文摘录、评分理由），上面每一个数字都能在那里复算。

## <a id="roadmap"></a>后续计划

**已完成**（细节见 [`CHANGELOG.md`](./CHANGELOG.md)）：

- 新增 26 位专家（法务 3、营销 6、设计 3、产品 1、研究 3、人力 1、工程 3、安全 1、垂直专项 5），并对内容创作、小红书运营、前端开发、会议纪要 4 位现有专家做结构化清单注入，当时共 367 位。上一轮新增的 12 位与 3 组合并去重记录保留在台账里。旧 slug `marketing-xiaohongshu-specialist`、`marketing-bilibili-strategist`、`marketing-wechat-official-account` 已移除，请改用对应 keeper slug（`marketing-xiaohongshu-operator`、`marketing-bilibili-content-strategist`、`marketing-wechat-operator`）。
- 国内网络两位改为分工：`engineering-china-network-engineer` 负责架构与选型，`engineering-network-engineer-china` 负责配置与排障；`specialized/prompt-engineer` 显示名改为「对话与提示词调优师」，slug 不变。
- 新专家撰写指南 → [`docs/CREATE_YOUR_EXPERT.zh-CN.md`](docs/CREATE_YOUR_EXPERT.zh-CN.md)，附一份实测产物（[GitHub 月榜 HTML](docs/examples/github-trending-demo.html)）。
- 外部渠道的真实调用已跑通（绑定 `glm-5.3` 的「AI 数据修复工程师」）。真实任务上跑过的专家是自定义的「GitHub 热榜官」，日榜、月榜各一次。
- **367 位专家全量行为测试**：1,516 道合成题，盲评复核与仲裁；随后补上**跨主体数据最小化闸门**（提示词契约 + 输出侧），并用 74 题回归验证——红线失败从 17 降到 0（[`docs/tests/`](docs/tests/)）。

**下一步**：

- 把外部人设改编成 4 位内置专家：人力 3 位（薪酬评审规划、面试评分卡校准、离职交接协调）与安全 1 位（提示词注入筛查），目录从 367 增至 371。评估、样张与放弃理由：[评估](docs/PROMPT-WASH-PLAN.zh-CN.md) · [样张](docs/PROMPT-WASH-SAMPLES.zh-CN.md)。
- 做第二条审计轴（「验收动作依赖宿主能力、却没写怎么验」），覆盖前端 / 测试 / GIS / 可视化几类。
- 从热榜官这两次真实运行里把审美规则提成第二个 skill。
- **已落地**：prompts.chat 上筛出的 94 条，22 条补的是真实空缺，已全部中英双语入库（工程 10、人力 4、研究 2、法务 2、安全 1、垂直专项 1、销售 1、支持 1）；另 9 条只吸收了写法，23 条生活助手与其余不适用条目已逐条记录放弃理由。评估、样张：[评估](docs/PROMPT-WASH-PLAN.zh-CN.md) · [样张](docs/PROMPT-WASH-SAMPLES.zh-CN.md)。
- 评判真实任务上的专家级任务质量：行为纪律已经测过（442 位全跑过一轮，其中 18 位 54 题、12 位 36 题），逐人的任务质量仍是下一步。

## <a id="license"></a>开源协议与致谢

本项目基于 [Apache License 2.0](./LICENSE) 开源，署名详见 [NOTICE](./NOTICE)。

- 界面与工作台形态来源：**[MichengAI/dsh-agency-agents](https://github.com/MichengAI/dsh-agency-agents)**（Apache-2.0）。
- `assets/agency-agents/` 与 `assets/agency-agents-zh/` 下的专家人设快照来源：**[msitarzewski/agency-agents](https://github.com/msitarzewski/agency-agents)**（MIT）。
- 本页排版沿用 **[beautify-github-readme](https://github.com/oil-oil/beautify-github-readme)** 的方法：项目专属 SVG 头图与章节条、正文留在 Markdown、不用整页截图、不编造指标。
