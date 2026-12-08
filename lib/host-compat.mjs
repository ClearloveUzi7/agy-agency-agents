/**
 * Host compatibility helpers for the MCP surface.
 *
 * Antigravity 2.39 names every MCP tool `mcp_<plugin-dir>_<server>_<tool>` and rejects a name
 * that is longer than 64 characters or outside `[A-Za-z0-9_-]`
 * (`mcp_client_session_instance.go:257 … violates ^[a-zA-Z0-9_-]{1,64}$`). The rejection is
 * per tool and silent in the UI: the tool simply never appears. Two consequences are pinned
 * here because both were observed in the wild:
 *
 *   1. A folder copy of this plugin under a longer directory name (a `.bak` backup sitting
 *      inside the plugins directory) pushed all eight tool names to 73–84 characters, so the
 *      host dropped every one of them.
 *   2. The host keys MCP sessions by *server* name, not by folder. Two folders declaring the
 *      same `mcpServers` key compete for one slot, and the copy whose tools are all rejected
 *      can win it — leaving the real plugin with no tools at all in that session.
 *
 * These are runtime checks with no side effects, so the server and the tests share them.
 */
import fs from "node:fs";
import path from "node:path";

/** The host's MCP tool-name envelope: 1–64 characters of `[A-Za-z0-9_-]`. */
export const HOST_TOOL_NAME_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;

/** Characters the host refuses in an MCP tool name. */
const HOST_TOOL_NAME_MAX = 64;

/** Build the name the host will actually register, given the folder, server and tool. */
export function hostToolName(pluginDirName, serverName, toolName) {
  return `mcp_${pluginDirName.replace(/\./g, "_")}_${serverName.replace(/\./g, "_")}_${toolName}`;
}

/** List the tools whose host-side name falls outside the envelope. */
export function hostToolNameProblems(pluginDirName, serverName, toolNames) {
  return toolNames
    .map((tool) => ({ tool, full: hostToolName(pluginDirName, serverName, tool) }))
    .filter((entry) => !HOST_TOOL_NAME_PATTERN.test(entry.full));
}

function readJsonFile(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function mcpServerNames(pluginDir) {
  const config = readJsonFile(path.join(pluginDir, "mcp_config.json"));
  const servers = config && typeof config.mcpServers === "object" ? config.mcpServers : null;
  return servers ? Object.keys(servers) : [];
}

/**
 * Find sibling folders in the same plugins directory that declare an MCP server key this
 * plugin also declares. Returns `[{ dir, servers }]`, or `[]` when the folder is fine or the
 * parent directory is unreadable.
 */
export function duplicateMcpServerCopies(pluginDir) {
  const self = path.resolve(pluginDir);
  const own = new Set(mcpServerNames(self));
  if (own.size === 0) {
    return [];
  }
  let entries;
  try {
    entries = fs.readdirSync(path.dirname(self), { withFileTypes: true });
  } catch {
    return [];
  }
  const duplicates = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const candidate = path.join(path.dirname(self), entry.name);
    if (path.resolve(candidate) === self) continue;
    const shared = mcpServerNames(candidate).filter((name) => own.has(name));
    if (shared.length > 0) {
      duplicates.push({ dir: entry.name, servers: shared });
    }
  }
  return duplicates;
}

/**
 * Warnings the server should print to stderr at startup: one line per condition the host will
 * silently punish. Never throws — a broken sibling folder must not stop the server from booting.
 */
export function startupCompatibilityWarnings(pluginDir, toolNames = []) {
  const warnings = [];
  const dirName = path.basename(path.resolve(pluginDir));

  for (const serverName of mcpServerNames(pluginDir)) {
    const problems = hostToolNameProblems(dirName, serverName, toolNames);
    if (problems.length > 0) {
      const longest = problems.reduce((worst, entry) => (entry.full.length > worst.full.length ? entry : worst));
      warnings.push(
        `${problems.length} MCP tool name(s) exceed the host's ${HOST_TOOL_NAME_MAX}-character limit ` +
          `under the folder name "${dirName}" (longest: ${longest.full.length} chars, "${longest.full}"). ` +
          `Antigravity 2.39 drops them without any UI error. Shorten the tool names or install the ` +
          `plugin under a shorter folder name; backups belong outside the plugins directory.`,
      );
    }
  }

  for (const copy of duplicateMcpServerCopies(pluginDir)) {
    warnings.push(
      `another folder in the plugins directory declares the same MCP server (` +
        `"${copy.servers.join('", "')}" in "${copy.dir}"). The host keeps one session per server ` +
        `name, so one of the two folders loses its tools. Use one plugin copy inside the plugins ` +
        `directory at a time.`,
    );
  }

  return warnings;
}
