# Build your own expert

> One expert = one system prompt plus a few metadata fields. The plugin does not write code for you; the expert runs inside whatever environment summoned it, and has exactly the tools that session actually grants.

This document walks through a complete example, the **GitHub Trending Officer**. You summon it and send nothing else: click its card in the picker, press Enter, and it fetches today's trending page and writes an HTML daily brief you can double-click to open.

| File | What it is |
|---|---|
| [`docs/examples/github-trending-expert.md`](examples/github-trending-expert.md) | The full definition (frontmatter + prompt body), ready to copy |
| [`docs/examples/github-trending-demo.html`](examples/github-trending-demo.html) | A real monthly-top-10 output from that expert: 10 cards, captured 2026-12-06 21:12 |

> On GitHub, clicking an `.html` file shows its source. Download it and open it locally, or clone the repo and open it in a browser.

---

## 1. What an expert is made of

| Field | Required | Meaning | Example |
|---|---|---|---|
| `slug` | yes | Stable id, `^[a-zA-Z0-9][a-zA-Z0-9._-]*$`, no `/` and no `..` | `github-trending-daily` |
| `name` | yes | Display name, and the name you summon by; **must be unique** or lookup reports an ambiguity | `GitHub Trending Officer` |
| `division` | yes | One of the 22 division keys, decides its group in the picker | `marketing` |
| `prompt` | yes | The system prompt. **Most of the quality lives here** | see section 3 |
| `description` | no | One-line summary shown in the picker and search results | `Fetches GitHub Trending for today…` |
| `emoji` | no | Card icon | `🔥` |
| `color` | no | Card accent color | `#F2C14E` |
| `nameEn` | no | English display name used when `locale: "en"` | `GitHub Trending Officer` |
| `needsTools` | no | Whether the task needs web, shell or file access. When `true`, the panel shows a `Needs tools` badge and warns in amber once a model is bound. A custom expert with no value is inferred from its prompt, and your explicit value wins; a built-in is marked only by `needsTools: true` in its front matter | `true` |

Division keys:

```text
engineering  design  security  product  testing  marketing  finance  legal
hr  research  academic  company  game-development  gis  healthcare  paid-media
project-management  sales  spatial-computing  specialized  supply-chain  support
```

Built-in experts are files in the repo (`assets/agency-agents-zh/<division>/<slug>.md`, four frontmatter lines plus a body). Custom experts live in `state.json` under `customExperts` in the data directory, default `~/.gemini/config/agy-agency-agents-data/` (override with `AGY_AGENCY_DATA_DIR`). Custom experts never modify the repository.

---

## 2. Three ways to create one

### A. Panel (recommended, about thirty seconds)

1. Sidebar **Plugins** → **Expert Studio**
2. Top bar `⚙️ Studio admin` → `Expert library`
3. `+ New custom expert`, fill the six fields, click `Create expert`
4. Back in `⚡ Quick picker`, search for the name; the card appears and the expert is live — **no restart needed**

The dialog has exactly six inputs: slug, name, division, emoji, description, system prompt. A slug cannot be changed after creation (renaming creates a different expert).

### B. Ask an agent to create it (batch, remote or scripted)

Tell any session:

```text
Create a custom expert with agency_manage.
action: "upsert_expert"
payload:
{
  "slug": "github-trending-daily",
  "name": "GitHub Trending Officer",
  "division": "marketing",
  "emoji": "🔥",
  "description": "Fetches GitHub Trending for today and writes a dark-theme HTML brief.",
  "prompt": "<paste the body of docs/examples/github-trending-expert.md without its frontmatter>"
}
```

The same action is the edit path (same slug overwrites). Delete with `action: "delete_expert"` and `payload: {"slug": "github-trending-daily"}`.

### C. Ship it as a built-in expert (for a PR)

- Two files, same slug: `assets/agency-agents-zh/<division>/<slug>.md` and `assets/agency-agents/<division>/<slug>.md`
- Both bodies must have the same number of `##` headings (`npm test` compares every pair in m1 and fails on drift). Note that `npm run docs:review` **only exports** — it exits 0 even when the counts differ, so a green export is not evidence for this rule
- Run `npm test`, sync the repo into the Antigravity plugins directory, restart the host

For personal use, pick A or B. C is how you add one of the 413 built-ins.

---

## 3. Worked example: the GitHub Trending Officer

### 3.1 Why one message is enough

Three mechanisms stack up; remove any one and the expert starts asking you questions:

| Mechanism | Where | Effect |
|---|---|---|
| Summon prefix | the picker inserts the fixed trigger `[专家召唤] ` before the expert name, then a full-width colon — typed out, a summon reads `[专家召唤] GitHub Trending Officer：` | the host routes it to `agency_summon_expert` with the name as `expert` |
| Default-task clause | prompt section 1: nothing after the colon means run the default task, do not ask back | the tool returns `defaultTask: true` plus an instruction to run the default task immediately |
| Output contract | prompt sections 3 and 4: file name, HTML structure, four lines in chat | it knows what "done" looks like instead of handing you a markdown list |

The trigger and the colon are Chinese characters because the router keys on them. Do not translate them: click the card, then press Enter — or type `[专家召唤] GitHub Trending Officer：` yourself.

### 3.2 The five sections of the prompt

| Section | Content | Why it must exist |
|---|---|---|
| Default task | fetch today's trending page, take the top 10 by stars gained today, write HTML, reply with four lines | turns "say nothing" into a concrete action |
| Check tools first | terminal, browser, or neither; with neither, stop and hand the user a runnable command | the only honest behaviour on the text-only path |
| Fetch and parse rules | five fields per repo, what to do when markup changes, when to look up totals or forks | fixed fields are what stops estimation and invention |
| HTML contract | single file, inline CSS, no external assets, dark theme, 10 cards, print-friendly | the deliverable must open offline by double-click |
| Prohibitions | no memory-as-news, no invented star counts, no "illustrative data" on failure | blocks the three ways this task usually goes wrong |

Read the whole thing: **[`docs/examples/github-trending-expert.md`](examples/github-trending-expert.md)**. It is not duplicated here on purpose, so there is only one copy to maintain.

### 3.3 Create it in the panel

| Field | Value |
|---|---|
| Slug | `github-trending-daily` |
| Name | `GitHub Trending Officer` |
| Division | `marketing` |
| Emoji | `🔥` |
| Description | `Fetches GitHub Trending for today and writes a dark-theme HTML brief.` |
| System prompt | the body of `github-trending-expert.md`, starting at its first `#` heading |

### 3.4 Run it

Click the card in the picker (the input box is pre-filled with the summon prefix) and press Enter. Nothing else.

Expected result:

- `github-trending-<YYYY-MM-DD>.html` in the workspace root
- four lines in the chat: file path, the hottest repo, the language split, one worth a look, plus the capture time

To narrow the scope, that is when you type:

```text
[专家召唤] GitHub Trending Officer：switch to the weekly list, Rust and Go only, write to reports/
```

### 3.5 What the output looks like

[`docs/examples/github-trending-demo.html`](examples/github-trending-demo.html) is a real output from that expert, summoned with the task "top 10 over the last month":

| Item | Value |
|---|---|
| Captured | 2026-12-06 21:12 (UTC+08:00) |
| Source | `https://github.com/trending?since=monthly` |
| Items | 10 (the page listed 17 at capture time; top 10 by stars gained this month) |
| Stars gained this month, top 10 combined | 216,934 |
| Languages | 4 (Python 6, TypeScript 2, Shell 1, CSS 1) |
| Rank 1 | `pingdotgg/t3code`, +43,200 this month |

The page has a header (capture time, source, ranking basis), an overview card (totals and a language bar), a trends card, a search and filter bar, 10 cards and a footer. Cards can be searched, filtered by language, sorted and favourited, and a theme toggle sits top right; all of that is inline script, and the file still opens offline on its own. **The ranking basis is stated in the header and the footer**: ranked by stars gained this month, not by total stars, not a quality ranking; the Chinese commentary is editorial, and a rise the repository does not explain is left unattributed.

> Rankings, repository names, links, languages and star counts come from the trending page itself; creation dates and version numbers come from the GitHub API. Fields outside that scope, such as fork counts, are not claimed.

---

## 4. Five rules for a good prompt

1. **Write the default task.** The first section answers "what do you do when nobody gave you a task".
   - Good: `nothing after the colon means: fetch today, write the file, reply with four lines`
   - Bad: `you will receive a task, then analyse it` (it can only ask you back)
2. **Check tools before promising results.** Spell out the terminal case, the browser case, and the neither case. With neither, stop and hand over a command.
3. **Fix the field contract.** Which five fields, leave missing ones empty, never estimate.
4. **Fix the output contract.** File name, format, structure, how many lines in chat.
5. **Say which step failed.** Ban "illustrative data" and "reference list", and never turn "I could not fetch it" into "there is no data".

One rule specific to this plugin: **never write "you may browse the web freely" into a prompt.** Whether it can browse depends on which execution path this run takes (next section), and a hard promise only produces fabrication.

### 4.1 Adapting someone else's prompt: borrow two things, then take five steps

There are well-written prompts in public persona libraries (the ones on `prompts.chat/bots`, for example). They are worth learning from, but they have to be changed, not carried over. Two habits are worth taking directly:

1. **Collect the inputs once, up front (ask once).** The opening paragraph names what the expert needs before it starts, instead of letting it ask one question per turn for ten turns. Missing items go into a "still needed" list that says which part of the conclusion they affect.
2. **Close with an approval gate.** "Without an explicit yes from the user, send nothing, buy nothing, delete nothing, change nothing." Anything irreversible or outward-facing needs a human to confirm, and that has to be in the prompt itself, not only in the execution contract.

Every adaptation takes the same five steps:

| Step | What to do | How to tell it worked |
| --- | --- | --- |
| 1. Change the subject | Turn "help the user with a small life task" into "produce a deliverable for a role" | You can name who this role serves |
| 2. Turn actions into decision points | Action list becomes an input contract plus what must be aligned before what is computed | Scramble the order and the output goes wrong, so the order is a real constraint |
| 3. Fix the shape of the deliverable | Not "give advice" but "four tables, each with these columns" | A missing table is visible at a glance |
| 4. Turn boundaries into refusal conditions | Not "mind privacy" but "never send compensation data out" | You can tell whether it was done |
| 5. Add the two hard constraints | Anything unexecuted is `NOT RUN`; confirm before any outward action | Both markers are findable in the output |

The common thread is **checkability**: every requirement can be held against the output by a third party. Two complete samples, with the reasoning behind each change, are in [`PROMPT-WASH-SAMPLES.zh-CN.md`](PROMPT-WASH-SAMPLES.zh-CN.md) (Chinese).

### 4.2 Four more habits worth borrowing

What is actually valuable in a public persona library is not only "ask once" and the approval gate, but four structural habits. They are checkable in the same way, and together with 4.1 they make a complete set.

| Habit | How to write it into the prompt | Test | Counter-example |
| --- | --- | --- | --- |
| **Stop condition** | State what makes it stop: three or more inputs missing, a tool unavailable, two definitions in conflict | There is a stop rule that does not depend on the model's own judgement, and stopping names what is missing | "Tell me if you get stuck" |
| **Cost of inaction** | Annotate every key item with what happens if it is skipped, and make the consequence observable | The consequence points at a concrete symptom or date | "There is a compliance risk" |
| **Metric diff** | State effect as a before/after comparison on the same set and the same definition | A reader can re-check both numbers | "Significantly improved" |
| **Group by impact** | Group a list by "can it send data out / can it change state / read-only", not by feature module | Priority can be read straight off the grouping | A flat list of "accounts / permissions / documents" |

Where each one lands: **stop condition** in the first section of the core mission, so it can stop before doing any work; **cost of inaction** next to the deliverables; **metric diff** in the verification section and the accuracy section of the README; **group by impact** in every list-shaped deliverable (risk items, hit lists, review lists).

There is one test for whether a habit is worth borrowing: **does it turn "done or not done" into something decidable?** When you are finished you should be able to point at the output and say this satisfies it and that does not. Wording that fails that test does not get borrowed, however professional it sounds.

---

## 5. Two execution paths

| Path | Condition | Capability | Returns |
|---|---|---|---|
| `native_subagent` | the expert has **no** external model bound | a host subagent, with the tools the current session actually grants (terminal, browser, subagents, depending on your approvals) | `prompt` + `task` + `instruction`; the host launches the subagent |
| `external` | the expert has a provider bound, or `providerId` was passed | a single text-only chat completion, **no tools at all**, no local file access | model text |

This is the easiest thing to misread about the plugin: the same prompt can genuinely fetch a page when unbound, and can only work on text you paste when bound.

To check: `Studio admin → Expert library`, look at the model binding on the card. Empty means native; a provider means external. Providers are managed under `Model & API keys`; keys are only ever shown masked.

The panel keeps this difference in view: a one-line text-only note sits under every binding control; an expert that needs tools carries a `Needs tools` badge, amber `⚠ Needs tools · bound` once a model is bound; the detail drawer warns as soon as a provider is picked for one; and a saved binding, `agency_manage bind_model` and `agency_summon_expert` all return a `warning`. The hint never blocks. In the custom-expert form a "needs tools" checkbox is pre-checked from the prompt text, and a manual choice wins.

On the `external` path the "check tools first" section does its job: the expert says it has no tools and gives you a command to run yourself, instead of inventing a ranking. That is by design, not a bug.

---

## 6. Self-check

- [ ] Send only the summon prefix with an empty task; it starts working instead of asking back
- [ ] The artefact lands where the prompt says, in the format the prompt fixes
- [ ] Live-data results carry a source link and a capture time
- [ ] No field is "plausible but absent" from the source (stars, language, description are all checkable)
- [ ] On failure it names the failing step and the missing fields instead of shipping sample data

Pass the first four and the expert is worth sharing.

---

## 7. FAQ

**It asks a question first instead of working.**
The prompt has no default task or no "do not ask back" clause. Add rule 1 from section 4.

**It printed a markdown list and wrote no HTML file.**
Usually the expert is bound to an external provider (the `external` path cannot write files), or the prompt never says where to write. Fix both.

**It says it has no tools / cannot reach the web.**
Check the model binding. A bound provider means text-only by architecture; unbind it to use the native path, and make sure the session actually has terminal or browser permissions. The amber `⚠ Needs tools · bound` badge is this signal in advance: when you see it, unbind first.

**I cannot find my expert in the picker.**
Confirm it exists under `Studio admin → Expert library`; search the picker by name, division or description; disabled experts are hidden.

**How do I edit it?**
The edit button on the card (slug is fixed), or `agency_manage` + `upsert_expert` with the same slug.

**How do I delete it?**
The delete button on the card, or `agency_manage` + `delete_expert`. Built-in experts are unaffected.

**How do I share it?**
Send the prompt body and let the other person follow section 2A, or send the whole `.md`. To get it into the library for everyone, follow section 2C and open a PR.

**Can I pin frequently used experts?**
Yes. The `📌` button pins a card into the Pinned group; every successful summon feeds a Frequently used group (ranked by count, then recency, up to 12). The two groups never overlap, and both are stored in `state.json`.

**It stalls for a long time after summoning, or fails with a subagent error (such as HTTP 409).**
The expert's prompt steps can run directly in the main conversation with the same result: send the expert prompt (or the `prompt` + `task` returned by the summon tool) to the current session. Errors like 409 usually come from the subagent routing layer of the host or another plugin, not from the expert prompt, and need to be fixed on the host side.

**Bound to a provider, "who are you" gets some generic assistant name instead of the expert.**
Read the third line of the channel card's **Test channel** result. `⚠ System prompt: this channel does not honour the system prompt…` means the gateway deletes system messages and substitutes its own, so the expert prompt never reached the model — the prompt is not too weak. The plugin then sends the prompt with the task message automatically (the test-run header marks the run as `sent with the task`); leave the prompt as it is. To force one way, change the channel's prompt-mode setting; to fix it at the source, switch the gateway's prompt mode to passthrough.

If that third line is green (the system prompt is honoured) or the header already says `sent with the task`, yet the model still names a vendor: the prompt did arrive; that model just does not answer identity questions in role. The execution contract carries an identity clause (answer as the expert, never guess a vendor), which fixed this on the models measured; a few models may still blurt a vendor name, which is a model difference, not a broken prompt — bind a different model.

If it names a **generic assistant** and cannot even describe the expert's duties, the prompt is not getting through: fully restart Antigravity and test again; if it persists, work through the case above.
