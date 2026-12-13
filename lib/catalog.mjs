import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseFrontmatter, sanitizePrompt } from "./frontmatter.mjs";
import { getDataDir, loadState } from "./state.mjs";
import { detectToolNeed } from "./tool-need.mjs";

/**
 * Mapping of the 22 standard divisions to Chinese display names.
 */
export const DIVISION_ZH = Object.freeze({
  engineering: "工程",
  design: "设计",
  security: "安全",
  product: "产品",
  testing: "测试",
  marketing: "营销",
  finance: "财务",
  legal: "法务",
  hr: "人力",
  research: "研究",
  academic: "学术",
  company: "公司运营",
  "game-development": "游戏开发",
  gis: "地理信息",
  healthcare: "医疗健康",
  "paid-media": "付费媒体",
  "project-management": "项目管理",
  sales: "销售",
  "spatial-computing": "空间计算",
  specialized: "垂直专项",
  "supply-chain": "供应链",
  support: "客户支持"
});

/**
 * English display names for the same 22 divisions.
 */
export const DIVISION_EN = Object.freeze({
  engineering: "Engineering",
  design: "Design",
  security: "Security",
  product: "Product",
  testing: "Testing",
  marketing: "Marketing",
  finance: "Finance",
  legal: "Legal",
  hr: "People",
  research: "Research",
  academic: "Academia",
  company: "Company Operations",
  "game-development": "Game Development",
  gis: "Geospatial",
  healthcare: "Healthcare",
  "paid-media": "Paid Media",
  "project-management": "Project Management",
  sales: "Sales",
  "spatial-computing": "Spatial Computing",
  specialized: "Specialized",
  "supply-chain": "Supply Chain",
  support: "Customer Support"
});

import { resolveAlias } from "./aliases.mjs";

const HAN_RE = /[\u4e00-\u9fff]/;

/**
 * Pick the English description that lives in the same two files as the Chinese one.
 * Upstream English files carry `descriptionEn`; a few English originals only have `description`.
 */
function englishDescription(zhMeta, enMeta) {
  if (zhMeta?.descriptionEn) return zhMeta.descriptionEn;
  if (enMeta?.descriptionEn) return enMeta.descriptionEn;
  if (enMeta?.description && !HAN_RE.test(enMeta.description)) return enMeta.description;
  return "";
}

const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_ASSETS_ROOT = path.join(PACKAGE_ROOT, "assets");
const ALLOWED_DIVISIONS = new Set(Object.keys(DIVISION_ZH));
const SAFE_SLUG_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;

function assertSafeIdentifier(value, label) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Invalid ${label}: must be a non-empty string`);
  }
  if (
    value.includes("..") ||
    value.includes("/") ||
    value.includes("\\") ||
    value.includes("\0")
  ) {
    throw new Error(`Unsafe ${label} rejected: ${value}`);
  }
}

function hashSlug(slug) {
  let hash = 2166136261;
  for (let i = 0; i < slug.length; i += 1) {
    hash ^= slug.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Resolve asset directories for zh catalog, en catalog, and branding avatars.
 * Respects `process.env.AGENCY_CATALOG_ROOT` when set.
 * @returns {{ zhRoot: string, enRoot: string, brandingRoot: string }}
 */
export function resolveAssetRoots() {
  const defaultZh = path.join(DEFAULT_ASSETS_ROOT, "agency-agents-zh");
  const defaultEn = path.join(DEFAULT_ASSETS_ROOT, "agency-agents");
  const defaultBranding = path.join(DEFAULT_ASSETS_ROOT, "branding");

  const override = process.env.AGENCY_CATALOG_ROOT;
  if (!override || override.trim() === "") {
    return {
      zhRoot: defaultZh,
      enRoot: defaultEn,
      brandingRoot: defaultBranding
    };
  }

  const resolvedOverride = path.resolve(override);
  const nestedZh = path.join(resolvedOverride, "agency-agents-zh");
  const nestedEn = path.join(resolvedOverride, "agency-agents");
  const nestedBranding = path.join(resolvedOverride, "branding");

  if (fs.existsSync(nestedZh) || fs.existsSync(nestedEn)) {
    return {
      zhRoot: nestedZh,
      enRoot: nestedEn,
      brandingRoot: fs.existsSync(nestedBranding) ? nestedBranding : defaultBranding
    };
  }

  return {
    zhRoot: resolvedOverride,
    enRoot: defaultEn,
    brandingRoot: fs.existsSync(nestedBranding) ? nestedBranding : defaultBranding
  };
}

function getBrandingFiles(brandingRoot) {
  if (!fs.existsSync(brandingRoot)) {
    return [];
  }
  return fs
    .readdirSync(brandingRoot, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /^expert-cartoon-.*\.jpg$/i.test(entry.name))
    .map((entry) => entry.name)
    .sort();
}

function assignAvatar(slug, brandingFiles) {
  if (brandingFiles.length === 0) {
    return "";
  }
  const index = hashSlug(slug) % brandingFiles.length;
  return `branding/${brandingFiles[index]}`;
}

function readDivisionSlugs(rootDir, division) {
  const dirPath = path.join(rootDir, division);
  if (!fs.existsSync(dirPath)) {
    return new Map();
  }
  const files = new Map();
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) {
      continue;
    }
    const slug = entry.name.slice(0, -3);
    if (!SAFE_SLUG_RE.test(slug) || slug.includes("..")) {
      continue;
    }
    files.set(slug, path.join(dirPath, entry.name));
  }
  return files;
}

function readMeta(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  return parseFrontmatter(raw);
}

/**
 * Scan the 22 division directories and custom experts to build the metadata index
 * (omitting full prompt bodies).
 * @returns {Array<object>}
 */
// Word-test results per prompt revision; a prompt edit invalidates its entry.
const customNeedsToolsCache = new Map();

/**
 * Built-in experts are only ever marked by front matter. A custom expert that
 * does not say either way gets a guess from its prompt, because that is where a
 * tool-dependent expert is most likely to be written and then bound by mistake.
 * @param {{ slug?: string, prompt?: string, updatedAt?: string, needsTools?: boolean }} custom
 * @returns {boolean}
 */
function resolveCustomNeedsTools(custom) {
  if (custom.needsTools === true) {
    return true;
  }
  if (custom.needsTools === false) {
    return false;
  }
  const prompt = typeof custom.prompt === "string" ? custom.prompt : "";
  const key = `${custom.slug}::${custom.updatedAt || ""}::${prompt.length}`;
  if (!customNeedsToolsCache.has(key)) {
    customNeedsToolsCache.set(key, detectToolNeed(prompt));
  }
  return customNeedsToolsCache.get(key);
}

// `listExperts()` reads 884 frontmatter blocks per call — ~170 ms on Windows — and it sits on
// the path of every search, every panel render and three MCP tools. The index is a pure
// function of the prompt files, the branding directory and `state.json`, so it is memoized
// against a signature built from each file's mtime and size rather than invalidated by hand:
// a prompt edit, a new expert file, a removed file, an enable toggle, a model binding or a
// custom expert all change the signature. Callers get copies, so a panel that decorates an
// entry cannot poison the cache for the next caller.
let expertIndexCache = null;

/** Drop the memoized index. Only needed by tests that want a cold start. */
export function clearCatalogCache() {
  expertIndexCache = null;
}

function copyExperts(experts) {
  return experts.map((expert) => ({ ...expert }));
}

function statStamp(filePath) {
  try {
    const stat = fs.statSync(filePath);
    return `${stat.mtimeMs}:${stat.size}`;
  } catch {
    return "gone";
  }
}

function catalogSignature(zhRoot, enRoot, brandingRoot) {
  const parts = [];
  for (const division of ALLOWED_DIVISIONS) {
    for (const root of [zhRoot, enRoot]) {
      const files = [...readDivisionSlugs(root, division)].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
      for (const [, filePath] of files) {
        parts.push(`${filePath}|${statStamp(filePath)}`);
      }
    }
  }
  const brandingFiles = getBrandingFiles(brandingRoot);
  parts.push(`branding|${brandingFiles.length}|${brandingFiles.join(",")}`);
  const statePath = path.join(getDataDir(), "state.json");
  parts.push(`state|${statePath}|${statStamp(statePath)}`);
  return parts.join("\n");
}

export function listExperts() {
  const { zhRoot, enRoot, brandingRoot } = resolveAssetRoots();
  const signature = catalogSignature(zhRoot, enRoot, brandingRoot);
  if (expertIndexCache && expertIndexCache.signature === signature) {
    return copyExperts(expertIndexCache.value);
  }

  const brandingFiles = getBrandingFiles(brandingRoot);
  const state = loadState();
  const disabledSet = new Set(state.disabledSlugs);
  const expertsBySlug = new Map();

  for (const division of ALLOWED_DIVISIONS) {
    const zhFiles = readDivisionSlugs(zhRoot, division);
    const enFiles = readDivisionSlugs(enRoot, division);
    const allSlugs = new Set([...zhFiles.keys(), ...enFiles.keys()]);

    for (const slug of [...allSlugs].sort()) {
      const zhPath = zhFiles.get(slug);
      const enPath = enFiles.get(slug);
      const zhMeta = zhPath ? readMeta(zhPath) : null;
      const enMeta = enPath ? readMeta(enPath) : null;

      expertsBySlug.set(slug, {
        slug,
        name: zhMeta?.name || enMeta?.name || slug,
        nameEn: enMeta?.name || zhMeta?.name || slug,
        description: zhMeta?.description || enMeta?.description || "",
        descriptionEn: englishDescription(zhMeta, enMeta),
        emoji: zhMeta?.emoji || enMeta?.emoji || "",
        color: zhMeta?.color || enMeta?.color || "",
        division,
        divisionZh: DIVISION_ZH[division],
        divisionEn: DIVISION_EN[division] || division,
        avatar: assignAvatar(slug, brandingFiles),
        enabled: !disabledSet.has(slug),
        isCustom: false,
        needsTools: zhMeta?.needsTools === true || enMeta?.needsTools === true,
        modelBinding: state.expertModels[slug] || null
      });
    }
  }

  for (const custom of state.customExperts) {
    // A custom expert must never replace a built-in prompt (silent prompt hijack).
    if (!custom || typeof custom.slug !== "string" || expertsBySlug.has(custom.slug)) {
      continue;
    }
    const division = ALLOWED_DIVISIONS.has(custom.division) ? custom.division : custom.division;
    expertsBySlug.set(custom.slug, {
      slug: custom.slug,
      name: custom.name,
      nameEn: custom.nameEn || custom.name,
      description: custom.description || "",
      descriptionEn:
        custom.descriptionEn ||
        (custom.description && !HAN_RE.test(custom.description) ? custom.description : ""),
      emoji: custom.emoji || "",
      color: custom.color || "",
      division,
      divisionZh: DIVISION_ZH[division] || division,
      divisionEn: DIVISION_EN[division] || division,
      avatar: assignAvatar(custom.slug, brandingFiles),
      enabled: !disabledSet.has(custom.slug),
      isCustom: true,
      needsTools: resolveCustomNeedsTools(custom),
      modelBinding: state.expertModels[custom.slug] || null
    });
  }

  const value = [...expertsBySlug.values()];
  expertIndexCache = { signature, value };
  return copyExperts(value);
}

/**
 * Search experts by keyword, division, and enabled status.
 * @param {{ query?: string, division?: string, onlyEnabled?: boolean, limit?: number }} [options]
 * @returns {{ total: number, items: Array<object> }}
 */
export function searchExperts({ query, division, onlyEnabled, limit = 20 } = {}) {
  let matched = listExperts();

  if (typeof division === "string" && division.trim() !== "") {
    const targetDivision = division.trim();
    matched = matched.filter(
      (item) => item.division === targetDivision || item.divisionZh === targetDivision
    );
  }

  if (onlyEnabled === true) {
    matched = matched.filter((item) => item.enabled);
  }

  if (typeof query === "string" && query.trim() !== "") {
    const tokens = query.trim().toLowerCase().split(/\s+/);
    matched = matched.filter((item) => {
      const haystack = [
        item.slug,
        item.name,
        item.nameEn,
        item.description,
        item.descriptionEn,
        item.division,
        item.divisionZh,
        item.divisionEn
      ]
        .join("\n")
        .toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }

  const total = matched.length;
  const maxItems = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 20;
  return {
    total,
    items: matched.slice(0, maxItems)
  };
}

function resolveBuiltinFile(division, slug, locale) {
  if (!ALLOWED_DIVISIONS.has(division)) {
    throw new Error(`Invalid division: ${division}`);
  }
  assertSafeIdentifier(slug, "slug");
  if (!SAFE_SLUG_RE.test(slug)) {
    throw new Error(`Invalid slug format: ${slug}`);
  }

  const { zhRoot, enRoot } = resolveAssetRoots();
  const candidates =
    locale === "en"
      ? [
          { root: enRoot, locale: "en" },
          { root: zhRoot, locale: "zh" }
        ]
      : [
          { root: zhRoot, locale: "zh" },
          { root: enRoot, locale: "en" }
        ];

  for (const candidate of candidates) {
    const divDir = path.resolve(candidate.root, division);
    const filePath = path.resolve(divDir, `${slug}.md`);
    if (!filePath.startsWith(`${divDir}${path.sep}`)) {
      throw new Error(`Path traversal rejected for slug: ${slug}`);
    }
    if (fs.existsSync(filePath)) {
      return { filePath, actualLocale: candidate.locale };
    }
  }

  throw new Error(`Expert markdown file not found for ${division}/${slug}`);
}

/**
 * Retrieve full expert metadata and sanitized prompt body by exact slug, short alias, or unique name.
 * Resolution order is slug > alias > display name: a real slug always wins, and an alias never
 * shadows a display name because `scripts/build-aliases.mjs` refuses to generate one.
 * Rejects path traversal inputs and ambiguous or missing experts.
 * @param {string} slugOrName
 * @param {"zh" | "en"} [locale="zh"]
 * @returns {object}
 */
export function getExpertPrompt(slugOrName, locale = "zh") {
  assertSafeIdentifier(slugOrName, "expert identifier");
  const target = slugOrName.trim();
  const requestedLocale = locale === "en" ? "en" : "zh";

  const experts = listExperts();
  let expert = experts.find((item) => item.slug === target);

  if (!expert) {
    const byAlias = resolveAlias(target);
    if (byAlias) {
      const aliased = experts.find((item) => item.slug === byAlias);
      if (!aliased) {
        // A stale alias is a data bug, not a user typo: say which alias pointed where.
        throw new Error(`Alias "${target}" points at a missing expert: ${byAlias}`);
      }
      expert = aliased;
    }
  }

  if (!expert) {
    const byName = experts.filter(
      (item) => item.name === target || item.nameEn === target
    );
    if (byName.length === 0) {
      throw new Error(`Expert not found: ${target}`);
    }
    if (byName.length > 1) {
      const slugs = byName.map((item) => item.slug).join(", ");
      throw new Error(`Ambiguous expert name "${target}": matches [${slugs}]`);
    }
    [expert] = byName;
  }

  if (expert.isCustom) {
    const state = loadState();
    const custom = state.customExperts.find((item) => item.slug === expert.slug);
    if (!custom) {
      throw new Error(`Custom expert not found in state: ${expert.slug}`);
    }
    return {
      ...expert,
      locale: requestedLocale,
      prompt: sanitizePrompt(custom.prompt)
    };
  }

  const { filePath, actualLocale } = resolveBuiltinFile(
    expert.division,
    expert.slug,
    requestedLocale
  );
  const parsed = parseFrontmatter(fs.readFileSync(filePath, "utf8"));
  const localized =
    actualLocale === "en"
      ? {
          name: parsed.name || expert.nameEn || expert.name,
          description:
            parsed.descriptionEn || parsed.description || expert.description
        }
      : {};

  return {
    ...expert,
    ...localized,
    locale: actualLocale,
    prompt: sanitizePrompt(parsed.body)
  };
}
