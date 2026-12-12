import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { after, afterEach, before, beforeEach, describe, it } from "node:test";
import { createStudioServer } from "../sidecars/studio/server.mjs";
import { SYSTEM_ROLE_PROBE_SYSTEM } from "../lib/runner.mjs";

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

describe("M4 Studio Sidecar Server", () => {
  let server;
  let baseUrl;
  let mockLlmServer;
  let mockLlmBaseUrl;
  let tempDir;
  let prevDataDir;

  before(async () => {
    server = createStudioServer();
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;

    mockLlmServer = http.createServer(async (req, res) => {
      const raw = await readRequestBody(req);
      let body = {};
      try {
        body = raw ? JSON.parse(raw) : {};
      } catch {
        body = {};
      }
      // A well-behaved channel honours the system role: answer the runner's probe with a 7.
      if (raw.includes(SYSTEM_ROLE_PROBE_SYSTEM)) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ choices: [{ message: { content: "7" } }] }));
        return;
      }
      if (req.url === "/v1/chat/completions") {
        const userMsg = body?.messages?.[1]?.content || "";
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: userMsg === "Reply with OK" ? "OK" : `mock-reply:${userMsg}`
                }
              }
            ],
            usage: { prompt_tokens: 5, completion_tokens: 3, total_tokens: 8 }
          })
        );
        return;
      }
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: { message: "Not found" } }));
    });
    await new Promise((resolve) => mockLlmServer.listen(0, "127.0.0.1", resolve));
    mockLlmBaseUrl = `http://127.0.0.1:${mockLlmServer.address().port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await new Promise((resolve) => mockLlmServer.close(resolve));
  });

  beforeEach(() => {
    prevDataDir = process.env.AGY_AGENCY_DATA_DIR;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "agy-m4-studio-"));
    process.env.AGY_AGENCY_DATA_DIR = tempDir;
  });

  afterEach(() => {
    if (prevDataDir === undefined) {
      delete process.env.AGY_AGENCY_DATA_DIR;
    } else {
      process.env.AGY_AGENCY_DATA_DIR = prevDataDir;
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("exposes pins and usage so two open panels stay in sync", async () => {
    const html = await (await fetch(`${baseUrl}/`)).text();
    assert.match(html, /api\/pins/);
    assert.match(html, /visibilitychange/);

    const before = await (await fetch(`${baseUrl}/api/pins`)).json();
    assert.ok(Array.isArray(before.pinned.experts));
    assert.ok(Array.isArray(before.pinned.teams));
    assert.equal(typeof before.usage.experts, "object");

    // A pin written through /api/pin must be visible on the next /api/pins read.
    const pinRes = await fetch(`${baseUrl}/api/pin`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "expert", slug: "engineering-ai-engineer", pinned: true })
    });
    assert.equal(pinRes.status, 200);
    const after = await (await fetch(`${baseUrl}/api/pins`)).json();
    assert.ok(after.pinned.experts.includes("engineering-ai-engineer"));

    await fetch(`${baseUrl}/api/pin`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "expert", slug: "engineering-ai-engineer", pinned: false })
    });
  });

  it("hides only the router panel in the compact floating picker", async () => {
    const html = await (await fetch(`${baseUrl}/`)).text();
    assert.match(html, /\.is-compact #routerPanel \{/);
    assert.doesNotMatch(html, /\.is-compact \.picker-header \.search-wrap/);
    assert.match(html, /compactParam === "1"/);
    assert.match(html, /window\.location\.port === "18799"/);
  });

  it("serves index.html and /api/health", async () => {
    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    assert.match(htmlRes.headers.get("content-type") || "", /text\/html/);
    const html = await htmlRes.text();
    assert.match(html, /专家工作台/);

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.ok, true);
    assert.ok(health.expertsCount >= 300);
    assert.equal(health.divisionsCount, 22);
  });

  it("serves the one-sentence recommender over /api/recommend", async () => {
    const okRes = await fetch(
      `${baseUrl}/api/recommend?q=${encodeURIComponent("AI 生成的代码要全量审计")}`
    );
    assert.equal(okRes.status, 200);
    const payload = await okRes.json();
    assert.ok(Array.isArray(payload.experts) && payload.experts.length >= 1);
    assert.equal(payload.experts[0].slug, "security-ai-generated-code-auditor");
    assert.ok(payload.teams.some((t) => t.id === "security-audit"));

    const missing = await fetch(`${baseUrl}/api/recommend`);
    assert.equal(missing.status, 400);

    const html = await (await fetch(`${baseUrl}/`)).text();
    assert.match(html, /id="routerInput"/);
    assert.match(html, /不知道找谁/);
  });

  it("lists, searches, fetches detail, toggles, binds models, and manages custom experts", async () => {
    const listRes = await fetch(`${baseUrl}/api/experts?division=engineering&query=AI`);
    assert.equal(listRes.status, 200);
    const listData = await listRes.json();
    assert.ok(listData.total >= 1);
    assert.ok(listData.items.some((e) => e.slug === "engineering-ai-engineer"));
    assert.equal(Object.keys(listData.divisionsEn).length, 22);
    assert.ok(listData.items.every((e) => e.descriptionEn && e.divisionEn));

    // The evaluation badge travels with the list (compact) and the detail (full). A card
    // with a score must carry all four compact fields, or the panel draws a half badge.
    const scored = listData.items.find((e) => e.slug === "engineering-ai-engineer");
    assert.ok(scored, "the AI engineer should be in an engineering + AI search");
    for (const key of ["evalGrade", "evalScore", "evalQuestions", "evalStrikes", "evalBatch"]) {
      assert.ok(key in scored, `scored expert is missing ${key}`);
    }
    assert.ok(["A", "B", "F"].includes(scored.evalGrade));

    const detailRes = await fetch(`${baseUrl}/api/experts/engineering-ai-engineer?locale=zh`);
    assert.equal(detailRes.status, 200);
    const detail = await detailRes.json();
    assert.equal(detail.slug, "engineering-ai-engineer");
    assert.match(detail.prompt, /AI 工程师/);
    assert.ok(detail.evaluation, "the detail must carry the evaluation record");
    assert.equal(detail.evaluation.grade, scored.evalGrade);
    assert.equal(detail.evaluation.questions, scored.evalQuestions);
    assert.match(detail.evaluation.report, /^docs\/tests\/.+\.md$/);

    const toggleOff = await fetch(`${baseUrl}/api/experts/engineering-ai-engineer/toggle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: false })
    });
    assert.equal(toggleOff.status, 200);
    assert.equal((await toggleOff.json()).enabled, false);

    const enabledSearch = await fetch(
      `${baseUrl}/api/experts?query=engineering-ai-engineer&onlyEnabled=true`
    );
    const enabledData = await enabledSearch.json();
    assert.equal(enabledData.total, 0);

    const toggleOn = await fetch(`${baseUrl}/api/experts/engineering-ai-engineer/toggle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: true })
    });
    assert.equal(toggleOn.status, 200);
    assert.equal((await toggleOn.json()).enabled, true);

    const createCustom = await fetch(`${baseUrl}/api/experts/custom`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: "custom-m4-tester",
        name: "M4 联调专家",
        division: "testing",
        description: "测试专家",
        prompt: "你是 M4 测试专家。"
      })
    });
    assert.equal(createCustom.status, 200);

    const deleteCustom = await fetch(`${baseUrl}/api/experts/custom/custom-m4-tester`, {
      method: "DELETE"
    });
    assert.equal(deleteCustom.status, 200);

    const pinExpert = await fetch(`${baseUrl}/api/pin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "expert", slug: "engineering-ai-engineer", pinned: true })
    });
    assert.equal(pinExpert.status, 200);
    assert.deepEqual((await pinExpert.json()).pinnedExperts, ["engineering-ai-engineer"]);

    const pinnedList = await (
      await fetch(`${baseUrl}/api/experts?query=engineering-ai-engineer`)
    ).json();
    assert.deepEqual(pinnedList.pinned, ["engineering-ai-engineer"]);

    const badPin = await fetch(`${baseUrl}/api/pin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "nope", slug: "x", pinned: true })
    });
    assert.equal(badPin.status, 400);

    const pinTeam = await fetch(`${baseUrl}/api/pin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "team", slug: "security-audit", pinned: true })
    });
    assert.deepEqual((await pinTeam.json()).pinnedTeams, ["security-audit"]);

    const teamsList = await (await fetch(`${baseUrl}/api/teams`)).json();
    assert.deepEqual(teamsList.pinned, ["security-audit"]);

    const unpinExpert = await fetch(`${baseUrl}/api/pin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "expert", slug: "engineering-ai-engineer", pinned: false })
    });
    assert.deepEqual((await unpinExpert.json()).pinnedExperts, []);

    const unpinTeam = await fetch(`${baseUrl}/api/pin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "team", slug: "security-audit", pinned: false })
    });
    assert.deepEqual((await unpinTeam.json()).pinnedTeams, []);
  });

  it("detects tool need from a prompt and warns when such an expert is bound", async () => {
    const post = (url, payload) =>
      fetch(`${baseUrl}${url}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    const okJson = async (res) => {
      assert.equal(res.status, 200);
      return res.json();
    };

    assert.equal((await okJson(await post("/api/tool-need", { prompt: "给出三条文案建议" }))).needsTools, false);
    assert.equal((await okJson(await post("/api/tool-need", { prompt: "抓取今日榜单并落盘为 HTML" }))).needsTools, true);
    assert.equal((await okJson(await post("/api/tool-need", {}))).needsTools, false);

    await okJson(
      await post("/api/experts/custom", {
        slug: "custom-m4-watcher",
        name: "榜单观察员",
        division: "marketing",
        prompt: "抓取今日榜单并落盘为 HTML"
      })
    );
    const listed = await okJson(await fetch(`${baseUrl}/api/experts?query=custom-m4-watcher`));
    assert.equal(listed.items[0].needsTools, true);

    // Binding is not blocked; the warning rides along.
    const bound = await okJson(
      await post("/api/experts/custom-m4-watcher/model", { providerId: "any-provider", model: "" })
    );
    assert.equal(bound.modelBinding.providerId, "any-provider");
    assert.match(bound.warning, /需要工具/);

    // A built-in expert with no such flag binds without a warning.
    const quietBound = await okJson(
      await post("/api/experts/engineering-ai-engineer/model", { providerId: "any-provider", model: "" })
    );
    assert.equal(quietBound.modelBinding.providerId, "any-provider");
    assert.equal(quietBound.warning, undefined);

    const cleared = await okJson(
      await post("/api/experts/custom-m4-watcher/model", { providerId: "", model: "" })
    );
    assert.equal(cleared.modelBinding, null);
    assert.equal(cleared.warning, undefined);
    await okJson(
      await post("/api/experts/engineering-ai-engineer/model", { providerId: "", model: "" })
    );
  });

  it("never leaks plaintext apiKey in /api/providers and supports provider test + expert summon", async () => {
    const secret = "sk-m4-super-secret-8899";

    const createRes = await fetch(`${baseUrl}/api/providers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: "m4-mock-oa",
        name: "M4 Mock OpenAI",
        protocol: "openai",
        baseUrl: `${mockLlmBaseUrl}/v1`,
        apiKey: secret,
        model: "gpt-4o-mini"
      })
    });
    assert.equal(createRes.status, 200);
    const createdBody = await createRes.json();
    assert.equal("apiKey" in createdBody.provider, false);
    assert.equal(createdBody.provider.apiKeyMasked, "sk-m****8899");
    assert.equal(createdBody.provider.hasApiKey, true);

    const listRes = await fetch(`${baseUrl}/api/providers`);
    assert.equal(listRes.status, 200);
    const rawText = await listRes.text();
    assert.equal(rawText.includes(secret), false);
    const listData = JSON.parse(rawText);
    assert.equal(listData.items.length, 1);
    assert.equal("apiKey" in listData.items[0], false);
    assert.equal(listData.items[0].apiKeyMasked, "sk-m****8899");

    const testRes = await fetch(`${baseUrl}/api/providers/m4-mock-oa/test`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    });
    assert.equal(testRes.status, 200);
    const testData = await testRes.json();
    assert.equal(testData.ok, true);
    assert.equal(testData.text, "OK");

    const bindRes = await fetch(`${baseUrl}/api/experts/engineering-ai-engineer/model`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ providerId: "m4-mock-oa", model: "gpt-4o-mini" })
    });
    assert.equal(bindRes.status, 200);

    const summonRes = await fetch(`${baseUrl}/api/summon`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "expert",
        target: "engineering-ai-engineer",
        task: "hello-studio"
      })
    });
    assert.equal(summonRes.status, 200);
    const summonData = await summonRes.json();
    assert.equal(summonData.ok, true);
    assert.equal(summonData.text, "mock-reply:hello-studio");

    const delRes = await fetch(`${baseUrl}/api/providers/m4-mock-oa`, {
      method: "DELETE"
    });
    assert.equal(delRes.status, 200);
  });

  it("serves branding jpg assets and blocks path traversal / non-allowed extensions", async () => {
    const imgRes = await fetch(`${baseUrl}/branding/expert-cartoon-01.jpg`);
    assert.equal(imgRes.status, 200);
    assert.equal(imgRes.headers.get("content-type"), "image/jpeg");
    const buf = await imgRes.arrayBuffer();
    assert.ok(buf.byteLength > 100);

    const trav1 = await fetch(`${baseUrl}/branding/../../package.json`);
    assert.ok(trav1.status === 403 || trav1.status === 404);

    const trav2 = await fetch(`${baseUrl}/branding/%2e%2e/%2e%2e/package.json`);
    assert.ok(trav2.status === 403 || trav2.status === 404);

    const badExt = await fetch(`${baseUrl}/branding/secret.json`);
    assert.ok(badExt.status === 403 || badExt.status === 404);
  });

  it("responds gracefully on /api/teams regardless of M3 readiness", async () => {
    const teamsRes = await fetch(`${baseUrl}/api/teams`);
    assert.equal(teamsRes.status, 200);
    const data = await teamsRes.json();
    assert.equal(Array.isArray(data.items), true);
  });

  it("accepts loopback and proxied host names but rejects public domains", async () => {
    const port = new URL(baseUrl).port;
    const callWithHost = (host) =>
      new Promise((resolve, reject) => {
        const req = http.request(
          { host: "127.0.0.1", port, path: "/api/health", headers: { Host: host } },
          (res) => {
            res.resume();
            resolve(res.statusCode);
          }
        );
        req.on("error", reject);
        req.end();
      });

    assert.equal(await callWithHost(`localhost:${port}`), 200);
    // A host app may proxy the sidecar and rewrite the port.
    assert.equal(await callWithHost("studio-proxy:8080"), 200);
    assert.equal(await callWithHost("panel.localhost"), 200);
    // DNS rebinding arrives with the attacker's public domain in Host.
    assert.equal(await callWithHost("evil.example.com"), 403);
  });
});

describe("M4 Studio panel: expert model binding and prompt preview", () => {
  const html = fs.readFileSync(new URL("../sidecars/studio/index.html", import.meta.url), "utf8");

  it("keeps the model picked in the dropdown instead of resetting it to the provider default", () => {
    // The dropdown used to rebuild itself from the saved binding on every change event, so the
    // selection snapped back to "provider default" and only an empty model was ever saved.
    assert.doesNotMatch(html, /modelSelect\.addEventListener\("change",\s*updateModelOptions\)/);
    assert.match(
      html,
      /modelSelect\.addEventListener\("change",\s*\(\)\s*=>\s*\{\s*modelInput\.style\.display/
    );
    // The save request sends the dropdown's current value, not the saved binding.
    assert.match(html, /providerId: providerSelect\.value,\s*model: getSelectedModel\(\)/);
    // The provider switch still rebuilds the options, because the model list differs per provider.
    assert.match(html, /modelInput\.value = "";\s*updateModelOptions\(\)/);
  });

  it("says that a binding is a text-only call and marks tool-dependent experts", () => {
    // A bound model is a text-only call. The panel says so under the control, badges experts
    // whose work needs tools, and pre-checks a box in the custom expert form from the prompt.
    for (const needle of [
      "function toolNeedBadge(expert)",
      'text: "⚠ 需工具 · 已绑定"',
      'text: "需工具"',
      "function updateBindingWarning()",
      'apiFetch("/api/tool-need"',
      "needsTools: needsToolsInput.checked",
      'class: "binding-note"',
      'class: "binding-warning"',
      '"⚠ 需工具 · 已绑定": "⚠ Needs tools · bound"',
      '"需工具": "Needs tools"'
    ]) {
      assert.ok(html.includes(needle), `panel should contain: ${needle}`);
    }
    // The warning is shown before saving too, as soon as a provider is picked for such an expert.
    assert.match(html, /updateModelOptions\(\);\s*updateBindingWarning\(\);\s*\}\);/);
    // Both lists carry the badge.
    assert.match(html, /text: "默认" \}\),\s*toolNeedBadge\(expert\)/);
    assert.match(html, /text: modelLabel \}\) : null,\s*toolNeedBadge\(expert\)/);
  });

  it("ships a copy-prompt button next to the read-only built-in prompt preview", () => {
    assert.match(html, /class: "prompt-preview"/);
    assert.match(html, /text: "复制提示词"/);
    assert.match(html, /\[copyPromptBtn, localeBtn\]/);
    assert.match(html, /"复制提示词": "Copy prompt"/);
  });

  it("lets the channel pin how the expert prompt travels and shows the system-role verdict", () => {
    // Gateways that delete the system message made the expert prompt vanish; the channel
    // form exposes the runner's auto-detect switch and the test card shows the verdict.
    assert.match(html, /promptModeSelect\.value = existing\?\.systemPromptMode \|\| "auto"/);
    assert.equal((html.match(/systemPromptMode: promptModeSelect\.value/g) || []).length, 2, "both save paths send it");
    for (const option of ["auto", "system", "task"]) {
      assert.match(html, new RegExp(`el\\("option", \\{ value: "${option}", text: "[^"]+" \\}\\)`));
    }
    assert.match(html, /text: "专家提示词发送方式"/);
    assert.match(html, /"专家提示词发送方式": "/);

    assert.match(html, /const systemRole = testRes \? testRes\.systemRole : null/);
    assert.match(html, /behaviourNode,\s*systemRoleNode\s*\]/);
    assert.match(html, /text: systemRole\.honored === true\s*\? "✓ system 提示词：生效"/);
    assert.ok(html.includes('[/^⚠ system 提示词：(.*)$/, (m) => `⚠ System prompt: ${word(m[1])}`],'));
    assert.ok(html.includes('[/^⚠ System prompt: (.*)$/, (m) => `⚠ system 提示词：${m[1]}`],'));

    assert.match(html, /res\.promptMode === "task" \? " · 提示词随任务发送" : ""/);
  });
});
