import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { createStudioServer } from "../sidecars/studio/server.mjs";
import { THEME_MODES, loadState, saveState, setTheme } from "../lib/state.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(ROOT, "sidecars/studio/index.html"), "utf8");

describe("M18 Panel light/dark theme", () => {
  let server;
  let baseUrl;
  let tempDir;
  let prevDataDir;

  before(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "agency-m18-"));
    prevDataDir = process.env.AGY_AGENCY_DATA_DIR;
    process.env.AGY_AGENCY_DATA_DIR = path.join(tempDir, "data");
    server = createStudioServer();
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    if (prevDataDir === undefined) {
      delete process.env.AGY_AGENCY_DATA_DIR;
    } else {
      process.env.AGY_AGENCY_DATA_DIR = prevDataDir;
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("keeps the theme in state.json and accepts only auto, light or dark", () => {
    assert.deepEqual(THEME_MODES, ["auto", "light", "dark"]);
    setTheme("auto");
    assert.equal(loadState().theme, "auto", "the default follows the system setting");

    assert.equal(setTheme("light").theme, "light");
    assert.equal(loadState().theme, "light", "persisted in state.json");

    // An unrelated write must not reset the theme.
    saveState({ pinnedExperts: ["engineering-sre"] });
    assert.equal(loadState().theme, "light");

    assert.throws(() => setTheme("blue"), /auto, light, dark/);
    assert.throws(() => setTheme(undefined), /auto, light, dark/);
    // A damaged file falls back to the default instead of throwing.
    saveState({ theme: "blue" });
    assert.equal(loadState().theme, "auto");
  });

  it("puts the saved preference inside the page and validates the write route", async () => {
    const post = (body) =>
      fetch(`${baseUrl}/api/theme`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      });

    assert.equal((await post({ theme: "dark" })).status, 200);
    assert.deepEqual(await (await post({ theme: "dark" })).json(), { ok: true, theme: "dark" });
    assert.equal((await (await fetch(`${baseUrl}/api/pins`)).json()).theme, "dark", "a second open panel can read it");

    // The page is served with the preference already in place, so it never flashes the wrong colors.
    const page = await (await fetch(`${baseUrl}/`)).text();
    assert.match(page, /<html lang="zh-CN" data-theme-pref="dark">/);

    assert.equal((await post({ theme: "blue" })).status, 400);
    assert.equal((await post({})).status, 400);
    assert.equal(loadState().theme, "dark", "a rejected write leaves the theme alone");

    assert.equal((await post({ theme: "auto" })).status, 200);
    assert.match(await (await fetch(`${baseUrl}/`)).text(), /<html lang="zh-CN" data-theme-pref="auto">/);
  });

  it("decides the colors before first paint and defines both token sets", () => {
    const headScriptAt = html.indexOf('matchMedia("(prefers-color-scheme: dark)")');
    assert.ok(headScriptAt > 0, "the page reads the system setting");
    assert.ok(headScriptAt < html.indexOf("<style>"), "the theme is set before the stylesheet is parsed");

    assert.match(html, /:root \{\s+color-scheme: dark;/);
    assert.match(html, /:root\[data-theme="light"\] \{\s+color-scheme: light;/);
    // Both sets define the same tokens: nothing in the light set can fall back to a dark value by accident.
    const names = (block) => [...block.matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((m) => m[1]).sort();
    const darkBlock = /:root \{([\s\S]*?)\n\s*\}/.exec(html)[1];
    const lightBlock = /:root\[data-theme="light"\] \{([\s\S]*?)\n\s*\}/.exec(html)[1];
    // Everything that carries a color is defined in both; sizes and the two theme-independent
    // tokens (text on a filled button, the brand gradient) live in the dark set only.
    assert.ok(names(darkBlock).length > 40);
    const themeIndependent = (n) => n.startsWith("--radius") || n === "--on-accent" || n === "--brand-gradient";
    assert.deepEqual(names(lightBlock), names(darkBlock).filter((n) => !themeIndependent(n)));
  });

  it("gives the top bar a theme toggle and keeps two open panels in sync", () => {
    assert.match(html, /id="themeToggle"[^>]*data-i18n-skip/);
    assert.match(html, /themeToggleBtn\.addEventListener\("click", \(\) => cycleTheme\(\)\)/);
    assert.match(html, /const THEME_ORDER = \["auto", "light", "dark"\]/);
    assert.match(html, /apiFetch\("\/api\/theme", \{ method: "POST", body: JSON\.stringify\(\{ theme: next \}\) \}\)/);
    // The choice made in the other panel is picked up by the shared-state poll.
    assert.match(html, /typeof res\.theme === "string" && res\.theme !== state\.theme\) applyTheme\(res\.theme\)/);
    // While the preference is "auto", a system-wide change re-applies the colors.
    assert.match(html, /systemDarkQuery\.addEventListener\("change"/);
    assert.match(html, /if \(state\.theme === "auto"\) applyTheme\("auto"\)/);
    // Both UI languages get their own label, and it follows a language switch.
    assert.match(html, /主题: \$\{\{ auto: "自动", light: "浅色", dark: "深色" \}/);
    assert.match(html, /Theme: \$\{\{ auto: "Auto", light: "Light", dark: "Dark" \}/);
    assert.match(html, /applyTheme\(state\.theme\);\s+try \{/);
  });

  it("leaves no literal color outside the two token blocks", () => {
    const style = /<style>([\s\S]*?)<\/style>/.exec(html)[1]
      .replace(/:root \{[\s\S]*?\n\s*\}/, "")
      .replace(/:root\[data-theme="light"\] \{[\s\S]*?\n\s*\}/, "");
    const leftovers = style
      .split("\n")
      .filter((line) => /#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(line))
      .map((line) => line.trim());
    assert.deepEqual(leftovers, [], "every rule reads its color from a token");

    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    assert.equal(scripts.length, 3);
    for (const script of scripts) {
      assert.doesNotMatch(script, /["'`]#[0-9a-fA-F]{3,8}\b/, "no inline hex color in JavaScript");
      assert.doesNotMatch(script, /rgba?\(/, "no inline rgba() in JavaScript");
    }
  });

  it("documents the theme in both READMEs", () => {
    for (const [file, patterns] of [
      ["README.zh-CN.md", [/主题/, /跟随系统/, /浅色/]],
      ["README.md", [/follows the system/, /light/, /dark/]]
    ]) {
      const text = fs.readFileSync(path.join(ROOT, file), "utf8");
      for (const pattern of patterns) {
        assert.match(text, pattern, `${file} should describe the theme switch`);
      }
    }
  });
});
