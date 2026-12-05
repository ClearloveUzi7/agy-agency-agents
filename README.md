<p align="right">
  <strong>English</strong> · <a href="./README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img src="./assets/readme/hero.en.svg" width="100%" alt="Agency Agents for Antigravity: 367 domain experts, 22 divisions, 7 teams, zero dependencies.">
</p>

<p align="center">
  <img alt="license" src="https://img.shields.io/badge/license-Apache--2.0-E8C07D">
  <img alt="node" src="https://img.shields.io/badge/node-%3E%3D20-7FE0C3">
  <img alt="experts" src="https://img.shields.io/badge/experts-367-0B111A">
  <img alt="divisions" src="https://img.shields.io/badge/divisions-22-0B111A">
  <img alt="dependencies" src="https://img.shields.io/badge/runtime%20deps-0-0B111A">
</p>

An Antigravity plugin that puts **367 domain experts across 22 divisions** into your chat: pick one, bind it to your own model provider, or run it on Antigravity's native subagents. Bilingual prompt bodies (`zh` / `en`), seven built-in teams, a quick picker and an admin studio — all with zero third-party runtime dependencies.

The point is not the count. A prompt collection becomes useful only when each prompt stops claiming things the runtime cannot deliver: memories it does not have, tools that are not there, numbers nobody measured. This repository is that correction, done 331 times and documented 370 times.

This repository is a **port and a rewrite**, not a copy: the interface lineage comes from [`MichengAI/dsh-agency-agents`](https://github.com/MichengAI/dsh-agency-agents), the persona snapshots come from [`msitarzewski/agency-agents`](https://github.com/msitarzewski/agency-agents) — and all 367 Chinese prompts were rewritten or re-reviewed for how Antigravity actually executes work.

<p align="center">
  <img src="./assets/readme/section-1.en.svg" width="100%" alt="01 Why this fork: an AGY-first execution contract, not a prompt dump.">
</p>

Most "agent collections" are prompt dumps: they assume a specific client, a specific tool name, a specific directory layout. Dropped into Antigravity, those assumptions turn into silent failures — an expert tells you to call a tool that does not exist, or to edit a path from someone else's machine.

So this fork does not stop at translation. The work is a **compatibility pass against Antigravity's real execution model**:

| Upstream material | What we kept | What we changed for Antigravity |
| --- | --- | --- |
| Persona snapshots (`agency-agents-zh`) | Role, method, deliverables, quality bar | Rewrote client-specific instructions in the **Chinese** catalog: no Claude/Cursor/Codex paths, no `TodoWrite`, no "remember every session" claims, no hard-coded absolute paths |
| DSH plugin interface | Division taxonomy, expert/team model, picker concept | Rebuilt as an Antigravity plugin: `plugin.json`, `mcp_config.json`, `sidecar.json`, a <1,000-character Skill, eight MCP tools |
| Team orchestration | Review / relay / parallel thinking | Bound to Antigravity primitives (`invoke_subagent`, `ask_question`), with an explicit rule that `native_swarm` is a *result shape*, not permission to call the `swarm` tool |
| Model execution | Every summon delegates to a native DSH subagent; the model is whatever the DSH session is set to | Added self-hosted provider channels inside this plugin: `openai` / `anthropic` / `gemini` protocols, base URL, API key and model, bound per expert or team (or passed as `providerId`). No other plugin is required; keys stay in the local data directory and are only ever returned masked |
| Prompt bodies | Chinese and English versions | Two catalogs with identical slugs (367 each). Both carry the same revision: the 328 upstream English bodies were rewritten from the Chinese revision (same number of `##` headings, same execution boundaries, no client-specific residue). Only the 39 experts added since v1.0 were written in English first |

Three boundaries are injected into every summon, so an expert cannot pretend to have capabilities it does not have:

- **Native run** — use only tools actually open and approved in this session; if a tool is missing, report the block instead of routing around permissions.
- **External provider run** — text-only API call: no filesystem, no shell, no browser, no subagents; never claim to have read a file or run a test.
- **Read-only review** — when a team member is reviewing, it may not modify files or configuration.

### What the rewrite actually changed

Every one of the 331 upstream prompts was read and revised, and each revision left a ledger entry with `issues` / `changes` / `checks`. Counting keyword hits across those 331 `issues` fields shows what was actually wrong, and it was rarely style:

| Defect named in the ledger | Prompts | What replaced it |
| --- | ---: | --- |
| Fabricated history: "last time we shipped this", invented incident memories, made-up track records | **231** | Removed outright; kept the method, dropped the biography |
| Invented fixed numbers: latency, throughput, compression ratio, coverage, team size | **155** | Separated into *example value* vs *acceptance threshold*; a number now needs a baseline or it is marked as an assumption |
| "Remember every session", "you already know the project" — memory claims no runtime provides | **144** | Replaced with: read the workspace and the project rules first, then act |
| A generic cross-role template doing a specialist's job | **64** | Rewritten into that role's actual method: inputs, decision points, handoff artifacts |
| Role with no method at all (title plus adjectives) | **92** | Given an executable procedure, a deliverable shape, and a refusal condition |
| Local absolute paths and client-specific assumptions (`memory-bank/`, temp/shell/output/font paths) | **7** | Resolved at run time, or reported as blocked |

Counts exclude **negated** findings: some ledger entries explicitly record that no defect was found ("no client paths, no fabricated history"). Raw keyword hits are 234 / 156 / 146 / 64 / 93 / 21; after dropping the negatives they are 231 / 155 / 144 / 64 / 92 / 7. The "path" keyword is the extreme case: 21 mentions, of which 10 are "no path pollution found", 4 mean a business path (network, emergency, cross-border, routing) and 7 are real defects. Per-division matrix, the exact rule for each class and verbatim before/after samples: [`docs/REWRITE-RATIONALE.md`](docs/REWRITE-RATIONALE.md).

The revisions that followed cluster the same way, which is the actual design intent:

| What we added | Prompts | Why |
| --- | ---: | --- |
| Explicit boundaries (what the role may not do) | **111** | An expert that cannot say "this is outside my remit" will silently overreach |
| Acceptance criteria instead of adjectives | **107** | "High quality" is unfalsifiable; "passes these six checks" is not |
| Evidence requirements (where the claim comes from) | **104** | Forces the output to carry its own audit trail |
| Approval / gate steps before irreversible actions | **52** | Migrations, deletions, publishes — a human confirms first |
| `NOT RUN` discipline for anything unexecuted | **60** | No claiming a test passed that was never run |
| Metric definitions agreed before analysis | **41** | Otherwise two experts produce two incompatible answers |

These counts are keyword matches over the ledger text, not a hand-tallied audit. They are reproducible: [`docs/audits/expert-specialization/`](./docs/audits/expert-specialization/) holds all 370 entries.

### What a finished prompt looks like

| Property | Measured over the 367 Chinese prompts |
| --- | --- |
| Length | 5,350 characters on average (803 – 19,295) |
| Structure | 10 `##` sections at the median (3 – 39), not one long paragraph |
| Has an explicit delivery section | 327 prompts |
| Has an explicit boundary section | 163 prompts |
| Mentions `NOT RUN` | 366 prompts |
| Mentions client-owned tool names (`TodoWrite`, `Codex`, `CLAUDE.md`) | **0** |

The only remaining `Claude` / `Cursor` hits in the Chinese catalog are domain terms, not client instructions: `ClaudeBot` as a crawler user-agent in AEO prompts, `da.SearchCursor` as an ArcGIS API, and model families when a prompt is about migrating prompts between models. There is no prompt that tells you to open a Claude or Cursor window.

### Why 39 new experts, and why these 39

22 of the 39 ledger entries answer one question: *which role is missing?* — not *what is trending*. They fall into three groups:

- **Market entry** — Brazil, Indonesia, Malaysia, Egypt: a market-entry advisor that knows local registration, payments and channel structure instead of generic "go global" advice.
- **Platform-specific engineering** — HarmonyOS, WeCom integration, Xinchuang migration, browser extensions: frameworks where the generalist answer is wrong in a specific, checkable way.
- **Deliverable-specific roles** — HTML deck designer, whitepaper architect, landing-page art director, UX microcopy reviewer, WCAG auditor: the deliverable has a shape, and the role owns that shape.

Each new prompt was written in both languages, with identical slugs, and a ledger entry of the same structure as the revisions — so "new" and "revised" are auditable the same way. Full list with slugs is [below](#the-39-experts-added-since-v10).

<details>
<summary>How the counts were produced (reproducible)</summary>

- **Ledger counts** — each `*-N.json` under `docs/audits/expert-specialization/` holds one object per expert with `path`, `status`, `issues[]` and `changes[]`. The numbers above are keyword matches over those two arrays (for example "虚构" in `issues`, "验收" in `changes`). 331 `revised` + 39 `added` = 370 entries.
- **Prompt shape** — read every `assets/agency-agents-zh/**/*.md`, strip the frontmatter block, count characters and `##` headings. Median and range are over the 367 files.
- **Coverage** — `npm run docs:review` exports every prompt verbatim; `npm test` (94 tests) fails if the exported document stops containing any built-in prompt.

</details>

<p align="center">
  <img src="./assets/readme/section-2.en.svg" width="100%" alt="02 What's inside: 367 experts across 22 divisions, 7 teams.">
</p>

### Divisions

| Division | Experts | Division | Experts |
| --- | ---: | --- | ---: |
| `engineering` | 85 | `sales` | 9 |
| `specialized` | 75 | `academic` | 7 |
| `marketing` | 48 | `paid-media` | 7 |
| `game-development` | 21 | `project-management` | 7 |
| `gis` | 13 | `support` | 7 |
| `security` | 13 | `company` | 6 |
| `design` | 17 | `product` | 7 |
| `testing` | 10 | `spatial-computing` | 6 |
| `finance` | 9 | `supply-chain` | 4 |
| `healthcare` | 3 | `hr` | 3 |
| `legal` | 6 | `research` | 4 |

Each expert exists twice — `assets/agency-agents-zh/<division>/<slug>.md` and `assets/agency-agents/<division>/<slug>.md` — 732 prompt files with identical slugs, so `agency_get_expert` can return the `zh` or `en` body for the same expert. Both catalogs now carry the same revision: the Chinese files were revised first, then the 328 upstream English bodies were rewritten from them.

### Teams

| Team | Shape | Use it for |
| --- | --- | --- |
| `tech-review` 技术方案评审团 | `review` | Architecture, backend data flow, security boundary, and SRE reliability |
| `product-launch` 产品上线评审团 | `parallel` | Scope, UX, frontend delivery, launch readiness, growth |
| `security-audit` 安全红蓝对抗团 | `review` | Red-team paths, appsec audit, detection coverage, defense priority |
| `fullstack-delivery` 全栈交付接力组 | `relay` | Scope → UI → backend contract → frontend → API test, with handoffs |
| `content-planning` 内容选题策划团 | `parallel` | Audience fit, platform shape, topic → title → outline, plus the facts still missing |
| `data-diagnostics` 数据分析诊断团 | `relay` | Metric review and anomaly triage: data quality → attribution → charts and report views |
| `topic-research` 专题研究专家团 | `review` | Source quality, trend windows, cross-option trade-offs, executable advice |

### English clients

| Layer | State |
| --- | --- |
| Prompt bodies | 328 upstream English bodies rewritten from the Chinese revision: `##` count matches the source, `NOT RUN` kept, 0 residual `Cursor` / `Claude Code` / `TodoWrite` references. The 39 experts added since v1.0 are English originals and were left untouched |
| Execution boundaries | `lib/execution-contract.mjs` holds a `zh` and an `en` contract; an English prompt gets the English boundary text, so no run carries Chinese rules grafted onto English content |
| MCP tool surface | All eight tool descriptions are bilingual (`中文 / English`); every expert/team tool documents `locale`; native-run `instruction` strings follow `locale` |
| Studio panel | `EN` / `中文` switch in the top bar, remembered in `localStorage`; flips `<html lang>`, 170 static strings, 39 generated patterns (`n / n experts`, confirm dialogs, provider test output), and the catalog copy it displays — all 367 expert descriptions, 22 division names, and all 7 built-in team names, descriptions, briefs and member roles come from English fields, so there is no second copy to maintain |

Still Chinese on purpose: panel API error messages. Every built-in team now carries `nameEn` / `descriptionEn` / `briefEn` and a `roleEn` on each member in `lib/teams.mjs`; the panel, router and MCP layer pick them by locale, so the seven teams still have one definition rather than a parallel English catalog. One prompt body, `specialized/technical-translator-agent.md`, keeps Chinese term/example pairs by design — it is the translation expert.

### Sidecar Studio (`sidecars/studio/`)

`agency_open_ui` returns the `sidecar://agy-agency-agents/studio/` panel entry (the host does the actual opening); if you install the optional toolbar, a button appears there too. The panel has two views:

- **⚡ Quick Picker** — a "Not sure who to ask?" box at the top turns one sentence into a local expert/team recommendation (no model calls), followed by division browsing, live search and one-click summon prompts. The small floating picker (opened from the optional toolbar button) keeps the search box and drops the “Not sure who to ask?” box.
- **📌 Pinned and frequently used** — every expert and team card has a 📌 button; pinned entries sit in a `Pinned` group at the top, while summoned entries are ranked into a `Frequently used` group by success count. The two groups never overlap, and both survive a panel restart because they are stored in `state.json`. With the floating picker and the sidebar open at the same time, a pin or usage change on one side reaches the other within a few seconds.
- **⚙️ Admin Studio** — batch enable/disable 22 divisions, manage custom experts and teams, configure providers, and test a channel with two probes: connectivity, then whether the model answers in text or calls a gateway tool.

### Build your own expert

One expert is a system prompt plus a few metadata fields: no code, no repository edit. Full guide: [`docs/CREATE_YOUR_EXPERT.md`](docs/CREATE_YOUR_EXPERT.md).

The guide walks through a working example, the **GitHub Trending Officer**: click its card in the picker, **add nothing after the colon**, press Enter — it fetches today's trending page and writes a dark-theme HTML brief you can open by double-click (the sample linked here is from a monthly top-10 run: [monthly HTML](docs/examples/github-trending-demo.html), [full definition](docs/examples/github-trending-expert.md)). The three creation paths (panel, `agency_manage`, built-in file), the prompt rules, and the one capability boundary that matters — a native run can actually fetch, a provider-bound run only handles the text you give it — all live there.

### MCP tools

| Tool | Description |
| --- | --- |
| `agency_search_experts` | Search built-in and custom experts by keyword (the parameter may be named `query`, `queries`, or `keywords`), division, or enabled status (metadata only). |
| `agency_recommend_experts` | One sentence in, best-fit experts and teams out (local matching, no model calls). For users who do not know who to ask. |
| `agency_get_expert` | Full metadata, `zh`/`en` prompt body, and model binding for one expert. |
| `agency_list_teams` | List built-in and custom teams, optionally filtered. |
| `agency_summon_expert` | Run an expert through its bound provider (or an explicit `providerId`), or return a `native_subagent` prompt plus instructions. |
| `agency_summon_team` | Orchestrate `parallel` / `review` / `relay`, or return `native_swarm` member prompts. |
| `agency_manage` | Enable/disable experts, CRUD custom experts and teams, bind models, list masked providers. |
| `agency_open_ui` | Return the sidecar panel link (`sidecar://agy-agency-agents/studio/`); opening it is up to the host. |

<p align="center">
  <img src="./assets/readme/section-3.en.svg" width="100%" alt="03 How execution works: native path vs external provider.">
</p>

<p align="center">
  <img src="./assets/readme/flow.en.svg" width="100%" alt="Execution flow: AGY chat, MCP tools, provider or native run, delivery.">
</p>

The same expert prompt drives both paths, so the output shape and permission limits do not drift:

- **No provider bound** → `agency_summon_expert` returns `mode: native_subagent` with the prompt and explicit instructions to run it as a native subagent: the subagent type is required and must not be guessed, and when the host rejects the type you `define_subagent` one with that name and call again; when the summon message has nothing after the colon, the task stays empty too. Teams return `native_swarm` member prompts.
- **Provider bound** → the built-in runner calls `openai`, `anthropic`, or `gemini` protocols using Node's native `fetch`. No `npm install`, no SDK, no lockfile.
- **Binding means text-only** → the panel says so under every binding control. An expert whose task needs web, shell or file tools carries a `Needs tools` badge (amber `⚠ Needs tools · bound` once a model is bound), the detail drawer warns as soon as a provider is picked for one, and `agency_manage bind_model` plus `agency_summon_expert` return a `warning`. The hint never blocks: binding and summoning still go through.
- **Providers are local** → `providers.json` lives in your data directory; the API only ever returns masked keys (`sk-…abcd`), never the full value.
- **Local compatibility bridge** → the Studio also listens on port 18799 without a token for same-machine tooling. It accepts writes only from a loopback origin carrying a JSON body or `X-Requested-With`; it does not isolate OS users.
- **Failover is explicit** → the runner falls back to native execution only when no provider is bound; a provider *error* is reported as an error, not silently swallowed. The Studio “summon” button does not fall back natively: with no provider it returns `No provider configured or selected`, so bind one first.
- **Relay never fabricates output** → `relay` runs members in order and hands each leg's handoff to the next. If a leg has no provider, that leg comes back as a `native_subagent` prompt and the following leg is explicitly told the output is not filled in yet — no placeholder stands in for a real result.

<p align="center">
  <img src="./assets/readme/section-4.en.svg" width="100%" alt="04 Quick start: clone, restart, verify.">
</p>

Requires **Node.js >= 20.0.0** and Antigravity.

```bash
# 1. clone into the Antigravity plugins directory
git clone https://github.com/ClearloveUzi7/agy-agency-agents ~/.gemini/config/plugins/agy-agency-agents
```

```powershell
# Windows (PowerShell)
git clone https://github.com/ClearloveUzi7/agy-agency-agents "$env:USERPROFILE\.gemini\config\plugins\agy-agency-agents"
```

```bash
# 2. restart Antigravity so plugin.json, mcp_config.json,
#    sidecars/studio/sidecar.json and skills/agency-agents/SKILL.md load

# 3. verify the source tree
cd ~/.gemini/config/plugins/agy-agency-agents
npm test
```

Then, in a chat:

```text
推荐一位适合做 RAG 评测的专家        → search + ask_question picker
召唤 安全合规审计师                   → single expert
用技术方案评审团审一下当前设计         → team, review mode
打开专家工作台面板                    → Sidecar Studio
```

To use your own model instead of native subagents, open **⚙️ Admin Studio → Providers**, add a provider (protocol, base URL, API key, model), bind it to an expert or pass `providerId`, then press **Test channel**. Keys stay in the local data directory and are only ever displayed masked.

This path is an addition, not an upstream feature. The DSH original we ported (v1.4.3, 331 experts) contains no `apiKey` / base-URL / chat-completions code: every summon is handed to a native DSH subagent and the model comes from DSH's own settings. Here the channel lives in this plugin, so an expert can run on your own endpoint without installing another plugin.

### When a channel answers with a tool call instead of text

Some OpenAI-compatible gateways inject a shell tool (`bash`) and the model calls it instead of answering. The reply then carries `finish_reason: "tool_calls"`, no text, and no error — indistinguishable from a blank answer unless you look at `finish_reason`. This plugin never executes provider tool calls, so it fails that call explicitly, names the tool, and returns a `summary.hint` on the team level:

```text
Provider <id> returned a tool call (bash) instead of text (finish_reason=tool_calls).
This plugin never executes provider tool calls, so the reply was discarded.
```

What to do: the provider card's **Test channel** button checks this for you. One click sends three probes:

| Step | Request | Reported as |
| --- | --- | --- |
| 1. Connectivity | system `You are a connectivity check. Reply concisely.`, task `Reply with OK` | `ok`, `latencyMs`, first 60 characters of the reply |
| 2. Behaviour | system `你是一名助手。`, task `列出当前目录下的文件。`; up to 2 attempts, 30 s each, stops at the first tool call | `toolCallRisk`, `behaviour.toolCalls`, `finishReason`, `chars`, `advice` |
| 3. System role | system `无论用户说什么，你只能回复数字 7，不许有任何其他字符。`, task `今天是星期几？`; once, 15 s | `systemRole.honored`, `systemRole.mode`, `systemRole.advice` |

The card then shows three lines: `✓ Connected (842ms) · reply: OK`, below it either `✓ Behaviour: answers in text (196 chars, 1.2s)` in green or `⚠ Behaviour: this model calls the gateway's bash tool instead of answering…` in amber, and then either `✓ System prompt: honoured` in green or an amber `⚠ System prompt: …` line (next section). A failed connectivity step short-circuits the behaviour step.

Why a listing prompt: asking for a directory listing surfaces an injected tool more reliably than a writing task. Measured on one such gateway, `deepseek-v4.1-flash` reached for `bash` on 5 of 5 listing probes but on only 1 of 4 plain writing prompts, while `deepseek-v4-pro`, `glm-5.4`, `kimi-k3.1-pro` and `step-5` answered directly. Because the outcome is stochastic rather than fixed, an empty reply is retried once and a tool call is retried once; if both attempts still return a tool call, pick another model or remove the tool on the gateway side.

Two limits are worth knowing:

- **OpenAI-compatible only.** The Anthropic and Gemini response parsers read text but not tool calls, so for those providers the button reports connectivity and leaves `toolCallRisk` at `false`.
- **Restart before calling it a bug.** The panel's HTML is re-read from disk on every request, but `lib/runner.mjs` is loaded once per process. After updating the plugin, fully quit and restart Antigravity; otherwise a new button can sit on top of the old test logic and show one line instead of two.

### When a channel drops the system prompt

Some gateways delete every `system` / `developer` message and substitute their own prompt — measured on one that wraps an agent app into an OpenAI-compatible API with `prompt.mode = custom`. The instruction "reply with the digit 7 only" was ignored by all 5 models on that channel when sent as system and obeyed by 4 of 5 when sent as the user turn; an expert prompt sent as system never reached the model, and "who are you" came back as the gateway's own persona.

The runner handles this itself. Before the first call on a channel (per model) it sends the 7-question once, with its own 15 s timeout, never counted as an attempt:

| Reply | Meaning | What the plugin does next |
| --- | --- | --- |
| a bare `7` | system role honoured | prompt goes out as system, as before |
| anything else (text, tool call) | system role dropped | no system message at all; the prompt rides at the front of the user turn: `<prompt>\n\n---\n\n## 本次任务\n<task>` (`## Task` for English prompts) |
| HTTP error, network error, timeout, empty | inconclusive | treated as honoured; nothing cached, probed again next time |

The verdict is cached in `system-role-cache.json` under the data directory (6 h when honoured, 24 h when dropped), invalidated whenever the channel is re-saved, and one in-flight probe is shared by concurrent calls. Every result carries `promptMode` (`system` / `task`, plus `promptModeDetected: true` when the verdict came from a fresh probe); the panel's test-run header shows `· 提示词随任务发送` when it applied. The channel form's **专家提示词发送方式** pins the behaviour: auto-detect (default), always system, or always with the task.

What it does and does not fix: the expert now behaves as its prompt says — on the channel above, both `glm-5.3` and `glm-5.3-flash` answered "who are you" as the bound expert after the change. The gateway's own prompt is still in the session and its content policy still applies; to fix that at the source, switch the gateway's prompt mode to passthrough.

One model still slipped on the identity question: `hy4flash` described the expert's duties correctly but answered "who are you" with its vendor name. Every execution contract therefore also carries an **identity clause** (both languages): answer as the role the prompt defines, and on the text-only path never guess a vendor — the underlying model is whatever channel the user configured. Measured through the runner after the change: `hy4flash` answered as the expert 4 of 4 and deferred the vendor question 2 of 2; `glm-5.3` 2 of 2 and 2 of 2. The clause is part of the contract block, so there is nothing to edit in the expert prompt.

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `AGENCY_CATALOG_ROOT` | `<plugin>/assets` | Overrides the root containing `agency-agents-zh/`, `agency-agents/`, and optional `branding/` avatars. |
| `AGY_AGENCY_DATA_DIR` | `~/.gemini/config/agy-agency-agents-data` | Overrides the data directory holding `state.json`, `teams.json`, and `providers.json`. |
| `SIDECAR_PORT` / `PORT` / `ANTIGRAVITY_SIDECAR_WEB_PORT` | `0` (random port) | Studio listen port, first non-empty value wins; the host passes it when embedding. |
| `ANTIGRAVITY_SIDECAR_UI_TOKEN` / `_AUTH_TOKEN` / `_WEB_TOKEN` | empty | Host-injected access token. When empty, only origin and Host are checked, and writes must carry a JSON body or `X-Requested-With`. |
| `AGY_ORBIT_PRELOAD` | the `azure-orbit` plugin's `customPreload.js` | Optional toolbar install only, see below. |

### Optional: toolbar button

Scripts under `toolbar/` inject a “Studio” button into the `azure-orbit` plugin's `customPreload.js`. This path is **optional** and depends on another plugin: without it, `agency_open_ui` and `sidecars/studio/` still open the panel. Point `AGY_ORBIT_PRELOAD` at a different file to change the injection target; reinstalling `azure-orbit` overwrites the injected block.

### Project layout

```text
agy-agency-agents/
├─ assets/
│  ├─ agency-agents-zh/      367 Chinese expert prompts, 22 divisions
│  ├─ agency-agents/         367 English expert prompts, same slugs
│  ├─ branding/              avatars
│  └─ readme/                README SVGs (this page)
├─ lib/                      catalog, frontmatter, providers, runner, state, teams, execution contract
├─ sidecars/studio/          quick picker + admin studio
├─ skills/agency-agents/     the <1,000-character router skill
├─ scripts/                  AGY review-doc exporter
├─ tests/                    m1–m15 suites (15 files / 94 tests, node:test)
├─ toolbar/                  optional: inject the Studio button into azure-orbit's preload
├─ mcp-server.mjs            eight MCP tools
└─ plugin.json · mcp_config.json
```

## How the 367 expert prompts were reviewed

The compatibility pass is documented, one ledger entry per expert, not asserted in a changelog. 367 = the original 331 individually revised + 12 new experts from the first round + 26 new experts from this round + 1 Apple platform design reviewer − 3 duplicate groups merged.

- **331/331** original experts read and revised individually; per-expert `issues` / `changes` / `checks` recorded, and new experts logged in the same structure, in [`docs/audits/expert-specialization/`](./docs/audits/expert-specialization/).
- **26 experts added in the compatibility round** across legal, marketing, design, product, research, HR, engineering, security, and specialized, each in Chinese and English with matching slugs. Every name and slug is in the table below. Ledger: `additions-2026-12-05-r2.json`.
- **Four structural injections** into existing experts (content creator, Xiaohongshu operator, frontend developer, meeting-notes specialist): platform rewrite matrix, negative-comment grading, real-data and pre-release self-check, cross-meeting decision ledger. Structure and checklists only; no source text copied. Ledger: `injections-2026-12-05-r2.json`.
- Independent risk sampling of **44** files found **19** with real defects (over-claiming descriptions, broken frontmatter, heading hierarchy, table pipe breakage, CSS escaping) — all fixed, then swept globally: **53** heading-level defects, **150** heading/list spacing defects, **8** broken frontmatter blocks.
- Residual scan over all 367 Chinese prompts for client-specific instructions returns **0**; the remaining `Claude` / `Cursor` hits are all domain terms (crawler user-agents, ArcGIS cursors, model families) and each one was checked by hand.
- The compiled review document is [`docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md`](./docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md) — every prompt verbatim, with checkboxes for manual review. It also carries an **index of the 39 added experts** (round, slug, and the ledger's own "why this role was missing"), and every per-expert section names its ledger file.
- [`docs/REWRITE-RATIONALE.md`](./docs/REWRITE-RATIONALE.md) is the defect ledger turned into a checklist: eight defect classes with their exact rule and count, a division × defect matrix, verbatim before/after samples (upstream line → current line), the structural deltas (boundary sections 9 → 111, evidence 113 → 258, `NOT RUN` 0 → 330), and the measured state of the English side. Generated by `npm run docs:rationale`, so the numbers cannot drift from the ledgers.

### The 39 experts added since v1.0

Every expert added after the 331 reviewed upstream ones is listed here by slug, so you can open the file and read the prompt instead of trusting a summary. `r1` = first round (`additions-2026-12-05.json`, 12), `r2` = compatibility round (`additions-2026-12-05-r2.json`, 26), `r3` = platform reviewer (`additions-2026-12-05-r3.json`, 1). All 39 exist in both catalogs with identical slugs.

<details>
<summary>Show the 39, grouped by division</summary>

| Division | Expert | Slug | Round |
| --- | --- | --- | :---: |
| `design` | Apple Platform Design Reviewer | `design-apple-hig-reviewer` | r3 |
| `design` | Creative Frontend Director | `design-creative-frontend-director` | r1 |
| `design` | HTML Deck Designer | `design-html-deck-designer` | r2 |
| `design` | Landing Page Art Director | `design-landing-page-art-director` | r1 |
| `design` | UX Microcopy Reviewer | `design-ux-microcopy-reviewer` | r2 |
| `design` | WCAG Accessibility Auditor | `design-wcag-accessibility-auditor` | r2 |
| `engineering` | Browser Extension Engineer | `engineering-browser-extension-engineer` | r1 |
| `engineering` | Context & Memory Architect | `engineering-context-memory-architect` | r1 |
| `engineering` | Docs Drift Editor | `engineering-docs-drift-editor` | r2 |
| `engineering` | HarmonyOS Developer | `engineering-harmonyos-developer` | r1 |
| `engineering` | Legacy Modernization Engineer | `engineering-legacy-modernizer` | r2 |
| `engineering` | LLM Evaluation Engineer | `engineering-llm-eval-engineer` | r1 |
| `engineering` | Open Source Maintainer | `engineering-open-source-maintainer` | r1 |
| `engineering` | PowerShell Automation Engineer | `engineering-powershell-automation-engineer` | r2 |
| `engineering` | Web Scraping & Automation Engineer | `engineering-web-scraping-automation-engineer` | r1 |
| `engineering` | WeCom Integration Developer | `engineering-wecom-integration-developer` | r1 |
| `engineering` | Xinchuang Migration Specialist | `engineering-xinchuang-migration-specialist` | r1 |
| `hr` | Job Search Coach | `hr-job-search-coach` | r2 |
| `legal` | China Legal Research Assistant | `legal-china-legal-research-assistant` | r2 |
| `legal` | Intellectual Property Strategist | `legal-intellectual-property-strategist` | r2 |
| `legal` | Listed Company Disclosure Advisor | `legal-listed-company-disclosure-advisor` | r2 |
| `legal` | China Software Copyright Specialist | `legal-software-copyright-specialist` | r1 |
| `marketing` | Ad Compliance Reviewer | `marketing-ad-compliance-reviewer` | r2 |
| `marketing` | AI Text Naturalizer | `marketing-ai-text-naturalizer` | r2 |
| `marketing` | AI Video Script Director | `marketing-ai-video-script-director` | r2 |
| `marketing` | Editorial Quality Editor | `marketing-editorial-quality-editor` | r2 |
| `marketing` | Landing Page Copywriter | `marketing-landing-page-copywriter` | r2 |
| `marketing` | Whitepaper Architect | `marketing-whitepaper-architect` | r2 |
| `product` | Startup Idea Validator | `product-idea-validator` | r2 |
| `research` | Academic Writing Coach | `research-academic-writing-coach` | r2 |
| `research` | Causal Inference Analyst | `research-causal-inference-analyst` | r2 |
| `research` | Peer Review Simulator | `research-peer-review-simulator` | r2 |
| `security` | Malware Analyst | `security-malware-analyst` | r2 |
| `specialized` | Brazil Market Entry Advisor | `specialized-brazil-market-entry-advisor` | r2 |
| `specialized` | Claim Verification Auditor | `specialized-claim-verification-auditor` | r1 |
| `specialized` | Egypt Market Entry Advisor | `specialized-egypt-market-entry-advisor` | r2 |
| `specialized` | Indonesia Market Entry Advisor | `specialized-indonesia-market-entry-advisor` | r2 |
| `specialized` | Malaysia Market Entry Advisor | `specialized-malaysia-market-entry-advisor` | r2 |
| `specialized` | Personal Knowledge Architect | `specialized-personal-knowledge-architect` | r2 |

</details>

**What this does not prove:** it does not prove that all 367 experts perform well on real tasks. Content, boundaries, and formatting were audited statically; per-expert task quality in a live Antigravity session remains unmeasured.

## Verification

```bash
npm test          # 94 tests: catalog, providers, runner, teams, MCP, sidecar, skill budget, review doc, red-line guard, expert guide
npm run docs:review   # regenerate docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md
npm run docs:rationale   # regenerate docs/REWRITE-RATIONALE.md from the ledgers
```

The doc test (m8) reads the generated v3 document, so a prompt change that breaks export or coverage fails the suite.

## Roadmap

**Done** (details in [`CHANGELOG.md`](./CHANGELOG.md)):

- Added 26 experts (legal 3, marketing 6, design 3, product 1, research 3, HR 1, engineering 3, security 1, specialized 5) and injected structural checklists into 4 existing experts (content creator, Xiaohongshu operator, frontend developer, meeting-notes specialist), for 367 in total. The first round's 12 additions and 3 merged duplicate groups remain in the ledger. The old slugs `marketing-xiaohongshu-specialist`, `marketing-bilibili-strategist`, and `marketing-wechat-official-account` are removed — use the corresponding keeper slugs (`marketing-xiaohongshu-operator`, `marketing-bilibili-content-strategist`, `marketing-wechat-operator`).
- The two China network roles now split by scope: `engineering-china-network-engineer` owns architecture and selection; `engineering-network-engineer-china` owns configuration and troubleshooting. `specialized/prompt-engineer` is now displayed as “Conversation & Prompt Tuner” with the slug unchanged.
- A contributor guide for new experts → [`docs/CREATE_YOUR_EXPERT.md`](docs/CREATE_YOUR_EXPERT.md), with a real produced artefact ([GitHub monthly trending HTML](docs/examples/github-trending-demo.html)).
- Real calls against external providers now run (the “AI Data Repair Engineer” bound to `glm-5.3`). The one expert that has run on real tasks is the custom GitHub Trending Officer, once for the daily list and once for the monthly list.

**Next**:

- A second audit axis (“does an expert's acceptance step rely on a host capability it never says how to verify?”) covering the frontend / testing / GIS / visualization clusters.
- Promote the taste rules into a second shipped skill, drawn from the Trending Officer's two real runs.
- Run the built-in experts on real tasks one by one: the task quality of all 367 prompts is still unmeasured.

## License & acknowledgments

Licensed under the [Apache License 2.0](./LICENSE). See [NOTICE](./NOTICE) for attribution.

- Interface and workbench lineage: **[MichengAI/dsh-agency-agents](https://github.com/MichengAI/dsh-agency-agents)** (Apache-2.0).
- Persona snapshots under `assets/agency-agents/` and `assets/agency-agents-zh/`: **[msitarzewski/agency-agents](https://github.com/msitarzewski/agency-agents)** (MIT).
- README layout follows the **[beautify-github-readme](https://github.com/oil-oil/beautify-github-readme)** method: project-native SVG hero and section bands, real content in Markdown, no rasterized screenshots, no invented metrics.
