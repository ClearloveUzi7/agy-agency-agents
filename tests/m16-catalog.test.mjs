import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { BUILTIN_TEAMS } from "../lib/teams.mjs";
import { listExperts } from "../lib/catalog.mjs";
import {
  ROUNDS,
  TEAM_ORIGIN,
  buildData,
  buildDocuments,
  loadAddedSlugs,
  oneLine
} from "../scripts/build-catalog.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Generated documents are built with LF. Git on Windows checks files out with CRLF under
// `core.autocrlf=true`, so compare on normalized text; otherwise a clean clone fails here
// while the machine that generated the files passes.
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

/** Rows of the README division table: left division/total/added, right division/total/added. */
function readDivisionTable(text) {
  const rows = [];
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(
      /^\| `([a-z-]+)`[^|]*\| (\d+) \| (\d+) \| `([a-z-]+)`[^|]*\| (\d+) \| (\d+) \|\s*$/
    );
    if (m) {
      rows.push(
        { id: m[1], total: Number(m[2]), added: Number(m[3]) },
        { id: m[4], total: Number(m[5]), added: Number(m[6]) }
      );
    }
  }
  return rows;
}

/** slug list per team from the README member table (`| `team-id` | … `slug` … |`). */
function readTeamMembers(text) {
  const members = new Map();
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\| `([a-z-]+)` \| (.+) \|$/);
    if (!m || !BUILTIN_TEAMS.some((t) => t.id === m[1])) continue;
    members.set(m[1], [...m[2].matchAll(/`([a-z0-9-]+)`/g)].map((x) => x[1]));
  }
  return members;
}

describe("M16 Expert catalog document and README roster", () => {
  const data = buildData();

  it("splits the 442 built-ins into 328 original and 114 added experts", () => {
    assert.equal(listExperts().filter((e) => !e.isCustom).length, data.totals.experts);
    assert.equal(data.totals.experts, 442);
    assert.equal(data.totals.original, 328);
    assert.equal(data.totals.added, 114);
    assert.equal(data.totals.original + data.totals.added, data.totals.experts);
    assert.equal(data.divisions.length, 22);
    assert.equal(data.divisions.reduce((n, d) => n + d.total, 0), data.totals.experts);
    assert.equal(data.divisions.reduce((n, d) => n + d.added, 0), data.totals.added);
  });

  it("takes the added set from the nine ledgers (12 + 26 + 1 + 4 + 3 + 15 + 12 + 12 + 29, no overlap)", () => {
    const added = loadAddedSlugs();
    assert.equal(added.size, 114);
    for (const round of ROUNDS) {
      const inRound = [...added.values()].filter((x) => x.round === round.id);
      const expected = { r1: 12, r2: 26, r3: 1, r4: 4, r5: 3, r6: 15, r7: 12, r8: 12, r9: 29 }[round.id];
      assert.equal(inRound.length, expected, round.id);
      assert.ok(inRound.every((x) => x.file === round.file));
    }
    for (const slug of added.keys()) {
      assert.ok(fs.existsSync(path.join(ROOT, "assets/agency-agents-zh")), "zh catalog present");
      assert.ok(!data.experts.find((e) => e.slug === slug)?.isCustom, `${slug} is a built-in`);
    }
  });

  it("names the origin of all seven teams and keeps every member in the catalog", () => {
    assert.deepEqual(Object.keys(TEAM_ORIGIN).sort(), BUILTIN_TEAMS.map((t) => t.id).sort());
    assert.equal(data.totals.teamsKept, 4);
    assert.equal(data.totals.teamsReshaped, 1);
    assert.equal(data.totals.teamsNew, 2);
    for (const team of data.teams) {
      assert.ok(team.members.length >= 3, `${team.id} has at least three members`);
      for (const m of team.members) {
        assert.equal(m.expert.isCustom, false, `${m.slug} is built-in`);
      }
      if (team.origin.kind === "new") {
        assert.equal(team.dshMembers.length, 0);
      } else {
        assert.equal(team.dshMembers.length, 3, `${team.id}: DSH teams had three members`);
        assert.ok(team.sharedWithDsh.length >= 1, `${team.id} keeps at least one DSH member`);
      }
    }
  });

  it("keeps both roster documents identical to what the catalog generates", () => {
    const docs = buildDocuments();
    for (const [rel, text] of Object.entries(docs)) {
      assert.equal(read(rel), text, `${rel} is stale: run npm run docs:catalog`);
    }
  });

  it("lists every built-in expert once per roster document", () => {
    for (const rel of ["docs/EXPERT_CATALOG.zh-CN.md", "docs/EXPERT_CATALOG.md"]) {
      const text = read(rel);
      const expertList = text.split(/^## /m).slice(0, 2).join("## "); // title + by-division part, before the teams
      for (const e of data.experts) {
        const hits = expertList.split(`\`${e.slug}\``).length - 1;
        assert.equal(hits, 1, `${rel}: ${e.slug} appears exactly once`);
      }
    }
  });

  it("keeps the one-line descriptions on one line and bounded", () => {
    for (const locale of ["zh", "en"]) {
      for (const e of data.experts) {
        const line = oneLine(locale === "zh" ? e.description : e.descriptionEn, locale);
        assert.ok(line.length > 0 && !/[\r\n|]/.test(line), `${e.slug} (${locale})`);
        assert.ok(line.length <= 151, `${e.slug} (${locale}) is ${line.length} chars`);
      }
    }
  });

  for (const [rel, original, added] of [
    ["README.zh-CN.md", "328", "114"],
    ["README.md", "328", "114"]
  ]) {
    it(`keeps the division table and team members in ${rel} in step with the catalog`, () => {
      const text = read(rel);
      const rows = readDivisionTable(text);
      assert.equal(rows.length, 22, `${rel}: division table has 22 divisions`);
      for (const row of rows) {
        const d = data.divisions.find((x) => x.id === row.id);
        assert.ok(d, `${rel}: ${row.id} is a real division`);
        assert.equal(row.total, d.total, `${rel}: ${row.id} total`);
        assert.equal(row.added, d.added, `${rel}: ${row.id} added`);
      }
      assert.ok(text.includes(original) && text.includes(added), `${rel}: states ${original} original / ${added} added`);
      const members = readTeamMembers(text);
      assert.equal(members.size, 7, `${rel}: member table has seven teams`);
      for (const team of BUILTIN_TEAMS) {
        assert.deepEqual(
          [...members.get(team.id)].sort(),
          team.members.map((m) => m.slug).sort(),
          `${rel}: members of ${team.id}`
        );
      }
      assert.ok(text.includes("docs/EXPERT_CATALOG"), `${rel} links the roster`);
    });
  }
});
