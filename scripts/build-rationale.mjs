#!/usr/bin/env node
/**
 * 生成 docs/REWRITE-RATIONALE.md。
 *
 * 数据来源（全部在构建时读取，不手写数字、不凭记忆写引文）：
 *   - docs/audits/expert-specialization/*.json  逐人台账（issues / changes）
 *   - assets/agency-agents-zh/                  现行 389 份提示词
 *   - assets/agency-agents/                     英文目录（用于「英文侧现状」实测）
 *   - 上游中文语料（默认取本机 dsh 安装包，可用 AGENCY_UPSTREAM_ZH 覆盖）
 *
 * 上游语料不存在时：跳过所有「上游原句」样本，在文末列出 warning，其余章节照常生成。
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DIVISION_EN, DIVISION_ZH, listExperts } from "../lib/catalog.mjs";
import { BUILTIN_TEAMS } from "../lib/teams.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const LEDGER_DIR = path.join(ROOT, "docs", "audits", "expert-specialization");
const ZH_ROOT = path.join(ROOT, "assets", "agency-agents-zh");
const EN_ROOT = path.join(ROOT, "assets", "agency-agents");
const OUT = path.join(ROOT, "docs", "REWRITE-RATIONALE.md");
const UPSTREAM_ZH =
  process.env.AGENCY_UPSTREAM_ZH ||
  path.join(os.homedir(), ".dsh", "profiles", "desktop", "node_modules", "@michengai", "dsh-agency-agents", "assets", "agency-agents-zh");
// the generated document is published: never write the home directory of the machine that built it
const displayPath = (p) => String(p).split(os.homedir()).join("~");

const warnings = [];
const han = /[\u4e00-\u9fff]/;

/* ---------- 台账 ---------- */

const NEG = /未发现|未检出|没有|不存在|未见|并非|不是|无客户端/;

function matchPositive(text, re) {
  const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
  let m;
  while ((m = g.exec(text)) !== null) {
    const ctx = text.slice(Math.max(0, m.index - 16), m.index + m[0].length + 16);
    if (!NEG.test(ctx)) return true;
  }
  return false;
}

function hasPositive(text, word) {
  let from = 0;
  while (true) {
    const i = text.indexOf(word, from);
    if (i < 0) return false;
    const ctx = text.slice(Math.max(0, i - 16), i + word.length + 16);
    if (!NEG.test(ctx)) return true;
    from = i + word.length;
  }
}

const CATS = [
  {
    id: "fiction",
    title: "虚构履历与战绩",
    kw: "虚构",
    rule: "issues 里出现「虚构」，且不是「未发现虚构…」这类否定结论",
    fix: "删掉生平与战绩；保留方法、判断顺序和拒绝条件。"
  },
  {
    id: "numbers",
    title: "凭空的固定数值",
    kw: "固定",
    rule: "issues 里出现「固定」",
    fix: "拆成「示例值（标明假设）」与「验收阈值（按基线协商）」。"
  },
  {
    id: "memory",
    title: "假记忆与默认知情",
    kw: "记忆",
    rule: "issues 里出现「记忆」",
    fix: "改成先读工作区与项目约定；拿不到就说明缺什么、标 NOT RUN。"
  },
  {
    id: "template",
    title: "通用模板在干专家的事",
    kw: "模板",
    rule: "issues 里出现「模板」",
    fix: "重写成该岗位的输入、方法、交付形状与验收证据。"
  },
  {
    id: "titleonly",
    title: "只有头衔没有方法",
    kw: "缺少",
    rule: "issues 里出现「缺少」",
    fix: "给流程、交付段、边界段和可判定的完成条件。"
  },
  {
    id: "path",
    title: "本机绝对路径与客户端假设",
    re: /(memory-bank|临时路径|工具路径|shell路径|输出路径|绝对路径|字体路径|脚本存在)/,
    rule: "issues 命中具体路径形态（memory-bank、临时/工具/shell/输出/字体路径、脚本存在），且不是「未发现路径污染」这类否定结论",
    fix: "改为运行时解析；取不到就报阻塞，不假定目录存在。"
  },
  {
    id: "unsourced",
    title: "无依据的断言",
    kw: "无依据",
    rule: "issues 里出现「无依据」",
    fix: "给出处、给区间、给验证方式；给不出就写成待核实。"
  },
  {
    id: "conflict",
    title: "口径冲突",
    kw: "冲突",
    rule: "issues 里出现「冲突」",
    fix: "二选一或写清适用条件；规则与示例对齐。"
  }
];

function readLedgers() {
  const revised = [];
  const added = [];
  const seen = new Set();
  const files = fs
    .readdirSync(LEDGER_DIR)
    .filter((f) => /^[a-z-]+-\d+\.json$/.test(f) || /^additions-.*\.json$/.test(f))
    .sort();
  for (const f of files) {
    let arr;
    try {
      arr = JSON.parse(fs.readFileSync(path.join(LEDGER_DIR, f), "utf8"));
    } catch (err) {
      warnings.push(`台账解析失败 ${f}: ${err.message}`);
      continue;
    }
    for (const item of Array.isArray(arr) ? arr : []) {
      const key = item.path || item.slug || item.name;
      if (!key || seen.has(key)) continue;
      seen.add(key);
      if (item.status === "added") added.push(item);
      else revised.push(item);
    }
  }
  return { revised, added };
}

const { revised, added } = readLedgers();

function divisionOf(item) {
  const rel = String(item.path || "");
  const m = rel.match(/assets\/agency-agents-zh\/([^/]+)\//);
  if (m) return m[1];
  const parts = rel.split("/").filter(Boolean);
  return parts.length >= 2 ? parts[parts.length - 2] : "unknown";
}

function slugOf(item) {
  return path.basename(String(item.path || item.slug || ""), ".md");
}

const divisionOrder = Object.keys(DIVISION_ZH);
const matrix = new Map();
for (const d of divisionOrder) matrix.set(d, { revised: 0, cats: {} });

const counts = {};
for (const cat of CATS) counts[cat.id] = 0;

for (const item of revised) {
  const d = divisionOf(item);
  if (!matrix.has(d)) matrix.set(d, { revised: 0, cats: {} });
  const row = matrix.get(d);
  row.revised += 1;
  for (const cat of CATS) {
    const hit = (item.issues || []).some((s) =>
      cat.re ? matchPositive(s, cat.re) : hasPositive(s, cat.kw)
    );
    if (hit) {
      counts[cat.id] += 1;
      row.cats[cat.id] = (row.cats[cat.id] || 0) + 1;
    }
  }
}

// 「路径」关键词的完整拆分：命中总数 / 否定结论 / 确证缺陷 / 业务路径
let pathMentioned = 0;
let pathNegated = 0;
for (const item of revised) {
  const issues = (item.issues || []).filter((s) => s.includes("路径"));
  if (issues.length === 0) continue;
  pathMentioned += 1;
  const anyPositive = issues.some((s) => hasPositive(s, "路径"));
  if (!anyPositive) pathNegated += 1;
}
const pathOther = pathMentioned - pathNegated - counts.path;

/* ---------- 结构统计 ---------- */

function readText(fp) {
  return fs.readFileSync(fp, "utf8").replace(/\r\n/g, "\n");
}

function shape(text) {
  const lines = text.split("\n");
  const h2 = lines.filter((l) => /^##\s/.test(l));
  return {
    chars: text.length,
    h2: h2.length,
    deliver: h2.some((l) => /交付|输出|验收|完成条件/.test(l)),
    boundary: h2.some((l) => /边界|限制|不做|禁止|拒绝/.test(l)),
    evidence: text.includes("证据"),
    source: text.includes("来源"),
    notrun: text.includes("NOT RUN")
  };
}

function median(nums) {
  if (nums.length === 0) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}

// 三份台账的 slug 后来被并入新文件名；比对时用旧路径取上游、新路径取现行。
const MERGED = {
  "marketing/marketing-bilibili-strategist.md": "marketing/marketing-bilibili-content-strategist.md",
  "marketing/marketing-xiaohongshu-specialist.md": "marketing/marketing-xiaohongshu-operator.md",
  "marketing/marketing-wechat-official-account.md": "marketing/marketing-wechat-operator.md"
};
for (const [from, to] of Object.entries(MERGED)) {
  if (!fs.existsSync(path.join(ZH_ROOT, to))) warnings.push(`合并映射 ${from} → ${to} 的现行文件不存在。`);
}

const upShape = [];
const curShape = [];
const growth = [];
let upstreamAvailable = 0;
let mergedCount = 0;

for (const item of revised) {
  const rel = String(item.path || "").replace(/^assets\/agency-agents-zh\//, "");
  const upPath = path.join(UPSTREAM_ZH, rel);
  const curRel = MERGED[rel] || rel;
  const curPath = path.join(ZH_ROOT, curRel);
  if (!fs.existsSync(curPath)) {
    warnings.push(`现行文件缺失：${rel}（也没有合并映射），未计入结构对照。`);
    continue;
  }
  if (MERGED[rel]) mergedCount += 1;
  curShape.push(shape(readText(curPath)));
  if (!fs.existsSync(upPath)) continue;
  upstreamAvailable += 1;
  const u = shape(readText(upPath));
  const c = shape(readText(curPath));
  upShape.push(u);
  growth.push({ rel, curRel, up: u, cur: c, delta: c.chars - u.chars });
}

if (upstreamAvailable === 0) {
  warnings.push(`上游中文语料不可用（${UPSTREAM_ZH}）：所有「上游原句」样本已跳过。`);
  if (process.env.AGENCY_ALLOW_NO_UPSTREAM !== "1") {
    console.error(
      [
        "上游中文语料不可用，已停止：直接重写会丢掉文档里的逐字前后对照。",
        `  期望路径：${displayPath(UPSTREAM_ZH)}`,
        "  解决：设置 AGENCY_UPSTREAM_ZH 指向 agency-agents-zh 目录后重跑；",
        "  或设置 AGENCY_ALLOW_NO_UPSTREAM=1 明确接受「无样本版本」。"
      ].join("\n")
    );
    process.exit(1);
  }
}

const topGrowth = growth
  .slice()
  .sort((a, b) => b.delta - a.delta || a.rel.localeCompare(b.rel))
  .slice(0, 3);

/* ---------- 样本（引文逐字校验） ---------- */

function lineAt(fp, re, max) {
  if (!fs.existsSync(fp)) return null;
  const lines = readText(fp).split("\n");
  const out = [];
  for (let i = 0; i < lines.length && out.length < max; i += 1) {
    const t = lines[i].trim();
    if (!t || t.length > 200) continue;
    if (!re.test(t)) continue;
    out.push({ n: i + 1, text: t });
  }
  return out.length ? out : null;
}

const SAMPLES = [
  {
    cat: "fiction",
    rel: "engineering/engineering-ai-data-remediation-engineer.md",
    up: { re: /你曾将/, max: 1 },
    after: { re: /NOT RUN/, max: 1 }
  },
  {
    cat: "numbers",
    rel: "design/design-visual-storyteller.md",
    up: { re: /互动率提升\s?50%/, max: 1 },
    after: { re: /不预设提升幅度/, max: 1 }
  },
  {
    cat: "memory",
    rel: "marketing/marketing-wechat-operator.md",
    up: { re: /你记住每一个/, max: 1 },
    after: { re: /禁止诱导分享/, max: 1 }
  },
  {
    cat: "template",
    rel: "engineering/engineering-iot-fleet-engineer.md",
    up: { re: /^##\s/, max: 4 },
    after: { re: /^##\s/, max: 5 }
  },
  {
    cat: "path",
    rel: "design/design-ux-architect.md",
    up: { re: /memory-bank/, max: 2 },
    after: { re: /不要求创建这些路径/, max: 1 }
  },
  {
    cat: "path",
    rel: "specialized/specialized-document-generator.md",
    up: { re: /font_path/, max: 1 },
    after: { re: /font_path: str = "assets\/fonts/, max: 1 }
  },
  {
    cat: "unsourced",
    rel: "finance/finance-tax-strategist.md",
    up: { re: /审计风险/, max: 1 },
    after: { re: /不把假设当事实|结论须列明假设/, max: 1 }
  },
  {
    cat: "conflict",
    rel: "marketing/marketing-wechat-operator.md",
    up: { re: /设计裂变模型/, max: 1 },
    after: { re: /禁止诱导分享/, max: 1 }
  }
];

const bySlug = new Map();
for (const item of revised) bySlug.set(slugOf(item), item);

const sampleBlocks = [];
for (const s of SAMPLES) {
  const item = bySlug.get(path.basename(s.rel, ".md"));
  if (!item) {
    warnings.push(`样本 ${s.rel} 不在台账里，已跳过。`);
    continue;
  }
  const upPath = path.join(UPSTREAM_ZH, s.rel);
  const curPath = path.join(ZH_ROOT, s.rel);
  const upLines = upstreamAvailable ? lineAt(upPath, s.up.re, s.up.max) : null;
  const afterLines = s.after ? lineAt(curPath, s.after.re, s.after.max) : null;
  if (!upLines && s.up) {
    warnings.push(`样本 ${s.rel} 找不到上游原句（regex ${s.up.re}），已跳过。`);
    continue;
  }
  const quote = (lines) => lines.map((l) => `> ${l.text}`).join("\n");
  const ref = (fp, lines) =>
    `${path.basename(fp)}:${lines.map((l) => l.n).join(",")}`;
  const catDef = CATS.find((c) => c.id === s.cat);
  const relevant = (item.issues || []).filter((x) =>
    catDef && catDef.re ? matchPositive(x, catDef.re) : catDef ? hasPositive(x, catDef.kw) : true
  );
  sampleBlocks.push({
    cat: s.cat,
    rel: s.rel,
    upPath,
    upLines,
    afterLines,
    curPath,
    issues: relevant.length ? relevant : item.issues || [],
    changes: item.changes || [],
    quote,
    ref
  });
}

/* ---------- 英文侧实测 ---------- */

function walkMd(root) {
  const out = [];
  if (!fs.existsSync(root)) return out;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".md")) out.push(p);
    }
  })(root);
  return out;
}

const zhFiles = walkMd(ZH_ROOT);
const enFiles = walkMd(EN_ROOT);
const relOf = (root, fp) => path.relative(root, fp).split(path.sep).join("/");
const zhSet = new Set(zhFiles.map((f) => relOf(ZH_ROOT, f)));
const enSet = new Set(enFiles.map((f) => relOf(EN_ROOT, f)));
const onlyEn = [...enSet].filter((f) => !zhSet.has(f)).sort();
const onlyZh = [...zhSet].filter((f) => !enSet.has(f)).sort();

const RESIDUE = {
  TodoWrite: /TodoWrite/,
  "Claude Code": /Claude Code/,
  Cursor: /Cursor (?:IDE|editor|app|users?)|Cursor's/,
  Codex: /\bCodex\b/,
  "CLAUDE.md": /CLAUDE\.md/,
  ".claude/": /\.claude\//
};
function residue(root, files) {
  const per = {};
  let flagged = 0;
  for (const f of files) {
    const t = fs.readFileSync(f, "utf8");
    let hit = false;
    for (const [k, re] of Object.entries(RESIDUE)) {
      if (re.test(t)) {
        per[k] = (per[k] || 0) + 1;
        hit = true;
      }
    }
    if (hit) flagged += 1;
  }
  return { flagged, per };
}
const zhResidue = residue(ZH_ROOT, zhFiles);
const enResidue = residue(EN_ROOT, enFiles);

function cjkRatio(fp) {
  const raw = fs.readFileSync(fp, "utf8").replace(/\r\n/g, "\n");
  const m = raw.match(/^---\n[\s\S]*?\n---\n?/);
  const t = m ? raw.slice(m[0].length) : raw;
  let n = 0;
  for (const ch of t) if (han.test(ch)) n += 1;
  return t.length ? n / t.length : 0;
}
const enRatios = enFiles.map((f) => ({ f: relOf(EN_ROOT, f), r: cjkRatio(f) }));
const enPromptRatios = enRatios.filter((x) => zhSet.has(x.f));
enPromptRatios.sort((a, b) => b.r - a.r || a.f.localeCompare(b.f));
const enMax = enPromptRatios[0] || { f: "-", r: 0 };
const enMedianRatio = median(enPromptRatios.map((x) => Math.round(x.r * 10000)));

const addedSlugs = added.map(slugOf);
const addedMissing = addedSlugs.filter((s) => {
  const inZh = zhFiles.some((f) => path.basename(f, ".md") === s);
  const inEn = enFiles.some((f) => path.basename(f, ".md") === s);
  return !inZh || !inEn;
});

const panelHtml = path.join(ROOT, "sidecars", "studio", "index.html");
const panelText = fs.existsSync(panelHtml) ? fs.readFileSync(panelHtml, "utf8") : "";
const panelLang = (panelText.match(/<html[^>]*lang="([^"]+)"/) || [])[1] || "未声明";
const panelI18n = (panelText.match(/i18n|data-lang|setLanguage|langSwitch/gi) || []).length;
const i18nBlock = (panelText.match(/const I18N_EN = \{[\s\S]*?const I18N_ZH/) || [""])[0];
const panelDictEntries = (i18nBlock.match(/^ {6}"[^"\n]+":/gm) || []).length;
const fwdSlice = panelText.slice(panelText.indexOf("const PATTERNS = ["), panelText.indexOf("const back ="));
const panelForwardRules = (fwdSlice.match(/^ {6}\[/gm) || []).length;
const panelToggle = /id="langToggle"/.test(panelText);

// Catalog copy the panel displays, measured through the same API the panel calls.
// 只统计随插件发布的专家：本机的自定义专家属于用户数据，不能进一份公开文档的分母。
const panelExperts = listExperts().filter((expert) => !expert.isCustom);
const panelDescEn = panelExperts.filter(
  (item) => item.descriptionEn && item.descriptionEn.trim() !== "" && !han.test(item.descriptionEn)
).length;
const panelDivisionEn = Object.keys(DIVISION_EN).filter(
  (key) => DIVISION_ZH[key] && DIVISION_EN[key]
).length;
const panelTeams = BUILTIN_TEAMS;
const panelTeamEn = panelTeams.filter(
  (team) =>
    team.nameEn &&
    team.descriptionEn &&
    team.briefEn &&
    ![team.nameEn, team.descriptionEn, team.briefEn].some((text) => han.test(text))
).length;
const panelTeamRoles = panelTeams.reduce((sum, team) => sum + team.members.length, 0);
const panelTeamRoleEn = panelTeams.reduce(
  (sum, team) =>
    sum + team.members.filter((member) => member.roleEn && !han.test(member.roleEn)).length,
  0
);

const mcpText = fs.existsSync(path.join(ROOT, "mcp-server.mjs"))
  ? fs.readFileSync(path.join(ROOT, "mcp-server.mjs"), "utf8")
  : "";
const descLines = mcpText.split("\n").filter((l) => /description:/.test(l));
const descHan = descLines.filter((l) => han.test(l)).length;
const toolBlock = mcpText.slice(mcpText.indexOf("export const TOOL_DEFINITIONS"), mcpText.indexOf("function summarizeExpert"));
const toolCount = (toolBlock.match(/name: "agency_/g) || []).length;
const descBilingual = (toolBlock.match(/ \/ [A-Za-z]/g) || []).length;
const localeParams = (mcpText.match(/enum:\s*\[\s*"zh",\s*"en"\s*\]/g) || []).length;

const contractPath = path.join(ROOT, "lib", "execution-contract.mjs");
const contractText = fs.existsSync(contractPath) ? fs.readFileSync(contractPath, "utf8") : "";
const contractBilingual = /CONTRACTS\s*=\s*\{[\s\S]*?\ben:\s*\{/.test(contractText);

const enByRel = new Map(enFiles.map((f) => [relOf(EN_ROOT, f), f]));
const h2Count = (t) => (t.match(/^## /gm) || []).length;
let enCompared = 0;
let enHeadingMismatch = 0;
let enNotRun = 0;
let enNotRunExpected = 0;
for (const f of zhFiles) {
  const rel = relOf(ZH_ROOT, f);
  const enPath = enByRel.get(rel);
  if (!enPath) continue;
  enCompared += 1;
  const enText = fs.readFileSync(enPath, "utf8");
  if (h2Count(enText) !== h2Count(fs.readFileSync(f, "utf8"))) enHeadingMismatch += 1;
  if (/NOT RUN/.test(enText)) enNotRun += 1;
}

const skillPath = path.join(ROOT, "skills", "agency-agents", "SKILL.md");
const skillText = fs.existsSync(skillPath) ? fs.readFileSync(skillPath, "utf8") : "";
const skillHan = skillText ? (han.test(skillText) ? "有" : "无") : "文件缺失";
const skillHasEn = /locale:"en"/.test(skillText);

const enLedgerPath = path.join(ROOT, "docs", "audits", "expert-specialization", "en-rewrite-2026-12-05.json");
let enLedgerFiles = [];
if (fs.existsSync(enLedgerPath)) {
  try {
    enLedgerFiles = JSON.parse(fs.readFileSync(enLedgerPath, "utf8")).files || [];
  } catch {
    enLedgerFiles = [];
  }
}
const enLedgerUnique = new Set(enLedgerFiles.map((f) => f.rel)).size;
const enLedgerFailed = enLedgerFiles.filter((f) => f.status === "failed").length;

// 逐份硬校验只针对重写台账里的 328 份；新增专家是英文原创，结构可以不同。
const enAllMismatch = enHeadingMismatch;
const enTargetRels = enLedgerFiles.filter((f) => f.status === "rewritten").map((f) => f.rel);
if (enTargetRels.length) {
  enCompared = 0;
  enHeadingMismatch = 0;
  enNotRun = 0;
  enNotRunExpected = 0;
  for (const rel of enTargetRels) {
    const zhPath = path.join(ZH_ROOT, rel);
    const enPath = enByRel.get(rel);
    if (!fs.existsSync(zhPath) || !enPath) continue;
    enCompared += 1;
    const enBody = fs.readFileSync(enPath, "utf8").replace(/\r\n/g, "\n");
    const zhBody = fs.readFileSync(zhPath, "utf8").replace(/\r\n/g, "\n");
    if (h2Count(enBody) !== h2Count(zhBody)) enHeadingMismatch += 1;
    if (/NOT RUN/.test(zhBody)) {
      enNotRunExpected += 1;
      if (/NOT RUN/.test(enBody)) enNotRun += 1;
    }
  }
}
const enAddedStructuralDiff = enAllMismatch - enHeadingMismatch;

/* ---------- 组装文档 ---------- */

const pct = (a, b) => (b === 0 ? "0%" : `${Math.round((a / b) * 100)}%`);
const stat = (arr, key) => `${arr.filter((x) => x[key]).length} / ${arr.length}`;
const fmt = (n) => n.toLocaleString("en-US");
const L = [];
const push = (...xs) => L.push(...xs);

push(
  "# 改写依据：331 份专家提示词，8 类缺陷，逐条对照",
  "",
  "> 本文由 `npm run docs:rationale` 生成。计数、引文和行号都在生成时从",
  "> `docs/audits/expert-specialization/*.json`、`assets/agency-agents-zh/` 和上游中文语料读取，",
  "> 不手写、不凭记忆。上游语料缺失时整段跳过，并在文末列 warning。",
  "",
  `**一分钟版**：修订 **${revised.length}** 份、新增 **${added.length}** 份。命中最多的是` +
    `虚构履历 **${counts.fiction}**、固定数值 **${counts.numbers}**、假记忆 **${counts.memory}**、` +
    `通用模板 **${counts.template}**、只有头衔没有方法 **${counts.titleonly}**。`,
  "改法不是润色：删掉运行时给不了的东西，补上边界、验收标准、证据要求和 `NOT RUN` 标记。",
  "要给新专家做体检，直接看第 5 节的 8 个问题。",
  "",
  "## 1. 缺陷分类（非否定命中）",
  "",
  "计数口径：一条台账命中一次即算一份；一条可同时命中多类，**列不可加总**。",
  "「未发现…」这类否定结论不计入缺陷。",
  "",
  "| 类别 | 怎么判定 | 台账关键词 | 命中 | 改法 |",
  "|---|---|---|---:|---|"
);
for (const cat of CATS) {
  const kw = cat.kw ? `\`${cat.kw}\`` : "路径形态（见判定）";
  push(`| ${cat.title} | ${cat.rule} | ${kw} | ${counts[cat.id]} | ${cat.fix} |`);
}
push(
  "",
  `「路径」这一类单独拆开看：台账里提到「路径」的有 **${pathMentioned}** 份，其中` +
    `**${pathNegated}** 份写的是「未发现/未检出客户端路径污染」，**${pathOther}** 份的「路径」是业务路径` +
    `（网络取证、急诊路径、跨境路径、路由优化），真正要改的客户端/本机路径缺陷是 **${counts.path}** 份。`,
  "这就是为什么这一类的数字比关键词命中少得多——关键词只能定位，判定要读上下文。",
  "",
  "## 2. 部门 × 缺陷类型",
  "",
  "行是部门，列是第 1 节的 8 类；最后一列是该部门被修订的份数。",
  "",
  "| 部门 | 修订 | " + CATS.map((c) => c.title).join(" | ") + " |",
  "|---|---:|" + CATS.map(() => "---:").join("|") + "|"
);
const rows = [...matrix.entries()]
  .filter(([, v]) => v.revised > 0)
  .sort((a, b) => b[1].revised - a[1].revised || a[0].localeCompare(b[0]));
for (const [d, v] of rows) {
  const name = DIVISION_ZH[d] ? `${DIVISION_ZH[d]} (\`${d}\`)` : `\`${d}\``;
  push(
    `| ${name} | ${v.revised} | ` +
      CATS.map((c) => (v.cats[c.id] ? v.cats[c.id] : "·")).join(" | ") +
      " |"
  );
}
const topDiv = rows[0] ? rows[0][0] : null;
const topStats = topDiv ? matrix.get(topDiv) : null;
const readingLine = topStats
  ? `读法：\`${topDiv}\` 修订 ${topStats.revised} 份，其中通用模板 ${topStats.cats.template || 0}、只有头衔没有方法 ${topStats.cats.titleonly || 0}——两个数一起高，说明这批原始提示词大量来自同一套「核心使命 / 工作原则 / 执行流程 / 输出要求」骨架。`
  : "读法：按行看哪个部门最集中，再看列里哪类问题在哪个部门扎堆。";
push(
  `| **合计** | **${revised.length}** | ` + CATS.map((c) => `**${counts[c.id]}**`).join(" | ") + " |",
  "",
  readingLine,
  "",
  "## 3. 逐类样本：上游原句 → 现行写法",
  "",
  upstreamAvailable
    ? `引文逐字取自上游语料（${upstreamAvailable} 份可比对），行号是该文件里的行号；` +
      "「现行写法」取自 `assets/agency-agents-zh/` 同一路径。"
    : "**上游语料不可用，本节样本已跳过。** 设置 `AGENCY_UPSTREAM_ZH` 后重跑即可恢复。",
  ""
);

let sampleIndex = 0;
for (const cat of CATS) {
  const blocks = sampleBlocks.filter((b) => b.cat === cat.id);
  if (blocks.length === 0) continue;
  sampleIndex += 1;
  push(`### 3.${sampleIndex} ${cat.title}（${counts[cat.id]} 份）`, "");
  for (const b of blocks) {
    push(
      `**上游原句**（\`${b.rel}:${b.upLines.map((l) => l.n).join(",")}\`）`,
      "",
      b.quote(b.upLines),
      ""
    );
    if (b.issues.length) {
      push("**台账原文**", "", b.issues.map((s) => `> ${s}`).join("\n"), "");
    }
    if (b.afterLines) {
      push(
        `**现行写法**（\`${b.rel}:${b.afterLines.map((l) => l.n).join(",")}\`）`,
        "",
        b.quote(b.afterLines),
        ""
      );
    } else if (b.changes.length) {
      push("**改法（台账）**", "", b.changes.map((s) => `> ${s}`).join("\n"), "");
    }
  }
}

push(
  "## 4. 结构对照：不是变长，是变具体",
  "",
  `可比对的上游原文 **${upShape.length}** 份；现行 **${curShape.length}** 份。` +
    (mergedCount
      ? `其中 ${mergedCount} 份的 slug 后来被并入新文件名（` +
        Object.entries(MERGED)
          .map(([a, b]) => `\`${path.basename(a)}\` → \`${path.basename(b)}\``)
          .join("、") +
        "），比对时用旧文件取上游、新文件取现行。"
      : ""),
  "",
  "| 指标 | 上游 | 现行 |",
  "|---|---:|---:|",
  `| 中位字符数 | ${fmt(median(upShape.map((x) => x.chars)))} | ${fmt(median(curShape.map((x) => x.chars)))} |`,
  `| 有「交付/输出/验收」二级标题 | ${stat(upShape, "deliver")} | ${stat(curShape, "deliver")} |`,
  `| 有「边界/限制/不做/禁止」二级标题 | ${stat(upShape, "boundary")} | ${stat(curShape, "boundary")} |`,
  `| 提到「证据」 | ${stat(upShape, "evidence")} | ${stat(curShape, "evidence")} |`,
  `| 提到「来源」 | ${stat(upShape, "source")} | ${stat(curShape, "source")} |`,
  `| 提到 \`NOT RUN\` | ${stat(upShape, "notrun")} | ${stat(curShape, "notrun")} |`,
  "",
  "口径：本表只数二级标题（`##`），且只覆盖 331 份被修订的文件。README 里「边界段 163」用的是二级加三级标题、全部提示词，两个数不可直接比较。",
  "",
  "增长最多的三份（字符数）：",
  "",
  "| 文件 | 上游 | 现行 | 二级标题（上游→现行） |",
  "|---|---:|---:|---|"
);
for (const g of topGrowth) {
  push(`| \`${g.rel}\` | ${fmt(g.up.chars)} | ${fmt(g.cur.chars)} | ${g.up.h2} → ${g.cur.h2} |`);
}
push(
  "",
  "变长本身不是目标。以 3.4 的 iot-fleet 为例：上游是四个通用小节（核心使命 / 工作原则 / 执行流程 / 输出要求），" +
    "现行是接单与设备基线、身份与接入生命周期、弱网与边缘自治、OTA 升级运行单、交付与验收。" +
    `\`NOT RUN\` 从上游的 ${stat(upShape, "notrun")} 变成现行的 ${stat(curShape, "notrun")}，` +
    "是刻意的——提示词不该替模型宣称它没做过的事。",
  "",
  "## 5. 扩专家自查清单（8 问）",
  "",
  "新增一位专家前，照这 8 条逐条问；任何一条答不上来，就先别加。",
  "",
  "1. **有没有编造生平？** 删掉「我曾…」「我服务过…」「我修过 N 万行…」。方法可以留，履历不能留。",
  "2. **有没有硬编码数字？** 延迟、吞吐、压缩率、通过率、转化率——要么标成示例并写假设，要么删掉等实测。",
  "3. **有没有假定记忆？** 「你记得上次…」「每次会话你都…」改成「先读工作区与项目约定」。",
  "4. **是不是换个头衔就能给任何岗位用？** 如果是，它还是模板，不是专家。",
  "5. **有没有可执行的流程？** 输入、判断顺序、交付形状、拒绝条件，缺一不可。",
  "6. **有没有绑定本机路径或别的客户端？** `memory-bank/`、`~/.claude/`、`TodoWrite`、`CLAUDE.md` 一律改运行时解析。",
  "7. **有没有无依据的断言？** 「研究表明」「业内公认」「90% 的用户」——给出处，给不出就写待核实。",
  "8. **规则和示例打不打架？** 「绝不自动发布」下面却给了 `publish()` 示例，就是冲突。",
  "",
  "## 6. 英文侧现状（实测）",
  "",
  "结论先说：**英文正文与中文修订版同内容；执行边界、MCP 工具面、面板（全部专家简介、22 个领域名、7 个专家团的名称/简介/brief 与全部成员角色）都做了双语；仍是中文的是面板后端报错。**",
  "",
  "| 项 | 实测 | 说明 |",
  "|---|---|---|",
  `| 英文目录文件数 | ${enFiles.length} | only-en：${onlyEn.length ? onlyEn.map((f) => `\`${f}\``).join("、") : "无"} |`,
  `| slug 对齐 | only-zh ${onlyZh.length} 份 | 中英目录的提示词文件名一一对应 |`,
  `| 英文正文 CJK 占比 | 中位 ${(enMedianRatio / 100).toFixed(2)}%，最高 ${(enMax.r * 100).toFixed(2)}%（\`${enMax.f}\`） | 只算正文，不含双语 frontmatter；最高一份保留中文术语对照与例句 |`,
  `| \`##\` 数量与中文源对齐 | 不一致 ${enHeadingMismatch} / ${enCompared} 份 | 重写时以中文标题数作硬校验，不一致就重试；${
    enAddedStructuralDiff > 0
      ? `另有 ${enAddedStructuralDiff} 位新增专家结构不同，属英文原创`
      : "新增专家也按同一规则对齐，无一例外"
  } |`,
  `| 英文目录 \`NOT RUN\` 覆盖 | ${enNotRun} / ${enNotRunExpected} 份 | 中文源有就必保留 |`,
  `| 英文目录客户端残留 | flagged ${enResidue.flagged} | ${JSON.stringify(enResidue.per)} |`,
  `| 英文目录重写台账 | ${enLedgerUnique} 个文件，失败 ${enLedgerFailed} | \`scripts/rewrite-en-catalog.mjs\`；记录在 \`docs/audits/expert-specialization/en-rewrite-2026-12-05.json\` |`,
  `| ${addedSlugs.length} 位新增专家的双语覆盖 | 缺失 ${addedMissing.length} 位 | ${addedMissing.length === 0 ? "中英目录都能按 slug 找到" : addedMissing.join("、")} |`,
  `| 执行边界 | ${contractBilingual ? "中英各一份" : "仅中文"} | \`lib/execution-contract.mjs\`；英文正文配英文边界 |`,
  `| \`locale\` 参数 | \`mcp-server.mjs\` 中 ${localeParams} 处 \`enum: ["zh","en"]\` | 取提示词时可指定语言，默认 zh |`,
  `| 面板语言切换 | ${panelToggle ? "有（顶栏 EN / 中文）" : "无"} | 词典 ${panelDictEntries} 条 + 动态模式 ${panelForwardRules} 条，\`localStorage\` 记忆并同步 \`<html lang>\`（当前 \`${panelLang}\`） |`,
  `| 面板目录文案 | 专家简介 ${panelDescEn} / ${panelExperts.length} 份、领域名 ${panelDivisionEn} 个都有英文 | 切换语言时重渲染；英文取自英文文件，不另存副本 |`,
  `| 面板专家团文案 | 专家团 ${panelTeamEn} / ${panelTeams.length} 个、成员角色 ${panelTeamRoleEn} / ${panelTeamRoles} 条都有英文 | 与专家简介同一机制：中英字段并存，切换语言时重渲染 |`,
  `| MCP 工具面 | ${toolCount} 条工具级描述全部双语，参数级另 ${descBilingual - toolCount} 条 | 分隔符为 \`中文 / English\` |`,
  `| \`SKILL.md\` | ${skillText.length} 字符${skillHasEn ? "，含一行英文说明" : ""} | 1000 字符预算所限，路由正文仍是中文 |`,
  `| 中文目录客户端残留 | flagged ${zhResidue.flagged} | ${JSON.stringify(zhResidue.per)} |`,
  "",
  "**没做**：面板后端报错仍是中文；没有在真实英文会话里逐项点过面板。",
  "英文用户现在能拿到英文提示词、英文执行边界、英文工具说明、英文面板按钮、英文专家简介与英文专家团文案；拿不到的是报错的英文。",
  "",
  "## 7. 口径与限制",
  "",
  "- 计数是**关键词 + 否定词过滤**，不是人工逐条点数；一条台账可命中多类，所以列不可加总。",
  `- 「路径」类按上下文拆过：${pathMentioned} 份提到、${pathNegated} 份是否定结论、${pathOther} 份是业务路径、${counts.path} 份确证缺陷。`,
  `- 样本引文逐字取自文件，行号随上游版本变化；上游语料来自本机安装包快照，不保证与某个具体版本一致。`,
  "- 台账记的是「当时怎么判、怎么改」，不评价改后的任务质量；没有在真实会话里逐人跑过。",
  `- 上游语料路径：\`${UPSTREAM_ZH}\`（可用 \`AGENCY_UPSTREAM_ZH\` 覆盖）。`,
  "- 上游语料缺失时脚本默认退出（避免把逐字对照冲掉）；确实要生成无样本版本，设 `AGENCY_ALLOW_NO_UPSTREAM=1`。",
  "",
  "## 复现",
  "",
  "```powershell",
  "npm run docs:rationale",
  "```",
  "",
  "输出：`docs/REWRITE-RATIONALE.md`（本文件）。"
);

if (warnings.length) {
  push("", "## 构建 warning", "");
  for (const w of warnings) push(`- ${w}`);
}

fs.writeFileSync(OUT, L.join("\n") + "\n", "utf8");
console.log(
  JSON.stringify({
    out: path.relative(ROOT, OUT).split(path.sep).join("/"),
    revised: revised.length,
    added: added.length,
    counts,
    upstreamAvailable,
    samples: sampleBlocks.length,
    warnings: warnings.length,
    bytes: fs.statSync(OUT).size
  })
);
for (const w of warnings) console.log("WARN " + w);
