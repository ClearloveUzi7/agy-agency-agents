import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  DIVISION_EN,
  DIVISION_ZH,
  getExpertPrompt,
  listExperts,
  resolveAssetRoots,
  searchExperts
} from "../../lib/catalog.mjs";
import { executionPrompt } from "../../lib/execution-contract.mjs";
import { getEvaluation } from "../../lib/evaluation.mjs";
import {
  deleteProvider,
  loadProviders,
  upsertProvider
} from "../../lib/providers.mjs";
import {
  listProviderModels,
  mapPool,
  runWithProvider,
  runWithRedlineGuard,
  testProviderConnection
} from "../../lib/runner.mjs";
import { recommendExperts } from "../../lib/recommend.mjs";
import { bindingWarning, detectToolNeed } from "../../lib/tool-need.mjs";
import {
  deleteCustomExpert,
  loadState,
  recordUsage,
  resetRouterExamples,
  saveState,
  setPinned,
  setRouterExampleHidden,
  setTheme,
  THEME_MODES,
  setExpertEnabled,
  setExpertModel,
  upsertCustomExpert
} from "../../lib/state.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = path.resolve(__dirname, "..", "..");
const INDEX_HTML_PATH = path.join(__dirname, "index.html");
const DEFAULT_BRANDING_DIR = path.join(PACKAGE_ROOT, "assets", "branding");

const ALLOWED_BRANDING_EXTS = new Set([".jpg", ".svg", ".png"]);
const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const MAX_BODY_BYTES = 2 * 1024 * 1024;

function getSidecarToken() {
  return (
    process.env.ANTIGRAVITY_SIDECAR_UI_TOKEN ||
    process.env.ANTIGRAVITY_SIDECAR_AUTH_TOKEN ||
    process.env.ANTIGRAVITY_SIDECAR_WEB_TOKEN ||
    ""
  ).trim();
}

function safeTokenEqual(a, b) {
  const ba = Buffer.from(String(a || ""), "utf8");
  const bb = Buffer.from(String(b || ""), "utf8");
  if (ba.length === 0 || ba.length !== bb.length) {
    return false;
  }
  return crypto.timingSafeEqual(ba, bb);
}

/**
 * DNS-rebinding guard for the Host header.
 *
 * Only a public DNS name is a rebinding vector: an attacker domain resolving to
 * 127.0.0.1 would arrive with that domain in `Host`. Loopback names, IP
 * literals, single-label internal names and `*.localhost` are therefore
 * accepted regardless of port; a dotted public name is rejected.
 *
 * Earlier versions required the port to equal `socket.localPort`, which broke
 * the panel whenever the host app proxied the sidecar to a different port.
 *
 * @param {string} hostHeader
 * @returns {boolean}
 */
function isAcceptableHostHeader(hostHeader) {
  const host = String(hostHeader || "").trim().toLowerCase();
  if (!host) {
    return false;
  }

  let hostname;
  if (host.startsWith("[")) {
    const end = host.indexOf("]");
    hostname = end === -1 ? "" : host.slice(1, end);
  } else {
    hostname = host.split(":")[0];
  }
  hostname = hostname.replace(/\.$/, "");
  if (!hostname) {
    return false;
  }

  if (hostname === "localhost" || hostname.endsWith(".localhost")) {
    return true;
  }
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname)) {
    return true;
  }
  if (hostname.includes(":")) {
    return true;
  }
  // Single-label names cannot be registered public DNS names.
  return !hostname.includes(".");
}

function isAllowedLocalOrigin(req, token, { requireOriginForWrites = false } = {}) {  const origin = String(req.headers?.origin || "").trim();
  const isWrite = WRITE_METHODS.has(String(req.method || "GET").toUpperCase());

  if (!origin) {
    // A local process without an Origin header can still read, but the token-less
    // bridge must not accept its writes: the browser always sends Origin on writes.
    if (requireOriginForWrites && isWrite) {
      return false;
    }
    return true;
  }
  if (origin === "null") {
    return !isWrite;
  }

  try {
    const parsed = new URL(origin);
    const host = parsed.hostname.toLowerCase();
    const isLocal = host === "127.0.0.1" || host === "localhost" || host === "::1" || host === "[::1]";
    if (!isLocal) {
      return false;
    }
    if (isWrite && !token) {
      const contentType = String(req.headers?.["content-type"] || "").toLowerCase();
      const xrw = String(req.headers?.["x-requested-with"] || "").trim();
      return contentType.includes("application/json") || Boolean(xrw);
    }
    return true;
  } catch {
    return false;
  }
}

function checkAuth(req, parsedUrl) {
  const token = getSidecarToken();
  if (!isAllowedLocalOrigin(req, token)) {
    return false;
  }
  if (!token) {
    return true;
  }
  const headerToken =
    req.headers["x-codeium-sidecar-token"] || req.headers["x-sidecar-token"];
  const queryToken = parsedUrl.searchParams.get("token");
  return safeTokenEqual(headerToken, token) || safeTokenEqual(queryToken, token);
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(body);
}

function sendText(res, statusCode, text, contentType = "text/plain; charset=utf-8") {
  res.writeHead(statusCode, { "Content-Type": contentType });
  res.end(text);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;

    req.on("data", (chunk) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), "utf8");
      total += buf.length;
      if (total > MAX_BODY_BYTES) {
        settled = true;
        chunks.length = 0;
        req.resume();
        const err = new Error("Request body too large");
        err.statusCode = 413;
        reject(err);
        return;
      }
      chunks.push(buf);
    });

    req.on("end", () => {
      if (settled) return;
      settled = true;
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        resolve(parsed && typeof parsed === "object" ? parsed : {});
      } catch {
        const err = new Error("Invalid JSON request body");
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on("error", (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

function stripProviderSecrets(provider) {
  if (!provider || typeof provider !== "object") {
    return provider;
  }
  const { apiKey, ...rest } = provider;
  return rest;
}

function getSafeBrandingPath(rawUrlPath) {
  const rawPathname = String(rawUrlPath || "").split("?")[0];
  if (
    rawPathname.includes("..") ||
    rawPathname.includes("\\") ||
    rawPathname.includes("\0") ||
    /%2e%2e/i.test(rawPathname) ||
    /%5c/i.test(rawPathname)
  ) {
    return { status: 403, error: "Forbidden path" };
  }

  let decodedPathname;
  try {
    decodedPathname = decodeURIComponent(rawPathname);
  } catch {
    return { status: 400, error: "Malformed URL" };
  }

  if (
    !decodedPathname.startsWith("/branding/") ||
    decodedPathname.includes("..") ||
    decodedPathname.includes("\\") ||
    decodedPathname.includes("\0")
  ) {
    return { status: 403, error: "Forbidden path" };
  }

  const relative = decodedPathname.slice("/branding/".length);
  if (!relative || relative.includes("/") || relative.startsWith(".")) {
    return { status: 403, error: "Forbidden path" };
  }

  const ext = path.extname(relative).toLowerCase();
  if (!ALLOWED_BRANDING_EXTS.has(ext)) {
    return { status: 403, error: "Unsupported asset extension" };
  }

  const { brandingRoot } = resolveAssetRoots();
  const baseDir = fs.existsSync(brandingRoot)
    ? path.resolve(brandingRoot)
    : path.resolve(DEFAULT_BRANDING_DIR);
  const resolved = path.resolve(baseDir, relative);

  if (!resolved.startsWith(`${baseDir}${path.sep}`)) {
    return { status: 403, error: "Path traversal rejected" };
  }

  if (!fs.existsSync(resolved)) {
    return { status: 404, error: "Asset not found" };
  }

  const stat = fs.statSync(resolved);
  if (!stat.isFile()) {
    return { status: 404, error: "Asset not found" };
  }

  return { status: 200, filePath: resolved, ext };
}

function contentTypeForExt(ext) {
  switch (ext) {
    case ".jpg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".svg":
      return "image/svg+xml; charset=utf-8";
    default:
      return "application/octet-stream";
  }
}

async function loadTeamsModule() {
  try {
    return await import("../../lib/teams.mjs");
  } catch (err) {
    if (
      err &&
      (err.code === "ERR_MODULE_NOT_FOUND" || err.code === "MODULE_NOT_FOUND")
    ) {
      return null;
    }
    throw err;
  }
}

function resolveDefaultProvider(providers) {
  const enabledWithKey = providers.find((p) => p.enabled && p.hasApiKey);
  if (enabledWithKey) return enabledWithKey;
  return providers.find((p) => p.enabled) || providers[0] || null;
}

function resolveExecutionTarget(expert, explicitProviderId, explicitModel, providers) {
  const providerId =
    (typeof explicitProviderId === "string" && explicitProviderId.trim()) ||
    expert?.modelBinding?.providerId ||
    resolveDefaultProvider(providers)?.id ||
    "";

  const model =
    (typeof explicitModel === "string" && explicitModel.trim()) ||
    (providerId === expert?.modelBinding?.providerId ? expert?.modelBinding?.model : "") ||
    "";

  return { providerId, model };
}

async function handleSummon(body) {
  const type = body?.type === "team" ? "team" : body?.type === "expert" ? "expert" : "";
  const target = typeof body?.target === "string" ? body.target.trim() : "";
  const task = typeof body?.task === "string" ? body.task.trim() : "";
  const locale = body?.locale === "en" ? "en" : "zh";
  const explicitProviderId =
    typeof body?.providerId === "string" ? body.providerId.trim() : "";
  const explicitModel = typeof body?.model === "string" ? body.model.trim() : "";

  if (!type) {
    const err = new Error('Invalid summon type: expected "expert" or "team"');
    err.statusCode = 400;
    throw err;
  }
  if (!target) {
    const err = new Error("Summon target is required");
    err.statusCode = 400;
    throw err;
  }
  if (!task) {
    const err = new Error("Summon task is required");
    err.statusCode = 400;
    throw err;
  }

  const providers = loadProviders();

  if (type === "expert") {
    const expert = getExpertPrompt(target, locale);
    const { providerId, model } = resolveExecutionTarget(
      expert,
      explicitProviderId,
      explicitModel,
      providers
    );
    if (!providerId) {
      const err = new Error("No provider configured or selected");
      err.statusCode = 400;
      throw err;
    }

    const result = await runWithRedlineGuard({
      providerId,
      model: model || undefined,
      systemPrompt: executionPrompt(expert.prompt, { locale }),
      task,
      locale
    });

    return {
      ...result,
      type: "expert",
      target: expert.slug,
      targetName: expert.name
    };
  }

  const teamsMod = await loadTeamsModule();
  if (!teamsMod) {
    const err = new Error("Teams module (lib/teams.mjs) is not available yet");
    err.statusCode = 503;
    throw err;
  }

  const team = teamsMod.getTeam(target);
  if (!team) {
    const err = new Error(`Team not found: ${target}`);
    err.statusCode = 404;
    throw err;
  }

  const rawMembers = Array.isArray(team.members) ? team.members : [];
  if (rawMembers.length === 0) {
    const err = new Error(`Team "${team.name || target}" has no members`);
    err.statusCode = 400;
    throw err;
  }

  const memberDescriptors = rawMembers.map((member) => {
    const slug =
      typeof member === "string"
        ? member
        : member?.slug || member?.expertSlug || member?.id || "";
    const expert = getExpertPrompt(slug, locale);
    const role =
      (locale === "en" ? member?.roleEn : member?.role) ||
      (locale === "en" ? expert.nameEn : expert.name) ||
      expert.name;
    return {
      slug: expert.slug,
      name: expert.name,
      nameEn: expert.nameEn,
      role,
      roleEn: typeof member === "object" ? member?.roleEn || "" : "",
      expert
    };
  });

  const mode = team.mode || "parallel";

  const runMember = async (desc, memberTask) => {
    const { providerId, model } = resolveExecutionTarget(
      desc.expert,
      explicitProviderId,
      explicitModel,
      providers
    );
    if (!providerId) {
      return {
        ok: false,
        slug: desc.slug,
        name: desc.name,
        nameEn: desc.nameEn,
        role: desc.role,
        providerId: "",
        model: "",
        text: "",
        latencyMs: 0,
        error: "No provider configured"
      };
    }
    const res = await runWithRedlineGuard({
      providerId,
      model: model || undefined,
      systemPrompt: executionPrompt(desc.expert.prompt, {
        review: mode === "review",
        locale
      }),
      task: memberTask,
      locale
    });
    return {
      ...res,
      slug: desc.slug,
      name: desc.name,
      nameEn: desc.nameEn,
      role: desc.role
    };
  };

  let results = [];
  if (mode === "relay") {
    let contextText = "";
    for (let i = 0; i < memberDescriptors.length; i += 1) {
      const desc = memberDescriptors[i];
      const memberTask =
        i === 0
          ? task
          : locale === "en"
            ? `${task}\n\n---\nOutput from the previous leg (${memberDescriptors[i - 1].nameEn || memberDescriptors[i - 1].name}):\n${contextText}`
            : `${task}\n\n---\n上一棒专家（${memberDescriptors[i - 1].name}）输出：\n${contextText}`;
      const res = await runMember(desc, memberTask);
      results.push(res);
      if (res.ok && res.text) {
        contextText = res.text;
      }
    }
  } else if (mode === "review" && memberDescriptors.length >= 2) {
    const producers = memberDescriptors.slice(0, -1);
    const reviewer = memberDescriptors[memberDescriptors.length - 1];
    const producerResults = await mapPool(producers, 4, (desc) =>
      runMember(desc, task)
    );
    const summaryBlock = producerResults
      .map((item) => `【${item.name} (${item.slug})】\n${item.ok ? item.text : `ERROR: ${item.error}`}`)
      .join("\n\n");
    const reviewTask = `原始任务：\n${task}\n\n---\n待评审方案：\n${summaryBlock}\n\n请给出综合评审意见、问题与改进后结论。`;
    const reviewResult = await runMember(reviewer, reviewTask);
    results = [...producerResults, reviewResult];
  } else {
    results = await mapPool(memberDescriptors, 4, (desc) =>
      runMember(desc, task)
    );
  }

  return {
    ok: results.every((r) => r.ok),
    type: "team",
    target: team.id || target,
    targetName: team.name || target,
    mode,
    results
  };
}

function mapErrorStatus(err) {
  if (Number.isInteger(err?.statusCode)) {
    return err.statusCode;
  }
  const msg = String(err?.message || "");
  if (/not found/i.test(msg)) return 404;
  if (/ambiguous/i.test(msg)) return 409;
  if (/invalid|unsafe|required|unsupported|traversal/i.test(msg)) return 400;
  return 500;
}

/**
 * Create the Studio HTTP server instance without automatically calling `.listen()`.
 * @returns {http.Server}
 */
export function createStudioServer(options = {}) {
  const allowNoToken = Boolean(options.allowNoToken);
  return http.createServer(async (req, res) => {
    try {
      const method = String(req.method || "GET").toUpperCase();
      const reqUrl = req.url || "/";
      const parsedUrl = new URL(reqUrl, "http://127.0.0.1");
      const pathname = parsedUrl.pathname;

      // Reject only public-DNS Host headers, which is the DNS-rebinding vector.
      // A proxying host app may rewrite the port, so the port is not compared.
      const hostHeader = String(req.headers.host || "").trim().toLowerCase();
      if (!isAcceptableHostHeader(hostHeader)) {
        sendJson(res, 403, { error: "Forbidden host" });
        return;
      }

      // Check raw path traversal attempts targeting /branding/ before URL normalization strips `..`
      if (reqUrl.split("?")[0].startsWith("/branding/")) {
        if (method !== "GET" && method !== "HEAD") {
          sendJson(res, 405, { error: "Method Not Allowed" });
          return;
        }
        const asset = getSafeBrandingPath(reqUrl);
        if (asset.status !== 200) {
          sendJson(res, asset.status, { error: asset.error });
          return;
        }
        const content = fs.readFileSync(asset.filePath);
        res.writeHead(200, {
          "Content-Type": contentTypeForExt(asset.ext),
          "Cache-Control": "public, max-age=3600"
        });
        if (method === "HEAD") {
          res.end();
        } else {
          res.end(content);
        }
        return;
      }

      if (method === "GET" && (pathname === "/" || pathname === "/index.html")) {
        if (!fs.existsSync(INDEX_HTML_PATH)) {
          sendText(res, 404, "index.html not found");
          return;
        }
        // The saved theme preference goes into the <html> tag, so the page picks its colors
        // before anything is painted.
        const html = fs
          .readFileSync(INDEX_HTML_PATH, "utf8")
          .replace(/(<html\b[^>]*\bdata-theme-pref=")[^"]*(")/, `$1${loadState().theme}$2`);
        sendText(res, 200, html, "text/html; charset=utf-8");
        return;
      }

      if (pathname.startsWith("/api/")) {
        if (allowNoToken) {
          if (!isAllowedLocalOrigin(req, "", { requireOriginForWrites: true })) {
            sendJson(res, 403, { error: "Forbidden" });
            return;
          }
        } else if (!checkAuth(req, parsedUrl)) {
          sendJson(res, 403, { error: "Forbidden" });
          return;
        }

        // GET /api/health
        if (method === "GET" && pathname === "/api/health") {
          const experts = listExperts();
          const providers = loadProviders();
          const teamsMod = await loadTeamsModule();
          sendJson(res, 200, {
            ok: true,
            service: "agy-agency-agents-studio",
            version: "1.8.0",
            expertsCount: experts.length,
            divisionsCount: Object.keys(DIVISION_ZH).length,
            providersCount: providers.length,
            teamsAvailable: Boolean(teamsMod)
          });
          return;
        }

        // GET /api/pins — small poll target: the quick panel and the full Studio page are two separate
        // pages over one state file, so each has to re-read pins and usage the other one changed.
        if (method === "GET" && pathname === "/api/pins") {
        const state = loadState();
        sendJson(res, 200, {
        pinned: { experts: state.pinnedExperts, teams: state.pinnedTeams },
        hiddenRouterExamples: state.hiddenRouterExamples || [],
        theme: state.theme,
        usage: {
        experts: state.usage && state.usage.experts ? state.usage.experts : {},
        teams: state.usage && state.usage.teams ? state.usage.teams : {}
        }
        });
        return;
        }

        // GET /api/experts
        if (method === "GET" && pathname === "/api/experts") {
          const query = parsedUrl.searchParams.get("query") || "";
          const division = parsedUrl.searchParams.get("division") || "";
          const onlyEnabledRaw = parsedUrl.searchParams.get("onlyEnabled");
          const onlyEnabled =
            onlyEnabledRaw === "true" || onlyEnabledRaw === "1";
          const limitRaw = parsedUrl.searchParams.get("limit");
          const parsedLimit =
            limitRaw !== null && limitRaw !== "" ? Number(limitRaw) : 10000;
          const state = loadState();
          const result = searchExperts({
            query,
            division,
            onlyEnabled,
            limit: Number.isFinite(parsedLimit) ? parsedLimit : 10000
          });
          // A compact badge for the card list. The full entry (worst question, grade mix,
          // red-line count, report path) lives on the detail endpoint — sending it for all
          // 443 experts would bloat every list request for numbers the grid does not draw.
          const items = (result.items || []).map((item) => {
            const evaluation = getEvaluation(item.slug);
            return evaluation
              ? {
                  ...item,
                  evalGrade: evaluation.grade,
                  evalScore: evaluation.mean,
                  evalQuestions: evaluation.questions,
                  evalStrikes: evaluation.strikes,
                  evalBatch: evaluation.batch
                }
              : item;
          });
          sendJson(res, 200, {
            ...result,
            items,
            divisions: DIVISION_ZH,
            divisionsEn: DIVISION_EN,
            pinned: state.pinnedExperts,
            usage: state.usage.experts
          });
          return;
        }

        // GET /api/recommend
        if (method === "GET" && pathname === "/api/recommend") {
          const task = (parsedUrl.searchParams.get("q") || "").trim();
          if (task === "") {
            sendJson(res, 400, { error: "Missing query parameter: q" });
            return;
          }
          const limitRaw = parsedUrl.searchParams.get("limit");
          const teamLimitRaw = parsedUrl.searchParams.get("teamLimit");
          sendJson(
            res,
            200,
            recommendExperts(task, {
              limit: limitRaw === null || limitRaw === "" ? undefined : Number(limitRaw),
              teamLimit:
                teamLimitRaw === null || teamLimitRaw === "" ? undefined : Number(teamLimitRaw)
            })
          );
          return;
        }

        // POST /api/experts/custom
        if (method === "POST" && pathname === "/api/experts/custom") {
          const body = await readJsonBody(req);
          const state = saveCustomExpertCompat(body);
          const created = state.customExperts.find((item) => item.slug === body.slug?.trim());
          sendJson(res, 200, { ok: true, expert: created || null });
          return;
        }

        // POST /api/tool-need — does this prompt describe work that needs tools?
        if (method === "POST" && pathname === "/api/tool-need") {
          const body = await readJsonBody(req);
          sendJson(res, 200, { needsTools: detectToolNeed(body.prompt) });
          return;
        }

        // POST /api/experts/division-toggle
        if (method === "POST" && pathname === "/api/experts/division-toggle") {
          const body = await readJsonBody(req);
          const division = typeof body.division === "string" ? body.division.trim() : "";
          if (!division || !Object.hasOwn(DIVISION_ZH, division)) {
            sendJson(res, 400, { error: `Invalid division: ${body.division}` });
            return;
          }
          if (typeof body.enabled !== "boolean") {
            sendJson(res, 400, { error: "Field 'enabled' must be a boolean" });
            return;
          }
          const expertsInDiv = listExperts().filter((item) => item.division === division);
          const current = loadState();
          const disabledSet = new Set(current.disabledSlugs);
          for (const expert of expertsInDiv) {
            if (body.enabled) {
              disabledSet.delete(expert.slug);
            } else {
              disabledSet.add(expert.slug);
            }
          }
          saveState({ disabledSlugs: [...disabledSet] });
          sendJson(res, 200, {
            ok: true,
            division,
            enabled: body.enabled,
            affected: expertsInDiv.length
          });
          return;
        }

        // DELETE /api/experts/custom/:slug
        const deleteCustomMatch = pathname.match(/^\/api\/experts\/custom\/([^/]+)$/);
        if (method === "DELETE" && deleteCustomMatch) {
          const slug = decodeURIComponent(deleteCustomMatch[1]);
          deleteCustomExpert(slug);
          sendJson(res, 200, { ok: true, slug });
          return;
        }

        // POST /api/experts/:slug/toggle
        const toggleMatch = pathname.match(/^\/api\/experts\/([^/]+)\/toggle$/);
        if (method === "POST" && toggleMatch) {
          const slug = decodeURIComponent(toggleMatch[1]);
          const body = await readJsonBody(req);
          if (typeof body.enabled !== "boolean") {
            sendJson(res, 400, { error: "Field 'enabled' must be a boolean" });
            return;
          }
          setExpertEnabled(slug, body.enabled);
          sendJson(res, 200, { ok: true, slug, enabled: body.enabled });
          return;
        }

        // POST /api/experts/:slug/model
        const modelMatch = pathname.match(/^\/api\/experts\/([^/]+)\/model$/);
        if (method === "POST" && modelMatch) {
          const slug = decodeURIComponent(modelMatch[1]);
          const body = await readJsonBody(req);
          const providerId =
            typeof body.providerId === "string" ? body.providerId.trim() : "";
          const model = typeof body.model === "string" ? body.model.trim() : "";
          const binding = providerId ? { providerId, ...(model ? { model } : {}) } : null;
          const nextState = setExpertModel(slug, binding);
          const warning = bindingWarning(
            listExperts().find((item) => item.slug === slug)
          );
          sendJson(res, 200, {
            ok: true,
            slug,
            modelBinding: nextState.expertModels[slug] || null,
            ...(warning ? { warning } : {})
          });
          return;
        }

        // GET /api/experts/:slug?locale=zh
        const detailMatch = pathname.match(/^\/api\/experts\/([^/]+)$/);
        if (method === "GET" && detailMatch) {
          const slug = decodeURIComponent(detailMatch[1]);
          const locale = parsedUrl.searchParams.get("locale") === "en" ? "en" : "zh";
          const expert = getExpertPrompt(slug, locale);
          sendJson(res, 200, { ...expert, evaluation: getEvaluation(expert.slug) });
          return;
        }

        // POST /api/pin
        if (pathname === "/api/pin" && method === "POST") {
          const body = await readJsonBody(req);
          const kind =
            body?.kind === "team" ? "team" : body?.kind === "expert" ? "expert" : "";
          const slug = typeof body?.slug === "string" ? body.slug.trim() : "";
          if (!kind) {
            sendJson(res, 400, { error: 'Invalid field "kind": expected "expert" or "team"' });
            return;
          }
          if (!slug) {
            sendJson(res, 400, { error: 'Field "slug" is required' });
            return;
          }
          if (typeof body.pinned !== "boolean") {
            sendJson(res, 400, { error: 'Field "pinned" must be a boolean' });
            return;
          }
          let next;
          try {
            next = setPinned(kind, slug, body.pinned);
          } catch (err) {
            sendJson(res, 400, { error: err?.message || String(err) });
            return;
          }
          sendJson(res, 200, {
            ok: true,
            kind,
            slug,
            pinned: body.pinned,
            pinnedExperts: next.pinnedExperts,
            pinnedTeams: next.pinnedTeams
          });
          return;
        }

        // POST /api/theme — "auto" follows the system setting; "light" / "dark" pin the panel colors
        if (pathname === "/api/theme" && method === "POST") {
          const body = await readJsonBody(req);
          if (!THEME_MODES.includes(body?.theme)) {
            sendJson(res, 400, { error: `Field "theme" must be one of: ${THEME_MODES.join(", ")}` });
            return;
          }
          sendJson(res, 200, { ok: true, theme: setTheme(body.theme).theme });
          return;
        }


        // POST /api/router-example — hide (hidden: true) or restore (hidden: false) one example sentence
        if (pathname === "/api/router-example" && method === "POST") {
          const body = await readJsonBody(req);
          const text = typeof body?.text === "string" ? body.text : "";
          if (text.trim() === "") {
            sendJson(res, 400, { error: 'Field "text" is required' });
            return;
          }
          if (typeof body.hidden !== "boolean") {
            sendJson(res, 400, { error: 'Field "hidden" must be a boolean' });
            return;
          }
          let next;
          try {
            next = setRouterExampleHidden(text, body.hidden);
          } catch (err) {
            sendJson(res, 400, { error: err?.message || String(err) });
            return;
          }
          sendJson(res, 200, { ok: true, text: text.trim(), hidden: body.hidden, hiddenRouterExamples: next.hiddenRouterExamples });
          return;
        }

        // POST /api/router-examples/reset — bring back every removed example sentence
        if (pathname === "/api/router-examples/reset" && method === "POST") {
          const next = resetRouterExamples();
          sendJson(res, 200, { ok: true, hiddenRouterExamples: next.hiddenRouterExamples });
          return;
        }

        // Teams routes
        if (pathname === "/api/teams" && method === "GET") {
          const teamsMod = await loadTeamsModule();
          if (!teamsMod) {
            sendJson(res, 200, { items: [], available: false });
            return;
          }
          const state = loadState();
          const raw = teamsMod.loadTeams();
          const items = Array.isArray(raw) ? raw : Array.isArray(raw?.teams) ? raw.teams : [];
          sendJson(res, 200, {
            items,
            available: true,
            pinned: state.pinnedTeams,
            usage: state.usage.teams
          });
          return;
        }

        if (pathname === "/api/teams" && method === "POST") {
          const teamsMod = await loadTeamsModule();
          if (!teamsMod) {
            sendJson(res, 503, { error: "Teams module (lib/teams.mjs) is not available yet" });
            return;
          }
          const body = await readJsonBody(req);
          const saved = teamsMod.upsertTeam(body);
          sendJson(res, 200, { ok: true, team: saved });
          return;
        }

        const deleteTeamMatch = pathname.match(/^\/api\/teams\/([^/]+)$/);
        if (deleteTeamMatch && method === "DELETE") {
          const teamsMod = await loadTeamsModule();
          if (!teamsMod) {
            sendJson(res, 503, { error: "Teams module (lib/teams.mjs) is not available yet" });
            return;
          }
          const id = decodeURIComponent(deleteTeamMatch[1]);
          let removed;
          try {
            removed = teamsMod.deleteTeam(id);
          } catch (error) {
            // Built-in teams are not deletable; report a client error, not a 500.
            sendJson(res, 400, { error: error?.message || `Cannot delete team: ${id}` });
            return;
          }
          if (removed === false) {
            sendJson(res, 404, { error: `Team not found or built-in: ${id}` });
            return;
          }
          sendJson(res, 200, { ok: true, id });
          return;
        }

        // Providers routes
        if (pathname === "/api/providers" && method === "GET") {
          const providers = loadProviders().map(stripProviderSecrets);
          sendJson(res, 200, { items: providers });
          return;
        }

        if (pathname === "/api/providers" && method === "POST") {
          const body = await readJsonBody(req);
          const provider = stripProviderSecrets(upsertProvider(body));
          sendJson(res, 200, { ok: true, provider });
          return;
        }

        const testProviderMatch = pathname.match(/^\/api\/providers\/([^/]+)\/test$/);
        if (testProviderMatch && method === "POST") {
          const id = decodeURIComponent(testProviderMatch[1]);
          const body = await readJsonBody(req);
          const model = typeof body.model === "string" ? body.model.trim() : undefined;
          const result = await testProviderConnection(id, model);
          sendJson(res, 200, result);
          return;
        }

        const modelsProviderMatch = pathname.match(/^\/api\/providers\/([^/]+)\/models$/);
        if (modelsProviderMatch && method === "GET") {
          const id = decodeURIComponent(modelsProviderMatch[1]);
          const result = await listProviderModels(id);
          sendJson(res, result.ok ? 200 : 502, result);
          return;
        }

        const deleteProviderMatch = pathname.match(/^\/api\/providers\/([^/]+)$/);
        if (deleteProviderMatch && method === "DELETE") {
          const id = decodeURIComponent(deleteProviderMatch[1]);
          const removed = deleteProvider(id);
          if (!removed) {
            sendJson(res, 404, { error: `Provider not found: ${id}` });
            return;
          }
          sendJson(res, 200, { ok: true, id });
          return;
        }

        // POST /api/summon
        if (pathname === "/api/summon" && method === "POST") {
          const body = await readJsonBody(req);
          const result = await handleSummon(body);
          try {
            recordUsage(
              result?.type === "team" ? "team" : "expert",
              String(result?.target || body?.target || "").trim()
            );
          } catch {
            // Usage accounting must never break a summon.
          }
          sendJson(res, 200, result);
          return;
        }

        sendJson(res, 404, { error: `API route not found: ${method} ${pathname}` });
        return;
      }

      sendJson(res, 404, { error: "Not Found" });
    } catch (err) {
      const status = mapErrorStatus(err);
      if (status === 413) {
        res.setHeader("Connection", "close");
      }
      sendJson(res, status, { error: err?.message || String(err) });
    }
  });
}

function saveCustomExpertCompat(body) {
  return upsertCustomExpert(body);
}

const isMainModule =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMainModule) {
  const portRaw =
    process.env.SIDECAR_PORT ||
    process.env.PORT ||
    process.env.ANTIGRAVITY_SIDECAR_WEB_PORT ||
    "0";
  const requestedPort = Number.isFinite(Number(portRaw)) ? Number(portRaw) : 0;
  const server = createStudioServer();
  let bridgeServer = null;

  server.listen(requestedPort, "127.0.0.1", () => {
    const addr = server.address();
    const actualPort = addr && typeof addr === "object" ? addr.port : requestedPort;
    console.log(`[agy-agency-agents studio] listening on http://127.0.0.1:${actualPort}`);

    if (actualPort !== 18799) {
      bridgeServer = createStudioServer({ allowNoToken: true });
      bridgeServer.on("error", () => {
        bridgeServer = null;
      });
      bridgeServer.listen(18799, "127.0.0.1");
    }
  });

  const shutdown = () => {
    if (bridgeServer) {
      bridgeServer.close();
    }
    server.close(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
