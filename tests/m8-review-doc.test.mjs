import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { getExpertPrompt, listExperts } from "../lib/catalog.mjs";
import { BUILTIN_TEAMS } from "../lib/teams.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOC = path.join(ROOT, "docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md");

describe("M8 AGY compatibility review document", () => {
  it("contains every built-in Chinese expert prompt, team, and skill", () => {
    assert.ok(fs.existsSync(DOC), "Run npm run docs:review first");
    const document = fs.readFileSync(DOC, "utf8").replace(/\r\n/g, "\n");
    const builtins = listExperts().filter((expert) => !expert.isCustom);
    const expertAnchors = document.match(/<a id="expert-[a-z0-9.-]+"><\/a>/g) || [];
    const teamAnchors = document.match(/<a id="team-[a-z0-9.-]+"><\/a>/g) || [];
    assert.equal(expertAnchors.length, builtins.length);
    assert.equal(teamAnchors.length, BUILTIN_TEAMS.length);

    for (const expert of builtins) {
      const full = getExpertPrompt(expert.slug, "zh");
      assert.ok(document.includes(`<a id="expert-${expert.slug}"></a>`));
      assert.ok(document.includes(full.prompt.replace(/\r\n/g, "\n")), `Missing prompt: ${expert.slug}`);
    }
    for (const team of BUILTIN_TEAMS) {
      assert.ok(document.includes(`<a id="team-${team.id}"></a>`));
      assert.ok(document.includes(team.name));
      assert.ok(document.includes(team.description));
    }

    const skill = fs.readFileSync(path.join(ROOT, "skills/agency-agents/SKILL.md"), "utf8").replace(/\r\n/g, "\n");
    assert.ok(document.includes(skill));
  });
});
