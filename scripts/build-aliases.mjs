/**
 * Generate `assets/aliases.json`: short names users can summon an expert with.
 *
 * Two layers:
 *  - `generated`: mechanical, derivable from the catalog. For every built-in slug that
 *    starts with its own division (`engineering-backend-architect`), the part after the
 *    division is an alias (`backend-architect`) — but only when that short form is unique
 *    across the whole catalog and collides with neither an existing slug nor a display name.
 *    Derivable means it can be re-checked: `node scripts/build-aliases.mjs --check` fails
 *    when the file has drifted from the catalog.
 *  - `curated`: hand-written Chinese names (`面试校准` → `hr-hiring-scorecard-calibrator`).
 *    Regenerating preserves whatever is already in the file and only fills in missing
 *    defaults, so a hand edit is never silently overwritten.
 *
 * Usage:
 *   node scripts/build-aliases.mjs           # rewrite the file
 *   node scripts/build-aliases.mjs --check   # exit 1 if the file is stale
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DIVISION_ZH, listExperts } from "../lib/catalog.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE = path.join(ROOT, "assets", "aliases.json");
const MIN_ALIAS_LENGTH = 4;

// Sorting must not depend on the machine's locale. `localeCompare` orders Chinese keys by
// pinyin under a `zh` locale and by code point under `C`/`en`, so the same catalog serialized
// to a different file order on CI than on a zh-CN developer machine, and
// `--check` reported "curated block differs from the file" with no content change at all.
// A plain code-unit comparison is identical on every platform.
const byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// Chinese short names worth typing by hand. Kept deliberately small: every entry is a
// judgement call, and the generator validates that its target still exists.
const DEFAULT_CURATED = Object.freeze({
  "代码评审": "engineering-code-reviewer",
  "技术写作": "engineering-technical-writer",
  "提示词注入": "security-prompt-injection-screener",
  "白皮书": "marketing-whitepaper-architect",
  "离职交接": "hr-offboarding-coordinator",
  "薪酬评审": "hr-compensation-review-planner",
  "软著": "legal-software-copyright-specialist",
  "面试校准": "hr-hiring-scorecard-calibrator"
});

function buildGenerated() {
  const experts = listExperts().filter((item) => !item.isCustom);
  const slugs = new Set(experts.map((item) => item.slug));
  const names = new Set();
  for (const expert of experts) {
    if (expert.name) names.add(expert.name);
    if (expert.nameEn) names.add(expert.nameEn);
  }
  const divisions = new Set(Object.keys(DIVISION_ZH));

  // Count how often each candidate short form appears; only unique ones survive.
  const shortForm = new Map();
  for (const expert of experts) {
    const division = expert.division;
    if (!divisions.has(division)) continue;
    const prefix = `${division}-`;
    if (!expert.slug.startsWith(prefix)) continue;
    const short = expert.slug.slice(prefix.length);
    if (short.length < MIN_ALIAS_LENGTH) continue;
    if (!shortForm.has(short)) shortForm.set(short, []);
    shortForm.get(short).push(expert.slug);
  }

  const generated = {};
  for (const [short, owners] of shortForm) {
    if (owners.length !== 1) continue; // two divisions share the tail: stay explicit
    if (slugs.has(short)) continue; // a real slug always wins over an alias
    if (names.has(short)) continue; // would shadow a display name
    generated[short] = owners[0];
  }
  return Object.fromEntries(Object.entries(generated).sort(([a], [b]) => byCodeUnit(a, b)));
}

function readExisting() {
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    return null;
  }
}

function mergedCurated(existing) {
  const curated = { ...DEFAULT_CURATED };
  if (existing && existing.curated && typeof existing.curated === "object") {
    for (const [alias, slug] of Object.entries(existing.curated)) {
      if (typeof alias === "string" && typeof slug === "string") curated[alias] = slug;
    }
  }
  return Object.fromEntries(Object.entries(curated).sort(([a], [b]) => byCodeUnit(a, b)));
}

function assertTargetsExist(curated, generated) {
  const slugs = new Set(listExperts().map((item) => item.slug));
  const missing = [];
  for (const [alias, slug] of Object.entries({ ...generated, ...curated })) {
    if (!slugs.has(slug)) missing.push(`${alias} -> ${slug}`);
  }
  if (missing.length) {
    throw new Error(`Alias targets that do not exist:\n  ${missing.join("\n  ")}`);
  }
}

function serialize(generated, curated) {
  const payload = {
    version: 1,
    generated_by: "scripts/build-aliases.mjs",
    note:
      "Short summon names. `generated` is derived from the catalog and re-checked by tests; " +
      "`curated` holds hand-written names and is preserved on regeneration. A slug or a " +
      "display name always beats an alias.",
    generated,
    curated
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

const generated = buildGenerated();
const curated = mergedCurated(readExisting());
assertTargetsExist(curated, generated);
const next = serialize(generated, curated);
const check = process.argv.includes("--check");
const current = fs.existsSync(FILE) ? fs.readFileSync(FILE, "utf8") : "";

if (check) {
  if (current !== next) {
    // Report what actually differs instead of dumping two 300-line JSON blobs.
    const before = current ? JSON.parse(current) : { generated: {}, curated: {} };
    const added = Object.keys(next ? JSON.parse(next).generated : {}).filter(
      (key) => !(before.generated || {})[key]
    );
    const removed = Object.keys(before.generated || {}).filter(
      (key) => !JSON.parse(next).generated[key]
    );
    const curatedDrift = JSON.stringify(before.curated || {}) !== JSON.stringify(curated);
    console.error("assets/aliases.json is stale; run: node scripts/build-aliases.mjs");
    if (added.length) console.error(`  missing aliases (${added.length}): ${added.slice(0, 8).join(", ")}…`);
    if (removed.length) console.error(`  stale aliases (${removed.length}): ${removed.slice(0, 8).join(", ")}…`);
    if (curatedDrift) console.error("  curated block differs from the file");
    process.exit(1);
  }
  console.log(`aliases.json up to date: ${Object.keys(generated).length} generated, ${Object.keys(curated).length} curated`);
} else {
  if (current === next) {
    console.log("aliases.json already current");
  } else {
    fs.writeFileSync(FILE, next, "utf8");
    console.log(`wrote assets/aliases.json: ${Object.keys(generated).length} generated, ${Object.keys(curated).length} curated`);
  }
}
