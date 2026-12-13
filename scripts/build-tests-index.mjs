/**
 * Build `docs/tests/INDEX.md`: one row per behavioural-test round.
 *
 * Why: `docs/tests/` holds 223 files — the reports, their case books and their evidence — and
 * the only way to learn which round covered what was to scroll the CHANGELOG or guess from a
 * filename. Every report already opens with a title, a date and a one-sentence conclusion in
 * the same shape, so the index can be extracted rather than handwritten: a hand-kept table
 * would be the fourth place a number can go stale.
 *
 * It copies text out of the reports; it never summarizes or recomputes. A row whose date or
 * conclusion is missing renders as `—` rather than a guess.
 *
 * Usage:
 *   node scripts/build-tests-index.mjs           # rewrite INDEX.md
 *   node scripts/build-tests-index.mjs --check   # exit 1 if it is out of date
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROOT, "docs", "tests");
const OUT = path.join(DIR, "INDEX.md");
const check = process.argv.includes("--check");

const SKIP = new Set(["INDEX.md", "README.md", "README.zh-CN.md"]);

function firstMatch(text, pattern) {
  return pattern.exec(text)?.[1]?.trim() ?? "";
}

/** The paragraph under `## 一句话结论`, flattened to one line. */
function conclusionOf(text) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => /^##\s*一句话结论/.test(line));
  if (start === -1) return "";
  const paragraph = [];
  for (let i = start + 1; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (line === "") {
      if (paragraph.length) break;
      continue;
    }
    if (line.startsWith("#")) break;
    paragraph.push(line);
  }
  return paragraph.join(" ").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
}

const reports = fs
  .readdirSync(DIR)
  .filter((name) => name.endsWith(".md") && !SKIP.has(name))
  .sort();

const rows = reports.map((name) => {
  const text = fs.readFileSync(path.join(DIR, name), "utf8");
  const title = firstMatch(text, /^#\s+(.+)$/m);
  const date = firstMatch(text, /^日期[：:]\s*(.+)$/m);
  const conclusion = conclusionOf(text);
  return { name, title, date, conclusion };
});

rows.sort((a, b) => {
  if (a.date && b.date && a.date !== b.date) return a.date < b.date ? 1 : -1;
  if (a.date && !b.date) return -1;
  if (!a.date && b.date) return 1;
  return a.name < b.name ? -1 : 1;
});

const cell = (value) => (value === "" ? "—" : value.replace(/\|/g, "\\|"));

const body = [
  "# 行为测试轮次索引",
  "",
  "> 本文件由 `node scripts/build-tests-index.mjs` 从各报告的标题、日期与「一句话结论」中摘录生成，",
  "> 不重新计算任何数字。缺日期或结论的轮次显示为 `—`，不填猜测值。",
  "> 新增一轮报告后请重跑该命令；`--check` 会在过期时失败。",
  "",
  `共 ${rows.length} 份报告。`,
  "",
  "| 日期 | 报告 | 覆盖 | 一句话结论 |",
  "|---|---|---|---|",
  ...rows.map(
    (row) =>
      `| ${cell(row.date)} | [\`${row.name}\`](${row.name}) | ${cell(row.title)} | ${cell(row.conclusion)} |`,
  ),
  "",
].join("\n");

const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";

if (check) {
  if (current !== body) {
    console.error("docs/tests/INDEX.md is out of date — run: node scripts/build-tests-index.mjs");
    process.exit(1);
  }
  console.log(`docs/tests/INDEX.md lists all ${rows.length} reports`);
  process.exit(0);
}

if (current === body) {
  console.log(`docs/tests/INDEX.md already current (${rows.length} reports)`);
  process.exit(0);
}

fs.writeFileSync(OUT, body, "utf8");
console.log(`wrote docs/tests/INDEX.md: ${rows.length} reports`);
