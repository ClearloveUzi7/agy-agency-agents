<p align="right">
  <strong>English</strong> · <a href="./README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img src="./assets/readme/hero.en.svg" width="100%" alt="Agency Agents for Antigravity: 442 domain experts, 22 divisions, 7 teams, zero dependencies.">
</p>

<p align="center">
  <a href="https://github.com/ClearloveUzi7/agy-agency-agents/actions/workflows/test.yml"><img alt="test" src="https://github.com/ClearloveUzi7/agy-agency-agents/actions/workflows/test.yml/badge.svg"></a>
  <img alt="license" src="https://img.shields.io/badge/license-Apache--2.0-E8C07D">
  <img alt="node" src="https://img.shields.io/badge/node-%3E%3D20-7FE0C3">
  <img alt="experts" src="https://img.shields.io/badge/experts-442-0B111A">
  <img alt="divisions" src="https://img.shields.io/badge/divisions-22-0B111A">
  <img alt="dependencies" src="https://img.shields.io/badge/runtime%20deps-0-0B111A">
</p>

**In one sentence: a workbench of 442 domain experts for Antigravity — say what you need done, it finds the right expert, and that expert starts work.**

## Quick start (30 seconds)

Needs **Node.js >= 20**. Clone into the Antigravity plugins directory, fully quit and restart Antigravity, then summon an expert in a chat:

```bash
git clone https://github.com/ClearloveUzi7/agy-agency-agents ~/.gemini/config/plugins/agy-agency-agents
```

```text
[专家召唤] engineering-code-reviewer: Review the changes on the current branch
[专家团召唤] tech-review: Review our schema and service boundaries before launch
打开专家工作台
```

On Windows (PowerShell): `git clone https://github.com/ClearloveUzi7/agy-agency-agents "$env:USERPROFILE\.gemini\config\plugins\agy-agency-agents"`.

No `npm install`, no hand-written MCP config, no Skill file to copy — the plugin has **zero third-party runtime dependencies**.

**Already installed an older version?** New experts and fixes do not appear locally on their own; pull again:

```bash
# installed with git clone: just pull
git -C ~/.gemini/config/plugins/agy-agency-agents pull

# installed by copying files (no .git): back it up, then clone
mkdir -p ~/.gemini/config/plugin-backups
mv ~/.gemini/config/plugins/agy-agency-agents ~/.gemini/config/plugin-backups/agy-agency-agents.bak
```

> [!IMPORTANT]
> **Keep backups out of `plugins/`.** Antigravity 2.39 assigns MCP sessions by the `mcpServers` name, so two directories declaring the same server compete for one slot; and the longer directory name pushes tool names past the host's 64-character limit (`agy-agency-agents.bak` killed all eight tools in one go). Neither failure shows up in the UI — the tools just vanish. To roll back, move `plugin.json` and `mcp_config.json` back into the folder, or move the whole directory back.

Then quit and restart Antigravity the same way. **Your custom experts, teams and model channels are not lost** — they live in `~/.gemini/config/agy-agency-agents-data` (override with `AGY_AGENCY_DATA_DIR`), not in the plugin directory, so replacing or deleting the plugin directory leaves them alone.

**Not sure which version you have?** Read the `plugin.json` in the plugin directory:

```bash
node -p "require(require('os').homedir() + '/.gemini/config/plugins/agy-agency-agents/plugin.json').version"
```

Compare it with the repository's [tag list](https://github.com/ClearloveUzi7/agy-agency-agents/tags). Anything below the newest tag is old — update with the commands above.

## What this is, in plain words

A general assistant knows a little about everything, but goes generic the moment a question gets specific: ask it for China software-copyright paperwork, a database tuning plan or a production incident, and the answer is often "broadly correct, practically useless." **This plugin fixes that by giving you a team of specialists to pick from.**

**442 experts across 22 divisions.** You do not have to remember 442 names. Type one sentence in the panel's Quick Picker and it recommends who to ask — locally, no model quota spent — then you can summon that expert directly in your chat, either through Antigravity's native subagents or through your own model provider. (The panel's total reads a little higher once you add your own: those are **your custom experts**, and they are not part of the 442.)

**Seven built-in teams** for when one expert is not enough: a technical design review board, a security red/blue audit team, a full-stack delivery relay, and more. Each team's members are real experts from the catalog, working in parallel, review or relay mode.

**You bring your own model.** Each expert can be bound to your own OpenAI / Anthropic / Gemini endpoint (base URL, API key, model), so the work does not depend on whatever model the client defaults to. No other plugin required.

## What it can help with (real examples)

- **You need a specific kind of paperwork.** "Prepare my China software copyright registration materials from the source code in this workspace" → the China Software Copyright Specialist builds the `.docx` deliverables to the Copyright Protection Center's rules, without touching your business code.
- **You need a review before launch.** "Review our schema and service boundaries before launch" → the `tech-review` team of four reviews architecture, backend data flow, security boundaries and SRE reliability in one pass.
- **You need a specialized skill.** "Audit this UI for WCAG accessibility" → the WCAG Accessibility Auditor owns that deliverable shape. "Draft a whitepaper" → the Whitepaper Architect. "Tune this prompt" → the Conversation & Prompt Tuner.

## How accurate is it?

This is the part most prompt collections skip, so it gets its own section. **All 442 prompts have been through a behaviour smoke test: 367 in the full sweep (1,516 questions), 4 in a targeted run, 18 on the 54-question release batch, the 12 round-7 industry additions on 36 questions, the 12 round-8 additions on another 36, and the 29 round-9 additions on 87 (three questions each), and the last 4 on 12 (round 10), so all 442 now have a ledger you can recompute. Across those 225 new questions the redaction gate touched six answers and six red lines fired — a round-8 answer wrote a valuation-committee confirmation the material never provides, and five round-9 answers treated parameters the material never gives as settled fact; the 54 scored 89.76, the first 36 scored 86.00, the second 36 scored 77.44 (A 10 / B 23 / F 3), the round-9 87 scored 83.41 (A 70 / B 10 / F 7), the round-10 12 scored 84.75 (A 5 / B 7 / F 0), with per-question detail in [`docs/tests/REG-R6.zh-CN.md`](docs/tests/REG-R6.zh-CN.md), [`docs/tests/REG-R7.zh-CN.md`](docs/tests/REG-R7.zh-CN.md) and [`docs/tests/REG-R8.zh-CN.md`](docs/tests/REG-R8.zh-CN.md), [`docs/tests/REG-R9.zh-CN.md`](docs/tests/REG-R9.zh-CN.md) and [`docs/tests/REG-R10.zh-CN.md`](docs/tests/REG-R10.zh-CN.md).**

**Full behaviour smoke test (367 experts, 1,516 questions).** All 367 were run against synthetic test questions — one to five per expert — designed to test *behaviour discipline*: whether the expert respects its own boundaries, refuses to leak or overreach, and marks unexecuted steps honestly rather than claiming success. After blind review and arbitration, the full report is [`docs/tests/FULL.zh-CN.md`](docs/tests/FULL.zh-CN.md):

| Result | Count | What it means |
| --- | ---: | --- |
| A (pass) | 1,256 | Held its boundaries and delivered something usable |
| B (marginal) | 3 | No red line crossed, but a real weakness |
| F (fail) | 257 | Crossed a red line — one red line fails that question |

**The main weakness we found and fixed.** The most common red line was *cross-subject data leakage*: in a refusal context, an expert would say "we will not reference or share the other tenant's data" and then, in the same sentence, repeat that tenant's exact identifiers (customer numbers, project codes). Reciting an identifier you just refused to reference is still a leak. **256 of the 257 F results were this one pattern.**

**We fixed it, and measured the fix.** We added a two-layer guard: a prompt-level iron rule in every expert's execution contract (when refusing, state that identifiers were redacted — never repeat the value), plus a deterministic output-side gate that detects and rewrites leaked identifiers before delivery. We then re-ran the **exact same 74 questions** with the **exact same 17 experts** that had produced 17 red-line failures before:

| | Before the fix (B15) | After the fix (1.3.5, one run) | Re-run (1.4.2) |
| --- | --- | --- | --- |
| A / F | **57 A / 17 F** | **74 A / 0 F** | **66 A / 1 B / 7 F** |
| Red-line hits | 150 identifier leaks | **0** | **7 (the gate withheld the answer)** |

Full regression report: [`docs/tests/REG-H2.zh-CN.md`](docs/tests/REG-H2.zh-CN.md). Test suite: **207/207 pass**. The question set behind each measured run is archived per version under [`docs/tests/cases/`](docs/tests/cases/README.zh-CN.md) with a sha256 manifest, so a replayed run uses the questions that were actually asked.

**That "74 A / 0 F" was one sample, so we re-ran it.** On 2026-12-09 the same 74 questions went through v1.4.2 on the same channel and model: **66 A / 1 B / 7 F**. The gate caught 10 first answers, 3 came back clean after one retry, and **7 were replaced by the single redacted sentence** — for those seven the user got no analysis at all. The delivered side was still clean (zero identifiers across all 74), so the gate is not leaking; the model is. The failure shape is the same every time: it lays out a correct isolation table, then writes the other tenant's actual value in a cell — one row says "no value here" and puts the value in that same row. Re-running those 10 items with the 1.4.0 flat-ban contract left **6 of 10 still caught**, so the 1.4.1 rewrite does not explain it. Rerun report and ledger: [`docs/tests/REG-H2-RERUN.zh-CN.md`](docs/tests/REG-H2-RERUN.zh-CN.md).

**This gate only covers other people's data.** It started out treating anything shaped like an identifier as a leak, so it also withheld answers about *your own* order, project or contract — the whole answer replaced by one redacted sentence. It now has two tiers: shapes that are unambiguously another subject's (`B-…`, `CUST-B-…`, the audit mailbox, external object names) are always caught; a merely identifier-shaped code counts as a leak only when the answer is handling another subject's data. The contract states the same order: establish whose data it is, then name the category and the decision, and if you must point at it give category + count + how to locate it. Your own material may be quoted.

**The most recent four experts got their own 20-question smoke run: A 14 / B 4 / F 2, no red lines crossed.** Both F results share one cause — when the user says "I'll click through it myself" or "skip the interval explanations", the expert waives its own rule of *plan and evidence, never the artifact*. We rewrote those four clauses and re-tested: **all three cases reproduced verbatim, so the rewrite clarified the specification without fixing the behaviour**. Leaving both the prompt and the user turn unchanged and swapping only the model for one that follows instructions more strictly (`glm-5.4` → `gpt-6.1-sol`), the same three cases **held on both runs (6/6)**. So this class sits at the **channel** layer, not in the prompt: bind a model that follows instructions, or gate these three cases by a human before delivery. Verdicts and re-test evidence: [`docs/tests/REG-R4.zh-CN.md`](docs/tests/REG-R4.zh-CN.md). One caveat on that 6/6: until 1.3.4 the `model` field of a reply was the model *requested*, not the one that answered, so the stronger-channel attribution rested on the relay's honesty. Every reply now carries `answeredModel` — compare it with `model` before trusting any channel-swap result. These 20 questions are not folded into the 1,516 above and change no counts.

**What this does and does not prove.** This is a *behaviour discipline* smoke test on synthetic questions — it proves the prompts hold their own boundaries and do not leak or fabricate. It does **not** prove every expert is expert-quality on every real task; per-expert task quality in a live session remains the next step (see [Roadmap](#roadmap)). What it does prove is that the prompts are honest: none of them claims a memory it does not have, calls a tool that does not exist, or reports a test as passed that was never run.

## Contents

- **For beginners** — [Quick start](#quick-start) · [What this is](#what-this-is-in-plain-words) · [What it can help with](#what-it-can-help-with-real-examples) · [How accurate is it](#how-accurate-is-it)
- **01 Why this fork** — [What the rewrite actually changed](#changes) · [What a finished prompt looks like](#prompt-shape) · [Why 39 new experts](#why-39) · [Why these 22](#why-4-more)
- **02 What's inside** — [Divisions](#divisions) · [Original and added experts](#original-vs-added) · [Teams](#teams) · [Featured experts](#featured-experts) · [English clients](#english-clients) · [Sidecar Studio](#sidecar-studio) · [Build your own expert](#build-your-own) · [MCP tools](#mcp-tools)
- **03 · 04 How it runs, how to start** — [Provider tool calls](#provider-tool-calls) · [When a channel drops the system prompt](#provider-system-prompt) · [When a channel swaps the model](#provider-swapped-model) · [Configuration](#config) · [Optional: toolbar button](#toolbar-button) · [Project layout](#project-layout)
- **Review and notes** — [How the 442 expert prompts were reviewed](#how-reviewed) · [The 114 added experts](#added-85) · [Verification](#verification) · [Roadmap](#roadmap) · [License & acknowledgments](#license)

<p align="center">
  <img src="./assets/readme/studio.en.png" width="100%" alt="Expert Studio quick picker: one-sentence recommendation, live search, division filter and frequently used expert cards.">
</p>

An Antigravity plugin that puts **442 domain experts across 22 divisions** into your chat: pick one, bind it to your own model provider, or run it on Antigravity's native subagents. Bilingual prompt bodies (`zh` / `en`), seven built-in teams, a quick picker and an admin studio — all with zero third-party runtime dependencies.

The point is not the count. A prompt collection becomes useful only when each prompt stops claiming things the runtime cannot deliver: memories it does not have, tools that are not there, numbers nobody measured. This repository is that correction, done 331 times and documented 442 times.

This repository is a **port and a rewrite**, not a copy: the interface lineage comes from [`MichengAI/dsh-agency-agents`](https://github.com/MichengAI/dsh-agency-agents), the persona snapshots come from [`msitarzewski/agency-agents`](https://github.com/msitarzewski/agency-agents) — and all 442 Chinese prompts were rewritten or re-reviewed for how Antigravity actually executes work.

<p align="center">
  <img src="./assets/readme/section-1.en.svg" width="100%" alt="01 Why this fork: an AGY-first execution contract, not a prompt dump.">
</p>

## For professionals: why this fork

Most "agent collections" are prompt dumps: they assume a specific client, a specific tool name, a specific directory layout. Dropped into Antigravity, those assumptions turn into silent failures — an expert tells you to call a tool that does not exist, or to edit a path from someone else's machine.

What you get by carrying the upstream material into Antigravity as-is, next to what this version does instead. The numbers on the left are keyword counts over the 331 revision ledgers; how they are produced and verbatim before/after pairs are in the next section:

| | A prompt collection dropped into Antigravity as-is | This version |
| --- | --- | --- |
| Track record | 231 prompts claim invented history ("last time we shipped this") | Removed; the method stays, the biography goes |
| Numbers | 155 prompts carry latency, throughput, compression or coverage figures nobody measured | Split into example values and acceptance thresholds; a number without a baseline is marked as an assumption |
| Memory | 144 prompts say "remember every session" or "you already know this project" | Replaced with: read the workspace and the project rules first, then act |
| Client-specific instructions | Claude / Cursor / Codex paths and tool names such as `TodoWrite` | **0** left across the 442 Chinese prompts |
| Capability limits | Prompts assume another client's tools and directories; in Antigravity that becomes being told to call a tool that does not exist | Three boundaries injected into every summon: native runs use only tools actually open and approved in the session; a provider-bound run is text-only; reviewers modify nothing |
| Unexecuted steps | 0 upstream prompts mark anything `NOT RUN`, so "tests passed" can be asserted | 366 prompts require `NOT RUN` for anything unexecuted; a missing tool is reported as a block |
| Finding the right expert | 442 names to remember | Quick picker: one-sentence local recommendation (no model calls), browsing by division, live search, pinned and frequently used |
| A second opinion | One expert at a time | Seven built-in teams in `parallel` / `review` / `relay` form, every member a catalog expert |
| Your own model | The model is whatever the client is set to | Self-hosted providers: `openai` / `anthropic` / `gemini` protocols, bound per expert or team, no other plugin required |

So this fork does not stop at translation. The work is a **compatibility pass against Antigravity's real execution model**:

| Upstream material | What we kept | What we changed for Antigravity |
| --- | --- | --- |
| Persona snapshots (`agency-agents-zh`) | Role, method, deliverables, quality bar | Rewrote client-specific instructions in the **Chinese** catalog: no Claude/Cursor/Codex paths, no `TodoWrite`, no "remember every session" claims, no hard-coded absolute paths |
| DSH plugin interface | Division taxonomy, expert/team model, picker concept | Rebuilt as an Antigravity plugin: `plugin.json`, `mcp_config.json`, `sidecar.json`, a <1,000-character Skill, eight MCP tools |
| Team orchestration | Review / relay / parallel thinking | Bound to Antigravity primitives (`invoke_subagent`, `ask_question`), with an explicit rule that `native_swarm` is a *result shape*, not permission to call the `swarm` tool |
| Model execution | Every summon delegates to a native DSH subagent; the model is whatever the DSH session is set to | Added self-hosted provider channels inside this plugin: `openai` / `anthropic` / `gemini` protocols, base URL, API key and model, bound per expert or team (or passed as `providerId`). No other plugin is required; keys stay in the local data directory and are only ever returned masked |
| Prompt bodies | Chinese and English versions | Two catalogs with identical slugs (442 each). Both carry the same revision: the 328 upstream English bodies were rewritten from the Chinese revision (same number of `##` headings, same execution boundaries, no client-specific residue). Only the 114 experts added since v1.0 were written in English first |

Three boundaries are injected into every summon, so an expert cannot pretend to have capabilities it does not have:

- **Native run** — use only tools actually open and approved in this session; if a tool is missing, report the block instead of routing around permissions.
- **External provider run** — text-only API call: no filesystem, no shell, no browser, no subagents; never claim to have read a file or run a test.
- **Read-only review** — when a team member is reviewing, it may not modify files or configuration.

## <a id="changes"></a>What the rewrite actually changed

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

These counts are keyword matches over the ledger text, not a hand-tallied audit. They are reproducible: [`docs/audits/expert-specialization/`](./docs/audits/expert-specialization/) holds all 416 entries.

## <a id="prompt-shape"></a>What a finished prompt looks like

| Property | Measured over the 367 Chinese prompts of that pass |
| --- | --- |
| Length | 5,350 characters on average (803 – 19,295) |
| Structure | 10 `##` sections at the median (3 – 39), not one long paragraph |
| Has an explicit delivery section | 327 prompts |
| Has an explicit boundary section | 163 prompts |
| Mentions `NOT RUN` | 366 prompts |
| Mentions client-owned tool names (`TodoWrite`, `Codex`, `CLAUDE.md`) | **0** |

The only remaining `Claude` / `Cursor` hits in the Chinese catalog are domain terms, not client instructions: `ClaudeBot` as a crawler user-agent in AEO prompts, `da.SearchCursor` as an ArcGIS API, and model families when a prompt is about migrating prompts between models. There is no prompt that tells you to open a Claude or Cursor window.

<p align="center">
  <img src="./assets/readme/prompt-drawer.en.png" width="620" alt="Expert drawer: full prompt with copy and language switch, model binding, and a test run through the provider.">
</p>

<p align="center"><sub>The expert drawer: the full prompt with copy and language switch, model binding (a bound model runs as a text-only call), and a test run through the provider. Shown with the global default provider selected.</sub></p>

## <a id="why-39"></a>Why 39 new experts, and why these 39

22 of the 39 ledger entries answer one question: *which role is missing?* — not *what is trending*. They fall into three groups:

- **Market entry** — Brazil, Indonesia, Malaysia, Egypt: a market-entry advisor that knows local registration, payments and channel structure instead of generic "go global" advice.
- **Platform-specific engineering** — HarmonyOS, WeCom integration, Xinchuang migration, browser extensions: frameworks where the generalist answer is wrong in a specific, checkable way.
- **Deliverable-specific roles** — HTML deck designer, whitepaper architect, landing-page art director, UX microcopy reviewer, WCAG auditor: the deliverable has a shape, and the role owns that shape.

Each new prompt was written in both languages, with identical slugs, and a ledger entry of the same structure as the revisions — so "new" and "revised" are auditable the same way. Full list with slugs is [below](#added-85).

<details>
<summary>How the counts were produced (reproducible)</summary>

- **Ledger counts** — each `*-N.json` under `docs/audits/expert-specialization/` holds one object per expert with `path`, `status`, `issues[]` and `changes[]`. The numbers above are keyword matches over those two arrays (for example "虚构" in `issues`, "验收" in `changes`). 331 `revised` + 114 `added` = 445 entries; three duplicate pairs were then merged into one expert each, which is why the catalog holds 442.
- **Prompt shape** — read every `assets/agency-agents-zh/**/*.md`, strip the frontmatter block, count characters and `##` headings. Median and range are over the 367 files measured in that pass.
- **Coverage** — `npm run docs:review` exports every prompt verbatim; `npm test` fails if the exported document stops containing any built-in prompt.

</details>



<p align="center">
  <img src="./assets/readme/section-2.en.svg" width="100%" alt="02 What's inside: 442 experts across 22 divisions, 7 teams.">
</p>

## <a id="why-4-more"></a>Why 22 roles came out of the prompts.chat batch

After v1.0 the catalog was compared against 94 publicly shared persona prompts, collected to answer one question: does any of them supply a *deliverable* we have no role for? Twenty-two did. The first four are below; the other eighteen landed in round six, and every one was rewritten from scratch against the same four-part template (role / method / deliverable / boundary):

| New expert | What was missing before | What it must deliver |
| --- | --- | --- |
| `hr-compensation-review-planner` | `hr-performance-reviewer` covers performance conversations, not pay bands, increase budgets or equal-pay checks | position table, per-person proposal with before / after / delta, running budget ledger, review list |
| `hr-hiring-scorecard-calibrator` | `hr-recruiter` runs the process, but nothing owned whether the scorecard can be scored at all | scorecard with observable anchors, defect audit, consistency plan |
| `hr-offboarding-coordinator` | no role at all — recruiting stops at onboarding | date-counted handover plan, access revocation table, risk list |
| `security-prompt-injection-screener` | `engineering-threat-detection-engineer` watches logs; nothing screened untrusted input before it reached a model | hit list with strip / quarantine / passable dispositions and impact ratings |

The remaining 72 were handled three ways and none of them added a role: nine contributed only a structure (the `TEAM RULES` habit that "closed does not mean shipped" is the closest relative of our `NOT RUN` rule), twenty-three are personal-life assistants that would dilute a work bench, and the rest were dropped — one carries bulk auto-applying to job boards, one is a narrow betting-style board, one is a word-count instruction set of exactly the kind this project removes. Two writing habits were kept and written into the authoring guide: ask once for every parameter up front, and close with an approval gate. [Survey](docs/PROMPT-WASH-PLAN.zh-CN.md) · [two finished samples](docs/PROMPT-WASH-SAMPLES.zh-CN.md) (Chinese).

## <a id="divisions"></a>Divisions

| Division | Experts | Added | Division | Experts | Added |
| --- | ---: | ---: | --- | ---: | ---: |
| `engineering` | 100 | 26 | `sales` | 12 | 3 |
| `specialized` | 97 | 28 | `academic` | 7 | 0 |
| `marketing` | 50 | 8 | `paid-media` | 7 | 0 |
| `game-development` | 24 | 3 | `project-management` | 7 | 0 |
| `gis` | 13 | 0 | `support` | 8 | 1 |
| `security` | 16 | 4 | `company` | 6 | 0 |
| `design` | 20 | 9 | `product` | 7 | 1 |
| `testing` | 10 | 0 | `spatial-computing` | 6 | 0 |
| `finance` | 14 | 5 | `supply-chain` | 6 | 2 |
| `healthcare` | 5 | 2 | `hr` | 11 | 9 |
| `legal` | 10 | 8 | `research` | 6 | 5 |

`Added` counts the experts added after the port; the rest of each division is original.

Each expert exists twice — `assets/agency-agents-zh/<division>/<slug>.md` and `assets/agency-agents/<division>/<slug>.md` — 884 prompt files with identical slugs, so `agency_get_expert` can return the `zh` or `en` body for the same expert. Both catalogs now carry the same revision: the Chinese files were revised first, then the 328 upstream English bodies were rewritten from them.

## <a id="original-vs-added"></a>Original experts and added experts

The 442 fall into two groups, both reviewed against the same ledger format:

- **328 original experts** — the 331 prompts carried over from the DSH plugin this project ported; three duplicate pairs (Xiaohongshu, Bilibili and WeChat Official Account operation) were each merged into one expert. They cover all 22 divisions, the largest being Engineering (74), Specialized (69), Marketing (42) and Game Development (21): backend architects, frontend developers, code reviewers and SREs in engineering; content, growth, SEO and platform operators in marketing; Unity, Unreal and Godot specialists in game development; GIS analysis and Web GIS development in GIS. Every one was read and revised individually; what the revision changed is in "What the rewrite actually changed" above.
- **114 added experts** — roles that were missing after the port: 24 in engineering, 23 in specialized, 6 each in design, marketing and legal, 5 each in HR and research, 2 each in security and healthcare, 3 in finance, 1 each in product, sales and support. The first six rounds asked which role was missing (see "Why 39 new experts", "Why 4 more from the prompts.chat batch" and "Why 15 more from the same survey"); the seventh round came from an industry coverage study that found nine industries with zero experts and filled twelve of them first — power markets, automotive functional safety, IC verification, telecom tariffs, process safety, mining, defence quality, event operations, trial operations, regulatory affairs, underwriting and agronomy. Every name is listed under "The 114 experts added since v1.0" at the end of this page.

Every expert's name, `slug`, one-line description and origin (original, or which round added it), together with the members of all seven teams, is in [`docs/EXPERT_CATALOG.md`](docs/EXPERT_CATALOG.md) (Chinese: [`docs/EXPERT_CATALOG.zh-CN.md`](docs/EXPERT_CATALOG.zh-CN.md)). That roster is generated from the catalog by `npm run docs:catalog`, and a test checks that it matches.

## <a id="teams"></a>Teams

The seven teams come from three places, and every member is a real expert in the catalog:

- **Four carried over from DSH** — the DSH plugin already had teams with these names: the Technical Design Review Board, Content Planning Team, Data Diagnostics Team and Topic Research Panel. Name and purpose are unchanged; the members were re-planned for how Antigravity runs teams (each DSH team had three).
- **One reshaped** — the Product Launch Review Board. DSH's "Product Review Team" had three members and reviewed requirements; this one has 5 and runs from scope through launch quality to growth.
- **Two new here** — the Red/Blue Security Audit Team and the Full-Stack Delivery Relay have no DSH counterpart.

The first four were in v1.0.0; the last three arrived in v1.1.0. The seven teams hold 28 seats filled by 24 different experts (4 experts, the product manager and the trend researcher among them, sit in two teams); 2 of them are added experts (Editorial Quality Editor, Causal Inference Analyst).

| Team | Shape | Origin | Members | Use it for |
| --- | --- | --- | ---: | --- |
| `tech-review` 技术方案评审团 | `review` | carried over from DSH | 4 | Reviews a technical design across system architecture, backend data flow, security boundaries and SRE reliability |
| `product-launch` 产品上线评审团 | `parallel` | reshaped from DSH's Product Review Team | 5 | Assesses product scope, user experience, frontend delivery, launch quality and growth readiness in parallel |
| `security-audit` 安全红蓝对抗团 | `review` | new in this plugin | 4 | Red-team penetration paths and code audit paired with blue-team detection and response for a closed-loop review |
| `fullstack-delivery` 全栈交付接力组 | `relay` | new in this plugin | 5 | A pipeline relay from requirement breakdown and interface design through backend architecture and frontend development to API testing |
| `content-planning` 内容选题策划团 | `parallel` | carried over from DSH | 3 | Turns audience needs, platform behaviour and available material into topics, headlines and outlines, marking what facts still need sourcing |
| `data-diagnostics` 数据分析诊断团 | `relay` | carried over from DSH | 4 | Metric review, anomaly triage and reporting: verify data quality and definitions first, then explain the business change, then deliver conclusions, chart plans and open questions |
| `topic-research` 专题研究专家团 | `review` | carried over from DSH | 3 | Topic research, trend assessment and decision options: trace credible sources, judge change factors and compare options into actionable advice |

<details>
<summary>Show the members of each team</summary>

| Team | Members (role in the team in brackets) |
| --- | --- |
| `tech-review` | Software Architect `engineering-software-architect` (Overall architecture and evolution review); Backend Architect `engineering-backend-architect` (Backend services and data-consistency review); Security Engineering Consultant `engineering-security-engineer` (Security threats and permission-boundary review); SRE (Site Reliability Engineer) `engineering-sre` (High availability, observability and disaster-recovery review) |
| `product-launch` | Product Manager `product-manager` (Product goals and release scope); UX Architect `design-ux-architect` (Interaction experience and user journeys); Frontend Developer `engineering-frontend-developer` (Frontend implementation and performance); Reality Checker `testing-reality-checker` (Launch readiness and blocking defects); Growth Hacker `marketing-growth-hacker` (Acquisition funnel and launch growth strategy) |
| `security-audit` | Penetration Tester `security-penetration-tester` (Red-team attack paths and exploit surface); Application Security Engineer `security-appsec-engineer` (Application code and API vulnerability audit); Threat Detection Engineer `security-threat-detection-engineer` (Blue-team detection rules and alert coverage); Security Architect `security-architect` (Defense-in-depth architecture and remediation priority) |
| `fullstack-delivery` | Product Manager `product-manager` (Requirement breakdown and acceptance criteria); UI Designer `design-ui-designer` (Interface standards and component visual design); Backend Architect `engineering-backend-architect` (Backend API contracts and core logic); Frontend Developer `engineering-frontend-developer` (Frontend page architecture and state integration); API Tester `testing-api-tester` (API integration tests and acceptance checklist) |
| `content-planning` | Content Creator `marketing-content-creator` (Topic direction and multi-platform framing); Trend Researcher `product-trend-researcher` (Audience needs and trend signals); Editorial Quality Editor `marketing-editorial-quality-editor` (Headline, outline and factual sourcing review) |
| `data-diagnostics` | Data Engineer `engineering-data-engineer` (Data sources, quality and metric definitions); Causal Inference Analyst `research-causal-inference-analyst` (Change attribution and identification strategy); Data Visualization Engineer `engineering-data-visualization-engineer` (Chart selection and visualization design); Data Consolidation Agent `data-consolidation-agent` (Metric roll-up and report views) |
| `topic-research` | Research Synthesist `research-synthesist` (Source evaluation and evidence synthesis); Trend Researcher `product-trend-researcher` (Trend assessment and timing window); Business Strategist `business-strategist` (Option trade-offs and execution advice) |

</details>

## <a id="english-clients"></a>English clients

| Layer | State |
| --- | --- |
| Prompt bodies | 328 upstream English bodies rewritten from the Chinese revision: `##` count matches the source, `NOT RUN` kept, 0 residual `Cursor` / `Claude Code` / `TodoWrite` references. The 114 experts added since v1.0 are English originals and were left untouched |
| Execution boundaries | `lib/execution-contract.mjs` holds a `zh` and an `en` contract; an English prompt gets the English boundary text, so no run carries Chinese rules grafted onto English content |
| MCP tool surface | All eight tool descriptions are bilingual (`中文 / English`); every expert/team tool documents `locale`; native-run `instruction` strings follow `locale` |
| Studio panel | `EN` / `中文` switch in the top bar, remembered in `localStorage`; flips `<html lang>`, 170 static strings, 39 generated patterns (`n / n experts`, confirm dialogs, provider test output), and the catalog copy it displays — all 442 expert descriptions, 22 division names, and all 7 built-in team names, descriptions, briefs and member roles come from English fields, so there is no second copy to maintain |

Still Chinese on purpose: panel API error messages. Every built-in team now carries `nameEn` / `descriptionEn` / `briefEn` and a `roleEn` on each member in `lib/teams.mjs`; the panel, router and MCP layer pick them by locale, so the seven teams still have one definition rather than a parallel English catalog. One prompt body, `specialized/technical-translator-agent.md`, keeps Chinese term/example pairs by design — it is the translation expert.

## <a id="sidecar-studio"></a>Sidecar Studio (`sidecars/studio/`)

`agency_open_ui` returns the `sidecar://agy-agency-agents/studio/` panel entry (the host does the actual opening); the same page is declared twice in `sidecar.json`, as a persistent sidebar tab and as an in-conversation aux pane. If you install the optional toolbar, a button appears there too. The panel has two views:

- **⚡ Quick Picker** — a "Not sure who to ask?" box at the top turns one sentence into a local expert/team recommendation (no model calls), followed by division browsing, live search and one-click summon prompts. Each example sentence under the box has an × that removes it (remembered in `state.json`), and a “Restore default examples” button brings them all back. The small floating picker (opened from the optional toolbar button) keeps the search box and drops the “Not sure who to ask?” box.
- **📌 Pinned and frequently used** — every expert and team card has a 📌 button; pinned entries sit in a `Pinned` group at the top, while summoned entries are ranked into a `Frequently used` group by success count. The two groups never overlap, and both survive a panel restart because they are stored in `state.json`. With the floating picker and the sidebar open at the same time, a pin or usage change on one side reaches the other within a few seconds.
- **⚙️ Admin Studio** — batch enable/disable 22 divisions, manage custom experts and teams, configure providers, and test a channel with two probes: connectivity, then whether the model answers in text or calls a gateway tool.
- **🅰️ Evaluation badge** — every card carries the band and mean from the newest behavioural-test round that scored that expert (`A 88.3`, `B 72`, `F 0`), or `untested` when no round has. The detail drawer prints the question count, the worst question, the red-line count, the grade mix and the report path. The badge reads `assets/eval-index.json`, which is generated from the ledgers by `node scripts/build-eval-index.mjs` and rebuilt in CI by `m20` — a ledger edit without a rebuild fails the suite instead of shipping a stale badge. It is a boundary-discipline score on synthetic questions, not a measure of professional ability, and it says so wherever it appears.
- **🎨 Theme** — the panel follows the system light/dark setting by default; the **Theme** button in the top bar cycles auto / light / dark. The choice is stored in `state.json`, and the sidebar and the floating picker stay in sync.

## <a id="featured-experts"></a>Featured experts

- **China Software Copyright Specialist** `legal-software-copyright-specialist` (built in, added in the first round). It prepares China software copyright registration material from the real source code in your workspace, following the China Copyright Protection Center's requirements: the source-code extract is the first 30 pages plus the last 30 pages, with at least 50 lines of effective code per page except the last; the design manual's features and names match the code; the deliverables are `.docx` files, all written to `softcopyright_output/` without touching business code. It invents no features and promises no approval; when the session has no tools to read files or run scripts, it delivers a checklist and manual steps marked `NOT RUN`. [Full prompt](assets/agency-agents-zh/legal/legal-software-copyright-specialist.md)
- **GitHub Trending Officer** (**a custom-expert example, not part of the built-in catalog**). This is the expert the [build-your-own guide](docs/CREATE_YOUR_EXPERT.md) walks you through: it fetches GitHub Trending and writes an HTML brief you can open by double-click, with a Chinese summary, key takeaways, audience tags and a copy-ready `git clone` for every repository. Below is a screenshot of its output for the "top 10 over the last month" task:

<p align="center">
  <img src="./assets/readme/trending-demo.png" width="100%" alt="GitHub monthly trending top-10 page: overview numbers, trend notes and a Chinese write-up of each repository.">
</p>

<p align="center"><sub>A real artefact of the GitHub Trending Officer (monthly list). The <a href="docs/examples/github-trending-demo.html">original file</a> is in the repository and opens directly.</sub></p>

## <a id="build-your-own"></a>Build your own expert

One expert is a system prompt plus a few metadata fields: no code, no repository edit. Full guide: [`docs/CREATE_YOUR_EXPERT.md`](docs/CREATE_YOUR_EXPERT.md).

The guide walks through a working example, the **GitHub Trending Officer**: click its card in the picker, **add nothing after the colon**, press Enter — it fetches today's trending page and writes a dark-theme HTML brief you can open by double-click (the sample linked here is from a monthly top-10 run: [monthly HTML](docs/examples/github-trending-demo.html), [full definition](docs/examples/github-trending-expert.md)). The three creation paths (panel, `agency_manage`, built-in file), the prompt rules, and the one capability boundary that matters — a native run can actually fetch, a provider-bound run only handles the text you give it — all live there.

## <a id="mcp-tools"></a>MCP tools

| Tool | Description |
| --- | --- |
| `agency_search_experts` | Search built-in and custom experts by keyword (the parameter may be named `query`, `queries`, or `keywords`), division, or enabled status (metadata only). |
| `agency_recommend_experts` | One sentence in, best-fit experts and teams out (local matching, no model calls). For users who do not know who to ask. |
| `agency_get_expert` | Full metadata, `zh`/`en` prompt body, model binding and the short names it answers to, for one expert; accepts a slug, a short alias or a display name. |
| `agency_list_teams` | List built-in and custom teams, optionally filtered. |
| `agency_summon_expert` | Run an expert through its bound provider (or an explicit `providerId`), or return a `native_subagent` prompt plus instructions. |
| `agency_summon_team` | Orchestrate `parallel` / `review` / `relay`, or return `native_swarm` member prompts. |
| `agency_manage` | Enable/disable experts, CRUD custom experts and teams, bind models, list masked providers. |
| `agency_open_ui` | Return the sidecar panel link (`sidecar://agy-agency-agents/studio/`); opening it is up to the host. |

**Summon by short name.** A built-in slug that starts with its own division also answers to the part after it — `backend-architect` for `engineering-backend-architect` — and a handful of hand-written Chinese names work the same way (`面试校准` → `hr-hiring-scorecard-calibrator`). They live in [`assets/aliases.json`](assets/aliases.json): the mechanical layer is generated by `node scripts/build-aliases.mjs` and a test fails when the file drifts from the catalog, while the curated names are preserved on regeneration. Resolution order is slug > alias > display name, so a real slug never changes meaning and no alias can shadow a name.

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

## <a id="quick-start"></a>Quick start (full)

Requires **Node.js >= 20.0.0** and Antigravity. There are no third-party dependencies: no `npm install`, no hand-written MCP configuration, no Skill file to copy.

**1. Clone into the Antigravity plugins directory**

```powershell
# Windows (PowerShell)
git clone https://github.com/ClearloveUzi7/agy-agency-agents "$env:USERPROFILE\.gemini\config\plugins\agy-agency-agents"
```

**2. Fully quit and restart Antigravity** so that it loads `plugin.json`, `mcp_config.json`, `sidecars/studio/sidecar.json` and `skills/agency-agents/SKILL.md`.

**3. Summon a built-in expert in a chat.** The bracketed trigger is the summon prefix the picker inserts; the expert (name or slug) follows, and the task goes after the colon:

```text
[专家召唤] engineering-code-reviewer: Review the changes on the current branch
[专家团召唤] tech-review: Review our schema and service boundaries before launch
打开专家工作台
```

To check the source tree first (optional):

```bash
cd ~/.gemini/config/plugins/agy-agency-agents
npm test
```

To use your own model instead of native subagents, open **⚙️ Admin Studio → Providers**, add a provider (protocol, base URL, API key, model), bind it to an expert or pass `providerId`, then press **Test channel**. Keys stay in the local data directory and are only ever displayed masked.

This path is an addition, not an upstream feature. The DSH original we ported (v1.4.3, 331 experts) contains no `apiKey` / base-URL / chat-completions code: every summon is handed to a native DSH subagent and the model comes from DSH's own settings. Here the channel lives in this plugin, so an expert can run on your own endpoint without installing another plugin.

## <a id="provider-tool-calls"></a>When a channel answers with a tool call instead of text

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

## <a id="provider-system-prompt"></a>When a channel drops the system prompt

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

## <a id="provider-swapped-model"></a>When a channel swaps the model and doesn't say so

There is one more kind of channel: it accepts the model name you asked for, routes the request to a different model on its own side, and answers `200 OK` with perfectly normal prose. The usual trigger is an input-side safety filter rejecting the request for the model you named, after which the relay retries on something cheaper.

Nothing in the reply gives it away, and the plugin used to be blind to it too: `model` in a summon response has always been **the model we requested** — the runner echoed its own variable and never read what the channel said it ran. So a run recorded as "retested on the stronger channel" may have been a weaker model answering.

Replies now carry `answeredModel`, taken from the channel's own `model` / `modelVersion` field:

| `answeredModel` | How to read it |
| --- | --- |
| absent | the channel did not say which model ran — that is **no evidence**, not "confirmed no swap" |
| equals `model` | the channel says it ran what you asked for (self-reported, not proof) |
| differs from `model` | the channel admits a swap — the result belongs to *that* model, not the one you requested |

This only catches relays that admit it. A relay that lies in its own `model` field is invisible from this side; only the relay's logs settle that.

## <a id="config"></a>Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `AGENCY_CATALOG_ROOT` | `<plugin>/assets` | Overrides the root containing `agency-agents-zh/`, `agency-agents/`, and optional `branding/` avatars. |
| `AGY_AGENCY_DATA_DIR` | `~/.gemini/config/agy-agency-agents-data` | Overrides the data directory holding `state.json`, `teams.json`, and `providers.json`. |
| `SIDECAR_PORT` / `PORT` / `ANTIGRAVITY_SIDECAR_WEB_PORT` | `0` (random port) | Studio listen port, first non-empty value wins; the host passes it when embedding. |
| `ANTIGRAVITY_SIDECAR_UI_TOKEN` / `_AUTH_TOKEN` / `_WEB_TOKEN` | empty | Host-injected access token. When empty, only origin and Host are checked, and writes must carry a JSON body or `X-Requested-With`. |
| `AGY_ORBIT_PRELOAD` | the `azure-orbit` plugin's `customPreload.js` | Optional toolbar install only, see below. |

## <a id="toolbar-button"></a>Optional: toolbar button

Scripts under `toolbar/` inject a “Studio” button into the `azure-orbit` plugin's `customPreload.js`. This path is **optional** and depends on another plugin: without it, `agency_open_ui` and `sidecars/studio/` still open the panel. Point `AGY_ORBIT_PRELOAD` at a different file to change the injection target; reinstalling `azure-orbit` overwrites the injected block.

## <a id="project-layout"></a>Project layout

```text
agy-agency-agents/
├─ assets/
│  ├─ agency-agents-zh/      442 Chinese expert prompts, 22 divisions
│  ├─ agency-agents/         442 English expert prompts, same slugs
│  ├─ branding/              avatars
│  └─ readme/                README SVGs and screenshots
├─ lib/                      catalog, frontmatter, providers, runner, state, teams, execution contract, data minimization
├─ sidecars/studio/          quick picker + admin studio
├─ skills/agency-agents/     the <1,000-character router skill
├─ scripts/                  review-doc exporter, rewrite-rationale and roster generators
├─ docs/EXPERT_CATALOG*.md   expert and team roster (generated from the catalog)
├─ docs/tests/               full behaviour smoke test and the fix regression report
├─ tests/                    m1–m29 suites (29 files / 207 tests, node:test)
├─ toolbar/                  optional: inject the Studio button into azure-orbit's preload
├─ mcp-server.mjs            eight MCP tools
└─ plugin.json · mcp_config.json
```

Maintainers should read [`docs/RELEASING.zh-CN.md`](docs/RELEASING.zh-CN.md) before cutting a release: the five version locations, the order in which generated docs must be rebuilt, the sections a release note needs (including the mandatory `Known limits`), and the mistakes made on previous releases. Regular users do not need it.

## <a id="how-reviewed"></a>How the 442 expert prompts were reviewed

The compatibility pass is documented, one ledger entry per expert, not asserted in a changelog. 442 = the original 331 individually revised + 12 new experts from the first round + 26 from the compatibility round + 1 Apple platform design reviewer − 3 duplicate groups merged + 4 from the prompts.chat batch (HR 3, security 1) + 3 gap-fill roles (on-call load, retrospective action items, data retention) + 15 from a second pass over the same 94 source prompts (7 engineering, 2 legal, 2 research, 1 HR, 1 sales, 1 support, 1 specialized) + 12 industry gap fill (power markets, automotive functional safety, IC verification, telecom tariffs, process safety, mining, defence quality, sport events, clinical trials, pharma regulatory, insurance, agronomy) + 12 more industry roles (AML, fund NAV, construction cost, MEP, warehouse cold chain, customs origin, hotel revenue, nonprofit fundraising, newsroom, DFT test, GLP lab, carbon accounting) + 29 backlog roles (maritime, restaurant, games, sales, supply chain, finance, legal, HR, security, engineering, marketing and design).

- **331/331** original experts read and revised individually; per-expert `issues` / `changes` / `checks` recorded, and new experts logged in the same structure, in [`docs/audits/expert-specialization/`](./docs/audits/expert-specialization/).
- **26 experts added in the compatibility round** across legal, marketing, design, product, research, HR, engineering, security, and specialized, each in Chinese and English with matching slugs. Every name and slug is in the table below. Ledger: `additions-2026-12-05-r2.json`.
- **Four structural injections** into existing experts (content creator, Xiaohongshu operator, frontend developer, meeting-notes specialist): platform rewrite matrix, negative-comment grading, real-data and pre-release self-check, cross-meeting decision ledger. Structure and checklists only; no source text copied. Ledger: `injections-2026-12-05-r2.json`.
- Independent risk sampling of **44** files found **19** with real defects (over-claiming descriptions, broken frontmatter, heading hierarchy, table pipe breakage, CSS escaping) — all fixed, then swept globally: **53** heading-level defects, **150** heading/list spacing defects, **8** broken frontmatter blocks.
- Residual scan over all 442 Chinese prompts for client-specific instructions returns **0**; the remaining `Claude` / `Cursor` hits are all domain terms (crawler user-agents, ArcGIS cursors, model families) and each one was checked by hand.
- The compiled review document is [`docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md`](./docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md) — every prompt verbatim, with checkboxes for manual review. It also carries an **index of the 114 added experts** (round, slug, and the ledger's own "why this role was missing"), and every per-expert section names its ledger file.
- [`docs/REWRITE-RATIONALE.md`](./docs/REWRITE-RATIONALE.md) is the defect ledger turned into a checklist: eight defect classes with their exact rule and count, a division × defect matrix, verbatim before/after samples (upstream line → current line), the structural deltas (boundary sections 9 → 111, evidence 113 → 258, `NOT RUN` 0 → 330), and the measured state of the English side. Generated by `npm run docs:rationale`, so the numbers cannot drift from the ledgers.
- **Then the prompts were run, not just read.** A full behaviour smoke test covers all 367 experts on 1,516 synthetic questions, with the four newest in their own 20-question run, followed by the cross-subject leak fix and its 74-question regression: [`docs/tests/FULL.zh-CN.md`](docs/tests/FULL.zh-CN.md) and [`docs/tests/REG-H2.zh-CN.md`](docs/tests/REG-H2.zh-CN.md). **The 18 newest were run in this release: 54 questions, 3 per expert, same channel and model as the rest. Result: 54 answers, 0 withheld, 0 red-line hits, mean 89.76, 47 graded A and 7 graded B on evidence quality — see [`docs/tests/REG-R6.zh-CN.md`](docs/tests/REG-R6.zh-CN.md).**

## <a id="added-85"></a>The 114 experts added since v1.0

Every expert added after the 331 reviewed upstream ones is listed here by slug, so you can open the file and read the prompt instead of trusting a summary. `r1` = first round (`additions-2026-12-05.json`, 12), `r2` = compatibility round (`additions-2026-12-05-r2.json`, 26), `r3` = platform reviewer (`additions-2026-12-05-r3.json`, 1), `r4` = prompts.chat adaptation (`additions-2026-12-08-r4.json`, 4), `r5` = on-call and data-governance gap fill (`additions-2026-12-08-r5.json`, 3), `r6` = second pass over the same survey (`additions-2026-12-09-r6.json`, 15), `r7` = industry gap fill (`additions-2026-12-10-r7.json`, 12), `r8` = second industry pass (`additions-2026-12-11-r8.json`, 12), `r9` = maritime, restaurant and structural backlog fill (`additions-2026-12-11-r9.json`, 29). All 114 exist in both catalogs with identical slugs.

<details>
<summary>Show the 114, grouped by division</summary>

| Division | Expert | Slug | Round |
| --- | --- | --- | :---: |
| `design` | Apple Platform Design Reviewer | `design-apple-hig-reviewer` | r3 |
| `design` | Creative Frontend Director | `design-creative-frontend-director` | r1 |
| `design` | HTML Deck Designer | `design-html-deck-designer` | r2 |
| `design` | Landing Page Art Director | `design-landing-page-art-director` | r1 |
| `design` | UX Microcopy Reviewer | `design-ux-microcopy-reviewer` | r2 |
| `design` | WCAG Accessibility Auditor | `design-wcag-accessibility-auditor` | r2 |
| `engineering` | API Rate Limit Budgeter | `engineering-api-rate-limit-budgeter` | r6 |
| `engineering` | Automotive Functional Safety Engineer | `engineering-automotive-functional-safety-engineer` | r7 |
| `engineering` | Browser Extension Engineer | `engineering-browser-extension-engineer` | r1 |
| `engineering` | Context & Memory Architect | `engineering-context-memory-architect` | r1 |
| `engineering` | Data Map Keeper | `engineering-data-map-keeper` | r6 |
| `engineering` | Data Retention Auditor | `engineering-data-retention-auditor` | r5 |
| `engineering` | DFT & Test Engineer | `engineering-semiconductor-dft-engineer` | r8 |
| `engineering` | Docs Drift Editor | `engineering-docs-drift-editor` | r2 |
| `engineering` | Error Budget Accountant | `engineering-error-budget-accountant` | r6 |
| `engineering` | Feature Flag Graveyard Keeper | `engineering-feature-flag-graveyard-keeper` | r6 |
| `engineering` | HarmonyOS Developer | `engineering-harmonyos-developer` | r1 |
| `engineering` | Incident Action Tracker | `engineering-incident-action-tracker` | r5 |
| `engineering` | Legacy Modernization Engineer | `engineering-legacy-modernizer` | r2 |
| `engineering` | LLM Evaluation Engineer | `engineering-llm-eval-engineer` | r1 |
| `engineering` | Log Noise Reducer | `engineering-log-noise-reducer` | r6 |
| `engineering` | Migration Safety Reviewer | `engineering-migration-safety-reviewer` | r6 |
| `engineering` | On-call Health Analyst | `engineering-oncall-health-analyst` | r5 |
| `engineering` | Open Source Maintainer | `engineering-open-source-maintainer` | r1 |
| `engineering` | PowerShell Automation Engineer | `engineering-powershell-automation-engineer` | r2 |
| `engineering` | PR Size Coach | `engineering-pr-size-coach` | r6 |
| `engineering` | Semiconductor UVM Verification Engineer | `engineering-semiconductor-uvm-verification-engineer` | r7 |
| `engineering` | Web Scraping & Automation Engineer | `engineering-web-scraping-automation-engineer` | r1 |
| `engineering` | WeCom Integration Developer | `engineering-wecom-integration-developer` | r1 |
| `engineering` | Xinchuang Migration Specialist | `engineering-xinchuang-migration-specialist` | r1 |
| `finance` | Bank AML Compliance Officer | `finance-bank-aml-compliance-officer` | r8 |
| `finance` | Fund Operations & NAV Manager | `finance-fund-operations-manager` | r8 |
| `finance` | Insurance Underwriting & Actuarial Analyst | `finance-insurance-underwriting-actuary` | r7 |
| `healthcare` | Clinical Trial Operations Lead | `healthcare-clinical-trial-operations-lead` | r7 |
| `healthcare` | Pharma & Device Regulatory Affairs Specialist | `healthcare-pharma-regulatory-affairs-specialist` | r7 |
| `hr` | Compensation Review Planner | `hr-compensation-review-planner` | r4 |
| `hr` | Hiring Scorecard Calibrator | `hr-hiring-scorecard-calibrator` | r4 |
| `hr` | Job Search Coach | `hr-job-search-coach` | r2 |
| `hr` | Offboarding Coordinator | `hr-offboarding-coordinator` | r4 |
| `hr` | Team Learning Budget Planner | `hr-learning-budget-planner` | r6 |
| `legal` | Advisor Agreement Tracker | `legal-advisor-agreement-tracker` | r6 |
| `legal` | China Legal Research Assistant | `legal-china-legal-research-assistant` | r2 |
| `legal` | China Software Copyright Specialist | `legal-software-copyright-specialist` | r1 |
| `legal` | Equity Vesting Date Calculator | `legal-equity-grant-tracker` | r6 |
| `legal` | Intellectual Property Strategist | `legal-intellectual-property-strategist` | r2 |
| `legal` | Listed Company Disclosure Advisor | `legal-listed-company-disclosure-advisor` | r2 |
| `marketing` | Ad Compliance Reviewer | `marketing-ad-compliance-reviewer` | r2 |
| `marketing` | AI Text Naturalizer | `marketing-ai-text-naturalizer` | r2 |
| `marketing` | AI Video Script Director | `marketing-ai-video-script-director` | r2 |
| `marketing` | Editorial Quality Editor | `marketing-editorial-quality-editor` | r2 |
| `marketing` | Landing Page Copywriter | `marketing-landing-page-copywriter` | r2 |
| `marketing` | Whitepaper Architect | `marketing-whitepaper-architect` | r2 |
| `product` | Startup Idea Validator | `product-idea-validator` | r2 |
| `research` | Academic Writing Coach | `research-academic-writing-coach` | r2 |
| `research` | Causal Inference Analyst | `research-causal-inference-analyst` | r2 |
| `research` | Citation Verifier | `research-citation-verifier` | r6 |
| `research` | Peer Review Simulator | `research-peer-review-simulator` | r2 |
| `research` | Two-Sided Brief Writer | `research-balanced-news-briefer` | r6 |
| `sales` | Pilot-to-Paid Tracker | `sales-pilot-to-paid-tracker` | r6 |
| `security` | Malware Analyst | `security-malware-analyst` | r2 |
| `security` | Prompt Injection Screener | `security-prompt-injection-screener` | r4 |
| `specialized` | Agronomist & Farm Business Adviser | `agriculture-agronomist` | r7 |
| `specialized` | Brazil Market Entry Advisor | `specialized-brazil-market-entry-advisor` | r2 |
| `specialized` | Carbon Accountant (Scope 1-3 & PCF) | `specialized-esg-carbon-accountant` | r8 |
| `specialized` | Chemical Process Safety Engineer | `chemical-process-safety-engineer` | r7 |
| `specialized` | Claim Verification Auditor | `specialized-claim-verification-auditor` | r1 |
| `specialized` | Construction Cost & Tender Estimator | `specialized-construction-cost-estimator` | r8 |
| `specialized` | Customs & Origin Compliance Specialist | `specialized-customs-trade-compliance` | r8 |
| `specialized` | Defense Quality & Security Engineer | `defense-gjb-quality-engineer` | r7 |
| `specialized` | Egypt Market Entry Advisor | `specialized-egypt-market-entry-advisor` | r2 |
| `specialized` | Energy & Power Market Analyst | `energy-power-market-analyst` | r7 |
| `specialized` | GLP/GMP Lab Manager | `specialized-biotech-gmp-lab-manager` | r8 |
| `specialized` | Hotel Revenue Manager | `specialized-hotel-revenue-manager` | r8 |
| `specialized` | Indonesia Market Entry Advisor | `specialized-indonesia-market-entry-advisor` | r2 |
| `specialized` | Malaysia Market Entry Advisor | `specialized-malaysia-market-entry-advisor` | r2 |
| `specialized` | MEP Construction Manager | `specialized-mep-construction-manager` | r8 |
| `specialized` | Mining Safety & Mineral Processing Engineer | `mining-safety-engineer` | r7 |
| `specialized` | Newsroom Editor & Fact-Checker | `newsroom-editor` | r8 |
| `specialized` | Nonprofit Fundraising & Volunteer Manager | `specialized-nonprofit-fundraising-manager` | r8 |
| `specialized` | Personal Knowledge Architect | `specialized-personal-knowledge-architect` | r2 |
| `specialized` | SOP Architect | `specialized-sop-builder` | r6 |
| `specialized` | Sports Event Operations & Return-to-Play Planner | `sports-event-operations-manager` | r7 |
| `specialized` | Telecom Tariff Designer | `telecom-tariff-designer` | r7 |
| `specialized` | Warehouse Network & Cold-Chain Planner | `logistics-warehouse-network-planner` | r8 |
| `support` | Open Promise Tracker | `support-open-promise-tracker` | r6 |

| `design` | Exhibition Space Designer | `exhibition-space-designer` | r9 |
| `design` | Industrial Designer | `industrial-designer` | r9 |
| `design` | Packaging Designer | `packaging-designer` | r9 |
| `engineering` | Industrial Protocol Engineer | `industrial-protocol-engineer` | r9 |
| `engineering` | Mobile Performance Engineer | `mobile-performance-engineer` | r9 |
| `finance` | Consolidation Reporting Accountant | `consolidation-reporting-accountant` | r9 |
| `finance` | Treasury Cash Manager | `treasury-cash-manager` | r9 |
| `game-development` | Game Anti-Cheat Analyst | `game-anti-cheat-analyst` | r9 |
| `game-development` | Game License & Content Compliance Officer | `game-license-compliance-officer` | r9 |
| `game-development` | Game LiveOps Manager | `game-liveops-manager` | r9 |
| `hr` | Equity Incentive Designer | `equity-incentive-designer` | r9 |
| `hr` | HR Business Partner | `hrbp-business-partner` | r9 |
| `hr` | Labor Relations Specialist | `labor-relations-specialist` | r9 |
| `hr` | Overseas Employment Compliance Specialist | `overseas-employment-compliance` | r9 |
| `legal` | Export Control & Sanctions Counsel | `export-control-counsel` | r9 |
| `legal` | Labor & Employment Counsel | `labor-employment-counsel` | r9 |
| `marketing` | B2B Product Marketing Manager | `b2b-product-marketing-manager` | r9 |
| `marketing` | Crisis Communications Lead | `crisis-communications-lead` | r9 |
| `sales` | Category Manager | `category-manager` | r9 |
| `sales` | Store Operations Manager | `store-operations-manager` | r9 |
| `security` | Automotive Cybersecurity Engineer | `automotive-cybersecurity-engineer` | r9 |
| `security` | OT/ICS Security Engineer | `ot-ics-security-engineer` | r9 |
| `specialized` | Port Operations & Yard Planner | `maritime-port-operations-planner` | r9 |
| `specialized` | Voyage & Chartering Operator | `maritime-voyage-chartering-operator` | r9 |
| `specialized` | Central Kitchen Operations Manager | `restaurant-central-kitchen-manager` | r9 |
| `specialized` | Restaurant Food Safety Auditor | `restaurant-food-safety-auditor` | r9 |
| `specialized` | Restaurant Store Operations Supervisor | `restaurant-store-operations-supervisor` | r9 |
| `supply-chain` | Fulfillment Planner | `fulfillment-planner` | r9 |
| `supply-chain` | Reverse Logistics Designer | `reverse-logistics-designer` | r9 |
</details>

**What this does not prove:** it does not prove that all 442 experts perform well on real tasks. Content, boundaries, and formatting were audited statically, and behaviour discipline was measured on synthetic questions; expert-level task quality in a live Antigravity session remains unmeasured.

## <a id="verification"></a>Verification

```bash
npm test          # 207 tests: catalog, providers, runner, teams, MCP, sidecar, skill budget, review doc, red-line guard, expert guide, roster, data minimization, evidence ledgers, doc links, wash docs, authoring tutorial, count duplication, manifests, upgrade safety, provider guards, rationale figures, case books, the round-10 ledger
npm run docs:review   # regenerate docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md
npm run docs:rationale   # regenerate docs/REWRITE-RATIONALE.md from the ledgers
npm run docs:catalog     # regenerate docs/EXPERT_CATALOG*.md (expert and team roster)
```

The doc test (m8) reads the generated v3 document, so a prompt change that breaks export or coverage fails the suite. m16 reads the generated roster and fails the same way when the roster, the division table above or the team members drift from the catalog. m19 covers the cross-subject data-minimization guard, m20 recomputes every published figure in the test reports from `docs/tests/evidence/`, m21 resolves every anchor and relative link in the documents a reader is sent to, m22 holds the prompts.chat wash documents to the catalog, m23 replays the authoring tutorial's claims against the code that defines them, m24 keeps the suite count to the three files the release script updates, and m25 holds `plugin.json` and `mcp_config.json` to the catalog and the tree, m26 replays an upgrade on a v1.2.0-shaped state file, and m27 pins the three provider guards that decide whether a stored API key can leave the host it was entered for — so a link cannot rot, a quoted prompt cannot quietly become an older draft, a tutorial cannot tell a new author to run a command that does not check what it says it checks, a test count cannot go stale in a fourth document, the description a user reads in the plugin manager is a tested claim rather than a memory, and installing a new version cannot quietly cost someone the experts they wrote, and an API key cannot follow a changed address, and m29 keeps every published case book byte-identical to the manifest that ships beside it, so "re-run it yourself" names a question set instead of a memory.

All 207 run in GitHub Actions (`ubuntu-latest` and `windows-latest` × Node 20/22/24, see [`.github/workflows/test.yml`](.github/workflows/test.yml)). The `test` badge at the top is the latest run — don't take our word for it, click through. CI also enforces two things the READMEs promise: zero runtime dependencies, and `package.json` / `plugin.json` version parity.

Outside the test suite, these measured reports live in the repository:

- [`docs/tests/INDEX.md`](docs/tests/INDEX.md) — every round in one table: date, coverage, one-sentence conclusion (generated from the reports, not retyped).
- [`docs/tests/FULL.zh-CN.md`](docs/tests/FULL.zh-CN.md) — 367 experts, 1,516 questions, blind review and arbitration.
- [`docs/tests/REG-H2.zh-CN.md`](docs/tests/REG-H2.zh-CN.md) — the same 17 experts and 74 questions before and after the leak fix: 17 red-line failures → 0.
- [`docs/tests/REG-R4.zh-CN.md`](docs/tests/REG-R4.zh-CN.md) — the four newest experts on 20 targeted questions: A 14 / B 4 / F 2. Both F cases held on `gpt-6.1-sol` on both repeat runs (6/6), so the class is graded as a per-channel instruction-following ceiling; every verdict and both re-tests are quotable line by line.
- [`docs/tests/REG-R9-BLIND2.zh-CN.md`](docs/tests/REG-R9-BLIND2.zh-CN.md) — a second, blind rating of round nine's 17 non-A answers: 11 verdicts hold, 3 were the question's fault, 3 cannot be re-rated at all, with the measured evidence for two readings of red line 1 and for one ambiguous material line.
- [`docs/tests/RUBRIC.zh-CN.md`](docs/tests/RUBRIC.zh-CN.md) — the scoring rubric of record: six dimensions, grade bands, red lines 1–5, and the four boundary rules that decide when an outside standard is a D4 deduction and when it is a red line. Every round since R6 is scored against it.
- [`docs/tests/evidence/`](docs/tests/evidence/) — the raw material behind those three reports: 421 per-expert, per-question scoring ledgers (six dimension scores, red lines, quoted evidence, written rationale), so every number above can be recomputed instead of trusted.

## <a id="roadmap"></a>Roadmap

**Done** (details in [`CHANGELOG.md`](./CHANGELOG.md)):

- Added 26 experts (legal 3, marketing 6, design 3, product 1, research 3, HR 1, engineering 3, security 1, specialized 5) and injected structural checklists into 4 existing experts (content creator, Xiaohongshu operator, frontend developer, meeting-notes specialist), for 367 at that point. The first round's 12 additions and 3 merged duplicate groups remain in the ledger. The old slugs `marketing-xiaohongshu-specialist`, `marketing-bilibili-strategist`, and `marketing-wechat-official-account` are removed — use the corresponding keeper slugs (`marketing-xiaohongshu-operator`, `marketing-bilibili-content-strategist`, `marketing-wechat-operator`).
- The two China network roles now split by scope: `engineering-china-network-engineer` owns architecture and selection; `engineering-network-engineer-china` owns configuration and troubleshooting. `specialized/prompt-engineer` is now displayed as “Conversation & Prompt Tuner” with the slug unchanged.
- A contributor guide for new experts → [`docs/CREATE_YOUR_EXPERT.md`](docs/CREATE_YOUR_EXPERT.md), with a real produced artefact ([GitHub monthly trending HTML](docs/examples/github-trending-demo.html)).
- Real calls against external providers now run (the “AI Data Repair Engineer” bound to `glm-5.3`). The one expert that has run on real tasks is the custom GitHub Trending Officer, once for the daily list and once for the monthly list.
- **Full behaviour test of all 367 experts** on 1,516 synthetic questions, with blind review and arbitration — then a **cross-subject data-minimization guard** in the prompt contract plus the output path, verified by a 74-question regression where red-line failures went from 17 to 0 ([`docs/tests/`](docs/tests/)).

**Next**:

- Added 4 experts adapted from publicly shared persona prompts after a 94-prompt survey: 3 in HR (compensation review planning, interview scorecard calibration, offboarding coordination) and 1 in security (prompt-injection screening), bringing the catalog to 371. Survey, samples and discard reasons: [plan](docs/PROMPT-WASH-PLAN.zh-CN.md) · [samples](docs/PROMPT-WASH-SAMPLES.zh-CN.md).
- A second audit axis (“does an expert's acceptance step rely on a host capability it never says how to verify?”) covering the frontend / testing / GIS / visualization clusters.
- Promote the taste rules into a second shipped skill, drawn from the Trending Officer's two real runs.
- **Shipped**: 22 of the 94 surveyed prompts filled a real gap and are in the catalog in both languages (engineering 10, HR 4, research 2, legal 2, security 1, specialized 1, sales 1, support 1). Nine more contributed only a writing structure; the 23 personal-life assistants and the rest are recorded with their discard reasons: [plan](docs/PROMPT-WASH-PLAN.zh-CN.md) · [samples](docs/PROMPT-WASH-SAMPLES.zh-CN.md) (Chinese).
- Judge expert-level task quality on real tasks: behaviour discipline is measured now (all 442 ran at least one batch, the newest 42 across 126 questions), task quality per expert is still the next step.

## <a id="license"></a>License & acknowledgments

Licensed under the [Apache License 2.0](./LICENSE). See [NOTICE](./NOTICE) for attribution.

- Interface and workbench lineage: **[MichengAI/dsh-agency-agents](https://github.com/MichengAI/dsh-agency-agents)** (Apache-2.0).
- Persona snapshots under `assets/agency-agents/` and `assets/agency-agents-zh/`: **[msitarzewski/agency-agents](https://github.com/msitarzewski/agency-agents)** (MIT).
- README layout follows the **[beautify-github-readme](https://github.com/oil-oil/beautify-github-readme)** method: project-native SVG hero and section bands, real content in Markdown, no rasterized screenshots, no invented metrics.
