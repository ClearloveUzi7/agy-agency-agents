#!/usr/bin/env node
// Generates docs/EXPERT_CATALOG.zh-CN.md and docs/EXPERT_CATALOG.md from the live catalog.
// Nothing in those two documents is hand-written: expert rows come from listExperts(), team rows
// from BUILTIN_TEAMS, and "original / added" from the additions ledgers.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { listExperts, DIVISION_ZH, DIVISION_EN } from "../lib/catalog.mjs";
import { BUILTIN_TEAMS } from "../lib/teams.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LEDGER_DIR = "docs/audits/expert-specialization";
export const ROUNDS = Object.freeze([
  { id: "r1", file: "additions-2026-12-05.json", labelZh: "第一轮", labelEn: "round 1" },
  { id: "r2", file: "additions-2026-12-05-r2.json", labelZh: "第二轮", labelEn: "round 2" },
  { id: "r3", file: "additions-2026-12-05-r3.json", labelZh: "第三轮", labelEn: "round 3" },
  { id: "r4", file: "additions-2026-12-08-r4.json", labelZh: "第四轮", labelEn: "round 4" },
  { id: "r5", file: "additions-2026-12-08-r5.json", labelZh: "第五轮", labelEn: "round 5" },
  { id: "r6", file: "additions-2026-12-09-r6.json", labelZh: "第六轮", labelEn: "round 6" },
  { id: "r7", file: "additions-2026-12-10-r7.json", labelZh: "第七轮", labelEn: "round 7" },
  { id: "r8", file: "additions-2026-12-11-r8.json", labelZh: "第八轮", labelEn: "round 8" },
  { id: "r9", file: "additions-2026-12-11-r9.json", labelZh: "第九轮", labelEn: "round 9" }
]);

/** Display order of the 22 divisions: the left column of the README table, then the right one. */
export const DIVISION_ORDER = Object.freeze([
  "engineering", "specialized", "marketing", "game-development", "gis", "security",
  "design", "testing", "finance", "healthcare", "legal",
  "sales", "academic", "paid-media", "project-management", "support", "company",
  "product", "spatial-computing", "supply-chain", "hr", "research"
]);

/**
 * Where each built-in team comes from, measured against the DSH plugin this project ported
 * (dsh-agency-agents 1.4.3, five built-in teams of three members each).
 * - kept:      same name as a DSH team; membership re-planned for this plugin
 * - reshaped:  DSH team kept as the starting point, renamed and given new members
 * - new:       no DSH counterpart; first shipped in this plugin
 */
export const TEAM_ORIGIN = Object.freeze({
  "tech-review": {
    kind: "kept", since: "1.0.0", dshId: "team-technical", dshNameZh: "技术方案评审团", dshNameEn: "Technical Design Review Board",
    dshMembers: ["engineering-software-architect", "security-appsec-engineer", "testing-reality-checker"]
  },
  "product-launch": {
    kind: "reshaped", since: "1.0.0", dshId: "team-product", dshNameZh: "产品方案评审团", dshNameEn: "Product Review Team",
    dshMembers: ["product-manager", "design-ux-researcher", "engineering-software-architect"]
  },
  "security-audit": { kind: "new", since: "1.0.0" },
  "fullstack-delivery": { kind: "new", since: "1.0.0" },
  "content-planning": {
    kind: "kept", since: "1.1.0", dshId: "team-content", dshNameZh: "内容选题策划团", dshNameEn: "Content Planning Team",
    dshMembers: ["marketing-content-creator", "marketing-growth-hacker", "research-synthesist"]
  },
  "data-diagnostics": {
    kind: "kept", since: "1.1.0", dshId: "team-data", dshNameZh: "数据分析诊断团", dshNameEn: "Data Diagnostics Team",
    dshMembers: ["engineering-data-engineer", "support-analytics-reporter", "engineering-data-visualization-engineer"]
  },
  "topic-research": {
    kind: "kept", since: "1.1.0", dshId: "team-research", dshNameZh: "专题研究专家团", dshNameEn: "Topic Research Panel",
    dshMembers: ["research-synthesist", "product-trend-researcher", "specialized-strategy-duel-agent"]
  }
});

const KIND_ZH = { kept: "原版沿用", reshaped: "原版改造", new: "本项目新增" };
const KIND_EN = { kept: "from DSH", reshaped: "reshaped from DSH", new: "new here" };

function slugOfLedgerPath(p) {
  return path.basename(String(p)).replace(/\.md$/, "");
}

/** @returns {Map<string, {round: string, file: string}>} slug → ledger */
export function loadAddedSlugs() {
  const map = new Map();
  for (const round of ROUNDS) {
    const entries = JSON.parse(fs.readFileSync(path.join(ROOT, LEDGER_DIR, round.file), "utf8"));
    for (const entry of entries) {
      const slug = slugOfLedgerPath(entry.path);
      if (map.has(slug)) throw new Error(`${slug} is listed in two addition ledgers`);
      map.set(slug, { round: round.id, file: round.file });
    }
  }
  return map;
}

/** Everything the documents and the tests need, computed once. */
export function buildData() {
  const added = loadAddedSlugs();
  const experts = listExperts().filter((e) => !e.isCustom);
  const bySlug = new Map(experts.map((e) => [e.slug, e]));
  for (const slug of added.keys()) {
    if (!bySlug.has(slug)) throw new Error(`addition ledger lists ${slug}, which is not in the catalog`);
  }
  for (const slug of bySlug.keys()) {
    const fileZh = path.join(ROOT, "assets/agency-agents-zh", bySlug.get(slug).division, `${slug}.md`);
    const fileEn = path.join(ROOT, "assets/agency-agents", bySlug.get(slug).division, `${slug}.md`);
    if (!fs.existsSync(fileZh) || !fs.existsSync(fileEn)) throw new Error(`${slug} is missing one of its two prompt files`);
  }
  const divisions = DIVISION_ORDER.map((id) => {
    const members = experts.filter((e) => e.division === id);
    const fresh = members.filter((e) => added.has(e.slug)).length;
    return { id, total: members.length, original: members.length - fresh, added: fresh };
  });
  const seen = new Set(experts.map((e) => e.division));
  for (const d of seen) if (!DIVISION_ORDER.includes(d)) throw new Error(`division ${d} is missing from DIVISION_ORDER`);
  if (divisions.some((d) => d.total === 0)) throw new Error("DIVISION_ORDER names a division with no experts");

  const teams = BUILTIN_TEAMS.map((team) => {
    const origin = TEAM_ORIGIN[team.id];
    if (!origin) throw new Error(`team ${team.id} has no entry in TEAM_ORIGIN`);
    const members = team.members.map((m) => {
      const expert = bySlug.get(m.slug);
      if (!expert) throw new Error(`team ${team.id} lists ${m.slug}, which is not in the catalog`);
      return { slug: m.slug, role: m.role, roleEn: m.roleEn, addedRound: added.get(m.slug)?.round ?? null, expert };
    });
    const dshMembers = (origin.dshMembers ?? []).map((slug) => {
      if (!bySlug.has(slug)) throw new Error(`DSH member ${slug} of ${team.id} is not in the catalog`);
      return slug;
    });
    const shared = dshMembers.filter((slug) => team.members.some((m) => m.slug === slug));
    return { ...team, origin, members, dshMembers, sharedWithDsh: shared };
  });

  const totals = {
    experts: experts.length,
    added: added.size,
    original: experts.length - added.size,
    divisions: divisions.length,
    teams: teams.length,
    teamsKept: teams.filter((t) => t.origin.kind === "kept").length,
    teamsReshaped: teams.filter((t) => t.origin.kind === "reshaped").length,
    teamsNew: teams.filter((t) => t.origin.kind === "new").length
  };
  return { experts, added, divisions, teams, totals };
}

function cell(text) {
  return String(text ?? "").replace(/\s+/g, " ").replace(/\|/g, "\\|").trim();
}

/** First clause of a description, cut at a punctuation mark so the row stays one line. */
export function oneLine(text, locale) {
  const limit = locale === "zh" ? 64 : 150;
  let s = String(text ?? "").replace(/\s+/g, " ").trim();
  const stop = locale === "zh" ? /[。]/ : /(?<=[.!?])\s/;
  const m = s.match(stop);
  if (m && m.index !== undefined && m.index > 0) s = s.slice(0, m.index);
  if (s.length > limit) {
    const head = s.slice(0, limit);
    const cutMarks = locale === "zh" ? ["，", "；", "——", "、", "：", "："] : [", ", "; ", " — ", " - ", ": "];
    let cut = -1;
    for (const mark of cutMarks) cut = Math.max(cut, head.lastIndexOf(mark));
    s = (cut > limit * 0.45 ? head.slice(0, cut) : head).replace(/[\s,;:：，；]+$/, "") + "…";
  }
  return s;
}

function originLabelZh(round) {
  return round ? `新增 ${round}` : "原有";
}
function originLabelEn(round) {
  return round ? `added (${round})` : "original";
}

/** The Markdown document for one locale. Exported so the test can compare it with the file on disk. */
export function renderCatalog(locale, data = buildData()) {
  const zh = locale === "zh";
  const t = data.totals;
  // Per-round additions, derived from the ledgers so a new round needs no prose edit.
  const roundCounts = ROUNDS.map((round) => ({
    zh: round.labelZh,
    en: round.labelEn,
    n: [...data.added.values()].filter((x) => x.round === round.id).length
  })).filter((x) => x.n > 0);
  const L = {
    title: zh ? "专家名录与专家团名单" : "Expert and Team Roster",
    intro: zh
      ? `本页由 \`npm run docs:catalog\`（\`scripts/build-catalog.mjs\`）从目录生成，不要手改。专家行取自 \`listExperts()\`，专家团行取自 \`lib/teams.mjs\`，「原有 / 新增」取自 ${ROUNDS.length} 份新增台账。`
      : `Generated by \`npm run docs:catalog\` (\`scripts/build-catalog.mjs\`) from the catalog; do not edit by hand. Expert rows come from \`listExperts()\`, team rows from \`lib/teams.mjs\`, and "original / added" from the ${ROUNDS.length} addition ledgers.`,
    summary: zh
      ? `共 **${t.experts} 位专家**：原有 **${t.original} 位**（移植自 DSH 原版插件的 331 份，其中 3 组重复各并成 1 位，保留 ${t.original} 份），新增 **${t.added} 位**（${roundCounts.map((x) => `${x.zh} ${x.n}`).join("、")}）。共 **${t.teams} 支内置专家团**：原版沿用 ${t.teamsKept} 支、原版改造 ${t.teamsReshaped} 支、本项目新增 ${t.teamsNew} 支。`
      : `**${t.experts} experts**: **${t.original} original** (ported from the DSH plugin's 331 prompts, with three duplicate pairs merged into one each) and **${t.added} added** (${roundCounts.map((x) => `${x.n} in ${x.en}`).join(", ")}). **${t.teams} built-in teams**: ${t.teamsKept} carried over from DSH, ${t.teamsReshaped} reshaped from a DSH team, ${t.teamsNew} new in this plugin.`,
    byDivision: zh ? "按部门" : "By division",
    expert: zh ? "专家" : "Expert",
    does: zh ? "做什么" : "What it does",
    source: zh ? "来源" : "Source",
    total: zh ? "合计" : "Total",
    original: zh ? "原有" : "Original",
    added: zh ? "新增" : "Added",
    teams: zh ? "内置专家团" : "Built-in teams",
    team: zh ? "专家团" : "Team",
    shape: zh ? "形态" : "Shape",
    from: zh ? "来源" : "Origin",
    since: zh ? "本插件起始版本" : "Available since",
    members: zh ? "成员数" : "Members",
    role: zh ? "在团内负责" : "Role in the team",
    memberSource: zh ? "成员来源" : "Member origin",
    dshTeam: zh ? "DSH 原版里的团" : "DSH team it comes from",
    dshMembers: zh ? "DSH 原版成员" : "DSH members",
    shared: zh ? "两版都有的成员" : "Members in both versions",
    newNote: zh
      ? "本项目新增，DSH 原版没有对应的团。"
      : "New in this plugin; the DSH original has no counterpart.",
    use: zh ? "用途" : "Use it for",
    unit: zh ? "位" : ""
  };
  const divisionName = (id) => (zh ? DIVISION_ZH[id] : DIVISION_EN[id]) ?? id;
  const out = [];
  out.push(`# ${L.title}`, "", `> ${L.intro}`, "", L.summary, "", `## ${L.byDivision}`, "");
  out.push(`| ${zh ? "部门" : "Division"} | ${L.total} | ${L.original} | ${L.added} |`);
  out.push("| --- | ---: | ---: | ---: |");
  for (const d of data.divisions) {
    out.push(`| \`${d.id}\` ${divisionName(d.id)} | ${d.total} | ${d.original} | ${d.added} |`);
  }
  out.push(`| **${zh ? "合计" : "All"}** | **${t.experts}** | **${t.original}** | **${t.added}** |`, "");
  for (const d of data.divisions) {
    const members = data.experts.filter((e) => e.division === d.id);
    const count = zh ? `${d.total} 位（原有 ${d.original} · 新增 ${d.added}）` : `${d.total} (${d.original} original · ${d.added} added)`;
    out.push(`<details>`, `<summary><code>${d.id}</code> ${divisionName(d.id)} · ${count}</summary>`, "");
    out.push(`| ${L.expert} | \`slug\` | ${L.does} | ${L.source} |`, "| --- | --- | --- | --- |");
    for (const e of members) {
      const round = data.added.get(e.slug)?.round ?? null;
      const name = zh ? e.name : e.nameEn || e.name;
      const desc = oneLine(zh ? e.description : e.descriptionEn || e.description, locale);
      out.push(`| ${cell(name)} | \`${e.slug}\` | ${cell(desc)} | ${zh ? originLabelZh(round) : originLabelEn(round)} |`);
    }
    out.push("", `</details>`, "");
  }

  out.push(`## ${L.teams}`, "");
  out.push(`| ${L.team} | \`id\` | ${L.shape} | ${L.from} | ${L.since} | ${L.members} | ${L.use} |`);
  out.push("| --- | --- | --- | --- | --- | ---: | --- |");
  for (const team of data.teams) {
    const name = zh ? team.name : team.nameEn || team.name;
    const kind = zh ? KIND_ZH[team.origin.kind] : KIND_EN[team.origin.kind];
    const desc = zh ? team.description : team.descriptionEn || team.description;
    out.push(`| ${cell(name)} | \`${team.id}\` | \`${team.mode}\` | ${kind} | ${team.origin.since} | ${team.members.length} | ${cell(desc)} |`);
  }
  out.push("");
  for (const team of data.teams) {
    const o = team.origin;
    const name = zh ? team.name : team.nameEn || team.name;
    out.push(`### ${name} \`${team.id}\``, "");
    if (o.kind === "new") {
      out.push(L.newNote, "");
    } else {
      const dshName = zh ? o.dshNameZh : o.dshNameEn;
      const dshIds = o.dshMembers.map((s) => `\`${s}\``).join("、");
      const sharedIds = team.sharedWithDsh.map((s) => `\`${s}\``).join("、") || (zh ? "无" : "none");
      if (o.kind === "kept") {
        out.push(zh
          ? `DSH 原版有同名专家团「${dshName}」（\`${o.dshId}\`，${o.dshMembers.length} 位成员：${dshIds}）。本插件保留团名和用途，成员按 Antigravity 的执行方式重新编排；两版都有的成员：${sharedIds}。`
          : `The DSH original has a team with the same name, ${dshName} (\`${o.dshId}\`, ${o.dshMembers.length} members: ${dshIds}). This plugin keeps the name and purpose and re-plans the members for how Antigravity runs teams. Members in both versions: ${sharedIds}.`, "");
      } else {
        out.push(zh
          ? `以 DSH 原版的「${dshName}」（\`${o.dshId}\`，${o.dshMembers.length} 位成员：${dshIds}）为起点，改名为「${team.name}」并扩充成员，从「评审产品方案」扩展到「评审上线准备」。两版都有的成员：${sharedIds}。`
          : `Starts from the DSH team ${dshName} (\`${o.dshId}\`, ${o.dshMembers.length} members: ${dshIds}), renamed to ${team.nameEn} and given more members, widening "review a product plan" to "review launch readiness". Members in both versions: ${sharedIds}.`, "");
      }
    }
    out.push(`| ${L.expert} | \`slug\` | ${L.role} | ${L.memberSource} |`, "| --- | --- | --- | --- |");
    for (const m of team.members) {
      const mName = zh ? m.expert.name : m.expert.nameEn || m.expert.name;
      out.push(`| ${cell(mName)} | \`${m.slug}\` | ${cell(zh ? m.role : m.roleEn || m.role)} | ${zh ? originLabelZh(m.addedRound) : originLabelEn(m.addedRound)} |`);
    }
    out.push("");
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}

export function buildDocuments() {
  return {
    "docs/EXPERT_CATALOG.zh-CN.md": renderCatalog("zh"),
    "docs/EXPERT_CATALOG.md": renderCatalog("en")
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const docs = buildDocuments();
  for (const [rel, text] of Object.entries(docs)) {
    fs.writeFileSync(path.join(ROOT, rel), text, "utf8");
    console.log(`wrote ${rel} (${(Buffer.byteLength(text) / 1024).toFixed(1)} KB)`);
  }
}
