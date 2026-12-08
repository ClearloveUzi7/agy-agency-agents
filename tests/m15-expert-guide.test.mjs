import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

import { parseFrontmatter } from "../lib/frontmatter.mjs";

const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ZH_GUIDE = path.join(PACKAGE_ROOT, "docs", "CREATE_YOUR_EXPERT.zh-CN.md");
const EN_GUIDE = path.join(PACKAGE_ROOT, "docs", "CREATE_YOUR_EXPERT.md");
const EXAMPLE_PROMPT = path.join(PACKAGE_ROOT, "docs", "examples", "github-trending-expert.md");
const EXAMPLE_HTML = path.join(PACKAGE_ROOT, "docs", "examples", "github-trending-demo.html");

function read(p) {
  assert.ok(fs.existsSync(p), `Missing file: ${p}`);
  const text = fs.readFileSync(p, "utf8");
  assert.ok(text.trim().length > 0, `Empty file: ${p}`);
  return text;
}

describe("expert authoring guide ships with a worked example", () => {
  it("has both guides and they reference the example pair", () => {
    const zh = read(ZH_GUIDE);
    const en = read(EN_GUIDE);

    assert.ok(zh.length > 4000, `Chinese guide looks too short: ${zh.length}`);
    assert.ok(en.length > 2500, `English guide looks too short: ${en.length}`);

    for (const doc of [zh, en]) {
      assert.match(doc, /docs\/examples\/github-trending-expert\.md/);
      assert.match(doc, /docs\/examples\/github-trending-demo\.html/);
    }
  });

  it("keeps the English guide free of CJK characters", () => {
    const en = read(EN_GUIDE);
    // One exemption, deliberately narrow: the summon trigger and its full-width colon are a
    // protocol token the router keys on (`[专家召唤] <name>：`). Quoting it is the only way an
    // English-only reader can type a summon, and translating it would break the trigger. Strip
    // exactly those characters, then nothing Chinese may remain — no blanket fence-stripping,
    // so a CJK paragraph smuggled into a code block still fails.
    const stripped = en.split("[专家召唤]").join("").split("：").join("");
    assert.doesNotMatch(stripped, /[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uff00-\uffef]/);
  });

  it("documents the one-message promise in the Chinese guide", () => {
    const zh = read(ZH_GUIDE);
    assert.match(zh, /\[专家召唤\] GitHub 热榜官：/);
    assert.match(zh, /什么都不用补|什么都不需要|不需要补任何一句话|不需要补/);
    assert.match(zh, /native_subagent/);
    assert.match(zh, /external/);
  });

  it("parses the example expert frontmatter", () => {
    const raw = read(EXAMPLE_PROMPT);
    const parsed = parseFrontmatter(raw);
    assert.equal(parsed.name, "GitHub 热榜官");
    assert.ok(parsed.description && parsed.description.length > 10);
    assert.equal(parsed.emoji, "🔥");
    assert.equal(parsed.color, "#F2C14E");

    assert.match(parsed.body, /默认任务/);
    assert.match(parsed.body, /冒号后为空/);
    assert.match(parsed.body, /不要反问/);
    assert.match(parsed.body, /github\.com\/trending\?since=daily/);
    assert.match(parsed.body, /禁止/);
  });

  it("ships a self-contained demo page with ten cards", () => {
    const html = read(EXAMPLE_HTML);

    assert.equal((html.match(/<article class="card/g) || []).length, 10);
    assert.doesNotMatch(html, /<script[^>]+\bsrc=/i, "the demo must not load external scripts");
    // inline interaction scripts are allowed, but each one has to parse
    for (const [, body] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(body);
    assert.doesNotMatch(html, /<link[^>]+rel=["']?stylesheet/i, "the demo must inline its CSS");
    assert.doesNotMatch(html, /@import/i, "the demo must not import stylesheets");
    assert.doesNotMatch(html, /\bsrc=["']?(?:https?:)?\/\//i, "the demo must not load remote assets");
    assert.doesNotMatch(html, /url\(\s*["']?https?:/i, "the demo must not reference remote URLs in CSS");

    assert.match(html, /采集时间/);
    assert.match(html, /github\.com\/trending/);
    assert.match(html, /口径/);
    assert.match(html, /示例文件/);
  });
});
