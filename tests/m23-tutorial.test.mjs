import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

// docs/CREATE_YOUR_EXPERT*.md is the document a new user follows to add an expert: it names
// the division keys, the slug rule, the data directory, the summon command and the panel
// labels to click. Every one of those is a fact about the product, and every one can rot
// silently when the product moves. One already had: both tutorials attributed the zh/en
// heading check to `npm run docs:review`, which only exports — verified by drifting a
// heading pair and watching it exit 0 while `npm test` fails.
//
// So this file reads the tutorial's claims back against the code that defines them.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ZH = "docs/CREATE_YOUR_EXPERT.zh-CN.md";
const EN = "docs/CREATE_YOUR_EXPERT.md";

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
}

function codeBlockAfter(doc, marker) {
  const at = doc.indexOf(marker);
  assert.notEqual(at, -1, `the tutorial no longer contains ${JSON.stringify(marker)} — update this parser`);
  const block = /```[a-z]*\n([\s\S]*?)```/.exec(doc.slice(at));
  assert.ok(block, `no code block follows ${JSON.stringify(marker)}`);
  return block[1];
}

const { DIVISION_ZH } = await import("../lib/catalog.mjs");
const { getDataDir } = await import("../lib/teams.mjs");

describe("M23 the expert tutorial tells the truth about the product", () => {
  it("lists exactly the division keys the catalog has, in the same order", () => {
    const listed = codeBlockAfter(read(ZH), "22 个领域 key").trim().split(/\s+/);
    assert.deepEqual(
      listed,
      Object.keys(DIVISION_ZH),
      "the tutorial's division list drifted from lib/catalog.mjs — a key the doc names would be rejected, a key it omits is unreachable",
    );
    assert.ok(listed.includes("marketing"), "the example expert uses the marketing division; it is no longer listed");
  });

  it("quotes the slug rule the validator actually enforces", () => {
    const state = read("lib/state.mjs");
    const enforced = /!\/\^\[[^/]*\$\/\.test\(trimmed\)/.exec(state);
    assert.ok(enforced, "could not find the slug regex in lib/state.mjs — update this parser");
    const doc = read(ZH);
    assert.ok(
      doc.includes("`^[a-zA-Z0-9][a-zA-Z0-9._-]*$`"),
      "the tutorial quotes a slug pattern the validator does not use",
    );
    assert.ok(
      enforced[0].includes("[a-zA-Z0-9][a-zA-Z0-9._-]*"),
      "lib/state.mjs no longer enforces the pattern the tutorial quotes",
    );
  });

  it("names the data directory and the environment variable the code reads", async () => {
    const previous = process.env.AGY_AGENCY_DATA_DIR;
    delete process.env.AGY_AGENCY_DATA_DIR;
    try {
      const fallback = await getDataDir();
      const suffix = path.join(".gemini", "config", "agy-agency-agents-data");
      assert.ok(
        fallback.endsWith(suffix),
        `getDataDir() no longer defaults to ${suffix} — the tutorial's path is wrong`,
      );
      const doc = read(ZH);
      assert.ok(doc.includes(".gemini/config/agy-agency-agents-data"), "the tutorial's default path is stale");
      assert.ok(doc.includes("AGY_AGENCY_DATA_DIR"), "the tutorial's override variable no longer exists");
    } finally {
      if (previous !== undefined) process.env.AGY_AGENCY_DATA_DIR = previous;
    }
  });

  it("quotes the summon command the panel builds", () => {
    const panel = read("sidecars/studio/index.html");
    assert.ok(
      panel.includes("`[专家召唤] ${expert.name}：`"),
      "sidecars/studio/index.html no longer builds `[专家召唤] <name>：` — the tutorial's example would not trigger a summon",
    );
    // Each language shows the literal trigger next to its own expert name: an English-only
    // reader cannot click their way through every summon, and the trigger is not translatable.
    const examples = [
      [ZH, "[专家召唤] GitHub 热榜官："],
      [EN, "[专家召唤] GitHub Trending Officer："],
    ];
    for (const [rel, literal] of examples) {
      assert.ok(
        read(rel).includes(literal),
        `${rel} never shows the literal summon message; readers who type it cannot know what to type (expected ${literal})`,
      );
    }  });

  it("sends the reader to panel controls that exist, and only to those", () => {
    const panel = read("sidecars/studio/index.html");
    const labels = ["新建自定义专家", "专家库管理", "快选面板", "后台管理", "需工具", "绑定后为纯文本调用"];
    for (const label of labels) {
      assert.ok(panel.includes(label), `the tutorial says to click "${label}" but the panel does not render it`);
    }

    const doc = read(ZH);
    for (const label of labels.slice(0, 4)) {
      assert.ok(doc.includes(label), `the panel renders "${label}" but the tutorial no longer tells the reader where it is`);
    }
  });

  it("attributes the zh/en heading check to the command that performs it", () => {
    // m1 compares the two bodies question for question. The exporter does not compare anything:
    // a drifted heading pair still produced a 4.3 MB export and exit 0.
    const m1 = read("tests/m1-catalog.test.mjs");
    assert.ok(
      m1.includes("zhHeadings !== enHeadings"),
      "m1 no longer compares zh/en heading counts — the tutorial's claim needs rewording",
    );

    for (const rel of [ZH, EN]) {
      const line = read(rel).split("\n").find((candidate) => /headings|标题数/.test(candidate) && /`##`/.test(candidate));
      assert.ok(line, `${rel}: could not find the heading-parity bullet`);
      assert.ok(
        line.includes("npm test"),
        `${rel}: the bullet must name \`npm test\`, which is what enforces it`,
      );
      assert.ok(
        !line.includes("docs:review") || /不校验|只导出|only exports|does not check/.test(line),
        `${rel}: the bullet credits \`npm run docs:review\` without saying it does not check parity (verified: drift → exit 0)`,
      );
    }
  });
});
