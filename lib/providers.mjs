import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const VALID_PROTOCOLS = new Set(["openai", "anthropic", "gemini"]);
// How the expert prompt travels on this channel: auto-detect whether the channel honours
// the system role, always send it as system, or always send it inside the task message.
export const VALID_PROMPT_MODES = new Set(["auto", "system", "task"]);

/**
 * Resolve the active data directory dynamically from environment or default home path.
 * @returns {string}
 */
export function getDataDir() {
  return (
    process.env.AGY_AGENCY_DATA_DIR ||
    path.join(os.homedir(), ".gemini", "config", "agy-agency-agents-data")
  );
}

/**
 * Resolve the providers configuration file path.
 * @returns {string}
 */
export function getProvidersFilePath() {
  return path.join(getDataDir(), "providers.json");
}

/**
 * Mask an API key for safe display.
 * Keys with length <= 8 return "****"; longer keys keep first 4 and last 4 characters.
 * @param {string | null | undefined} key
 * @returns {string}
 */
export function maskApiKey(key) {
  if (!key || typeof key !== "string") {
    return "";
  }
  if (key.length <= 8) {
    return "****";
  }
  return `${key.slice(0, 4)}****${key.slice(-4)}`;
}

function readRawProviders() {
  const filePath = getProvidersFilePath();
  let raw;
  try {
    raw = fs.readFileSync(filePath, "utf8");
  } catch (err) {
    if (err && err.code === "ENOENT") {
      return [];
    }
    throw err;
  }

  if (!raw.trim()) {
    return [];
  }

  const parsed = JSON.parse(raw);
  if (Array.isArray(parsed)) {
    return parsed;
  }
  if (parsed && Array.isArray(parsed.providers)) {
    return parsed.providers;
  }
  return [];
}

function writeRawProviders(providers) {
  const dataDir = getDataDir();
  const filePath = getProvidersFilePath();
  fs.mkdirSync(dataDir, { recursive: true });

  const tmpPath = path.join(
    dataDir,
    `.providers.${process.pid}.${crypto.randomUUID()}.tmp`,
  );
  const payload = JSON.stringify(providers, null, 2) + "\n";

  try {
    fs.writeFileSync(tmpPath, payload, { encoding: "utf8", mode: 0o600 });
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    try {
      fs.unlinkSync(tmpPath);
    } catch {
      // ignore cleanup errors
    }
    throw err;
  }
}

function toPublicProvider(record) {
  const { apiKey, ...rest } = record;
  return {
    ...rest,
    apiKeyMasked: maskApiKey(apiKey),
    hasApiKey: Boolean(apiKey),
  };
}

/**
 * Load all configured providers.
 * By default strips plaintext `apiKey` and exposes `apiKeyMasked` + `hasApiKey`.
 * @param {{ includeSecrets?: boolean }} [options]
 * @returns {Array<object>}
 */
export function loadProviders({ includeSecrets = false } = {}) {
  const providers = readRawProviders();
  if (includeSecrets) {
    return providers.map((record) => ({
      ...record,
      apiKey: typeof record.apiKey === "string" ? record.apiKey : "",
      apiKeyMasked: maskApiKey(record.apiKey),
      hasApiKey: Boolean(record.apiKey),
    }));
  }
  return providers.map(toPublicProvider);
}

/**
 * Internal helper for `runner.mjs` to retrieve a provider's plaintext `apiKey`.
 * @param {string} id
 * @returns {string | null}
 */
export function getProviderSecret(id) {
  if (!id || typeof id !== "string") {
    return null;
  }
  const providers = readRawProviders();
  const found = providers.find((item) => item.id === id);
  if (!found) {
    return null;
  }
  return typeof found.apiKey === "string" ? found.apiKey : "";
}

function validateProtocol(protocol) {
  const normalized =
    typeof protocol === "string" ? protocol.trim().toLowerCase() : "";
  if (!VALID_PROTOCOLS.has(normalized)) {
    throw new Error(
      `Invalid protocol "${protocol}". Expected one of: openai, anthropic, gemini.`,
    );
  }
  return normalized;
}

function validatePromptMode(value) {
  const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!VALID_PROMPT_MODES.has(normalized)) {
    throw new Error(
      `Invalid systemPromptMode "${value}". Expected one of: auto, system, task.`,
    );
  }
  return normalized;
}

function validateBaseUrl(baseUrl) {
  if (typeof baseUrl !== "string" || !baseUrl.trim()) {
    throw new Error("baseUrl must be a non-empty HTTP/HTTPS URL.");
  }
  const trimmed = baseUrl.trim().replace(/\/+$/, "");
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Invalid baseUrl: "${baseUrl}".`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(
      `Unsupported baseUrl protocol "${parsed.protocol}". Only http and https are allowed.`,
    );
  }
  if (parsed.username || parsed.password) {
    throw new Error(
      "baseUrl must not embed credentials (user:pass@). Put the secret in the API key field.",
    );
  }
  const SENSITIVE_QUERY = /^(key|api[_-]?key|apikey|token|access[_-]?token|auth|authorization|signature|sig|password|secret|client_secret)$/i;
  for (const paramName of parsed.searchParams.keys()) {
    if (SENSITIVE_QUERY.test(paramName)) {
      throw new Error(
        `baseUrl must not carry a secret in its query string ("${paramName}"). Put it in the API key field.`,
      );
    }
  }
  return trimmed;
}

function resolveApiKey(inputKey, existingKey) {
  if (inputKey === undefined || inputKey === null) {
    return existingKey ?? "";
  }
  const trimmed = String(inputKey).trim();
  if (!trimmed || trimmed === "****") {
    return existingKey ?? "";
  }
  if (existingKey && trimmed === maskApiKey(existingKey)) {
    return existingKey;
  }
  return trimmed;
}

/**
 * Create or update a provider configuration.
 * Preserves existing `apiKey` when updating with empty or masked (`****`) values.
 * @param {object} input
 * @returns {object} Masked provider record
 */
export function upsertProvider(input) {
  if (!input || typeof input !== "object") {
    throw new Error("Provider input must be an object.");
  }

  const providers = readRawProviders();
  const id =
    typeof input.id === "string" && input.id.trim()
      ? input.id.trim()
      : crypto.randomUUID();
  const existingIndex = providers.findIndex((item) => item.id === id);
  const existing = existingIndex >= 0 ? providers[existingIndex] : null;

  const protocol = validateProtocol(input.protocol ?? existing?.protocol);
  const baseUrl = validateBaseUrl(input.baseUrl ?? existing?.baseUrl);
  if (existing) {
    const originOf = (value) => {
      try {
        return new URL(String(value || "")).origin;
      } catch {
        return "";
      }
    };
    const previousOrigin = originOf(existing.baseUrl);
    const nextOrigin = originOf(baseUrl);
    const supplied = typeof input.apiKey === "string" ? input.apiKey.trim() : "";
    const isFreshKey =
      Boolean(supplied) && supplied !== "****" && supplied !== maskApiKey(existing.apiKey || "");
    if (previousOrigin && nextOrigin && previousOrigin !== nextOrigin && !isFreshKey) {
      throw new Error(
        "Changing baseUrl to a different origin requires re-entering the API key, so a stored key is never sent to a new host.",
      );
    }
  }
  const name =
    typeof input.name === "string" && input.name.trim()
      ? input.name.trim()
      : existing?.name || id;
  const apiKey = resolveApiKey(input.apiKey, existing?.apiKey);
  const model =
    input.model !== undefined
      ? String(input.model ?? "").trim()
      : (existing?.model ?? "");

  let models = existing?.models;
  if (input.models !== undefined) {
    models = Array.isArray(input.models)
      ? input.models.map((m) => String(m).trim()).filter(Boolean)
      : undefined;
  }

  let temperature = existing?.temperature;
  if (input.temperature !== undefined) {
    if (input.temperature === null || input.temperature === "") {
      temperature = undefined;
    } else {
      const num = Number(input.temperature);
      if (!Number.isFinite(num)) {
        throw new Error(`Invalid temperature: "${input.temperature}".`);
      }
      temperature = num;
    }
  }

  let timeoutMs = existing?.timeoutMs;
  if (input.timeoutMs !== undefined) {
    if (input.timeoutMs === null || input.timeoutMs === "") {
      timeoutMs = undefined;
    } else {
      const num = Number(input.timeoutMs);
      if (!Number.isFinite(num) || num <= 0) {
        throw new Error(`Invalid timeoutMs: "${input.timeoutMs}".`);
      }
      timeoutMs = Math.floor(num);
    }
  }

  const enabled =
    input.enabled !== undefined
      ? Boolean(input.enabled)
      : (existing?.enabled ?? true);
  // `null` / "" reset it to auto; anything else must be a known mode.
  const systemPromptMode =
    input.systemPromptMode === null || input.systemPromptMode === ""
      ? "auto"
      : validatePromptMode(input.systemPromptMode ?? existing?.systemPromptMode ?? "auto");

  const record = {
    id,
    name,
    protocol,
    baseUrl,
    apiKey,
    model,
    ...(models !== undefined ? { models } : {}),
    ...(temperature !== undefined ? { temperature } : {}),
    ...(timeoutMs !== undefined ? { timeoutMs } : {}),
    enabled,
    systemPromptMode,
    updatedAt: new Date().toISOString(),
  };

  if (existingIndex >= 0) {
    providers[existingIndex] = record;
  } else {
    providers.push(record);
  }

  writeRawProviders(providers);
  return toPublicProvider(record);
}

/**
 * Delete a provider by ID.
 * @param {string} id
 * @returns {boolean} True if removed, false if not found
 */
export function deleteProvider(id) {
  if (!id || typeof id !== "string") {
    return false;
  }
  const providers = readRawProviders();
  const next = providers.filter((item) => item.id !== id);
  if (next.length === providers.length) {
    return false;
  }
  writeRawProviders(next);
  return true;
}
