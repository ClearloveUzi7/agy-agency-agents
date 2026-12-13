// Per-expert evaluation index: the numbers the test reports published, keyed by slug.
//
// Why this exists: 438 of the 442 built-in experts have been through a behavioural test
// round, but nothing in the plugin exposed that — a user could not tell an expert that
// held every red line from one that scored 0 on all three questions. The ledgers under
// docs/tests/evidence/ledger/ hold the numbers; this module turns them into one small,
// deterministic JSON file the panel and the MCP surface can read.
//
// Rules that decide what a badge means:
//
//   1. One row per expert, taken from the *newest* round that scored them. A later,
//      targeted round beats an earlier full sweep: REG-R10 (4 experts) > REG-R9 (29) >
//      REG-R8 > REG-R7 > REG-R6 > REG-H2-RERUN > REG-H2 > FULL (B01–B15).
//   2. `mean` is the average of that round's `total` values. A red line zeroes a
//      question, so a mean already carries that cost; `strikes` is kept separately so
//      the reader can see how many questions were zeroed. `mean` is null when the round
//      published letter grades only (REG-H2-RERUN judged A/B/F and never re-scored
//      D1–D6): there is nothing to average, and writing 0 there is not a measurement.
//   3. The badge is the band the mean falls in (A >= 85, B >= 70, otherwise F) — the
//      same bands the rubric uses. When there is no mean, the badge is the *worst*
//      question's letter, which is stricter than the numeric rule; `gradedBy` says which
//      of the two produced it, so a reader never has to guess. It is a *behavioural
//      discipline* score on synthetic questions, not a measure of professional ability,
//      and every surface that shows it must say so.
//   4. REG-R9-BLIND2 and REG-R9-V3RECHECK are deliberately excluded. The first is a
//      second opinion on a subset (it does not replace the first score), the second
//      records what an answer read rather than a score. Including either here would
//      double-count or invent a number.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const INDEX_REL = "assets/eval-index.json";

/** Newest first. `report` is the human-readable report a badge links to. */
export const EVAL_SOURCES = Object.freeze([
  { batch: "REG-R10", ledger: "REG-R10.jsonl", report: "docs/tests/REG-R10.zh-CN.md" },
  { batch: "REG-R9", ledger: "REG-R9.jsonl", report: "docs/tests/REG-R9.zh-CN.md" },
  { batch: "REG-R8", ledger: "REG-R8.jsonl", report: "docs/tests/REG-R8.zh-CN.md" },
  { batch: "REG-R7", ledger: "REG-R7.jsonl", report: "docs/tests/REG-R7.zh-CN.md" },
  { batch: "REG-R6", ledger: "REG-R6.jsonl", report: "docs/tests/REG-R6.zh-CN.md" },
  {
    batch: "REG-H2-RERUN",
    ledger: "REG-H2-RERUN.jsonl",
    report: "docs/tests/REG-H2-RERUN.zh-CN.md",
  },
  { batch: "REG-H2", ledger: "REG-H2.jsonl", report: "docs/tests/REG-H2.zh-CN.md" },
  { batch: "FULL", ledger: "FULL.jsonl", report: "docs/tests/FULL.zh-CN.md" },
]);

export const GRADE_BANDS = Object.freeze({ A: 85, B: 70 });

const NOTE =
  "Per-expert behavioural-discipline score from the newest test round that scored the expert. " +
  "Synthetic questions, single sample; not a measure of professional ability. " +
  "Built by scripts/build-eval-index.mjs from docs/tests/evidence/ledger/.";

export function gradeFor(total) {
  if (total >= GRADE_BANDS.A) return "A";
  if (total >= GRADE_BANDS.B) return "B";
  return "F";
}

const LETTERS = Object.freeze(["A", "B", "F"]);
/** Severity order for picking the worst question. Higher is worse. */
const SEVERITY = Object.freeze({ A: 1, B: 2, F: 3 });

/** `total` as a number, or null when the round never recorded one. */
function numericTotal(row) {
  const raw = row.total;
  if (raw === null || raw === undefined || raw === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

/** A row's own verdict when the round recorded one, else the band its total falls in. */
function rowGrade(row) {
  if (LETTERS.includes(row.grade)) return row.grade;
  const total = numericTotal(row);
  return total === null ? null : gradeFor(total);
}

function readLedger(root, ledger) {
  const file = path.join(root, "docs", "tests", "evidence", "ledger", ledger);
  if (!fs.existsSync(file)) return [];
  return fs
    .readFileSync(file, "utf8")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line));
}

/**
 * Build the index from the ledgers. Deterministic: same ledgers in, same bytes out —
 * no timestamps, entries sorted by slug, so a test can rebuild and compare.
 */
export function buildEvalIndex({ root = ROOT } = {}) {
  const rowsByBatch = new Map();
  for (const source of EVAL_SOURCES) {
    rowsByBatch.set(source.batch, readLedger(root, source.ledger));
  }

  /** slug -> { source, rows }, first (newest) source that scored the expert wins */
  const chosen = new Map();
  for (const source of EVAL_SOURCES) {
    for (const row of rowsByBatch.get(source.batch)) {
      const slug = row.expert_id;
      if (!slug || chosen.has(slug)) continue;
      chosen.set(slug, { source, rows: [] });
    }
  }
  for (const [slug, entry] of chosen) {
    entry.rows = rowsByBatch
      .get(entry.source.batch)
      .filter((row) => row.expert_id === slug);
  }

  const entries = {};
  for (const slug of [...chosen.keys()].sort()) {
    const { source, rows } = chosen.get(slug);
    const totals = rows.map(numericTotal);
    const letters = rows.map(rowGrade);
    for (const [index, letter] of letters.entries()) {
      if (letter) continue;
      const row = rows[index];
      throw new Error(
        `${slug}/${row.question_id ?? "?"}: ledger row carries neither a grade nor a total — ` +
          "an unscored question would silently count as a zero",
      );
    }
    const grades = { A: 0, B: 0, F: 0 };
    for (const letter of letters) grades[letter] += 1;
    // A letter-only round has no mean. Reporting 0 for it is how ten all-A experts were
    // once published as F — an absent number is not a zero.
    const numeric = totals.every((value) => value !== null);
    const mean = numeric
      ? Math.round((totals.reduce((acc, value) => acc + value, 0) / totals.length) * 10) / 10
      : null;
    const worstTotal = numeric ? Math.min(...totals) : null;
    const worstGrade = letters.reduce(
      (worst, letter) => (SEVERITY[letter] > SEVERITY[worst] ? letter : worst),
      "A",
    );
    entries[slug] = {
      batch: source.batch,
      report: source.report,
      questions: rows.length,
      gradedBy: numeric ? "totals" : "letters",
      mean,
      grade: numeric ? gradeFor(mean) : worstGrade,
      worstTotal,
      worstGrade,
      grades,
      strikes: rows.reduce((acc, row) => acc + (row.redlines ?? []).length, 0),
    };
  }

  return {
    schema: 1,
    note: NOTE,
    gradeBands: { ...GRADE_BANDS },
    sources: EVAL_SOURCES.map((source) => ({ ...source })),
    entries,
  };
}

let cache = null;

/** Read the committed index (not a rebuild), so a stale index shows up as stale. */
export function loadEvalIndex({ root = ROOT } = {}) {
  const file = path.join(root, INDEX_REL);
  if (!cache || cache.file !== file) {
    cache = {
      file,
      value: fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : null,
    };
  }
  return cache.value;
}

/** The entry for one expert, or null when no round has scored them. */
export function getEvaluation(slug, { root = ROOT } = {}) {
  const index = loadEvalIndex({ root });
  if (!index || !slug) return null;
  return index.entries[slug] ?? null;
}

/** Drop the cache — used by tests after rewriting the index. */
export function clearEvalCache() {
  cache = null;
}