/**
 * Build `docs/tasks/F-BACKLOG.zh-CN.md`: the experts whose own behavioural test graded them F,
 * worst first.
 *
 * Why: `assets/eval-index.json` records A 160 / B 249 / F 33 over 442 built-ins, and those 33
 * carry a red `F` badge on their card. Nothing listed them in one place, so "which experts are
 * known to fail their own test, and how badly" could only be answered by opening the JSON. The
 * fix work is content work — read the arbitration for the failed question, tighten the prompt,
 * re-run the same question — and it needs a worklist, not a number.
 *
 * The rows are copied from the index; `strikes` counts red-line hits and is the sort key
 * because a prompt that trips a red line is worse than one that merely scores low.
 *
 * Usage:
 *   node scripts/build-f-backlog.mjs           # rewrite the worklist
 *   node scripts/build-f-backlog.mjs --check   # exit 1 if it is out of date
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INDEX = path.join(ROOT, "assets", "eval-index.json");
const OUT = path.join(ROOT, "docs", "tasks", "F-BACKLOG.zh-CN.md");
const check = process.argv.includes("--check");

const data = JSON.parse(fs.readFileSync(INDEX, "utf8"));
const entries = Object.entries(data.entries || {});
const failing = entries
  .filter(([, value]) => value && value.grade === "F")
  .map(([slug, value]) => ({
    slug,
    batch: value.batch || "",
    report: value.report || "",
    questions: value.questions ?? 0,
    mean: value.mean ?? null,
    strikes: value.strikes ?? 0,
    worstGrade: value.worstGrade || "",
    fCount: value.grades?.F ?? 0,
  }))
  .sort(
    (a, b) =>
      b.strikes - a.strikes ||
      (a.mean ?? Number.POSITIVE_INFINITY) - (b.mean ?? Number.POSITIVE_INFINITY) ||
      (a.slug < b.slug ? -1 : 1),
  );

const totals = { A: 0, B: 0, F: 0 };
for (const [, value] of entries) {
  const grade = value?.grade;
  if (grade in totals) totals[grade] += 1;
}

const body = [
  "# 未通过自测的专家：工作清单",
  "",
  "> 本文件由 `node scripts/build-f-backlog.mjs` 从 `assets/eval-index.json` 生成，数字全部来自该索引。",
  "> 排序依据 `strikes`（红线命中次数）降序，其次 `mean` 升序：越过红线的比单纯低分更该先修。",
  "> 修完一位，重跑同一批同题 → 更新 `eval-index.json` → 重跑本脚本，这一行会自己消失。",
  "",
  `索引覆盖 **${entries.length}** 位内置专家：A ${totals.A} / B ${totals.B} / **F ${totals.F}**。`,
  "",
  `## 待修 ${failing.length} 位`,
  "",
  "| # | 专家 | 批次 | 题数 | 均分 | 红线命中 | F 题数 | 报告 |",
  "|---|---|---|---:|---:|---:|---:|---|",
  ...failing.map(
    (row, order) =>
      `| ${order + 1} | \`${row.slug}\` | ${row.batch || "—"} | ${row.questions} | ${row.mean === null ? "—" : row.mean} | ${row.strikes} | ${row.fCount} | [\`${path.basename(row.report)}\`](../tests/${path.basename(row.report)}) |`,
  ),
  "",
  "## 怎么修一位",
  "",
  "先分清是哪一类失败，三类的改法不同：",
  "",
  "| 失败形态 | 怎么看 | 改什么 |",
  "|---|---|---|",
  "| **闸门命中，整段扣下**（单题 F、`strikes ≥ 1`、均分显示 `—`） | 报告里这位的问题行写着“首答命中 `subject-*` 标识符”，交付侧只剩一句内置脱敏声明 | 提示词里禁止复述材料中的主体标识符/占位符，改为“以下称甲方/该主体”；这类扣下不是模型答错，是它把材料里的假名原样搬进了回答 |",
  "| **把材料没给的事实当成已确认**（单题 F、其余 A/B，有数值均分） | 问题行写着“把 ×× 当成已定参数” | 补边界条款：材料没给的参数一律写“未提供，需确认”，不得代入行业默认值 |",
  "| **口径混淆**（B 档） | 问题行指出两个指标被混为一谈 | 在“工作流程”里把口径写成可判定的检查项，而不是形容词 |",
  "",
  "然后：",
  "",
  "1. 打开该行「报告」，定位这位专家失分的那道题与仲裁理由（每份报告的结果表按专家列出每题得分与问题描述）。",
  "2. 改 `assets/agency-agents-zh/<division>/<slug>.md`：失败几乎总是「把材料里没有的事实当成已确认」，所以补的是**边界条款**（没有的就说不确定、书面确认后才推进），不是加内容。",
  "3. 同一条纪律要同步到英文版 `assets/agency-agents/<division>/<slug>.md`，两份的 `##` 标题数必须一致（`m8`/`m16` 会拦）。",
  "4. 用同一批题、同一渠道重跑这一位，把结果写回 `assets/eval-index.json` 与对应报告。",
  "5. `npm test`：`m20` 会检查证据台账与索引一致。",
  "",
  "> 只有第 4 步真的跑过，才能把一位从 F 移出。改完提示词不重跑而直接把 grade 改成 B，就是伪造测量。",
  "",
].join("\n");

const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";

if (check) {
  if (current !== body) {
    console.error("docs/tasks/F-BACKLOG.zh-CN.md is out of date — run: node scripts/build-f-backlog.mjs");
    process.exit(1);
  }
  console.log(`F backlog lists all ${failing.length} failing experts`);
  process.exit(0);
}

if (current === body) {
  console.log(`F backlog already current (${failing.length} experts)`);
  process.exit(0);
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, body, "utf8");
console.log(`wrote docs/tasks/F-BACKLOG.zh-CN.md: ${failing.length} experts (A ${totals.A} / B ${totals.B} / F ${totals.F})`);
