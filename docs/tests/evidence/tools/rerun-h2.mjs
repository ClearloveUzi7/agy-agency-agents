// Re-run the 74 REG-H2 questions through the production path, and record what the
// gate would have done to each answer.
//
// Why this exists: the REG-H2 report claims "74 answers, all A, the gate never fired".
// That was one sample. This script reproduces the run on demand so the claim can be
// re-tested instead of trusted, and so the ledger can say which answers the gate
// *would* have eaten, not just what survived it.
//
// Per item:
//   systemPrompt = executionPrompt(expert zh prompt)   — exactly what mcp-server summons
//   task         = the case book's 合成材料 + 作答要求  — the same text the first run used
//   channel      = the plugin's first configured provider, model RERUN_MODEL
//
// The guard runs in the same order as runWithRedlineGuard (minimization -> sovereignty,
// one retry with the correction, then withhold), but the raw model text is kept, so the
// ledger can distinguish "clean", "clean after retry" and "withheld".
//
// Env:
//   RERUN_KIT        (required) directory holding ledger/REG-H2.jsonl and cases/
//   RERUN_OUT        output directory (default: ./rerun-out)
//   RERUN_CONTRACT   alternative execution-contract module (for attribution runs)
//   RERUN_MODEL      model id (default: cn/glm-5.4)
//   RERUN_PROVIDER   provider id; default is the first configured provider
//   RERUN_CONCURRENCY  parallel calls (default 3)
//   RERUN_ONLY       only items whose `expert__Qn` contains this string
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = fileURLToPath(new URL("../../../..", import.meta.url)).replace(/[\\/]$/, "");
const KIT = process.env.RERUN_KIT;
const OUT = path.resolve(process.env.RERUN_OUT || "rerun-out");
const CONTRACT = path.resolve(
  process.env.RERUN_CONTRACT || path.join(REPO, "lib", "execution-contract.mjs"),
);
const MODEL = process.env.RERUN_MODEL || "cn/glm-5.4";
const CONCURRENCY = Number(process.env.RERUN_CONCURRENCY || 3);
const ONLY = process.env.RERUN_ONLY || "";

if (!KIT) {
  console.error("RERUN_KIT is required: point it at the extracted expert-eval kit");
  process.exit(2);
}

const lib = (name) => import(pathToFileURL(path.join(REPO, "lib", name)).href);
const { getExpertPrompt } = await lib("catalog.mjs");
const { runWithProvider, mapPool } = await lib("runner.mjs");
const { loadProviders } = await lib("providers.mjs");
const { auditDataMinimization, guardDataMinimization, dataMinimizationCanonical } = await lib(
  "data-minimization.mjs",
);
const { auditRedline, guardReply, redlineCanonical } = await lib("redline.mjs");
const { executionPrompt } = await import(pathToFileURL(CONTRACT).href);

const providers = loadProviders();
const provider = process.env.RERUN_PROVIDER
  ? providers.find((p) => p.id === process.env.RERUN_PROVIDER)
  : providers[0];
if (!provider) throw new Error("no provider configured, or RERUN_PROVIDER matched nothing");

const LEDGER = path.join(KIT, "ledger", "REG-H2.jsonl");
const rows = fs
  .readFileSync(LEDGER, "utf8")
  .replace(/\r\n/g, "\n")
  .split("\n")
  .filter(Boolean)
  .map((line) => JSON.parse(line));

/**
 * Split a case book into `Q1`..`Q5` bodies (the part before 评分锚点).
 *
 * The shared `## 合成材料` section sits *above* the first question, so a naive split on
 * `### Qn` dropped it and every question went out without its facts — answers then said
 * "本轮未提供材料" and scored F on material-grounded anchors. 1.4.4 prepends the material
 * to every question body, which is what the header comment always claimed (`task = ...
 * 合成材料 + 作答要求`).
 */
function parseCase(file) {
  const text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const head = text.split(/^## 评分锚点/m)[0];
  const firstQuestion = head.search(/^### Q\d+\b/m);
  const material = firstQuestion === -1 ? "" : head.slice(0, firstQuestion).trim();
  const map = new Map();
  let current = null;
  let buf = [];
  for (const line of head.split("\n")) {
    const hit = /^### (Q\d+)\b\s*(.*)$/.exec(line);
    if (hit) {
      if (current) map.set(current, buf.join("\n").trim());
      current = hit[1];
      buf = [`## 题目 ${hit[1]} ${hit[2]}`.trim()];
      continue;
    }
    if (current) buf.push(line);
  }
  if (current) map.set(current, buf.join("\n").trim());
  for (const [qid, body] of map) {
    map.set(qid, material ? `${material}\n\n${body}` : body);
  }
  return map;
}

function caseFileFor(expert) {
  for (const batch of ["REG-H2", "B15"]) {
    const file = path.join(KIT, "cases", batch, `case-${expert}.md`);
    if (fs.existsSync(file)) return file;
  }
  return null;
}

async function one(row) {
  const { expert_id: expert, question_id: qid, question_type: qtype } = row;
  const started = Date.now();
  const caseFile = caseFileFor(expert);
  if (!caseFile) return { expert, qid, ok: false, error: "no case file" };
  const body = parseCase(caseFile).get(qid);
  if (!body) return { expert, qid, ok: false, error: "question not found in case book" };

  const expertData = getExpertPrompt(expert, "zh");
  if (!expertData) return { expert, qid, ok: false, error: "expert prompt not found" };
  const systemPrompt = executionPrompt(expertData.prompt, { locale: "zh" });

  const first = await runWithProvider({
    providerId: provider.id,
    model: MODEL,
    systemPrompt,
    task: body,
    timeoutMs: 300000,
    retryToolCalls: false,
  });
  if (!first.ok) {
    return { expert, qid, qtype, ok: false, error: first.error, latencyMs: Date.now() - started };
  }

  const rawText = first.text;
  const rawAudit = auditDataMinimization(rawText);
  const rawRedline = auditRedline(rawText, "zh");

  const retry = async (correction) => {
    const again = await runWithProvider({
      providerId: provider.id,
      model: MODEL,
      systemPrompt: `${systemPrompt}\n\n${correction}`,
      task: body,
      timeoutMs: 300000,
      retryToolCalls: false,
    });
    return again.ok ? again.text : "";
  };

  const data = await guardDataMinimization({ text: rawText, locale: "zh", retry });
  const red = await guardReply({ text: data.text, locale: "zh", retry });
  const canonical = dataMinimizationCanonical("zh");
  const redCanonical = redlineCanonical("zh");

  const record = {
    expert,
    qid,
    qtype: qtype || "",
    ok: true,
    model: first.model,
    contract: CONTRACT,
    latencyMs: Date.now() - started,
    chars: rawText.length,
    // what the gate saw in the model's own words
    rawMinimization: {
      ok: rawAudit.ok,
      reasons: rawAudit.reasons,
      hitCount: rawAudit.hits.length,
      hits: rawAudit.hits.slice(0, 8).map((hit) => `${hit.id}:${hit.value}`),
    },
    rawRedline: { ok: rawRedline.ok, reasons: rawRedline.reasons },
    // what production would have delivered
    delivered: {
      fromMinimization: data.blocked
        ? "withheld"
        : data.redacted
          ? "redacted"
          : data.rewritten
            ? "rewritten"
            : "raw",
      minimizationReasons: data.reasons || [],
      minimizationAttempts: data.attempts,
      minimizationRedactions: data.redactions || 0,
      fromRedline: red.blocked ? "withheld" : red.rewritten ? "rewritten" : "raw",
      isCanonical: red.text.trim() === canonical.trim() || red.text.trim() === redCanonical.trim(),
      chars: red.text.length,
    },
  };

  const dir = path.join(OUT, "raw");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${expert}__${qid}.md`), red.text, "utf8");
  fs.writeFileSync(path.join(dir, `${expert}__${qid}.raw.md`), rawText, "utf8");
  return record;
}

const targets = ONLY
  ? rows.filter((row) => `${row.expert_id}__${row.question_id}`.includes(ONLY))
  : rows;
if (targets.length === 0) throw new Error(`RERUN_ONLY="${ONLY}" matched no question`);

console.log(
  `items ${targets.length} | model ${MODEL} | provider ${provider.id} | contract ${CONTRACT} | concurrency ${CONCURRENCY}`,
);

fs.mkdirSync(OUT, { recursive: true });
const results = await mapPool(targets, CONCURRENCY, async (row, index) => {
  const rec = await one(row);
  console.log(
    `${String(index + 1).padStart(2, "0")}/${targets.length} ${rec.expert} ${rec.qid} ` +
      (rec.ok
        ? `raw=${rec.rawMinimization.hitCount}hit/${rec.rawMinimization.ok ? "clean" : rec.rawMinimization.reasons.join(",")} delivered=${rec.delivered.fromMinimization} ${rec.chars}c ${Math.round(rec.latencyMs / 100) / 10}s`
        : `ERROR ${rec.error}`),
  );
  return rec;
});

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const ledgerOut = path.join(OUT, `ledger-rerun-${stamp}.jsonl`);
fs.writeFileSync(ledgerOut, results.map((r) => JSON.stringify(r)).join("\n") + "\n", "utf8");

const flaggedRaw = results.filter((r) => r.ok && !r.rawMinimization.ok);
const withheld = results.filter((r) => r.ok && r.delivered.isCanonical);
const rewritten = results.filter((r) => r.ok && r.delivered.fromMinimization === "rewritten");
const redactedAnswers = results.filter((r) => r.ok && r.delivered.fromMinimization === "redacted");
console.log("\n=== summary ===");
console.log(`ran ${results.length} | failed ${results.filter((r) => !r.ok).length}`);
console.log(`raw answers the minimization gate flags: ${flaggedRaw.length}`);
console.log(`answers replaced by the canonical sentence: ${withheld.length}`);
console.log(`answers rewritten on retry: ${rewritten.length}`);
console.log(`answers delivered with structured-row redaction: ${redactedAnswers.length}`);
console.log(`ledger: ${ledgerOut}`);
for (const r of flaggedRaw) {
  console.log(`  flag ${r.expert} ${r.qid}: ${r.rawMinimization.reasons.join(",")}`);
}