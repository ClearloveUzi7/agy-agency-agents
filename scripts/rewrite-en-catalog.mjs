#!/usr/bin/env node
/**
 * 把英文目录里的上游快照，重写成与中文修订版同内容的英文正文。
 *
 * 用法：
 *   node scripts/rewrite-en-catalog.mjs --limit 3 --concurrency 2 --dry
 *   node scripts/rewrite-en-catalog.mjs --slug engineering-iot-fleet-engineer
 *   node scripts/rewrite-en-catalog.mjs --all --concurrency 4
 *
 * 前置：
 *   - 插件里已配置至少一个 openai 协议渠道（面板 → 模型与 API Key），
 *     或显式传 --provider <id> / 环境变量 AGENCY_REWRITE_PROVIDER。
 *   - 只改正文：英文 frontmatter（name/description/emoji/color/vibe）原样保留。
 *
 * 产出：
 *   - 覆盖 assets/agency-agents/<rel> 的正文；
 *   - 台账 docs/audits/expert-specialization/en-rewrite-2026-12-05.json。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runWithProvider, mapPool } from "../lib/runner.mjs";
import { loadProviders } from "../lib/providers.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const LEDGER_DIR = path.join(ROOT, "docs", "audits", "expert-specialization");
const ZH_ROOT = path.join(ROOT, "assets", "agency-agents-zh");
const EN_ROOT = path.join(ROOT, "assets", "agency-agents");
const OUT_LEDGER = path.join(LEDGER_DIR, "en-rewrite-2026-12-05.json");

const args = process.argv.slice(2);
const opt = (name, fallback = null) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const flag = (name) => args.includes(name);
const LIMIT = Number(opt("--limit", "0")) || 0;
const CONCURRENCY = Math.max(1, Number(opt("--concurrency", "2")) || 2);
const ONLY_SLUG = opt("--slug", null);
const ONLY_SLUGS = ONLY_SLUG
  ? ONLY_SLUG.split(",").map((s) => s.trim()).filter(Boolean)
  : null;
const DRY = flag("--dry");
const TIMEOUT_MS = Number(opt("--timeout", "240000")) || 240000;
const CJK_MAX = Number(opt("--cjk-max", "0.01")) || 0.01;
const DUMP_FAIL = opt("--dump-fail", null);

const MERGED = {
  "marketing/marketing-bilibili-strategist.md": "marketing/marketing-bilibili-content-strategist.md",
  "marketing/marketing-xiaohongshu-specialist.md": "marketing/marketing-xiaohongshu-operator.md",
  "marketing/marketing-wechat-official-account.md": "marketing/marketing-wechat-operator.md"
};

const SYSTEM_PROMPT = [
  "You are a technical translator for a prompt library used by an AI coding agent.",
  "Translate the Chinese expert prompt into natural, precise English.",
  "",
  "Hard rules:",
  "1. Preserve the structure exactly: same number of `##` and `###` headings, same order, same tables, same code blocks.",
  "2. Do not add, remove, merge or reorder sections. Do not add an introduction or a conclusion.",
  "3. Keep identifiers, file paths, command names, product names, code and inline code unchanged.",
  "4. Keep the literal token NOT RUN as NOT RUN (never translate it).",
  "5. Keep placeholders such as ___, <slug>, [value] unchanged.",
  "6. Do not soften or strengthen claims. If the Chinese says a number is an example or an assumption, the English must say so.",
  "7. Output only the translated Markdown body. No preamble, no explanation, no surrounding code fence.",
  "8. Never mention Claude Code, Cursor, TodoWrite, CLAUDE.md or .claude/ anywhere in the output.",
  "9. Write the body in English. Chinese is only allowed inside quoted example strings."
].join("\n");

function readText(fp) {
  return fs.readFileSync(fp, "utf8").replace(/\r\n/g, "\n");
}

function splitFrontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return null;
  return { frontmatter: m[0].replace(/\n?$/, "\n"), body: text.slice(m[0].length) };
}

function h2Count(text) {
  return text.split("\n").filter((l) => /^##\s/.test(l)).length;
}

function cjkRatio(text) {
  let n = 0;
  for (const ch of text) if (/[\u4e00-\u9fff]/.test(ch)) n += 1;
  return text.length ? n / text.length : 0;
}

const PREAMBLE = /^(here is|here's|sure[,!]|certainly|below is|translation:)/i;
const CLIENT_RESIDUE = /TodoWrite|CLAUDE\.md|Claude Code|Cursor IDE|Cursor editor|Cursor app|Cursor users?|Cursor's/;

function cleanOutput(text) {
  let t = text.trim();
  const fence = t.match(/^```(?:markdown|md)?\n([\s\S]*?)\n```$/);
  if (fence) t = fence[1].trim();
  const lines = t.split("\n");
  while (lines.length && PREAMBLE.test(lines[0].trim())) lines.shift();
  while (lines.length && lines[0].trim() === "") lines.shift();
  return lines.join("\n").trim();
}

function collectTargets() {
  const files = fs
    .readdirSync(LEDGER_DIR)
    .filter((f) => /^[a-z-]+-\d+\.json$/.test(f))
    .sort();
  const seen = new Set();
  const seenTarget = new Set();
  const out = [];
  for (const f of files) {
    let arr;
    try {
      arr = JSON.parse(fs.readFileSync(path.join(LEDGER_DIR, f), "utf8"));
    } catch {
      continue;
    }
    for (const item of Array.isArray(arr) ? arr : []) {
      if (item.status === "added") continue;
      const rel = String(item.path || "").replace(/^assets\/agency-agents-zh\//, "");
      if (!rel || seen.has(rel)) continue;
      seen.add(rel);
      const target = MERGED[rel] || rel;
      if (seenTarget.has(target)) continue;
      seenTarget.add(target);
      out.push(target);
    }
  }
  return out.sort();
}

function pickProvider() {
  const explicit = opt("--provider", process.env.AGENCY_REWRITE_PROVIDER || null);
  const providers = loadProviders();
  if (explicit) {
    const hit = providers.find((p) => p.id === explicit);
    if (!hit) throw new Error(`Provider not found: ${explicit}`);
    return hit;
  }
  const usable = providers.filter((p) => p.enabled && p.protocol === "openai" && p.model);
  if (!usable.length) throw new Error("No enabled openai-protocol provider with a model.");
  return usable[0];
}

async function translateOne(provider, rel, attempt = 1) {
  const zhPath = path.join(ZH_ROOT, rel);
  const enPath = path.join(EN_ROOT, rel);
  if (!fs.existsSync(zhPath)) return { rel, status: "skipped", error: "zh missing" };
  if (!fs.existsSync(enPath)) return { rel, status: "skipped", error: "en missing" };
  const zh = splitFrontmatter(readText(zhPath));
  const en = splitFrontmatter(readText(enPath));
  if (!zh || !en) return { rel, status: "skipped", error: "frontmatter missing" };

  const zhHeadings = zh.body
    .split("\n")
    .filter((l) => /^##\s/.test(l))
    .map((l) => l.trim());
  const task = [
    "Translate the following expert prompt body from Chinese to English.",
    "Return only the translated Markdown body.",
    `The source has exactly ${zhHeadings.length} "##" headings. Keep the same count, same order, same level:`,
    ...zhHeadings.map((h) => `- ${h}`),
    "",
    "----- BEGIN CHINESE BODY -----",
    zh.body.trim(),
    "----- END CHINESE BODY -----"
  ].join("\n");

  const result = await runWithProvider({
    providerId: provider.id,
    model: provider.model,
    systemPrompt: SYSTEM_PROMPT,
    task,
    timeoutMs: TIMEOUT_MS,
    retryToolCalls: false
  });

  if (!result.ok) {
    return { rel, status: "failed", attempts: attempt, error: result.error || "provider error" };
  }

  const body = cleanOutput(result.text || "");
  const zhH2 = h2Count(zh.body);
  const enH2 = h2Count(body);
  const ratio = cjkRatio(body);
  const problems = [];
  if (body.length < 400) problems.push(`too short (${body.length})`);
  if (enH2 !== zhH2) problems.push(`heading mismatch zh=${zhH2} en=${enH2}`);
  if (ratio > CJK_MAX) problems.push(`CJK ratio ${(ratio * 100).toFixed(2)}%`);
  if (zh.body.includes("NOT RUN") && !body.includes("NOT RUN")) problems.push("lost NOT RUN");
  if (CLIENT_RESIDUE.test(body)) problems.push("client residue");

  if (problems.length) {
    if (DUMP_FAIL) {
      fs.mkdirSync(DUMP_FAIL, { recursive: true });
      fs.writeFileSync(
        path.join(DUMP_FAIL, `${rel.replace(/[\\/]/g, "_")}.attempt${attempt}.md`),
        result.text || "",
        "utf8",
      );
    }
    if (attempt < 3) return translateOne(provider, rel, attempt + 1);
    return { rel, status: "failed", attempts: attempt, error: problems.join("; ") };
  }

  const next = `${en.frontmatter}\n${body}\n`;
  if (!DRY) fs.writeFileSync(enPath, next, "utf8");
  return {
    rel,
    status: DRY ? "dry-ok" : "rewritten",
    attempts: attempt,
    zhChars: zh.body.length,
    enChars: body.length,
    h2: enH2,
    cjk: Number(ratio.toFixed(4)),
    latencyMs: result.latencyMs
  };
}

const provider = pickProvider();
let targets = collectTargets();
if (ONLY_SLUGS) targets = targets.filter((r) => ONLY_SLUGS.includes(path.basename(r, ".md")));

// 断点续跑：台账里已重写过的跳过（--force 可重做）。
if (!flag("--force")) {
  const already = new Set();
  if (fs.existsSync(OUT_LEDGER)) {
    try {
      const prev = JSON.parse(fs.readFileSync(OUT_LEDGER, "utf8"));
      for (const f of prev.files || []) if (f.status === "rewritten") already.add(f.rel);
    } catch {}
  }
  if (already.size) {
    targets = targets.filter((r) => !already.has(r));
    console.log(`resume: skipping ${already.size} already rewritten`);
  }
}
if (LIMIT > 0) targets = targets.slice(0, LIMIT);

console.log(
  JSON.stringify({
    provider: provider.name,
    model: provider.model,
    targets: targets.length,
    concurrency: CONCURRENCY,
    dry: DRY
  })
);

const startedAt = Date.now();
const done = [];
function writeLedger() {
  if (DRY) return;
  let previous = [];
  if (fs.existsSync(OUT_LEDGER)) {
    try {
      previous = JSON.parse(fs.readFileSync(OUT_LEDGER, "utf8")).files || [];
    } catch {
      previous = [];
    }
  }
  const byRel = new Map(previous.map((f) => [f.rel, f]));
  for (const f of done) byRel.set(f.rel, f);
  const merged = [...byRel.values()].sort((a, b) => a.rel.localeCompare(b.rel));
  const summary = {
    date: "2026-12-05",
    provider: { id: provider.id, name: provider.name, model: provider.model },
    totals: {
      targets: merged.length,
      runTargets: targets.length,
      recorded: merged.length,
      rewritten: merged.filter((r) => r.status === "rewritten").length,
      failed: merged.filter((r) => r.status === "failed").length,
      skipped: merged.filter((r) => r.status === "skipped").length,
      ms: Date.now() - startedAt
    },
    files: merged
  };
  fs.writeFileSync(OUT_LEDGER, JSON.stringify(summary, null, 2) + "\n", "utf8");
}

const results = await mapPool(targets, CONCURRENCY, async (rel) => {
  const r = await translateOne(provider, rel);
  console.log(`${r.status.padEnd(9)} ${rel}${r.error ? " :: " + r.error : ""}`);
  done.push(r);
  if (done.length % 5 === 0) writeLedger();
  return r;
});
writeLedger();

const summary = {
  date: "2026-12-05",
  provider: { id: provider.id, name: provider.name, model: provider.model },
  dry: DRY,
  totals: {
    targets: targets.length,
    rewritten: results.filter((r) => r.status === "rewritten" || r.status === "dry-ok").length,
    failed: results.filter((r) => r.status === "failed").length,
    skipped: results.filter((r) => r.status === "skipped").length,
    ms: Date.now() - startedAt
  },
  files: results
};
console.log(JSON.stringify(summary.totals));
