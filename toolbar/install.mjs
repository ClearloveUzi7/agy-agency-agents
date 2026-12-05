#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const block = fs
  .readFileSync(path.join(here, "preload-buttons.js"), "utf8")
  .replace(/\r?\n/g, "\n");
const target =
  process.env.AGY_ORBIT_PRELOAD ||
  path.join(
    os.homedir(),
    ".gemini",
    "config",
    "plugins",
    "azure-orbit",
    "runtime",
    "dist",
    "customPreload.js"
  );

const MARK_S = "/* >>> agy-toolbar-buttons (agy-agency-agents) >>> */";
const MARK_E = "/* <<< agy-toolbar-buttons (agy-agency-agents) <<< */";

if (!fs.existsSync(target)) {
  console.error(`Target not found: ${target}`);
  console.error("Please install/enable azure-orbit first, or set AGY_ORBIT_PRELOAD.");
  process.exit(1);
}

const backup = `${target}.bak-agy-agency-agents`;
fs.copyFileSync(target, backup);

let src = fs.readFileSync(target, "utf8");
const crlf = src.includes("\r\n");
src = src.replace(/\r\n/g, "\n");

const s = src.indexOf(MARK_S);
const e = src.indexOf(MARK_E);
if (s >= 0 && e > s) {
  src = src.slice(0, s) + src.slice(e + MARK_E.length).replace(/^\n+/, "");
}

const chunk = `${MARK_S}\n${block.replace(/\n$/, "")}\n${MARK_E}\n`;
const mapIdx = src.lastIndexOf("//# sourceMappingURL=");
src =
  mapIdx >= 0
    ? src.slice(0, mapIdx) + chunk + src.slice(mapIdx)
    : src + "\n" + chunk;

fs.writeFileSync(target, crlf ? src.replace(/\n/g, "\r\n") : src, "utf8");

const check = spawnSync(process.execPath, ["--check", target], { encoding: "utf8" });
if (check.status !== 0) {
  fs.copyFileSync(backup, target);
  console.error("Syntax check failed after splice, restored backup:\n" + check.stderr);
  process.exit(1);
}

console.log(
  `Installed agy-agency-agents toolbar button into ${target} (backup: ${backup})`
);
