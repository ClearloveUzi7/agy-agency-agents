import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

// docs/PROMPT-WASH-*.md describe experts that came out of the prompts.chat evaluation.
// Two of them are quoted in full as "samples". When those two shipped, the samples became
// a second copy of the same prompt — and the header still said they were not in the
// catalog. Both halves of that were false, and nothing noticed for three releases.
//
// These tests tie the wash documents to the catalog: the quoted sample must be the shipped
// file, the experts the plan calls shipped must exist in both language tracks, and the
// experts the plan calls proposals must not have quietly shipped.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SAMPLES = "docs/PROMPT-WASH-SAMPLES.zh-CN.md";
const PLAN = "docs/PROMPT-WASH-PLAN.zh-CN.md";

function readDoc(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
}

/** Every `<division>/<slug>.md` under a track, keyed by slug. */
function trackSlugs(track) {
  const slugs = new Map();
  for (const division of fs.readdirSync(path.join(ROOT, track), { withFileTypes: true })) {
    if (!division.isDirectory()) continue;
    for (const file of fs.readdirSync(path.join(ROOT, track, division.name))) {
      if (file.endsWith(".md")) slugs.set(file.slice(0, -3), `${track}/${division.name}/${file}`);
    }
  }
  return slugs;
}

const zh = trackSlugs("assets/agency-agents-zh");
const en = trackSlugs("assets/agency-agents");

/** The full-quote blocks in the samples doc, each with the slug its heading names. */
function quotedSamples() {
  const text = readDoc(SAMPLES);
  const out = [];
  // A "## 样张…`slug`…" heading followed by a ```markdown fence. Splitting on headings
  // does not work: the quoted prompt contains its own "##" headings.
  for (const match of text.matchAll(/## [^\n]*`([a-z][a-z0-9-]*)`[^\n]*\n[\s\S]*?```markdown\n([\s\S]*?)```/g)) {
    out.push({ slug: match[1], body: match[2].trim() });
  }
  return out;
}

/** Slugs the plan lists in §2 (the "directly washable" tables). */
function plannedSlugs() {
  const text = readDoc(PLAN);
  const start = text.indexOf("## 2.");
  const end = text.indexOf("## 3.");
  assert.ok(start !== -1 && end > start, "the plan no longer has a §2 / §3 boundary — update this parser");
  const section = text.slice(start, end);
  const slugs = [];
  for (const line of section.split("\n")) {
    const row = /^\|\s*`([a-z][a-z0-9-]*)`\s*\|/.exec(line);
    if (row) slugs.push(row[1]);
  }
  return slugs;
}

describe("M22 the wash documents describe what actually shipped", () => {
  it("quotes the shipped prompt verbatim, not an older draft", () => {
    const samples = quotedSamples();
    assert.ok(samples.length >= 2, `found ${samples.length} quoted samples — the parser or the doc changed shape`);

    for (const sample of samples) {
      const shipped = zh.get(sample.slug);
      assert.ok(shipped, `${sample.slug} is quoted as a sample but is not in assets/agency-agents-zh`);
      const body = fs.readFileSync(path.join(ROOT, shipped), "utf8").replace(/\r\n/g, "\n").trim();
      assert.equal(
        sample.body,
        body,
        `${sample.slug}: the sample body differs from ${shipped} — the doc is a second copy of the prompt, keep it identical or drop the quote`,
      );
    }
  });

  it("has no half-shipped expert: the same slug exists in both language tracks", () => {
    for (const slug of quotedSamples().map((sample) => sample.slug)) {
      assert.ok(zh.has(slug), `${slug} missing from assets/agency-agents-zh`);
      assert.ok(en.has(slug), `${slug} missing from assets/agency-agents — m8/m16 expect bilingual parity`);
    }
  });

  it("counts the same candidates the plan claims, with 7 of them shipped", () => {
    const planned = plannedSlugs();
    const text = readDoc(PLAN);
    const headline = /## 2\. 直接可洗：建议新增（(\d+) 条）/.exec(text);
    const summary = /\|\s*\*\*直接可洗\*\*.*?\|\s*(\d+)\s*\|/.exec(text);
    assert.ok(headline, "the §2 heading no longer states a count — update this parser");
    assert.ok(summary, "the summary table no longer states a count — update this parser");

    // The doc states the number twice and the tables list the rows. All three must agree.
    assert.equal(Number(headline[1]), planned.length, `§2 heading says ${headline[1]}, table lists ${planned.length}`);
    assert.equal(Number(summary[1]), planned.length, `summary says ${summary[1]}, table lists ${planned.length}`);

    const shipped = planned.filter((slugName) => zh.has(slugName));
    assert.equal(
      shipped.length,
      7,
      `7 of the candidates have shipped (batch 1 plus the three engineering roles added in this release); found ${shipped.length}: ${shipped.join(", ") || "none"}`,
    );

    for (const proposal of planned.filter((slugName) => !zh.has(slugName))) {
      assert.equal(
        en.has(proposal),
        false,
        `${proposal} shipped in the English track while §2 still lists it as a proposal`,
      );
    }
  });

  it("keeps the plan's baseline numbers true", async () => {
    const text = readDoc(PLAN);
    const experts = new Set(zh.keys());
    assert.ok(text.includes(`${experts.size} 位专家`), `the plan's baseline no longer matches ${experts.size} experts`);

    const divisions = new Set(
      fs
        .readdirSync(path.join(ROOT, "assets/agency-agents-zh"), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name),
    );
    assert.ok(text.includes(`${divisions.size} 个部门`), `the plan's division count no longer matches ${divisions.size}`);

    // Teams live in lib/teams.mjs; count them the way the plugin does, not by grepping.
    const { BUILTIN_TEAMS } = await import("../lib/teams.mjs");
    assert.ok(text.includes(`${BUILTIN_TEAMS.length} 支专家团`), `the plan's team count no longer matches ${BUILTIN_TEAMS.length}`);
  });
});
