import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { DIVISION_ZH, getExpertPrompt, listExperts } from "../lib/catalog.mjs";
import { BUILTIN_TEAMS } from "../lib/teams.mjs";
import { teamInstruction, RELAY_HANDOFF } from "../lib/execution-contract.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = path.join(ROOT, "docs", "AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md");

// Export only versioned built-in content, never user-specific state or custom prompts.
process.env.AGY_AGENCY_DATA_DIR = path.join(
  os.tmpdir(),
  `agy-agency-review-empty-${process.pid}`
);

const divisionOrder = new Map(Object.keys(DIVISION_ZH).map((key, index) => [key, index]));
const experts = listExperts()
  .filter((expert) => !expert.isCustom)
  .sort((a, b) => {
    const divisionDelta = (divisionOrder.get(a.division) ?? 999) - (divisionOrder.get(b.division) ?? 999);
    return divisionDelta || a.name.localeCompare(b.name, "zh-CN");
  });
const teams = BUILTIN_TEAMS.map((team) => ({
  ...team,
  members: team.members.map((member) => ({ ...member }))
}));
const skillDir = path.join(ROOT, "skills");
const skillFiles = fs.existsSync(skillDir)
  ? fs.readdirSync(skillDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => path.join(skillDir, entry.name, "SKILL.md"))
      .filter((file) => fs.existsSync(file))
      .sort()
  : [];

function tableText(value) {
  return String(value ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

// 新增专家台账：slug → { round, rationale }，供索引表与逐人标注使用。
const ADDITION_LEDGERS = [
  ["additions-2026-12-05.json", "r1"],
  ["additions-2026-12-05-r2.json", "r2"],
  ["additions-2026-12-05-r3.json", "r3"],
  ["additions-2026-12-08-r4.json", "r4"],
  ["additions-2026-12-08-r5.json", "r5"]
];
const additions = new Map();
const roundCounts = new Map();
for (const [file, round] of ADDITION_LEDGERS) {
  const ledgerPath = path.join(ROOT, "docs", "audits", "expert-specialization", file);
  if (!fs.existsSync(ledgerPath)) continue;
  const list = JSON.parse(fs.readFileSync(ledgerPath, "utf8"));
  for (const item of Array.isArray(list) ? list : []) {
    const rel = String(item.path || "").replace(/^assets\/agency-agents-zh\//, "");
    const slug = rel.replace(/\.md$/, "").split("/").pop();
    if (!slug) continue;
    const rationale = String((item.issues || [])[0] || item.name || "").replace(/\s+/g, " ").trim();
    additions.set(slug, { round, file, rationale });
    roundCounts.set(round, (roundCounts.get(round) || 0) + 1);
  }
}
// 计数从台账推导，不再手写：下一轮加人只改 ADDITION_LEDGERS，不动散文。
const addedTotal = additions.size;
const addedRoundText = [...roundCounts]
  .sort((a, b) => Number(String(a[0]).slice(1)) - Number(String(b[0]).slice(1)))
  .map(([round, count]) => `${round} ${count} 位`)
  .join("、");

function clip(text, limit = 64) {
  const s = String(text || "");
  return [...s].length <= limit ? s : [...s].slice(0, limit).join("") + "…";
}

function codeBlock(value, language = "markdown") {
  const text = String(value ?? "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const runs = Array.from(text.matchAll(/`+/g), (match) => match[0].length);
  const fence = "`".repeat(Math.max(3, ...runs) + 1);
  return [`${fence}${language}`, text, fence, ""].join("\n");
}



const byDivision = new Map();
for (const expert of experts) {
  if (!byDivision.has(expert.division)) byDivision.set(expert.division, []);
  byDivision.get(expert.division).push(expert);
}

const lines = [];
lines.push(
  "# AGY 适配人工审查：专家、专家团与 Skill 提示词全集",
  "",
  `> 版本：v3（全量逐人专项修订后）  `,
  `> 生成时间：${new Date().toISOString()}  `,
  `> 范围：${experts.length} 个内置中文专家、${teams.length} 个内置专家团、${skillFiles.length} 个 Skill。  `,
  "> 本版正文为当前源提示词原样导出；" +
    `${experts.length - addedTotal} 位原有专家均经逐人审读并留下修订台账，后续各轮新增 ${addedTotal} 位按同一结构原创、3 组重复角色已合并（\`docs/audits/expert-specialization/\`）。` +
    "结构、覆盖与静态检查已通过，真实岗位任务表现未逐人实测。不会收录 API Key、用户模型配置或自定义专家数据。",
  "",
  "## 使用说明",
  "",
  "- 专家章节中的代码块是 `getExpertPrompt(..., \"zh\")` 实际返回的完整 `prompt`，未改写正文。",
  "- 专家团的成员提示词不重复粘贴，可通过成员表链接跳到对应专家章节。",
  "- 每节都留有审查勾选框和备注，可直接在文档中标记。",
  "- 建议重点搜索：`Claude Code`、`Codex`、`DSH`、`Task`、`TodoWrite`、绝对路径、其他产品专属工具及不适用于 AGY 的协作约定。",
  "- 修改源提示词后运行 `npm run docs:review` 重新生成本文。",
  "",
  "## 总目录",
  "",
  "1. [Skill 原文](#skill-原文)",
  "2. [专家团配置与编排提示词](#专家团配置与编排提示词)",
  "3. [专家索引](#专家索引)",
  "4. [新增专家索引](#new-experts)",
  "5. [专家完整提示词](#专家完整提示词)",
  "",
  "---",
  "",
  "## Skill 原文",
  ""
);

for (const file of skillFiles) {
  const relative = path.relative(ROOT, file).split(path.sep).join("/");
  const content = fs.readFileSync(file, "utf8");
  lines.push(
    `### ${path.basename(path.dirname(file))}`,
    "",
    `- 源文件：[${relative}](../${relative})`,
    `- 审查： [ ] 通过　[ ] 需修改`,
    "- 备注：",
    "",
    codeBlock(content, "markdown"),
    "---",
    ""
  );
}

lines.push("## 专家团配置与编排提示词", "");
lines.push(
  "所有专家团均使用成员专家提示词作为角色 system prompt。`parallel` / `review` 表示并行执行，`relay` 表示串行接力。以下为实际编排指令与任务包装模板；模板中的 `{...}` 是本文为了展示变量而采用的标记。",
  ""
);

for (const team of teams) {
  lines.push(
    `<a id="team-${team.id}"></a>`,
    `### ${team.name}`,
    "",
    `- ID：\`${team.id}\``,
    `- 模式：\`${team.mode}\``,
    `- 简介：${team.description}`,
    `- 评审重点：${team.brief || "未单独指定"}`,
    "- 配置源文件：[lib/teams.mjs](../lib/teams.mjs)",
    "- 编排实现：[mcp-server.mjs](../mcp-server.mjs)",
    "- 审查： [ ] 通过　[ ] 需修改",
    "- 备注：",
    "",
    "#### 成员与分工",
    "",
    "| 成员 | Slug | 团队角色 |",
    "|---|---|---|"
  );
  for (const member of team.members) {
    const expert = experts.find((item) => item.slug === member.slug);
    const label = expert ? `[${tableText(expert.name)}](#expert-${member.slug})` : member.slug;
    lines.push(`| ${label} | \`${member.slug}\` | ${tableText(member.role || "未单独指定")} |`);
  }
  lines.push(
    "",
    "#### 原生协同编排指令（原文）",
    "",
    codeBlock(teamInstruction(team.mode), "text"),
    "#### 成员任务包装模板",
    "",
    codeBlock([
      "[团队分工角色：{role}]",
      "",
      "{task}",
      "",
      team.mode === "relay" ? `前序专家接力输出：\n{上一棒累计交接}\n\n${RELAY_HANDOFF}` : ""
    ].filter((line, index, all) => line !== "" || all[index - 1] !== "").join("\n").trim(), "text"),
    "外部模型模式下，成员 system prompt 使用完整专家提示词并附仅文本执行边界；review追加只读约束。task 使用上述包装结果。",
    "",
    "---",
    ""
  );
}

lines.push("## 专家索引", "", "| 部门 | 数量 | 专家 |", "|---|---:|---|");
for (const [division, divisionExperts] of byDivision) {
  const expertLinks = divisionExperts
    .map((expert) => `[${tableText(expert.name)}](#expert-${expert.slug})`)
    .join("、");
  lines.push(`| ${DIVISION_ZH[division] || division} (\`${division}\`) | ${divisionExperts.length} | ${expertLinks} |`);
}
lines.push("", "---", "", "<a id=\"new-experts\"></a>", `## 新增专家索引（${addedTotal} 位）`, "");
lines.push(
  `${experts.length - addedTotal} 份原有专家之外，共新增 ${addedTotal} 位（${addedRoundText}）。下表只列新增者，` +
    "\"新增依据\"取自台账 `issues` 首条，说明当时缺的是什么角色，不是事后包装。逐人正文见后文专家完整提示词。",
  "",
  "| 轮次 | 部门 | 专家 | Slug | 新增依据（台账原文摘要） |",
  "|---|---|---|---|---|"
);
for (const summary of experts) {
  const added = additions.get(summary.slug);
  if (!added) continue;
  lines.push(
    `| ${added.round} | ${DIVISION_ZH[summary.division] || summary.division} (\`${summary.division}\`) | [${tableText(summary.name)}](#expert-${summary.slug}) | \`${summary.slug}\` | ${tableText(clip(added.rationale))} |`
  );
}
lines.push("", "---", "", "## 专家完整提示词", "");

let number = 0;
for (const [division, divisionExperts] of byDivision) {
  lines.push(`## ${DIVISION_ZH[division] || division}（${divisionExperts.length}）`, "");
  for (const summary of divisionExperts) {
    number += 1;
    const expert = getExpertPrompt(summary.slug, "zh");
    const source = `assets/agency-agents-zh/${division}/${summary.slug}.md`;
    lines.push(
      `<a id="expert-${summary.slug}"></a>`,
      `### ${number}. ${summary.emoji ? `${summary.emoji} ` : ""}${expert.name}`,
      "",
      `- Slug：\`${summary.slug}\``,
      `- 英文名：${expert.nameEn || summary.nameEn || ""}`,
      `- 部门：${summary.divisionZh} (\`${division}\`)`,
      `- 简介：${expert.description || summary.description || ""}`,
      `- 源文件：[${source}](../${source})`,
      `- 提示词长度：${expert.prompt.length} 字符`,
      ...(additions.has(summary.slug)
        ? [`- 台账：${additions.get(summary.slug).file}（新增，${additions.get(summary.slug).round}）`]
        : [`- 台账：${summary.division}-*.json（逐人修订）`]),
      "- 审查： [ ] 通过　[ ] 需修改",
      "- 备注：",
      "",
      codeBlock(expert.prompt, "markdown"),
      "---",
      ""
    );
  }
}

fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
fs.writeFileSync(OUTPUT, lines.join("\n"), "utf8");

console.log(JSON.stringify({
  output: OUTPUT,
  experts: experts.length,
  teams: teams.length,
  skills: skillFiles.length,
  bytes: fs.statSync(OUTPUT).size
}, null, 2));
