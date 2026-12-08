import { executionPrompt } from '../lib/execution-contract.mjs';
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { after, afterEach, before, beforeEach, describe, it } from "node:test";

import {
  deleteProvider,
  getProviderSecret,
  loadProviders,
  maskApiKey,
  upsertProvider,
} from "../lib/providers.mjs";
import {
  SYSTEM_ROLE_PROBE_SYSTEM,
  SYSTEM_ROLE_PROBE_USER,
  detectSystemRole,
  mapPool,
  runWithProvider,
  testProviderConnection,
} from "../lib/runner.mjs";

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

describe("M2 providers.mjs", () => {
  let tempDir;
  let prevDataDir;

  beforeEach(() => {
    prevDataDir = process.env.AGY_AGENCY_DATA_DIR;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "agy-m2-providers-"));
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

  it("masks API keys according to length rules", () => {
    assert.equal(maskApiKey(""), "");
    assert.equal(maskApiKey(null), "");
    assert.equal(maskApiKey("short"), "****");
    assert.equal(maskApiKey("12345678"), "****");
    assert.equal(maskApiKey("sk-1234567890abcd"), "sk-1****abcd");
  });

  it("creates, loads (masked vs secret), updates preserving secret, and deletes providers", () => {
    assert.deepEqual(loadProviders(), []);

    const created = upsertProvider({
      id: "openai-main",
      name: "OpenAI Main",
      protocol: "openai",
      baseUrl: "https://api.example.com/v1/",
      apiKey: "sk-secret-key-9988",
      model: "gpt-4o-mini",
      models: ["gpt-4o-mini", "gpt-4o"],
      temperature: 0.3,
      timeoutMs: 12000,
    });

    assert.equal(created.id, "openai-main");
    assert.equal(created.baseUrl, "https://api.example.com/v1");
    assert.equal("apiKey" in created, false);
    assert.equal(created.apiKeyMasked, "sk-s****9988");
    assert.equal(created.hasApiKey, true);
    assert.equal(created.enabled, true);

    const maskedList = loadProviders();
    assert.equal(maskedList.length, 1);
    assert.equal("apiKey" in maskedList[0], false);
    assert.equal(maskedList[0].apiKeyMasked, "sk-s****9988");
    assert.equal(maskedList[0].hasApiKey, true);

    const secretList = loadProviders({ includeSecrets: true });
    assert.equal(secretList[0].apiKey, "sk-secret-key-9988");
    assert.equal(getProviderSecret("openai-main"), "sk-secret-key-9988");
    assert.equal(getProviderSecret("non-existent"), null);

    // Updating with empty string preserves original key
    upsertProvider({
      id: "openai-main",
      name: "OpenAI Renamed",
      apiKey: "",
    });
    assert.equal(getProviderSecret("openai-main"), "sk-secret-key-9988");

    // Updating with "****" placeholder preserves original key
    upsertProvider({
      id: "openai-main",
      apiKey: "****",
    });
    assert.equal(getProviderSecret("openai-main"), "sk-secret-key-9988");

    // Updating with masked string preserves original key
    upsertProvider({
      id: "openai-main",
      apiKey: "sk-s****9988",
    });
    assert.equal(getProviderSecret("openai-main"), "sk-secret-key-9988");

    // Updating with new key replaces it
    const updated = upsertProvider({
      id: "openai-main",
      apiKey: "sk-rotated-new-1234",
      enabled: false,
    });
    assert.equal(updated.apiKeyMasked, "sk-r****1234");
    assert.equal(updated.enabled, false);
    assert.equal(getProviderSecret("openai-main"), "sk-rotated-new-1234");

    assert.equal(deleteProvider("openai-main"), true);
    assert.equal(deleteProvider("openai-main"), false);
    assert.deepEqual(loadProviders(), []);
  });

  it("validates protocol and baseUrl", () => {
    assert.throws(
      () =>
        upsertProvider({
          name: "Bad Proto",
          protocol: "bedrock",
          baseUrl: "https://example.com",
          apiKey: "k",
        }),
      /Invalid protocol/i,
    );

    assert.throws(
      () =>
        upsertProvider({
          name: "Bad URL",
          protocol: "openai",
          baseUrl: "not-a-url",
          apiKey: "k",
        }),
      /Invalid baseUrl/i,
    );

    assert.throws(
      () =>
        upsertProvider({
          name: "FTP URL",
          protocol: "openai",
          baseUrl: "ftp://example.com",
          apiKey: "k",
        }),
      /Unsupported baseUrl protocol/i,
    );
  });

  it("validates systemPromptMode and defaults to auto", () => {
    const created = upsertProvider({
      name: "Prompt Mode",
      protocol: "openai",
      baseUrl: "https://example.com/v1",
      apiKey: "k",
    });
    assert.equal(created.systemPromptMode, "auto");

    assert.equal(upsertProvider({ id: created.id, systemPromptMode: "TASK" }).systemPromptMode, "task");
    assert.equal(upsertProvider({ id: created.id, name: "renamed" }).systemPromptMode, "task", "unset keeps the stored mode");
    assert.equal(upsertProvider({ id: created.id, systemPromptMode: null }).systemPromptMode, "auto");

    assert.throws(
      () => upsertProvider({ id: created.id, systemPromptMode: "yolo" }),
      /Invalid systemPromptMode/,
    );
    assert.equal(loadProviders()[0].systemPromptMode, "auto", "a rejected value is not persisted");
  });
});

describe("M2 runner.mjs", () => {
  let tempDir;
  let prevDataDir;
  let server;
  let baseUrl;
  const capturedRequests = [];
  // The system-role probe is a request of its own; assertions about what a run sent
  // look at content requests only.
  const isProbe = (r) => JSON.stringify(r.body ?? "").includes(SYSTEM_ROLE_PROBE_SYSTEM);
  const probeRequests = () => capturedRequests.filter(isProbe);
  const contentRequests = () => capturedRequests.filter((r) => !isProbe(r));

  before(async () => {
    server = http.createServer(async (req, res) => {
      const rawBody = await readRequestBody(req);
      let jsonBody = null;
      try {
        jsonBody = rawBody ? JSON.parse(rawBody) : null;
      } catch {
        jsonBody = null;
      }

      capturedRequests.push({
        method: req.method,
        url: req.url,
        headers: req.headers,
        body: jsonBody,
      });

      const parsedUrl = new URL(req.url, "http://127.0.0.1");

      if (parsedUrl.pathname === "/slow/chat/completions") {
        setTimeout(() => {
          if (!res.writableEnded) {
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(
              JSON.stringify({
                choices: [{ message: { content: "too late" } }],
              }),
            );
          }
        }, 400);
        return;
      }

      if (parsedUrl.pathname === "/echo-error/v1/messages") {
        const keyHeader = req.headers["x-api-key"] || "";
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            error: {
              message: `Invalid credentials for key ${keyHeader} (Bearer ${keyHeader})`,
            },
          }),
        );
        return;
      }

      // Every mock channel answers the system-role probe in its protocol's own shape;
      // /nosys/* answers like a gateway that deleted the system message (anything but a 7).
      if (rawBody.includes(SYSTEM_ROLE_PROBE_SYSTEM)) {
        const text = parsedUrl.pathname.startsWith("/nosys/")
          ? "我是一个助手，很高兴为你服务。"
          : "7";
        const shape = parsedUrl.pathname.includes(":generateContent")
          ? { candidates: [{ content: { parts: [{ text }] } }] }
          : parsedUrl.pathname.endsWith("/messages")
            ? { content: [{ type: "text", text }] }
            : { choices: [{ message: { content: text }, finish_reason: "stop" }] };
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(shape));
        return;
      }

      if (
        parsedUrl.pathname === "/v1/chat/completions" ||
        parsedUrl.pathname === "/direct/chat/completions" ||
        parsedUrl.pathname === "/nosys/v1/chat/completions"
      ) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            choices: [
              {
                message: {
                  content:
                    jsonBody?.messages?.[1]?.content === "Reply with OK"
                      ? "OK"
                      : jsonBody?.messages?.[1]?.content === "Reply with nothing"
                        ? ""
                        : "openai-reply",
                },
              },
            ],
            usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
          }),
        );
        return;
      }

      if (parsedUrl.pathname === "/swapped/v1/chat/completions") {
        // A relay that answers 200 OK for a request it did not serve: the requested model
        // appears only in the request body, and a different one in the reply.
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            model: "cn/glm-5.4",
            choices: [{ message: { content: "swapped-reply" }, finish_reason: "stop" }],
            usage: { prompt_tokens: 9, completion_tokens: 4, total_tokens: 13 },
          }),
        );
        return;
      }

      if (parsedUrl.pathname === "/mixed/v1/chat/completions") {
        const userMsg = jsonBody?.messages?.[1]?.content ?? "";
        if (userMsg === "Reply with OK") {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ choices: [{ message: { content: "OK" }, finish_reason: "stop" }] }));
          return;
        }
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            choices: [
              {
                finish_reason: "tool_calls",
                message: {
                  content: "",
                  tool_calls: [
                    {
                      id: "call_probe",
                      type: "function",
                      function: { name: "bash", arguments: "{\"cmd\":\"echo hi\"}" },
                    },
                  ],
                },
              },
            ],
            usage: { prompt_tokens: 18, completion_tokens: 12, total_tokens: 30 },
          }),
        );
        return;
      }

      if (parsedUrl.pathname === "/toolcall/v1/chat/completions") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            choices: [
              {
                finish_reason: "tool_calls",
                message: {
                  content: "",
                  tool_calls: [
                    {
                      id: "call_1",
                      type: "function",
                      function: { name: "bash", arguments: "{\"cmd\":\"ls\"}" },
                    },
                  ],
                },
              },
            ],
            usage: { prompt_tokens: 20, completion_tokens: 30, total_tokens: 50 },
          }),
        );
        return;
      }

      if (
        parsedUrl.pathname === "/v1/messages" ||
        parsedUrl.pathname === "/custom/v1/messages" ||
        parsedUrl.pathname === "/nosys/v1/messages"
      ) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            content: [{ type: "text", text: "anthropic-reply" }],
            usage: { input_tokens: 12, output_tokens: 6 },
          }),
        );
        return;
      }

      if (
        parsedUrl.pathname === "/v1beta/models/gemini-2.5-flash:generateContent" ||
        parsedUrl.pathname === "/direct/models/gemini-2.5-flash:generateContent" ||
        parsedUrl.pathname === "/nosys/v1beta/models/gemini-2.5-flash:generateContent"
      ) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [{ text: "gemini-reply" }],
                },
              },
            ],
            usageMetadata: {
              promptTokenCount: 8,
              candidatesTokenCount: 4,
              totalTokenCount: 12,
            },
          }),
        );
        return;
      }

      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: { message: `Not found: ${req.url}` } }));
    });

    await new Promise((resolve) => {
      server.listen(0, "127.0.0.1", resolve);
    });
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    capturedRequests.length = 0;
    prevDataDir = process.env.AGY_AGENCY_DATA_DIR;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "agy-m2-runner-"));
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

  it("executes OpenAI protocol and avoids duplicate /chat/completions suffix", async () => {
    upsertProvider({
      id: "oa-1",
      name: "OpenAI Mock",
      protocol: "openai",
      baseUrl: `${baseUrl}/v1`,
      apiKey: "sk-openai-secret-1111",
      model: "gpt-4o-mini",
      temperature: 0.2,
    });

    const res = await runWithProvider({
      providerId: "oa-1",
      systemPrompt: "Be concise.",
      task: "Say hello",
    });

    assert.equal(res.ok, true);
    assert.equal(res.providerId, "oa-1");
    assert.equal(res.model, "gpt-4o-mini");
    assert.equal(res.text, "openai-reply");
    assert.equal(typeof res.latencyMs, "number");
    assert.deepEqual(res.usage, {
      prompt_tokens: 10,
      completion_tokens: 5,
      total_tokens: 15,
    });

    assert.equal(res.promptMode, "system", "a channel that answers the probe with 7 keeps the system message");
    assert.equal(res.promptModeDetected, true);

    assert.equal(probeRequests().length, 1, "one probe before the first content request");
    assert.equal(probeRequests()[0].url, "/v1/chat/completions");
    assert.deepEqual(probeRequests()[0].body.messages, [
      { role: "system", content: SYSTEM_ROLE_PROBE_SYSTEM },
      { role: "user", content: SYSTEM_ROLE_PROBE_USER },
    ]);

    const contentReqs = contentRequests();
    assert.equal(contentReqs.length, 1);
    assert.equal(contentReqs[0].url, "/v1/chat/completions");
    assert.equal(
      contentReqs[0].headers.authorization,
      "Bearer sk-openai-secret-1111",
    );
    assert.deepEqual(contentReqs[0].body, {
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: executionPrompt("Be concise.", { external: true }) },
        { role: "user", content: "Say hello" },
      ],
      temperature: 0.2,
    });

    // Already ending with /chat/completions
    upsertProvider({
      id: "oa-direct",
      name: "OpenAI Direct",
      protocol: "openai",
      baseUrl: `${baseUrl}/direct/chat/completions`,
      apiKey: "sk-openai-secret-2222",
      model: "gpt-4o",
    });

    const directRes = await testProviderConnection("oa-direct");
    assert.equal(directRes.ok, true);
    const directReqs = contentRequests().filter((r) => r.url === "/direct/chat/completions");
    assert.equal(directReqs[0].body.messages[1].content, "Reply with OK");
    assert.equal(directRes.systemRole.honored, true);
    assert.equal(directRes.systemRole.advice, "");
  });

  it("treats an empty assistant message as a failure instead of a blank success", async () => {
    upsertProvider({
      id: "oa-empty",
      name: "OpenAI Empty",
      protocol: "openai",
      baseUrl: `${baseUrl}/v1`,
      apiKey: "sk-openai-empty-3333",
      model: "gpt-4o",
    });

    const res = await runWithProvider({
      providerId: "oa-empty",
      task: "Reply with nothing",
      systemPrompt: "Be concise.",
    });

    assert.equal(res.ok, false);
    assert.equal(res.text, "");
    assert.match(res.error, /empty assistant message/i);
  });

  it("names a provider tool call instead of reporting a blank reply", async () => {
    upsertProvider({
      id: "oa-toolcall",
      name: "OpenAI ToolCall",
      protocol: "openai",
      baseUrl: `${baseUrl}/toolcall/v1`,
      apiKey: "sk-openai-toolcall-4444",
      model: "gpt-4o",
    });

    const before = contentRequests().length;
    const res = await runWithProvider({
      providerId: "oa-toolcall",
      task: "Write three topic ideas",
      systemPrompt: "Be concise.",
    });
    const attempts = contentRequests().length - before;

    assert.equal(res.ok, false);
    assert.equal(res.text, "");
    assert.equal(res.finishReason, "tool_calls");
    assert.deepEqual(res.toolCalls, ["bash"]);
    assert.match(res.error, /tool call/i);
    assert.match(res.error, /bash/);
    assert.equal(res.attempts, 2, "a provider tool call is retried once (the outcome is stochastic)");
    assert.equal(attempts, 2, "a provider tool call costs at most two requests");
  });

  it("skips the retry when the caller only wants the verdict", async () => {
    upsertProvider({
      id: "oa-toolcall-once",
      name: "OpenAI ToolCall Once",
      protocol: "openai",
      baseUrl: `${baseUrl}/toolcall/v1`,
      apiKey: "sk-openai-toolcall-7777",
      model: "gpt-4o",
    });

    const before = contentRequests().length;
    const res = await runWithProvider({
      providerId: "oa-toolcall-once",
      task: "列出当前目录下的文件。",
      systemPrompt: "你是一名助手。",
      retryToolCalls: false,
    });

    assert.equal(res.ok, false);
    assert.deepEqual(res.toolCalls, ["bash"]);
    assert.equal(res.attempts, 1);
    assert.equal(contentRequests().length - before, 1);
  });

  it("flags a channel whose model calls tools instead of answering", async () => {
    upsertProvider({
      id: "oa-mixed",
      name: "OpenAI Mixed",
      protocol: "openai",
      baseUrl: `${baseUrl}/mixed/v1`,
      apiKey: "sk-openai-mixed-5555",
      model: "gpt-4o",
    });

    const res = await testProviderConnection("oa-mixed");

    assert.equal(res.ok, true, "connectivity itself still passes");
    assert.equal(res.toolCallRisk, true);
    assert.equal(res.behaviour.ok, false);
    assert.equal(res.behaviour.toolCallRisk, true);
    assert.deepEqual(res.behaviour.toolCalls, ["bash"]);
    assert.equal(res.behaviour.finishReason, "tool_calls");
    assert.equal(res.behaviour.attempts, 1, "stop at the first tool call");
    assert.equal(res.behaviour.probes.length, 1);
    assert.match(res.behaviour.advice, /换一个直接作答的模型/);
    assert.equal(res.systemRole.honored, true, "the tool-injecting gateway still honours system");
  });

  it("reports no tool-call risk for a channel that answers in plain text", async () => {
    upsertProvider({
      id: "oa-plain",
      name: "OpenAI Plain",
      protocol: "openai",
      baseUrl: `${baseUrl}/v1`,
      apiKey: "sk-openai-plain-6666",
      model: "gpt-4o",
    });

    const res = await testProviderConnection("oa-plain");

    assert.equal(res.ok, true);
    assert.equal(res.toolCallRisk, false);
    assert.equal(res.behaviour.ok, true);
    assert.equal(res.behaviour.toolCallRisk, false);
    assert.equal(res.behaviour.attempts, 2, "two clean probes confirm the verdict");
    assert.ok(res.behaviour.probes.every((p) => p.ok && p.chars > 0));
    assert.ok(res.behaviour.chars > 0);
    assert.equal(res.behaviour.advice, "");
  });

  it("executes Anthropic protocol with required headers and body", async () => {
    upsertProvider({
      id: "ant-1",
      name: "Anthropic Mock",
      protocol: "anthropic",
      baseUrl,
      apiKey: "sk-ant-secret-3333",
      model: "claude-3-7-sonnet",
    });

    const res = await runWithProvider({
      providerId: "ant-1",
      systemPrompt: "System rules",
      task: "Analyze this",
    });

    assert.equal(res.ok, true);
    assert.equal(res.text, "anthropic-reply");
    assert.deepEqual(res.usage, { input_tokens: 12, output_tokens: 6 });

    const reqs = contentRequests();
    assert.equal(reqs[0].url, "/v1/messages");
    assert.equal(reqs[0].headers["x-api-key"], "sk-ant-secret-3333");
    assert.equal(reqs[0].headers["anthropic-version"], "2023-06-01");
    assert.deepEqual(reqs[0].body, {
      model: "claude-3-7-sonnet",
      max_tokens: 4096,
      system: executionPrompt("System rules", { external: true }),
      messages: [{ role: "user", content: "Analyze this" }],
    });

    // Already ending with /messages
    upsertProvider({
      id: "ant-direct",
      name: "Anthropic Direct",
      protocol: "anthropic",
      baseUrl: `${baseUrl}/custom/v1/messages`,
      apiKey: "sk-ant-secret-4444",
      model: "claude-3-5-haiku",
    });
    const directRes = await runWithProvider({
      providerId: "ant-direct",
      systemPrompt: "Sys",
      task: "Ping",
    });
    assert.equal(directRes.ok, true);
    const allReqs = contentRequests();
    assert.equal(allReqs[1].url, "/custom/v1/messages");
    assert.equal(probeRequests().find((r) => r.url === "/custom/v1/messages").body.system, SYSTEM_ROLE_PROBE_SYSTEM);
  });

  it("executes Gemini protocol with query key and systemInstruction", async () => {
    upsertProvider({
      id: "gem-1",
      name: "Gemini Mock",
      protocol: "gemini",
      baseUrl,
      apiKey: "AIzaSySecretKey5555",
      model: "gemini-2.5-flash",
    });

    const res = await runWithProvider({
      providerId: "gem-1",
      systemPrompt: "Gem sys",
      task: "Gem task",
    });

    assert.equal(res.ok, true);
    assert.equal(res.text, "gemini-reply");
    assert.deepEqual(res.usage, {
      promptTokenCount: 8,
      candidatesTokenCount: 4,
      totalTokenCount: 12,
    });

    const reqs = contentRequests();
    assert.equal(
      reqs[0].url,
      "/v1beta/models/gemini-2.5-flash:generateContent?key=AIzaSySecretKey5555",
    );
    assert.deepEqual(reqs[0].body, {
      systemInstruction: { parts: [{ text: executionPrompt("Gem sys", { external: true }) }] },
      contents: [{ role: "user", parts: [{ text: "Gem task" }] }],
    });

    // Already includes :generateContent
    upsertProvider({
      id: "gem-direct",
      name: "Gemini Direct",
      protocol: "gemini",
      baseUrl: `${baseUrl}/direct/models/gemini-2.5-flash:generateContent`,
      apiKey: "AIzaSySecretKey6666",
      model: "gemini-2.5-flash",
    });
    const directRes = await runWithProvider({
      providerId: "gem-direct",
      systemPrompt: "S",
      task: "T",
    });
    assert.equal(directRes.ok, true);
    const allReqs = contentRequests();
    assert.equal(
      allReqs[1].url,
      "/direct/models/gemini-2.5-flash:generateContent?key=AIzaSySecretKey6666",
    );
  });

  it("handles timeouts and never leaks plaintext apiKey in error messages", async () => {
    const secret = "sk-super-secret-leak-test-9999";

    // Timeout case
    upsertProvider({
      id: "slow-oa",
      name: "Slow OpenAI",
      protocol: "openai",
      baseUrl: `${baseUrl}/slow`,
      apiKey: secret,
      model: "gpt-4o",
      timeoutMs: 50,
    });

    const timeoutRes = await runWithProvider({
      providerId: "slow-oa",
      systemPrompt: "S",
      task: "T",
    });
    assert.equal(timeoutRes.ok, false);
    assert.match(timeoutRes.error, /timed out/i);
    assert.equal(timeoutRes.error.includes(secret), false);

    // Upstream HTTP 401 echoing API key in response body
    upsertProvider({
      id: "echo-ant",
      name: "Echo Error Anthropic",
      protocol: "anthropic",
      baseUrl: `${baseUrl}/echo-error`,
      apiKey: secret,
      model: "claude-3-7-sonnet",
    });

    const httpErrRes = await runWithProvider({
      providerId: "echo-ant",
      systemPrompt: "S",
      task: "T",
    });
    assert.equal(httpErrRes.ok, false);
    assert.match(httpErrRes.error, /HTTP 401/);
    assert.equal(httpErrRes.error.includes(secret), false);

    // Gemini unreachable port error (ensuring ?key=secret in URL is never exposed)
    upsertProvider({
      id: "dead-gem",
      name: "Dead Gemini",
      protocol: "gemini",
      baseUrl: "http://127.0.0.1:1",
      apiKey: secret,
      model: "gemini-2.5-flash",
      timeoutMs: 1500,
    });

    const netErrRes = await runWithProvider({
      providerId: "dead-gem",
      systemPrompt: "S",
      task: "T",
    });
    assert.equal(netErrRes.ok, false);
    assert.equal(netErrRes.error.includes(secret), false);
    assert.equal(netErrRes.error.includes(encodeURIComponent(secret)), false);
  });

  it("detects a gateway that drops the system prompt and sends the prompt with the task instead", async () => {
    upsertProvider({
      id: "oa-nosys",
      name: "Gateway Without System",
      protocol: "openai",
      baseUrl: `${baseUrl}/nosys/v1`,
      apiKey: "sk-openai-nosys-8888",
      model: "gpt-4o",
    });

    const run = () => runWithProvider({ providerId: "oa-nosys", systemPrompt: "Be concise.", task: "Say hello" });

    const first = await run();
    assert.equal(first.ok, true);
    assert.equal(first.promptMode, "task");
    assert.equal(first.promptModeDetected, true);
    assert.equal(probeRequests().length, 1, "one probe before the first content request");
    const contentReqs = contentRequests();
    assert.equal(contentReqs.length, 1);
    assert.deepEqual(contentReqs[0].body.messages, [
      {
        role: "user",
        content: `${executionPrompt("Be concise.", { external: true })}\n\n---\n\n## 本次任务\nSay hello`,
      },
    ]);
    const cache = JSON.parse(fs.readFileSync(path.join(tempDir, "system-role-cache.json"), "utf8"));
    assert.equal(cache["oa-nosys::gpt-4o"].honored, false);

    const second = await run();
    assert.equal(second.promptMode, "task");
    assert.equal(second.promptModeDetected, undefined, "the cached verdict skips the probe");
    assert.equal(probeRequests().length, 1);

    // Re-saving the channel (URL, key, model list) invalidates the verdict.
    upsertProvider({ id: "oa-nosys", name: "Gateway Without System (renamed)" });
    const third = await run();
    assert.equal(third.promptMode, "task");
    assert.equal(third.promptModeDetected, true);
    assert.equal(probeRequests().length, 2);
  });

  it("shares one in-flight probe between concurrent calls on the same channel", async () => {
    upsertProvider({
      id: "oa-nosys-par",
      name: "Gateway Concurrent",
      protocol: "openai",
      baseUrl: `${baseUrl}/nosys/v1`,
      apiKey: "sk-openai-nosys-9999",
      model: "gpt-4o",
    });

    const results = await Promise.all(
      [1, 2, 3].map((n) =>
        runWithProvider({ providerId: "oa-nosys-par", systemPrompt: "S", task: `T${n}` }),
      ),
    );

    assert.ok(results.every((r) => r.ok && r.promptMode === "task"));
    assert.equal(probeRequests().length, 1);
    assert.equal(contentRequests().length, 3);
  });

  it("skips detection when the channel pins how the prompt is sent", async () => {
    upsertProvider({
      id: "oa-pinned-system",
      name: "Pinned System",
      protocol: "openai",
      baseUrl: `${baseUrl}/nosys/v1`,
      apiKey: "sk-openai-pin-1111",
      model: "gpt-4o",
      systemPromptMode: "system",
    });
    upsertProvider({
      id: "oa-pinned-task",
      name: "Pinned Task",
      protocol: "openai",
      baseUrl: `${baseUrl}/v1`,
      apiKey: "sk-openai-pin-2222",
      model: "gpt-4o",
      systemPromptMode: "task",
    });

    const asSystem = await runWithProvider({ providerId: "oa-pinned-system", systemPrompt: "S", task: "T" });
    assert.equal(asSystem.promptMode, "system", "pinned to system even though the channel drops it");
    assert.deepEqual(contentRequests().at(-1).body.messages[0], {
      role: "system",
      content: executionPrompt("S", { external: true }),
    });

    const asTask = await runWithProvider({ providerId: "oa-pinned-task", systemPrompt: "S", task: "T" });
    assert.equal(asTask.promptMode, "task", "pinned to task even though the channel honours system");
    assert.equal(contentRequests().at(-1).body.messages.length, 1);

    assert.equal(probeRequests().length, 0, "a pinned mode never probes");
  });

  it("omits system and systemInstruction when the prompt rides with the task", async () => {
    upsertProvider({
      id: "ant-nosys",
      name: "Anthropic Without System",
      protocol: "anthropic",
      baseUrl: `${baseUrl}/nosys`,
      apiKey: "sk-ant-nosys-3333",
      model: "claude-3-7-sonnet",
    });
    upsertProvider({
      id: "gem-nosys",
      name: "Gemini Without System",
      protocol: "gemini",
      baseUrl: `${baseUrl}/nosys`,
      apiKey: "AIzaNosysKey4444",
      model: "gemini-2.5-flash",
    });

    // "Sys" reads as a Chinese prompt, so the execution boundary and the heading are Chinese too.
    const embedded = `${executionPrompt("Sys", { external: true })}\n\n---\n\n## 本次任务\nPing`;
    const ant = await runWithProvider({ providerId: "ant-nosys", systemPrompt: "Sys", task: "Ping" });
    assert.equal(ant.promptMode, "task");
    const antReq = contentRequests().find((r) => r.url === "/nosys/v1/messages");
    assert.equal("system" in antReq.body, false);
    assert.deepEqual(antReq.body.messages, [{ role: "user", content: embedded }]);

    const gem = await runWithProvider({ providerId: "gem-nosys", systemPrompt: "Sys", task: "Ping" });
    assert.equal(gem.promptMode, "task");
    const gemReq = contentRequests().find((r) => r.url.startsWith("/nosys/v1beta/models/gemini-2.5-flash:generateContent"));
    assert.equal("systemInstruction" in gemReq.body, false);
    assert.deepEqual(gemReq.body.contents, [{ role: "user", parts: [{ text: embedded }] }]);

    // Each probe used its own protocol's shape.
    assert.equal(probeRequests().find((r) => r.url === "/nosys/v1/messages").body.system, SYSTEM_ROLE_PROBE_SYSTEM);
    assert.deepEqual(
      probeRequests().find((r) => r.url.startsWith("/nosys/v1beta/")).body.systemInstruction,
      { parts: [{ text: SYSTEM_ROLE_PROBE_SYSTEM }] },
    );
  });

  it("reports the system-role verdict on the provider test and re-probes every time", async () => {
    upsertProvider({
      id: "oa-nosys-test",
      name: "Gateway To Test",
      protocol: "openai",
      baseUrl: `${baseUrl}/nosys/v1`,
      apiKey: "sk-openai-nosys-5555",
      model: "gpt-4o",
    });

    const res = await testProviderConnection("oa-nosys-test");

    assert.equal(res.ok, true);
    assert.equal(res.promptMode, "task");
    assert.equal(res.systemRole.honored, false);
    assert.equal(res.systemRole.mode, "task");
    assert.equal(res.systemRole.setting, "auto");
    assert.match(res.systemRole.advice, /不遵守 system/);

    const probesAfterFirst = probeRequests().length;
    await testProviderConnection("oa-nosys-test");
    assert.equal(probeRequests().length, probesAfterFirst + 1, "the provider test always re-probes");
  });

  it("treats an inconclusive probe as honoured, does not cache it, and hides the key", async () => {
    // /echo-error answers 401 to everything, echoing the key: the probe cannot conclude, so
    // nothing is stored and the run goes out in the default shape.
    const secret = "sk-leak-probe-4242";
    upsertProvider({
      id: "ant-unknown",
      name: "Anthropic Unknown",
      protocol: "anthropic",
      baseUrl: `${baseUrl}/echo-error`,
      apiKey: secret,
      model: "claude-3-7-sonnet",
    });

    const res = await runWithProvider({ providerId: "ant-unknown", systemPrompt: "S", task: "T" });
    assert.equal(res.ok, false);
    assert.equal(res.promptMode, "system");
    assert.equal(contentRequests()[0].body.system, executionPrompt("S", { external: true }));
    assert.equal(fs.existsSync(path.join(tempDir, "system-role-cache.json")), false);

    const verdict = await detectSystemRole({ providerId: "ant-unknown" });
    assert.equal(verdict.honored, null);
    assert.equal(verdict.mode, "system");
    assert.match(verdict.advice, /未能判定/);
    assert.equal(JSON.stringify(verdict).includes(secret), false);

    const missing = await detectSystemRole({ providerId: "no-such-provider" });
    assert.equal(missing.honored, null);
    assert.match(missing.error, /Provider not found/);
  });

  it("enforces concurrency cap and preserves item order in mapPool", async () => {
    let active = 0;
    let maxActive = 0;
    const inputs = [10, 20, 30, 40, 50, 60];

    const results = await mapPool(inputs, 2, async (item) => {
      active++;
      maxActive = Math.max(maxActive, active);
      await new Promise((r) => setTimeout(r, item === 10 ? 40 : 10));
      active--;
      return item * 2;
    });

    assert.equal(maxActive <= 2, true);
    assert.equal(maxActive, 2);
    assert.deepEqual(results, [20, 40, 60, 80, 100, 120]);
    assert.deepEqual(await mapPool([], 4, async (x) => x), []);
  });

  it("surfaces the model the channel claims it ran, separately from the one requested", async () => {
    upsertProvider({
      id: "oa-swapped",
      name: "Swapped Mock",
      protocol: "openai",
      baseUrl: `${baseUrl}/swapped/v1`,
      apiKey: "sk-swapped-test",
      model: "gpt-6.1-sol",
      temperature: 0.2,
    });

    const res = await runWithProvider({ providerId: "oa-swapped", systemPrompt: "S", task: "T" });
    assert.equal(res.ok, true);
    assert.equal(contentRequests()[0].body.model, "gpt-6.1-sol");
    assert.equal(res.model, "gpt-6.1-sol", "`model` stays the requested model");
    assert.equal(res.answeredModel, "cn/glm-5.4", "the channel's own field is surfaced");
  });

  it("omits answeredModel when the channel does not say which model ran", async () => {
    upsertProvider({
      id: "oa-silent",
      name: "Silent Mock",
      protocol: "openai",
      baseUrl: `${baseUrl}/v1`,
      apiKey: "sk-silent-test",
      model: "gpt-4o-mini",
    });

    const res = await runWithProvider({ providerId: "oa-silent", systemPrompt: "S", task: "T" });
    assert.equal(res.ok, true);
    assert.equal("answeredModel" in res, false);
  });
});
