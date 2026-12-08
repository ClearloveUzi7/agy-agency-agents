import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function readJson(relPath) {
  const fullPath = path.join(ROOT, relPath);
  assert.ok(fs.existsSync(fullPath), `Missing file: ${relPath}`);
  const raw = fs.readFileSync(fullPath, "utf8");
  return JSON.parse(raw);
}

describe("M5 Plugin Manifests, Lightweight Skill, and Docs", () => {
  it("validates plugin.json required fields", () => {
    const plugin = readJson("plugin.json");
    assert.equal(plugin.name, "agy-agency-agents");
    assert.equal(plugin.displayName, "专家智能体工作台 (Agency Agents)");
    assert.equal(plugin.version, readJson("package.json").version);
    assert.equal(typeof plugin.description, "string");
    assert.ok(plugin.description.length > 10);
    assert.equal(plugin.logo, "assets/icon.svg");
    assert.ok(fs.existsSync(path.join(ROOT, plugin.logo)), "plugin.json logo target must exist");
    assert.ok(Array.isArray(plugin.suggestedPrompts) && plugin.suggestedPrompts.length >= 3);
    // Antigravity 2.39 truncates suggested_prompts to 3 and logs a warning on every plugin
    // reload (`plugins.go:439 Truncating suggested_prompts from 5 to 3`). Staying at 3 keeps
    // the manifest and the host in agreement instead of quietly losing two entries.
    assert.ok(
      plugin.suggestedPrompts.length <= 3,
      `plugin.json lists ${plugin.suggestedPrompts.length} suggestedPrompts; Antigravity keeps only the first 3`,
    );
    assert.equal(plugin.license, "Apache-2.0");
  });

  it("keeps the MCP serverInfo banner on the package version", () => {
    const { version } = readJson("package.json");
    const serverSrc = fs.readFileSync(path.join(ROOT, "mcp-server.mjs"), "utf8");
    const banner = /serverInfo:[\s\S]{0,220}?version:\s*"([\d.]+)"/.exec(serverSrc);
    assert.ok(banner, "mcp-server.mjs must declare serverInfo.version");
    assert.equal(banner[1], version, "serverInfo.version must match package.json version");
    const studioSrc = fs.readFileSync(path.join(ROOT, "sidecars/studio/server.mjs"), "utf8");
    const health = /\/api\/health[\s\S]{0,400}?version:\s*"([\d.]+)"/.exec(studioSrc);
    assert.ok(health, "sidecars/studio/server.mjs must report a version on /api/health");
    assert.equal(health[1], version, "/api/health version must match package.json version");
    const changelog = fs.readFileSync(path.join(ROOT, "CHANGELOG.md"), "utf8");
    const top = /^##\s*\[([\d.]+)\]/m.exec(changelog);
    assert.ok(top, "CHANGELOG.md must start with a versioned ## [x.y.z] section");
    assert.equal(top[1], version, "CHANGELOG top version must match package.json version");
  });

  it("validates mcp_config.json points to ./mcp-server.mjs", () => {
    const mcp = readJson("mcp_config.json");
    assert.ok(mcp.mcpServers && typeof mcp.mcpServers === "object");
    const server = mcp.mcpServers["agy-agency-agents"];
    assert.ok(server, "mcpServers['agy-agency-agents'] must exist");
    assert.equal(server.command, "node");
    assert.deepEqual(server.args, ["./mcp-server.mjs"]);
    assert.ok(fs.existsSync(path.join(ROOT, "mcp-server.mjs")));
  });

  it("keeps every MCP tool name inside the host's 64-character envelope", () => {
    // Antigravity 2.39 names tools `mcp_<plugin-dir>_<server>_<tool>` and rejects anything
    // longer than 64 characters or outside [A-Za-z0-9_-] (`mcp_client_session_instance.go:257
    // ... violates ^[a-zA-Z0-9_-]{1,64}$`). The rejection is per tool and silent in the UI: the
    // expert tools simply never appear. A stale copy of this plugin under a longer directory
    // name broke all eight at once, so the limit is pinned here rather than discovered again.
    const plugin = readJson("plugin.json");
    const mcp = readJson("mcp_config.json");
    const servers = Object.keys(mcp.mcpServers);
    assert.equal(servers.length, 1, "this test derives the prefix from a single MCP server");
    const server = servers[0];
    const source = fs.readFileSync(path.join(ROOT, "mcp-server.mjs"), "utf8");
    const tools = [...new Set([...source.matchAll(/name:\s*"(agency_[a-z_]+)"/g)].map((m) => m[1]))];
    assert.ok(tools.length >= 8, `found ${tools.length} MCP tools — the parser or the server changed shape`);

    for (const tool of tools) {
      // The host turns dots in the directory name into underscores.
      const full = `mcp_${plugin.name.replace(/\./g, "_")}_${server.replace(/\./g, "_")}_${tool}`;
      assert.match(full, /^[a-zA-Z0-9_-]{1,64}$/, `${tool}: "${full}" (${full.length} chars) is rejected by Antigravity 2.39 — shorten the tool name`);
    }
  });

  it("validates sidecars/studio/sidecar.json required fields", () => {
    const sidecar = readJson("sidecars/studio/sidecar.json");
    assert.equal(sidecar.command, "node");
    assert.deepEqual(sidecar.args, ["server.mjs"]);
    assert.equal(sidecar.has_web_ui, true);
    assert.ok(typeof sidecar.display_name === "string" && sidecar.display_name.length > 0);
    assert.ok(sidecar.ui_config && Array.isArray(sidecar.ui_config.views) && sidecar.ui_config.views.length >= 1);
    // The workbench must live in the sidebar's Plugins section, not only as an aux pane.
    // Antigravity: "SIDEBAR renders full-pane like FULL_PANE and is also listed as a tab in the
    // sidebar's Plugins section."
    assert.equal(sidecar.ui_config.views[0].entrypoint, "SIDECAR_UI_ENTRYPOINT_SIDEBAR");
    assert.equal(sidecar.ui_config.views[0].path, "/");
  // The same page must also be an aux-pane view. Antigravity's built-in pill skill only lists
  // plugins that have an AUX_PANE view in the composer's plugin menu and `sidecar://` pills,
  // and a pill toggles the aux pane. Without this view the workbench was missing from that
  // menu and its link opened whichever aux pane was shown last.
  const entrypoints = sidecar.ui_config.views.map((view) => view.entrypoint);
  assert.ok(entrypoints.includes("SIDECAR_UI_ENTRYPOINT_AUX_PANE"), "needs an AUX_PANE view for the composer plugin menu");
  for (const view of sidecar.ui_config.views) {
    assert.equal(view.path, "/", "both views serve the same page");
    assert.equal(view.title, sidecar.display_name);
  }
    assert.ok(sidecar.ui_config.views[0].title && sidecar.ui_config.views[0].title.length > 0);
  });

  it("validates skills/agency-agents/SKILL.md exists, has valid frontmatter, and is < 1000 chars", () => {
    const skillPath = path.join(ROOT, "skills", "agency-agents", "SKILL.md");
    assert.ok(fs.existsSync(skillPath), "skills/agency-agents/SKILL.md must exist");
    const content = fs.readFileSync(skillPath, "utf8");
    assert.ok(content.length < 1000, `SKILL.md length ${content.length} must be < 1000`);

    const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
    assert.ok(fmMatch, "SKILL.md must start with valid YAML frontmatter");
    const frontmatter = fmMatch[1];
    const body = fmMatch[2];
    assert.match(frontmatter, /^name:\s*agency-agents\s*$/m);
    assert.match(frontmatter, /^description:\s*.+$/m);
    assert.match(body, /agency_search_experts/);
    assert.match(body, /ask_question/);
    assert.match(body, /agency_summon_expert/);
    assert.match(body, /agency_summon_team/);
    assert.match(body, /agency_open_ui/);
  });

  it("validates LICENSE, NOTICE, README.md, README.zh-CN.md, and assets/icon.svg exist", () => {
    const requiredFiles = [
      "LICENSE",
      "NOTICE",
      "README.md",
      "README.zh-CN.md",
      "assets/icon.svg"
    ];
    for (const relPath of requiredFiles) {
      const fullPath = path.join(ROOT, relPath);
      assert.ok(fs.existsSync(fullPath), `Required file missing: ${relPath}`);
      assert.ok(fs.statSync(fullPath).size > 0, `Required file is empty: ${relPath}`);
    }

    const readmeEn = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
    const readmeZh = fs.readFileSync(path.join(ROOT, "README.zh-CN.md"), "utf8");
    for (const text of [readmeEn, readmeZh]) {
      assert.match(text, /AGENCY_CATALOG_ROOT/);
      assert.match(text, /AGY_AGENCY_DATA_DIR/);
      assert.match(text, /MichengAI\/dsh-agency-agents/);
      assert.match(text, /Apache/i);
    }
  });
});
