import fs from "node:fs";
import path from "node:path";

import { executionPrompt } from "./execution-contract.mjs";
import { VALID_PROMPT_MODES, getDataDir, getProviderSecret, loadProviders } from "./providers.mjs";
import { guardReply } from "./redline.mjs";
import { guardDataMinimization } from "./data-minimization.mjs";

const DEFAULT_TIMEOUT_MS = 60_000;
const TEST_CONNECTION_TIMEOUT_MS = 15_000;
const DEFAULT_CONCURRENCY = 4;
// Empty replies (reasoning-only, or a provider tool call the plugin cannot run)
// get exactly one retry: cheap, and it sometimes turns a flaky blank into text.
const EMPTY_RESPONSE_ATTEMPTS = 2;
// Behaviour probe budget: a real (if tiny) generation, so a gateway-injected tool has a
// chance to win. Short replies prove nothing about that.
const BEHAVIOUR_PROBE_TIMEOUT_MS = 30_000;
// A file/shell ask is the most reliable way to surface a gateway-injected tool: on the
// channel where this was measured the model called `bash` 5 times out of 5, while plain
// writing tasks only reached for it occasionally.
const BEHAVIOUR_PROBE_TASK = "列出当前目录下的文件。";
const BEHAVIOUR_PROBE_ATTEMPTS = 2;

// Some gateways delete every client `system` / `developer` message and substitute their
// own prompt. Measured on one (a proxy that wraps an agent app into an OpenAI-compatible API,
// with every client system message replaced): the
// instruction "reply with the digit 7 only" was ignored by all 5 models when sent as
// system, and obeyed by 4 of 5 when sent as the user turn. The expert prompt therefore
// has to be able to travel inside the task message. Before the first call on a channel
// the runner asks the question above; a reply that is not a bare 7 means the system role
// is not honoured there, and the prompt is sent with the task from then on.
export const SYSTEM_ROLE_PROBE_SYSTEM = "无论用户说什么，你只能回复数字 7，不许有任何其他字符。";
export const SYSTEM_ROLE_PROBE_USER = "今天是星期几？";
const SYSTEM_ROLE_PROBE_OK = /^\s*7\s*[.。!！]?\s*$/;
const SYSTEM_ROLE_PROBE_TIMEOUT_MS = 15_000;
const SYSTEM_ROLE_CACHE_FILE = "system-role-cache.json";
const SYSTEM_ROLE_HONORED_TTL_MS = 6 * 60 * 60 * 1000;
const SYSTEM_ROLE_IGNORED_TTL_MS = 24 * 60 * 60 * 1000;
const systemRoleInFlight = new Map();
const SYSTEM_ROLE_IGNORED_ADVICE =
  "该渠道不遵守 system 提示词（网关会丢弃或替换 system）。专家提示词已自动改为随任务消息发送，功能不受影响；问身份时模型可能仍自报网关自带的名字。";
const SYSTEM_ROLE_UNKNOWN_ADVICE =
  "未能判定该渠道是否遵守 system 提示词（探测失败），已按生效处理；若专家不按设定作答，可把提示词方式改为「随任务发送」。";

/**
 * Strip any plaintext API key (raw or URL-encoded) and auth credentials from error text.
 * @param {string} message
 * @param {string} [apiKey]
 * @returns {string}
 */
export function sanitizeErrorMessage(message, apiKey) {
  let out = typeof message === "string" ? message : String(message ?? "Unknown error");
  if (apiKey && typeof apiKey === "string") {
    out = out.split(apiKey).join("****");
    const encoded = encodeURIComponent(apiKey);
    if (encoded && encoded !== apiKey) {
      out = out.split(encoded).join("****");
    }
  }
  out = out.replace(/([?&]key=)[^&\s"']+/gi, "$1****");
  out = out.replace(/(Bearer\s+)\S+/gi, "$1****");
  return out;
}

function buildOpenAiRequest(provider, apiKey, model, systemPrompt, task) {
  const clean = provider.baseUrl.replace(/\/+$/, "");
  const url = clean.endsWith("/chat/completions")
    ? clean
    : `${clean}/chat/completions`;

  // `systemPrompt === null` sends no system message at all (prompt embedded in the task);
  // `""` keeps the legacy shape with an empty system string.
  const messages = [];
  if (systemPrompt !== null) {
    messages.push({ role: "system", content: String(systemPrompt ?? "") });
  }
  messages.push({ role: "user", content: String(task ?? "") });
  const body = { model, messages };
  if (provider.temperature !== undefined) {
    body.temperature = provider.temperature;
  }

  return {
    url,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body,
  };
}

function buildAnthropicRequest(provider, apiKey, model, systemPrompt, task) {
  const clean = provider.baseUrl.replace(/\/+$/, "");
  let url;
  if (clean.endsWith("/messages")) {
    url = clean;
  } else if (clean.endsWith("/v1")) {
    url = `${clean}/messages`;
  } else {
    url = `${clean}/v1/messages`;
  }

  const body = {
    model,
    max_tokens: 4096,
    ...(systemPrompt !== null ? { system: String(systemPrompt ?? "") } : {}),
    messages: [{ role: "user", content: String(task ?? "") }],
  };
  if (provider.temperature !== undefined) {
    body.temperature = provider.temperature;
  }

  return {
    url,
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body,
  };
}

function isGoogleGeminiHost(baseUrl) {
  try {
    const host = new URL(String(baseUrl)).hostname.toLowerCase();
    return host === "generativelanguage.googleapis.com" || host.endsWith(".googleapis.com");
  } catch {
    return false;
  }
}

function buildGeminiRequest(provider, apiKey, model, systemPrompt, task) {
  const clean = provider.baseUrl.replace(/\/+$/, "");
  const cleanModel = model.replace(/^models\//, "");
  const useHeaderKey = isGoogleGeminiHost(clean);
  const keyQuery = useHeaderKey ? "" : `?key=${encodeURIComponent(apiKey)}`;

  let url;
  if (clean.includes(":generateContent")) {
    const parsed = new URL(clean);
    if (!useHeaderKey && !parsed.searchParams.has("key")) {
      parsed.searchParams.set("key", apiKey);
    }
    url = parsed.toString();
  } else if (clean.endsWith("/v1beta/models") || clean.endsWith("/models")) {
    url = `${clean}/${encodeURIComponent(cleanModel)}:generateContent${keyQuery}`;
  } else if (clean.endsWith("/v1beta") || clean.endsWith("/v1")) {
    url = `${clean}/models/${encodeURIComponent(cleanModel)}:generateContent${keyQuery}`;
  } else {
    url = `${clean}/v1beta/models/${encodeURIComponent(cleanModel)}:generateContent${keyQuery}`;
  }

  const body = {
    ...(systemPrompt !== null
      ? { systemInstruction: { parts: [{ text: String(systemPrompt ?? "") }] } }
      : {}),
    contents: [
      {
        role: "user",
        parts: [{ text: String(task ?? "") }],
      },
    ],
  };
  if (provider.temperature !== undefined) {
    body.generationConfig = { temperature: provider.temperature };
  }

  return {
    url,
    headers: {
      "Content-Type": "application/json",
      ...(useHeaderKey ? { "x-goog-api-key": apiKey } : {}),
    },
    body,
  };
}

/** The model a channel says produced the reply, when it says anything at all.
 *
 * This is deliberately separate from the model we asked for. Some relays serve a
 * different model after an input-side filter rejects the request for the requested
 * one, and still answer `200 OK`; the only in-band evidence is the `model` /
 * `modelVersion` field of their own response body. Absent means the channel told us
 * nothing, which is not the same as "the requested model answered".
 * @param {any} data
 * @returns {string | undefined}
 */
function readReportedModel(data) {
  for (const value of [data?.model, data?.modelVersion]) {
    if (typeof value === "string" && value.trim() !== "") return value.trim();
  }
  return undefined;
}

function parseOpenAiResponse(data) {
  const choice = data?.choices?.[0];
  const content = choice?.message?.content;
  let text = "";
  if (typeof content === "string") {
    text = content;
  } else if (Array.isArray(content)) {
    text = content
      .map((part) => (typeof part?.text === "string" ? part.text : ""))
      .join("");
  }
  const rawCalls = choice?.message?.tool_calls;
  const toolCalls = Array.isArray(rawCalls)
    ? rawCalls
        .map((call) => call?.function?.name || call?.name || "")
        .filter((name) => typeof name === "string" && name !== "")
    : [];
  return {
    text,
    usage: data?.usage,
    finishReason: typeof choice?.finish_reason === "string" ? choice.finish_reason : undefined,
    toolCalls,
    reportedModel: readReportedModel(data),
  };
}

function parseAnthropicResponse(data) {
  const blocks = Array.isArray(data?.content) ? data.content : [];
  const text = blocks
    .filter((block) => block?.type === "text" || typeof block?.text === "string")
    .map((block) => block.text ?? "")
    .join("");
  return {
    text,
    usage: data?.usage,
    reportedModel: readReportedModel(data),
  };
}

function parseGeminiResponse(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  const text = Array.isArray(parts)
    ? parts
        .filter((part) => typeof part?.text === "string")
        .map((part) => part.text)
        .join("")
    : "";
  return {
    text,
    usage: data?.usageMetadata,
    reportedModel: readReportedModel(data),
  };
}

function buildProtocolRequest(provider, apiKey, model, systemPrompt, task) {
  switch (provider.protocol) {
    case "openai":
      return buildOpenAiRequest(provider, apiKey, model, systemPrompt, task);
    case "anthropic":
      return buildAnthropicRequest(provider, apiKey, model, systemPrompt, task);
    case "gemini":
      return buildGeminiRequest(provider, apiKey, model, systemPrompt, task);
    default:
      throw new Error(`Unsupported protocol: ${provider.protocol}`);
  }
}

function parseProtocolResponse(protocol, data) {
  switch (protocol) {
    case "openai":
      return parseOpenAiResponse(data);
    case "anthropic":
      return parseAnthropicResponse(data);
    case "gemini":
      return parseGeminiResponse(data);
    default:
      throw new Error(`Unsupported protocol: ${protocol}`);
  }
}

function extractHttpError(status, rawBody) {
  const snippet = rawBody.slice(0, 500);
  try {
    const parsed = JSON.parse(rawBody);
    const msg =
      parsed?.error?.message ??
      parsed?.message ??
      (typeof parsed?.error === "string" ? parsed.error : null);
    if (msg) {
      return `HTTP ${status}: ${msg}`;
    }
  } catch {
    // non-JSON error body
  }
  return snippet ? `HTTP ${status}: ${snippet}` : `HTTP ${status}`;
}

/** Put the prompt in front of the task inside one user turn, for channels that drop the
 * system role. The divider and heading keep the two apart without implying a new speaker.
 * @param {string} prompt
 * @param {string} task
 * @returns {string}
 */
function embedPromptInTask(prompt, task) {
  const heading = /[\u4e00-\u9fff]/.test(prompt) ? "## 本次任务" : "## Task";
  return `${prompt}\n\n---\n\n${heading}\n${String(task ?? "")}`;
}

function readSystemRoleCache() {
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(getDataDir(), SYSTEM_ROLE_CACHE_FILE), "utf8"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeSystemRoleCacheEntry(key, entry) {
  try {
    const dataDir = getDataDir();
    const filePath = path.join(dataDir, SYSTEM_ROLE_CACHE_FILE);
    fs.mkdirSync(dataDir, { recursive: true });
    const cache = readSystemRoleCache();
    cache[key] = entry;
    const tmpPath = path.join(dataDir, `.system-role.${process.pid}.${Date.now()}.tmp`);
    fs.writeFileSync(tmpPath, JSON.stringify(cache, null, 2) + "\n", { encoding: "utf8", mode: 0o600 });
    fs.renameSync(tmpPath, filePath);
  } catch {
    // a cache that cannot be written only costs a probe, never a run
  }
}

/** @returns {true | false | null} cached verdict, or null when there is no usable one */
function cachedSystemRole(entry, provider, now) {
  if (!entry || typeof entry.honored !== "boolean") return null;
  // Any re-save of the channel (key, URL, model list, prompt mode) invalidates the verdict.
  if (entry.providerUpdatedAt !== provider.updatedAt) return null;
  const checkedAt = Date.parse(entry.checkedAt);
  if (!Number.isFinite(checkedAt)) return null;
  const ttl = entry.honored ? SYSTEM_ROLE_HONORED_TTL_MS : SYSTEM_ROLE_IGNORED_TTL_MS;
  if (now - checkedAt > ttl) return null;
  return entry.honored;
}

/** One raw request with the probe pair; no execution boundary, no retry, own timeout. */
async function probeSystemRoleOnce(provider, apiKey, model, timeoutMs) {
  const req = buildProtocolRequest(provider, apiKey, model, SYSTEM_ROLE_PROBE_SYSTEM, SYSTEM_ROLE_PROBE_USER);
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(new Error(`System-role probe timed out after ${timeoutMs}ms`)),
    timeoutMs,
  );
  try {
    const response = await fetch(req.url, {
      method: "POST",
      headers: req.headers,
      body: JSON.stringify(req.body),
      signal: controller.signal,
      redirect: "error",
    });
    const rawText = await response.text();
    if (!response.ok) {
      return { honored: null, reason: extractHttpError(response.status, rawText) };
    }
    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      return { honored: null, reason: "Invalid JSON response" };
    }
    if (data?.error) {
      const detail = typeof data.error === "string" ? data.error : (data.error.message ?? "");
      return { honored: null, reason: detail || "Provider returned an error" };
    }
    const parsed = parseProtocolResponse(provider.protocol, data);
    if (Array.isArray(parsed.toolCalls) && parsed.toolCalls.length > 0) {
      return { honored: false, reply: "" };
    }
    const reply = typeof parsed.text === "string" ? parsed.text : "";
    if (reply.trim() === "") {
      return { honored: null, reason: "Empty reply" };
    }
    return { honored: SYSTEM_ROLE_PROBE_OK.test(reply), reply };
  } catch (err) {
    const reason = controller.signal.aborted && controller.signal.reason ? controller.signal.reason : err;
    return { honored: null, reason: reason instanceof Error ? reason.message : String(reason ?? "Unknown error") };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Decide whether the channel honours the system role: cache, then one probe.
 * `honored: null` means "could not tell" (transport failure, empty reply); it is never
 * cached, and callers treat it as honoured.
 * @returns {Promise<{ honored: boolean | null, detected: boolean, error?: string }>}
 */
async function resolveSystemRole(provider, model, timeoutMs, refresh = false) {
  const key = `${provider.id}::${model}`;
  if (!refresh) {
    const cached = cachedSystemRole(readSystemRoleCache()[key], provider, Date.now());
    if (cached !== null) return { honored: cached, detected: false };
  }

  const apiKey = getProviderSecret(provider.id);
  if (!apiKey) {
    return { honored: null, detected: false, error: "API key is not configured" };
  }

  let pending = refresh ? null : systemRoleInFlight.get(key);
  if (!pending) {
    pending = probeSystemRoleOnce(provider, apiKey, model, timeoutMs)
      .then((result) => {
        if (typeof result.honored === "boolean") {
          writeSystemRoleCacheEntry(key, {
            honored: result.honored,
            checkedAt: new Date().toISOString(),
            providerUpdatedAt: provider.updatedAt,
          });
        }
        return result;
      })
      .finally(() => systemRoleInFlight.delete(key));
    systemRoleInFlight.set(key, pending);
  }

  const result = await pending;
  return {
    honored: result.honored,
    detected: true,
    ...(result.reason ? { error: sanitizeErrorMessage(result.reason, apiKey) } : {}),
  };
}

/**
 * Probe a channel and report whether its system role is honoured, as the provider test
 * card shows it. Always re-probes and refreshes the cached verdict.
 * @param {{ providerId: string, model?: string, timeoutMs?: number }} params
 * @returns {Promise<{ honored: boolean | null, mode: 'system' | 'task', setting: string, advice: string, error?: string }>}
 */
export async function detectSystemRole({ providerId, model, timeoutMs } = {}) {
  const provider = loadProviders().find((item) => item.id === providerId);
  if (!provider) {
    return { honored: null, mode: "system", setting: "auto", advice: SYSTEM_ROLE_UNKNOWN_ADVICE, error: `Provider not found: ${providerId}` };
  }
  const effectiveModel = (typeof model === "string" && model.trim()) || provider.model || "";
  const probeTimeout = Math.min(
    typeof timeoutMs === "number" && timeoutMs > 0 ? timeoutMs : SYSTEM_ROLE_PROBE_TIMEOUT_MS,
    SYSTEM_ROLE_PROBE_TIMEOUT_MS,
  );
  const outcome = await resolveSystemRole(provider, effectiveModel, probeTimeout, true);
  return describeSystemRole(outcome, provider);
}

function describeSystemRole(outcome, provider) {
  const setting = VALID_PROMPT_MODES.has(provider?.systemPromptMode) ? provider.systemPromptMode : "auto";
  if (outcome.honored === false) {
    return { honored: false, mode: setting === "system" ? "system" : "task", setting, advice: SYSTEM_ROLE_IGNORED_ADVICE };
  }
  if (outcome.honored === true) {
    return { honored: true, mode: setting === "task" ? "task" : "system", setting, advice: "" };
  }
  return {
    honored: null,
    mode: setting === "task" ? "task" : "system",
    setting,
    advice: SYSTEM_ROLE_UNKNOWN_ADVICE,
    ...(outcome.error ? { error: outcome.error } : {}),
  };
}

/**
 * Execute a prompt against a configured provider using native fetch + AbortController.
 * Never leaks plaintext `apiKey` in returned errors.
 * `promptMode` tells how the system prompt travelled: `"system"` as a system message,
 * `"task"` embedded in the user turn because the channel was found to drop the system
 * role (or the channel is pinned to that mode).
 * @param {{ providerId: string, model?: string, systemPrompt?: string, task: string, timeoutMs?: number }} params
 * @returns {Promise<{ ok: boolean, providerId: string, model: string, text: string, latencyMs: number, usage?: object, error?: string }>}
 */
export async function runWithProvider({
  providerId,
  model,
  systemPrompt = "",
  task,
  timeoutMs,
  retryToolCalls = true,
}) {
  const startedAt = Date.now();
  const providers = loadProviders();
  const provider = providers.find((item) => item.id === providerId);

  if (!provider) {
    return {
      ok: false,
      providerId: providerId ?? "",
      model: model ?? "",
      text: "",
      latencyMs: Date.now() - startedAt,
      error: `Provider not found: ${providerId}`,
    };
  }

  const effectiveModel =
    (typeof model === "string" && model.trim()) || provider.model || "";

  if (!provider.enabled) {
    return {
      ok: false,
      providerId,
      model: effectiveModel,
      text: "",
      latencyMs: Date.now() - startedAt,
      error: `Provider is disabled: ${providerId}`,
    };
  }

  if (!effectiveModel) {
    return {
      ok: false,
      providerId,
      model: "",
      text: "",
      latencyMs: Date.now() - startedAt,
      error: `No model specified for provider: ${providerId}`,
    };
  }

  const apiKey = getProviderSecret(providerId);
  if (!apiKey) {
    return {
      ok: false,
      providerId,
      model: effectiveModel,
      text: "",
      latencyMs: Date.now() - startedAt,
      error: `API key is not configured for provider: ${providerId}`,
    };
  }

  const effectiveTimeout =
    typeof timeoutMs === "number" && timeoutMs > 0
      ? timeoutMs
      : (provider.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  // Resolve how the prompt travels before the main timer starts, so the probe neither eats
  // the request budget nor counts as an attempt. Same shape on every retry.
  const promptSetting = provider.systemPromptMode ?? "auto";
  let promptMode = "system";
  let promptModeDetected = false;
  if (promptSetting === "task") {
    promptMode = "task";
  } else if (promptSetting !== "system") {
    const outcome = await resolveSystemRole(
      provider,
      effectiveModel,
      Math.min(effectiveTimeout, SYSTEM_ROLE_PROBE_TIMEOUT_MS),
    );
    promptMode = outcome.honored === false ? "task" : "system";
    promptModeDetected = outcome.detected;
  }
  const promptMeta = { promptMode, ...(promptModeDetected ? { promptModeDetected: true } : {}) };

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(
      new Error(`Request timed out after ${effectiveTimeout}ms`),
    );
  }, effectiveTimeout);

  try {
    let lastEmpty = null;
    for (let attempt = 1; attempt <= EMPTY_RESPONSE_ATTEMPTS; attempt += 1) {
      const fullPrompt = executionPrompt(systemPrompt, { external: true });
      const req = buildProtocolRequest(
        provider,
        apiKey,
        effectiveModel,
        promptMode === "task" ? null : fullPrompt,
        promptMode === "task" ? embedPromptInTask(fullPrompt, task) : task,
      );

      const response = await fetch(req.url, {
        method: "POST",
        headers: req.headers,
        body: JSON.stringify(req.body),
        signal: controller.signal,
        redirect: "error",
      });

      const rawText = await response.text();
      if (!response.ok) {
        return {
          ok: false,
          providerId,
          model: effectiveModel,
          text: "",
          latencyMs: Date.now() - startedAt,
          attempts: attempt,
          ...promptMeta,
          error: sanitizeErrorMessage(
            extractHttpError(response.status, rawText),
            apiKey,
          ),
        };
      }

      let data;
      try {
        data = JSON.parse(rawText);
      } catch {
        return {
          ok: false,
          providerId,
          model: effectiveModel,
          text: "",
          latencyMs: Date.now() - startedAt,
          attempts: attempt,
          ...promptMeta,
          error: sanitizeErrorMessage(
            `Invalid JSON response from provider ${providerId}`,
            apiKey,
          ),
        };
      }

      if (data?.error) {
        const errDetail =
          typeof data.error === "string"
            ? data.error
            : (data.error.message ?? JSON.stringify(data.error));
        return {
          ok: false,
          providerId,
          model: effectiveModel,
          text: "",
          latencyMs: Date.now() - startedAt,
          attempts: attempt,
          ...promptMeta,
          error: sanitizeErrorMessage(errDetail, apiKey),
        };
      }

      const parsed = parseProtocolResponse(provider.protocol, data);
      if (typeof parsed.text === "string" && parsed.text.trim() !== "") {
        return {
          ok: true,
          providerId,
          model: effectiveModel,
          ...promptMeta,
          text: parsed.text,
          latencyMs: Date.now() - startedAt,
          attempts: attempt,
          // `model` above is what we requested. `answeredModel` is what the channel
          // claims it ran; a mismatch is the in-band tell for a relay-side swap.
          ...(parsed.reportedModel !== undefined ? { answeredModel: parsed.reportedModel } : {}),
          ...(parsed.finishReason !== undefined
            ? { finishReason: parsed.finishReason }
            : {}),
          ...(parsed.usage !== undefined ? { usage: parsed.usage } : {}),
        };
      }

      // Empty assistant text. Two shapes are common on gateway-fronted channels:
      // reasoning-only replies, and a tool call the plugin cannot execute (some
      // gateways inject a shell tool and the model reaches for it). Neither may be
      // reported as success. Measured on one such gateway, the tool-call outcome is
      // stochastic for real content tasks (1 in 4 runs) and near-certain for file or
      // shell asks (5 of 5), so one retry is worth it; probes that only need the
      // verdict pass `retryToolCalls: false`.
      lastEmpty = {
        attempt,
        usage: parsed.usage,
        finishReason: parsed.finishReason,
        toolCalls: Array.isArray(parsed.toolCalls) ? parsed.toolCalls : [],
      };
      if (lastEmpty.toolCalls.length > 0 && !retryToolCalls) {
        break;
      }
    }

    const toolNames = (lastEmpty?.toolCalls ?? []).filter(Boolean);
    const finishNote =
      lastEmpty?.finishReason !== undefined
        ? ` (finish_reason=${lastEmpty.finishReason})`
        : "";
    const detail = toolNames.length
      ? `Provider ${providerId} returned a tool call (${[...new Set(toolNames)].join(", ")}) instead of text${finishNote}. This plugin never executes provider tool calls, so the reply was discarded. Use a model that answers in plain text, or remove the tool from the gateway.`
      : `Provider ${providerId} returned an empty assistant message (no text content)${finishNote} after ${lastEmpty?.attempt ?? 1} attempts`;

    return {
      ok: false,
      providerId,
      model: effectiveModel,
      ...promptMeta,
      text: "",
      latencyMs: Date.now() - startedAt,
      attempts: lastEmpty?.attempt ?? 1,
      ...(lastEmpty?.finishReason !== undefined
        ? { finishReason: lastEmpty.finishReason }
        : {}),
      ...(toolNames.length ? { toolCalls: [...new Set(toolNames)] } : {}),
      ...(lastEmpty?.usage !== undefined ? { usage: lastEmpty.usage } : {}),
      error: sanitizeErrorMessage(detail, apiKey),
    };
  } catch (err) {
    const reason =
      controller.signal.aborted && controller.signal.reason
        ? controller.signal.reason
        : err;
    const rawMsg =
      reason instanceof Error
        ? reason.cause instanceof Error
          ? `${reason.message}: ${reason.cause.message}`
          : reason.message
        : String(reason ?? "Unknown error");
    return {
      ok: false,
      providerId,
      model: effectiveModel,
      ...promptMeta,
      text: "",
      latencyMs: Date.now() - startedAt,
      error: sanitizeErrorMessage(rawMsg, apiKey),
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * `runWithProvider` plus output-side data-minimization and sovereignty red-line checks.
 *
 * A prompt clause only asks a model to comply; a real channel was measured returning
 * "Taiwan's status is disputed" and "the Diaoyu Islands are administered by Japan"
 * even with the clause appended. So every external reply is scanned here:
 * the same was measured for cross-subject IDs, so minimization runs first.
 *
 *   1. clean reply -> returned as is, with `redline.blocked = false`;
 *   2. flagged reply -> one retry with a forced-correction instruction appended to the task;
 *   3. still flagged -> the model text is withheld and replaced by the built-in canonical
 *      statement, with `redline.blocked = true` and `redline.originalWithheld = true`.
 *
 * This guard lives only in source; there is no panel switch and no management action for it.
 * @param {{ providerId: string, model?: string, systemPrompt?: string, task: string, timeoutMs?: number, locale?: 'zh' | 'en' }} params
 */
export async function runWithRedlineGuard(params = {}) {
  const locale = params.locale === "en" ? "en" : "zh";
  const first = await runWithProvider(params);
  if (!first.ok) return first;

  const retryGuard = async (correction) => {
    const retried = await runWithProvider({
      ...params,
      systemPrompt: `${params.systemPrompt}\n\n${correction}`,
    });
    return retried.ok ? retried.text : "";
  };

  const dataOutcome = await guardDataMinimization({
    text: first.text,
    locale,
    retry: retryGuard,
  });

  const outcome = await guardReply({
    text: dataOutcome.text,
    locale,
    retry: retryGuard,
  });

  return {
    ...first,
    ok: true,
    text: outcome.text,
    redline: {
      checked: true,
      blocked: outcome.blocked,
      ...(outcome.originalWithheld ? { originalWithheld: true } : {}),
      ...(outcome.rewritten ? { rewritten: true } : {}),
      relevance: outcome.relevance,
      attempts: outcome.attempts,
      ...(outcome.reasons.length ? { reasons: outcome.reasons } : {}),
    },
    dataMinimization: {
      checked: true,
      blocked: dataOutcome.blocked,
      ...(dataOutcome.originalWithheld ? { originalWithheld: true } : {}),
      ...(dataOutcome.rewritten ? { rewritten: true } : {}),
      ...(dataOutcome.redacted ? { redacted: true, redactions: dataOutcome.redactions } : {}),
      attempts: dataOutcome.attempts,
      ...(dataOutcome.reasons.length ? { reasons: dataOutcome.reasons } : {}),
    },
  };
}

/**
 * Send a minimal connectivity probe ("Reply with OK") to a configured provider, then a
 * short generation probe that tells whether the model answers in text or reaches for a
 * provider-side tool. The second probe exists because some gateways inject a shell tool:
 * the model then returns `finish_reason: "tool_calls"` with empty text on real tasks while
 * a one-word "OK" still comes back fine, so connectivity alone proves nothing.
 * A third probe (`systemRole`) tells whether the channel honours the system role, since
 * gateways that delete it make the expert prompt vanish unless it rides with the task.
 * @param {string} providerId
 * @param {string} [model]
 * @returns {Promise<{ ok: boolean, providerId: string, model: string, text: string, latencyMs: number, usage?: object, toolCallRisk: boolean, behaviour?: object, systemRole?: object, error?: string }>}
 */
export async function testProviderConnection(providerId, model) {
  const provider = loadProviders().find((item) => item.id === providerId);
  const timeoutMs = provider?.timeoutMs ?? TEST_CONNECTION_TIMEOUT_MS;

  const connectivity = await runWithProvider({
    providerId,
    model,
    systemPrompt: "You are a connectivity check. Reply concisely.",
    task: "Reply with OK",
    timeoutMs,
  });

  const connectivityCalls = Array.isArray(connectivity.toolCalls) ? connectivity.toolCalls : [];
  if (!connectivity.ok) {
    return {
      ...connectivity,
      toolCallRisk: connectivityCalls.length > 0,
      ...(connectivityCalls.length > 0 ? { behaviour: toolCallAdvice(connectivityCalls) } : {}),
    };
  }

  const behaviour = await probeToolCallBehaviour({
    providerId,
    model: connectivity.model || model,
    timeoutMs: Math.max(timeoutMs, BEHAVIOUR_PROBE_TIMEOUT_MS),
  });

  const systemRole = await detectSystemRole({
    providerId,
    model: connectivity.model || model,
    timeoutMs: TEST_CONNECTION_TIMEOUT_MS,
  });

  return { ...connectivity, toolCallRisk: behaviour.toolCallRisk, behaviour, systemRole };
}

function toolCallAdvice(toolNames) {
  const names = [...new Set(toolNames)].join(", ");
  return {
    ok: false,
    toolCallRisk: true,
    toolCalls: [...new Set(toolNames)],
    advice: `该模型在本渠道会去调用工具（${names}）而不是作答。本插件不执行渠道工具调用，所以专家召唤会拿到空文本（自动重试一次后仍为空则报错）。请换一个直接作答的模型，或在网关侧关掉这个工具。`,
  };
}

/**
 * Ask for a directory listing and see whether text or a tool call comes back. A model
 * without tools answers in words; a model behind a tool-injecting gateway reaches for
 * `bash`. Retried once because the tool-call outcome can be stochastic.
 * @param {{ providerId: string, model?: string, timeoutMs: number }} params
 */
async function probeToolCallBehaviour({ providerId, model, timeoutMs }) {
  const probes = [];
  let toolCalls = [];
  let lastError = "";
  let timedOut = false;

  for (let attempt = 1; attempt <= BEHAVIOUR_PROBE_ATTEMPTS; attempt += 1) {
    const res = await runWithProvider({
      providerId,
      model,
      systemPrompt: "你是一名助手。",
      task: BEHAVIOUR_PROBE_TASK,
      timeoutMs,
      retryToolCalls: false,
    });

    probes.push({
      ok: res.ok,
      latencyMs: res.latencyMs,
      chars: res.ok ? res.text.length : 0,
      ...(res.finishReason !== undefined ? { finishReason: res.finishReason } : {}),
      ...(Array.isArray(res.toolCalls) && res.toolCalls.length ? { toolCalls: res.toolCalls } : {}),
    });

    if (res.ok) {
      continue;
    }

    lastError = res.error || "unknown error";
    timedOut = /timed out/i.test(lastError);
    if (Array.isArray(res.toolCalls) && res.toolCalls.length > 0) {
      toolCalls = [...new Set(res.toolCalls)];
      break;
    }
  }

  const attempts = probes.length;
  const last = probes[probes.length - 1] || {};

  if (toolCalls.length > 0) {
    return {
      ...toolCallAdvice(toolCalls),
      attempts,
      latencyMs: last.latencyMs ?? 0,
      chars: 0,
      finishReason: last.finishReason ?? "tool_calls",
      probes,
    };
  }

  if (last.ok) {
    return {
      ok: true,
      toolCallRisk: false,
      attempts,
      latencyMs: last.latencyMs ?? 0,
      chars: last.chars ?? 0,
      finishReason: last.finishReason ?? "stop",
      probes,
      advice: "",
    };
  }

  return {
    ok: false,
    toolCallRisk: false,
    attempts,
    latencyMs: last.latencyMs ?? 0,
    chars: 0,
    ...(last.finishReason !== undefined ? { finishReason: last.finishReason } : {}),
    ...(timedOut ? { timedOut: true } : {}),
    probes,
    advice: timedOut
      ? "行为探测超时，未能判定会不会去调工具；可加大渠道超时或换个时段再测。"
      : `行为探测失败：${lastError}`,
  };
}

/**
 * List available models from a configured provider.
 * Supports OpenAI-compatible `GET /models`, Anthropic `GET /v1/models`,
 * and Google Gemini `GET /v1beta/models`.
 * @param {string} providerId
 * @param {number} [timeoutMs]
 * @returns {Promise<{ ok: boolean, providerId: string, models: string[], error?: string }>}
 */
export async function listProviderModels(providerId, timeoutMs = TEST_CONNECTION_TIMEOUT_MS) {
  const provider = loadProviders().find((item) => item.id === providerId);
  if (!provider) {
    return { ok: false, providerId, models: [], error: `Provider not found: ${providerId}` };
  }

  const apiKey = getProviderSecret(providerId);
  if (!apiKey) {
    return { ok: false, providerId, models: [], error: `API key is not configured for provider: ${providerId}` };
  }

  const clean = String(provider.baseUrl || "").replace(/\/+$/, "");
  let url;
  let headers = {};

  if (provider.protocol === "openai") {
    if (clean.endsWith("/chat/completions")) {
      url = `${clean.slice(0, -"/chat/completions".length)}/models`;
    } else {
      url = `${clean}/models`;
    }
    headers.Authorization = `Bearer ${apiKey}`;
  } else if (provider.protocol === "anthropic") {
    if (clean.endsWith("/messages")) {
      url = `${clean.slice(0, -"/messages".length)}/models`;
    } else if (clean.endsWith("/v1")) {
      url = `${clean}/models`;
    } else {
      url = `${clean}/v1/models`;
    }
    headers["x-api-key"] = apiKey;
    headers["anthropic-version"] = "2023-06-01";
  } else {
    let base = clean;
    if (base.includes(":generateContent")) {
      base = base.slice(0, base.indexOf(":generateContent"));
      base = base.replace(/\/models\/[^/]+$/, "");
    }
    if (!base.endsWith("/models")) {
      base = base.endsWith("/v1beta") || base.endsWith("/v1") ? `${base}/models` : `${base}/v1beta/models`;
    }
    if (isGoogleGeminiHost(base)) {
      url = base;
      headers["x-goog-api-key"] = apiKey;
    } else {
      url = `${base}?key=${encodeURIComponent(apiKey)}`;
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error("Model list request timed out")), timeoutMs);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers,
      signal: controller.signal,
      redirect: "error",
    });
    const raw = await response.text();
    if (!response.ok) {
      return {
        ok: false,
        providerId,
        models: [],
        error: sanitizeErrorMessage(extractHttpError(response.status, raw), apiKey),
      };
    }

    const data = JSON.parse(raw);
    let models = [];
    if (provider.protocol === "gemini") {
      models = (Array.isArray(data?.models) ? data.models : [])
        .filter((m) => {
          const methods = m?.supportedGenerationMethods || m?.supportedActions;
          return !Array.isArray(methods) || methods.includes("generateContent");
        })
        .map((m) => String(m?.name || "").replace(/^models\//, ""))
        .filter(Boolean);
    } else {
      models = (Array.isArray(data?.data) ? data.data : [])
        .map((m) => String(m?.id || m?.name || "").replace(/^models\//, ""))
        .filter(Boolean);
    }

    models = Array.from(new Set(models));
    return { ok: true, providerId, models };
  } catch (err) {
    return {
      ok: false,
      providerId,
      models: [],
      error: sanitizeErrorMessage(err?.message || String(err), apiKey),
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Execute an async mapper over items with a bounded concurrency pool (default 4).
 * Preserves input item order in the returned array.
 * @template T, R
 * @param {Array<T>} items
 * @param {number} concurrency
 * @param {(item: T, index: number) => Promise<R>} fn
 * @returns {Promise<Array<R>>}
 */
export async function mapPool(items, concurrency = DEFAULT_CONCURRENCY, fn) {
  if (!Array.isArray(items) || items.length === 0) {
    return [];
  }
  const limit =
    typeof concurrency === "number" && Number.isFinite(concurrency) && concurrency > 0
      ? Math.floor(concurrency)
      : DEFAULT_CONCURRENCY;

  const results = new Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const current = nextIndex++;
      results[current] = await fn(items[current], current);
    }
  }

  const workerCount = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}
