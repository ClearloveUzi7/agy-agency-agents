import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "agy-agency-models-"));
process.env.AGY_AGENCY_DATA_DIR = tmpDir;

const { upsertProvider } = await import("../lib/providers.mjs");
const { listProviderModels } = await import("../lib/runner.mjs");

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve(server.address().port));
  });
}

test("listProviderModels supports OpenAI, Anthropic and Gemini protocols", async () => {
  const server = http.createServer((req, res) => {
    res.setHeader("Content-Type", "application/json");
    if (req.url.startsWith("/v1/models") && req.headers.authorization === "Bearer sk-openai-test") {
      res.end(JSON.stringify({ data: [{ id: "gpt-4o" }, { id: "gpt-4.1" }] }));
      return;
    }
    if (req.url.startsWith("/anthropic/v1/models") && req.headers["x-api-key"] === "sk-ant-test") {
      res.end(JSON.stringify({ data: [{ id: "claude-sonnet-4" }] }));
      return;
    }
    if (req.url.startsWith("/gemini/v1beta/models") && req.url.includes("key=sk-gem-test")) {
      res.end(JSON.stringify({
        models: [
          { name: "models/gemini-3-flash", supportedGenerationMethods: ["generateContent"] },
          { name: "models/embedding-001", supportedGenerationMethods: ["embedContent"] }
        ]
      }));
      return;
    }
    res.statusCode = 404;
    res.end(JSON.stringify({ error: "not found" }));
  });
  const port = await listen(server);

  try {
    upsertProvider({ id: "openai-models", protocol: "openai", baseUrl: `http://127.0.0.1:${port}/v1`, apiKey: "sk-openai-test", model: "gpt-4o" });
    upsertProvider({ id: "anthropic-models", protocol: "anthropic", baseUrl: `http://127.0.0.1:${port}/anthropic`, apiKey: "sk-ant-test", model: "claude-sonnet-4" });
    upsertProvider({ id: "gemini-models", protocol: "gemini", baseUrl: `http://127.0.0.1:${port}/gemini`, apiKey: "sk-gem-test", model: "gemini-3-flash" });

    const openai = await listProviderModels("openai-models");
    assert.equal(openai.ok, true);
    assert.deepEqual(openai.models, ["gpt-4o", "gpt-4.1"]);

    const anthropic = await listProviderModels("anthropic-models");
    assert.equal(anthropic.ok, true);
    assert.deepEqual(anthropic.models, ["claude-sonnet-4"]);

    const gemini = await listProviderModels("gemini-models");
    assert.equal(gemini.ok, true);
    assert.deepEqual(gemini.models, ["gemini-3-flash"]);
  } finally {
    server.close();
  }
});
