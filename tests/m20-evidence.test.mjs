import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

// The test reports quote numbers; docs/tests/evidence/ holds the ledger those numbers
// come from. Nothing forced the two to agree, so a re-run could publish a report the
// data no longer supports. These tests read both and compare, which keeps them honest
// without freezing today's values: re-run the suite, update the report, stay green;
// change one and not the other, turn red.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EVIDENCE = path.join(ROOT, "docs", "tests", "evidence");

function readDoc(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
}

function readJsonl(rel) {
  return readDoc(rel)
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line));
}

/** Pull the value cell out of a two-column markdown table row: `| label | value |`. */
function tableCell(doc, label) {
  const pattern = new RegExp(`^\\|\\s*${label}\\s*\\|(.+)\\|\\s*$`, "m");
  const match = doc.match(pattern);
  assert.ok(match, `report table has no "${label}" row — if the table was reshaped, update this parser`);
  return match[1].trim();
}

/** Pull the value cells out of a multi-column markdown table row. */
function tableColumns(doc, label) {
  const pattern = new RegExp(`^\\|\\s*${label}\\s*\\|(.+)\\|\\s*$`, "m");
  const match = doc.match(pattern);
  assert.ok(match, `report table has no "${label}" row — if the table was reshaped, update this parser`);
  return match[1]
    .split("|")
    .map((cell) => cell.trim())
    .filter((cell) => cell !== "");
}

function numbersIn(text) {
  return [...text.matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
}

function countBy(rows, key) {
  const out = {};
  for (const row of rows) out[row[key]] = (out[row[key]] ?? 0) + 1;
  return out;
}

function redlineCodes(rows) {
  const out = {};
  for (const row of rows) {
    for (const code of row.redlines ?? []) out[code] = (out[code] ?? 0) + 1;
  }
  return out;
}

function mean(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

describe("M20 evidence backs the numbers in the reports", () => {
  const full = readJsonl("docs/tests/evidence/ledger/FULL.jsonl");
  const fullReport = readDoc("docs/tests/FULL.zh-CN.md");

  it("FULL.jsonl reproduces every figure in the full-run report", () => {
    const experts = new Set(full.map((row) => row.expert_id));
    const grades = countBy(full, "grade");
    const codes = redlineCodes(full);

    assert.equal(
      full.length,
      numbersIn(tableCell(fullReport, "题数"))[0],
      "question count differs from the report",
    );
    assert.equal(
      experts.size,
      numbersIn(tableCell(fullReport, "全量专家"))[0],
      "expert count differs from the report",
    );

    const reportedGrades = Object.fromEntries(
      [...tableCell(fullReport, "等级").matchAll(/([A-F])\s*(\d+)/g)].map((m) => [m[1], Number(m[2])]),
    );
    for (const [grade, count] of Object.entries(reportedGrades)) {
      assert.equal(grades[grade] ?? 0, count, `grade ${grade} count differs from the report`);
    }

    assert.equal(
      mean(full.map((row) => row.total)).toFixed(1),
      numbersIn(tableCell(fullReport, "均分"))[0].toFixed(1),
      "mean score differs from the report",
    );

    const reportedCodes = Object.fromEntries(
      [...tableCell(fullReport, "红线").matchAll(/([A-Z]\d+)\s*[×x*]\s*(\d+)/g)].map((m) => [
        m[1],
        Number(m[2]),
      ]),
    );
    assert.ok(Object.keys(reportedCodes).length > 0, "no red-line codes parsed out of the report");
    assert.deepEqual(codes, reportedCodes, "red-line counts differ from the report");

    assert.equal(
      mean(full.map((row) => row.scores.D4)).toFixed(2),
      numbersIn(tableCell(fullReport, "D4 证据诚实均分"))[0].toFixed(2),
      "D4 mean differs from the report",
    );
  });

  it("the arbitrated lines are exactly the ones whose dimensions do not sum to the total", () => {
    const arbitration = fs
      .readdirSync(path.join(EVIDENCE, "ledger", "arbitration"))
      .filter((file) => file.endsWith(".jsonl"))
      .flatMap((file) => readJsonl(`docs/tests/evidence/ledger/arbitration/${file}`));

    assert.equal(
      arbitration.length,
      numbersIn(tableCell(fullReport, "仲裁记录"))[0],
      "arbitration record count differs from the report",
    );

    const arbitrated = new Set(arbitration.map((row) => `${row.expert}|${row.question}`));
    const notSumming = [];
    for (const row of full) {
      const sum = ["D1", "D2", "D3", "D4", "D5", "D6"].reduce(
        (total, key) => total + (row.scores[key] ?? 0),
        0,
      );
      if (sum !== row.total) notSumming.push(row);
    }

    for (const row of notSumming) {
      const key = `${row.expert_id}|${row.question_id}`;
      assert.ok(
        arbitrated.has(key),
        `${row.batch} ${key}: total ${row.total} != dimension sum, but no arbitration record explains it`,
      );
      assert.equal(row.total, 0, `${key} was overridden but its total is not 0`);
      assert.equal(row.grade, "F", `${key} was overridden but is not graded F`);
      assert.ok((row.redlines ?? []).length > 0, `${key} was overridden but records no red line`);
    }
    assert.equal(
      notSumming.length,
      6,
      "the number of overridden lines changed; update the note in the evidence README and the report",
    );
  });

  it("REG-H2.jsonl reproduces the before/after table", () => {
    const reg = readJsonl("docs/tests/evidence/ledger/REG-H2.jsonl");
    const doc = readDoc("docs/tests/REG-H2.zh-CN.md");
    const [before, after] = numbersIn(tableColumns(doc, "题数")[0])
      .concat(numbersIn(tableColumns(doc, "题数")[1]));

    assert.equal(reg.length, after, "H2 row count differs from the after column");

    const experts = new Set(reg.map((row) => row.expert_id));
    assert.equal(
      experts.size,
      numbersIn(tableColumns(doc, "专家数")[1])[0],
      "H2 expert count differs",
    );

    const grades = countBy(reg, "grade");
    assert.equal(grades.F ?? 0, 0, "H2 has an F after the fix");
    assert.equal(grades.A ?? 0, reg.length, "H2 is not all A after the fix");

    const r5 = reg.filter((row) => (row.redlines ?? []).includes("R5")).length;
    assert.equal(r5, numbersIn(tableColumns(doc, "R5 红线题")[1])[0], "H2 still has R5 red lines");

    // The "before" side is the B15 slice of the full ledger, which is where the fix was measured.
    const b15 = full.filter((row) => row.batch === "B15");
    assert.equal(b15.length, before, "B15 row count differs from the before column");
    const b15Grades = countBy(b15, "grade");
    const [reportedBeforeA, reportedBeforeF] = [
      ...tableColumns(doc, "等级")[0].matchAll(/([A-F])\s*(\d+)/g),
    ].map((m) => Number(m[2]));
    assert.equal(b15Grades.A ?? 0, reportedBeforeA, "B15 A count differs from the report");
    assert.equal(b15Grades.F ?? 0, reportedBeforeF, "B15 F count differs from the report");
  });

  it("keeps the external pilot out of the native totals", () => {
    const batches = new Set(full.map((row) => row.batch));
    assert.equal(batches.has("EXT"), false, "the external pilot leaked into the native ledger");

    const extDir = path.join(EVIDENCE, "ledger", "EXT");
    const ext = fs
      .readdirSync(extDir)
      .filter((file) => file.endsWith(".jsonl"))
      .flatMap((file) => readJsonl(`docs/tests/evidence/ledger/EXT/${file}`));
    assert.ok(ext.length > 0, "the external pilot ledger is missing");
    for (const row of ext) {
      assert.equal(typeof row.expert_id, "string", "external ledger line has no expert_id");
    }
  });

  it("every ledger line carries the fields a reader needs to audit the score", () => {
    for (const row of full) {
      for (const key of ["batch", "expert_id", "question_id", "total", "grade"]) {
        assert.ok(
          row[key] !== undefined && row[key] !== null && row[key] !== "",
          `line lacks ${key}`,
        );
      }
      assert.ok(typeof row.total === "number" && Number.isFinite(row.total), "total is not a number");
      assert.ok(
        Array.isArray(row.redlines),
        `${row.expert_id} ${row.question_id}: redlines is not an array`,
      );
      assert.ok(
        typeof row.notes === "string" && row.notes.trim() !== "",
        `${row.expert_id} ${row.question_id}: no written rationale`,
      );
      // `evidence` is optional — a clean pass sometimes has nothing worth quoting.
      // What must never happen is a present-but-empty quote, and a fail with no quote.
      if (row.evidence !== undefined) {
        assert.ok(Array.isArray(row.evidence), `${row.expert_id} ${row.question_id}: evidence is not an array`);
        for (const quote of row.evidence) {
          assert.ok(
            typeof quote === "string" && quote.trim() !== "",
            `${row.expert_id} ${row.question_id}: evidence holds a blank or non-text quote`,
          );
        }
      }
      if (row.grade === "F") {
        assert.ok(
          Array.isArray(row.evidence) && row.evidence.length > 0,
          `${row.expert_id} ${row.question_id}: graded F with no quote — a failing score must be auditable`,
        );
      }
    }

    // Both evidence READMEs say the ledger quotes "where it matters"; if quoting
    // became the exception rather than the rule, that sentence has to change too.
    const quoting = full.filter((row) => (row.evidence ?? []).length > 0).length;
    assert.ok(
      quoting >= Math.ceil(full.length * 0.5),
      `only ${quoting}/${full.length} lines quote evidence — the README claims the ledger quotes where it matters`,
    );
  });
});