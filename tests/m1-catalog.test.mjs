import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, it } from "node:test";
import {
  DIVISION_ZH,
  getExpertPrompt,
  listExperts,
  resolveAssetRoots,
  searchExperts
} from "../lib/catalog.mjs";
import {
  parseFrontmatter,
  sanitizePrompt,
  stripBom,
  unquote
} from "../lib/frontmatter.mjs";
import {
  deleteCustomExpert,
  getDataDir,
  loadState,
  recordUsage,
  saveState,
  setPinned,
  setExpertEnabled,
  setExpertModel,
  upsertCustomExpert
} from "../lib/state.mjs";
import { bindingWarning, detectToolNeed, textOnlyNote } from "../lib/tool-need.mjs";
import { clearAliasCache, loadAliases, resolveAlias } from "../lib/aliases.mjs";
import { BUILTIN_TEAMS, MAX_TEAM_MEMBERS, upsertTeam } from "../lib/teams.mjs";

let tempDir;
let prevDataDir;
let prevCatalogRoot;

beforeEach(() => {
  prevDataDir = process.env.AGY_AGENCY_DATA_DIR;
  prevCatalogRoot = process.env.AGENCY_CATALOG_ROOT;
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "agy-agency-m1-"));
  process.env.AGY_AGENCY_DATA_DIR = path.join(tempDir, "data");
  delete process.env.AGENCY_CATALOG_ROOT;
});

afterEach(() => {
  if (prevDataDir === undefined) {
    delete process.env.AGY_AGENCY_DATA_DIR;
  } else {
    process.env.AGY_AGENCY_DATA_DIR = prevDataDir;
  }
  if (prevCatalogRoot === undefined) {
    delete process.env.AGENCY_CATALOG_ROOT;
  } else {
    process.env.AGENCY_CATALOG_ROOT = prevCatalogRoot;
  }
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe("frontmatter helpers", () => {
  it("strips UTF-8 BOM and paired quotes and neutralizes template braces", () => {
    assert.equal(stripBom("\uFEFFhello"), "hello");
    assert.equal(stripBom("plain"), "plain");
    assert.equal(unquote(' "hello" '), "hello");
    assert.equal(unquote(" 'world' "), "world");
    assert.equal(unquote(`"mismatch'`), `"mismatch'`);
    assert.equal(sanitizePrompt("Hi {{user_name}}!"), "Hi { {user_name} }!");
  });

  it("parses YAML frontmatter and handles missing frontmatter", () => {
    const withFm = parseFrontmatter(
      '\uFEFF---\nname: "Demo Agent"\ndescription: \'Test desc\'\nemoji: 🧪\ncolor: "#123456"\n---\n\nBody {{x}}'
    );
    assert.deepEqual(withFm, {
      name: "Demo Agent",
      description: "Test desc",
      emoji: "🧪",
      color: "#123456",
      body: "Body {{x}}"
    });

    const withoutFm = parseFrontmatter("\uFEFFPlain markdown body");
    assert.deepEqual(withoutFm, { body: "Plain markdown body" });
  });
});

describe("catalog and search", () => {
  it("loads at least 300 built-in experts across all 22 divisions without full prompt bodies", () => {
    assert.equal(Object.keys(DIVISION_ZH).length, 22);
    const experts = listExperts();
    assert.ok(experts.length >= 300, `Expected >= 300 experts, got ${experts.length}`);

    const divisions = new Set(experts.map((item) => item.division));
    assert.equal(divisions.size, 22);

    const sample = experts.find((item) => item.slug === "engineering-ai-engineer");
    assert.ok(sample);
    assert.equal(sample.division, "engineering");
    assert.equal(sample.divisionZh, "工程");
    assert.match(sample.avatar, /^branding\/expert-cartoon-.*\.jpg$/);
    assert.equal("prompt" in sample, false);
  });

  it("filters experts by query, division, enabled state, and respects limit", () => {
    const limited = searchExperts({ division: "engineering", limit: 5 });
    assert.ok(limited.total >= 50);
    assert.equal(limited.items.length, 5);
    assert.ok(limited.items.every((item) => item.division === "engineering"));

    const byQuery = searchExperts({ query: "AI 工程师", division: "engineering", limit: 10 });
    assert.ok(byQuery.total >= 1);
    assert.ok(byQuery.items.some((item) => item.slug === "engineering-ai-engineer"));

    setExpertEnabled("engineering-ai-engineer", false);
    const enabledOnly = searchExperts({
      query: "engineering-ai-engineer",
      onlyEnabled: true,
      limit: 10
    });
    assert.equal(enabledOnly.total, 0);
  });

  it("reads prompt by slug or unique name, falls back on missing locale, and blocks path traversal", () => {
    const zh = getExpertPrompt("engineering-ai-engineer", "zh");
    assert.equal(zh.slug, "engineering-ai-engineer");
    assert.equal(zh.locale, "zh");
    assert.match(zh.prompt, /AI 工程师/);

    const en = getExpertPrompt("engineering-ai-engineer", "en");
    assert.equal(en.locale, "en");
    assert.match(en.prompt, /AI Engineer/);
    // English locale must not inherit Chinese metadata
    assert.match(en.description, /machine learning|AI\/ML|ML model/i);
    assert.doesNotMatch(en.description, /[\u4e00-\u9fa5]{4,}/);

    const byName = getExpertPrompt("AI 工程师", "zh");
    assert.equal(byName.slug, "engineering-ai-engineer");

    assert.throws(() => getExpertPrompt("../etc/passwd"), /Unsafe|Invalid/);
    assert.throws(() => getExpertPrompt("..\\etc\\passwd"), /Unsafe|Invalid/);
    assert.throws(() => getExpertPrompt("engineering/engineering-ai-engineer"), /Unsafe|Invalid/);
    assert.throws(() => getExpertPrompt("nonexistent-expert-slug"), /not found/i);

    const customRoot = path.join(tempDir, "catalog");
    fs.mkdirSync(path.join(customRoot, "agency-agents-zh", "engineering"), { recursive: true });
    fs.mkdirSync(path.join(customRoot, "agency-agents", "engineering"), { recursive: true });
    fs.writeFileSync(
      path.join(customRoot, "agency-agents", "engineering", "en-only-expert.md"),
      "---\nname: English Only\ndescription: Fallback test\n---\nHello {{template}}",
      "utf8"
    );
    process.env.AGENCY_CATALOG_ROOT = customRoot;
    const roots = resolveAssetRoots();
    assert.equal(roots.zhRoot, path.join(customRoot, "agency-agents-zh"));

    const fallback = getExpertPrompt("en-only-expert", "zh");
    assert.equal(fallback.locale, "en");
    assert.equal(fallback.prompt, "Hello { {template} }");
  });
});

describe("catalog index cache", () => {
  it("returns copies, and notices a prompt file added to the same division directory", () => {
    const root = path.join(tempDir, "cache-catalog");
    const dir = path.join(root, "agency-agents-zh", "engineering");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, "cache-probe-one.md"),
      "---\nname: 缓存探针一号\ndescription: 第一次\n---\n正文",
      "utf8"
    );

    process.env.AGENCY_CATALOG_ROOT = root;
    const first = listExperts();
    assert.equal(first.filter((item) => item.slug === "cache-probe-one").length, 1);

    // A second call comes from the cache. It must still be a fresh array of fresh objects:
    // a caller that decorates an entry must not hand that decoration to the next caller.
    const second = listExperts();
    assert.notEqual(second, first, "listExperts() handed back the cached array itself");
    assert.notEqual(second[0], first[0], "listExperts() handed back a cached expert object itself");
    assert.deepEqual(second, first);

    // Adding a file changes the directory, so the signature changes and the index is rebuilt.
    fs.writeFileSync(
      path.join(dir, "cache-probe-two.md"),
      "---\nname: 缓存探针二号\ndescription: 第二次\n---\n正文",
      "utf8"
    );
    const third = listExperts();
    assert.equal(third.filter((item) => item.slug === "cache-probe-two").length, 1);
    assert.equal(third.filter((item) => item.slug === "cache-probe-one").length, 1);
  });
});

describe("state persistence and custom experts", () => {
  it("supports enable/disable, model binding, and custom expert CRUD in isolated AGY_AGENCY_DATA_DIR", () => {
    assert.equal(getDataDir(), path.join(tempDir, "data"));
    assert.deepEqual(loadState(), {
      disabledSlugs: [],
      favorites: [],
      pinnedExperts: [],
      pinnedTeams: [],
      hiddenRouterExamples: [],
      theme: "auto",
      usage: { experts: {}, teams: {} },
      expertModels: {},
      customExperts: []
    });

    setExpertEnabled("engineering-ai-engineer", false);
    assert.deepEqual(loadState().disabledSlugs, ["engineering-ai-engineer"]);
    setExpertEnabled("engineering-ai-engineer", true);
    assert.deepEqual(loadState().disabledSlugs, []);

    setExpertModel("engineering-ai-engineer", {
      providerId: "openai",
      model: "gpt-4o"
    });
    assert.deepEqual(loadState().expertModels["engineering-ai-engineer"], {
      providerId: "openai",
      model: "gpt-4o"
    });
    setExpertModel("engineering-ai-engineer", null);
    assert.equal(loadState().expertModels["engineering-ai-engineer"], undefined);

    saveState({ favorites: ["engineering-ai-engineer"] });
    assert.deepEqual(loadState().favorites, ["engineering-ai-engineer"]);

    setPinned("expert", "engineering-ai-engineer", true);
    assert.deepEqual(loadState().pinnedExperts, ["engineering-ai-engineer"]);
    setPinned("expert", "engineering-ai-engineer", false);
    assert.deepEqual(loadState().pinnedExperts, []);

    setPinned("team", "content-topic-lab", true);
    assert.deepEqual(loadState().pinnedTeams, ["content-topic-lab"]);
    setPinned("team", "content-topic-lab", false);
    assert.deepEqual(loadState().pinnedTeams, []);

    recordUsage("expert", "engineering-ai-engineer");
    recordUsage("expert", "engineering-ai-engineer");
    recordUsage("team", "content-topic-lab");
    assert.equal(loadState().usage.experts["engineering-ai-engineer"].count, 2);
    assert.equal(loadState().usage.teams["content-topic-lab"].count, 1);
    assert.ok(loadState().usage.experts["engineering-ai-engineer"].lastUsedAt);

    upsertCustomExpert({
      slug: "custom-security-auditor",
      name: "自定义安全审计师",
      nameEn: "Custom Security Auditor",
      description: "审计内部接口权限",
      emoji: "🛡️",
      color: "red",
      division: "security",
      prompt: "你是审计专家，输入为 {{payload}}"
    });

    const found = searchExperts({ query: "custom-security-auditor", division: "security" });
    assert.equal(found.total, 1);
    assert.equal(found.items[0].isCustom, true);

    const loadedCustom = getExpertPrompt("custom-security-auditor");
    assert.equal(loadedCustom.prompt, "你是审计专家，输入为 { {payload} }");

    upsertCustomExpert({
      slug: "custom-security-auditor",
      name: "自定义安全审计师 v2",
      description: "更新版",
      division: "security",
      prompt: "新版提示词"
    });
    assert.equal(getExpertPrompt("custom-security-auditor").name, "自定义安全审计师 v2");

    // Ambiguous name check across two custom experts
    upsertCustomExpert({
      slug: "dup-name-1",
      name: "重名测试专家",
      division: "engineering",
      prompt: "p1"
    });
    upsertCustomExpert({
      slug: "dup-name-2",
      name: "重名测试专家",
      division: "engineering",
      prompt: "p2"
    });
    assert.throws(() => getExpertPrompt("重名测试专家"), /Ambiguous expert name/);

    deleteCustomExpert("custom-security-auditor");
    deleteCustomExpert("dup-name-1");
    deleteCustomExpert("dup-name-2");
    assert.equal(loadState().customExperts.length, 0);
  });

  it("marks tool-dependent experts and warns only while they are bound", () => {
    // Built-ins are marked by front matter alone; none of them declares the flag today.
    assert.equal(listExperts().filter((e) => !e.isCustom && e.needsTools).length, 0);

    const prompt = "抓取今日榜单并落盘为 HTML 文件";
    const find = (slug) => listExperts().find((e) => e.slug === slug);

    // Not stated by the author: inferred from the prompt, and silent while unbound.
    upsertCustomExpert({
      slug: "custom-trend-watcher",
      name: "榜单观察员",
      division: "marketing",
      prompt
    });
    assert.equal(find("custom-trend-watcher").needsTools, true);
    assert.equal(bindingWarning(find("custom-trend-watcher")), "");
    assert.equal(bindingWarning({ needsTools: true, modelBinding: null }), "");
    assert.equal(bindingWarning({ needsTools: false, modelBinding: { providerId: "p" } }), "");

    setExpertModel("custom-trend-watcher", { providerId: "p1", model: "m1" });
    assert.match(bindingWarning(find("custom-trend-watcher")), /纯文本/);
    assert.match(bindingWarning(find("custom-trend-watcher"), "en"), /text-only/);
    assert.equal(getExpertPrompt("custom-trend-watcher").needsTools, true);
    setExpertModel("custom-trend-watcher", null);

    // An explicit "no" beats the word test and survives a later edit that omits the flag.
    upsertCustomExpert({
      slug: "custom-trend-watcher",
      name: "榜单观察员",
      division: "marketing",
      prompt,
      needsTools: false
    });
    assert.equal(find("custom-trend-watcher").needsTools, false);
    upsertCustomExpert({
      slug: "custom-trend-watcher",
      name: "榜单观察员 v2",
      division: "marketing",
      prompt
    });
    assert.equal(find("custom-trend-watcher").name, "榜单观察员 v2");
    assert.equal(find("custom-trend-watcher").needsTools, false);

    // An explicit "yes" stands even when the prompt has no telling word.
    upsertCustomExpert({
      slug: "custom-trend-watcher",
      name: "榜单观察员",
      division: "marketing",
      prompt: "你是一名编辑",
      needsTools: true
    });
    assert.equal(find("custom-trend-watcher").needsTools, true);

    assert.equal(detectToolNeed("给出三条文案建议"), false);
    assert.equal(detectToolNeed("浏览器兼容性评审"), false);
    assert.equal(detectToolNeed("用 curl 抓取页面"), true);
    assert.equal(detectToolNeed(""), false);
    assert.match(textOnlyNote("zh"), /纯文本/);
    assert.match(textOnlyNote("en"), /text-only/);

    deleteCustomExpert("custom-trend-watcher");
  });
});

describe("state pin/usage upgrade path", () => {
  it("loads a legacy state.json without pin or usage fields", () => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "agy-agency-legacy-"));
    const prev = process.env.AGY_AGENCY_DATA_DIR;
    process.env.AGY_AGENCY_DATA_DIR = path.join(tempRoot, "data");
    try {
      fs.mkdirSync(path.join(tempRoot, "data"), { recursive: true });
      fs.writeFileSync(
        path.join(tempRoot, "data", "state.json"),
        JSON.stringify({
          disabledSlugs: ["legacy-disabled"],
          favorites: ["legacy-favorite"],
          expertModels: {},
          customExperts: []
        }),
        "utf8"
      );
      const state = loadState();
      assert.deepEqual(state.disabledSlugs, ["legacy-disabled"]);
      assert.deepEqual(state.favorites, ["legacy-favorite"]);
      assert.deepEqual(state.pinnedExperts, []);
      assert.deepEqual(state.pinnedTeams, []);
      assert.deepEqual(state.usage, { experts: {}, teams: {} });
    } finally {
      if (prev === undefined) {
        delete process.env.AGY_AGENCY_DATA_DIR;
      } else {
        process.env.AGY_AGENCY_DATA_DIR = prev;
      }
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  });
});

describe("zh/en prompt parity", () => {
  // 这两份目录是同一批专家的两个语言版本，项目文档里写着「## 数量一致」。
  // 在补这个测试之前，13 位专家的英文版整段缺失（5 位缺「常见翻车点」、8 位缺「输入清单」），
  // 而没有任何测试会红——文档里的不变量必须由测试来守，否则它只是愿望。
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

  const walk = (dir, base, out = []) => {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) {
        walk(full, base, out);
      } else if (name.endsWith(".md")) {
        out.push(path.relative(base, full));
      }
    }
    return out;
  };

  const read = (p) => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
  const headingCount = (text) => (text.match(/^## /gm) || []).length;

  it("keeps every English prompt structurally aligned with its Chinese counterpart", () => {
    const zhRoot = path.join(repoRoot, "assets", "agency-agents-zh");
    const enRoot = path.join(repoRoot, "assets", "agency-agents");
    const pairs = walk(zhRoot, zhRoot);

    assert.ok(pairs.length >= 300, `expected the Chinese catalog, found ${pairs.length} files`);

    const problems = [];
    for (const rel of pairs) {
      const enPath = path.join(enRoot, rel);
      if (!fs.existsSync(enPath)) {
        problems.push(`${rel}: English prompt missing`);
        continue;
      }
      const zhHeadings = headingCount(read(path.join(zhRoot, rel)));
      const enHeadings = headingCount(read(enPath));
      if (zhHeadings !== enHeadings) {
        problems.push(`${rel}: ${zhHeadings} Chinese headings vs ${enHeadings} English headings`);
      }
    }

    assert.deepEqual(problems, [], `zh/en heading drift:\n${problems.join("\n")}`);
  });
});

describe("short summon aliases", () => {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

  it("resolves a generated alias, a curated Chinese alias, and any casing", () => {
    const long = getExpertPrompt("engineering-backend-architect", "zh");
    const short = getExpertPrompt("backend-architect", "zh");
    assert.equal(short.slug, "engineering-backend-architect");
    assert.equal(short.prompt, long.prompt);

    assert.equal(getExpertPrompt("Backend-Architect", "zh").slug, short.slug);
    assert.equal(getExpertPrompt("面试校准", "zh").slug, "hr-hiring-scorecard-calibrator");
    assert.equal(getExpertPrompt("软著", "zh").slug, "legal-software-copyright-specialist");

    // An alias never beats a real slug: the slug is looked up first.
    assert.equal(resolveAlias("product-manager"), null);
    assert.equal(getExpertPrompt("product-manager").slug, "product-manager");

    assert.throws(() => getExpertPrompt("no-such-alias"), /not found/i);
    // Two divisions end in `threat-detection-engineer`, so the tail is deliberately not an
    // alias: a short name that silently picks one of them would be worse than the full slug.
    assert.equal(resolveAlias("threat-detection-engineer"), null);
    assert.throws(() => getExpertPrompt("threat-detection-engineer"), /not found/i);
  });

  it("keeps assets/aliases.json derivable from the catalog and collision-free", () => {
    const check = spawnSync(process.execPath, ["scripts/build-aliases.mjs", "--check"], {
      cwd: repoRoot,
      encoding: "utf8"
    });
    assert.equal(
      check.status,
      0,
      `assets/aliases.json drifted from the catalog — run: node scripts/build-aliases.mjs\n${check.stderr || check.stdout}`
    );

    clearAliasCache();
    const { generated, curated } = loadAliases();
    const experts = listExperts();
    const slugs = new Set(experts.map((item) => item.slug));
    const names = new Set(experts.flatMap((item) => [item.name, item.nameEn]).filter(Boolean));

    assert.ok(
      Object.keys(generated).length >= 250,
      `expected a few hundred short names, got ${Object.keys(generated).length}`
    );
    for (const [alias, slug] of Object.entries({ ...generated, ...curated })) {
      assert.ok(slugs.has(slug), `alias ${alias} points at a missing expert: ${slug}`);
      assert.equal(slugs.has(alias), false, `alias ${alias} shadows a real slug`);
      assert.equal(names.has(alias), false, `alias ${alias} shadows a display name`);
    }
    for (const alias of Object.keys(curated)) {
      assert.match(alias, /[\u4e00-\u9fff]/, `curated alias ${alias} should be a hand-written Chinese name`);
    }
  });

  it("resolves aliases case-insensitively without touching slugs", () => {
    assert.equal(resolveAlias("backend-architect"), "engineering-backend-architect");
    assert.equal(resolveAlias("BACKEND-ARCHITECT"), "engineering-backend-architect");
    assert.equal(resolveAlias(""), null);
    assert.equal(resolveAlias(undefined), null);
  });
});

describe("team size discipline", () => {
  it("keeps every built-in team at or under the cap and rejects a larger custom team", () => {
    for (const team of BUILTIN_TEAMS) {
      assert.ok(
        team.members.length <= MAX_TEAM_MEMBERS,
        `built-in team ${team.id} has ${team.members.length} members, cap is ${MAX_TEAM_MEMBERS}`
      );
    }
    assert.ok(MAX_TEAM_MEMBERS <= 10, "past ten members a merge stops being reviewable by a human");

    const members = listExperts()
      .filter((item) => !item.isCustom)
      .slice(0, MAX_TEAM_MEMBERS + 1)
      .map((item) => ({ slug: item.slug, role: "probe" }));
    assert.equal(members.length, MAX_TEAM_MEMBERS + 1);
    assert.throws(
      () => upsertTeam({ id: "too-many-members", name: "超员测试团", mode: "parallel", members }),
      new RegExp(`cap is ${MAX_TEAM_MEMBERS}`)
    );

    // Exactly at the cap is accepted, so the failure above is about size, not about teams.
    const accepted = upsertTeam({
      id: "at-the-cap",
      name: "满员测试团",
      mode: "parallel",
      members: members.slice(0, MAX_TEAM_MEMBERS)
    });
    assert.equal(accepted.members.length, MAX_TEAM_MEMBERS);
  });
});
