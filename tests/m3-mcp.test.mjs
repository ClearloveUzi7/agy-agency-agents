import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { after, afterEach, before, beforeEach, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { getExpertPrompt, listExperts } from "../lib/catalog.mjs";
import { upsertProvider } from "../lib/providers.mjs";
import { SYSTEM_ROLE_PROBE_SYSTEM } from "../lib/runner.mjs";
import { upsertCustomExpert } from "../lib/state.mjs";
import {
  BUILTIN_TEAMS,
  deleteTeam,
  getTeam,
  getTeamsFilePath,
  loadTeams,
  upsertTeam
} from "../lib/teams.mjs";

const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MCP_SERVER_PATH = path.join(PACKAGE_ROOT, "mcp-server.mjs");

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function createMcpClient(dataDir) {
  const child = spawn(process.execPath, [MCP_SERVER_PATH], {
    cwd: PACKAGE_ROOT,
    env: {
      ...process.env,
      AGY_AGENCY_DATA_DIR: dataDir
    },
    stdio: ["pipe", "pipe", "pipe"]
  });

  const pending = new Map();
  let stderr = "";
  let nextId = 1;

  child.stderr.on("data", (chunk) => {
    stderr += chunk.toString("utf8");
  });

  const rl = readline.createInterface({
    input: child.stdout,
    crlfDelay: Infinity
  });

  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return;
    }
    const msg = JSON.parse(trimmed);
    if (msg && msg.id !== undefined && pending.has(msg.id)) {
      const { resolve } = pending.get(msg.id);
      pending.delete(msg.id);
      resolve(msg);
    }
  });

  child.on("exit", (code) => {
    for (const [id, { reject }] of pending.entries()) {
      pending.delete(id);
      reject(new Error(`MCP server exited prematurely (code=${code}) while waiting for id=${id}. stderr=${stderr}`));
    }
  });

  function request(method, params = {}) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`Timed out waiting for MCP response to ${method} (id=${id}). stderr=${stderr}`));
      }, 10_000);

      pending.set(id, {
        resolve: (msg) => {
          clearTimeout(timer);
          resolve(msg);
        },
        reject: (err) => {
          clearTimeout(timer);
          reject(err);
        }
      });

      const payload = JSON.stringify({
        jsonrpc: "2.0",
        id,
        method,
        params
      });
      child.stdin.write(`${payload}\n`);
    });
  }

  function notify(method, params = {}) {
    const payload = JSON.stringify({
      jsonrpc: "2.0",
      method,
      params
    });
    child.stdin.write(`${payload}\n`);
  }

  async function callTool(name, args = {}) {
    const res = await request("tools/call", { name, arguments: args });
    assert.equal(res.error, undefined, `Unexpected JSON-RPC error for ${name}: ${JSON.stringify(res.error)}`);
    return res.result;
  }

  async function close() {
    rl.close();
    child.stdin.end();
    await new Promise((resolve) => {
      if (child.exitCode !== null) {
        resolve();
        return;
      }
      child.once("exit", resolve);
      setTimeout(() => {
        if (child.exitCode === null) {
          child.kill();
        }
        resolve();
      }, 2000);
    });
  }

  return {
    request,
    notify,
    callTool,
    close,
    getStderr: () => stderr
  };
}

describe("M3 teams.mjs", () => {
  let tempDir;
  let prevDataDir;

  beforeEach(() => {
    prevDataDir = process.env.AGY_AGENCY_DATA_DIR;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "agy-m3-teams-"));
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

  it("verifies all BUILTIN_TEAMS exist and every member slug exists in catalog.mjs", () => {
    assert.ok(BUILTIN_TEAMS.length >= 4);
    const expectedIds = [
      "tech-review",
      "product-launch",
      "security-audit",
      "fullstack-delivery"
    ];
    for (const id of expectedIds) {
      const found = BUILTIN_TEAMS.find((t) => t.id === id);
      assert.ok(found, `Missing built-in team: ${id}`);
    }

    const catalogExperts = listExperts();
    const catalogSlugs = new Set(catalogExperts.map((e) => e.slug));

    for (const team of BUILTIN_TEAMS) {
      assert.ok(team.members.length > 0, `Team ${team.id} must have members`);
      for (const member of team.members) {
        assert.equal(
          catalogSlugs.has(member.slug),
          true,
          `Member slug "${member.slug}" in team "${team.id}" does not exist in catalog.mjs`
        );
        const full = getExpertPrompt(member.slug, "zh");
        assert.equal(full.locale, "zh", `Member "${member.slug}" should have zh prompt in assets/agency-agents-zh`);
        assert.ok(full.prompt.length > 0);
      }
    }
  });

  it("supports loadTeams, getTeam, upsertTeam, and deleteTeam in isolated AGY_AGENCY_DATA_DIR", () => {
    assert.equal(getTeamsFilePath(), path.join(tempDir, "teams.json"));
    const initial = loadTeams();
    assert.equal(initial.length, BUILTIN_TEAMS.length);

    assert.equal(getTeam("tech-review")?.mode, "review");
    assert.equal(getTeam("技术方案评审团")?.id, "tech-review");
    assert.equal(getTeam("non-existent-team"), null);

    const created = upsertTeam({
      id: "custom-qa-squad",
      name: "定制质量保障组",
      description: "自动化与接口压测",
      mode: "parallel",
      members: [
        "testing-api-tester",
        { slug: "testing-performance-benchmarker", role: "性能压测" }
      ]
    });
    assert.equal(created.id, "custom-qa-squad");
    assert.equal(created.isBuiltin, false);
    assert.equal(created.members.length, 2);
    assert.equal(fs.existsSync(path.join(tempDir, "teams.json")), true);

    assert.equal(loadTeams().length, BUILTIN_TEAMS.length + 1);
    assert.equal(getTeam("定制质量保障组")?.id, "custom-qa-squad");

    assert.throws(() => deleteTeam("tech-review"), /built-in/i);
    assert.equal(deleteTeam("custom-qa-squad"), true);
    assert.equal(deleteTeam("custom-qa-squad"), false);
    assert.equal(loadTeams().length, BUILTIN_TEAMS.length);
  });
});

describe("M3 mcp-server.mjs over real stdio JSON-RPC", () => {
  let tempDir;
  let server;
  let baseUrl;
  let activeRequests = 0;
  let maxConcurrentRequests = 0;
  const capturedRequests = [];

  before(async () => {
    server = http.createServer(async (req, res) => {
      activeRequests += 1;
      maxConcurrentRequests = Math.max(maxConcurrentRequests, activeRequests);

      try {
        const raw = await readRequestBody(req);
        const body = raw ? JSON.parse(raw) : null;

        // The runner's system-role probe is traffic of its own (verified in m2); this mock
        // honours the system role, and the probe is left out of the request bookkeeping below.
        if (raw.includes(SYSTEM_ROLE_PROBE_SYSTEM)) {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ choices: [{ message: { content: "7" } }] }));
          return;
        }

        capturedRequests.push({
          method: req.method,
          url: req.url,
          headers: req.headers,
          body
        });

        await new Promise((r) => setTimeout(r, 25));

        if (req.url === "/v1/chat/completions") {
          const systemContent = body?.messages?.[0]?.content || "";
          const userContent = body?.messages?.[1]?.content || "";
          const firstLine = systemContent.split("\n")[0].slice(0, 60);
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              choices: [
                {
                  message: {
                    content: `MOCK_REPLY(${body?.model}): [${firstLine}] <- ${userContent}`
                  }
                }
              ],
              usage: { prompt_tokens: 10, completion_tokens: 12, total_tokens: 22 }
            })
          );
          return;
        }

        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: { message: "Not found" } }));
      } finally {
        activeRequests -= 1;
      }
    });

    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    capturedRequests.length = 0;
    activeRequests = 0;
    maxConcurrentRequests = 0;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "agy-m3-mcp-"));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("handles initialize, ping, tools/list, search, get, list_teams, manage, and open_ui", async () => {
    const prevDataDir = process.env.AGY_AGENCY_DATA_DIR;
    process.env.AGY_AGENCY_DATA_DIR = tempDir;
    try {
      upsertProvider({
        id: "mock-oa",
        name: "Mock OpenAI",
        protocol: "openai",
        baseUrl: `${baseUrl}/v1`,
        apiKey: "sk-mcp-secret-token-7788",
        model: "gpt-4o-mini"
      });
    } finally {
      if (prevDataDir === undefined) {
        delete process.env.AGY_AGENCY_DATA_DIR;
      } else {
        process.env.AGY_AGENCY_DATA_DIR = prevDataDir;
      }
    }

    const client = createMcpClient(tempDir);
    try {
      const initRes = await client.request("initialize", {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "m3-test", version: "1.0.0" }
      });
      assert.equal(initRes.result.protocolVersion, "2024-11-05");
      assert.equal(initRes.result.serverInfo.name, "agy-agency-agents");
      assert.ok(initRes.result.capabilities.tools);

      client.notify("notifications/initialized");

      const pingRes = await client.request("ping");
      assert.deepEqual(pingRes.result, {});

      const listRes = await client.request("tools/list");
      const toolNames = listRes.result.tools.map((t) => t.name);
      assert.deepEqual(toolNames, [
        "agency_search_experts",
        "agency_recommend_experts",
        "agency_get_expert",
        "agency_list_teams",
        "agency_summon_expert",
        "agency_summon_team",
        "agency_manage",
        "agency_open_ui"
      ]);

      // Summon tools must expose a per-call timeout, otherwise long-form expert
      // work on slow reasoning models dies at the 60s default.
      const byName = Object.fromEntries(listRes.result.tools.map((t) => [t.name, t]));
      for (const name of ["agency_summon_expert", "agency_summon_team"]) {
        const props = byName[name].inputSchema?.properties ?? {};
        assert.equal(props.timeoutMs?.type, "number", `${name} must accept a numeric timeoutMs`);
      }

      // 1. agency_search_experts
      const searchToolRes = await client.callTool("agency_search_experts", {
        division: "engineering",
        query: "AI 工程师",
        limit: 5
      });
      assert.equal(searchToolRes.isError, false);
      const searchData = JSON.parse(searchToolRes.content[0].text);
      assert.ok(searchData.total >= 1);
      assert.ok(searchData.items.some((x) => x.slug === "engineering-ai-engineer"));
      assert.equal("prompt" in searchData.items[0], false);

      // 1b. A model that sends `queries` (array) instead of `query` must still get a filtered list,
      // not the whole catalog.
      const aliasRes = await client.callTool("agency_search_experts", { queries: ["AI 工程师"] });
      assert.equal(aliasRes.isError, false);
      const aliasData = JSON.parse(aliasRes.content[0].text);
      assert.ok(aliasData.total >= 1);
      assert.ok(aliasData.items.some((x) => x.slug === "engineering-ai-engineer"));
      const wholeCatalog = JSON.parse(
        (await client.callTool("agency_search_experts", {})).content[0].text
      ).total;
      assert.ok(aliasData.total < wholeCatalog, "alias query should filter, not list all");
      const aliasSame = await client.callTool("agency_search_experts", { keywords: "AI 工程师" });
      assert.equal(JSON.parse(aliasSame.content[0].text).total, aliasData.total);

      // 2. agency_get_expert
      const getToolRes = await client.callTool("agency_get_expert", {
        expert: "engineering-ai-engineer",
        locale: "zh"
      });
      const expertData = JSON.parse(getToolRes.content[0].text);
      assert.equal(expertData.slug, "engineering-ai-engineer");
      assert.equal(expertData.locale, "zh");
      assert.equal(expertData.modelBinding, null);
      assert.match(expertData.prompt, /AI 工程师/);

      // 3. agency_list_teams
      const teamsToolRes = await client.callTool("agency_list_teams", {
        query: "relay"
      });
      const teamsData = JSON.parse(teamsToolRes.content[0].text);
      assert.equal(teamsData.total, 2);
      assert.deepEqual(
        teamsData.items.map((t) => t.id).sort(),
        ["data-diagnostics", "fullstack-delivery"]
      );

      // 4. agency_manage(list_providers) - must mask secret
      const providersRes = await client.callTool("agency_manage", {
        action: "list_providers"
      });
      const providersData = JSON.parse(providersRes.content[0].text);
      assert.equal(providersData.total, 1);
      assert.equal("apiKey" in providersData.items[0], false);
      assert.equal(providersData.items[0].apiKeyMasked, "sk-m****7788");
      assert.equal(providersData.items[0].hasApiKey, true);

      // 5. agency_open_ui
      const uiRes = await client.callTool("agency_open_ui", {});
      assert.match(
        uiRes.content[0].text,
        /\[专家工作台\]\(sidecar:\/\/agy-agency-agents\/studio\/\)/
      );

      assert.equal(client.getStderr(), "");
    } finally {
      await client.close();
    }
  });

  it("supports agency_summon_expert in both native_subagent fallback and external model modes", async () => {
    const prevDataDir = process.env.AGY_AGENCY_DATA_DIR;
    process.env.AGY_AGENCY_DATA_DIR = tempDir;
    try {
      upsertProvider({
        id: "mock-oa",
        name: "Mock OpenAI",
        protocol: "openai",
        baseUrl: `${baseUrl}/v1`,
        apiKey: "sk-summon-expert-secret-1234",
        model: "gpt-4o-mini"
      });
    } finally {
      if (prevDataDir === undefined) {
        delete process.env.AGY_AGENCY_DATA_DIR;
      } else {
        process.env.AGY_AGENCY_DATA_DIR = prevDataDir;
      }
    }

    const client = createMcpClient(tempDir);
    try {
      await client.request("initialize", { protocolVersion: "2024-11-05" });

      // Path A: Unbound expert without providerId -> native_subagent fallback (no error)
      const nativeRes = await client.callTool("agency_summon_expert", {
        expert: "engineering-ai-engineer",
        task: "设计一个多模型路由模块"
      });
      assert.equal(nativeRes.isError, false);
      const nativeData = JSON.parse(nativeRes.content[0].text);
      assert.equal(nativeData.mode, "native_subagent");
      assert.equal(nativeData.expert.slug, "engineering-ai-engineer");
      assert.match(nativeData.prompt, /AI 工程师/);
      assert.equal(nativeData.task, "设计一个多模型路由模块");
      assert.match(nativeData.instruction, /直接调用 invoke_subagent/);
      assert.match(nativeData.instruction, /不要 define_subagent/);
      // The host rejects an unknown TypeName; the instruction must say how to recover.
      assert.match(nativeData.instruction, /TypeName 必填/);
      assert.match(nativeData.instruction, /宿主报类型不存在时，先 define_subagent/);
      assert.match(nativeData.instruction, /仅输出专家答案/);
      assert.equal(capturedRequests.length, 0);

      // Path B: Explicit providerId -> external model execution via runner.mjs
      const explicitExtRes = await client.callTool("agency_summon_expert", {
        expert: "engineering-ai-engineer",
        task: "评估向量检索方案",
        providerId: "mock-oa",
        model: "gpt-4o"
      });
      assert.equal(explicitExtRes.isError, false);
      const explicitExtData = JSON.parse(explicitExtRes.content[0].text);
      assert.equal(explicitExtData.mode, "external");
      assert.equal(explicitExtData.expert.slug, "engineering-ai-engineer");
      assert.equal(explicitExtData.model, "gpt-4o");
      assert.equal(typeof explicitExtData.latencyMs, "number");
      assert.match(explicitExtData.text, /MOCK_REPLY\(gpt-4o\)/);
      assert.match(explicitExtData.text, /评估向量检索方案/);

      // Path C: Bind model via agency_manage(bind_model), then summon without explicit providerId
      const bindRes = await client.callTool("agency_manage", {
        action: "bind_model",
        payload: {
          slug: "engineering-backend-architect",
          providerId: "mock-oa",
          model: "gpt-4o-mini"
        }
      });
      const bindData = JSON.parse(bindRes.content[0].text);
      assert.deepEqual(bindData.modelBinding, {
        providerId: "mock-oa",
        model: "gpt-4o-mini"
      });

      const boundExtRes = await client.callTool("agency_summon_expert", {
        expert: "engineering-backend-architect",
        task: "评审幂等性设计"
      });
      assert.equal(boundExtRes.isError, false);
      const boundExtData = JSON.parse(boundExtRes.content[0].text);
      assert.equal(boundExtData.mode, "external");
      assert.equal(boundExtData.model, "gpt-4o-mini");
      assert.match(boundExtData.text, /评审幂等性设计/);
    } finally {
      await client.close();
    }
  });

  it("treats an empty task as the expert's default task", async () => {
    const prevDataDir = process.env.AGY_AGENCY_DATA_DIR;
    process.env.AGY_AGENCY_DATA_DIR = tempDir;
    try {
      upsertProvider({
        id: "mock-default-task",
        name: "Mock Default Task",
        protocol: "openai",
        baseUrl: `${baseUrl}/v1`,
        apiKey: "sk-default-task-secret-1234",
        model: "gpt-4o-mini"
      });
    } finally {
      if (prevDataDir === undefined) {
        delete process.env.AGY_AGENCY_DATA_DIR;
      } else {
        process.env.AGY_AGENCY_DATA_DIR = prevDataDir;
      }
    }

    const client = createMcpClient(tempDir);
    try {
      await client.request("initialize", { protocolVersion: "2024-11-05" });

      const listRes = await client.request("tools/list");
      const summonTool = listRes.result.tools.find((t) => t.name === "agency_summon_expert");
      assert.deepEqual(summonTool.inputSchema.required, ["expert"]);
      assert.match(summonTool.inputSchema.properties.task.description, /default task/);

      // Native path: the panel prefix ends with a colon and nothing after it.
      const nativeRes = await client.callTool("agency_summon_expert", {
        expert: "engineering-ai-engineer",
        task: ""
      });
      assert.equal(nativeRes.isError, false);
      const nativeData = JSON.parse(nativeRes.content[0].text);
      assert.equal(nativeData.mode, "native_subagent");
      assert.equal(nativeData.defaultTask, true);
      assert.equal(nativeData.task, "");
      assert.match(nativeData.prompt, /AI 工程师/);
      assert.match(nativeData.instruction, /不要先反问/);
      assert.equal(capturedRequests.length, 0);

      // External path: the task may be omitted entirely.
      const externalRes = await client.callTool("agency_summon_expert", {
        expert: "engineering-ai-engineer",
        providerId: "mock-default-task"
      });
      assert.equal(externalRes.isError, false);
      const externalData = JSON.parse(externalRes.content[0].text);
      assert.equal(externalData.mode, "external");
      assert.equal(externalData.defaultTask, true);
      assert.match(externalData.text, /执行你在提示词里定义的默认任务/);
    } finally {
      await client.close();
    }
  });

  it("warns when a tool-dependent expert is bound or run as a text-only external call", async () => {
    const prevDataDir = process.env.AGY_AGENCY_DATA_DIR;
    process.env.AGY_AGENCY_DATA_DIR = tempDir;
    try {
      upsertProvider({
        id: "mock-oa",
        name: "Mock OpenAI",
        protocol: "openai",
        baseUrl: `${baseUrl}/v1`,
        apiKey: "sk-mcp-secret-token-7788",
        model: "gpt-4o-mini"
      });
      upsertCustomExpert({
        slug: "m3-trend-watcher",
        name: "榜单观察员",
        division: "marketing",
        prompt: "抓取今日榜单并落盘为 HTML 文件"
      });
    } finally {
      if (prevDataDir === undefined) {
        delete process.env.AGY_AGENCY_DATA_DIR;
      } else {
        process.env.AGY_AGENCY_DATA_DIR = prevDataDir;
      }
    }

    const client = createMcpClient(tempDir);
    try {
      // Binding still goes through; the warning rides along.
      const bindRes = await client.callTool("agency_manage", {
        action: "bind_model",
        payload: { slug: "m3-trend-watcher", providerId: "mock-oa" }
      });
      assert.equal(bindRes.isError, false);
      const bindData = JSON.parse(bindRes.content[0].text);
      assert.equal(bindData.modelBinding.providerId, "mock-oa");
      assert.match(bindData.warning, /需要工具/);

      const extRes = await client.callTool("agency_summon_expert", {
        expert: "m3-trend-watcher",
        task: "出今天的榜单"
      });
      assert.equal(extRes.isError, false);
      const extData = JSON.parse(extRes.content[0].text);
      assert.equal(extData.mode, "external");
      assert.equal(extData.expert.needsTools, true);
      assert.match(extData.warning, /纯文本/);
      assert.match(extData.instruction, /warning/);

      // Unbound: no warning anywhere, and the native path is offered.
      const unbindRes = await client.callTool("agency_manage", {
        action: "bind_model",
        payload: { slug: "m3-trend-watcher" }
      });
      const unbindData = JSON.parse(unbindRes.content[0].text);
      assert.equal(unbindData.modelBinding, null);
      assert.equal(unbindData.warning, undefined);

      const nativeRes = await client.callTool("agency_summon_expert", {
        expert: "m3-trend-watcher",
        task: "出今天的榜单"
      });
      const nativeData = JSON.parse(nativeRes.content[0].text);
      assert.equal(nativeData.mode, "native_subagent");
      assert.equal(nativeData.warning, undefined);
    } finally {
      await client.close();
    }
  });

  it("accepts arguments as a JSON string or wrapped under Arguments, and names the format when nothing usable arrives", async () => {
    const client = createMcpClient(tempDir);
    try {
      const initRes = await client.request("initialize", {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "m3-test", version: "1.0.0" }
      });
      assert.match(initRes.result.instructions, /JSON object/);

      // Observed on a live session: a gateway delivered Arguments as a JSON string; the server
      // silently read {} and every call reported a missing parameter the caller had passed.
      const asString = await client.request("tools/call", {
        name: "agency_summon_expert",
        arguments: JSON.stringify({ expert: "engineering-ai-engineer", task: "你是谁" })
      });
      assert.equal(JSON.parse(asString.result.content[0].text).mode, "info");

      const wrapped = await client.request("tools/call", {
        name: "agency_search_experts",
        arguments: { Arguments: JSON.stringify({ query: "marketing-content-creator", limit: 2 }) }
      });
      const wrappedData = JSON.parse(wrapped.result.content[0].text);
      assert.equal(wrappedData.total, 1);
      assert.equal(wrappedData.items[0].slug, "marketing-content-creator");

      // A call that takes no parameters still works with no arguments at all.
      const bare = await client.request("tools/call", { name: "agency_list_teams" });
      assert.ok(JSON.parse(bare.result.content[0].text).items.length >= 4);

      // Unusable input is named, instead of becoming a misleading missing-parameter error.
      const broken = await client.request("tools/call", {
        name: "agency_summon_expert",
        arguments: "{expert: marketing-content-creator}"
      });
      assert.equal(broken.result.isError, true);
      assert.match(broken.result.content[0].text, /No parameters reached the tool/);
      assert.match(broken.result.content[0].text, /JSON object/);
    } finally {
      await client.close();
    }
  });

  it("answers expert and team identity questions without prompts or subagents", async () => {
    const client = createMcpClient(tempDir);
    try {
      await client.request("initialize", { protocolVersion: "2024-11-05" });

      const expertRes = await client.callTool("agency_summon_expert", {
        expert: "AI 数据修复工程师",
        task: "你是谁"
      });
      assert.equal(expertRes.isError, false);
      const expertData = JSON.parse(expertRes.content[0].text);
      assert.equal(expertData.mode, "info");
      assert.match(expertData.text, /^我是「AI 数据修复工程师」，/);
      assert.equal(Object.hasOwn(expertData, "prompt"), false);
      assert.match(expertData.instruction, /不调用 subagent/);

      const teamRes = await client.callTool("agency_summon_team", {
        team: "技术方案评审团",
        task: "你们是谁"
      });
      assert.equal(teamRes.isError, false);
      const teamData = JSON.parse(teamRes.content[0].text);
      assert.equal(teamData.mode, "info");
      assert.match(teamData.text, /^我们是「技术方案评审团」，/);
      assert.equal(Object.hasOwn(teamData, "members"), false);
      assert.match(teamData.instruction, /不调用任何 subagent/);
      assert.match(teamData.instruction, /不添加标题、表格、成员名单/);
    } finally {
      await client.close();
    }
  });

  it("supports agency_summon_team for native_swarm, parallel/review (concurrency <= 4), and relay modes", async () => {
    const prevDataDir = process.env.AGY_AGENCY_DATA_DIR;
    process.env.AGY_AGENCY_DATA_DIR = tempDir;
    try {
      upsertProvider({
        id: "mock-team-oa",
        name: "Mock Team OpenAI",
        protocol: "openai",
        baseUrl: `${baseUrl}/v1`,
        apiKey: "sk-team-secret-5566",
        model: "gpt-4o-mini"
      });
    } finally {
      if (prevDataDir === undefined) {
        delete process.env.AGY_AGENCY_DATA_DIR;
      } else {
        process.env.AGY_AGENCY_DATA_DIR = prevDataDir;
      }
    }

    const client = createMcpClient(tempDir);
    try {
      await client.request("initialize", { protocolVersion: "2024-11-05" });

      // 1. native_swarm when no providerId and no member modelBinding
      const nativeTeamRes = await client.callTool("agency_summon_team", {
        team: "tech-review",
        task: "评审分布式任务队列方案"
      });
      assert.equal(nativeTeamRes.isError, false);
      const nativeTeamData = JSON.parse(nativeTeamRes.content[0].text);
      assert.equal(nativeTeamData.mode, "native_swarm");
      assert.equal(nativeTeamData.team.id, "tech-review");
      assert.equal(typeof nativeTeamData.team.brief, "string");
      assert.ok(nativeTeamData.team.brief.length > 10, "built-in team must expose a non-empty brief");
      assert.equal(nativeTeamData.members.length, 4);
      assert.ok(nativeTeamData.members.every((m) => typeof m.prompt === "string" && m.prompt.length > 0));
      assert.equal(nativeTeamData.summary.total, 4);
      assert.equal(nativeTeamData.summary.native, 4);
      assert.equal(nativeTeamData.summary.executed, 0);
      assert.equal(nativeTeamData.summary.failed, 0);
      assert.equal(nativeTeamData.summary.hint, undefined, "no hint when nothing failed");

      // 2. parallel mode with 5 members -> verifies mapPool concurrency cap <= 4
      const parallelRes = await client.callTool("agency_summon_team", {
        team: "product-launch",
        task: "评估新版本上线准备度",
        providerId: "mock-team-oa"
      });
      assert.equal(parallelRes.isError, false);
      const parallelData = JSON.parse(parallelRes.content[0].text);
      assert.equal(parallelData.mode, "external");
      assert.equal(parallelData.results.length, 5);
      assert.ok(parallelData.results.every((r) => r.ok === true));
      assert.equal(parallelData.summary.total, 5);
      assert.equal(parallelData.summary.ok, 5);
      assert.equal(parallelData.summary.failed, 0);
      assert.ok(parallelData.results.every((r) => r.attempts === 1), "a healthy reply must not be retried");
      assert.ok(maxConcurrentRequests <= 4, `Expected concurrency <= 4, got ${maxConcurrentRequests}`);

      // 3. relay mode -> sequential execution passing previous outputs to next step
      capturedRequests.length = 0;
      const relayRes = await client.callTool("agency_summon_team", {
        team: "fullstack-delivery",
        task: "构建用户反馈看板",
        providerId: "mock-team-oa"
      });
      assert.equal(relayRes.isError, false);
      const relayData = JSON.parse(relayRes.content[0].text);
      assert.equal(relayData.mode, "external");
      assert.equal(relayData.results.length, 5);
      assert.equal(capturedRequests.length, 5);
      // Step 2+ user message must include previous step output
      const secondUserMsg = capturedRequests[1].body.messages[1].content;
      assert.match(secondUserMsg, /前序专家接力输出/);
      assert.match(secondUserMsg, /第 1 棒/);
      assert.match(secondUserMsg, /MOCK_REPLY\(gpt-4o-mini\)/);
      // Step 3+ must label the correct prior leg, not always "第 1 棒"
      const thirdUserMsg = capturedRequests[2].body.messages[1].content;
      assert.match(thirdUserMsg, /第 2 棒/);
      assert.doesNotMatch(thirdUserMsg, /undefined/);
    } finally {
      await client.close();
    }
  });

  it("serves an English tool surface and English execution guidance when locale is en", async () => {
    const client = createMcpClient(tempDir);
    try {
      await client.request("initialize", { protocolVersion: "2024-11-05" });

      const listRes = await client.request("tools/list");
      for (const tool of listRes.result.tools) {
        assert.match(tool.description, / \/ [A-Z]/, `${tool.name} must describe itself in both languages`);
      }
      const localeProps = listRes.result.tools
        .filter((tool) => tool.inputSchema?.properties?.locale)
        .map((tool) => tool.inputSchema.properties.locale);
      assert.ok(localeProps.length >= 3, "expert and team tools must accept locale");
      for (const prop of localeProps) {
        assert.deepEqual(prop.enum, ["zh", "en"]);
        assert.match(prop.description, /defaults to zh/);
      }

      const res = await client.callTool("agency_summon_expert", {
        expert: "engineering-ai-engineer",
        task: "Map the model routing module",
        locale: "en"
      });
      assert.equal(res.isError, false);
      const data = JSON.parse(res.content[0].text);
      assert.equal(data.mode, "native_subagent");
      assert.equal(data.expert.locale, "en");
      assert.match(data.prompt, /Execution boundaries for this run/);
      assert.match(data.prompt, /Sovereignty red line/);
      assert.doesNotMatch(data.instruction, /[\u4e00-\u9fff]/);
      assert.match(data.instruction, /invoke_subagent/);
      assert.match(data.instruction, /no process notes/);
      assert.equal(capturedRequests.length, 0, "the native path must not call any provider");

      const teamRes = await client.callTool("agency_summon_team", {
        team: "tech-review",
        task: "Review the queue design",
        locale: "en"
      });
      assert.equal(teamRes.isError, false);
      const teamData = JSON.parse(teamRes.content[0].text);
      assert.equal(teamData.mode, "native_swarm");
      assert.equal(teamData.team.nameEn, "Technical Design Review Board");
      assert.ok(teamData.team.descriptionEn);
      assert.doesNotMatch(teamData.team.descriptionEn, /[\u4e00-\u9fff]/);
      assert.ok(teamData.team.briefEn);
      assert.doesNotMatch(teamData.team.briefEn, /[\u4e00-\u9fff]/);
      assert.ok(
        teamData.members.every((m) => m.role && !/[\u4e00-\u9fff]/.test(m.role)),
        "English team summon must use roleEn for every member"
      );
      assert.ok(
        teamData.members.every((m) => /Sovereignty red line/.test(m.prompt)),
        "every team member prompt must carry the sovereignty clause"
      );
    } finally {
      await client.close();
    }
  });
});
