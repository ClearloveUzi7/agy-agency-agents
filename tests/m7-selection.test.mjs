import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import { getExpertPrompt } from "../lib/catalog.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(ROOT, "sidecars/studio/index.html"), "utf8");

describe("M7 Executable expert selection commands", () => {
  it("builds real MCP summon commands instead of plain @ mentions", () => {
    assert.match(html, /function buildExpertCommand\(expert\)/);
    assert.match(html, /return `\[专家召唤\] \$\{expert\.name\}：`/);
    assert.match(html, /const cmd = buildExpertCommand\(expert\)/);
    assert.match(html, /function buildTeamCommand\(team\)/);
    assert.match(html, /return `\[专家团召唤\] \$\{teamName\(team\)\}：`/);
    assert.match(html, /const cmd = buildTeamCommand\(team\)/);
    assert.doesNotMatch(html, /必须实际调用 agency_summon_expert/);
    assert.doesNotMatch(html, /const cmd = `@\$\{(?:expert\.name|team\.name)/);

    const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g));
    assert.ok(scripts.length > 0);
    for (const match of scripts) new vm.Script(match[1]);
  });

  it("routes panel commands through the skill and resolves the reported expert", () => {
    const skill = fs.readFileSync(path.join(ROOT, "skills/agency-agents/SKILL.md"), "utf8");
    assert.match(skill, /\[专家召唤\]/);
    assert.match(skill, /禁止其他服务器、stdio 和 `\.dsh` 旧档案/);
    assert.match(skill, /ToolName 为 `agency_summon_expert` \/ `agency_summon_team`/);
    assert.ok(skill.includes('`mode: "info"`'));
    assert.match(skill, /native_subagent/);
    assert.match(skill, /invoke_subagent/);

    const expert = getExpertPrompt("AI 数据修复工程师");
    assert.equal(expert.slug, "engineering-ai-data-remediation-engineer");
    assert.ok(expert.prompt.length > 0);
  });

  it("uses a thin scrollbar for the division strip that follows the theme", () => {
    assert.match(html, /scrollbar-color:\s*var\(--scrollbar-thumb\) transparent/);
    assert.match(html, /\.division-strip::-webkit-scrollbar\s*\{\s*height:\s*4px/);
    assert.match(html, /\.division-strip::-webkit-scrollbar-thumb\s*\{[^}]*background:\s*var\(--scrollbar-thumb\)/s);
  });
});
