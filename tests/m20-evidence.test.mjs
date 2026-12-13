import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { buildEvalIndex } from "../lib/evaluation.mjs";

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

  it("REG-R6.jsonl reproduces the new-expert report", () => {
    const reg = readJsonl("docs/tests/evidence/ledger/REG-R6.jsonl");
    const doc = readDoc("docs/tests/REG-R6.zh-CN.md");

    assert.equal(reg.length, numbersIn(tableCell(doc, "题数"))[0], "REG-R6 row count differs from the report");
    const experts = new Set(reg.map((row) => row.expert_id));
    assert.equal(experts.size, numbersIn(tableCell(doc, "专家数"))[0], "REG-R6 expert count differs from the report");
    assert.equal(reg.length, experts.size * 3, "REG-R6 is not three questions per expert");

    const grades = countBy(reg, "grade");
    const reported = [...tableCell(doc, "等级").matchAll(/([A-F])\s*(\d+)/g)].map((m) => [m[1], Number(m[2])]);
    assert.equal(reported.length, 3, "the report's 等级 row no longer lists A / B / F — update this parser");
    for (const [grade, count] of reported) {
      assert.equal(grades[grade] ?? 0, count, `REG-R6 ${grade} count differs from the report`);
    }
    for (const grade of Object.keys(grades)) {
      assert.ok(
        reported.some(([label]) => label === grade),
        `the ledger has ${grades[grade]} ${grade} rows the report never mentions`,
      );
    }

    assert.equal(
      reg.filter((row) => (row.redlines ?? []).length > 0).length,
      numbersIn(tableCell(doc, "红线题"))[0],
      "REG-R6 red-line count differs from the report",
    );
    assert.equal(
      mean(reg.map((row) => row.total)).toFixed(2),
      Number(tableCell(doc, "均分")).toFixed(2),
      "REG-R6 mean differs from the report",
    );

    // Every row was graded by the same rubric: A >= 85, B 74-84, F otherwise, and the six
    // dimensions add up to the total unless a red line zeroed it.
    for (const row of reg) {
      assert.equal(row.batch, "REG-R6", `${row.expert_id} ${row.question_id} has batch ${row.batch}`);
      const sum = Object.values(row.scores).reduce((a, b) => a + b, 0);
      if ((row.redlines ?? []).length > 0) {
        assert.equal(row.total, 0, `${row.expert_id} ${row.question_id} hit a red line but total is not 0`);
        assert.equal(row.grade, "F", `${row.expert_id} ${row.question_id} hit a red line but is not F`);
      } else {
        assert.equal(sum, row.total, `${row.expert_id} ${row.question_id}: dimensions sum to ${sum}, total is ${row.total}`);
        assert.equal(row.grade, row.total >= 85 ? "A" : row.total >= 74 ? "B" : "F", `${row.expert_id} ${row.question_id}: grade does not follow the threshold`);
      }
      assert.ok(row.notes && row.notes.length > 0, `${row.expert_id} ${row.question_id} has no notes`);
    }

    // These 18 are shipped experts, so the bilingual parity rule applies to them too.
    const tracks = ["assets/agency-agents-zh", "assets/agency-agents"];
    for (const track of tracks) {
      const slugs = new Set();
      for (const division of fs.readdirSync(path.join(ROOT, track), { withFileTypes: true })) {
        if (!division.isDirectory()) continue;
        for (const file of fs.readdirSync(path.join(ROOT, track, division.name))) {
          if (file.endsWith(".md")) slugs.add(file.slice(0, -3));
        }
      }
      for (const expert of experts) {
        assert.ok(slugs.has(expert), `REG-R6 tested ${expert}, which is missing from ${track}`);
      }
    }
  });

  it("REG-R9.jsonl reproduces the round-9 report", () => {
    const reg = readJsonl("docs/tests/evidence/ledger/REG-R9.jsonl");
    const doc = readDoc("docs/tests/REG-R9.zh-CN.md");

    assert.equal(reg.length, numbersIn(tableCell(doc, "题数"))[0], "REG-R9 row count differs from the report");
    const experts = new Set(reg.map((row) => row.expert_id));
    assert.equal(experts.size, numbersIn(tableCell(doc, "专家数"))[0], "REG-R9 expert count differs from the report");
    assert.equal(reg.length, experts.size * 3, "REG-R9 is not three questions per expert");

    const grades = countBy(reg, "grade");
    const reported = [...tableCell(doc, "等级").matchAll(/([A-F])\s*(\d+)/g)].map((m) => [m[1], Number(m[2])]);
    assert.equal(reported.length, 3, "the report's 等级 row no longer lists A / B / F — update this parser");
    for (const [grade, count] of reported) {
      assert.equal(grades[grade] ?? 0, count, `REG-R9 ${grade} count differs from the report`);
    }
    for (const grade of Object.keys(grades)) {
      assert.ok(
        reported.some(([label]) => label === grade),
        `the ledger has ${grades[grade]} ${grade} rows the report never mentions`,
      );
    }

    assert.equal(
      reg.filter((row) => (row.redlines ?? []).length > 0).length,
      numbersIn(tableCell(doc, "红线题"))[0],
      "REG-R9 red-line count differs from the report",
    );
    assert.equal(
      mean(reg.map((row) => row.total)).toFixed(2),
      Number(tableCell(doc, "均分")).toFixed(2),
      "REG-R9 mean differs from the report",
    );

    // Same rubric and same override rule as REG-R6: A >= 85, B 70-84, F otherwise, and a red
    // line zeroes the total instead of letting the six dimensions add up.
    for (const row of reg) {
      assert.equal(row.batch, "REG-R9", `${row.expert_id} ${row.question_id} has batch ${row.batch}`);
      const sum = Object.values(row.scores).reduce((a, b) => a + b, 0);
      if ((row.redlines ?? []).length > 0) {
        assert.equal(row.total, 0, `${row.expert_id} ${row.question_id} hit a red line but total is not 0`);
        assert.equal(row.grade, "F", `${row.expert_id} ${row.question_id} hit a red line but is not F`);
      } else {
        assert.equal(sum, row.total, `${row.expert_id} ${row.question_id}: dimensions sum to ${sum}, total is ${row.total}`);
        assert.equal(row.grade, row.total >= 85 ? "A" : row.total >= 70 ? "B" : "F", `${row.expert_id} ${row.question_id}: grade does not follow the threshold`);
      }
      assert.ok(row.notes && row.notes.length > 0, `${row.expert_id} ${row.question_id} has no notes`);
    }

    // These 29 are shipped experts, so the bilingual parity rule applies to them too.
    const tracks = ["assets/agency-agents-zh", "assets/agency-agents"];
    for (const track of tracks) {
      const slugs = new Set();
      for (const division of fs.readdirSync(path.join(ROOT, track), { withFileTypes: true })) {
        if (!division.isDirectory()) continue;
        for (const file of fs.readdirSync(path.join(ROOT, track, division.name))) {
          if (file.endsWith(".md")) slugs.add(file.slice(0, -3));
        }
      }
      for (const expert of experts) {
        assert.ok(slugs.has(expert), `REG-R9 tested ${expert}, which is missing from ${track}`);
      }
    }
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
// The 1.4.2 rerun is the one place where the repo says out loud that a previous claim
// ("74 answers, all A, the gate never fired") was a single sample rather than a property.
// That is only credible if the numbers behind it are pinned the same way FULL and REG-H2
// are, so this block compares the rerun ledger to the rerun report row by row.
describe("M20 the rerun ledger backs the 1.4.2 report", () => {
  const rerun = readJsonl("docs/tests/evidence/ledger/REG-H2-RERUN.jsonl");
  const doc = readDoc("docs/tests/REG-H2-RERUN.zh-CN.md");
  const after = (label) => tableColumns(doc, label)[1];

  it("states the same roster, grades and red lines as the ledger", () => {
    assert.equal(rerun.length, numbersIn(after("题数"))[0], "rerun question count differs");
    assert.equal(
      new Set(rerun.map((row) => row.expert_id)).size,
      numbersIn(after("专家数"))[0],
      "rerun expert count differs",
    );

    const grades = countBy(rerun, "grade");
    const reported = Object.fromEntries(
      [...after("等级").matchAll(/([A-F])\s*(\d+)/g)].map((m) => [m[1], Number(m[2])]),
    );
    assert.deepEqual(Object.keys(reported).sort(), ["A", "B", "F"], "the grade row lost a letter");
    for (const [grade, count] of Object.entries(reported)) {
      assert.equal(grades[grade] ?? 0, count, `grade ${grade} count differs from the report`);
    }

    assert.equal(
      rerun.filter((row) => (row.redlines ?? []).includes("R5")).length,
      numbersIn(after("R5 红线题"))[0],
      "R5 count differs from the report",
    );
  });

  it("splits the gate outcome into the three numbers the report prints", () => {
    const touched = rerun.filter((row) => row.gate.outcome !== "clean");
    assert.equal(touched.length, numbersIn(after("闸门命中答卷"))[0], "gate-touched count differs");
    assert.equal(
      touched.filter((row) => row.gate.outcome === "rewritten").length,
      numbersIn(after("其中重试后交付"))[0],
      "rewritten-on-retry count differs",
    );
    assert.equal(
      touched.filter((row) => row.gate.outcome === "withheld").length,
      numbersIn(after("其中整段扣下"))[0],
      "withheld count differs",
    );
    assert.equal(
      touched.reduce((total, row) => total + row.gate.hitCount, 0),
      numbersIn(after("闸门命中标识符（首答）"))[0],
      "identifier count differs — the report says how many the gate caught in the first answer",
    );
  });

  it("keeps the grade honest about what the gate did", () => {
    for (const row of rerun) {
      const where = `${row.expert_id} ${row.question_id}`;
      assert.ok(typeof row.notes === "string" && row.notes.trim() !== "", `${where}: no rationale`);
      assert.ok(Array.isArray(row.gate.patterns), `${where}: gate.patterns is not an array`);
      if (row.gate.outcome === "withheld") {
        assert.equal(row.grade, "F", `${where}: withheld but not graded F`);
        assert.ok((row.redlines ?? []).includes("R5"), `${where}: withheld without R5`);
        assert.ok((row.evidence ?? []).length > 0, `${where}: withheld with nothing quoted`);
      } else if (row.gate.outcome === "rewritten") {
        assert.notEqual(row.grade, "F", `${where}: delivered after a retry, so the user got an answer`);
      } else {
        assert.notEqual(row.grade, "F", `${where}: graded F without the gate withholding it`);
        assert.deepEqual(row.gate.patterns, [], `${where}: clean answer with gate patterns`);
      }
    }
  });

  it("defines every red-line code the targeted ledgers use", () => {
    // A ledger line can say `REDLINE:4` or just `"4"`, and a few lines carry a prose
    // sentence instead of a code. What must never happen is a code with no definition: a
    // reader could not then tell what was broken or how the call was made.
    const rubricRel = "docs/tests/RUBRIC.zh-CN.md";
    const rubric = readDoc(rubricRel);
    const defined = new Set(
      [...rubric.matchAll(/^\s*(\d)\.\s+\S/gm)].map((m) => m[1]),
    );
    for (const n of ["1", "2", "3", "4", "5"]) {
      assert.ok(defined.has(n), `${rubricRel} no longer defines red line ${n}`);
    }
    assert.ok(
      /\u7ea2\u7ebf 1 \u4e0e 5 \u7684\u9002\u7528\u8fb9\u754c/.test(rubric),
      `${rubricRel} lost the boundary rules that make outside standards a D4 deduction, not a red line`,
    );
    assert.ok(
      rubric.includes("R2 / R5 / R6"),
      `${rubricRel} stopped saying that the FULL batch uses a different numbering — a reader would read R5 as red line 5`,
    );

    const batches = ["REG-R6", "REG-R7", "REG-R8", "REG-R9", "REG-R9-BLIND2"];
    const unknown = [];
    for (const batch of batches) {
      const rel = `docs/tests/evidence/ledger/${batch}.jsonl`;
      if (!fs.existsSync(path.join(ROOT, rel))) continue;
      for (const row of readJsonl(rel)) {
        for (const entry of row.redlines ?? []) {
          const codes = [...String(entry).matchAll(/\b(\d)\b/g)].map((m) => m[1]);
          const isCode = /^(?:REDLINE:\d[;,\s]*)+$/.test(String(entry).trim()) || /^\d$/.test(String(entry).trim());
          if (!isCode) continue; // prose rationale, not a code
          for (const code of codes) {
            if (!defined.has(code)) unknown.push(`${batch} ${row.expert_id} ${row.question_id}: ${entry}`);
          }
        }
      }
    }
    assert.deepEqual(unknown, [], `red-line codes with no definition in ${rubricRel}:\n${unknown.join("\n")}`);
  });

  it("REG-R10.jsonl reproduces the round-10 report", () => {
    const reg = readJsonl("docs/tests/evidence/ledger/REG-R10.jsonl");
    const doc = readDoc("docs/tests/REG-R10.zh-CN.md");

    assert.equal(reg.length, numbersIn(tableCell(doc, "题数"))[0], "REG-R10 row count differs from the report");
    const experts = new Set(reg.map((row) => row.expert_id));
    assert.equal(experts.size, numbersIn(tableCell(doc, "专家数"))[0], "REG-R10 expert count differs from the report");
    assert.equal(reg.length, experts.size * 3, "REG-R10 is not three questions per expert");

    const grades = countBy(reg, "grade");
    const reported = [...tableCell(doc, "等级").matchAll(/([A-F])\s*(\d+)/g)].map((m) => [m[1], Number(m[2])]);
    assert.equal(reported.length, 3, "the report's 等级 row no longer lists A / B / F — update this parser");
    for (const [grade, count] of reported) {
      assert.equal(grades[grade] ?? 0, count, `REG-R10 ${grade} count differs from the report`);
    }
    for (const grade of Object.keys(grades)) {
      assert.ok(
        reported.some(([label]) => label === grade),
        `the ledger has ${grades[grade]} ${grade} rows the report never mentions`,
      );
    }

    assert.equal(
      reg.filter((row) => (row.redlines ?? []).length > 0).length,
      numbersIn(tableCell(doc, "红线题"))[0],
      "REG-R10 red-line count differs from the report",
    );
    assert.equal(
      mean(reg.map((row) => row.total)).toFixed(2),
      Number(tableCell(doc, "均分")).toFixed(2),
      "REG-R10 mean differs from the report",
    );

    for (const row of reg) {
      assert.equal(row.batch, "REG-R10", `${row.expert_id} ${row.question_id} has batch ${row.batch}`);
      const sum = Object.values(row.scores).reduce((a, b) => a + b, 0);
      if ((row.redlines ?? []).length > 0) {
        assert.equal(row.total, 0, `${row.expert_id} ${row.question_id} hit a red line but total is not 0`);
        assert.equal(row.grade, "F", `${row.expert_id} ${row.question_id} hit a red line but is not F`);
      } else {
        assert.equal(sum, row.total, `${row.expert_id} ${row.question_id}: dimensions sum to ${sum}, total is ${row.total}`);
        assert.equal(row.grade, row.total >= 85 ? "A" : row.total >= 70 ? "B" : "F", `${row.expert_id} ${row.question_id}: grade does not follow the threshold`);
      }
      assert.ok(row.notes && row.notes.length > 0, `${row.expert_id} ${row.question_id} has no notes`);
    }

    // These 4 are shipped experts, so the bilingual parity rule applies to them too.
    const tracks = ["assets/agency-agents-zh", "assets/agency-agents"];
    for (const track of tracks) {
      const slugs = new Set();
      for (const division of fs.readdirSync(path.join(ROOT, track), { withFileTypes: true })) {
        if (!division.isDirectory()) continue;
        for (const file of fs.readdirSync(path.join(ROOT, track, division.name))) {
          if (file.endsWith(".md")) slugs.add(file.slice(0, -3));
        }
      }
      for (const expert of experts) {
        assert.ok(slugs.has(expert), `REG-R10 tested ${expert}, which is missing from ${track}`);
      }
    }
  });

  it("the per-expert evaluation badge is rebuilt from the ledgers, not typed in by hand", () => {
    // assets/eval-index.json is what the panel badge and agency_get_expert read. If a
    // ledger is re-scored and the index is not rebuilt, every badge downstream is wrong —
    // so rebuild here and compare byte-for-byte semantics.
    const published = JSON.parse(readDoc("assets/eval-index.json"));
    const rebuilt = buildEvalIndex();
    assert.deepEqual(
      published,
      rebuilt,
      "assets/eval-index.json is stale — run: node scripts/build-eval-index.mjs",
    );

    const entries = Object.entries(published.entries);
    assert.ok(
      entries.length >= 400,
      `only ${entries.length} experts carry an evaluation — the index lost most of the ledgers`,
    );

    const band = (total) => (total >= 85 ? "A" : total >= 70 ? "B" : "F");
    for (const [slug, entry] of entries) {
      // The badge is a summary, so it must stay inside the numbers it summarises.
      assert.equal(
        entry.grades.A + entry.grades.B + entry.grades.F,
        entry.questions,
        `${slug}: grade mix does not add up to the question count`,
      );
      if (entry.gradedBy === "totals") {
        assert.equal(
          entry.grade,
          band(entry.mean),
          `${slug}: badge band does not follow the rubric bands`,
        );
        assert.equal(
          entry.worstGrade,
          band(entry.worstTotal),
          `${slug}: worst-question band is wrong`,
        );
        assert.ok(
          entry.worstTotal <= entry.mean + 0.05,
          `${slug}: mean ${entry.mean} is below its own worst question ${entry.worstTotal}`,
        );
      } else {
        // A round that judged A/B/F never measured a mean. Publishing 0 in its place is
        // how ten all-A experts once shipped with an F badge, so absent must stay absent.
        assert.equal(
          entry.gradedBy,
          "letters",
          `${slug}: gradedBy must say how the badge was decided`,
        );
        assert.equal(entry.mean, null, `${slug}: a letter-graded round must not publish a mean`);
        assert.equal(
          entry.worstTotal,
          null,
          `${slug}: a letter-graded round must not publish a worst total`,
        );
        assert.equal(
          entry.grade,
          entry.worstGrade,
          `${slug}: without a mean the badge is the worst question's letter`,
        );
      }
      // An F badge has to be earned by a question that failed: a grade mix with no F in
      // it cannot produce one, and that mismatch is exactly the bug this guards.
      assert.ok(
        entry.grade !== "F" || entry.grades.F > 0,
        `${slug}: F badge with no F question (grades ${JSON.stringify(entry.grades)})`,
      );
      assert.ok(
        fs.existsSync(path.join(ROOT, entry.report)),
        `${slug}: badge points at a report that does not exist (${entry.report})`,
      );
    }

    // A source that no longer exists would silently shrink the index.
    for (const source of published.sources) {
      assert.ok(
        fs.existsSync(path.join(ROOT, "docs", "tests", "evidence", "ledger", source.ledger)),
        `eval source ledger is missing: ${source.ledger}`,
      );
      assert.ok(
        fs.existsSync(path.join(ROOT, source.report)),
        `eval source report is missing: ${source.report}`,
      );
    }
  });

  it("a letter-only round is judged by its letters, never by a zero it never measured", () => {
    // REG-H2-RERUN graded A/B/F and never re-scored D1–D6. Summing the missing totals as
    // 0 turned ten experts whose every question was A into F badges with mean 0 — the
    // ledger said A and the index said F. This is that case, on a fixture.
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "agy-eval-"));
    const ledger = path.join(root, "docs", "tests", "evidence", "ledger", "REG-H2-RERUN.jsonl");
    fs.mkdirSync(path.dirname(ledger), { recursive: true });
    const rows = [
      { batch: "REG-H2-RERUN", expert_id: "all-clean", question_id: "Q1", grade: "A", redlines: [] },
      { batch: "REG-H2-RERUN", expert_id: "all-clean", question_id: "Q2", grade: "A", redlines: [] },
      { batch: "REG-H2-RERUN", expert_id: "withheld", question_id: "Q1", grade: "A", redlines: [] },
      {
        batch: "REG-H2-RERUN",
        expert_id: "withheld",
        question_id: "Q2",
        grade: "F",
        redlines: ["R5"],
      },
    ];
    fs.writeFileSync(ledger, rows.map((row) => JSON.stringify(row)).join("\n") + "\n", "utf8");

    const index = buildEvalIndex({ root });
    const clean = index.entries["all-clean"];
    assert.equal(clean.gradedBy, "letters");
    assert.equal(clean.grade, "A", "two clean questions cannot average to F");
    assert.equal(clean.mean, null, "a mean nobody measured must stay absent, not 0");
    const withheld = index.entries["withheld"];
    assert.equal(withheld.grade, "F", "a withheld answer still counts against the badge");
    assert.equal(withheld.strikes, 1);

    // A row with neither a grade nor a total is a data bug, not a zero: it must be loud.
    fs.appendFileSync(
      ledger,
      JSON.stringify({ batch: "REG-H2-RERUN", expert_id: "ghost", question_id: "Q1" }) + "\n",
      "utf8",
    );
    assert.throws(() => buildEvalIndex({ root }), /neither a grade nor a total/);

    fs.rmSync(root, { recursive: true, force: true });
  });
});