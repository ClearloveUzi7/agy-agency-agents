#!/usr/bin/env node
import fs from "node:fs";
import { executionPrompt, teamInstruction, relayHandoff } from "./lib/execution-contract.mjs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

import { getExpertPrompt, searchExperts } from "./lib/catalog.mjs";
import { loadProviders } from "./lib/providers.mjs";
import { mapPool, runWithProvider, runWithRedlineGuard } from "./lib/runner.mjs";
import { recommendExperts } from "./lib/recommend.mjs";
import { bindingWarning } from "./lib/tool-need.mjs";
import {
  deleteCustomExpert,
  loadState,
  setExpertEnabled,
  recordUsage,
  setExpertModel,
  upsertCustomExpert
} from "./lib/state.mjs";
import { deleteTeam, getTeam, loadTeams, upsertTeam } from "./lib/teams.mjs";
import { aliasesFor } from "./lib/aliases.mjs";
import { getEvaluation } from "./lib/evaluation.mjs";
import { startupCompatibilityWarnings } from "./lib/host-compat.mjs";

const SUPPORTED_PROTOCOL_VERSIONS = new Set([
  "2024-11-05",
  "2025-03-26",
  "2025-06-18"
]);
const DEFAULT_PROTOCOL_VERSION = "2024-11-05";
const TEAM_CONCURRENCY_LIMIT = 4;
const MIN_TIMEOUT_MS = 1000;
const MAX_TIMEOUT_MS = 600000;

const INSTRUCTIONS = {
  expertIdentity: {
    zh: "直接输出 text，不调用 subagent，不添加标题、表格、过程或额外说明",
    en: "Return the text as-is. Do not call any subagent. Add no headings, tables, process notes or extra commentary."
  },
  teamIdentity: {
    zh: "直接输出 text，不调用任何 subagent，不添加标题、表格、成员名单、过程或额外说明",
    en: "Return the text as-is. Do not call any subagent. Add no headings, tables, member list, process notes or extra commentary."
  },
  nativeExpert: {
    zh: "直接调用 invoke_subagent（Role 使用专家名，Prompt 合并本 prompt 与本 task，使用默认模型，不要 define_subagent）；TypeName 必填，填宿主已有的类型，不要猜；宿主报类型不存在时，先 define_subagent 定义一个同名类型再调用，不要去翻目录找配置；等待完成后仅输出专家答案，不输出调用过程或会话 ID",
    en: "Call invoke_subagent now (Role = the expert name, Prompt = this prompt plus this task, default model, do not call define_subagent). TypeName is required: use a type the host already has, do not guess one. If the host says the type does not exist, define_subagent a type with that name and call again; do not go searching directories for config. When it finishes, output only the expert's answer: no process notes, no conversation ID."
  },
  nativeExpertDefault: {
    zh: "召唤消息冒号后为空：直接调用 invoke_subagent（Role 使用专家名，Prompt 用本 prompt，使用默认模型，不要 define_subagent），让专家执行其提示词里的默认任务，不要先反问或确认；提示词没写默认任务时才问一个问题。召唤消息冒号后为空时 task 也留空，不要自行补写任务；补写的任务会覆盖专家自己的默认流程。TypeName 必填，填宿主已有的类型，不要猜；宿主报类型不存在时，先 define_subagent 定义一个同名类型再调用，不要去翻目录找配置。完成后仅输出结果",
    en: "The summon message had nothing after the colon: call invoke_subagent now (Role = the expert name, Prompt = this prompt, default model, do not call define_subagent) so the expert runs the default task defined in its prompt. Do not ask a clarifying question first; ask one only if the prompt defines no default task. When the summon message had nothing after the colon, leave task empty too; do not invent one, because an invented task overrides the expert's own default flow. TypeName is required: use a type the host already has, do not guess one. If the host says the type does not exist, define_subagent a type with that name and call again; do not go searching directories for config. Output only the result."
  },
  relayStep: {
    zh: "请使用 invoke_subagent 以该专家 prompt 执行此接力步骤",
    en: "Use invoke_subagent with this expert prompt to run this relay step."
  },
  parallelStep: {
    zh: "请使用 invoke_subagent 以该专家 prompt 执行 task",
    en: "Use invoke_subagent with this expert prompt to run the task."
  }
};

// One line for the host, shown next to the tool list.
const SERVER_INSTRUCTIONS =
  "Summon 389 experts and expert teams. Pass Arguments as a JSON object (for example {\"expert\": \"marketing-content-creator\", \"task\": \"...\"}), not as a JSON string. / 召唤389名领域专家与专家团。Arguments 请传 JSON 对象（如 {\"expert\": \"marketing-content-creator\", \"task\": \"...\"}），不要传 JSON 字符串。";

/**
 * Arguments as a client sent them. Some gateways hand over a JSON string, or wrap the payload under
 * the tool call's own parameter name. Both used to be dropped silently, so the tool then complained
 * about a missing parameter while the caller had passed it, and the caller went hunting elsewhere.
 * @param {unknown} raw
 * @returns {object}
 */
function normalizeToolArgs(raw) {
  let value = raw;
  for (let depth = 0; depth < 4; depth += 1) {
    if (typeof value === "string") {
      const text = value.trim();
      if (text === "") {
        break;
      }
      try {
        value = JSON.parse(text);
        continue;
      } catch {
        break;
      }
    }
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      break;
    }
    const keys = Object.keys(value);
    if (keys.length === 1 && (keys[0] === "Arguments" || keys[0] === "arguments")) {
      value = value[keys[0]];
      continue;
    }
    return value;
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value;
  }
  // The protocol lets a no-parameter call omit arguments altogether.
  if (value === undefined || value === null) {
    return {};
  }
  // Nothing usable arrived: a missing required parameter is the wrong diagnosis to hand back.
  const arrived =
    raw === undefined || raw === null
      ? "nothing"
      : Array.isArray(raw)
        ? "an array"
        : `a ${typeof raw}`;
  throw new Error(
    `No parameters reached the tool (arguments arrived as ${arrived}). Pass Arguments as a JSON object, for example {"expert": "marketing-content-creator"}, not as a JSON string. / 参数没有到达工具（arguments 以${arrived === "nothing" ? "空" : arrived}形式到达）。Arguments 请传 JSON 对象，如 {"expert": "marketing-content-creator"}，不要传 JSON 字符串。`
  );
}

function instructionFor(key, locale) {
  return INSTRUCTIONS[key][locale === "en" ? "en" : "zh"];
}

function defaultTaskText(locale) {
  return locale === "en"
    ? "Run the default task defined in your prompt. Do not ask a clarifying question first."
    : "执行你在提示词里定义的默认任务，不要先反问。";
}

export const TOOL_DEFINITIONS = [
  {
    name: "agency_search_experts",
    description:
      "按关键词、部门（division）与启用状态搜索内置与自定义专家，仅返回摘要元数据（不含完整 prompt）。 / Search built-in and custom experts by keyword, division and enabled state; returns summary metadata only (no full prompt).",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "搜索关键词（单个字符串，空格分词，匹配 slug/名称/描述/部门；不要传数组）" },
        division: { type: "string", description: "部门标识或中文名，如 engineering / 工程" },
        onlyEnabled: { type: "boolean", description: "是否仅返回已启用专家" },
        limit: { type: "number", description: "返回条数上限，默认 20" }
      }
    }
  },
  {
    name: "agency_recommend_experts",
    description:
      "不确定该找谁时先用这个：传入一句自然语言描述（例如「AI 生成的代码要全量审计」「中文论文翻成英文」），在本地匹配最合适的专家与专家团，并给出可直接调用的 summon 参数。不消耗模型额度，也不需要 API Key。 / When unsure who to ask, start here: pass one sentence in natural language (e.g. audit an AI-generated codebase end to end, translate a Chinese paper into English); matching runs locally and returns ready-to-use summon arguments. No model quota, no API key.",
    inputSchema: {
      type: "object",
      required: ["task"],
      properties: {
        task: { type: "string", description: "用一句自然语言描述你要做的事 / Describe the task in one natural sentence" },
        limit: { type: "number", description: "返回专家条数，默认 3，最大 10" },
        teamLimit: { type: "number", description: "返回专家团条数，默认 3，最大 10" }
      }
    }
  },
  {
    name: "agency_get_expert",
    description: "按 slug、短别名或唯一名称获取专家完整元数据、prompt 正文、模型绑定配置、该专家的行为测评记录（`evaluation`，未测评时为 null），以及该专家可用的别名列表（`aliases`）。 / Fetch one expert's full metadata, prompt body, model binding, its behavioural-test record (`evaluation`, null when no round has scored it) and the short names it answers to (`aliases`), by slug, short alias or unique name.",
    inputSchema: {
      type: "object",
      required: ["expert"],
      properties: {
        expert: { type: "string", description: "专家 slug、短别名（如 backend-architect）或唯一名称" },
        locale: { type: "string", enum: ["zh", "en"], description: "语言版本，默认 zh / Language version, defaults to zh" }
      }
    }
  },
  {
    name: "agency_list_teams",
    description: "列出内置专家团与自定义专家团，支持按关键词过滤。 / List built-in and custom teams, optionally filtered by keyword.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "过滤关键词（匹配 id/名称/描述/模式/成员）" }
      }
    }
  },
  {
    name: "agency_summon_expert",
    description:
      "召唤指定专家执行任务（可用 slug、短别名或唯一名称）：若传入 providerId 或专家已绑定外部模型，则调用外部模型直接返回结果；否则返回原生 subagent 调用所需 prompt 与指引。外部调用是纯文本、没有工具；返回里带 warning 时先转告用户。 / Summon one expert by slug, short alias or unique name: if providerId is passed or the expert has an external model bound, that model is called and its answer returned; otherwise you get the prompt plus instructions for a native subagent call. An external call is text-only with no tools; when the result carries a warning, relay it to the user first.",
    inputSchema: {
      type: "object",
      required: ["expert"],
      properties: {
        expert: { type: "string", description: "专家 slug、短别名（如 backend-architect）或唯一名称" },
        task: {
          type: "string",
          description:
            "要交给专家执行的具体任务；留空或省略则执行专家提示词里定义的默认任务 / The concrete task for the expert; leave empty to run the default task defined in the expert prompt"
        },
        providerId: { type: "string", description: "可选，显式指定外部模型渠道 ID" },
        model: { type: "string", description: "可选，显式覆盖模型名称" },
        timeoutMs: {
          type: "number",
          description:
            "可选，单次外部调用的超时毫秒数（1000–600000）。不传则用渠道配置的 timeoutMs，再缺省为 60000。长文审校类任务在慢模型上常需 120000 以上"
        },
        locale: { type: "string", enum: ["zh", "en"], description: "语言版本，默认 zh / Language version, defaults to zh" }
      }
    }
  },
  {
    name: "agency_summon_team",
    description:
      "召唤专家团协同执行任务：parallel/review 模式并发上限 4 执行，relay 模式按顺序接力；未配置外部模型时返回 native_swarm 成员完整 prompts。 / Summon a team: parallel and review modes run up to 4 members concurrently, relay runs them in sequence; with no external model configured you get full prompts for native_swarm members.",
    inputSchema: {
      type: "object",
      required: ["team", "task"],
      properties: {
        team: { type: "string", description: "专家团 ID 或唯一名称" },
        task: { type: "string", description: "要交给专家团执行的具体任务 / The concrete task for the team" },
        providerId: { type: "string", description: "可选，为全团指定外部模型渠道 ID" },
        model: { type: "string", description: "可选，覆盖外部模型名称" },
        timeoutMs: {
          type: "number",
          description:
            "可选，每个成员单次外部调用的超时毫秒数（1000–600000）。不传则用渠道配置的 timeoutMs，再缺省为 60000"
        },
        locale: { type: "string", enum: ["zh", "en"], description: "语言版本，默认 zh / Language version, defaults to zh" }
      }
    }
  },
  {
    name: "agency_manage",
    description:
      "管理专家启用状态、自定义专家、自定义专家团、模型绑定，以及查询脱敏的模型渠道列表。 / Manage expert enablement, custom experts, custom teams and model bindings, and list masked model providers.",
    inputSchema: {
      type: "object",
      required: ["action"],
      properties: {
        action: {
          type: "string",
          enum: [
            "enable",
            "disable",
            "upsert_expert",
            "delete_expert",
            "upsert_team",
            "delete_team",
            "bind_model",
            "list_providers"
          ],
          description: "管理操作类型"
        },
        payload: {
          type: "object",
          description: "操作参数载荷（list_providers 可省略）"
        }
      }
    }
  },
  {
    name: "agency_open_ui",
    description: "在 Antigravity 侧栏打开「专家工作台」可视化管理界面。 / Open the Expert Studio management UI in the Antigravity sidebar.",
    inputSchema: {
      type: "object",
      properties: {}
    }
  }
];

function summarizeExpert(expert) {
  return {
    slug: expert.slug,
    name: expert.name,
    nameEn: expert.nameEn,
    division: expert.division,
    divisionZh: expert.divisionZh,
    locale: expert.locale,
    ...(expert.needsTools ? { needsTools: true } : {})
  };
}

function resolveTimeoutOverride(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return undefined;
  return Math.min(Math.max(Math.round(value), MIN_TIMEOUT_MS), MAX_TIMEOUT_MS);
}

function isIdentityQuery(task) {
  const normalized = String(task || "")
    .trim()
    .toLowerCase()
    .replace(/[\s。！？!?，,]/g, "");
  return new Set([
    "你是谁", "你们是谁", "你叫什么", "你们叫什么",
    "你的身份", "你们的身份", "告诉我你的身份", "告诉我你们的身份",
    "自我介绍", "介绍一下自己", "介绍一下你们", "whoareyou", "introduceyourself"
  ]).has(normalized);
}

function briefDescription(value, fallback) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (!text) return fallback;
  const firstSentence = text.match(/^.{1,80}?[。！？!?]/)?.[0] || text.slice(0, 80);
  return firstSentence.replace(/[。！？!?]+$/, "");
}

function buildStepTask(baseTask, role, previousSteps = [], locale = "zh") {
  const en = locale === "en";
  const parts = [];
  if (role) {
    parts.push(en ? `[Team role: ${role}]` : `[团队分工角色：${role}]`);
  }
  parts.push(baseTask);

  if (previousSteps.length > 0) {
    const stepIndex = previousSteps.length;
    const step = previousSteps[stepIndex - 1];
    const stepName = en ? step.nameEn || step.name : step.name;
    const header = en
      ? `### Leg ${stepIndex}: ${stepName} (${step.slug})${step.role ? ` - ${step.role}` : ""}`
      : `### 第 ${stepIndex} 棒：${step.name} (${step.slug})${step.role ? ` - ${step.role}` : ""}`;
    const body =
      step.mode === "native_subagent"
        ? en
          ? "(This leg runs as a native host subagent and its output is not filled in yet; continue per the handoff and add the result once available.)"
          : "（该棒由宿主原生子智能体执行，输出尚未回填；请按交接要求继续，并在拿到该棒结果后补入。）"
        : step.ok === false
          ? en
            ? `[Execution failed: ${step.error ?? "unknown error"}]`
            : `[执行失败: ${step.error ?? "未知错误"}]`
          : (step.text ?? "");
    parts.push(
      en
        ? `Previous leg output (continue from it and advance your own responsibility):\n\n${header}\n${body}`
        : `前序专家接力输出（请在此基础上继续推进你的职责）：\n\n${header}\n${body}`
    );
  }

  return parts.join("\n\n");
}

function resolveMemberBinding(expertData, explicitProviderId, explicitModel) {
  const cleanProvider =
    typeof explicitProviderId === "string" && explicitProviderId.trim() !== ""
      ? explicitProviderId.trim()
      : "";
  const cleanModel =
    typeof explicitModel === "string" && explicitModel.trim() !== ""
      ? explicitModel.trim()
      : "";

  if (cleanProvider) {
    const inheritedModel =
      expertData.modelBinding?.providerId === cleanProvider
        ? expertData.modelBinding?.model
        : undefined;
    return {
      providerId: cleanProvider,
      model: cleanModel || inheritedModel
    };
  }

  if (expertData.modelBinding?.providerId) {
    return {
      providerId: expertData.modelBinding.providerId,
      model: cleanModel || expertData.modelBinding.model
    };
  }

  return { providerId: "", model: undefined };
}

async function handleSearchExperts(args = {}) {
  const limit = args.limit === undefined ? 20 : Number(args.limit);
  // Models sometimes send `queries` / `keywords` (array or string) instead of `query`;
  // reading only `query` turned those calls into a whole-catalog listing.
  const query = [args.query, args.queries, args.keywords]
    .flat(Infinity)
    .filter((value) => typeof value === "string")
    .join(" ");
  return searchExperts({
    query,
    division: args.division,
    onlyEnabled: args.onlyEnabled,
    limit
  });
}

async function handleGetExpert(args = {}) {
  if (typeof args.expert !== "string" || args.expert.trim() === "") {
    throw new Error("Parameter 'expert' must be a non-empty string");
  }
  const expert = getExpertPrompt(args.expert, args.locale);
  // The badge, in full: which round scored this expert, what the round's numbers were,
  // and where the report is. null means no round has scored them yet — say so rather
  // than let a caller read a missing field as a clean pass.
  const evaluation = getEvaluation(expert.slug);
  return {
    ...expert,
    evaluation: evaluation ?? null,
    // How else this expert may be addressed. Resolution order is slug > alias > display
    // name, so these are alternatives, never precedence over the slug.
    aliases: aliasesFor(expert.slug)
  };
}

async function handleListTeams(args = {}) {
  let teams = loadTeams();
  if (typeof args.query === "string" && args.query.trim() !== "") {
    const tokens = args.query.trim().toLowerCase().split(/\s+/);
    teams = teams.filter((team) => {
      const memberText = team.members
        .map((m) => `${m.slug} ${m.role || ""} ${m.roleEn || ""}`)
        .join(" ");
      const haystack = [
        team.id,
        team.name,
        team.nameEn,
        team.description,
        team.descriptionEn,
        team.brief,
        team.briefEn,
        team.mode,
        memberText
      ]
        .join("\n")
        .toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }
  return {
    total: teams.length,
    items: teams
  };
}

// A bound call is text-only; an expert whose work needs tools cannot do it that way.
function externalWarning(expert) {
  const warning = bindingWarning(expert, expert.locale);
  if (!warning) {
    return {};
  }
  return {
    warning,
    instruction:
      expert.locale === "en"
        ? "First tell the user the warning above in one sentence, then output text as is."
        : "先用一句话把 warning 转告用户，再原样输出 text。"
  };
}

async function handleSummonExpert(args = {}) {
  if (typeof args.expert !== "string" || args.expert.trim() === "") {
    throw new Error("Parameter 'expert' must be a non-empty string");
  }
  if (args.task !== undefined && typeof args.task !== "string") {
    throw new Error("Parameter 'task' must be a string when provided");
  }
  const task = typeof args.task === "string" ? args.task.trim() : "";
  const usesDefaultTask = task === "";

  const expertData = getExpertPrompt(args.expert, args.locale);
  try {
    recordUsage("expert", expertData.slug);
  } catch {
    // usage accounting must never break a summon
  }
  if (!usesDefaultTask && isIdentityQuery(task)) {
    return {
      mode: "info",
      expert: summarizeExpert(expertData),
      text:
        expertData.locale === "en"
          ? `I am ${expertData.name}: ${briefDescription(expertData.description, expertData.nameEn || expertData.name)}.`
          : `我是「${expertData.name}」，${briefDescription(expertData.description, expertData.nameEn)}。`,
      instruction: instructionFor("expertIdentity", expertData.locale)
    };
  }

  const { providerId, model } = resolveMemberBinding(
    expertData,
    args.providerId,
    args.model
  );

  if (!providerId) {
    return {
      mode: "native_subagent",
      expert: summarizeExpert(expertData),
      prompt: executionPrompt(expertData.prompt, { locale: expertData.locale }),
      task,
      defaultTask: usesDefaultTask,
      instruction: instructionFor(
        usesDefaultTask ? "nativeExpertDefault" : "nativeExpert",
        expertData.locale
      )
    };
  }

  const result = await runWithRedlineGuard({
    providerId,
    model,
    systemPrompt: executionPrompt(expertData.prompt, { locale: expertData.locale }),
    task: usesDefaultTask ? defaultTaskText(expertData.locale) : task,
    timeoutMs: resolveTimeoutOverride(args.timeoutMs),
    locale: expertData.locale
  });

  if (!result.ok) {
    throw new Error(result.error || `Failed to run expert with provider ${providerId}`);
  }

  return {
    mode: "external",
    expert: summarizeExpert(expertData),
    providerId: result.providerId,
    model: result.model,
    ...(result.answeredModel !== undefined ? { answeredModel: result.answeredModel } : {}),
    text: result.text,
    defaultTask: usesDefaultTask,
    latencyMs: result.latencyMs,
    ...(result.redline !== undefined ? { redline: result.redline } : {}),
    ...(result.dataMinimization !== undefined ? { dataMinimization: result.dataMinimization } : {}),
    ...(result.usage !== undefined ? { usage: result.usage } : {}),
    ...externalWarning(expertData)
  };
}

async function handleSummonTeam(args = {}) {
  if (typeof args.team !== "string" || args.team.trim() === "") {
    throw new Error("Parameter 'team' must be a non-empty string");
  }
  if (typeof args.task !== "string" || args.task.trim() === "") {
    throw new Error("Parameter 'task' must be a non-empty string");
  }

  const teamObj = getTeam(args.team);
  if (!teamObj) {
    throw new Error(`Team not found: ${args.team}`);
  }

  const en = args.locale === "en";
  try {
    recordUsage("team", teamObj.id);
  } catch {
    // usage accounting must never break a summon
  }
  const localizedTeamName = (en ? teamObj.nameEn : teamObj.name) || teamObj.name;
  const localizedTeamDescription =
    (en ? teamObj.descriptionEn : teamObj.description) || teamObj.description || "";
  const localizedTeamBrief = (en ? teamObj.briefEn : teamObj.brief) || teamObj.brief || "";

  if (isIdentityQuery(args.task)) {
    return {
      mode: "info",
      team: {
        id: teamObj.id,
        name: localizedTeamName,
        nameEn: teamObj.nameEn || "",
        brief: localizedTeamBrief
      },
      text: en
        ? `We are "${localizedTeamName}" (team id: ${teamObj.id}). Give us a concrete task, or ask what this team can do.`
        : `我们是「${teamObj.name}」，${briefDescription(teamObj.description, "负责协同处理专业任务")}。`,
      instruction: instructionFor("teamIdentity", args.locale)
    };
  }

  const resolvedMembers = teamObj.members.map((member) => {
    const expertData = getExpertPrompt(member.slug, args.locale);
    const binding = resolveMemberBinding(expertData, args.providerId, args.model);
    const role = (en ? member.roleEn : member.role) || member.role || "";
    return {
      slug: expertData.slug,
      name: expertData.name,
      nameEn: expertData.nameEn,
      division: expertData.division,
      role,
      roleEn: member.roleEn || "",
      expert: expertData,
      providerId: binding.providerId,
      model: binding.model
    };
  });

  const anyExternal = resolvedMembers.some((m) => Boolean(m.providerId));
  if (!anyExternal) {
    return {
      mode: "native_swarm",
      team: {
        id: teamObj.id,
        name: teamObj.name,
        nameEn: teamObj.nameEn || "",
        description: teamObj.description,
        descriptionEn: teamObj.descriptionEn || "",
        mode: teamObj.mode,
        brief: localizedTeamBrief,
        briefEn: teamObj.briefEn || ""
      },
      task: args.task,
      instruction: teamInstruction(teamObj.mode, { locale: args.locale }),
      summary: {
        mode: teamObj.mode,
        total: resolvedMembers.length,
        executed: 0,
        ok: 0,
        failed: 0,
        native: resolvedMembers.length
      },
      members: resolvedMembers.map((m) => ({
        slug: m.slug,
        name: m.name,
        nameEn: m.nameEn,
        division: m.division,
        role: m.role,
        prompt: executionPrompt(m.expert.prompt, { review: teamObj.mode === "review", locale: m.expert.locale })
      }))
    };
  }

  let results;
  if (teamObj.mode === "relay") {
    results = [];
    for (const member of resolvedMembers) {
      const stepTask = `${buildStepTask(args.task, member.role, results, args.locale)}\n\n${relayHandoff(args.locale)}`;
      if (!member.providerId) {
        results.push({
          mode: "native_subagent",
          slug: member.slug,
          name: member.name,
          role: member.role,
          prompt: executionPrompt(member.expert.prompt, { review: teamObj.mode === "review", locale: member.expert.locale }),
          task: stepTask,
          instruction: instructionFor("relayStep", member.expert.locale)
        });
        continue;
      }

      const res = await runWithRedlineGuard({
        providerId: member.providerId,
        model: member.model,
        systemPrompt: executionPrompt(member.expert.prompt, { review: teamObj.mode === "review", locale: member.expert.locale }),
        task: stepTask,
        timeoutMs: resolveTimeoutOverride(args.timeoutMs),
        locale: member.expert.locale
      });

      results.push({
        mode: "external",
        ok: res.ok,
        slug: member.slug,
        name: member.name,
        role: member.role,
        providerId: res.providerId,
        model: res.model,
        ...(res.answeredModel !== undefined ? { answeredModel: res.answeredModel } : {}),
        text: res.text,
        latencyMs: res.latencyMs,
        ...(res.attempts !== undefined ? { attempts: res.attempts } : {}),
        ...(res.finishReason !== undefined ? { finishReason: res.finishReason } : {}),
        ...(res.toolCalls !== undefined ? { toolCalls: res.toolCalls } : {}),
        ...(res.redline !== undefined ? { redline: res.redline } : {}),
        ...(res.dataMinimization !== undefined ? { dataMinimization: res.dataMinimization } : {}),
        ...(res.usage !== undefined ? { usage: res.usage } : {}),
        ...(res.error !== undefined ? { error: res.error } : {})
      });
    }
  } else {
    results = await mapPool(resolvedMembers, TEAM_CONCURRENCY_LIMIT, async (member) => {
      const stepTask = buildStepTask(args.task, member.role, [], args.locale);
      if (!member.providerId) {
        return {
          mode: "native_subagent",
          slug: member.slug,
          name: member.name,
          role: member.role,
          prompt: executionPrompt(member.expert.prompt, { review: teamObj.mode === "review", locale: member.expert.locale }),
          task: stepTask,
          instruction: instructionFor("parallelStep", member.expert.locale)
        };
      }

      const res = await runWithRedlineGuard({
        providerId: member.providerId,
        model: member.model,
        systemPrompt: executionPrompt(member.expert.prompt, { review: teamObj.mode === "review", locale: member.expert.locale }),
        task: stepTask,
        timeoutMs: resolveTimeoutOverride(args.timeoutMs),
        locale: member.expert.locale
      });

      return {
        mode: "external",
        ok: res.ok,
        slug: member.slug,
        name: member.name,
        role: member.role,
        providerId: res.providerId,
        model: res.model,
        ...(res.answeredModel !== undefined ? { answeredModel: res.answeredModel } : {}),
        text: res.text,
        latencyMs: res.latencyMs,
        ...(res.attempts !== undefined ? { attempts: res.attempts } : {}),
        ...(res.finishReason !== undefined ? { finishReason: res.finishReason } : {}),
        ...(res.toolCalls !== undefined ? { toolCalls: res.toolCalls } : {}),
        ...(res.redline !== undefined ? { redline: res.redline } : {}),
        ...(res.dataMinimization !== undefined ? { dataMinimization: res.dataMinimization } : {}),
        ...(res.usage !== undefined ? { usage: res.usage } : {}),
        ...(res.error !== undefined ? { error: res.error } : {})
      };
    });
  }

  const allExternal = results.every((r) => r.mode === "external");
  const externalResults = results.filter((r) => r.mode === "external");
  const failedResults = externalResults.filter((r) => !r.ok);
  const summary = {
    mode: teamObj.mode,
    total: results.length,
    executed: externalResults.length,
    ok: externalResults.length - failedResults.length,
    failed: failedResults.length,
    native: results.length - externalResults.length
  };
  if (failedResults.length > 0) {
    const allToolCalls = failedResults.every(
      (r) => Array.isArray(r.toolCalls) && r.toolCalls.length > 0
    );
    summary.hint = allToolCalls
      ? failedResults.length === externalResults.length
        ? "全部成员都是「模型去调工具而不是作答」：该渠道给模型注入了工具，模型优先调用它。本插件不执行渠道工具调用，请换一个直接作答的模型后重试，或在网关侧关掉该工具。"
        : `有 ${failedResults.length}/${externalResults.length} 位成员去调工具而不是作答（其余成员已正常输出）：换一个直接作答的模型后重跑失败成员即可，或在网关侧关掉该工具。`
      : "有成员未返回文本：先看每个成员的 error。超时就调大 timeoutMs；空回复或工具调用就换模型重试；只有部分成功时，已成功的成员输出仍可使用。";
  }

  return {
    mode: allExternal ? "external" : "partial_external",
    team: {
      id: teamObj.id,
      name: teamObj.name,
      nameEn: teamObj.nameEn || "",
      description: teamObj.description,
      descriptionEn: teamObj.descriptionEn || "",
      mode: teamObj.mode,
      brief: teamObj.brief || "",
      briefEn: teamObj.briefEn || ""
    },
    task: args.task,
    summary,
    results
  };
}

async function handleManage(args = {}) {
  const action = args.action;
  const payload = args.payload && typeof args.payload === "object" ? args.payload : {};

  switch (action) {
    case "enable":
    case "disable": {
      const slug = payload.slug || payload.expert;
      const enabled = action === "enable";
      const nextState = setExpertEnabled(slug, enabled);
      return {
        ok: true,
        action,
        slug,
        enabled,
        disabledSlugs: nextState.disabledSlugs
      };
    }
    case "upsert_expert": {
      const nextState = upsertCustomExpert(payload);
      const saved = nextState.customExperts.find((item) => item.slug === payload.slug?.trim());
      return {
        ok: true,
        action,
        expert: saved || null
      };
    }
    case "delete_expert": {
      const slug = payload.slug || payload.expert;
      const beforeCount = loadState().customExperts.length;
      const nextState = deleteCustomExpert(slug);
      return {
        ok: true,
        action,
        slug,
        deleted: nextState.customExperts.length < beforeCount
      };
    }
    case "upsert_team": {
      const team = upsertTeam(payload);
      return {
        ok: true,
        action,
        team
      };
    }
    case "delete_team": {
      const id = payload.id || payload.team;
      const deleted = deleteTeam(id);
      return {
        ok: true,
        action,
        id,
        deleted
      };
    }
    case "bind_model": {
      const slug = payload.slug || payload.expert;
      let binding;
      if ("binding" in payload) {
        binding = payload.binding;
      } else if (typeof payload.providerId === "string" && payload.providerId.trim() !== "") {
        binding = {
          providerId: payload.providerId,
          ...(payload.model !== undefined ? { model: payload.model } : {})
        };
      } else {
        binding = null;
      }
      const nextState = setExpertModel(slug, binding);
      let warning = "";
      try {
        warning = bindingWarning(getExpertPrompt(slug));
      } catch {
        // an unknown slug has no warning to give; the binding itself already stands
      }
      return {
        ok: true,
        action,
        slug,
        modelBinding: nextState.expertModels[slug?.trim()] || null,
        ...(warning ? { warning } : {}),
        ...(binding === null && !("binding" in payload)
          ? { note: "未提供 providerId，已清除该专家的模型绑定；若为误操作请重新绑定。" }
          : {})
      };
    }
    case "list_providers": {
      // Never pass includeSecrets: true; only masked provider metadata may leave this boundary.
      const items = loadProviders();
      return {
        total: items.length,
        items
      };
    }
    default:
      throw new Error(`Unsupported agency_manage action: ${action}`);
  }
}

async function callTool(name, args) {
  switch (name) {
    case "agency_search_experts":
      return {
        content: [{ type: "text", text: JSON.stringify(await handleSearchExperts(args), null, 2) }],
        isError: false
      };
    case "agency_recommend_experts": {
      const task = typeof args?.task === "string" ? args.task.trim() : "";
      if (!task) {
        throw new Error("Parameter 'task' must be a non-empty string");
      }
      const recommended = recommendExperts(task, {
        limit: args?.limit,
        teamLimit: args?.teamLimit
      });
      return {
        content: [{ type: "text", text: JSON.stringify(recommended, null, 2) }],
        isError: false
      };
    }
    case "agency_get_expert":
      return {
        content: [{ type: "text", text: JSON.stringify(await handleGetExpert(args), null, 2) }],
        isError: false
      };
    case "agency_list_teams":
      return {
        content: [{ type: "text", text: JSON.stringify(await handleListTeams(args), null, 2) }],
        isError: false
      };
    case "agency_summon_expert":
      return {
        content: [{ type: "text", text: JSON.stringify(await handleSummonExpert(args), null, 2) }],
        isError: false
      };
    case "agency_summon_team":
      return {
        content: [{ type: "text", text: JSON.stringify(await handleSummonTeam(args), null, 2) }],
        isError: false
      };
    case "agency_manage":
      return {
        content: [{ type: "text", text: JSON.stringify(await handleManage(args), null, 2) }],
        isError: false
      };
    case "agency_open_ui":
      return {
        content: [
          {
            type: "text",
            text: "面板入口：[专家工作台](sidecar://agy-agency-agents/studio/)。宿主会打开工作台（会话内浮层或侧边栏标签）；若提示「服务未启动」，先在左侧边栏的 Plugins 区点一次「专家工作台」标签，再点重试。"
          }
        ],
        isError: false
      };
    default:
      return null;
  }
}

function makeSuccess(id, result) {
  return {
    jsonrpc: "2.0",
    id,
    result
  };
}

function makeError(id, code, message, data) {
  const err = { code, message };
  if (data !== undefined) {
    err.data = data;
  }
  return {
    jsonrpc: "2.0",
    id,
    error: err
  };
}

/**
 * Handle a single parsed JSON-RPC 2.0 message.
 * Returns `null` for notifications (messages without `id`).
 * @param {unknown} message
 * @returns {Promise<object | null>}
 */
export async function handleJsonRpcMessage(message) {
  if (!message || typeof message !== "object" || Array.isArray(message)) {
    return makeError(null, -32600, "Invalid Request");
  }

  const hasId = Object.prototype.hasOwnProperty.call(message, "id");
  const id = hasId ? message.id : undefined;

  if (message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    if (!hasId) {
      return null;
    }
    return makeError(id ?? null, -32600, "Invalid Request");
  }

  // Notifications carry no `id` and must not elicit a response.
  if (!hasId || id === undefined) {
    return null;
  }

  const params =
    message.params && typeof message.params === "object" && !Array.isArray(message.params)
      ? message.params
      : {};

  switch (message.method) {
    case "initialize": {
      const requestedVersion =
        typeof params.protocolVersion === "string" ? params.protocolVersion : "";
      const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.has(requestedVersion)
        ? requestedVersion
        : DEFAULT_PROTOCOL_VERSION;
      return makeSuccess(id, {
        protocolVersion,
        capabilities: {
          tools: {}
        },
        serverInfo: {
          name: "agy-agency-agents",
          version: "1.8.3"
        },
        instructions: SERVER_INSTRUCTIONS
      });
    }
    case "ping":
      return makeSuccess(id, {});
    case "tools/list":
      return makeSuccess(id, { tools: TOOL_DEFINITIONS });
    case "tools/call": {
      const toolName = params.name;
      if (typeof toolName !== "string" || !toolName) {
        return makeError(id, -32602, "Invalid params: 'name' is required");
      }
      let toolArgs;
      try {
        toolArgs = normalizeToolArgs(params.arguments);
      } catch (err) {
        return makeSuccess(id, {
          content: [{ type: "text", text: err instanceof Error ? err.message : String(err) }],
          isError: true
        });
      }
      try {
        const toolResult = await callTool(toolName, toolArgs);
        if (!toolResult) {
          return makeError(id, -32601, `Unknown tool: ${toolName}`);
        }
        return makeSuccess(id, toolResult);
      } catch (err) {
        return makeSuccess(id, {
          content: [
            {
              type: "text",
              text: err instanceof Error ? err.message : String(err)
            }
          ],
          isError: true
        });
      }
    }
    default:
      return makeError(id, -32601, `Method not found: ${message.method}`);
  }
}

export function startStdioServer() {
  // Antigravity 2.39 rejects MCP tool names over 64 characters on the host side, per tool and
  // silently, and keeps one MCP session per server name — so a backup folder inside the plugins
  // directory can either lose every tool or take the slot away from the real plugin. Neither
  // failure is visible in the UI; this is the only place that can say it out loud.
  const pluginDir = path.dirname(fileURLToPath(import.meta.url));
  for (const warning of startupCompatibilityWarnings(pluginDir, TOOL_DEFINITIONS.map((tool) => tool.name))) {
    process.stderr.write(`[agy-agency-agents] ${warning}\n`);
  }

  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity
  });

  rl.on("line", (rawLine) => {
    const line = rawLine.trim();
    if (!line) {
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(line);
    } catch {
      process.stdout.write(`${JSON.stringify(makeError(null, -32700, "Parse error"))}\n`);
      return;
    }

    Promise.resolve(handleJsonRpcMessage(parsed))
      .then((response) => {
        if (response !== null) {
          process.stdout.write(`${JSON.stringify(response)}\n`);
        }
      })
      .catch((err) => {
        const id =
          parsed && typeof parsed === "object" && Object.prototype.hasOwnProperty.call(parsed, "id")
            ? parsed.id
            : null;
        if (id !== undefined) {
          process.stdout.write(
            `${JSON.stringify(
              makeError(id, -32603, err instanceof Error ? err.message : String(err))
            )}\n`
          );
        }
      });
  });
}

function isExecutedDirectly() {
  if (!process.argv[1]) {
    return false;
  }
  try {
    const entry = fs.realpathSync(process.argv[1]);
    const self = fs.realpathSync(fileURLToPath(import.meta.url));
    if (process.platform === "win32") {
      return entry.toLowerCase() === self.toLowerCase();
    }
    return entry === self;
  } catch {
    return path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
  }
}

if (isExecutedDirectly()) {
  startStdioServer();
}
