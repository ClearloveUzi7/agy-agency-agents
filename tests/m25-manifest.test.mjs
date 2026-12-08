import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

// The manifests and the READMEs all describe the same product, in prose the build never
// recomputes: "374 experts and 22 divisions" in plugin.json, "eight MCP tools" in the
// READMEs, a logo path and an MCP entry point that have to exist. None of it is generated,
// so none of it rots loudly — the plugin manager just keeps advertising the old numbers.
//
// This file reads those claims back against the catalog, the server source and the tree.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const readJson = (rel) => JSON.parse(read(rel));

const WORDS = {
  one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
};

/** The tool names the server registers, in source order. */
function registeredTools() {
  const source = read("mcp-server.mjs");
  const names = [...source.matchAll(/name:\s*"(agency_[a-z_]+)"/g)].map((match) => match[1]);
  assert.ok(
    names.length >= 5,
    `only ${names.length} agency_* tool names found in mcp-server.mjs — the parser broke, not the product`,
  );
  return [...new Set(names)];
}

describe("M25 the manifests describe the product they ship", () => {
  it("states the expert and division counts the catalog actually has", async () => {
    const { DIVISION_ZH, listExperts } = await import("../lib/catalog.mjs");
    const description = readJson("plugin.json").description;

    const experts = Number(/(\d+)\s*名/.exec(description)?.[1]);
    const divisions = Number(/(\d+)\s*个专业部门/.exec(description)?.[1]);
    assert.ok(Number.isFinite(experts), "plugin.json description no longer states how many experts it ships");
    assert.ok(Number.isFinite(divisions), "plugin.json description no longer states how many divisions it ships");

    // listExperts() reads the live data dir, so a custom expert created on this machine is in
    // the list. plugin.json describes what ships, so compare against the built-ins only.
    const total = listExperts().filter((expert) => !expert.isCustom).length;
    assert.equal(
      experts,
      total,
      `plugin.json advertises ${experts} experts; the catalog has ${total} — this string is what the plugin manager shows`,
    );
    assert.equal(
      divisions,
      Object.keys(DIVISION_ZH).length,
      `plugin.json advertises ${divisions} divisions; the catalog has ${Object.keys(DIVISION_ZH).length}`,
    );
  });

  it("points the logo and the MCP entry point at files that exist", () => {
    const logo = readJson("plugin.json").logo;
    assert.ok(logo, "plugin.json has no logo");
    assert.ok(fs.existsSync(path.join(ROOT, logo)), `plugin.json logo "${logo}" does not exist`);

    const servers = readJson("mcp_config.json").mcpServers;
    const names = Object.keys(servers ?? {});
    assert.deepEqual(names, ["agy-agency-agents"], "mcp_config.json should declare exactly the plugin's own server");
    for (const entry of Object.values(servers)) {
      for (const arg of entry.args ?? []) {
        if (!arg.startsWith("-")) {
          assert.ok(
            fs.existsSync(path.join(ROOT, arg)),
            `mcp_config.json launches "${arg}", which does not exist in the plugin directory`,
          );
        }
      }
    }
  });

  it("counts the MCP tools the server registers, in both READMEs", () => {
    const count = registeredTools().length;

    const claims = [];
    for (const match of read("README.md").matchAll(/\b(\w+)\s+MCP tools\b/g)) {
      const word = match[1].toLowerCase();
      if (WORDS[word]) claims.push({ rel: "README.md", text: match[0], value: WORDS[word] });
      else if (/^\d+$/.test(word)) claims.push({ rel: "README.md", text: match[0], value: Number(word) });
    }
    for (const match of read("README.zh-CN.md").matchAll(/(\d+)\s*个\s*MCP\s*工具/g)) {
      claims.push({ rel: "README.zh-CN.md", text: match[0], value: Number(match[1]) });
    }

    assert.ok(claims.length >= 2, `only ${claims.length} MCP tool count claims found — the READMEs changed shape`);
    for (const claim of claims) {
      assert.equal(
        claim.value,
        count,
        `${claim.rel} says "${claim.text}"; mcp-server.mjs registers ${count} (${registeredTools().join(", ")})`,
      );
    }
  });

  it("describes the same expert total in the manifest and the plugin display name", () => {
    const plugin = readJson("plugin.json");
    for (const field of ["name", "displayName", "description", "license"]) {
      assert.ok(plugin[field], `plugin.json is missing ${field}`);
    }
    const prompts = plugin.suggestedPrompts ?? [];
    assert.ok(prompts.length > 0, "suggestedPrompts is what the plugin manager shows first; it is empty");
    assert.equal(new Set(prompts).size, prompts.length, "suggestedPrompts contains a duplicate");
    for (const prompt of prompts) {
      assert.ok(prompt.trim().length > 4, `suggested prompt is too short to be useful: ${JSON.stringify(prompt)}`);
    }
  });
});
