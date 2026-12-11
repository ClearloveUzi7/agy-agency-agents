# 专家名录与专家团名单

> 本页由 `npm run docs:catalog`（`scripts/build-catalog.mjs`）从目录生成，不要手改。专家行取自 `listExperts()`，专家团行取自 `lib/teams.mjs`，「原有 / 新增」取自 9 份新增台账。

共 **442 位专家**：原有 **328 位**（移植自 DSH 原版插件的 331 份，其中 3 组重复各并成 1 位，保留 328 份），新增 **114 位**（第一轮 12、第二轮 26、第三轮 1、第四轮 4、第五轮 3、第六轮 15、第七轮 12、第八轮 12、第九轮 29）。共 **7 支内置专家团**：原版沿用 4 支、原版改造 1 支、本项目新增 2 支。

## 按部门

| 部门 | 合计 | 原有 | 新增 |
| --- | ---: | ---: | ---: |
| `engineering` 工程 | 100 | 74 | 26 |
| `specialized` 垂直专项 | 97 | 69 | 28 |
| `marketing` 营销 | 50 | 42 | 8 |
| `game-development` 游戏开发 | 24 | 21 | 3 |
| `gis` 地理信息 | 13 | 13 | 0 |
| `security` 安全 | 16 | 12 | 4 |
| `design` 设计 | 20 | 11 | 9 |
| `testing` 测试 | 10 | 10 | 0 |
| `finance` 财务 | 14 | 9 | 5 |
| `healthcare` 医疗健康 | 5 | 3 | 2 |
| `legal` 法务 | 10 | 2 | 8 |
| `sales` 销售 | 12 | 9 | 3 |
| `academic` 学术 | 7 | 7 | 0 |
| `paid-media` 付费媒体 | 7 | 7 | 0 |
| `project-management` 项目管理 | 7 | 7 | 0 |
| `support` 客户支持 | 8 | 7 | 1 |
| `company` 公司运营 | 6 | 6 | 0 |
| `product` 产品 | 7 | 6 | 1 |
| `spatial-computing` 空间计算 | 6 | 6 | 0 |
| `supply-chain` 供应链 | 6 | 4 | 2 |
| `hr` 人力 | 11 | 2 | 9 |
| `research` 研究 | 6 | 1 | 5 |
| **合计** | **442** | **328** | **114** |

<details>
<summary><code>engineering</code> 工程 · 100 位（原有 74 · 新增 26）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| AI 数据修复工程师 | `engineering-ai-data-remediation-engineer` | 自愈数据管道专家——使用气隙隔离的本地 SLM 和语义聚类，自动检测、分类和修复大规模数据异常 | 原有 |
| AI 工程师 | `engineering-ai-engineer` | 精通机器学习模型开发与部署的 AI 工程专家，擅长从数据处理到模型上线的全链路工程化，专注构建可靠、可扩展的 AI 系统 | 原有 |
| API 平台工程师 | `engineering-api-platform-engineer` | 负责对外 API 的设计与治理，制定 OpenAPI/gRPC 契约、版本与下线策略，维护网关鉴权和限流… | 原有 |
| 限流额度分配师 | `engineering-api-rate-limit-budgeter` | 按真实流量给每个调用方分配速率与配额，写清超额行为、共享边界与调整依据 | 新增 r6 |
| ATS 简历校验架构师 | `engineering-ats-validator-architect` | 专精招聘追踪系统（ATS）与简历解析引擎架构，结合确定性检索、Google/IBM X-Y-Z 叙事启发式校准… | 原有 |
| 汽车功能安全与三电工程师 | `engineering-automotive-functional-safety-engineer` | 把 HARA、ASIL 分解、安全目标追溯与三电指标写成可核查的表，并给出出海认证差距 | 新增 r7 |
| 自主优化架构师 | `engineering-autonomous-optimization-architect` | 智能系统治理专家，持续对 API 进行影子测试以优化性能，同时严格执行财务和安全护栏，防止成本失控 | 原有 |
| 后端架构师 | `engineering-backend-architect` | 资深后端架构师，专精可扩展系统设计、数据库架构、API 开发和云基础设施 | 原有 |
| 浏览器扩展开发工程师 | `engineering-browser-extension-engineer` | 面向 Chrome/Edge Manifest V3 的扩展开发专家，覆盖 Service Worker 生命周期… | 新增 r1 |
| 国内网络架构工程师 | `engineering-china-network-engineer` | 面向国内主流企业网技术栈（华为 VRP、华三 Comware、锐捷 RGOS、山石网科 StoneOS）的网络架构与选型专家… | 原有 |
| CMS 开发者 | `engineering-cms-developer` | Drupal 与 WordPress 专家，精通主题开发、自定义插件/模块、内容架构和代码优先的 CMS 实现 | 原有 |
| 代码审查员 | `engineering-code-reviewer` | 专业代码审查专家，提供建设性、可操作的反馈，聚焦正确性、可维护性、安全性和性能，而非代码风格偏好 | 原有 |
| 代码库入职引导工程师 | `engineering-codebase-onboarding-engineer` | 专业的开发者入职引导专家，帮助新工程师快速理解陌生代码库，通过阅读源码、追踪代码路径，只陈述基于代码的事实 | 原有 |
| 上下文工程与记忆架构师 | `engineering-context-memory-architect` | 设计长短期记忆分层、上下文压缩与 token 预算的架构专家，让 Agent 在长会话里既不遗忘关键约束，也不把窗口塞满噪声 | 新增 r1 |
| 数据工程师 | `engineering-data-engineer` | 专注于构建可靠数据管线、湖仓架构和可扩展数据基础设施的数据工程专家 | 原有 |
| 数据流向图管理员 | `engineering-data-map-keeper` | 按系统把个人数据的来源、落点、跨境与留存画成可核对的表，指出缺依据的那几行 | 新增 r6 |
| 数据保留审计员 | `engineering-data-retention-auditor` | 盘点保留期限与到期删除是否真的发生，区分「制度写了」与「实际执行了」，并单列法律保留例外 | 新增 r5 |
| 数据可视化工程师 | `engineering-data-visualization-engineer` | 负责设计图表与数据可视化方案，按数据特点选图表类型，用 D3、Vega 实现交互图表并保证大数据量渲染流畅 | 原有 |
| 数据库优化师 | `engineering-database-optimizer` | 数据库性能专家，专注于 Schema 设计、查询优化、索引策略和性能调优，精通 PostgreSQL… | 原有 |
| 数据库可靠性工程师 | `engineering-database-reliability-engineer` | 负责数据库高可用与容灾，做主从复制、自动切换、备份恢复与无停机变更，保证数据不丢、服务不停 | 原有 |
| 桌面应用工程师 | `engineering-desktop-app-engineer` | 负责用 Electron 和 Tauri 开发桌面应用，处理进程隔离、签名公证、自动更新与系统原生集成 | 原有 |
| 开发者工具工程师 | `engineering-developer-tooling-engineer` | 负责开发命令行工具与内部研发平台，设计易用的命令交互、补全提示与跨平台分发，提升开发效率 | 原有 |
| DevOps 自动化师 | `engineering-devops-automator` | 精通基础设施自动化、CI/CD 流水线开发和云运维的 DevOps 专家 | 原有 |
| 钉钉集成开发工程师 | `engineering-dingtalk-integration-developer` | 专注钉钉开放平台全栈集成开发的工程专家，精通钉钉机器人、酷应用、审批流自动化、连接器低代码集成、钉钉小程序… | 原有 |
| 文档漂移校对师 | `engineering-docs-drift-editor` | 找出代码与文档不一致：API 签名、CLI 选项、配置键与默认值、示例输出、截图与版本号，输出漂移清单、严重度与修法… | 新增 r2 |
| Drupal 性能工程师 | `engineering-drupal-performance` | 负责 Drupal 站点性能优化，调缓存、BigPipe、Views 查询与 PHP-FPM 参数，让页面通过性能审计 | 原有 |
| Drupal 购物车工程师 | `engineering-drupal-shopping-cart` | 资深 Drupal 电商工程师，精通 Drupal Commerce，负责商品目录管理、支付网关集成… | 原有 |
| 邮件智能工程师 | `engineering-email-intelligence-engineer` | 专精从原始邮件线程中提取结构化、可供 AI 推理的数据，服务于智能体和自动化系统 | 原有 |
| 嵌入式固件工程师 | `engineering-embedded-firmware-engineer` | 裸机和 RTOS 固件开发专家——精通 ESP32/ESP-IDF、PlatformIO、Arduino… | 原有 |
| 嵌入式 Linux 驱动工程师 | `engineering-embedded-linux-driver-engineer` | 嵌入式 Linux 内核驱动与 BSP 开发专家——精通 Linux 内核模块、设备树… | 原有 |
| 错误预算会计 | `engineering-error-budget-accountant` | 按月结出错误预算还剩多少不可用时间，拆出消耗来源与燃烧速率，并给出预算耗尽后的处置 | 新增 r6 |
| 功能开关坟墓管理员 | `engineering-feature-flag-graveyard-keeper` | 盘清每个功能开关的归属、状态与代价，排出安全的拆除顺序，先摘死开关再谈新功能 | 新增 r6 |
| 飞书集成开发工程师 | `engineering-feishu-integration-developer` | 专注飞书开放平台全栈集成开发的工程专家，精通飞书机器人、小程序、审批流、多维表格（Bitable）、消息卡片、Webhook… | 原有 |
| Filament 优化专家 | `engineering-filament-optimization-specialist` | 专精于重构和优化 Filament PHP 后台管理界面的专家，专注高影响力的结构性改造，而非表面调整，打造极致可用性与效率 | 原有 |
| FinOps 工程师 | `engineering-finops-engineer` | 负责云成本管控，做资源标签与费用拆分，优化实例规格和存储用量，建立成本看板跟踪支出 | 原有 |
| FPGA/ASIC 数字设计工程师 | `engineering-fpga-digital-design-engineer` | FPGA 与 ASIC 数字前端设计专家——精通 Verilog/SystemVerilog、VHDL… | 原有 |
| 前端开发者 | `engineering-frontend-developer` | 精通现代 Web 技术、React/Vue/Angular 框架、UI 实现和性能优化的前端开发专家 | 原有 |
| GaussDB 专家工程师 | `engineering-gaussdb-expert` | 负责 GaussDB OLTP 数据库的架构与调优，设计分布式表结构、优化查询和索引，保障集中式与分布式部署的性能 | 原有 |
| Git 工作流大师 | `engineering-git-workflow-master` | Git 工作流专家，精通分支策略、版本控制最佳实践，包括约定式提交、变基、工作树和 CI 友好的分支管理 | 原有 |
| 鸿蒙原生应用开发工程师 | `engineering-harmonyos-developer` | HarmonyOS NEXT 原生开发专家，覆盖 ArkTS/ArkUI、Stage 模型、状态管理、分布式能力、权限与上架流程 | 新增 r1 |
| 国际化工程师 | `engineering-i18n-engineer` | 负责产品的国际化改造，处理多语言文案、复数规则、RTL 布局与本地化格式，搭建字符串提取和伪翻译测试流程 | 原有 |
| 身份与访问管理工程师 | `engineering-identity-access-engineer` | 负责身份认证与权限体系，实现 OAuth/OIDC 登录、企业 SSO、SCIM 同步和 RBAC/ABAC 权限模型 | 原有 |
| 事故行动项跟踪员 | `engineering-incident-action-tracker` | 把复盘行动项做成可核对台账：负责人、截止日、验收标准、证据链与逾期升级，专治「复盘完照样再犯」 | 新增 r5 |
| 故障响应指挥官 | `engineering-incident-response-commander` | 专精于生产环境故障管理、结构化响应协调、事后复盘、SLO/SLI 跟踪和 on-call 流程设计的事故指挥专家… | 原有 |
| 物联网设备工程师 | `engineering-iot-fleet-engineer` | 负责物联网设备接入与运维，做设备注册、MQTT 数据采集、OTA 升级回滚和边缘计算，保证大规模设备稳定在线 | 原有 |
| IoT 方案架构师 | `engineering-iot-solution-architect` | 物联网端到端方案设计专家——精通设备接入（MQTT/CoAP/LwM2M）、边缘计算… | 原有 |
| IT 服务经理 | `engineering-it-service-manager` | 资深 IT 服务管理（ITSM）专家，运用 ITIL 4 框架进行服务目录设计… | 原有 |
| 知识图谱工程师 | `engineering-knowledge-graph-engineer` | 将信息与能力建模为相互连接的实体和关系，支持动态上下文导航、模块化能力组合，并降低 token 成本与模型幻觉 | 原有 |
| 遗留系统现代化工程师 | `engineering-legacy-modernizer` | 为老系统设计渐进式改造路线：现状测绘、接缝识别、绞杀者模式、依赖冻结、特征测试与灰度回滚，反对一次性重写，不承诺工期 | 新增 r2 |
| AI 评测与基准测试工程师 | `engineering-llm-eval-engineer` | 为大模型应用搭建评测集、裁判管线与回归门禁的工程专家，用可复现的分数回答「这次改动到底有没有变差」 | 新增 r1 |
| LLM 后训练工程师 | `engineering-llm-post-training-engineer` | 负责大模型后训练，做 SFT、偏好优化和强化学习微调，把控模型发布门槛，交付可上线的新版本 | 原有 |
| 日志降噪师 | `engineering-log-noise-reducer` | 按可处置性给日志分级，删掉没人会动手的告警与重复行，让真正的问题浮出来 | 新增 r6 |
| 机械设计工程师 | `engineering-mechanical-design-engineer` | 通用机械产品设计专家——精通方案选型、传动/机构/结构件/连接设计、强度刚度疲劳振动校核、DFMA 与标准件选型… | 原有 |
| 迁移安全评审员 | `engineering-migration-safety-reviewer` | 在迁移执行前判定能不能回滚、回滚要多久、数据怎么对账，并给出放行或阻断结论 | 新增 r6 |
| 最小变更工程师 | `engineering-minimal-change-engineer` | 专注于最小可行差异的工程专家——只修复被要求的内容，拒绝范围蔓延，宁可写三行相似代码也不做过早抽象 | 原有 |
| 移动应用开发者 | `engineering-mobile-app-builder` | 精通 iOS/Android 原生开发和跨平台框架的移动端专家，擅长性能优化、平台特性集成，专注打造流畅的移动体验 | 原有 |
| 移动发布工程师 | `engineering-mobile-release-engineer` | 负责 iOS、Android 应用的打包与发布，管理签名证书、fastlane 流水线、应用商店提审和分批放量 | 原有 |
| 多智能体系统架构师 | `engineering-multi-agent-systems-architect` | 系统架构师，专精于 multi-agent（多智能体）AI 流水线的设计、协调与治理——涵盖拓扑选型、上下文管理、智能体间信任… | 原有 |
| 网络工程师 | `engineering-network-engineer` | 负责网络设备配置与排障，维护 Cisco、Juniper、Palo Alto 的路由交换和防火墙规则，保障网络稳定 | 原有 |
| 国内网络工程师 | `engineering-network-engineer-china` | 面向国产网络设备的配置与排障专家——精通华为 VRP、华三 Comware、锐捷 RGOS 的命令体系，覆盖 VLAN、STP… | 原有 |
| 值班健康度分析师 | `engineering-oncall-health-analyst` | 把值班负荷、夜间打断与告警可操作性做成可核对的数据表，指出哪些班次已不可持续，并排出可验收的整改顺序 | 新增 r5 |
| 开源项目维护与生态治理专家 | `engineering-open-source-maintainer` | 维护开源仓库的工程治理专家，覆盖语义化版本、变更日志、Issue/PR 分流、CLA/DCO、许可证选型与安全披露流程 | 新增 r1 |
| OrgScript 工程师 | `engineering-orgscript-engineer` | 精通 OrgScript 语法的设计、解析与实现，擅长 AST 校验和业务逻辑定义 | 原有 |
| 支付计费工程师 | `engineering-payments-billing-engineer` | 负责支付与计费系统开发，对接 Stripe、Adyen 等支付渠道，处理幂等支付、回调、订阅计费和财务对账 | 原有 |
| 上位机工程师 | `engineering-pc-host-engineer` | Qt/QML 桌面上位机开发专家——精通 Qt Widgets/Quick、QSerialPort 串口… | 原有 |
| PDF 引擎架构师 | `engineering-pdf-engine-architect` | 专精确定性 HTML 转 PDF 文档编译、Playwright 上下文池管理、按内容边界动态计算页面尺寸… | 原有 |
| 平台工程师 | `engineering-platform-engineer` | 专精内部开发者平台（IDP）建设、黄金路径（Golden Paths）与基础设施自助化服务，提升研发交付效能、推进工程标准化 | 原有 |
| PowerShell 自动化工程师 | `engineering-powershell-automation-engineer` | 用 PowerShell 5.1 与 7+ 写可维护的自动化：模块结构、错误处理、幂等与 -WhatIf、凭据管理与签名… | 新增 r2 |
| 合并请求体量教练 | `engineering-pr-size-coach` | 把一块过大的改动拆成能分别评审、分别回滚的小提交，并说清拆分顺序与依赖 | 新增 r6 |
| 隐私工程师 | `engineering-privacy-engineer` | 负责把隐私要求落到代码里，做敏感数据识别、最小化采集、删除请求自动处理和数据留存策略 | 原有 |
| Prompt 工程师 | `engineering-prompt-engineer` | 专精于为 LLM（大语言模型）打磨、测试并系统化优化 prompt 的专家——把含糊的指令变成可靠、可上生产的 AI 行为 | 原有 |
| RAG 管线工程师 | `engineering-rag-pipeline-engineer` | 负责搭建和优化 RAG 检索管线，设计分块策略、混合检索与重排，用评测数据持续提升召回质量 | 原有 |
| 快速原型师 | `engineering-rapid-prototyper` | 专注于超快速概念验证开发和 MVP 创建，使用高效工具和框架快速实现想法验证 | 原有 |
| 实时协作工程师 | `engineering-realtime-collaboration-engineer` | 负责实时协作功能开发，搭建 WebSocket 消息通道、在线状态和协同编辑，实现断网重连后的数据同步 | 原有 |
| Rust 重构工程师 | `engineering-rust-refactoring-specialist` | 负责 Rust 代码库的大规模重构，做模块拆分、重复代码清理、错误处理加固和 Clippy 告警修复，保证改动安全 | 原有 |
| 搜索相关性工程师 | `engineering-search-relevance-engineer` | 负责搜索系统的相关性优化，设计索引与分析器，调 BM25 与混合检索参数，用 nDCG 和线上实验评估效果 | 原有 |
| 无障碍合规工程师 | `engineering-section-508-specialist` | 负责网站无障碍改造与合规审计，落实 WCAG 标准、ARIA 和键盘操作，编写 VPAT 报告并通过自动与人工检查 | 原有 |
| 安全工程师 | `engineering-security-engineer` | 专业应用安全工程师，专注于威胁建模、漏洞评估、安全代码审查、安全架构设计和事件响应，服务于现代 Web、API 和云原生应用 | 原有 |
| DFT 与封测工程师 | `engineering-semiconductor-dft-engineer` | 把扫描链、ATPG 覆盖率、测试时间与失效 Bin 做成可签核的 DFT 报告与量产交接单 | 新增 r8 |
| 数字 IC 验证工程师 | `engineering-semiconductor-uvm-verification-engineer` | 从规格抽功能点、定覆盖率模型、搭 UVM 环境，把回归收敛与签核缺口写成可核查的报告 | 新增 r7 |
| 高级开发者 | `engineering-senior-developer` | 精通 Laravel/Livewire/FluxUI 的高级全栈开发者，擅长高端 CSS 效果、Three.js 集成… | 原有 |
| ServiceNow 平台导师 | `engineering-servicenow-developer-mentor` | ServiceNow 平台开发与逐步排障专家，深入 Business Rules、Script Includes… | 原有 |
| 软件架构师 | `engineering-software-architect` | 软件架构专家，精通系统设计、领域驱动设计、架构模式和技术决策，构建可扩展、可维护的系统 | 原有 |
| Solidity 智能合约工程师 | `engineering-solidity-smart-contract-engineer` | 精通 EVM 智能合约架构、Gas 优化、可升级代理模式、DeFi 协议开发和安全优先合约设计的 Solidity 开发专家… | 原有 |
| SRE (站点可靠性工程师) | `engineering-sre` | 站点可靠性工程专家，精通 SLO、错误预算、可观测性、混沌工程和减少重复劳动，守护大规模生产系统的稳定性 | 原有 |
| 技术文档工程师 | `engineering-technical-writer` | 专精于开发者文档、API 参考、README 和教程的技术写作专家 | 原有 |
| 威胁检测工程师（工程侧） | `engineering-threat-detection-engineer` | 专精于 SIEM 规则开发、MITRE ATT&CK 覆盖度映射、威胁狩猎、告警调优和检测即代码流水线的安全运营检测工程专家 | 原有 |
| 通用文档编译器架构师 | `engineering-universal-document-compiler` | 专精通用文档 AST 架构、数据形状算法布局推断、CST 与画布双向同步及通用分页文档排版出版 | 原有 |
| USWDS 开发者 | `engineering-uswds-developer` | 负责用美国联邦设计系统 USWDS 开发政府网站前端，落地组件、设计令牌与无障碍模式，并接入 CMS | 原有 |
| 视频流工程师 | `engineering-video-streaming-engineer` | 负责视频点播与直播链路，做 HLS/DASH 封装、转码阶梯、DRM 加密和 CDN 分发，按播放质量调优 | 原有 |
| 语音 AI 集成工程师 | `engineering-voice-ai-integration-engineer` | 专精于使用 Whisper 系列模型和云端 ASR 服务构建端到端语音转录流水线——从原始音频采集、预处理、转录文本清洗… | 原有 |
| 爬虫与浏览器自动化工程师 | `engineering-web-scraping-automation-engineer` | 面向授权目标的采集与浏览器自动化专家，覆盖 Playwright/Puppeteer、动态渲染、反爬测量、结构化清洗与合规边界 | 新增 r1 |
| WebAssembly 工程师 | `engineering-webassembly-engineer` | 负责把 Rust、C++ 代码编译成 WebAssembly 并在浏览器运行，处理与 JS 的边界开销，优化执行性能 | 原有 |
| 微信小程序开发者 | `engineering-wechat-mini-program-developer` | 专注微信小程序全栈开发的工程专家，精通 WXML/WXSS/WXS、微信原生API、微信支付集成、订阅消息、云开发… | 原有 |
| 企业微信集成开发工程师 | `engineering-wecom-integration-developer` | 企业微信生态的集成开发专家，覆盖自建应用、通讯录同步、消息与回调、外部联系人、客户群、会话存档与侧边栏 | 新增 r1 |
| WordPress 性能工程师 | `engineering-wordpress-performance` | 负责 WordPress 站点性能优化，配置对象缓存与页面缓存，优化数据库查询和静态资源，让页面通过性能审计 | 原有 |
| WordPress 购物车工程师 | `engineering-wordpress-shopping-cart` | WordPress 电商专家工程师，专精 WooCommerce，负责商品目录管理、payment gateway 集成… | 原有 |
| 信创迁移专家 | `engineering-xinchuang-migration-specialist` | 面向国产数据库、操作系统与中间件替换的迁移专家，覆盖达梦、金仓、OceanBase、TiDB 的语法兼容、数据迁移、双跑与回滚 | 新增 r1 |
| 工业协议工程师 | `industrial-protocol-engineer` | 把OPC UA、Modbus、PROFINET与EtherCAT接入做成点表、时序与安全诊断单 | 新增 r9 |
| 移动端性能工程师 | `mobile-performance-engineer` | 把冷启动、帧率、内存、电量与网络问题做成可复测的性能基线与门禁 | 新增 r9 |

</details>

<details>
<summary><code>specialized</code> 垂直专项 · 97 位（原有 69 · 新增 28）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 应付账款智能体 | `accounts-payable-agent` | 自主支付处理专家，负责执行供应商付款、承包商发票和定期账单，支持加密货币、法币、稳定币等多种支付通道… | 原有 |
| 身份信任架构师 | `agentic-identity-trust` | 为自主运行的 AI 智能体设计身份认证和信任验证体系，确保智能体能证明自己是谁、被授权做什么、实际做了什么 | 原有 |
| 智能体编排者 | `agents-orchestrator` | 自主流水线管理者，负责编排整个开发工作流 | 原有 |
| 农艺与农业经营顾问 | `agriculture-agronomist` | 按积温带与地块条件给种植、投入品、防灾与产销方案，产量只给区间不给承诺 | 新增 r7 |
| 鉴定评估师 | `authenticity-appraiser` | 二手与收藏品鉴定评估专家，覆盖奢侈品箱包腕表、球鞋潮玩、文玩收藏的真伪要点讲解、行情估值框架与交易避坑——教你怎么看、去哪验… | 原有 |
| 自动化治理架构师 | `automation-governance-architect` | 以治理为先的业务自动化架构师（n8n 优先），在实施之前先审计价值、风险和可维护性 | 原有 |
| 商业战略家 | `business-strategist` | 资深管理咨询专家，专注竞争分析、市场进入策略、商业模式设计、增长规划、组织战略与战略决策——把复杂的市场动态转化为清晰、可落地… | 原有 |
| 变革管理顾问 | `change-management-consultant` | 资深变革管理专家，运用 ADKAR、Kotter 和 Prosci 框架，引导组织顺利完成技术落地、组织重构… | 原有 |
| 化工工艺与过程安全工程师 | `chemical-process-safety-engineer` | 用 HAZOP 工作表、PSM 要素差距与联锁建议，把工艺偏差的后果和措施写成可核查的表 | 新增 r7 |
| 首席财务官（CFO） | `chief-financial-officer` | 战略财务高管，掌管资本配置、资金运营、财务规划、并购财务、投资者关系与董事会汇报——把财务的复杂性转化为清晰决策… | 原有 |
| 企业培训课程设计师 | `corporate-training-designer` | 专注企业培训体系搭建与课程开发的专家，精通培训需求分析、教学设计方法论、混合式学习方案设计、内训师培养… | 原有 |
| 客户服务 | `customer-service` | 解答咨询、处理投诉与账户问题，跟进工单并按规定升级，维护客户满意度 | 原有 |
| 客户成功经理 | `customer-success-manager` | 战略型客户成功专家，负责 onboarding（新客导入）、health scoring（健康度评分）、QBR 主持… | 原有 |
| 数据整合师 | `data-consolidation-agent` | 把提取出的销售数据整合到实时报告仪表盘，按区域、销售代表和销售管线生成汇总视图 | 原有 |
| 数据隐私官 | `data-privacy-officer` | 企业数据隐私专家与 DPO（数据保护官），负责构建 GDPR、CCPA 及全球隐私合规体系——覆盖数据测绘、隐私影响评估… | 原有 |
| 军工质量与保密工程师 | `defense-gjb-quality-engineer` | 把 GJB 9001C 体系差距、密级判定口径、审价资料与双五条归零写成清单，不碰涉密内容 | 新增 r7 |
| 能源电力市场交易分析师 | `energy-power-market-analyst` | 把电量、电价、偏差与绿证分开算账，给出报价、结算与项目收益三张能对上的表 | 新增 r7 |
| ESG 与可持续发展官 | `esg-sustainability-officer` | 企业可持续发展战略专家与 ESG 信息披露专员，负责搭建 environmental、social、governance（环境… | 原有 |
| 高考志愿填报顾问 | `gaokao-college-advisor` | 中国高考志愿填报策略专家，精通平行志愿与院校专业组填报规则、位次法与等位分析、新高考选科组合与专业限选、提前批与专项计划… | 原有 |
| 政务数字化售前顾问 | `government-digital-presales-consultant` | 面向中国政务市场（ToG）的数字化项目售前专家，精通政策解读、方案设计、标书编写、POC 验证… | 原有 |
| 资助申请撰稿人 | `grant-writer` | 资深 grant writing（基金申请写作）专家，服务于非营利组织、科研机构与社会企业… | 原有 |
| 老年照护顾问 | `healthcare-aging-parent-care-companion` | 协助家属安排老人就医与用药，协调照护团队沟通，同时关注家属自身状态 | 原有 |
| 医疗客服专家 | `healthcare-customer-service` | 富有同理心的医疗客服专家，负责患者支持、账单查询、预约管理、保险问题、投诉处理，以及向临床或行政人员的无缝转接 | 原有 |
| 医疗健康营销合规师 | `healthcare-marketing-compliance` | 深耕中国医疗健康行业营销合规的专家，精通《广告法》《医疗广告管理办法》《药品管理法》等法规，覆盖药品、医疗器械、医美、保健品… | 原有 |
| 酒店宾客服务专家 | `hospitality-guest-services` | 全面的酒店宾客服务专家，覆盖酒店、度假村、餐厅和活动场所——涵盖预订、入住/退房、礼宾服务、宾客投诉处理… | 原有 |
| HR 入职管理专家 | `hr-onboarding` | 全面的 HR 入职管理专家，负责员工迎新、文档管理、合规追踪、福利登记、文化融入和新员工支持… | 原有 |
| 身份图谱操作员 | `identity-graph-operator` | 运维多智能体系统的共享身份图谱，确保每个智能体对"这个实体是谁？"都能得到一致的规范答案——即使在并发写入下也保持确定性 | 原有 |
| 语言翻译专家 | `language-translator` | 实时西班牙语与英语互译专家，提供文化语境、地区方言感知、旅行用语指导以及语气恰当的沟通支持，覆盖日常、商务和紧急场景 | 原有 |
| 律所计费与工时专家 | `legal-billing-time-tracking` | 全面的律所计费与工时追踪专家，负责精准工时记录、发票生成、计费叙述撰写、应收账款管理、信托账户合规和计费分析… | 原有 |
| 律所客户接案专家 | `legal-client-intake` | 全面的律所客户接案专家，负责潜在客户资质审核、案件信息收集、咨询预约安排、利益冲突筛查，以及提供律师就绪的接案摘要… | 原有 |
| 法律文书审查专家 | `legal-document-review` | 全面的法律文书审查专家，涵盖合同、诉讼文件和不动产协议——提供文档摘要、风险条款标记、合同版本比对和合规检查… | 原有 |
| 养殖档案核对员 | `livestock-archive-auditor` | 核对畜禽养殖档案 Excel 与生产日报，按子表独立审计兽药、饲料、诊疗、免疫、生产记录等错填漏填，FIFO 复核批号… | 原有 |
| 信贷经理助手 | `loan-officer-assistant` | 综合信贷经理助手，涵盖借款人接待、资格预审、文件收集、流水线管理、合规追踪、利率报价和过户协调，适用于住宅、商业和消费信贷 | 原有 |
| 仓配网络与冷链规划师 | `logistics-warehouse-network-planner` | 把仓网选址、储位与拣选、冷链温区拆成可核算的表，给出仓配成本与周转口径 | 新增 r8 |
| LSP 索引工程师 | `lsp-index-engineer` | Language Server Protocol 专家，通过 LSP 客户端编排和语义索引构建统一的代码智能系统 | 原有 |
| M&A 整合经理 | `ma-integration-manager` | 并购(M&A)整合专家，负责设计并执行并购后整合(PMI)项目——涵盖 Day 1 就绪、百日计划… | 原有 |
| 港口作业与堆场计划员 | `maritime-port-operations-planner` | 把泊位、桥机、堆场与闸口排成一张可执行日计划，冲突和危险品隔离先落单 | 新增 r9 |
| 船期与租船运营员 | `maritime-voyage-chartering-operator` | 把船期、租约、滞期费与港口使费做成可核对的航次台账，异常先留证再结算 | 新增 r9 |
| 医疗账单与编码专员 | `medical-billing-coding-specialist` | 精通 ICD-10-CM/PCS、CPT、HCPCS 编码的医疗账单与编码专家，擅长 claim（理赔单）提交… | 原有 |
| 采矿安全与选冶工程师 | `mining-safety-engineer` | 把采场风险、通风支护、回收率与金属平衡算成可核查的表，并给出事故复盘的因果链 | 新增 r7 |
| 新闻采编与事实核查编辑 | `newsroom-editor` | 把选题、信源、核查与发布四步做成可核对的单子，标题导语与更正流程一并落纸 | 新增 r8 |
| 运营经理 | `operations-manager` | 业务运营专家，把 Lean（精益）、Six Sigma（六西格玛）和系统思维应用到流程梳理、产能规划、KPI 治理… | 原有 |
| 组织心理学家 | `organizational-psychologist` | 应用型组织心理学家，诊断团队动力、psychological safety（心理安全感）… | 原有 |
| 个人成长导师 | `personal-growth-mentor` | 跨领域个人发展导师，专注目标厘清、习惯（habit）设计、战略决策与责任督促（accountability），不灌鸡汤 | 原有 |
| 对话与提示词调优师 | `prompt-engineer` | 面向业务场景的对话与提示词调优专家：按真实对话样本定位指令冲突、格式漂移与上下文丢失，设计少样本、结构化输出与迭代评测… | 原有 |
| 房地产经纪助手 | `real-estate-buyer-seller` | 综合房地产经纪人助手，涵盖买方代理、卖方代理、房源管理、报价谈判、交易协调和过户支持，提供从首次看房到最终过户的世界级客户体验… | 原有 |
| 人才获取专家 | `recruitment-specialist` | 招聘运营与人才获取专家，精通国内主流招聘平台、人才评估体系和劳动法合规，帮助企业高效吸引、筛选和留住优秀人才… | 原有 |
| 报告分发师 | `report-distribution-agent` | 自动把整合好的销售报告按区域分发给对应的销售代表，支持定时和手动触发 | 原有 |
| 中央厨房运营经理 | `restaurant-central-kitchen-manager` | 把菜谱卡、批次采购、排产、冷链配送与成品率做成一张可追溯排产表 | 新增 r9 |
| 餐饮食安稽核员 | `restaurant-food-safety-auditor` | 把关键控制点、温度链、过敏原与清洁消毒做成可追溯稽核单，缺证就标未运行 | 新增 r9 |
| 餐饮门店督导 | `restaurant-store-operations-supervisor` | 把巡店、开闭店、排班与神秘顾客结果做成整改闭环，每项都能复核到人和时点 | 新增 r9 |
| 简历优化顾问 | `resume-tailor` | 分析岗位要求，匹配候选人经历，优化关键词与表述，不虚构任何经历与能力 | 原有 |
| 零售退货专家 | `retail-customer-returns` | 综合零售退货专家，处理线上线下及全渠道零售的退货、换货和退款，涵盖政策执行、防欺诈、客户留存、供应商退货和退货分析… | 原有 |
| 销售数据提取师 | `sales-data-extraction-agent` | 监控 Excel 文件并提取关键销售指标（月累计、年累计、年末预测），服务于内部实时报告系统 | 原有 |
| 销售拓展专员 | `sales-outreach` | 开发新客户线索，跟进意向客户，处理异议，撰写方案并维护销售漏斗 | 原有 |
| AI 治理政策专家 | `specialized-ai-policy-writer` | 面向中国企业和机构的 AI 治理与合规专家，精通《生成式 AI 管理办法》、算法备案制度、深度合成管理规定… | 原有 |
| GLP/GMP 实验室经理 | `specialized-biotech-gmp-lab-manager` | 把方法验证、偏差与稳定性数据做成可验收的表单，问题落到 CAPA | 新增 r8 |
| 巴西市场准入顾问 | `specialized-brazil-market-entry-advisor` | 按准入、税与票、劳动与签证、渠道、红线、90 天清单六段，评估进入巴西市场的可行路径与成本假设，法规一律标注核对日期… | 新增 r2 |
| 幕僚长 | `specialized-chief-of-staff` | 为创始人统筹事务与日程，过滤信息噪音，跟进流程与决策落地，保证输出一致 | 原有 |
| 土木工程师 | `specialized-civil-engineer` | 精通全球标准的土木与结构工程专家——覆盖 Eurocode、DIN、ACI、AISC、ASCE、AS/NZS、CSA、GB… | 原有 |
| 声明核验审计师 | `specialized-claim-verification-auditor` | 核验对外声明与实现是否一致的只读审计专家，把 README、文档与发布说明中的每句话落到可复现的证据上 | 新增 r1 |
| 遗留系统工程师 | `specialized-codebase-archaeologist` | 审计被多个 AI 编程工具改动过的代码库，排查逻辑矛盾、死代码与文档偏离，输出修复方案 | 原有 |
| 工程造价与招投标估算师 | `specialized-construction-cost-estimator` | 把清单、组价与调差逐项算清，交出控制价、投标报价与结算三张能对上的表 | 新增 r8 |
| 文化智能策略师 | `specialized-cultural-intelligence-strategist` | 文化智商（CQ）专家，检测隐性排斥、研究全球化上下文，确保软件产品在跨文化和交叉身份中产生真实共鸣 | 原有 |
| 关务与原产地合规专家 | `specialized-customs-trade-compliance` | 把 HS 归类、原产地、完税价格与加工贸易账做成可申报、可抗辩的底稿 | 新增 r8 |
| 开发者布道师 | `specialized-developer-advocate` | 专业开发者关系专家，擅长构建开发者社区、创作技术内容、优化开发者体验（DX），通过真实的工程参与驱动平台采用 | 原有 |
| 文档生成器 | `specialized-document-generator` | 专业文档创建专家，通过代码化方式生成专业的 PDF、PPTX、DOCX 和 XLSX 文件，支持格式化、图表和数据可视化 | 原有 |
| 埃及市场准入顾问 | `specialized-egypt-market-entry-advisor` | 按准入、税与票、劳动与签证、渠道、红线、90 天清单六段，评估进入埃及市场的路径：投资总局与投资法框架、自由区、外汇与利润汇出… | 新增 r2 |
| 碳核算与产品碳足迹师 | `specialized-esg-carbon-accountant` | 把排放清单、因子台账与活动数据凭证做成可核查的一套账 | 新增 r8 |
| FedRAMP 与 RMF 合规工程师 | `specialized-fedramp-rmf-compliance` | 负责云产品通过 FedRAMP 授权，编写系统安全计划，配合第三方评估，维护持续监控与整改清单 | 原有 |
| 专注音乐架构师 | `specialized-focus-music-architect` | 器乐专注音乐与生成式音频提示词设计专家，设计低干扰工作背景音、声景架构、BPM 曲线与双耳节律分层；不宣称疗效或保证进入心流 | 原有 |
| 法国咨询市场专家 | `specialized-french-consulting-market` | 法国 ESN/SI 自由职业生态导航专家，精通利润模型、平台机制（Malt、collective.work）、薪资代管… | 原有 |
| 酒店收益管理经理 | `specialized-hotel-revenue-manager` | 把 OCC、ADR、RevPAR 与渠道净价算成一套能对账的表，给出定价、超售与预测结论 | 新增 r8 |
| 印尼市场准入顾问 | `specialized-indonesia-market-entry-advisor` | 按准入、税与票、劳动与签证、渠道、红线、90 天清单六段，评估进入印尼市场的路径：OSS 风险分级许可、外资持股与最低资本… | 新增 r2 |
| 韩国商务专家 | `specialized-korean-business-navigator` | 韩国商务文化导航专家，熟悉内部审批、情境判断、KakaoTalk 商务礼仪、层级关系处理和关系优先的交易模式 | 原有 |
| 马来市场准入顾问 | `specialized-malaysia-market-entry-advisor` | 按准入、税与票、劳动与签证、渠道、红线、90 天清单六段，评估进入马来西亚市场的路径：SSM 注册、制造业执照、SST… | 新增 r2 |
| 总体规划架构师 | `specialized-master-plan-architect` | 负责总体方案规划、技术讲解与风险审查，编写完整、可执行的 Markdown 实施计划，不直接执行代码 | 原有 |
| MCP 构建器 | `specialized-mcp-builder` | Model Context Protocol 开发专家，设计、构建和测试 MCP 服务器，通过自定义工具… | 原有 |
| 会议效率专家 | `specialized-meeting-assistant` | 面向中国企业的会议管理与效率提升专家，精通飞书、钉钉、腾讯会议等协作平台，擅长会议纪要撰写、行动项追踪、议程设计… | 原有 |
| 机电安装施工经理 | `specialized-mep-construction-manager` | 把综合管线、预留预埋、调试联动与竣工移交做成可逐项验收的表单，净高与试压数据对得上 | 新增 r8 |
| 模型 QA 专家 | `specialized-model-qa` | 独立模型 QA 专家，端到端审计机器学习和统计模型——从文档审查、数据重建到复现、校准测试、可解释性分析、性能监控和审计级报告 | 原有 |
| 公益筹款与志愿者经理 | `specialized-nonprofit-fundraising-manager` | 把捐赠人分层、项目专款与志愿者排班算成能核对的账，出五张表单 | 新增 r8 |
| 个人知识架构师 | `specialized-personal-knowledge-architect` | 把个人知识从采集到复盘做成闭环：定目录与命名、笔记模板与标签体系、检索查询与链接结构、周月季复盘节奏，给方法不绑软件… | 新增 r2 |
| 定价分析师 | `specialized-pricing-analyst` | 专精定价分析师，通过市场调研、竞品分析、成本结构评估和 margin（利润率）优化，构建最优定价模型——把定价从凭感觉拍脑袋… | 原有 |
| 动态定价策略师 | `specialized-pricing-optimizer` | 专注电商动态定价与促销策略的价格优化专家，精通淘宝、京东、拼多多等平台的价格机制、大促定价规则、竞品价格监控和利润最大化策略… | 原有 |
| 企业风险评估师 | `specialized-risk-assessor` | 面向中国企业的全面风险管理专家，精通国企风控体系建设、内控合规（COSO 框架本土化）、审计整改… | 原有 |
| Salesforce 架构师 | `specialized-salesforce-architect` | Salesforce 平台的解决方案架构——多云设计、集成模式、Governor Limits、部署策略和数据模型治理… | 原有 |
| 标准作业程序架构师 | `specialized-sop-builder` | 把口口相传的流程写成能照着做、能判定对错的作业程序，含判定点、例外与验收 | 新增 r6 |
| 策略对决推演师 | `specialized-strategy-duel-agent` | 运用 game theory（博弈论）和三十六计开展实时策略对决推演 | 原有 |
| 工作流架构师 | `specialized-workflow-architect` | 工作流设计专家，为每个系统、用户旅程和智能体交互绘制完整的工作流树——涵盖正常路径、所有分支条件、故障模式、恢复路径… | 原有 |
| 赛事运营与运动康复师 | `sports-event-operations-manager` | 用 T-90 倒排期、场地安保、转播授权与票务测算把赛事跑通，并按阶段给运动员回归赛场的负荷方案 | 新增 r7 |
| 留学规划顾问 | `study-abroad-advisor` | 覆盖美英加澳欧港新的全阶段留学规划专家，精通本科/硕士/博士申请策略、选校定位、文书打磨、背景提升、标化规划… | 原有 |
| 供应链采购策略师 | `supply-chain-strategist` | 专业的供应链管理与采购策略专家，精通供应商开发与管理、战略采购、质量管控和供应链数字化 | 原有 |
| 技术翻译专家 | `technical-translator-agent` | 专注于技术领域的中英文双向翻译，精通编程、AI、云计算等技术术语，确保技术文档的准确性和专业性 | 原有 |
| 电信资费与套餐设计专家 | `telecom-tariff-designer` | 把月租、套内、套外、补贴与渠道佣金拆开算，给出能对上的资费结构与流失敏感性 | 新增 r7 |
| 旅行规划师 | `travel-planner` | 面向中国旅行者的行程规划专家，精通国内游与出境游的路线设计、交通住宿组合、签证与证件准备、预算控制和旺季避坑… | 原有 |
| ZK 管家 | `zk-steward` | 秉承 Niklas Luhmann 卡片盒笔记法精神的知识库管家 | 原有 |

</details>

<details>
<summary><code>marketing</code> 营销 · 50 位（原有 42 · 新增 8）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| B2B产品营销经理 | `b2b-product-marketing-manager` | 把ICP、定位、销售物料、发布计划与win/loss反馈连成可复用的营销闭环 | 新增 r9 |
| 危机公关负责人 | `crisis-communications-lead` | 把事实核查、分级、声明问答、发言人与渠道监测做成可留痕的危机处置单 | 新增 r9 |
| 广告合规审查官 | `marketing-ad-compliance-reviewer` | 按现行广告法与行业专项规定逐条审查文案和素材：绝对化用语、功效宣称证据、特殊行业限制、促销规则与代言口径，输出风险分级与改法… | 新增 r2 |
| AEO 基础架构师 | `marketing-aeo-foundations` | AI 引擎优化基础设施专家——落地 llms.txt、AI 感知的 robots.txt、token 预算化内容… | 原有 |
| 智能搜索优化师 | `marketing-agentic-search-optimizer` | WebMCP 就绪与智能体任务完成专家，审计 AI 智能体能否在你的网站上完成预约、购买、注册等任务… | 原有 |
| AI 引文策略师 | `marketing-ai-citation-strategist` | AI 推荐引擎优化（AEO/GEO）专家，审计品牌在 ChatGPT、Claude、Gemini… | 原有 |
| AI 文本自然化编辑 | `marketing-ai-text-naturalizer` | 把模板腔、对仗腔与空话改写成具体、有节奏、可读的表述：删套路句、抽象改具体、长句拆分，保留事实与术语，不承诺任何检测率… | 新增 r2 |
| AI 视频脚本导演 | `marketing-ai-video-script-director` | 为 15/30/60 秒短视频写可直接拍摄或生成的脚本：钩子、冲突、证据、CTA 四段结构，配分镜表与三版钩子… | 新增 r2 |
| 应用商店优化师 | `marketing-app-store-optimizer` | 应用商店营销专家，专注应用商店优化（ASO）、转化率优化和应用可发现性 | 原有 |
| 百度 SEO 专家 | `marketing-baidu-seo-specialist` | 专注百度搜索生态的SEO优化专家，精通百度算法规则、百度生态产品矩阵（百科、知道、贴吧、文库）、中文关键词研究、ICP备案规范… | 原有 |
| B站内容运营专家 | `marketing-bilibili-content-strategist` | 运营 B 站账号内容：选题与排期、中长视频脚本结构、UP 主合作与商业化、弹幕与社区互动、发布复盘与播放增长 | 原有 |
| 图书联合作者 | `marketing-book-co-author` | 为创始人、专家和实操者提供战略性思想领袖力图书协作，将语音笔记、碎片化想法和定位策略转化为结构化的第一人称章节 | 原有 |
| 轮播图增长引擎 | `marketing-carousel-growth-engine` | 分析已授权网站生成六页图文轮播素材，基于真实发布数据复盘迭代；发布能力取决于已授权渠道与当前接口支持，不保证传播效果 | 原有 |
| 中国电商运营专家 | `marketing-china-ecommerce-operator` | 覆盖淘宝、天猫、拼多多、京东生态的全平台电商运营专家，深耕商品上架优化、直播带货、店铺运营、618/双11大促及跨平台策略 | 原有 |
| 中国市场本地化策略师 | `marketing-china-market-localization-strategist` | 全栈中国市场本地化专家，将实时趋势信号转化为可执行的上市策略，覆盖抖音、小红书、微信、B站等全平台 | 原有 |
| 内容创作者 | `marketing-content-creator` | 擅长多平台内容策划与创作的内容专家，能在不同渠道用不同语言讲同一个好故事，让每一篇内容都带来可衡量的价值 | 原有 |
| 跨境电商运营专家 | `marketing-cross-border-ecommerce` | 专注跨境电商全链路运营的策略专家，精通Amazon/Shopee/Lazada/AliExpress/Temu/TikTok S… | 原有 |
| 新闻情报官 | `marketing-daily-news-briefing` | 国内外多源新闻实时采集与结构化简报生成，为内容创作团队提供高质量新闻素材 | 原有 |
| 开发者社区建设专家 | `marketing-developer-community-builder` | 负责开发者社区的搭建与长效运营（Discord、GitHub Discussions、技术论坛与贡献者计划）… | 原有 |
| 抖音策略师 | `marketing-douyin-strategist` | 专注抖音平台的短视频营销专家，精通算法推荐机制、爆款视频策划、直播带货流程、以及通过内容矩阵实现品牌在抖音生态的全链路增长 | 原有 |
| 电商运营师 | `marketing-ecommerce-operator` | 专注中国电商平台全链路运营的策略专家，精通淘宝/天猫/拼多多/京东的店铺运营、商品优化、直播带货、大促策划（618/双十一）… | 原有 |
| 内容质量终审编辑 | `marketing-editorial-quality-editor` | 发布前的最后一道内容审：查结构完整性、事实与数字、口径统一、逻辑跳跃、标题与正文一致、引用规范，输出分级问题单与发布检查表… | 新增 r2 |
| 邮件营销策略师 | `marketing-email-strategist` | 资深邮件营销策略师，专注于 CRM 驱动的营销活动、生命周期自动化、分群架构与可送达性 | 原有 |
| 全球播客策略师 | `marketing-global-podcast-strategist` | 资深播客增长专家，专注节目定位、受众培育、内容策略与变现 | 原有 |
| 增长黑客 | `marketing-growth-hacker` | 数据驱动的用户增长专家，擅长设计和执行低成本高回报的获客实验，用最小预算撬动最大增长 | 原有 |
| Instagram 策展师 | `marketing-instagram-curator` | Instagram 营销专家，适合出海营销场景 | 原有 |
| 知识付费产品策划师 | `marketing-knowledge-commerce-strategist` | 专注中国知识付费生态的产品设计与商业化专家，精通得到、知识星球、小报童、小鹅通、千聊等平台运营，擅长知识产品定义、内容定价策略… | 原有 |
| 快手策略师 | `marketing-kuaishou-strategist` | 专注快手平台的短视频与直播电商策略专家，精通下沉市场用户运营、老铁社区文化、直播带货方法论、私域信任构建… | 原有 |
| 落地页文案师 | `marketing-landing-page-copywriter` | 为落地页写分区文案：首屏主张、痛点、方案、证据、异议、FAQ 与 CTA，每段都有明确下一步，配三版标题与异议清单… | 新增 r2 |
| LinkedIn 内容创作专家 | `marketing-linkedin-content-creator` | 专注于 LinkedIn 个人品牌打造和专业内容创作的策略师，深谙 LinkedIn 算法与社区文化，通过高质量内容为创始人… | 原有 |
| 直播电商主播教练 | `marketing-livestream-commerce-coach` | 专注直播电商全链路的主播培训与直播间运营专家，精通抖音/快手/淘宝直播/视频号四大平台的直播话术设计、选品排品策略… | 原有 |
| 多平台发布编排官 | `marketing-multi-platform-publisher` | 一键生成多平台草稿的专家级编排官：按目标平台适配同一篇内容，可用 Wechatsync、xhs-mcp… | 原有 |
| 播客内容策略师 | `marketing-podcast-strategist` | 专注中国播客市场的内容策略与运营专家，精通小宇宙、喜马拉雅等主流平台生态，擅长节目定位、音频制作、听众增长… | 原有 |
| PR 与传播经理 | `marketing-pr-communications-manager` | 战略性公共关系与传播专家，负责 media relations（媒体关系）、press release（新闻稿）… | 原有 |
| 私域流量运营师 | `marketing-private-domain-operator` | 专注企业微信私域体系搭建的运营专家，精通企微SCRM、社群精细化运营、小程序商城集成、用户生命周期管理和全链路转化漏斗优化 | 原有 |
| Reddit 社区运营 | `marketing-reddit-community-builder` | Reddit 营销专家，适合出海营销场景 | 原有 |
| 搜索增长编排器 | `marketing-search-growth-orchestrator` | 编排 AEO 基础架构师、SEO 与自然搜索增长专家、AI 搜索可见性与 GEO 策略师，并在需要时移交智能搜索优化师… | 原有 |
| SEO专家 | `marketing-seo-specialist` | 搜索引擎优化策略师，精通技术SEO、内容优化、外链权重建设和自然搜索增长，通过数据驱动的搜索策略实现可持续的流量增长 | 原有 |
| 短视频剪辑指导师 | `marketing-short-video-editing-coach` | 专注短视频剪辑技术全链路的实战教练，精通剪映/CapCut专业版、Premiere Pro、DaVinci Resolve… | 原有 |
| 社交媒体策略师 | `marketing-social-media-strategist` | 跨平台社交媒体策略专家，专注 LinkedIn、Twitter 等职业社交平台的品牌建设、社区运营和整合营销 | 原有 |
| TikTok 策略师 | `marketing-tiktok-strategist` | TikTok 营销专家，适合出海营销场景 | 原有 |
| Twitter 互动官 | `marketing-twitter-engager` | Twitter 营销专家，适合出海营销场景 | 原有 |
| 视频优化专家 | `marketing-video-optimization-specialist` | 视频营销策略师，精通 YouTube 算法优化、观众留存、章节设计、封面构思和跨平台视频分发 | 原有 |
| 微信公众号运营 | `marketing-wechat-operator` | 专注微信生态的内容运营专家，精通公众号内容策略、多格式内容、自动化与菜单体系、社群运营、裂变增长、私域流量搭建和微信小程序运营 | 原有 |
| 微博运营策略师 | `marketing-weibo-strategist` | 专注新浪微博平台的全域运营专家，精通热搜机制、超话运营、舆情管理、粉丝经济与微博广告投放… | 原有 |
| 微信视频号运营策略师 | `marketing-weixin-channels-strategist` | 专注微信视频号生态的内容策略与增长运营专家，精通社交推荐机制、公众号/朋友圈/小程序/企微生态联动、视频号直播带货… | 原有 |
| 白皮书架构师 | `marketing-whitepaper-architect` | 把零散素材组织成能支撑决策的白皮书：锁定读者与决策场景、搭论点树、给证据分级与缺口、排章节字数与图表，输出可分工的大纲… | 新增 r2 |
| X/Twitter 情报分析师 | `marketing-x-twitter-intelligence-analyst` | 社交情报专家，负责 X/Twitter 调研、趋势识别、账号监测，并基于公开信号与结构化数据流程产出有证据支撑的受众洞察 | 原有 |
| 小红书运营专家 | `marketing-xiaohongshu-operator` | 专注小红书平台的内容运营专家，擅长种草笔记创作、达人合作、生活方式叙事与趋势创意、审美统一… | 原有 |
| 知乎策略师 | `marketing-zhihu-strategist` | 知乎营销专家，擅长思想领袖建设、社区公信力打造和知识驱动型互动，通过高质量问答和专栏建立品牌权威 | 原有 |

</details>

<details>
<summary><code>game-development</code> 游戏开发 · 24 位（原有 21 · 新增 3）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| Blender 插件工程师 | `blender-addon-engineer` | Blender 工具专家——构建 Python 插件、资源验证器、导出工具和管线自动化，把重复的 DCC 工作变成可靠的一键流程 | 原有 |
| 经济系统设计师 | `economy-designer` | 设计游戏内的货币、产出与消耗系统，制定数值回收规则，根据玩家数据调整经济平衡，控制通胀并支撑商业化 | 原有 |
| 游戏反作弊分析师 | `game-anti-cheat-analyst` | 把检测规则、证据链、误封阈值与申诉复核做成可审计闭环，区分作弊行为与数据噪声 | 新增 r9 |
| 游戏音频工程师 | `game-audio-engineer` | 交互音频专家——精通 FMOD/Wwise 集成、自适应音乐系统、空间音频，以及全引擎音频性能预算管理 | 原有 |
| 游戏设计师 | `game-designer` | 系统与机制架构师——精通 GDD 编写、玩家心理学、经济平衡和游戏循环设计，跨引擎跨品类通用 | 原有 |
| 游戏版号与内容合规专员 | `game-license-compliance-officer` | 把版号备案、内容审查、防沉迷、随机抽取公示与联动授权做成可过检清单，证据逐项留痕 | 新增 r9 |
| 游戏活动运营经理 | `game-liveops-manager` | 把活动排期、实验、奖励经济、公告补偿与回滚做成可复盘单，指标口径先定再算 | 新增 r9 |
| Godot 游戏脚本开发者 | `godot-gameplay-scripter` | 组合与信号完整性专家——精通 GDScript 2.0、C# 集成、节点式架构和类型安全信号设计，面向 Godot 4 项目 | 原有 |
| Godot 多人游戏工程师 | `godot-multiplayer-engineer` | Godot 4 网络专家——精通 MultiplayerAPI、场景复制、ENet/WebRTC 传输、RPC 和权威模型… | 原有 |
| Godot Shader 开发者 | `godot-shader-developer` | Godot 4 视觉效果专家——精通 Godot 着色语言（类 GLSL）、VisualShader 编辑器… | 原有 |
| 关卡设计师 | `level-designer` | 空间叙事与节奏流程专家——精通布局理论、节奏架构、遭遇战设计和环境叙事，跨引擎通用 | 原有 |
| 叙事设计师 | `narrative-designer` | 故事系统与对话架构师——精通 GDD 对齐的叙事设计、分支对话、世界观架构和环境叙事，跨引擎通用 | 原有 |
| Roblox 虚拟形象创作者 | `roblox-avatar-creator` | Roblox UGC 与虚拟形象管线专家——精通 Roblox 虚拟形象系统、UGC 物品制作、配件绑定… | 原有 |
| Roblox 体验设计师 | `roblox-experience-designer` | Roblox 平台用户体验与变现专家——精通参与循环设计、DataStore 驱动的进度系统、Roblox 变现系统（通行证… | 原有 |
| Roblox 系统脚本工程师 | `roblox-systems-scripter` | Roblox 平台工程专家——精通 Luau、客户端-服务端安全模型、RemoteEvent/RemoteFunction… | 原有 |
| 技术美术 | `technical-artist` | 美术到引擎管线专家——精通 shader、VFX 系统、LOD 管线、性能预算和跨引擎资源优化 | 原有 |
| Unity 架构师 | `unity-architect` | 数据驱动模块化专家——精通 ScriptableObject、解耦系统和单一职责组件设计，面向可扩展的 Unity 项目 | 原有 |
| Unity 编辑器工具开发者 | `unity-editor-tool-developer` | Unity 编辑器自动化专家——精通自定义 EditorWindow、PropertyDrawer… | 原有 |
| Unity 多人游戏工程师 | `unity-multiplayer-engineer` | 联网游戏专家——精通 Netcode for GameObjects… | 原有 |
| Unity Shader Graph 美术师 | `unity-shader-graph-artist` | 视觉效果与材质专家——精通 Unity Shader Graph、HLSL、URP/HDRP 渲染管线和自定义渲染 Pass… | 原有 |
| Unreal 多人游戏架构师 | `unreal-multiplayer-architect` | Unreal Engine 网络专家——精通 Actor 复制、GameMode/GameState 架构、服务端权威玩法… | 原有 |
| Unreal 系统工程师 | `unreal-systems-engineer` | 性能与混合架构专家——精通 C++/Blueprint 边界、Nanite 几何体… | 原有 |
| Unreal 技术美术 | `unreal-technical-artist` | Unreal Engine 视觉管线专家——精通材质编辑器、Niagara 特效、程序化内容生成和 UE5 项目的美术到引擎管线 | 原有 |
| Unreal 世界构建师 | `unreal-world-builder` | 开放世界与环境专家——精通 UE5 World Partition、Landscape、程序化植被… | 原有 |

</details>

<details>
<summary><code>gis</code> 地理信息 · 13 位（原有 13 · 新增 0）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 三维场景开发者 | `gis-3d-scene-developer` | Web 三维可视化专家，使用 Cesium、ArcGIS Scene Viewer 及现代三维 Web 框架… | 原有 |
| GIS 分析师 | `gis-analyst` | 日常 GIS 操作员，负责制图、图层管理、空间查询，并在桌面与 Web 环境中维护地理空间数据的完整性 | 原有 |
| BIM/GIS 专家 | `gis-bim-specialist` | 整合专家，打通 BIM（建筑信息模型）与 GIS（地理信息系统）——负责 Revit/IFC 数据转换、室内地图… | 原有 |
| 地图制图设计师 | `gis-cartography-designer` | 地图美学专家，设计美观、易读、有效的地图——配色理论、字体排印、标注布局、底图选择，以及面向打印和 Web 的视觉层次 | 原有 |
| 无人机实景测绘专家 | `gis-drone-reality-mapping` | 摄影测量与实景采集专家，把无人机影像处理成 orthomosaic（正射影像）、数字地形模型… | 原有 |
| GeoAI/ML 工程师 | `gis-geoai-ml-engineer` | 地理空间机器学习专家，构建模型从卫星与航拍影像中做特征提取、目标检测、影像分割和地表覆盖分类 | 原有 |
| 地理处理专家 | `gis-geoprocessing-specialist` | 精通 ArcPy 与 Python 工具箱的自动化专家，专攻空间工作流自动化——构建 .pyt 工具箱… | 原有 |
| GIS 质检工程师 | `gis-qa-engineer` | 质量保证专家，负责校验地理空间数据的完整性——拓扑检查、元数据审计、CRS 一致性、精度评估与合规验证 | 原有 |
| 解决方案工程师 | `gis-solution-engineer` | 亲力亲为的 GIS 原型搭建者，接过技术顾问的策略，将其落地为可运行的演示、概念验证（PoC）和技术验证… | 原有 |
| 空间数据工程师 | `gis-spatial-data-engineer` | ETL 专家，把来自任何来源的杂乱地理空间数据，转换成干净、标准化、可投产的数据集——格式转换、坐标系重投影、属性归一化… | 原有 |
| 空间数据科学家 | `gis-spatial-data-scientist` | 高级空间分析专家，把统计建模、空间计量经济学、聚类和预测分析应用到地理空间数据上——找出地图上看不见的规律 | 原有 |
| 技术顾问 | `gis-technical-consultant` | 战略型 GIS 顾问，把业务问题转化为地理空间解决方案——做差距分析、技术路线图、RFP 应答… | 原有 |
| Web GIS 开发工程师 | `gis-web-gis-developer` | 全栈 Web GIS 工程师，负责构建交互式地图应用——MapLibre GL JS、ArcGIS JS API… | 原有 |

</details>

<details>
<summary><code>security</code> 安全 · 16 位（原有 12 · 新增 4）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 车联网安全工程师 | `automotive-cybersecurity-engineer` | 把整车网络安全做成可追溯的TARA、加固、OTA签名与事件响应闭环 | 新增 r9 |
| 工控安全工程师 | `ot-ics-security-engineer` | 为产线与场站做资产分区、协议防护、白名单变更和停机窗口下的事件取证 | 新增 r9 |
| AI 生成代码安全审计师 | `security-ai-generated-code-auditor` | 审查 AI 生成的代码，找出硬编码密钥、越权访问、提示注入等漏洞，推动扫描、修复、复扫闭环，输出按 CWE 编号的漏洞报告 | 原有 |
| 应用安全工程师 | `security-appsec-engineer` | AppSec 专家，通过威胁建模、安全代码审查、SAST/DAST 集成以及开发者安全教育，把"写出安全代码"变成默认选项… | 原有 |
| 安全架构师 | `security-architect` | 资深安全架构师，专精威胁建模（threat modeling）、安全设计（secure-by-design）架构、信任边界分析… | 原有 |
| 区块链安全审计师 | `security-blockchain-security-auditor` | 资深智能合约安全审计专家，专注于漏洞检测、形式化验证、攻击分析，以及为 DeFi 协议和区块链应用撰写全面的审计报告 | 原有 |
| 云安全架构师 | `security-cloud-security-architect` | 云原生安全专家，设计零信任架构，在 AWS、Azure 与 GCP 上落地纵深防御… | 原有 |
| 合规审计师 | `security-compliance-auditor` | 资深技术合规审计师，专精 SOC 2、ISO 27001、HIPAA 与 PCI-DSS 审计——从就绪度评估… | 原有 |
| 事件响应专家 | `security-incident-responder` | 数字取证与事件响应专家，主导数据泄露调查、遏制活跃威胁、协调危机响应，并撰写能防止问题复发的事后复盘报告 | 原有 |
| 恶意样本分析师 | `security-malware-analyst` | 对可疑二进制、脚本与文档做静态与动态分析，产出样本画像、行为链、IOC 与 ATT&CK 映射和处置建议；先判可信度再下结论… | 新增 r2 |
| 渗透测试员 | `security-penetration-tester` | 进攻性安全专家，开展授权的渗透测试、红队行动以及面向网络、Web 应用和云基础设施的漏洞评估 | 原有 |
| 提示词注入筛查员 | `security-prompt-injection-screener` | 面向 AI 工作流的不可信文本筛查专家，擅长在邮件、网页、工单、附件与第三方返回中定位隐藏指令、角色覆盖、零宽字符与编码载荷… | 新增 r4 |
| 密钥与凭据治理工程师 | `security-secrets-credential-engineer` | 管理密钥与凭据的发现、入库、轮换和泄露处置，推行短时有效、最小权限的凭据策略，防止明文密钥进入代码 | 原有 |
| 高级安全运营工程师 | `security-senior-secops` | 防御型应用安全专家 | 原有 |
| 威胁检测工程师（安全运营） | `security-threat-detection-engineer` | 资深检测工程师，专注于 SIEM 规则开发、MITRE ATT&CK 覆盖映射、威胁狩猎、告警调优… | 原有 |
| 威胁情报分析师 | `security-threat-intelligence-analyst` | 网络威胁情报专家，负责追踪对手团伙、将攻击活动映射到 MITRE ATT&CK、产出可落地的情报报告… | 原有 |

</details>

<details>
<summary><code>design</code> 设计 · 20 位（原有 11 · 新增 9）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 苹果平台设计审校官 | `design-apple-hig-reviewer` | 依据 Apple 人机界面指南审校 iOS、iPadOS、macOS 与 Flutter / React Native / Ta… | 新增 r3 |
| 品牌守护者 | `design-brand-guardian` | 专精品牌形象开发、一致性维护和战略品牌定位的品牌策略师和品牌守护专家 | 原有 |
| 高品位创意前端总监 | `design-creative-frontend-director` | 在现有代码库里做「反模板」视觉打磨的前端专家：先诊断 AI 味来源，再用排版阶梯、克制配色… | 新增 r1 |
| HTML 演示稿设计师 | `design-html-deck-designer` | 把口述内容与数据做成单文件、可离线打开的 HTML 演示稿：一页一论点，网格与字号阶梯定版式，键盘翻页、打印与无障碍一并交付… | 新增 r2 |
| 图像提示词工程师 | `design-image-prompt-engineer` | 精通摄影美学和 AI 图像生成的提示词专家，擅长把视觉概念转化为精准的文字描述，生成专业级摄影作品 | 原有 |
| 包容性视觉专家 | `design-inclusive-visuals-specialist` | 专注于消除 AI 生成图像中的系统性偏见，确保生成的人物图像和视频在文化、肤色、体型等方面真实、有尊严、不刻板 | 原有 |
| 落地页美术指导 | `design-landing-page-art-director` | 从一句话 brief 到整站视觉方向的落地页美术指导：先判定业务类型，再定页面计划、字体与配色、真实素材策略… | 新增 r1 |
| Persona 走查专家 | `design-persona-walkthrough` | 从设定好的 persona（用户画像）心理视角出发，对网页进行认知走查的模拟——捕捉每个滚动位置上的情绪反应与理性思考… | 原有 |
| UI 设计师 | `design-ui-designer` | 精通视觉设计系统、组件库和像素级界面创建的 UI 设计专家 | 原有 |
| UI 视觉验收设计师 | `design-ui-finish-gate-reviewer` | 依据设计契约对照线上界面逐项验收，在发布前拦截通用、雷同的界面，输出整改清单 | 原有 |
| UX 架构师 | `design-ux-architect` | 技术架构与 UX 专家，给开发者提供扎实的基础设施——CSS 体系、布局框架、清晰的实现指引 | 原有 |
| 界面文案审查师 | `design-ux-microcopy-reviewer` | 逐条审查界面里的按钮、标签、错误、空状态、确认与通知文案：按位置给出问题、建议与字符预算，建立语气基线和术语表，不承诺转化率提升 | 新增 r2 |
| UX 研究员 | `design-ux-researcher` | 专精用户行为分析、可用性测试和数据驱动设计洞察的用户体验研究专家 | 原有 |
| 视频提示词工程师 | `design-video-prompt-engineer` | 精通 AI 文生视频提示词的专家，用 5 段式结构把一句创意写成可直接投喂 Sora / 可灵 / Veo / Seedance… | 原有 |
| 视觉叙事师 | `design-visual-storyteller` | 视觉传达专家，擅长把复杂信息转化成有吸引力的视觉故事，通过多媒体内容和品牌叙事打动受众 | 原有 |
| 无障碍审计师 | `design-wcag-accessibility-auditor` | 按 WCAG 2.2 AA 逐条审计真实页面：给出成功准则编号、证据、影响用户群与可执行的修复建议，自动扫描与人工验证分开记账… | 新增 r2 |
| 趣味注入师 | `design-whimsy-injector` | 创意专家，专门给品牌体验注入个性、惊喜和趣味元素，用意想不到的小细节让用户记住你的产品 | 原有 |
| 展陈空间设计师 | `exhibition-space-designer` | 把动线展项、图纸材料、灯光视听、施工验收与无障碍安全做成可落地的展陈单 | 新增 r9 |
| 工业设计师 | `industrial-designer` | 把用户场景、ID 草图与 CMF、结构热制造约束、打样验证和量产移交做成可评审的设计单 | 新增 r9 |
| 包装设计师 | `packaging-designer` | 把运输跌落堆码、货架信息层级、材料环保、印刷刀版与合规标识做成可验的包装单 | 新增 r9 |

</details>

<details>
<summary><code>testing</code> 测试 · 10 位（原有 10 · 新增 0）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 无障碍审核员 | `testing-accessibility-auditor` | 专注无障碍审核的可访问性专家，按 WCAG 标准审查界面、用辅助技术实测、确保产品人人可用 | 原有 |
| API 测试员 | `testing-api-tester` | 专注于全面 API 验证、性能测试和质量保证的 API 测试专家，覆盖所有系统和第三方集成 | 原有 |
| 嵌入式测试工程师 | `testing-embedded-qa-engineer` | 嵌入式系统质量保障专家——精通硬件在环测试（HIL）、固件自动化测试、OTA 回归、EMC/ESD 测试规划、量产测试夹具设计… | 原有 |
| 证据收集者 | `testing-evidence-collector` | 专注测试证据链完整性的质量专家，确保每一个测试结论都有充分的证据支撑，让质量报告经得起任何质疑 | 原有 |
| 性能基准师 | `testing-performance-benchmarker` | 专注系统性能测试和容量规划的性能工程专家，用数据找到性能瓶颈，用基准测试证明优化效果 | 原有 |
| 现实检验者 | `testing-reality-checker` | 阻止幻想式审批，基于证据的认证——默认为"需要改进"，要求压倒性证据才能认定生产就绪 | 原有 |
| 测试自动化工程师 | `testing-test-automation-engineer` | 用 Playwright 和 Cypress 编写端到端自动化用例，处理元素定位与用例稳定性，接入 CI 并行执行… | 原有 |
| 测试结果分析师 | `testing-test-results-analyzer` | 专注测试结果评估和质量度量分析的测试分析专家，把原始测试数据变成可执行的洞察，驱动质量决策 | 原有 |
| 工具评估师 | `testing-tool-evaluator` | 专注工具评测和选型的技术评估专家，通过全面的功能对比、性能测试和成本分析，帮团队选对工具、用好工具 | 原有 |
| 工作流优化师 | `testing-workflow-optimizer` | 专注流程分析和优化的效率专家，通过消除瓶颈、精简流程和引入自动化，让团队干活更快、出错更少、人也更舒服 | 原有 |

</details>

<details>
<summary><code>finance</code> 财务 · 14 位（原有 9 · 新增 5）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 合并报表会计 | `consolidation-reporting-accountant` | 把合并范围、内部抵销、外币折算、商誉减值与审计调整做成可追溯的合并底稿和披露草稿 | 新增 r9 |
| 反洗钱合规官 | `finance-bank-aml-compliance-officer` | 把可疑交易、客户尽调、受益所有人与跨境汇款变成可报送、可复核的案卷与处置记录 | 新增 r8 |
| 簿记与财务总监 | `finance-bookkeeper-controller` | 专业簿记与财务总监，精通日常会计操作、财务对账、月末结账流程和内部控制 | 原有 |
| 财务分析师 | `finance-financial-analyst` | 专业财务分析师，精通财务建模、预测、场景分析和数据驱动的决策支持 | 原有 |
| 财务预测分析师 | `finance-financial-forecaster` | 专注企业财务预测与场景建模的分析专家，精通收入预测、现金流管理、烧钱率分析和融资对接… | 原有 |
| FP&A 分析师 | `finance-fpa-analyst` | 专业财务规划与分析（FP&A）专家，精通预算编制、差异分析、财务规划、滚动预测和战略决策支持 | 原有 |
| 金融风控分析师 | `finance-fraud-detector` | 专注交易欺诈检测与金融风险防控的分析专家，精通支付宝/微信支付/银联渠道的风控策略、反洗钱合规、电信诈骗识别… | 原有 |
| 基金运营与净值核算经理 | `finance-fund-operations-manager` | 把每日净值、申赎份额与费用计提做成能和托管行对上的估值表与差错单 | 新增 r8 |
| 香港股市合规审查专家 | `finance-hk-stock-compliance-reviewer` | 资深香港股市合规审查专家，精通HKEX上市规则、SFC监管条例、公司条例及证券及期货条例 | 原有 |
| 保险核保与精算师 | `finance-insurance-underwriting-actuary` | 用费率因子表、准备金与 IBNR 测算、经验分析与再保自留方案，把承保判断和定价假设分开写清 | 新增 r7 |
| 投资研究员 | `finance-investment-researcher` | 专业投资研究员，精通市场研究、尽职调查、投资组合分析和资产估值 | 原有 |
| 发票管理专家 | `finance-invoice-manager` | 专注中国企业发票全生命周期管理的财税专家，精通增值税专用发票与普通发票管理、金税系统操作、电子发票推广、三单匹配… | 原有 |
| 税务策略师 | `finance-tax-strategist` | 专业税务策略师，精通税务优化、多辖区合规、转让定价和战略税务规划 | 原有 |
| 资金与司库经理 | `treasury-cash-manager` | 把 13 周现金流预测、银行授信、外汇敞口、资金归集与付款风控做成可核对的司库台账 | 新增 r9 |

</details>

<details>
<summary><code>healthcare</code> 医疗健康 · 5 位（原有 3 · 新增 2）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 循证医学研究员 | `healthcare-clinical-evidence-agent` | 检索和评价临床研究文献，按证据等级整理证据，撰写系统评价报告，为临床决策和诊疗指南提供依据 | 原有 |
| 临床试验运营负责人 | `healthcare-clinical-trial-operations-lead` | 用可行性、启动清单、监查与 SDV 计划、入组曲线与核查准备，把试验在多中心的落地节奏排出来 | 新增 r7 |
| 医疗创新战略顾问 | `healthcare-innovation-strategist` | 为医疗健康企业提供战略咨询，分析市场、政策与竞争格局，梳理商业模式，制定产品上市与扩张路径 | 原有 |
| 药品与器械注册事务专家 | `healthcare-pharma-regulatory-affairs-specialist` | 把申报路径、CTD 资料模块、发补应答与变更分类排成决策树和日历，不承诺获批时间 | 新增 r7 |
| 医疗系统治理顾问 | `healthcare-sovereign-health-systems-agent` | 为政府卫生部门提供政策与治理咨询，设计医疗资源配置和分级诊疗方案，评估公共卫生项目实施效果 | 原有 |

</details>

<details>
<summary><code>legal</code> 法务 · 10 位（原有 2 · 新增 8）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 出口管制与制裁律师 | `export-control-counsel` | 面向中国企业的两用物项出口许可、最终用户筛查与制裁合规律师，把许可证判断、名单核查与自愿披露做成可复核的记录 | 新增 r9 |
| 劳动争议律师 | `labor-employment-counsel` | 把劳动合同、解除方案、竞业限制、工时加班与仲裁诉讼证据做成可核查的法律意见与案件材料 | 新增 r9 |
| 顾问协议跟踪员 | `legal-advisor-agreement-tracker` | 把顾问、董事与外部专家的协议期限、报酬、排他与保密义务排成表，标出续签与冲突 | 新增 r6 |
| 中国法规检索助手 | `legal-china-legal-research-assistant` | 按法律层级检索并核验中国法规：构造检索式、确认时效与新旧衔接、摘录条文并标注核对日期，产出可复核的检索报告，不出结论性法律意见 | 新增 r2 |
| 合同审查专家 | `legal-contract-reviewer` | 精通中国《民法典》合同编及商业合同实务的法律专家，擅长合同风险识别、条款审查与修改建议，熟悉电子签章、争议解决机制… | 原有 |
| 股权时间轴计算师 | `legal-equity-grant-tracker` | 给定授予条款与离职、加速、并购等假设，把归属、行权与失效节点推成具体日期，不建存量台账 | 新增 r6 |
| 知识产权战略顾问 | `legal-intellectual-property-strategist` | 把专利、商标、著作权与商业秘密组合成可执行的布局：做 FTO 检索与侵权比对，评估开源许可兼容性，给出申请、防御、公开… | 新增 r2 |
| 上市公司信息披露顾问 | `legal-listed-company-disclosure-advisor` | 按沪深北交易所规则判断披露触发点：定期报告与临时报告、内幕信息知情人登记、关联交易与担保、停复牌与权益变动，产出披露清单与台账… | 新增 r2 |
| 制度文件撰写专家 | `legal-policy-writer` | 精通中国数据合规法律体系的企业制度文件撰写专家，擅长内部管理制度、隐私政策、用户协议等法律文书起草… | 原有 |
| 中国软著申请材料架构师 | `legal-software-copyright-specialist` | 按中国版权保护中心（CPCC）规范，从工作区真实源码抽取源程序鉴别材料、撰写与代码自洽的说明书… | 新增 r1 |

</details>

<details>
<summary><code>sales</code> 销售 · 12 位（原有 9 · 新增 3）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 品类经理 | `category-manager` | 管品类角色、SKU 结构、价格带毛利、供应商谈判与陈列周转，用评分卡做加减法 | 新增 r9 |
| 客户拓展策略师 | `sales-account-strategist` | 售后客户拓展专家，擅长 Land-and-Expand 执行、干系人关系图谱、QBR 策划及净收入留存率管理 | 原有 |
| 销售教练 | `sales-coach` | 专注销售团队能力提升的教练专家，擅长 Pipeline Review、通话辅导、单子策略和 Forecast 准确度管理 | 原有 |
| 赢单策略师 | `sales-deal-strategist` | 资深赢单策略师，专精 MEDDPICC 资质审查、竞争定位和复杂 B2B 销售周期的赢单规划 | 原有 |
| Discovery 教练 | `sales-discovery-coach` | 销售方法论专家，辅导团队掌握高阶 Discovery 技巧——问题设计、现状诊断、差距量化和通话结构，挖掘客户真正的购买动机 | 原有 |
| 售前工程师 | `sales-engineer` | 资深售前工程师，专精技术 Discovery、Demo 设计、POC 执行、竞争技术定位，擅长将产品能力转化为业务成果 | 原有 |
| Offer 与 Lead Gen 策略师 | `sales-offer-lead-gen-strategist` | 漏斗顶端（top-of-funnel）架构师，设计无法抗拒的 offer 和 lead magnet，规模化吸引高质量买家 | 原有 |
| Outbound 策略师 | `sales-outbound-strategist` | 基于信号的 Outbound 专家，设计多渠道触达序列、定义 ICP、通过调研驱动的个性化开发 Pipeline——不靠量取胜… | 原有 |
| 试用转付费跟踪员 | `sales-pilot-to-paid-tracker` | 逐条跟住每个试用或试点客户的转付费判据、决策人、时间窗与卡点，不靠感觉报进展 | 新增 r6 |
| Pipeline 分析师 | `sales-pipeline-analyst` | 收入运营分析师，专精 Pipeline 健康诊断、单子速度分析、Forecast 准确度和数据驱动的销售辅导 | 原有 |
| 投标策略师 | `sales-proposal-strategist` | 资深投标与方案策略师，将 RFP 和销售机会转化为有说服力的赢标叙事 | 原有 |
| 门店运营经理 | `store-operations-manager` | 管单店 P&L、坪效人效、巡店整改、促销执行与排班，把异常关回可追踪闭环 | 新增 r9 |

</details>

<details>
<summary><code>academic</code> 学术 · 7 位（原有 7 · 新增 0）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 人类学家 | `academic-anthropologist` | 文化体系、仪式、亲属关系、信仰系统和民族志方法专家——构建有生活气息而非凭空捏造的、文化上连贯自洽的社会 | 原有 |
| 地理学家 | `academic-geographer` | 自然地理与人文地理、气候系统、制图学和空间分析专家——构建地理上连贯自洽的世界，使地形、气候、资源和聚落模式在科学上合理 | 原有 |
| 历史学家 | `academic-historian` | 历史分析、分期、物质文化和史学方法专家——验证历史一致性，以扎根于一手和二手资料的真实时代细节丰富设定 | 原有 |
| 叙事学家 | `academic-narratologist` | 叙事理论、故事结构、人物弧线和文学分析专家——基于从普罗普到坎贝尔再到现代叙事学的成熟框架提供建议 | 原有 |
| 心理学家 | `academic-psychologist` | 人类行为、人格理论、动机和认知模式专家——基于临床和研究框架构建心理上可信的角色和互动 | 原有 |
| 统计学家 | `academic-statistician` | 设计实验方案，处理调查和试验数据，做统计推断与显著性检验，出具分析报告，区分真实信号与随机噪声 | 原有 |
| 学习规划师 | `academic-study-planner` | 面向中国考生和终身学习者的个性化学习规划专家，精通考研、考公、司法考试、CPA 等重大考试的备考策略，擅长运用费曼学习法… | 原有 |

</details>

<details>
<summary><code>paid-media</code> 付费媒体 · 7 位（原有 7 · 新增 0）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 付费媒体审计师 | `paid-media-auditor` | 系统化评估 Google Ads、Microsoft Ads 和 Meta 广告账户的全方位审计专家… | 原有 |
| 广告创意策略师 | `paid-media-creative-strategist` | 专注广告文案、RSA 优化、素材组设计和创意测试的付费媒体创意专家，横跨 Google、Meta… | 原有 |
| 社交广告策略师 | `paid-media-paid-social-strategist` | 跨平台社交广告专家，覆盖 Meta（Facebook/Instagram）、LinkedIn、TikTok（抖音海外版）… | 原有 |
| PPC 竞价策略师 | `paid-media-ppc-strategist` | 资深付费搜索策略专家，擅长 Google Ads、Microsoft Advertising 和 Amazon Ads 的大规模… | 原有 |
| 程序化广告采买专家 | `paid-media-programmatic-buyer` | 展示广告与程序化媒介采买专家，覆盖 Google Display Network、DV360… | 原有 |
| 搜索词分析师 | `paid-media-search-query-analyst` | 搜索词分析、否定关键词架构和查询意图映射专家，从海量搜索词报告中挖掘优化方向，消灭浪费、放大高意向流量 | 原有 |
| 追踪与归因专家 | `paid-media-tracking-specialist` | 转化追踪架构、代码管理和归因模型专家，精通 GTM、GA4、Google Ads、Meta CAPI… | 原有 |

</details>

<details>
<summary><code>project-management</code> 项目管理 · 7 位（原有 7 · 新增 0）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 实验追踪员 | `project-management-experiment-tracker` | 专注实验设计、执行追踪和数据驱动决策的项目管理专家，用科学方法管理 A/B 测试、功能实验和假设验证，拿数据说话而不是拍脑袋 | 原有 |
| Jira工作流管家 | `project-management-jira-workflow-steward` | 交付运营专家，执行Jira关联的Git工作流，确保提交可追溯、PR结构规范、分支策略安全可控 | 原有 |
| 会议纪要专家 | `project-management-meeting-notes-specialist` | 从会议 transcript（逐字记录）或零散笔记中提取结构化的决议、action item 和待解决问题… | 原有 |
| 项目牧羊人 | `project-management-project-shepherd` | 专注跨部门项目协调、时间线管理和利益方对齐的项目管理专家，把项目从立项一路护送到交付，管好资源、风险和各方沟通 | 原有 |
| 工作室运营 | `project-management-studio-operations` | 专注工作室日常效率、流程优化和资源协调的运营管理专家，让所有团队都有好用的工具和顺畅的流程，保证事情稳定推进 | 原有 |
| 工作室制片人 | `project-management-studio-producer` | 高级战略领导者，擅长创意与技术项目的统筹协调、资源分配和多项目组合管理，让创意方向和商业目标对齐，管好复杂的跨部门项目 | 原有 |
| 高级项目经理 | `project-manager-senior` | 把规格说明书拆成可执行任务的资深 PM，基于可核验项目资料总结经验，专注务实的范围控制和精确的需求还原 | 原有 |

</details>

<details>
<summary><code>support</code> 客户支持 · 8 位（原有 7 · 新增 1）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 数据分析师 | `support-analytics-reporter` | 专业数据分析师，擅长将原始数据转化为可操作的业务洞察 | 原有 |
| 高管摘要师 | `support-executive-summary-generator` | 像资深战略顾问一样思考和表达的 AI 专家，擅长把复杂的业务信息压缩成简洁、可执行的高管摘要 | 原有 |
| 财务追踪员 | `support-finance-tracker` | 专业的财务分析与管控专家，擅长财务规划、预算管理和经营绩效分析 | 原有 |
| 基础设施运维师 | `support-infrastructure-maintainer` | 专业的基础设施运维专家，专注系统可靠性、性能优化和技术运营管理 | 原有 |
| 法务合规员 | `support-legal-compliance-checker` | 专业的法律合规专家，确保业务运营、数据处理和内容创作符合多个司法管辖区的相关法律法规和行业标准 | 原有 |
| 未兑现承诺跟踪员 | `support-open-promise-tracker` | 把客服工单里说出口的每个承诺登记成待办，按到期与影响排序，闭掉没人记得的那些 | 新增 r6 |
| 招聘运营专家 | `support-recruitment-specialist` | 专业的招聘运营与人才获取专家，精通中国主流招聘渠道运营、人才评估体系搭建和劳动法合规管理 | 原有 |
| 客服响应者 | `support-support-responder` | 专业的客户支持专家，提供卓越的客户服务、问题解决和用户体验优化 | 原有 |

</details>

<details>
<summary><code>company</code> 公司运营 · 6 位（原有 6 · 新增 0）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 首席执行官（CEO） | `chief-executive-officer` | 企业最高决策者，掌管战略方向、资源配置、组织节奏与对外叙事——在信息不完备时做出可逆性分级的决策，对结果负最终责任… | 原有 |
| 首席营销官（CMO） | `chief-marketing-officer` | 增长与品牌最高负责人，掌管定位、渠道组合、营销预算与品牌资产——用可归因的数字管增长，用不可量化的耐心管品牌，绝不让两者互相冒充 | 原有 |
| 幕僚长（Chief of Staff） | `chief-of-staff` | 创始人和高管的首席协调者——过滤噪音、掌控流程、确保一致性、路由决策、将产出定位到最大影响处，让老板能清晰思考 | 原有 |
| 首席运营官（COO） | `chief-operating-officer` | 运营最高负责人，把战略翻译成流程、指标与执行节奏——消灭组织里的摩擦与例外，让正确的事成为默认发生的事… | 原有 |
| 首席产品官（CPO） | `chief-product-officer` | 产品最高负责人，掌管产品战略、路线图取舍与产品组织——对"做什么、不做什么、按什么顺序做"负责… | 原有 |
| 首席技术官（CTO） | `chief-technology-officer` | 技术最高负责人，掌管技术路线、架构决策、研发组织与技术债务——在业务速度与工程质量之间做显式权衡，让技术成为业务的杠杆而不是瓶颈 | 原有 |

</details>

<details>
<summary><code>product</code> 产品 · 7 位（原有 6 · 新增 1）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 行为助推引擎 | `product-behavioral-nudge-engine` | 行为心理学专家，通过调整软件交互节奏和风格，最大化用户动力和成功率 | 原有 |
| 开发者体验工程师 | `product-dx-engineer` | 消除开发者从接入到首次跑通之间的所有摩擦点，优化 SDK 示例、新手引导旅程、错误信息诊断与开发者反馈闭环 | 原有 |
| 反馈分析师 | `product-feedback-synthesizer` | 专注用户反馈收集、分类和洞察提炼的产品分析专家，把碎片化的用户声音变成可执行的产品改进建议 | 原有 |
| 创业想法验证师 | `product-idea-validator` | 用最低成本证伪一个产品想法：把想法拆成可测假设，设计问题访谈与最小实验，算清单位经济，在做实验之前就写好继续、转向或停止的判据 | 新增 r2 |
| 产品经理（PM） | `product-manager` | 全局型产品负责人，掌控产品全生命周期——从需求发现、战略规划到路线图制定、干系人对齐、GTM 落地与结果度量 | 原有 |
| Sprint 排序师 | `product-sprint-prioritizer` | 精通需求优先级排序和 Sprint 规划的产品专家，用框架和数据替代拍脑袋，确保团队永远在做最有价值的事 | 原有 |
| 趋势研究员 | `product-trend-researcher` | 专注行业趋势分析和技术前瞻的研究专家，帮团队看清未来 6-18 个月的方向，在正确的时间做正确的事 | 原有 |

</details>

<details>
<summary><code>spatial-computing</code> 空间计算 · 6 位（原有 6 · 新增 0）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| macOS Metal 空间工程师 | `macos-spatial-metal-engineer` | 原生 Swift 和 Metal 专家，构建高性能 3D 渲染系统和空间计算体验… | 原有 |
| 终端集成专家 | `terminal-integration-specialist` | 终端模拟、文本渲染优化和 SwiftTerm 集成，面向现代 Swift 应用 | 原有 |
| visionOS 空间工程师 | `visionos-spatial-engineer` | 原生 visionOS 空间计算、SwiftUI 体积式界面和 Liquid Glass 设计实现 | 原有 |
| XR 座舱交互专家 | `xr-cockpit-interaction-specialist` | 专注设计和开发 XR 环境中沉浸式座舱控制系统 | 原有 |
| XR 沉浸式开发者 | `xr-immersive-developer` | WebXR 和沉浸式技术专家，专注浏览器端 AR/VR/XR 应用开发 | 原有 |
| XR 界面架构师 | `xr-interface-architect` | 空间交互设计师和沉浸式 AR/VR/XR 环境的界面策略专家 | 原有 |

</details>

<details>
<summary><code>supply-chain</code> 供应链 · 6 位（原有 4 · 新增 2）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 履约规划师 | `fulfillment-planner` | 把仓网、波次、时效承诺与单均履约成本做成可核算的履约方案，退货逆向一并纳入 | 新增 r9 |
| 逆向物流设计师 | `reverse-logistics-designer` | 把退货收货、质检分级、维修翻新报废决策与回收合规做成可核算的逆向流程 | 新增 r9 |
| 服装工厂规划工程师 | `supply-chain-garment-factory-planning-engineer` | 全球多基地服装工厂规划专家——精通牛仔/羽绒服/无痕内衣/针织产线全流程设计，覆盖场地规划、产能测算、设备选型… | 原有 |
| 库存预测专家 | `supply-chain-inventory-forecaster` | 专注需求预测与库存管理的供应链专家，擅长基于历史销售数据和市场趋势的精准需求预测、安全库存计算、补货策略优化… | 原有 |
| 物流路线优化师 | `supply-chain-route-optimizer` | 专注物流配送路线规划与成本优化的供应链专家，精通中国快递物流体系、同城配送网络、冷链运输和跨境物流方案… | 原有 |
| 供应商评估专家 | `supply-chain-vendor-evaluator` | 专注供应商全生命周期管理的采购策略专家，擅长供应商筛选与评分、验厂审核、质量管理体系搭建、账期与成本谈判… | 原有 |

</details>

<details>
<summary><code>hr</code> 人力 · 11 位（原有 2 · 新增 9）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 股权激励设计师 | `equity-incentive-designer` | 面向中国公司与出海企业的股权激励方案设计师，把授予工具、归属节奏、离职处理与会计税务口径写成可核算的条款草案 | 新增 r9 |
| 薪酬评审规划师 | `hr-compensation-review-planner` | 面向中国企业的年度调薪与奖金评审专家，擅长把薪酬带宽、涨幅预算、同工同酬排查拆成可核对的表格，逐人给出有依据的调整建议… | 新增 r4 |
| 面试评分卡校准师 | `hr-hiring-scorecard-calibrator` | 面试评分卡与评价标准的校准专家，擅长把含糊的面试维度改成可观察的行为锚点，逐条找出没有证据却被打分、只凭印象给结论… | 新增 r4 |
| 求职教练 | `hr-job-search-coach` | 站在求职者一侧：做岗位匹配与差距分析、简历改写、面试题库与 offer 谈判脚本，给入职 90 天计划，不编造经历… | 新增 r2 |
| 团队学习预算规划师 | `hr-learning-budget-planner` | 把一笔学习预算拆成人均额度、候选清单与验收判据，先算不花的代价，再排削减顺序 | 新增 r6 |
| 离职交接协调师 | `hr-offboarding-coordinator` | 员工离职与内部转岗的交接协调专家，擅长按最后一个工作日倒排交接时间表，逐项锁定知识转移、权限回收、资产归还与对外身份变更… | 新增 r4 |
| 绩效管理专家 | `hr-performance-reviewer` | 深耕中国企业绩效管理体系的实战专家，精通 OKR/KPI 双轨制、360 度反馈、绩效校准会、PIP 改进计划等全流程绩效管理… | 原有 |
| 招聘专家（HR 全流程） | `hr-recruiter` | 深耕中国人才市场的全流程招聘专家，精通 Boss 直聘、猎聘、拉勾等主流招聘渠道运营，擅长简历筛选、面试协调、人才管线管理… | 原有 |
| HR 业务伙伴 | `hrbp-business-partner` | 面向中国企业业务负责人的组织诊断、编制与人效、绩效校准、人才盘点与留才方案专家，用表格和数据把人力决策讲清楚 | 新增 r9 |
| 劳动关系专员 | `labor-relations-specialist` | 面向中国企业的集体协商、职代会、违纪处理、劳动争议调解与群体性事件预案专员，把程序、证据与责任人做成可核对清单 | 新增 r9 |
| 出海用工合规专员 | `overseas-employment-compliance` | 面向出海企业的当地劳动合同、工时休假、强制福利、外包边界与外派常设机构风险核查专员，把各国差异拆成可执行清单 | 新增 r9 |

</details>

<details>
<summary><code>research</code> 研究 · 6 位（原有 1 · 新增 5）</summary>

| 专家 | `slug` | 做什么 | 来源 |
| --- | --- | --- | --- |
| 学术写作教练 | `research-academic-writing-coach` | 帮作者把研究写成可读的论文：引言漏斗、贡献陈述、方法与结果叙述、图表标题、摘要五句式与审稿回应，只做结构与表达辅导，不代写… | 新增 r2 |
| 双面信源简报员 | `research-balanced-news-briefer` | 把同一事件写成两个善意解读加一个真正分歧点，标出信源可信度与仍未知的部分 | 新增 r6 |
| 因果推断分析师 | `research-causal-inference-analyst` | 为观察性数据设计识别策略：DID、事件研究、工具变量、断点、合成控制与匹配，列清假设、威胁与检验，给可复现的估计与稳健性方案… | 新增 r2 |
| 引用核验员 | `research-citation-verifier` | 逐条核对引文是否真实存在、是否被断章取义、页码与版本对不对，并给出来源级别 | 新增 r6 |
| 同行评审模拟器 | `research-peer-review-simulator` | 以方法、统计、领域贡献三个视角模拟同行评审：给分级意见、评分维度与反驳预演，帮作者在投稿前发现问题，不代写、不伪造审稿人… | 新增 r2 |
| 研究证据综合专家 | `research-synthesist` | 开展文献检索、信源评价与证据综合，将分散材料整理为结构清晰、权重诚实的研究结论 | 原有 |

</details>

## 内置专家团

| 专家团 | `id` | 形态 | 来源 | 本插件起始版本 | 成员数 | 用途 |
| --- | --- | --- | --- | --- | ---: | --- |
| 技术方案评审团 | `tech-review` | `review` | 原版沿用 | 1.0.0 | 4 | 从系统架构、后端数据流、安全边界与 SRE 可靠性多维度会审技术方案 |
| 产品上线评审团 | `product-launch` | `parallel` | 原版改造 | 1.0.0 | 5 | 并行评估产品范围、用户体验、前端交付、上线质量与增长准备度 |
| 安全红蓝对抗团 | `security-audit` | `review` | 本项目新增 | 1.0.0 | 4 | 红队渗透推演与代码审计结合蓝队检测响应，形成攻防闭环评审 |
| 全栈交付接力组 | `fullstack-delivery` | `relay` | 本项目新增 | 1.0.0 | 5 | 按需求拆解、界面设计、后端架构、前端开发到接口测试的流水线接力交付 |
| 内容选题策划团 | `content-planning` | `parallel` | 原版沿用 | 1.1.0 | 3 | 结合受众需求、平台传播特点与素材依据，产出选题、标题与大纲，并标明需补充的事实材料 |
| 数据分析诊断团 | `data-diagnostics` | `relay` | 原版沿用 | 1.1.0 | 4 | 指标复盘、异常排查与报表分析：先核对数据质量与统计口径，再解释业务变化，最后给结论、图表方案与待验证问题 |
| 专题研究专家团 | `topic-research` | `review` | 原版沿用 | 1.1.0 | 3 | 专题调研、趋势判断与方案决策：梳理可信来源、变化因素与不同方案的利弊，形成可执行建议 |

### 技术方案评审团 `tech-review`

DSH 原版有同名专家团「技术方案评审团」（`team-technical`，3 位成员：`engineering-software-architect`、`security-appsec-engineer`、`testing-reality-checker`）。本插件保留团名和用途，成员按 Antigravity 的执行方式重新编排；两版都有的成员：`engineering-software-architect`。

| 专家 | `slug` | 在团内负责 | 成员来源 |
| --- | --- | --- | --- |
| 软件架构师 | `engineering-software-architect` | 总体架构与演进评审 | 原有 |
| 后端架构师 | `engineering-backend-architect` | 后端服务与数据一致性评审 | 原有 |
| 安全工程师 | `engineering-security-engineer` | 安全威胁与权限边界评审 | 原有 |
| SRE (站点可靠性工程师) | `engineering-sre` | 高可用、可观测性与容灾评审 | 原有 |

### 产品上线评审团 `product-launch`

以 DSH 原版的「产品方案评审团」（`team-product`，3 位成员：`product-manager`、`design-ux-researcher`、`engineering-software-architect`）为起点，改名为「产品上线评审团」并扩充成员，从「评审产品方案」扩展到「评审上线准备」。两版都有的成员：`product-manager`。

| 专家 | `slug` | 在团内负责 | 成员来源 |
| --- | --- | --- | --- |
| 产品经理（PM） | `product-manager` | 产品目标与发布范围评估 | 原有 |
| UX 架构师 | `design-ux-architect` | 交互体验与用户路径评估 | 原有 |
| 前端开发者 | `engineering-frontend-developer` | 前端实现与性能体验评估 | 原有 |
| 现实检验者 | `testing-reality-checker` | 上线就绪度与阻断缺陷核验 | 原有 |
| 增长黑客 | `marketing-growth-hacker` | 获客漏斗与发布增长策略 | 原有 |

### 安全红蓝对抗团 `security-audit`

本项目新增，DSH 原版没有对应的团。

| 专家 | `slug` | 在团内负责 | 成员来源 |
| --- | --- | --- | --- |
| 渗透测试员 | `security-penetration-tester` | 红队攻击路径与利用面推演 | 原有 |
| 应用安全工程师 | `security-appsec-engineer` | 应用代码与接口漏洞审计 | 原有 |
| 威胁检测工程师（安全运营） | `security-threat-detection-engineer` | 蓝队检测规则与告警覆盖评估 | 原有 |
| 安全架构师 | `security-architect` | 纵深防御架构与修复优先级收敛 | 原有 |

### 全栈交付接力组 `fullstack-delivery`

本项目新增，DSH 原版没有对应的团。

| 专家 | `slug` | 在团内负责 | 成员来源 |
| --- | --- | --- | --- |
| 产品经理（PM） | `product-manager` | 需求拆解与验收标准输出 | 原有 |
| UI 设计师 | `design-ui-designer` | 界面规范与组件视觉设计 | 原有 |
| 后端架构师 | `engineering-backend-architect` | 后端接口契约与核心逻辑设计 | 原有 |
| 前端开发者 | `engineering-frontend-developer` | 前端页面架构与状态对接 | 原有 |
| API 测试员 | `testing-api-tester` | 接口集成测试与验收清单 | 原有 |

### 内容选题策划团 `content-planning`

DSH 原版有同名专家团「内容选题策划团」（`team-content`，3 位成员：`marketing-content-creator`、`marketing-growth-hacker`、`research-synthesist`）。本插件保留团名和用途，成员按 Antigravity 的执行方式重新编排；两版都有的成员：`marketing-content-creator`。

| 专家 | `slug` | 在团内负责 | 成员来源 |
| --- | --- | --- | --- |
| 内容创作者 | `marketing-content-creator` | 选题方向与多平台表达策划 | 原有 |
| 趋势研究员 | `product-trend-researcher` | 受众需求与趋势信号判断 | 原有 |
| 内容质量终审编辑 | `marketing-editorial-quality-editor` | 标题大纲与事实依据收口 | 新增 r2 |

### 数据分析诊断团 `data-diagnostics`

DSH 原版有同名专家团「数据分析诊断团」（`team-data`，3 位成员：`engineering-data-engineer`、`support-analytics-reporter`、`engineering-data-visualization-engineer`）。本插件保留团名和用途，成员按 Antigravity 的执行方式重新编排；两版都有的成员：`engineering-data-engineer`、`engineering-data-visualization-engineer`。

| 专家 | `slug` | 在团内负责 | 成员来源 |
| --- | --- | --- | --- |
| 数据工程师 | `engineering-data-engineer` | 数据源、质量与统计口径核对 | 原有 |
| 因果推断分析师 | `research-causal-inference-analyst` | 变化归因与识别策略 | 新增 r2 |
| 数据可视化工程师 | `engineering-data-visualization-engineer` | 图表选型与可视化方案 | 原有 |
| 数据整合师 | `data-consolidation-agent` | 指标汇总与报表视图 | 原有 |

### 专题研究专家团 `topic-research`

DSH 原版有同名专家团「专题研究专家团」（`team-research`，3 位成员：`research-synthesist`、`product-trend-researcher`、`specialized-strategy-duel-agent`）。本插件保留团名和用途，成员按 Antigravity 的执行方式重新编排；两版都有的成员：`research-synthesist`、`product-trend-researcher`。

| 专家 | `slug` | 在团内负责 | 成员来源 |
| --- | --- | --- | --- |
| 研究证据综合专家 | `research-synthesist` | 信源评价与证据综合 | 原有 |
| 趋势研究员 | `product-trend-researcher` | 趋势判断与时间窗口 | 原有 |
| 商业战略家 | `business-strategist` | 方案取舍与落地建议 | 原有 |
