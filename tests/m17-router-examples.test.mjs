import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { createStudioServer } from "../sidecars/studio/server.mjs";
import {
  loadState,
  resetRouterExamples,
  saveState,
  setRouterExampleHidden
} from "../lib/state.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(ROOT, "sidecars/studio/index.html"), "utf8");

const EXAMPLE = "7 天 6 夜的柬埔寨行程规划";

describe("M17 Removable example sentences in the quick picker", () => {
  let server;
  let baseUrl;
  let tempDir;
  let prevDataDir;

  before(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "agency-m17-"));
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

  it("hides one example by its own sentence, keeps it across reloads, and restores on demand", () => {
    resetRouterExamples();
    assert.deepEqual(loadState().hiddenRouterExamples, []);

    const hidden = setRouterExampleHidden(EXAMPLE, true);
    assert.deepEqual(hidden.hiddenRouterExamples, [EXAMPLE]);
    assert.deepEqual(loadState().hiddenRouterExamples, [EXAMPLE], "persisted in state.json");

    // An unrelated write must not drop the hidden list.
    saveState({ pinnedExperts: ["engineering-sre"] });
    assert.deepEqual(loadState().hiddenRouterExamples, [EXAMPLE]);

    setRouterExampleHidden(EXAMPLE, false);
    assert.deepEqual(loadState().hiddenRouterExamples, []);

    setRouterExampleHidden(EXAMPLE, true);
    assert.deepEqual(resetRouterExamples().hiddenRouterExamples, []);
  });

  it("rejects a hide request without a sentence and tolerates unknown text on restore", () => {
    assert.throws(() => setRouterExampleHidden("   ", true), /required/);
    assert.throws(() => setRouterExampleHidden(undefined, true), /required/);
    assert.deepEqual(setRouterExampleHidden("不存在的句子", false).hiddenRouterExamples, []);
  });

  it("exposes the hidden list on /api/pins and validates the write route", async () => {
    resetRouterExamples();
    const post = (body) =>
      fetch(`${baseUrl}/api/router-example`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      });

    const hidden = await post({ text: EXAMPLE, hidden: true });
    assert.equal(hidden.status, 200);
    assert.deepEqual((await hidden.json()).hiddenRouterExamples, [EXAMPLE]);

    const pins = await (await fetch(`${baseUrl}/api/pins`)).json();
    assert.deepEqual(pins.hiddenRouterExamples, [EXAMPLE], "a second open panel can read it");

    assert.equal((await post({ text: "", hidden: true })).status, 400);
    assert.equal((await post({ text: EXAMPLE })).status, 400);

    const reset = await fetch(`${baseUrl}/api/router-examples/reset`, { method: "POST" });
    assert.equal(reset.status, 200);
    assert.deepEqual((await reset.json()).hiddenRouterExamples, []);
    assert.deepEqual((await (await fetch(`${baseUrl}/api/pins`)).json()).hiddenRouterExamples, []);
  });

  it("gives every example sentence a remove button and a way back", () => {
    assert.match(html, /class: "router-example-remove"/);
    assert.match(html, /onClick: \(\) => removeRouterExample\(sample\)/);
    assert.match(html, /ROUTER_EXAMPLES\.filter\(\(item\) => !hiddenExamples\.includes\(item\)\)/);
    assert.match(html, /router-example-restore/);
    assert.match(html, /async function restoreRouterExamples\(\)/);
    assert.match(html, /"\/api\/router-examples\/reset"/);
    // Both UI languages get their own wording, and the two open panels stay in sync.
    assert.match(html, /pickLocalized\("删除这条示例", "Remove this example"\)/);
    assert.match(html, /pickLocalized\("恢复默认示例", "Restore default examples"\)/);
    assert.match(html, /Array\.isArray\(res\.hiddenRouterExamples\)/);
  });

  it("documents the control in both READMEs", () => {
    for (const [file, pattern] of [
      ["README.zh-CN.md", /恢复默认示例/],
      ["README.md", /Restore default examples/]
    ]) {
      const text = fs.readFileSync(path.join(ROOT, file), "utf8");
      assert.match(text, pattern, `${file} should say the example sentences can be removed`);
    }
  });
});
