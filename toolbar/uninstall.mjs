#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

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
  console.log(`Target not found, nothing to remove: ${target}`);
  process.exit(0);
}

let src = fs.readFileSync(target, "utf8");
const crlf = src.includes("\r\n");
src = src.replace(/\r\n/g, "\n");

const s = src.indexOf(MARK_S);
const e = src.indexOf(MARK_E);
if (s < 0 || e <= s) {
  console.log("agy-agency-agents toolbar block not present.");
  process.exit(0);
}

src = src.slice(0, s) + src.slice(e + MARK_E.length).replace(/^\n+/, "");
fs.writeFileSync(target, crlf ? src.replace(/\n/g, "\r\n") : src, "utf8");
console.log(`Removed agy-agency-agents toolbar button from ${target}`);
