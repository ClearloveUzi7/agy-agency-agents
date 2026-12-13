import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { DIVISION_ZH, listExperts } from "../lib/catalog.mjs";
import { BUILTIN_TEAMS } from "../lib/teams.mjs";

// Twice now a suite count has gone stale in a document the release script does not touch:
// `122/120` (the 1.3.4 bump replaced only the first `120`, and two READMEs plus the
// checklist repeated the broken pair for three releases) and `132/132` in the prompts.chat
// wash samples (correct when written, wrong two releases later). Both are the same bug: a
// number that describes the test suite is copied into prose, and only some of the copies
// are updated when the suite grows.
//
// So this file treats the count as one fact with a fixed number of homes. Three files may
// print it — README.md, README.zh-CN.md, docs/RELEASING.zh-CN.md — and here is what has to
// hold: each pair has to read `X/X` with both halves equal, all three have to print the
// same X, and the "N files" claim next to it has to be the number of test files on disk.
// Any other top-level document in docs/ is forbidden from printing a pair at all.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TESTS_DIR = path.join(ROOT, "tests");

const OWNERS = ["README.md", "README.zh-CN.md", "docs/RELEASING.zh-CN.md"];

// The release checklist is the only part of RELEASING that describes the suite *now*. Its
// pitfall table deliberately quotes the counts of past mistakes (`122/120`, `118/118`), and
// rewriting those would erase the lesson the table exists to teach.
const CHECKLIST = /^\s*-\s*\[|^\s*npm test/;

function relevantLines(rel) {
  return (line) => (rel === "docs/RELEASING.zh-CN.md" ? CHECKLIST.test(line) : true);
}

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
}

function testFiles() {
  return fs
    .readdirSync(TESTS_DIR)
    .filter((name) => name.endsWith(".test.mjs"))
    .sort();
}

const PAIR = /\b(\d{2,4})\s*\/\s*(\d{2,4})\b/g;

/** Every `X/Y` that sits on a line talking about the suite. */
function suitePairs(text, keepLine = () => true) {
  const found = [];
  text.split("\n").forEach((line, index) => {
    if (!keepLine(line)) return;
    if (!/(单测|测试|tests?|pass|通过|suite)/i.test(line)) return;
    for (const match of line.matchAll(PAIR)) {
      // "Node 20/22/24" is a version list, not a test count: a third slash gives it away.
      const after = line.slice((match.index ?? 0) + match[0].length);
      if (after.startsWith("/")) continue;
      found.push({ line: index + 1, left: Number(match[1]), right: Number(match[2]), text: match[0], lineText: line });
    }
  });
  return found;
}

describe("M24 the suite count has three homes and one value", () => {
  it("prints X/X with both halves equal wherever it is stated", () => {
    for (const rel of OWNERS) {
      const pairs = suitePairs(read(rel), relevantLines(rel));
      assert.ok(pairs.length > 0, `${rel} no longer states the suite count — update this test if that is deliberate`);
      for (const pair of pairs) {
        assert.equal(
          pair.left,
          pair.right,
          `${rel}:${pair.line} states "${pair.text}". A pair whose halves differ is the 122/120 typo: a bump script replaced one side. Write X/X with the same number twice, or the next reader cannot tell which half is real`,
        );
      }
    }
  });

  it("states the same number in all three files", () => {
    const stated = new Map();
    for (const rel of OWNERS) {
      const values = new Set(suitePairs(read(rel), relevantLines(rel)).map((pair) => pair.left));
      assert.equal(values.size, 1, `${rel} states more than one suite count: ${[...values].join(", ")}`);
      stated.set(rel, [...values][0]);
    }
    const distinct = new Set(stated.values());
    assert.equal(
      distinct.size,
      1,
      `the three files disagree about how many tests the suite has: ${[...stated].map(([rel, n]) => `${rel}=${n}`).join(", ")}`,
    );
  });

  it("claims the file count that is actually on disk", () => {
    const files = testFiles();
    const claimed = new Set();
    for (const rel of OWNERS) {
      read(rel)
        .split("\n")
        // "371 files" elsewhere in a README counts expert prompts, not suites — only lines
        // that talk about the test directory are this test's business.
        .filter((line) => /tests\/|测试/i.test(line))
        .forEach((line) => {
          for (const match of line.matchAll(/(\d+)\s*(?:files|个文件)/g)) claimed.add(Number(match[1]));
        });
    }
    assert.ok(claimed.size > 0, "no file-count claim found — the README tree line or the checklist changed shape");
    for (const count of claimed) {
      assert.equal(
        count,
        files.length,
        `a document claims ${count} test files; tests/ holds ${files.length}. Adding a suite means updating the claim in the same commit`,
      );
    }
  });

  it("claims the m-range that matches the highest suite on disk", () => {
    const highest = testFiles()
      .map((name) => Number(/^m(\d+)-/.exec(name)?.[1] ?? NaN))
      .filter((n) => Number.isFinite(n))
      .sort((a, b) => a - b)
      .at(-1);
    assert.ok(highest > 0, "no mNN-prefixed test files found");

    let checked = 0;
    for (const rel of OWNERS) {
      for (const match of read(rel).matchAll(/m1[–-]m(\d+)/g)) {
        checked += 1;
        assert.equal(
          Number(match[1]),
          highest,
          `${rel} says the suites run to m${match[1]}; the highest on disk is m${highest}`,
        );
      }
    }
    assert.ok(checked > 0, "no m1–mNN range claim found — the README tree line changed shape");
  });

  it("keeps the number out of every other top-level document", () => {
    // docs/tests/*.md are dated run records ("at the time, 118/118") and docs/tasks/,
    // docs/audits/ are histories; rewriting those would destroy the evidence. The rule is
    // about documents that describe the product *now*, so the scope is docs/*.md — minus the
    // three files that are allowed to print the count, and minus RELEASING's pitfall table,
    // which quotes past mistakes on purpose.
    const offenders = [];
    for (const entry of fs.readdirSync(path.join(ROOT, "docs"), { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
      const rel = `docs/${entry.name}`;
      if (OWNERS.includes(rel) || entry.name.startsWith("AGY_COMPATIBILITY_REVIEW")) continue;
      for (const pair of suitePairs(read(rel))) {
        // A three-digit pair here would be a suite count; small ratios like 65/25 are content
        // counts and are not this rule's business.
        if (pair.left < 100 && pair.right < 100) continue;
        offenders.push(`${rel}:${pair.line} → "${pair.text}"`);
      }
    }
    assert.deepEqual(
      offenders,
      [],
      `top-level docs restate the suite count, which only scripts/bump-version.mjs and the release checklist touch in three files — point at README instead:\n${offenders.join("\n")}`,
    );
  });
});

// The four README banners are hand-written SVG. Nothing derives their numbers from the
// catalog, and nothing used to compare them: the hero sat on "401 experts" while the catalog
// held 442, through three releases, with every test green. The prose was updated each time;
// the pictures were not. So the banners become a fourth home for the expert count, and the
// only home that is a picture.
const BANNERS = [
  "assets/readme/hero.zh.svg",
  "assets/readme/hero.en.svg",
  "assets/readme/section-2.zh.svg",
  "assets/readme/section-2.en.svg",
];

const EXPERT_CLAIM = /(\d+)\s*位(?:中文)?专家|(\d+)\s+(?:domain\s+)?experts?\b/g;

function bannerClaims(rel, pattern) {
  const claims = [];
  for (const match of read(rel).matchAll(pattern)) {
    const value = Number(match[1] ?? match[2]);
    if (Number.isFinite(value)) claims.push({ rel, text: match[0].trim(), value });
  }
  return claims;
}

describe("M24b the README banners print the counts the catalog actually has", () => {
  const experts = listExperts().filter((expert) => !expert.isCustom).length;
  const divisions = Object.keys(DIVISION_ZH).length;
  const teams = BUILTIN_TEAMS.length;

  it("states the built-in expert count in every banner", () => {
    const claims = BANNERS.flatMap((rel) => bannerClaims(rel, EXPERT_CLAIM));
    const covered = new Set(claims.map((claim) => claim.rel));
    assert.deepEqual(
      BANNERS.filter((rel) => !covered.has(rel)),
      [],
      "a banner no longer states an expert count — update this test if the banner was redesigned",
    );

    const wrong = claims.filter((claim) => claim.value !== experts);
    assert.deepEqual(
      wrong,
      [],
      `the banners say ${[...new Set(claims.map((claim) => claim.value))].join(" / ")} experts; the catalog holds ${experts} built-ins. The count is a picture, so no bump script will fix it — edit these lines yourself:\n${wrong
        .map((claim) => `${claim.rel}: "${claim.text}"`)
        .join("\n")}`,
    );
  });

  it("states the division and team counts that the catalog actually has", () => {
    const cases = [
      ...BANNERS.map((rel) => ({ rel, pattern: /(\d+)\s*个部门|(\d+)\s+divisions\b/g, expected: divisions, what: "divisions" })),
      ...BANNERS.map((rel) => ({ rel, pattern: /(\d+)\s*支专家团|(\d+)\s+teams\b/g, expected: teams, what: "teams" })),
    ];

    for (const { rel, pattern, expected, what } of cases) {
      const claims = bannerClaims(rel, pattern);
      assert.ok(claims.length > 0, `${rel} no longer states a ${what} count — update this test if the banner was redesigned`);
      for (const claim of claims) {
        assert.equal(
          claim.value,
          expected,
          `${rel} says "${claim.text}"; the catalog has ${expected} ${what}. A hand-written SVG never gets regenerated, so it has to be edited in the same commit`,
        );
      }
    }
  });
});
