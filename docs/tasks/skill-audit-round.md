# 任务笔记 · Skill 审计轮 + 专家扩编分析 + 双语 README

## 背景目标

1. 用本机审计类 Skill 对 `agy-agency-agents` 做只读体检，主控复核、验收、修复、再自审计。
2. 判断缺口报告提出的 16 个专家方向是否成立、哪些 Skill 可转成专家。
3. 用 `beautify-github-readme` 的排版方法重做中英 README，突出面向 Antigravity 的专项优化。

## 下一步行动

- [x] 派发 4 路只读审计（声明核验 / 安全 / 代码评审 / 界面评审）
- [x] 建立验收口径 `docs/audits/skill-audit/README.md`
- [x] 修复安全 P0/P1 与界面功能性缺陷（见 `review-ledger.json`）
- [x] 落盘缺口核验 `docs/EXPERT_GAP_ANALYSIS.md`
- [x] 重写 `README.md` / `README.zh-CN.md` + 12 个 SVG（`assets/readme/`）
- [x] 代码评审与声明核验结论纳入台账（`review-ledger.json` 25 条）
- [x] 回归测试全绿后同步本机插件
- [x] 真实 AGY 会话 / 外部模型调用 / 浏览器渲染标 NOT RUN

## 进展记录

### 2026-12-05

- 外部编排执行通道不可用：`worker_execute` 与 `worker_generate` 均返回 `not enabled for server external-orchestrator_orch`；审计改由工作流智能体执行，未走外部模型。
- 审计产出落在 `docs/audits/skill-audit/`（4 份报告 + 验收口径）。
- 备份：`<backups>\20261205-readme-audit\`（814 个文件，与源目录 1:1）。
- 元数据扫描发现 `marketing-wechat-official-account.md` 的 `emoji` 填了「公众号」，已改为 `🟩`。
- 已修：providers 的 baseUrl 凭据/敏感查询参数拒绝、跨 origin 换 key 保护；state 保留 slug 拒绝；catalog 内置 slug 优先；runner 官方 Gemini 走 header、fetch 禁止重定向；studio Host 校验、无 token 桥拒绝无 Origin 写请求；UI 内置团误判、剪贴板覆盖、搜索防抖、后台分页、团队选人截断提示、焦点环与卡片键盘可达。
- 工作流完成：4 路审计共 45 条发现；复核去重后台账 25 条（fixed 15 / partially-fixed 6 / deferred 3 / open 1）。
- 追加修复：内置团 DELETE 500 → 400；relay 序号与 undefined（m3 加断言）；英文元数据取 descriptionEn；bind_model 静默解绑加 note；apiFetch 带 X-Requested-With；agency_open_ui 文案改为「面板入口」。
- README 对齐实配：团队模式/成员、仅中文逐人修订、open_ui 语义、tests m1–m10、8 个环境变量、toolbar 可选注入、18799 兼容桥说明、Studio 召唤不做原生回退。
- 复验：`npm test` **41/41 通过**（11 suites，50.0s）；Studio 前端脚本 `node --check` 通过；`node sidecars/studio/server.mjs` 在 Windows 正常监听；DELETE 行为六组实测符合预期（内置团 400 / 未知 404 / 自定义 200 / 无 Origin 桥 403）。
- 同步本机插件：821 个文件，逐文件 SHA256 比对 **0 不一致**；需重启 Antigravity 才加载新提示词（NOT RUN）。

### 2026-12-05（晚：扩编与工作台修复）

- 用户贴图报障：工作台显示 `{"error":"Forbidden host"}`。根因是 Host 校验绑定 `socket.localPort`，宿主代理改写端口后被拒；改为 `isAcceptableHostHeader`（拒绝公网 FQDN，放行环回/单标签/IP/`*.localhost`，不校验端口）。八组实测符合预期，m4 新增回归用例通过。
- 新增 9 位专家（中英各一份）：LLM 评测、上下文/记忆架构、开源维护、企业微信、浏览器扩展、爬虫自动化、信创迁移、鸿蒙、声明核验；台账 `docs/audits/expert-specialization/additions-2026-12-05.json`。
- 合并 3 组重复：小红书/B 站/公众号 keeper 吸收对方章节，删除 3 份重复文件；旧 slug 已在两版 README 标注为已移除。
- 分工与改名：国内网络两位改为「架构与选型 / 配置与排障」；`specialized/prompt-engineer` 显示名改为「对话与提示词调优师」，slug 不变。
- 团队级改进：`BUILTIN_TEAMS` 增加 `brief`（评审重点与交付要求），MCP 的 info / native_swarm / external 返回体与导出文档均输出；m3 增加非空断言。
- 计数同步：331 → 340（中英各 340），分部门表 engineering 82 / specialized 70 / marketing 42 / design 13 / legal 3。
- 台账：`review-ledger.json` 追加 CODE-10（Host 修复）、EXP-01（扩编与去重）、EXP-02（taste-skill 判定层转化）、EXP-03（创意前端总监 + 软著材料架构师）、EXP-04（MCP 构建器 AGY 适配）、EXP-05（工具型专家抽查）与 EXP-06（152 位全量分诊），共 37 条（fixed 23 / partially-fixed 7 / deferred 6 / open 1）。
- taste-skill（MIT）转化：只取判定层——新增 `design/design-landing-page-art-director`（落地页美术指导，中英各一份），并把 9 条 house rules 中通用的 10 条验收项注入 `design-ui-finish-gate-reviewer` 中英两份（「营销页与落地页专项核查」可选节）；1.5 MB 的 gate/consistency 检查器与素材包不写入提示词，正确载体是第二个 skill `skills/taste-frontend/`（本轮未做）。
- 外部 skill 第三批转化（均已去宿主化）：`design/design-creative-frontend-director`（高品位创意前端总监）——反模板红线、状态补全、微交互参数、工作区自适应、双视口浏览器自检；`legal/legal-software-copyright-specialist`（中国软著申请材料架构师）——源程序前 30 + 后 30 页、每页 ≥ 50 行，文档同为 60 页且纯文字页 ≥ 30 行，页眉逐字一致，`softcopyright_output/` 隔离，python-docx 生成。
- AGY 专项适配补齐：`specialized/specialized-mcp-builder` 原只有通用规则与 NOT RUN，补入「三形态能力表（原生 / 子智能体 / 外部纯文本）、`mcp_config.json` 接线、Windows `npx` 是 `.cmd` 的陷阱、重启宿主才加载、`mcp-server.mjs` 参考实现与 m3 契约」中英各 25 行。
- 工具型专家抽查（3 位）：`llm-eval-engineer` 无需改（评测管线属项目自带）；`web-scraping-automation-engineer` 补「会话浏览器首选侦察 + 产物目录」，`browser-extension-engineer` 补「`chrome://extensions` 加载未打包 + SW 手动 Stop 才算验证」，各 7 行。记录：`docs/audits/expert-specialization/spot-check-2026-12-05.md`。
- 全量分诊（engineering 82 + specialized 70 = 152）：按「是否必须挂载到宿主才生效」分四层，得 19 / 0 / 4 / 129。一档 19 位逐条判读后仅 3 位真需宿主知识（均已具备），其余 16 位为域内概念；本轮专家文件 0 修改。报告：`docs/audits/expert-specialization/triage-host-wiring.md`。
- 复验完成：`npm run docs:review` 输出 `experts: 340, teams: 4, skills: 1`；`npm test` **42/42 通过**（11 suites，44.1s）。插件目录已全量镜像并逐文件 SHA256 核对：**843/843，0 不一致**。
- 重启后运行时冒烟（针对插件目录副本，stdio 直连）：`initialize` 返回 `agy-agency-agents 1.0.0`；`tools/list` 返回 7 个工具；`agency_list_teams` 返回 4 个团（含 `brief`）；`agency_get_expert` 取 `specialized-mcp-builder` 返回 10,769 字节且含本轮新增的 `cmd /c npx` 段落——说明镜像后的新内容能被运行时读到。
- 仍需重启 Antigravity 才加载新提示词与新工作台；真实会话中的新专家表现与外部模型调用仍为 **NOT RUN**。

## 背景资料

- 审计可用的本地 Skill：`<host-skills>\audit-claim-verification`、`security-audit`、`code-review`；`<user>\.dsh\skills\qss-design-review`。
- 上游排版参考：`https://github.com/oil-oil/beautify-github-readme`（SVG 头图 + 章节条 + 正文 Markdown，禁整页截图、禁编造指标）。
