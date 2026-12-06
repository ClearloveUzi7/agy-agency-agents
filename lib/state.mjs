import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const STATE_FILENAME = "state.json";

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

function getStateFilePath() {
  return path.join(getDataDir(), STATE_FILENAME);
}

const RESERVED_SLUGS = new Set([
  "__proto__",
  "constructor",
  "prototype",
  "toString",
  "valueOf",
  "hasOwnProperty",
]);

function validateSafeSlug(slug) {
  if (typeof slug !== "string" || slug.trim() === "") {
    throw new Error("Invalid slug: must be a non-empty string");
  }
  const trimmed = slug.trim();
  if (
    trimmed.includes("..") ||
    trimmed.includes("/") ||
    trimmed.includes("\\") ||
    trimmed.includes("\0") ||
    !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(trimmed)
  ) {
    throw new Error(`Invalid slug format: ${slug}`);
  }
  if (RESERVED_SLUGS.has(trimmed)) {
    throw new Error(`Reserved slug rejected: ${trimmed}`);
  }
  return trimmed;
}

function dedupeStrings(items) {
  if (!Array.isArray(items)) {
    return [];
  }
  const seen = new Set();
  for (const item of items) {
    if (typeof item === "string" && item.trim() !== "") {
      seen.add(item.trim());
    }
  }
  return [...seen];
}

function normalizeModelBinding(binding) {
  if (!binding || typeof binding !== "object" || typeof binding.providerId !== "string") {
    return null;
  }
  const providerId = binding.providerId.trim();
  if (!providerId) {
    return null;
  }
  const normalized = { providerId };
  if (typeof binding.model === "string" && binding.model.trim() !== "") {
    normalized.model = binding.model.trim();
  }
  return normalized;
}

function normalizeCustomExpert(expert) {
  if (!expert || typeof expert !== "object") {
    return null;
  }
  const slug = typeof expert.slug === "string" ? expert.slug.trim() : "";
  const name = typeof expert.name === "string" ? expert.name.trim() : "";
  const division = typeof expert.division === "string" ? expert.division.trim() : "";
  const prompt = typeof expert.prompt === "string" ? expert.prompt : "";
  if (!slug || !name || !division || !prompt) {
    return null;
  }
  const record = {
    slug,
    name,
    description: typeof expert.description === "string" ? expert.description : "",
    division,
    prompt,
    updatedAt:
      typeof expert.updatedAt === "string" && expert.updatedAt.trim() !== ""
        ? expert.updatedAt
        : new Date().toISOString()
  };
  if (typeof expert.nameEn === "string" && expert.nameEn.trim() !== "") {
    record.nameEn = expert.nameEn.trim();
  }
  if (typeof expert.emoji === "string" && expert.emoji !== "") {
    record.emoji = expert.emoji;
  }
  if (typeof expert.color === "string" && expert.color !== "") {
    record.color = expert.color;
  }
  // Stored only when the caller states it: records saved before the flag existed stay
  // valid, and the catalog infers the flag for those from the prompt text.
  if (typeof expert.needsTools === "boolean") {
    record.needsTools = expert.needsTools;
  }
  return record;
}

function normalizeUsageBucket(input) {
  const out = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return out;
  }
  for (const [key, raw] of Object.entries(input)) {
    if (typeof key !== "string" || key.trim() === "") continue;
    const count = Number(raw?.count);
    if (!Number.isFinite(count) || count <= 0) continue;
    out[key.trim()] = {
      count: Math.floor(count),
      lastUsedAt: typeof raw?.lastUsedAt === "string" ? raw.lastUsedAt : ""
    };
  }
  return out;
}

function normalizeUsage(input) {
  const src = input && typeof input === "object" ? input : {};
  return {
    experts: normalizeUsageBucket(src.experts),
    teams: normalizeUsageBucket(src.teams)
  };
}

const PIN_KINDS = new Set(["expert", "team"]);

function usageBucketKey(kind) {
  return kind === "team" ? "teams" : "experts";
}

function normalizeState(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const expertModels = {};
  if (input.expertModels && typeof input.expertModels === "object" && !Array.isArray(input.expertModels)) {
    for (const [slug, binding] of Object.entries(input.expertModels)) {
      const normalized = normalizeModelBinding(binding);
      if (normalized && slug.trim() !== "") {
        expertModels[slug.trim()] = normalized;
      }
    }
  }

  const customMap = new Map();
  if (Array.isArray(input.customExperts)) {
    for (const item of input.customExperts) {
      const normalized = normalizeCustomExpert(item);
      if (normalized) {
        customMap.set(normalized.slug, normalized);
      }
    }
  }

  return {
    disabledSlugs: dedupeStrings(input.disabledSlugs),
    favorites: dedupeStrings(input.favorites),
    pinnedExperts: dedupeStrings(input.pinnedExperts),
    pinnedTeams: dedupeStrings(input.pinnedTeams),
    hiddenRouterExamples: dedupeStrings(input.hiddenRouterExamples),
  theme: normalizeTheme(input.theme),
    usage: normalizeUsage(input.usage),
    expertModels,
    customExperts: [...customMap.values()]
  };
}

/**
 * Load persisted state from `state.json`, returning defaults when absent.
 * @returns {{ disabledSlugs: string[], favorites: string[], expertModels: Record<string, { providerId: string, model?: string }>, customExperts: Array<object> }}
 */
export function loadState() {
  const filePath = getStateFilePath();
  if (!fs.existsSync(filePath)) {
    return normalizeState({});
  }
  const raw = fs.readFileSync(filePath, "utf8");
  return normalizeState(JSON.parse(raw));
}

/**
 * Merge a partial patch into `state.json` and persist atomically.
 * @param {object} patch
 */
export function saveState(patch = {}) {
  const current = loadState();
  const next = normalizeState({ ...current, ...(patch && typeof patch === "object" ? patch : {}) });
  const dataDir = getDataDir();
  fs.mkdirSync(dataDir, { recursive: true });

  const filePath = getStateFilePath();
  const tempPath = path.join(dataDir, `${STATE_FILENAME}.${process.pid}.${Date.now()}.tmp`);
  fs.writeFileSync(tempPath, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  fs.renameSync(tempPath, filePath);
  return next;
}

/**
 * Enable or disable an expert by slug.
 * @param {string} slug
 * @param {boolean} enabled
 */
export function setExpertEnabled(slug, enabled) {
  const safeSlug = validateSafeSlug(slug);
  const current = loadState();
  const disabledSet = new Set(current.disabledSlugs);
  if (enabled) {
    disabledSet.delete(safeSlug);
  } else {
    disabledSet.add(safeSlug);
  }
  return saveState({ disabledSlugs: [...disabledSet] });
}

/**
 * Bind or unbind a model provider configuration for an expert slug.
 * Pass `null` or `undefined` to remove the binding.
 * @param {string} slug
 * @param {{ providerId: string, model?: string } | null | undefined} binding
 */
export function setExpertModel(slug, binding) {
  const safeSlug = validateSafeSlug(slug);
  const current = loadState();
  const expertModels = { ...current.expertModels };

  if (binding == null) {
    delete expertModels[safeSlug];
    return saveState({ expertModels });
  }

  const normalized = normalizeModelBinding(binding);
  if (!normalized) {
    throw new Error("Invalid model binding: providerId is required");
  }
  expertModels[safeSlug] = normalized;
  return saveState({ expertModels });
}

/**
 * Create or update a custom expert definition.
 * @param {object} expert
 */
export function upsertCustomExpert(expert) {
  if (!expert || typeof expert !== "object") {
    throw new Error("Invalid custom expert payload");
  }
  const slug = validateSafeSlug(expert.slug);
  const name = typeof expert.name === "string" ? expert.name.trim() : "";
  const division = typeof expert.division === "string" ? expert.division.trim() : "";
  const prompt = typeof expert.prompt === "string" ? expert.prompt : "";

  if (!name) {
    throw new Error("Custom expert name is required");
  }
  if (!division || !/^[a-z0-9-]+$/.test(division)) {
    throw new Error(`Invalid custom expert division: ${expert.division}`);
  }
  if (!prompt.trim()) {
    throw new Error("Custom expert prompt is required");
  }

  const current = loadState();
  // A caller that says nothing about tool need keeps whatever the record said.
  const existing = current.customExperts.find((item) => item.slug === slug);
  const record = normalizeCustomExpert({
    ...expert,
    slug,
    name,
    division,
    prompt,
    ...(expert.needsTools === undefined && existing?.needsTools !== undefined
      ? { needsTools: existing.needsTools }
      : {}),
    updatedAt: new Date().toISOString()
  });

  const nextCustom = current.customExperts.filter((item) => item.slug !== slug);
  nextCustom.push(record);
  return saveState({ customExperts: nextCustom });
}

/**
 * Delete a custom expert by slug.
 * @param {string} slug
 */
export function deleteCustomExpert(slug) {
  const safeSlug = validateSafeSlug(slug);
  const current = loadState();
  const nextCustom = current.customExperts.filter((item) => item.slug !== safeSlug);
  return saveState({ customExperts: nextCustom });
}

/**
 * Pin or unpin an expert/team so the panel lists it first.
 * @param {"expert"|"team"} kind
 * @param {string} slug
 * @param {boolean} pinned
 */
export function setPinned(kind, slug, pinned) {
  if (!PIN_KINDS.has(kind)) {
    throw new Error(`Invalid pin kind: ${kind}`);
  }
  const safeSlug = validateSafeSlug(slug);
  const field = kind === "team" ? "pinnedTeams" : "pinnedExperts";
  const current = loadState();
  const list = new Set(current[field]);
  if (pinned === true) {
    list.add(safeSlug);
  } else {
    list.delete(safeSlug);
  }
  return saveState({ [field]: [...list] });
}

/** Panel color theme: "auto" follows the system setting, "light" and "dark" pin it. */
export const THEME_MODES = ["auto", "light", "dark"];

function normalizeTheme(input) {
  return THEME_MODES.includes(input) ? input : "auto";
}

/**
 * Persist the panel color theme.
 * @param {"auto" | "light" | "dark"} theme
 */
export function setTheme(theme) {
  if (!THEME_MODES.includes(theme)) {
    throw new Error(`Theme must be one of: ${THEME_MODES.join(", ")}`);
  }
  return saveState({ theme });
}


/**
 * Hide or restore one of the quick picker's example sentences (stored by the sentence itself).
 * @param {string} text
 * @param {boolean} hidden
 */
export function setRouterExampleHidden(text, hidden) {
  const example = typeof text === "string" ? text.trim() : "";
  if (hidden === true && example === "") {
    throw new Error("Router example text is required");
  }
  const current = loadState();
  const list = new Set(current.hiddenRouterExamples);
  if (hidden === true) {
    list.add(example);
  } else {
    list.delete(example);
  }
  return saveState({ hiddenRouterExamples: [...list] });
}

/** Bring back every example sentence the user removed from the quick picker. */
export function resetRouterExamples() {
  return saveState({ hiddenRouterExamples: [] });
}

/**
 * Record one successful use of an expert/team for passive "frequently used" ordering.
 * @param {"expert"|"team"} kind
 * @param {string} slug
 */
export function recordUsage(kind, slug) {
  if (!PIN_KINDS.has(kind)) {
    throw new Error(`Invalid usage kind: ${kind}`);
  }
  const safeSlug = validateSafeSlug(slug);
  const current = loadState();
  const bucket = usageBucketKey(kind);
  const usage = {
    experts: { ...current.usage.experts },
    teams: { ...current.usage.teams }
  };
  const prev = usage[bucket][safeSlug];
  usage[bucket][safeSlug] = {
    count: (prev?.count || 0) + 1,
    lastUsedAt: new Date().toISOString()
  };
  return saveState({ usage });
}
