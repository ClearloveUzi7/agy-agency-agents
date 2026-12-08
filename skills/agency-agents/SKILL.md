---
name: agency-agents
description: 召唤374名领域专家与专家团。触发：[专家召唤]、[专家团召唤]、@专家、召唤专家、专家团、技术/产品/安全评审、打开专家工作台。
---

# 专家工作台路由

1. **面板指令**：`[专家召唤]`/`[专家团召唤]`用`call_mcp_tool`，ServerName固定为`agy-agency-agents_agy-agency-agents`，ToolName 为 `agency_summon_expert` / `agency_summon_team`；名称作expert/team，冒号后作task，空即默认任务。禁止其他服务器、stdio 和 `.dsh` 旧档案。工具受限即报告阻塞，不绕过。只输出答案或一句错误。
2. **选人**：不知道找谁先用`agency_recommend_experts`（一句需求直出专家与专家团）；需检索再用`agency_search_experts`查3~5位，再用可用的`ask_question`供用户选择。
3. **单专家**：`mode: "info"`直接输出text，不启动代理；external直接给结果，带warning先转告用户；native_subagent用`invoke_subagent`，Role用专家名，Prompt合并prompt与task，默认模型；TypeName必填，类型不存在时才先define_subagent。
4. **专家团**：info不启动代理。native_swarm只是结果模式名，不是调用 swarm 的授权；默认invoke_subagent。parallel/review并行，review只读；relay按顺序传原任务、累计关键决定、接口、产物路径和未决项，不重复全历史。成员仅接收自己的角色和必要材料。汇总核验冲突、保留分歧，未验证标NOT RUN，不固定字符截断。
5. **能力**：原生只用当前获准工具；外部模型接口仅处理已提供文本，无本机文件、浏览器或子代理工具，不宣称已执行。用户要求打开面板才调用`agency_open_ui`，面板在左侧边栏的 Plugins 区。
6. **EN**：英文场景传 locale:"en"，取英文提示词与边界。
