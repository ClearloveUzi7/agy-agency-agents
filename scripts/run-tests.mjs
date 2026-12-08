// 跨平台跑测试。
//
// 为什么不用 `node --test tests/*.test.mjs`：
//   - POSIX shell 会先把 glob 展开，Node 收到的是文件列表，能跑；
//   - PowerShell / cmd 不展开 glob，Node 20 收到的是字面量 `tests/*.test.mjs`，
//     直接报 `Could not find '...\tests\*.test.mjs'`（Node 21+ 才原生支持 glob）。
// 也就是说 `engines.node >= 20` 里最老的那一档，在 Windows 上根本跑不了 `npm test`。
// 这里自己列目录、显式传文件路径，Node 20 起全平台一致。
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const testsDir = path.join(root, "tests");

const files = fs
  .readdirSync(testsDir)
  .filter((name) => name.endsWith(".test.mjs"))
  .sort()
  .map((name) => path.join("tests", name));

if (files.length === 0) {
  console.error("No test files found under tests/");
  process.exit(1);
}

const result = spawnSync(process.execPath, ["--test", ...files], {
  cwd: root,
  stdio: "inherit",
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
