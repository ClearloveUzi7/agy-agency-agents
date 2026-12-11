import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import {
  CASES_ROOT,
  KIT_CASE_DIR,
  LEDGER_ROOT,
  listVersions,
  questionIds,
  roster,
  verifyVersion,
} from "../scripts/make-eval-kit.mjs";

// Case books used to live in local scratch: the run could not be reproduced from the repository,
// and when REG-R9 needed five anchors corrected, the text the run had actually used was already
// gone. They are committed now, one immutable directory per version, with a sha256 manifest.
//
// These tests are what makes "versioned" mean something:
//   1. every archived byte still matches its manifest;
//   2. every case book still is a question set a grader could score;
//   3. every roster row in the ledger still has a case book that asks its question;
//   4. the report names the version it scored;
//   5. the documented reproduction command builds a kit that holds together.
//
// Older batches were written to the previous template: they carry `## 评分锚点` but no
// `### 红线` section, because the red lines lived in the scoring rubric, not in the question set.
// Those manifests declare `template: "legacy"` and are checked for everything except that one
// section — the bytes are never edited to fit the newer template.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CASES = path.join(ROOT, CASES_ROOT);
const BATCHES = fs
  .readdirSync(CASES, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && listVersions(entry.name).length > 0)
  .map((entry) => entry.name)
  .sort();

const cjk = (text) => (text.match(/[\u4e00-\u9fff]/g) || []).length;
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

describe("M29 the case books are archived, versioned and reproducible", () => {
  it("finds at least one archived batch", () => {
    assert.ok(BATCHES.length >= 4, `expected the four archived batches, found ${BATCHES.join(", ") || "none"}`);
  });

  it("matches every archived file against its manifest byte for byte", () => {
    for (const batch of BATCHES) {
      for (const version of listVersions(batch)) {
        const manifest = verifyVersion(batch, version);
        assert.ok(manifest.files.length > 0, `${batch} v${version} archives no files`);
        assert.ok(
          typeof manifest.runDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(manifest.runDate),
          `${batch} v${version} records no run date`,
        );
        assert.ok(
          typeof manifest.note === "string" && manifest.note.trim() !== "",
          `${batch} v${version} records no note — a version without a reason cannot be audited`,
        );
        if (manifest.template !== undefined) {
          assert.ok(
            ["current", "legacy"].includes(manifest.template),
            `${batch} v${version} declares template ${manifest.template}; expected current or legacy`,
          );
        }
      }
    }
  });

  it("keeps every case book a question set a grader could score", () => {
    const problems = [];
    const noTrailingNewline = [];
    for (const batch of BATCHES) {
      for (const version of listVersions(batch)) {
        const manifest = verifyVersion(batch, version);
        const legacy = manifest.template === "legacy";
        for (const entry of manifest.files) {
          const rel = `${CASES_ROOT}/${batch}/v${version}/${entry.file}`;
          const raw = fs.readFileSync(path.join(ROOT, rel));
          const text = raw.toString("utf8");
          if (raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf) problems.push(`${rel}: has a UTF-8 BOM`);
          if (text.includes("\r")) problems.push(`${rel}: has CR — commit LF only`);
          if (!text.endsWith("\n")) noTrailingNewline.push(rel);
          if (!/^## 评分锚点/m.test(text)) problems.push(`${rel}: has no 评分锚点 section`);
          if (!legacy && !/^### 红线/m.test(text)) problems.push(`${rel}: has no 红线 section`);
          const questions = questionIds(text);
          if (questions.length < 3) problems.push(`${rel}: offers ${questions.length} question(s), expected at least 3`);
          const chars = cjk(text);
          if (chars < 500) problems.push(`${rel}: ${chars} Chinese characters — too thin to ground an answer`);
        }
      }
    }
    assert.deepEqual(problems, [], `case books are not usable as archived:\n${problems.join("\n")}`);

    // An archived version keeps the bytes the run used, so a missing final newline is preserved
    // rather than normalised (adding one would change the sha256 of the text that was scored).
    // REG-R7 shipped that way; anything else doing it is a new case book nobody formatted.
    const unexpected = noTrailingNewline.filter((rel) => !rel.startsWith(`${CASES_ROOT}/REG-R7/`));
    assert.deepEqual(
      unexpected,
      [],
      `these files end without a newline and are not the known REG-R7 set:\n${unexpected.join("\n")}`,
    );
  });

  it("covers every roster row: each expert has a case book and each question is asked in it", () => {
    const problems = [];
    for (const batch of BATCHES) {
      const dirRel = `${CASES_ROOT}/${batch}/v${listVersions(batch).at(-1)}`;
      const rows = roster(batch);
      if (rows.length === 0) problems.push(`${LEDGER_ROOT}/${batch}.jsonl is empty`);
      const bodies = new Map(
        fs
          .readdirSync(path.join(ROOT, dirRel))
          .filter((name) => /^case-.+\.md$/.test(name))
          .map((name) => [name.slice("case-".length, -".md".length), read(`${dirRel}/${name}`)]),
      );
      for (const row of rows) {
        const body = bodies.get(row.expert_id);
        if (body === undefined) {
          problems.push(`${batch}: ${row.expert_id} is in the ledger but has no case book in ${dirRel}`);
          continue;
        }
        if (!questionIds(body).includes(row.question_id)) {
          problems.push(`${batch}: ${row.expert_id} asks ${row.question_id}, case book has ${questionIds(body).join("/")}`);
        }
      }
      for (const slug of bodies.keys()) {
        if (!rows.some((row) => row.expert_id === slug)) {
          problems.push(`${batch}: ${slug} has a case book but no row in ${LEDGER_ROOT}/${batch}.jsonl`);
        }
      }
    }
    assert.deepEqual(problems, [], `roster and case books disagree:\n${problems.join("\n")}`);
  });

  it("names the archived version in the report that scored it", () => {
    const problems = [];
    for (const batch of BATCHES) {
      const newest = listVersions(batch).at(-1);
      const rel = `docs/tests/${batch}.zh-CN.md`;
      if (!fs.existsSync(path.join(ROOT, rel))) {
        problems.push(`${rel}: missing — a batch with case books has a report`);
        continue;
      }
      const cited = `${CASES_ROOT}/${batch}/v${newest}`;
      if (!read(rel).includes(cited)) {
        problems.push(`${rel}: never names ${cited}, so a reader cannot tell which text was scored`);
      }
    }
    assert.deepEqual(problems, [], `reports do not cite their case-book version:\n${problems.join("\n")}`);
  });

  it("builds a working kit through the documented command", () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), "agy-kit-"));
    try {
      const batch = BATCHES.includes("REG-R9") ? "REG-R9" : BATCHES.at(-1);
      execFileSync(process.execPath, [path.join(ROOT, "scripts", "make-eval-kit.mjs"), "--batch", batch, "--out", out], {
        cwd: ROOT,
        stdio: "pipe",
      });
      const cases = fs.readdirSync(path.join(out, "cases", KIT_CASE_DIR)).filter((name) => name.endsWith(".md"));
      const rows = fs
        .readFileSync(path.join(out, "ledger", "REG-H2.jsonl"), "utf8")
        .split("\n")
        .filter((line) => line.trim() !== "");
      assert.ok(cases.length > 0, "the kit has no case books");
      assert.ok(rows.length >= cases.length, "the kit's roster is smaller than its case books");
      for (const line of rows) {
        const row = JSON.parse(line);
        assert.equal(row.batch, batch, `roster row carries batch ${row.batch}`);
        assert.ok(row.expert_id && row.question_id, "roster row is missing expert_id or question_id");
      }
    } finally {
      fs.rmSync(out, { recursive: true, force: true });
    }
  });
});
