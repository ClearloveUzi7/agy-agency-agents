import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const TEAMS_FILENAME = "teams.json";
const VALID_MODES = new Set(["parallel", "review", "relay"]);
const SAFE_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;

/**
 * Hard cap on team size. A team is fanned out to one subagent per member, so every member
 * costs a context and a turn; past ten the merge step stops being reviewable by a human.
 * The idea comes from the same place as small curated bundles: a team should stay small and
 * specific, and a larger pipeline should be a relay rather than a crowd.
 */
export const MAX_TEAM_MEMBERS = 10;

/**
 * Built-in high-frequency expert teams.
 * Every member slug corresponds to a verified file in `assets/agency-agents-zh`.
 */
export const BUILTIN_TEAMS = Object.freeze([
  Object.freeze({
    id: "tech-review",
    name: "技术方案评审团",
    nameEn: "Technical Design Review Board",
    description: "从系统架构、后端数据流、安全边界与 SRE 可靠性多维度会审技术方案",
    descriptionEn:
      "Reviews a technical design across system architecture, backend data flow, security boundaries and SRE reliability",
    brief: "四维会审：架构、数据一致性、安全边界、可靠性。每位评审先给结论与证据，冲突点必须给出取舍建议；只读评审，不改文件。",
    briefEn:
      "Four-way review: architecture, data consistency, security boundaries, reliability. Each reviewer leads with a conclusion and evidence; conflicts must end with a trade-off recommendation. Read-only: no file changes.",
    mode: "review",
    isBuiltin: true,
    members: Object.freeze([
      Object.freeze({ slug: "engineering-software-architect", role: "总体架构与演进评审", roleEn: "Overall architecture and evolution review" }),
      Object.freeze({ slug: "engineering-backend-architect", role: "后端服务与数据一致性评审", roleEn: "Backend services and data-consistency review" }),
      Object.freeze({ slug: "engineering-security-engineer", role: "安全威胁与权限边界评审", roleEn: "Security threats and permission-boundary review" }),
      Object.freeze({ slug: "engineering-sre", role: "高可用、可观测性与容灾评审", roleEn: "High availability, observability and disaster-recovery review" })
    ])
  }),
  Object.freeze({
    id: "product-launch",
    name: "产品上线评审团",
    nameEn: "Product Launch Review Board",
    description: "并行评估产品范围、用户体验、前端交付、上线质量与增长准备度",
    descriptionEn:
      "Assesses product scope, user experience, frontend delivery, launch quality and growth readiness in parallel",
    brief: "并行评估范围、体验、前端、质量与增长。汇总时标注阻断项与可延后项，并给出上线检查清单；只读评审。",
    briefEn:
      "Assess scope, experience, frontend, quality and growth in parallel. When merging, mark blockers versus deferrable items and produce a launch checklist. Read-only review.",
    mode: "parallel",
    isBuiltin: true,
    members: Object.freeze([
      Object.freeze({ slug: "product-manager", role: "产品目标与发布范围评估", roleEn: "Product goals and release scope" }),
      Object.freeze({ slug: "design-ux-architect", role: "交互体验与用户路径评估", roleEn: "Interaction experience and user journeys" }),
      Object.freeze({ slug: "engineering-frontend-developer", role: "前端实现与性能体验评估", roleEn: "Frontend implementation and performance" }),
      Object.freeze({ slug: "testing-reality-checker", role: "上线就绪度与阻断缺陷核验", roleEn: "Launch readiness and blocking defects" }),
      Object.freeze({ slug: "marketing-growth-hacker", role: "获客漏斗与发布增长策略", roleEn: "Acquisition funnel and launch growth strategy" })
    ])
  }),
  Object.freeze({
    id: "security-audit",
    name: "安全红蓝对抗团",
    nameEn: "Red/Blue Security Audit Team",
    description: "红队渗透推演与代码审计结合蓝队检测响应，形成攻防闭环评审",
    descriptionEn:
      "Red-team penetration paths and code audit paired with blue-team detection and response for a closed-loop review",
    brief: "红蓝对抗式评审：按「可利用性 × 影响」排序，给出修复优先级与验证方法；只读，不执行真实攻击。",
    briefEn:
      "Red/blue review: rank by exploitability × impact, then give remediation priority and verification steps. Read-only; never run a real attack.",
    mode: "review",
    isBuiltin: true,
    members: Object.freeze([
      Object.freeze({ slug: "security-penetration-tester", role: "红队攻击路径与利用面推演", roleEn: "Red-team attack paths and exploit surface" }),
      Object.freeze({ slug: "security-appsec-engineer", role: "应用代码与接口漏洞审计", roleEn: "Application code and API vulnerability audit" }),
      Object.freeze({ slug: "security-threat-detection-engineer", role: "蓝队检测规则与告警覆盖评估", roleEn: "Blue-team detection rules and alert coverage" }),
      Object.freeze({ slug: "security-architect", role: "纵深防御架构与修复优先级收敛", roleEn: "Defense-in-depth architecture and remediation priority" })
    ])
  }),
  Object.freeze({
    id: "fullstack-delivery",
    name: "全栈交付接力组",
    nameEn: "Full-Stack Delivery Relay",
    description: "按需求拆解、界面设计、后端架构、前端开发到接口测试的流水线接力交付",
    descriptionEn:
      "A pipeline relay from requirement breakdown and interface design through backend architecture and frontend development to API testing",
    brief: "流水线接力：每棒必须交付接口契约或产物路径、未决项与下一棒输入，不得省略验收标准。",
    briefEn:
      "Pipeline relay: each leg must deliver an interface contract or artifact path, open items and the input for the next leg. Acceptance criteria are never optional.",
    mode: "relay",
    isBuiltin: true,
    members: Object.freeze([
      Object.freeze({ slug: "product-manager", role: "需求拆解与验收标准输出", roleEn: "Requirement breakdown and acceptance criteria" }),
      Object.freeze({ slug: "design-ui-designer", role: "界面规范与组件视觉设计", roleEn: "Interface standards and component visual design" }),
      Object.freeze({ slug: "engineering-backend-architect", role: "后端接口契约与核心逻辑设计", roleEn: "Backend API contracts and core logic" }),
      Object.freeze({ slug: "engineering-frontend-developer", role: "前端页面架构与状态对接", roleEn: "Frontend page architecture and state integration" }),
      Object.freeze({ slug: "testing-api-tester", role: "接口集成测试与验收清单", roleEn: "API integration tests and acceptance checklist" })
    ])
  }),
  Object.freeze({
    id: "content-planning",
    name: "内容选题策划团",
    nameEn: "Content Planning Team",
    description: "结合受众需求、平台传播特点与素材依据，产出选题、标题与大纲，并标明需补充的事实材料",
    descriptionEn:
      "Turns audience needs, platform behaviour and available material into topics, headlines and outlines, marking what facts still need sourcing",
    brief:
      "各自先给 3–5 个选题与一句话理由，标注「素材已有 / 需补」；汇总时按受众相关度与平台适配度排序，每个选题必须给标题、大纲与必须补充的事实材料，不得编造数据或引用不存在的来源。只做策划，不代写成品。",
    briefEn:
      "Each member first proposes 3–5 topics with a one-line rationale and marks 'material available / needs sourcing'. When merging, rank by audience relevance and platform fit; every topic needs a headline, outline and the facts that must be sourced. Never invent data or cite a source that does not exist. Planning only — no ghostwriting.",
    mode: "parallel",
    isBuiltin: true,
    members: Object.freeze([
      Object.freeze({ slug: "marketing-content-creator", role: "选题方向与多平台表达策划", roleEn: "Topic direction and multi-platform framing" }),
      Object.freeze({ slug: "product-trend-researcher", role: "受众需求与趋势信号判断", roleEn: "Audience needs and trend signals" }),
      Object.freeze({ slug: "marketing-editorial-quality-editor", role: "标题大纲与事实依据收口", roleEn: "Headline, outline and factual sourcing review" })
    ])
  }),
  Object.freeze({
    id: "data-diagnostics",
    name: "数据分析诊断团",
    nameEn: "Data Diagnostics Team",
    description: "指标复盘、异常排查与报表分析：先核对数据质量与统计口径，再解释业务变化，最后给结论、图表方案与待验证问题",
    descriptionEn:
      "Metric review, anomaly triage and reporting: verify data quality and definitions first, then explain the business change, then deliver conclusions, chart plans and open questions",
    brief:
      "顺序接力：第 1 棒核数据源、缺失值与口径冲突；第 2 棒做归因，明确「能证明 / 不能证明」以及需要的识别假设；第 3 棒给图表与报表视图方案。每棒交接未决项与待验证假设，禁止跳过口径直接下结论。",
    briefEn:
      "Sequential relay: leg 1 checks data sources, missing values and definition conflicts; leg 2 attributes the change and states what can and cannot be proven plus the identifying assumptions; leg 3 proposes charts and report views. Each leg hands over open items and unverified assumptions; never skip the definition check and jump to a conclusion.",
    mode: "relay",
    isBuiltin: true,
    members: Object.freeze([
      Object.freeze({ slug: "engineering-data-engineer", role: "数据源、质量与统计口径核对", roleEn: "Data sources, quality and metric definitions" }),
      Object.freeze({ slug: "research-causal-inference-analyst", role: "变化归因与识别策略", roleEn: "Change attribution and identification strategy" }),
      Object.freeze({ slug: "engineering-data-visualization-engineer", role: "图表选型与可视化方案", roleEn: "Chart selection and visualization design" }),
      Object.freeze({ slug: "data-consolidation-agent", role: "指标汇总与报表视图", roleEn: "Metric roll-up and report views" })
    ])
  }),
  Object.freeze({
    id: "topic-research",
    name: "专题研究专家团",
    nameEn: "Topic Research Panel",
    description: "专题调研、趋势判断与方案决策：梳理可信来源、变化因素与不同方案的利弊，形成可执行建议",
    descriptionEn:
      "Topic research, trend assessment and decision options: trace credible sources, judge change factors and compare options into actionable advice",
    brief:
      "只读研究：先给可信来源与时间（缺来源的结论标「未核实」），再判断变化因素与时间窗，最后列不同方案的利弊与执行建议。冲突观点保留并说明分歧点，不强行合并成一个结论。",
    briefEn:
      "Read-only research: give credible sources and dates first (mark unsourced conclusions 'unverified'), then judge change factors and time windows, then list the pros and cons of each option with an execution recommendation. Keep conflicting views and name the disagreement instead of forcing one conclusion.",
    mode: "review",
    isBuiltin: true,
    members: Object.freeze([
      Object.freeze({ slug: "research-synthesist", role: "信源评价与证据综合", roleEn: "Source evaluation and evidence synthesis" }),
      Object.freeze({ slug: "product-trend-researcher", role: "趋势判断与时间窗口", roleEn: "Trend assessment and timing window" }),
      Object.freeze({ slug: "business-strategist", role: "方案取舍与落地建议", roleEn: "Option trade-offs and execution advice" })
    ])
  })
]);

/**
 * Resolve the active data directory dynamically so tests can isolate via `AGY_AGENCY_DATA_DIR`.
 * @returns {string}
 */
export function getDataDir() {
  return (
    process.env.AGY_AGENCY_DATA_DIR ||
    path.join(os.homedir(), ".gemini", "config", "agy-agency-agents-data")
  );
}

/**
 * Resolve the custom teams configuration file path.
 * @returns {string}
 */
export function getTeamsFilePath() {
  return path.join(getDataDir(), TEAMS_FILENAME);
}

function assertSafeId(value, label) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Invalid ${label}: must be a non-empty string`);
  }
  const trimmed = value.trim();
  if (
    trimmed.includes("..") ||
    trimmed.includes("/") ||
    trimmed.includes("\\") ||
    trimmed.includes("\0") ||
    !SAFE_ID_RE.test(trimmed)
  ) {
    throw new Error(`Invalid ${label} format: ${value}`);
  }
  return trimmed;
}

function normalizeMember(member) {
  if (typeof member === "string") {
    const slug = assertSafeId(member, "member slug");
    return { slug, role: "" };
  }
  if (member && typeof member === "object" && typeof member.slug === "string") {
    const slug = assertSafeId(member.slug, "member slug");
    const role = typeof member.role === "string" ? member.role.trim() : "";
    const roleEn = typeof member.roleEn === "string" ? member.roleEn.trim() : "";
    return { slug, role, roleEn };
  }
  throw new Error("Invalid team member: expected slug string or { slug, role? } object");
}

function normalizeTeamRecord(raw, { isBuiltin = false } = {}) {
  if (!raw || typeof raw !== "object") {
    throw new Error("Team input must be an object");
  }
  const id =
    typeof raw.id === "string" && raw.id.trim() !== ""
      ? assertSafeId(raw.id, "team id")
      : `team-${crypto.randomUUID().slice(0, 8)}`;

  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (!name) {
    throw new Error("Team name is required");
  }

  const modeRaw = typeof raw.mode === "string" ? raw.mode.trim().toLowerCase() : "parallel";
  if (!VALID_MODES.has(modeRaw)) {
    throw new Error(`Invalid team mode "${raw.mode}". Expected one of: parallel, review, relay`);
  }

  if (!Array.isArray(raw.members) || raw.members.length === 0) {
    throw new Error("Team members must be a non-empty array");
  }

  const seenSlugs = new Set();
  const members = [];
  for (const item of raw.members) {
    const normalized = normalizeMember(item);
    if (!seenSlugs.has(normalized.slug)) {
      seenSlugs.add(normalized.slug);
      members.push(normalized);
    }
  }

  if (members.length > MAX_TEAM_MEMBERS) {
    throw new Error(
      `Team has ${members.length} members; the cap is ${MAX_TEAM_MEMBERS}. Keep the team small and specific, or split the work into a relay.`
    );
  }

  const record = {
    id,
    name,
    nameEn: typeof raw.nameEn === "string" ? raw.nameEn.trim() : "",
    description: typeof raw.description === "string" ? raw.description.trim() : "",
    descriptionEn:
      typeof raw.descriptionEn === "string" ? raw.descriptionEn.trim() : "",
    brief: typeof raw.brief === "string" ? raw.brief.trim() : "",
    briefEn: typeof raw.briefEn === "string" ? raw.briefEn.trim() : "",
    mode: modeRaw,
    isBuiltin,
    members
  };

  if (typeof raw.updatedAt === "string" && raw.updatedAt.trim() !== "") {
    record.updatedAt = raw.updatedAt;
  }

  return record;
}

function readCustomTeams() {
  const filePath = getTeamsFilePath();
  let raw;
  try {
    raw = fs.readFileSync(filePath, "utf8");
  } catch (err) {
    if (err && err.code === "ENOENT") {
      return [];
    }
    throw err;
  }

  if (!raw.trim()) {
    return [];
  }

  const parsed = JSON.parse(raw);
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && Array.isArray(parsed.teams)
      ? parsed.teams
      : [];

  const result = [];
  for (const item of list) {
    try {
      result.push(normalizeTeamRecord(item, { isBuiltin: false }));
    } catch {
      // Skip malformed persisted entries rather than breaking catalog load
    }
  }
  return result;
}

function writeCustomTeams(teams) {
  const dataDir = getDataDir();
  const filePath = getTeamsFilePath();
  fs.mkdirSync(dataDir, { recursive: true });

  const tmpPath = path.join(
    dataDir,
    `.${TEAMS_FILENAME}.${process.pid}.${crypto.randomUUID()}.tmp`
  );
  const payload = `${JSON.stringify(teams, null, 2)}\n`;

  try {
    fs.writeFileSync(tmpPath, payload, "utf8");
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    try {
      fs.unlinkSync(tmpPath);
    } catch {
      // ignore cleanup errors
    }
    throw err;
  }
}

function cloneTeam(team) {
  return {
    ...team,
    members: team.members.map((m) => ({ ...m }))
  };
}

/**
 * Load all teams (built-in teams merged with custom teams from `<dataDir>/teams.json`).
 * Custom teams with the same `id` override built-in definitions.
 * @returns {Array<object>}
 */
export function loadTeams() {
  const byId = new Map();
  for (const team of BUILTIN_TEAMS) {
    byId.set(team.id, cloneTeam(team));
  }
  for (const custom of readCustomTeams()) {
    byId.set(custom.id, {
      ...cloneTeam(custom),
      isBuiltin: BUILTIN_TEAMS.some((b) => b.id === custom.id)
    });
  }
  return [...byId.values()];
}

/**
 * Look up a team by exact `id` or unique `name`.
 * @param {string} idOrName
 * @returns {object | null}
 */
export function getTeam(idOrName) {
  if (typeof idOrName !== "string" || idOrName.trim() === "") {
    throw new Error("Invalid team identifier: must be a non-empty string");
  }
  const target = idOrName.trim();
  if (
    target.includes("..") ||
    target.includes("/") ||
    target.includes("\\") ||
    target.includes("\0")
  ) {
    throw new Error(`Unsafe team identifier rejected: ${idOrName}`);
  }

  const teams = loadTeams();
  const byId = teams.find((team) => team.id === target);
  if (byId) {
    return byId;
  }

  const byName = teams.filter((team) => team.name === target || team.nameEn === target);
  if (byName.length === 0) {
    return null;
  }
  if (byName.length > 1) {
    const ids = byName.map((t) => t.id).join(", ");
    throw new Error(`Ambiguous team name "${target}": matches [${ids}]`);
  }
  return byName[0];
}

/**
 * Create or update a custom team in `<dataDir>/teams.json`.
 * @param {object} input
 * @returns {object}
 */
export function upsertTeam(input) {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid team payload: must be an object");
  }

  const customTeams = readCustomTeams();
  const existingCustom =
    typeof input.id === "string" && input.id.trim() !== ""
      ? customTeams.find((t) => t.id === input.id.trim())
      : null;
  const existingBuiltin =
    typeof input.id === "string" && input.id.trim() !== ""
      ? BUILTIN_TEAMS.find((t) => t.id === input.id.trim())
      : null;
  const base = existingCustom || existingBuiltin;

  const merged = {
    ...(base ? cloneTeam(base) : {}),
    ...input,
    name: input.name !== undefined ? input.name : base?.name,
    description: input.description !== undefined ? input.description : base?.description,
    mode: input.mode !== undefined ? input.mode : base?.mode,
    members: input.members !== undefined ? input.members : base?.members,
    updatedAt: new Date().toISOString()
  };

  const record = normalizeTeamRecord(merged, {
    isBuiltin: Boolean(existingBuiltin)
  });

  const nextCustom = customTeams.filter((t) => t.id !== record.id);
  nextCustom.push({
    ...record,
    isBuiltin: undefined
  });
  writeCustomTeams(
    nextCustom.map(({ isBuiltin: _ignored, ...rest }) => rest)
  );
  return record;
}

/**
 * Delete a custom team from `<dataDir>/teams.json` by ID.
 * Throws if attempting to delete an unoverridden built-in team; returns false if not found.
 * @param {string} id
 * @returns {boolean}
 */
export function deleteTeam(id) {
  const safeId = assertSafeId(id, "team id");
  const customTeams = readCustomTeams();
  const nextCustom = customTeams.filter((t) => t.id !== safeId);

  if (nextCustom.length !== customTeams.length) {
    writeCustomTeams(nextCustom.map(({ isBuiltin: _ignored, ...rest }) => rest));
    return true;
  }

  if (BUILTIN_TEAMS.some((t) => t.id === safeId)) {
    throw new Error(`Cannot delete built-in team: ${safeId}`);
  }

  return false;
}
