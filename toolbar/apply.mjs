#!/usr/bin/env node
// 一键把「✦ 专家」按钮装进 Antigravity：拼接 preload -> 调 azure-orbit deploy -> 提示重启
// 用法：node toolbar/apply.mjs           （需先关闭 Antigravity）
//       node toolbar/apply.mjs --check   （只校验拼接结果，不改 app.asar）
import { spawnSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const check = process.argv.includes("--check");
const orbit = path.join(os.homedir(), ".gemini", "config", "plugins", "azure-orbit", "runtime");

const run = (args, cwd) => {
  const r = spawnSync(process.execPath, args, { cwd, stdio: "inherit" });
  if (r.status !== 0) {
    console.error(`failed: node ${args.join(" ")} (exit ${r.status})`);
    process.exit(r.status || 1);
  }
};

console.log("[1/3] splice toolbar block into customPreload.js");
run([path.join(here, "install.mjs")]);
if (check) {
  console.log("--check only: nothing written to app.asar");
  process.exit(0);
}

console.log("[2/3] deploy via azure-orbit (repacks app.asar with updated preload)");
run([path.join(orbit, "scripts", "deploy.mjs")]);

console.log("[3/3] done. Restart Antigravity from its shortcut to see the button.");
