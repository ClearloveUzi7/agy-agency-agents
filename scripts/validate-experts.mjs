// validate-experts.mjs -- hygiene checks for the expert library.
//
// Adapted from rmyndharis/antigravity-skills (scripts/validate-skills.js), which validates
// SKILL.md files shaped as "what it does / when to use / instructions". This library holds
// persona definitions (<category>/<id>.md) instead, so the rules below are re-calibrated:
//   * `name` is a DISPLAY name (e.g. "Anthropologist"), not a slug; the slug is the filename.
//   * Allowed frontmatter fields were taken from an inventory pass, not assumed.
//
// Usage:
//   node scripts/validate-experts.mjs            # report only (default), exit 0
//   node scripts/validate-experts.mjs --strict   # exit 1 if any violation
//   node scripts/validate-experts.mjs --json
//   node scripts/validate-experts.mjs --root assets/agency-agents-zh
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..");
const argv = process.argv.slice(2);
const argOf = (k, d) => {
  const i = argv.indexOf(k);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : d;
};
const ROOT = path.resolve(REPO, argOf("--root", "assets/agency-agents"));
const STRICT = argv.includes("--strict");
const JSON_OUT = argv.includes("--json");

// Fields seen in the inventory pass. `vibe` is part of this library's format.
const ALLOWED_FIELDS = new Set(["name", "description", "descriptionEn", "needsTools", "emoji", "color", "vibe"]);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LIMITS = { name: 64, description: 1024, bodyLines: 500 };

const HARD = [];
const SOFT = [];
const fieldCount = new Map();
const headingCount = new Map();
const lineCounts = [];

const hard = (rule, file, detail) => HARD.push({ rule, file, detail });
const soft = (rule, file, detail) => SOFT.push({ rule, file, detail });

function parse(raw) {
  const text = raw.startsWith("\uFEFF") ? raw.slice(1) : raw;
  const m = text.match(/^---\r?\n(?:([\s\S]*?)\r?\n)?---(?:\r?\n|$)/);
  if (!m) return { meta: {}, body: text, hasFrontmatter: false };
  const meta = {};
  for (const line of (m[1] || "").split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#") || /^\s/.test(line)) continue;
    const km = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!km) continue;
    let v = km[2].trim();
    if (v.length >= 2 && ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")))) {
      v = v.slice(1, -1);
    }
    meta[km[1]] = v;
  }
  return { meta, body: text.slice(m[0].length).replace(/^(?:\r?\n)+/, ""), hasFrontmatter: true };
}

function stripFences(body) {
  // Example paths inside fenced code blocks are illustrations, not helper links.
  return body.replace(/```[\s\S]*?```/g, "").replace(/~~~[\s\S]*?~~~/g, "");
}

function helperRefs(body) {
  // Only treat explicitly-marked paths as helper references: inline code spans and markdown
  // links. Bare prose like "deferred tax assets/liabilities" is not a path.
  const out = new Set();
  const pat = /^(?:references|resources|assets|scripts|examples)\/[A-Za-z0-9._\-\/]+$/;
  const spans = [...body.matchAll(/`([^`\n]+)`/g)].map((m) => m[1].trim());
  const links = [...body.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1].trim());
  for (const cand of [...spans, ...links]) {
    const clean = cand.replace(/[.,;：）)]+$/, "");
    if (pat.test(clean)) out.add(clean);
  }
  return [...out];
}

function walk(dir) {
  const files = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isSymbolicLink()) {
      hard("symlink", p, "skill files must not be symbolic links");
      continue;
    }
    if (e.isDirectory()) files.push(...walk(p));
    else if (e.isFile() && e.name.endsWith(".md")) files.push(p);
  }
  return files;
}

if (!fs.existsSync(ROOT)) {
  console.error("root not found: " + ROOT);
  process.exit(2);
}

const all = walk(ROOT);
// Experts live one level down (<category>/<id>.md). Files at the root of the tree are
// provenance/licence documents (UPSTREAM.md, LICENSE...), not experts.
const experts = all.filter((f) => path.relative(ROOT, f).split(path.sep).length === 2);

const names = new Map();
const ids = new Map();

for (const file of experts) {
  const rel = path.relative(REPO, file).split(path.sep).join("/");
  const raw = fs.readFileSync(file, "utf8");
  const { meta, body, hasFrontmatter } = parse(raw);
  const lines = raw.split(/\r?\n/).length;
  lineCounts.push(lines);

  const id = path.basename(file, ".md");
  ids.set(id, [...(ids.get(id) || []), rel]);

  if (!hasFrontmatter) hard("missing-frontmatter", rel, "no --- frontmatter block");
  if (!SLUG.test(id)) hard("bad-filename", rel, `"${id}" is not kebab-case`);

  for (const k of Object.keys(meta)) fieldCount.set(k, (fieldCount.get(k) || 0) + 1);

  const name = meta.name || "";
  if (!name) hard("name-missing", rel, "name is required");
  else {
    if (name.length > LIMITS.name) hard("name-too-long", rel, `${name.length} > ${LIMITS.name}`);
    const key = name.trim().toLowerCase();
    names.set(key, [...(names.get(key) || []), rel]);
  }

  const desc = meta.description || "";
  if (!desc) hard("description-missing", rel, "description is required");
  else {
    if (desc.length > LIMITS.description) hard("description-too-long", rel, `${desc.length} > ${LIMITS.description}`);
    if (/\$ARGUMENTS|\[Extended thinking:/i.test(desc)) hard("description-command-placeholder", rel, "$ARGUMENTS / [Extended thinking: in description");
    if (/^\s*(you are|你是)/i.test(desc)) hard("description-addresses-agent", rel, "description must say what/when, not address the agent");
    if (/\bPROACTIVELY\b/.test(desc)) hard("description-proactive", rel, "PROACTIVELY instead of a trigger condition");
  }

  const unknown = Object.keys(meta).filter((k) => !ALLOWED_FIELDS.has(k));
  if (unknown.length) soft("unknown-field", rel, unknown.join(", "));

  if (/\$ARGUMENTS|subagent_type|\bTask tool\b/.test(body)) {
    hard("cross-tool-syntax", rel, "Claude Code-only syntax in body");
  }

  for (const ref of helperRefs(stripFences(body))) {
    const a = path.resolve(path.dirname(file), ref);
    const b = path.resolve(REPO, ref);
    if (!fs.existsSync(a) && !fs.existsSync(b)) soft("broken-helper-reference", rel, ref);
  }

  if (lines > LIMITS.bodyLines) soft("body-too-long", rel, `${lines} lines > ${LIMITS.bodyLines}`);

  const hasUse = /^ {0,3}##\s*(When to use|Use this skill when|何时使用|适用场景|使用场景)/im.test(body);
  const hasNotUse = /^ {0,3}##\s*(Do not use|不要使用|不适用)/im.test(body);
  if (!hasUse) soft("missing-use-section", rel, "no 'when to use' heading");
  if (!hasNotUse) soft("missing-do-not-use-section", rel, "no 'do not use' heading");

  for (const h of body.matchAll(/^ {0,3}##\s+(.+)$/gm)) {
    const t = h[1].trim();
    headingCount.set(t, (headingCount.get(t) || 0) + 1);
  }
}

for (const [k, list] of names) if (list.length > 1) for (const f of list) hard("duplicate-name", f, `${list.length} files share name "${k}"`);
for (const [k, list] of ids) if (list.length > 1) for (const f of list) hard("duplicate-id", f, `${list.length} files share filename id "${k}"`);

const pct = (n, d) => (d ? ((n / d) * 100).toFixed(1) + "%" : "0%");
const q = (arr, p) => (arr.length ? arr.slice().sort((a, b) => a - b)[Math.min(arr.length - 1, Math.floor(arr.length * p))] : 0);

const FORMAT_RULES = new Set(["missing-use-section", "missing-do-not-use-section"]);
const isFormat = (rule) => FORMAT_RULES.has(rule);

const counts = {};
for (const v of [...HARD, ...SOFT]) counts[v.rule] = (counts[v.rule] || 0) + 1;
const softFixable = SOFT.filter((v) => !isFormat(v.rule)).length;
const softFormat = SOFT.filter((v) => isFormat(v.rule)).length;

const summary = {
  root: path.relative(REPO, ROOT).split(path.sep).join("/"),
  filesScanned: all.length,
  experts: experts.length,
  nonExpertMarkdown: all.length - experts.length,
  hard: HARD.length,
  softFixable,
  softFormat,
  rules: counts,
  fields: [...fieldCount.entries()].sort((a, b) => b[1] - a[1]),
  lineCounts: { p50: q(lineCounts, 0.5), p90: q(lineCounts, 0.9), max: Math.max(...lineCounts) },
  topHeadings: [...headingCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12),
};

if (JSON_OUT) {
  console.log(JSON.stringify({ summary, hard: HARD, soft: SOFT }, null, 2));
} else {
  console.log(`root: ${summary.root}`);
  console.log(`files: ${summary.filesScanned} markdown (${summary.experts} experts, ${summary.nonExpertMarkdown} non-expert)`);
  console.log(`lines: p50=${summary.lineCounts.p50} p90=${summary.lineCounts.p90} max=${summary.lineCounts.max}`);
  console.log(`\nfrontmatter fields (count):`);
  for (const [k, n] of summary.fields) console.log(`  ${String(n).padStart(4)}  ${k}${ALLOWED_FIELDS.has(k) ? "" : "   <- not in allow-list"}`);

  const rules = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  console.log(`\nfixable (${summary.hard} hard / ${softFixable} soft):`);
  const fixableRules = rules.filter(([k]) => !isFormat(k));
  if (!fixableRules.length) console.log("  none");
  for (const [k, n] of fixableRules) {
    const isHard = HARD.some((v) => v.rule === k);
    console.log(`  ${isHard ? "HARD" : "soft"} ${String(n).padStart(4)}  ${k}  (${pct(n, summary.experts)})`);
    for (const e of (isHard ? HARD : SOFT).filter((v) => v.rule === k).slice(0, 3)) {
      console.log(`         - ${e.file}: ${e.detail}`);
    }
  }

  console.log(`\nformat (${softFormat}, informational):`);
  for (const [k, n] of rules.filter(([k]) => isFormat(k))) {
    console.log(`  INFO ${String(n).padStart(4)}  ${k}  (${pct(n, summary.experts)}) -- not part of this library's persona format`);
  }

  console.log(`\nverdict: ${STRICT ? (summary.hard + softFixable ? "FAIL" : "OK") : "report-only (pass --strict to gate CI)"}`);
}

if (STRICT && summary.hard + softFixable > 0) process.exit(1);
process.exit(0);
