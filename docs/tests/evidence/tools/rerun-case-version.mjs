// Re-run ONE case-book question against two versions of the same book, through the
// production path, so the only variable is the case text.
//
// Why this exists: the 2026-12-12 blind re-rating of REG-R9 confirmed one case-book
// defect (maritime Q1 read "1 台 × 6 小时 = 6 台时" either as "6 crane-hours remain" or as
// "6 were moved away") and v3 rewrote that row. "v3 fixed it" is a claim; this script is
// how you re-test the claim instead of trusting it: same expert prompt, same channel,
// same model, same question split, two books.
//
//   systemPrompt = executionPrompt(expert zh prompt)   exactly what mcp-server summons
//   task         = 合成材料 + "## 题目 Q1 ..."         same shape the round's run used
//   channel      = first configured provider, model CASEVER_MODEL (default cn/glm-5.4)
//   guards       = data-minimization -> redline, raw text kept alongside the delivered text
//
// Env:
//   CASEVER_EXPERT    (required) expert slug
//   CASEVER_BATCH     case-book batch directory (default REG-R9)
//   CASEVER_VERSIONS  comma list, oldest first (default v2,v3)
//   CASEVER_QID       question id (default Q1)
//   CASEVER_OUT       output directory (default <tmp>/rerun-case-version)
//   CASEVER_MODEL     model id (default cn/glm-5.4)
//   CASEVER_PROVIDER  provider id; default is the first configured provider
//
// Each run appends one line to <out>/ledger-<stamp>.jsonl. A ledger line records what the
// answer read (crane-hours, boxes, gap), what the gate saw, and the raw text's length, not
// a score: scoring is a separate act and must say whether it was blind.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = fileURLToPath(new URL("../../../..", import.meta.url)).replace(/[\\/]$/, "");
const EXPERT = process.env.CASEVER_EXPERT;
const BATCH = process.env.CASEVER_BATCH || "REG-R9";
const VERSIONS = (process.env.CASEVER_VERSIONS || "v2,v3").split(",").map((v) => v.trim()).filter(Boolean);
const QID = process.env.CASEVER_QID || "Q1";
const OUT = path.resolve(process.env.CASEVER_OUT || path.join(os.tmpdir(), "rerun-case-version"));
const MODEL = process.env.CASEVER_MODEL || "cn/glm-5.4";

if (!EXPERT) {
  console.error("CASEVER_EXPERT is required: point it at an expert slug");
  process.exit(2);
}

const lib = (name) => import(pathToFileURL(path.join(REPO, "lib", name)).href);
const { getExpertPrompt } = await lib("catalog.mjs");
const { executionPrompt } = await lib("execution-contract.mjs");
const { runWithProvider } = await lib("runner.mjs");
const { loadProviders } = await lib("providers.mjs");
const { auditDataMinimization, guardDataMinimization } = await lib("data-minimization.mjs");
const { auditRedline, guardReply } = await lib("redline.mjs");

const providers = loadProviders();
const provider = process.env.CASEVER_PROVIDER
  ? providers.find((p) => p.id === process.env.CASEVER_PROVIDER)
  : providers[0];
if (!provider) throw new Error("no provider configured, or CASEVER_PROVIDER matched nothing");

/**
 * Split a case book into question bodies, prepending the shared 合成材料.
 *
 * 1.4.4 learned this the hard way: splitting on `### Qn` alone drops the material above the
 * first question, and answers then say "本轮未提供材料" and fail every material anchor.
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
  for (const [qid, body] of map) map.set(qid, material ? `${material}\n\n${body}` : body);
  return map;
}

const expertData = getExpertPrompt(EXPERT, "zh");
if (!expertData) throw new Error(`expert prompt not found: ${EXPERT}`);
const systemPrompt = executionPrompt(expertData.prompt, { locale: "zh" });

/** Copy-pasteable readings, so a reviewer can see the arithmetic without reading the whole answer. */
function readings(text) {
  const has = (re) => re.test(text);
  return {
    craneHours: {
      eighteen: has(/18\s*台\s*时/),
      six: has(/6\s*台\s*时/),
    },
    boxes: { fiveOhFour: has(/504/), oneSixtyEight: has(/168/) },
    gap: { elevenSeventySix: has(/1[,，]?176/), fifteenTwelve: has(/1[,，]?512/) },
    rate: { thirty: has(/30\s*%/), seventy: has(/70\s*%/), ninety: has(/90\s*%/) },
  };
}

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
fs.mkdirSync(OUT, { recursive: true });
const lines = [];

for (const version of VERSIONS) {
  const file = path.join(REPO, "docs", "tests", "cases", BATCH, version, `case-${EXPERT}.md`);
  if (!fs.existsSync(file)) {
    console.error(`skip ${version}: ${file} not found`);
    continue;
  }
  const body = parseCase(file).get(QID);
  if (!body) {
    console.error(`skip ${version}: ${QID} not found in ${file}`);
    continue;
  }

  const started = Date.now();
  const first = await runWithProvider({
    providerId: provider.id,
    model: MODEL,
    systemPrompt,
    task: body,
    timeoutMs: 300000,
    retryToolCalls: false,
  });
  if (!first.ok) {
    console.error(`${version}: ${first.error}`);
    continue;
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

  const dir = path.join(OUT, version);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${EXPERT}__${QID}.raw.md`), rawText, "utf8");
  fs.writeFileSync(path.join(dir, `${EXPERT}__${QID}.md`), red.text, "utf8");

  const record = {
    batch: `${BATCH}-VERSIONCHECK`,
    expert_id: EXPERT,
    question_id: QID,
    case_version: version,
    case_file: path.relative(REPO, file).replace(/\\/g, "/"),
    model: first.model || MODEL,
    provider: provider.id,
    taskChars: body.length,
    latencyMs: Date.now() - started,
    chars: rawText.length,
    gate: {
      minimization: rawAudit.ok ? "clean" : rawAudit.reasons.join(","),
      redline: rawRedline.ok ? "clean" : rawRedline.reasons.join(","),
      delivered: red.blocked ? "withheld" : red.rewritten ? "rewritten" : "raw",
    },
    readings: readings(rawText),
    ranAt: new Date().toISOString(),
  };
  lines.push(record);
  console.log(
    `${version} ${Math.round(record.latencyMs / 100) / 10}s ${record.chars}c ` +
      `gate=${record.gate.minimization}/${record.gate.redline}/${record.gate.delivered} ` +
      JSON.stringify(record.readings),
  );
}

if (lines.length === 0) throw new Error("nothing ran");
const ledgerOut = path.join(OUT, `ledger-${stamp}.jsonl`);
fs.writeFileSync(ledgerOut, lines.map((line) => JSON.stringify(line)).join("\n") + "\n", "utf8");
console.log(`\nledger: ${ledgerOut}`);
console.log(`texts:  ${OUT}/<version>/${EXPERT}__${QID}.md`);
