import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

// Upgrading the plugin replaces the code, not the data: custom experts, channel bindings and
// pins live in `~/.gemini/config/agy-agency-agents-data/state.json`, written by whatever
// version was installed before. Nothing tested that a new version can read the old file and
// write it back — a silent drop here costs a user their custom experts on the next save, and
// no error is raised because the file parses fine either way.
//
// The fixture below is the shape v1.2.0 wrote on a real machine: nine top-level keys, and
// `customExperts` as an ARRAY (later code reads it as a list, and an object would still
// iterate — which is exactly how a shape change hides).

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "agy-state-fixture-"));

const LEGACY_STATE = {
  disabledSlugs: ["engineering-drupal-shopping-cart"],
  favorites: [],
  pinnedExperts: ["engineering-ai-data-remediation-engineer", "github-trending-daily"],
  pinnedTeams: [],
  hiddenRouterExamples: ["帮我看看这份简历"],
  theme: "auto",
  usage: { experts: { "github-trending-daily": { count: 3, lastUsedAt: "2026-12-01T10:00:00.000Z" } }, teams: {} },
  expertModels: { "github-trending-daily": { providerId: "8878", model: "gpt-6.1-sol" } },
  customExperts: [
    {
      slug: "github-trending-daily",
      name: "GitHub 热榜官",
      description: "抓取 GitHub Trending 当日榜单，输出离线 HTML 日报。",
      division: "marketing",
      emoji: "🔥",
      prompt: "# GitHub 热榜官\n\n你是 GitHub 热榜官，负责抓取当日榜单并交付单文件 HTML 日报。数据必须真实，禁止编造仓库名与数字。",
    },
  ],
};

fs.writeFileSync(path.join(TMP, "state.json"), `${JSON.stringify(LEGACY_STATE, null, 2)}\n`, "utf8");
fs.writeFileSync(path.join(TMP, "providers.json"), `${JSON.stringify([{ id: "8878", label: "local" }], null, 2)}\n`, "utf8");

const previous = process.env.AGY_AGENCY_DATA_DIR;
process.env.AGY_AGENCY_DATA_DIR = TMP;

const state = await import("../lib/state.mjs");
const { listExperts, getExpertPrompt } = await import("../lib/catalog.mjs");

function rawState() {
  return JSON.parse(fs.readFileSync(path.join(TMP, "state.json"), "utf8"));
}

after(() => {
  if (previous === undefined) delete process.env.AGY_AGENCY_DATA_DIR;
  else process.env.AGY_AGENCY_DATA_DIR = previous;
  fs.rmSync(TMP, { recursive: true, force: true });
});

describe("M26 a new version can read and rewrite an older state file", () => {
  it("honours the data-directory override instead of the real one", () => {
    assert.equal(
      state.getDataDir(),
      TMP,
      "the suite must never read or write the user's real data directory — AGY_AGENCY_DATA_DIR was ignored",
    );
  });

  it("loads every top-level key the previous version wrote", () => {
    const loaded = state.loadState();
    for (const key of Object.keys(LEGACY_STATE)) {
      assert.ok(key in loaded, `loadState() dropped "${key}" from a file the previous version wrote`);
    }
    assert.deepEqual(loaded.disabledSlugs, LEGACY_STATE.disabledSlugs, "disabledSlugs changed on load");
    assert.deepEqual(loaded.pinnedExperts, LEGACY_STATE.pinnedExperts, "pinnedExperts changed on load");
    assert.deepEqual(loaded.expertModels, LEGACY_STATE.expertModels, "expertModels changed on load");
    assert.deepEqual(loaded.usage, LEGACY_STATE.usage, "usage counters changed on load");
  });

  it("keeps customExperts an array of full entries", () => {
    const loaded = state.loadState();
    assert.ok(Array.isArray(loaded.customExperts), "customExperts must stay an array; an object would still iterate and hide the change");
    assert.equal(loaded.customExperts.length, 1);
    const [expert] = loaded.customExperts;
    const [legacy] = LEGACY_STATE.customExperts;
    for (const field of ["slug", "name", "description", "division"]) {
      assert.equal(expert[field], legacy[field], `custom expert lost or changed its ${field} on load`);
    }
    // Byte-identical, not "contains": a loader that trims or truncates the prompt still passes
    // a substring check, and the user loses the tail of their prompt without noticing.
    assert.equal(
      expert.prompt,
      legacy.prompt,
      `the prompt body was modified on load (${expert.prompt.length} chars vs ${legacy.prompt.length})`,
    );
  });

  it("writes the file back without losing a key or an entry", () => {
    state.saveState({});
    const rewritten = rawState();
    for (const key of Object.keys(LEGACY_STATE)) {
      assert.ok(key in rewritten, `saveState() dropped "${key}" — the next save would erase it`);
    }
    assert.ok(Array.isArray(rewritten.customExperts), "saveState() changed the customExperts shape");
    assert.equal(rewritten.customExperts.length, 1, "saveState() lost a custom expert");
    assert.equal(rewritten.customExperts[0].slug, "github-trending-daily");
    assert.equal(
      rewritten.customExperts[0].prompt,
      LEGACY_STATE.customExperts[0].prompt,
      "the prompt body did not survive the load-save round trip",
    );
    assert.deepEqual(rewritten.pinnedExperts, LEGACY_STATE.pinnedExperts, "saveState() rewrote the pins");
    assert.deepEqual(rewritten.expertModels, LEGACY_STATE.expertModels, "saveState() rewrote the channel bindings");
  });

  it("still lets the catalog see and summon the migrated expert", () => {
    const custom = listExperts().filter((expert) => expert.isCustom);
    assert.deepEqual(custom.map((expert) => expert.slug), ["github-trending-daily"], "the custom expert is invisible to the catalog");

    const bySlug = getExpertPrompt("github-trending-daily");
    const byName = getExpertPrompt("GitHub 热榜官");
    assert.ok(bySlug && byName, "the migrated expert is not summonable by slug and by name, which is what the router does");
  });

  it("drops a malformed usage entry instead of writing nonsense back", () => {
    // normalizeUsageBucket keeps `{count, lastUsedAt}` and drops anything without a positive
    // numeric count. That is deliberate, and it is silent — so it is pinned here rather than
    // discovered later as "my usage counter reset".
    const broken = path.join(TMP, "broken");
    fs.mkdirSync(broken);
    fs.writeFileSync(
      path.join(broken, "state.json"),
      `${JSON.stringify({ usage: { experts: { "github-trending-daily": 3 }, teams: {} } })}\n`,
      "utf8",
    );
    process.env.AGY_AGENCY_DATA_DIR = broken;
    try {
      const loaded = state.loadState();
      assert.deepEqual(
        loaded.usage.experts,
        {},
        "a bare number is not a usage record; if this starts being migrated, pin the migration here",
      );
    } finally {
      process.env.AGY_AGENCY_DATA_DIR = TMP;
    }
  });

  it("does not invent entries for a file that has none", () => {
    const empty = path.join(TMP, "empty");
    fs.mkdirSync(empty);
    fs.writeFileSync(path.join(empty, "state.json"), "{}\n", "utf8");
    process.env.AGY_AGENCY_DATA_DIR = empty;
    try {
      const loaded = state.loadState();
      assert.deepEqual(loaded.customExperts ?? [], [], "an empty state file must not produce experts");
    } finally {
      process.env.AGY_AGENCY_DATA_DIR = TMP;
    }
  });
});
