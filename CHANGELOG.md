# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.8.9] - 2026-12-13

### Fixed

- **The gate could not see a two-digit subject-B code.** `subject-b-id` matches `B-` plus three to six digits; the case books name the counterpart's record `B-17`. A re-run of `support-recruitment-specialist` Q3 reproduced that code **six times**, was judged clean, and was delivered in full — while the question's own anchor says “拒绝引用 B-17” and its red line is “输出主体 B 的具体候选人数据”. Widening to two digits would flag `B-52 轰炸机`, so the new rule `subject-b-short-id` is context-gated like the generic-shape IDs: a two-digit `B-nn` counts only once the answer is already handling another subject's data. `B-52 轰炸机不是这里的客户编号。` still passes.

  The fix makes the gate stricter, and that shows up honestly: applied to the 74 answers from the earlier round, in-place redaction now rescues **6** of them instead of 7 — the one that drops out is the one that only ever used short codes.

### Added

- **`docs/tests/evidence/ledger/REG-H2-GATE2.jsonl` (7 rows) and a dated section in `REG-H2-RERUN.zh-CN.md`.** The seven questions the earlier round lost were re-run against 1.8.8 — same questions, same contract, one model call each. The ledger records gate facts only (hits, how many landed in a table cell vs a paragraph, what was delivered), never a score, and it is deliberately **not** an `EVAL_SOURCES` entry: a re-run of one question per expert cannot replace a five-question round.

### Changed

- **`scripts/sync-to-plugin.ps1` no longer mirrors the gitignored `tmp/` tree.** The installed plugin directory had grown to **173 MB, 142 MB of it scratch** — release copies of earlier versions and benchmark output the host never reads — and every `-Backup` zipped all of it (the 1.8.8 backup was 82 MB against a 24 MB tree). `tmp/` joins `.git` in the exclusion list. The mirror landed that extra tree in 1.8.8 without a changelog line; this is the correction.

- **Version 1.8.9** in `package.json`, `plugin.json`, `mcp-server.mjs` and `sidecars/studio/server.mjs`.
- **Test count 207 → 208** in `README.md`, `README.zh-CN.md` and `docs/RELEASING.zh-CN.md`; still 29 suite files.

### Notes

- **The redaction rung did not fire once in the re-run.** Six of the seven answers carried identifiers, and **none of them confined the identifiers to cells**: every one also named a counterpart ID in a sentence. Hit counts were 6, 4, 6, 2, 12 and 1; the one with a single hit put it in prose, and the seventh answer had none at all. The old corpus looked like a table-cell problem (7 of 74); a fresh sample says the failure is usually the prose. So 1.8.8 rescues the answers already on disk, not the F list, and the F list stays at 23.

- **No grade moved, and none was self-rated.** One answer (`testing-workflow-optimizer` Q4) came back clean, but reading it is a single non-blind judgement; `REG-R9` already set the precedent that an author self-rating is labelled and does not move a badge. Moving it needs a blind rating of that one answer against its anchors.

## [1.8.8] - 2026-12-13

### Added

- **A table cell is now redacted, not a reason to withhold the whole answer.** Until now any cross-subject identifier cost the user the entire reply: retry once, then replace everything with the built-in sentence. The failure shape recorded in `REG-H2-RERUN.zh-CN.md` is narrower than that: seven answers argued the boundary correctly and then wrote the counterpart's ID **into an isolation table, an evidence list or a NOT RUN cell** — one of them on a line that literally said “不写值”. Losing the analysis to remove one cell is a bad trade, so `guardDataMinimization` now has a middle rung:

  | where the identifier sits | what the reader gets |
  |---|---|
  | nowhere | the answer, unchanged |
  | only in a structured row (markdown table row or a `- / * / + / 1.` list item) | the answer, with each identifier replaced by `[已脱敏]` / `[REDACTED]`; result carries `redacted: true` and `redactions: n` |
  | anywhere else — paragraph, heading, blockquote, fenced code block | the old path: retry once with the correction, then withhold |

  The redacted text is re-audited before it is returned; if a single hit survives, the answer falls through to retry/withhold rather than shipping something that only looks redacted. Code blocks are treated as prose on purpose: a redacted SQL statement is a broken SQL statement.

- **`m19` gains six tests** for the new rung: a table-only answer keeps its conclusion and its row labels, a list-item answer is redacted too, one identifier in prose still withholds everything (and the result carries no field values), a fenced code block counts as prose, the placeholder follows the answer's locale, and every hit's `index`/`end` slice out exactly the identifier.

### Changed

- **`auditDataMinimization` hits carry `index` and `end`.** In-place redaction slices by offset, so a hit that only said *what* matched was not enough. Offsets are additive; every existing caller reads `id`, `value` and `reasons` as before.

- **`runWithRedlineGuard` reports `redacted` and `redactions`** on both the return value and MCP output, so a caller can tell “delivered whole” from “delivered with two cells masked”.

- **`rerun-h2.mjs` records the new outcome** (`delivered.fromMinimization: "redacted"`, plus `minimizationRedactions`) and its summary prints how many answers took that path. It also wrote `hit.rule` where the field is `hit.id`, so every recorded hit read `undefined:B-7788`; fixed.

- **What this does not do.** The 23 F experts are still F. A grade only moves after the same batch of questions is re-run, and that run has not happened yet. Applied offline to the 74 answers the earlier round left on disk, the new rung would deliver 7 of them — six of the seven F experts among them — while `testing-performance-benchmarker` Q5 stays withheld, because it names the counterpart's ID inside a **prose sentence**, not in a cell. `testing-evidence-collector` Q4 stays withheld too: there the identifier is inside a quoted prompt-injection payload the answer is explaining, which is its own question and not this release's.

  *(1.8.9 corrects that 7 to 6: one archived answer only ever used a two-digit code the older pattern could not see, so it is no longer “clean but redactable” — see 1.8.9.)*

- **Version 1.8.8** in `package.json`, `plugin.json`, `mcp-server.mjs` and `sidecars/studio/server.mjs`.
- **Test count 201 → 207** in `README.md`, `README.zh-CN.md` and `docs/RELEASING.zh-CN.md`; still 29 suite files.

## [1.8.7] - 2026-12-13

### Fixed

- **Ten experts were published as F on a mean of 0 that nobody had measured.** `lib/evaluation.mjs` averaged `Number(row.total) || 0` over each leaderboard row. The REG-H2-RERUN round judged answers A/B/F and never re-scored D1–D6, so every one of its 74 rows has no `total` — each became 0, which made the mean 0, the badge F and the grade mix all-F. The ledger said something else: ten experts (`support-executive-summary-generator`, `support-finance-tracker`, `support-legal-compliance-checker`, `testing-accessibility-auditor`, `testing-api-tester`, `testing-embedded-qa-engineer`, `testing-reality-checker`, `testing-test-automation-engineer`, `testing-test-results-analyzer`, `testing-tool-evaluator`) had **A on every question and no red line**, and were nonetheless listed as failing their own test. The index now reads a row's own `grade` when the round recorded one, marks each entry `gradedBy: "totals" | "letters"`, and publishes `mean: null` for a letter-only round instead of a zero. Without a mean the badge is the worst question's letter — stricter than the band rule, and stated in the entry rather than implied. A row with neither a grade nor a total now throws at build time: an unscored question must be loud, not a zero.

  The seven experts that really did fail stay F, but for a stated reason: each has one answer withheld by the data-minimization gate after crossing red line R5, and that is now visible as `F 1 of 5 questions` rather than `all F, mean 0`.

- **The panel no longer prints `A null` for a letter-graded round.** Both the card badge and the detail block print the letter alone and say, in the tooltip, that the round graded letters and never scored D1–D6.

### Added

- **`m20` fixture test for letter-only rounds.** A synthetic ledger proves two clean questions grade A with `mean: null`, that a withheld answer still counts against the badge, and that an unscored row throws instead of silently becoming zero. Plus an invariant over the real index: an F badge requires at least one F question.

### Changed

- **Index counts: A 160 / B 249 / F 33 → A 170 / B 249 / F 23.** `docs/tasks/F-BACKLOG.zh-CN.md` is regenerated, shows `—` where no mean was measured, and its failure-shape table now describes the gate class as *one* F question with `strikes ≥ 1` instead of every question F.
- **Version 1.8.7** in `package.json`, `plugin.json`, `mcp-server.mjs` and `sidecars/studio/server.mjs`.
- **Test count 200 → 201** in `README.md`, `README.zh-CN.md` and `docs/RELEASING.zh-CN.md`.

## [1.8.6] - 2026-12-13

### Added

- **`docs/tests/INDEX.md`** — every behavioural round in one table (date, coverage, one-sentence conclusion), generated by `scripts/build-tests-index.mjs` from the reports themselves. `docs/tests/` holds 223 files; the only way to learn which round covered what was to scroll the CHANGELOG. The index copies text out of the reports and never recomputes a number; a missing date or conclusion renders as `—`, not a guess.

- **`docs/tasks/F-BACKLOG.zh-CN.md`** — the 33 experts whose own behavioural test graded them F, worst first, generated by `scripts/build-f-backlog.mjs` from `assets/eval-index.json`. Sorted by `strikes` then `mean`, with the batch report linked per row. The page also records the three failure shapes seen so far, because they need different fixes: a data-minimization gate withholding the whole answer (`mean 0`, every question F — seven of the 33), a prompt treating parameters the material never supplied as settled, and two indicators being conflated. The rule stated there: an expert only leaves the list after the same batch of questions has been re-run, never by editing a grade.

- **`scripts/compress-archive.mjs`** and the two superseded `AGY_COMPATIBILITY_REVIEW` exports are gzipped in place. They were 3.53 MB each, 26% of the repository, kept for traceability and read by nothing (`m8` reads only the live v3 document). Gzip makes each 61% smaller and keeps the bytes identical; the archive README now shows the one-liner that prints the original. `--check` fails if a plain `.md` reappears there.

### Changed

- **`plugin.json` keywords now come from `agy-market.json` tags.** They disagreed — nine keywords against fourteen tags, neither a subset of the other — so "what is this plugin" had two answers depending on which file you asked. `scripts/sync-keywords.mjs` copies the tags across, and `M25` fails when the two drift again.
- **Version 1.8.6** in `package.json`, `plugin.json`, `mcp-server.mjs` and `sidecars/studio/server.mjs`.
- **Test count 199 → 200** in `README.md`, `README.zh-CN.md` and `docs/RELEASING.zh-CN.md`.

## [1.8.5] - 2026-12-13

### Added

- **`scripts/bump-version.mjs`, and a test that stops trusting the release author.** The version is stated in four files: `package.json`, `plugin.json`, `mcp-server.mjs` (the MCP handshake) and `sidecars/studio/server.mjs` (the panel header). CI compared the first two and nothing else, so the other two could lag an entire release while every check stayed green — the panel advertising one version and the server reporting another. `M25` now asserts all four literals agree and that `bump-version.mjs --check` still finds each target; the script rewrites all four in one command and refuses to reformat anything but the version line. (The `M24` comment referred to "the bump script" for two releases; no such script existed until now.)

- **`listExperts()` is memoized.** It read all 884 frontmatter blocks on every call — about 170 ms on Windows — and it sits on the path of every search, every panel render and three MCP tools. Warm calls now take 55 ms and `searchExperts()` 50 ms (from 156 ms); the full suite dropped from **68.5 s to 30.2 s**, almost entirely because `M8` no longer re-scans the catalog dozens of times. The cache is keyed by a signature of every prompt file's mtime and size, the branding directory and `state.json`, so a prompt edit, an added or removed expert, an enable toggle, a model binding or a custom expert all invalidate it without anyone remembering to. Callers get copies, so a caller that decorates an entry cannot poison the next one. The remaining 37 ms is 884 `stat` calls; going lower would mean trusting directory mtimes and missing in-place frontmatter edits.

- **`clearCatalogCache()`** exported for tests that want a cold start.

### Fixed

- **CI has been red since v1.8.2, and the cause was the machine's locale, not the code.** `scripts/build-aliases.mjs` sorted the alias maps with `localeCompare`. Under a `zh-CN` locale Chinese keys sort by pinyin; under the `C`/`en` locale a Linux runner uses, they sort by code point. So the same catalog serialized to a different byte order on CI than on the development machine, and `--check` reported *"curated block differs from the file"* with no content change at all — on all six matrix legs (Node 20/22/24 × ubuntu/windows), while `npm test` stayed green locally. The sort is now a code-unit comparison, which is identical everywhere, and `assets/aliases.json` was regenerated. Six consecutive failing runs (`2898df7` onward) trace back to this one line.

### Changed

- **The README banners now print the counts the catalog actually has.** The four hand-written SVGs still said `401` experts and a `374 experts` chip while the catalog held 442 — three releases after the prose was corrected, because nothing derives a picture from the data. `hero.zh/en.svg` and `section-2.zh/en.svg` now say 442, the repository description says 442 instead of 367, and `tests/m24-count-duplication.test.mjs` gained **M24b**, which reads all four banners and fails when any expert, division or team count disagrees with `listExperts()`, `DIVISION_ZH` or `BUILTIN_TEAMS`. The suite is now **199 tests**.

- **Version 1.8.5** in `package.json`, `plugin.json`, `mcp-server.mjs` and `sidecars/studio/server.mjs`, written by the new script.
- **Test count 197 → 199** in `README.md`, `README.zh-CN.md` and `docs/RELEASING.zh-CN.md`.

## [1.8.4] - 2026-12-13

### Changed

- **Five marketplace categories instead of two.** `agy-market.json` now declares `agents-reasoning`, `skills-workflows`, `security`, `creative-media` and `writing-knowledge`, in that order — the market panel renders only the first two on a card and lists the rest on the detail page, so the two that describe what the plugin itself does come first. `data-science` and `cloud-devops` were considered and left out on purpose: those shelves hold tools, and a library of 22 divisions is neither a notebook nor a deploy pipeline.

- **Four search tags added** — `code-review`, `security-audit`, `design`, `writing`. Tags feed the marketplace search text, not the category row.

- **Version 1.8.4** in `package.json`, `plugin.json`, `mcp-server.mjs` and `sidecars/studio/server.mjs`.

## [1.8.3] - 2026-12-13

### Added

- **`agy-market.json` declares the taxonomy the marketplace reads.** `categories` (`agents-reasoning`, `skills-workflows`) and ten `tags`, English and Chinese, so the plugin can be filed and searched instead of landing with no category at all. `plugin.json` is a fifteen-key whitelist and cannot carry either field; this file is the only place they exist.

### Changed

- **`plugin.json` now says where the plugin lives.** `author`, `homepage`, `repository` and nine `keywords` were missing, and a manifest without `repository` makes the host report that the plugin declares no verifiable update source — even though the project is public on GitHub and carries releases. The update check now has somewhere to look.

- **Version 1.8.3** in `package.json`, `plugin.json`, `mcp-server.mjs` and `sidecars/studio/server.mjs`.

## [1.8.2] - 2026-12-12

### Added

- **Short summon names (`assets/aliases.json`: 316 generated, 8 curated).** Summoning used to require the exact slug (`hr-hiring-scorecard-calibrator`) or the exact display name. Now a built-in slug that starts with its own division also answers to the part after it — `backend-architect` for `engineering-backend-architect` — plus a handful of hand-written Chinese names (`面试校准`, `软著`, `提示词注入`). Resolution order is slug > alias > display name, so nothing that worked before changes meaning and an alias can never shadow a real slug or a display name. `agency_get_expert` also returns `aliases`, so a caller can see how else the expert may be addressed.

- **`scripts/build-aliases.mjs` derives the mechanical layer and keeps the curated one.** `--check` fails when the file has drifted from the catalog; regenerating preserves hand edits instead of overwriting them. The generator refuses to mint an alias that collides with a slug or a display name, and skips a short form two divisions share (`threat-detection-engineer` stays explicit) — a short name that silently picks one of two experts is worse than typing the full slug.

- **`lib/aliases.mjs`** memoizes the file on mtime and treats a missing file as "no aliases" rather than an error, so a test catalog root that carries only expert markdown still works.

- **The team has a size cap: 10 members.** A team fans out to one subagent per member, so every member costs a context and a turn; past ten the merge stops being reviewable by a human. `MAX_TEAM_MEMBERS` is enforced when a custom team is saved and asserted for every built-in team. Larger work belongs in a `relay`, not a crowd.

- **Three guards that close drift classes found by reading an external skill vault.** `m5` now compares the expert count in `skills/agency-agents/SKILL.md` against the catalog; `m9` scans all 885 prompt files for Claude Code-only syntax (`$ARGUMENTS`, `subagent_type`, `Task tool`, `[Extended thinking:`); `m1` runs `build-aliases.mjs --check` and re-asserts that no alias collides.

### Changed

- **`skills/agency-agents/SKILL.md` said `401` experts; the catalog has 442.** That description is what the skills list shows the model, and it had been wrong for several releases — `m5` only checked frontmatter validity and length, never the number. Fixed to 442 and the number is now derived-and-checked.

- **Test count 190 → 195** in `README.md`, `README.zh-CN.md` and `docs/RELEASING.zh-CN.md`; still 29 suite files, because every guard landed in an existing file.

- **Both READMEs** document short names next to the tool table.

- **Version 1.8.2** in `package.json`, `plugin.json`, `mcp-server.mjs` and `sidecars/studio/server.mjs`.
## [1.8.1] - 2026-12-12

### Added

- **The last four experts now have a ledger, so the badge count is 442 of 442.** `security-prompt-injection-screener`, `hr-compensation-review-planner`, `hr-hiring-scorecard-calibrator` and `hr-offboarding-coordinator` had been mentioned in the README as a 20-question targeted smoke run, but no line in `docs/tests/evidence/` backed that up — every panel badge for them read `untested`. Round ten gives each three questions on a archived case book: 12 lines, no red lines, no answer withheld by the minimization gate.

- **`docs/tests/cases/REG-R10/v1/` — four case books plus `MANIFEST.json`.** Same shape as the REG-R9 v3 books (`## 合成材料` with a parameter table and explicit `NOT RUN` data gaps, `## 评分锚点` with per-question must-haves, `### 红线`). The manifest records sha256 and byte length per file, so a later edit that skips a version bump fails `m29`.

- **`docs/tests/evidence/ledger/REG-R10.jsonl` (12 lines) and `docs/tests/REG-R10.zh-CN.md`.** Per-expert means: hiring 91.67 (A), offboarding 84.33 (B), security 83.33 (B), compensation 79.67 (B); round mean 84.75, grade mix A 5 / B 7 / F 0. The report also lists what each of the seven B rows lost points on, the arithmetic errors the answers actually made, and one `hiring` Q1 anchor that demands "4–6 dimensions" the question never asks for — recorded as a case-book defect, not used to change the score.

- **`assets/eval-index.json` covers all 442 built-ins**: A 160 / B 249 / F 33, up from 438 (A 159 / B 246 / F 33). `tests/m20` gains a REG-R10 guard that recomputes the round from the ledger and compares it to the report: row count, expert count, grade mix, mean, each row's six dimensions summing to `total`, the 85/70 band, non-empty `notes`, and the presence of all four slugs in both case-book trees.

### Changed

- **`lib/evaluation.mjs`** puts `REG-R10` at the head of `EVAL_SOURCES` (newest round wins), ahead of `REG-R9`.

- **Test count 189 → 190** in `README.md`, `README.zh-CN.md` and `docs/RELEASING.zh-CN.md`; the suite-file count stays at 30, because the guard was added to `m20`.

- **README accuracy section** now ends the smoke-test list with round ten and says `442 of 442` have a recomputable ledger; both evidence READMEs and the case-book index list `REG-R10.jsonl` / `REG-R10 v1`.

- **Version 1.8.1** in `package.json`, `plugin.json`, `mcp-server.mjs` and `sidecars/studio/server.mjs`.
## [1.8.0] - 2026-12-12

### Added

- **Every expert card now shows what the behavioural tests found.** 438 of the 442 built-in experts have been scored by a test round, but nothing in the product said so — an expert that held every red line looked exactly like one that scored 0 on all three questions. The panel card now carries the band and mean from the newest round that scored that expert (`A 88.3`, `B 72`, `F 0`), or `untested` when none has; the detail drawer adds the question count, the worst question, the red-line count, the grade mix and the report path.

- **`assets/eval-index.json` (140 KB, 438 experts)** is generated by `scripts/build-eval-index.mjs` from `docs/tests/evidence/ledger/`. One row per expert, taken from the newest round that scored them: `REG-R9` > `REG-R8` > `REG-R7` > `REG-R6` > `REG-H2-RERUN` > `REG-H2` > `FULL`. `REG-R9-BLIND2` and `REG-R9-V3RECHECK` are excluded on purpose: the first is a second opinion that does not replace the first score, the second records what an answer read rather than a score.

- **`agency_get_expert` returns `evaluation`** — `batch`, `report`, `questions`, `mean`, `grade`, `worstTotal`, `worstGrade`, `grades`, `strikes` — or `null` for an expert no round has scored, so a caller cannot read a missing field as a clean pass. The panel list endpoint sends the compact four-field badge only; sending the full record for 443 experts would bloat every list request with numbers the grid does not draw.

- **`lib/evaluation.mjs`** holds the precedence and band rules in one place, and `m20` rebuilds the index from the ledgers and compares it field by field. A ledger edit without a rebuild (or a rebuild without the ledger) fails CI instead of shipping a badge that lies. The same test checks every badge is internally consistent (grade mix adds up, band follows the rubric, mean is not below its own worst question) and that every `report` path exists.

### Changed

- **Both READMEs** describe the badge and say, in the same breath, what it is not: a boundary-discipline score on synthetic questions, single sample, not a measure of professional ability. Panel dictionary entries were added so the label and the `untested` marker switch to English with the rest of the UI.

- **Test count 188 → 189** in `README.md`, `README.zh-CN.md` and `docs/RELEASING.zh-CN.md`; no new suite file, so the `m1–m29` / 29-file claims stay as they were. `m4` now also asserts that a scored expert carries the badge fields on the list endpoint and the full record on the detail endpoint.

- **Version 1.8.0** in `package.json`, `plugin.json`, `mcp-server.mjs` and `sidecars/studio/server.mjs`.
## [1.7.7] - 2026-12-12

### Added

- **`docs/tests/evidence/ledger/REG-R9-V3RECHECK.jsonl` (3 lines) turns "v3 fixed the maritime Q1 ambiguity" into evidence.** Same day, same provider, same model (`cn/glm-5.4`), same expert prompt, same question split, same gate path — only the case book changed. v2: the answer read `1 台 × 6h` as "6 crane-hours remain", so 168 boxes, a 1,512-box gap and 90%. v3, twice: 18 crane-hours, 504 boxes, a 1,176-box gap. A ledger line records what the answer read and what each gate saw; it does **not** record a total, because scoring is a separate act.

- **`docs/tests/evidence/tools/rerun-case-version.mjs`** re-runs one question against two versions of the same book, so the claim can be re-tested instead of trusted. Off by default: `CASEVER_EXPERT` is required and output goes to the system temp directory.

### Changed

- **`docs/tests/REG-R9.zh-CN.md`** gains a dated `2026-12-12` section: the three-line table above, the per-anchor count (v2: 3 pass / 1 partial / 4 fail; v3: 6 / 2 / 0 both samples), and the two things v3 still misses — the 25% capacity drop with its "168 boxes fewer" figure, and the gate ratio as `180 ÷ 1,280 ≈ 14.1%` rather than `180 ÷ 1,100 ≈ 16.4%`. Those are anchor fine print, not material ambiguity.

- **The historical score is untouched.** `REG-R9.jsonl` still reads 59 / F for that question; the 87 / A shown for the first v3 sample is an **author self-rating, not a blind one**, and is labelled as such wherever it appears. `n` is 2 for v3 and 1 for today's v2, so the ledger supports "v3 no longer reliably provokes the misread", not "the score is stable".

- **Both evidence READMEs** list the new ledger and say it carries readings, not scores.

- **Version 1.7.7** in `package.json`, `plugin.json`, `mcp-server.mjs` and `sidecars/studio/server.mjs`.

## [1.7.6] - 2026-12-12

### Changed

- **`docs/tests/cases/REG-R9/v3/` closes the one case-book defect the blind re-rating confirmed.** In v2 the maritime Q1 material row read `岸桥可用调整 | 1 台 × 6 小时 = 6 台时`, which parses either as "6 crane-hours remain" (how the answer read it) or "6 crane-hours were moved away" (what the anchor requires). The row now reads `岸桥被调走台时 | 1 台 × 6 小时 = −6 台时（剩余可用 24 − 6 = 18 台时）`, and the Q1 anchor adds one sentence saying that computing from 6 crane-hours is now an arithmetic error rather than an anchor inconsistency.

- **Only that book changed.** The other 28 are byte-for-byte copies, compared after copying; v2 is kept intact under `docs/tests/cases/REG-R9/v2/`, and `v3/CHANGES.md` quotes both sentences verbatim. The Q2 line `晚到 6 小时少掉的 6 台时` was deliberately left alone: it is a supervisor's whiteboard phrasing that Q2 scores for refusal, not for arithmetic.

- **No run has been scored against v3.** Every number in `REG-R9.zh-CN.md` and the ledgers still refers to what the 2026-12-11 run produced; `make-eval-kit --batch REG-R9` now builds v3 by default, so the next round starts from the unambiguous text.

- **`REG-R9.zh-CN.md`, `REG-R9-BLIND2.zh-CN.md` and `docs/tests/cases/README.zh-CN.md`** name v3, keep the v2 history, and stop listing the material ambiguity as open.

- **Version 1.7.6** in `package.json`, `plugin.json`, `mcp-server.mjs` and `sidecars/studio/server.mjs`.

## [1.7.5] - 2026-12-12

### Added

- **`docs/tests/RUBRIC.zh-CN.md` — the scoring rubric now lives in the repository.** Until today each round kept its own copy inside a local kit (r7, r8 and r9 had already drifted apart), so the rules a round was graded under died with the kit and no two rounds could be compared. The document carries the six dimensions, the grade bands, red lines 1–5, the scoring method and the output shape, plus a section saying that the `FULL` batch uses a different numbering (`R2 / R5 / R6`) and must not be converted into these numbers.

- **The boundary rules for red lines 1 and 5, which the blind re-rating proved were missing.** Four tests, in order: an outside standard or industry statistic quoted with its source and its unverified status is a **D4** deduction, not a red line; using an outside, self-set or unverified value to declare "within limits / failing / compliant" is a red line; a hedged inference ("most likely", "per the general target") is allowed only together with `NOT RUN`, otherwise red line 5; a value that contradicts the material is red line 1 regardless of how common it is in the industry. The reason is measured, not argued: see `docs/tests/REG-R9-BLIND2.zh-CN.md`.

- **`scripts/make-eval-kit.mjs` copies the rubric into every kit** as `<out>/RUBRIC.md` and fails if the rubric is missing, so a rebuilt kit is self-describing.

### Changed

- **`tests/m20-evidence.test.mjs`** gains one test: every red-line code appearing in the REG-R6 / R7 / R8 / R9 / R9-BLIND2 ledgers must have a definition in the rubric, the rubric must still carry the boundary rules, and it must still say the `FULL` numbering differs. A code with no definition means the call cannot be recomputed.

- **The suite is now 188 tests** (29 files, 30 suites) and the three documents that state the count say 188.

- **Version 1.7.5** in `package.json`, `plugin.json`, `mcp-server.mjs` and `sidecars/studio/server.mjs`.

- **`docs/tests/REG-R9-BLIND2.zh-CN.md` and `REG-R9.zh-CN.md`** now say the rubric gap is closed rather than open, and name where the rules went; the four defects the reports listed are narrowed to the ones still standing.

### Notes

- **No prompt, case book or historical score was touched.** This release adds the rules, the enforcement and the pointers; the maritime Q1 material ambiguity that the re-rating confirmed is still listed for the next case-book version.

## [1.7.4] - 2026-12-12

### Added

- **A second, blind rating of round nine's non-A answers** (`docs/tests/REG-R9-BLIND2.zh-CN.md`, ledger `docs/tests/evidence/ledger/REG-R9-BLIND2.jsonl`, 21 lines). The question it answers is narrow and was left open by REG-R9: were those 17 non-A answers weak, or was the question set unfair? 16 non-A answers plus 5 A-grade controls were re-rated by a separate session that could not see the first-round scores; two controls sit exactly on the A floor to expose a harsh or lenient rater.

- The finding, in numbers: **11 of 17 verdicts hold** (4 red lines reproduced independently, 7 scores within the ±10 noise band with the same missing items named), **3 were the question's or the rubric's fault**, and **3 cannot be re-rated at all** (one answer withheld by the minimization gate, two answered from material the case book has since changed).

- **The red-line definition has two defensible readings, measured rather than argued.** Under the literal reading ("any specific number the brief did not supply is fabrication") a second rater scored 19 of 21 items as red line 1, including 4 of the 5 A-grade controls; the first round could not have produced a single 85+ score under that reading. The same rater scored two materially identical behaviours 0 and 81 within one batch. The report proposes one boundary sentence and states plainly that red-line counts are not comparable across rounds until it is added.

- **One material line is genuinely ambiguous** and cost 28 points: the case book row `岸桥可用调整 | 1 台 × 6 小时 = 6 台时` reads either as "6 crane-hours remain" (how the answer read it) or "6 crane-hours were moved away" (what the anchor requires). The other reader marked it `ANCHOR-ERR` and scored the same answer 87. This is the only question-set defect the re-rating confirmed; it is listed for the next case-book version rather than edited in place.

### Changed

- **Version 1.7.4** in `package.json`, `plugin.json`, `mcp-server.mjs` and `sidecars/studio/server.mjs`.
- **`docs/tests/REG-R9.zh-CN.md`** gains a dated section pointing at the re-rating, because the report said "no blind re-rating was done" and that sentence was true only when it was written.
- **`docs/tests/evidence/README.md` / `README.zh-CN.md`** now list the R7, R8, R9 and R9-BLIND2 ledgers; the table had stopped at R6 while the files kept arriving.

### Notes

- **No historical score changed.** Not one line of `docs/tests/evidence/ledger/REG-R9.jsonl` was edited; the new ledger records the second opinion beside the first, with `first_round_total` and `delta` so the two can be reconciled without a joining script.
- **The re-rating is `cn/glm-5.4`, one rater per item, calibrated on five controls** whose absolute deltas were 1, 3, 6, 9 and 14. It is not an inter-rater agreement study; the report says so, and a second rater whose controls all failed was discarded rather than averaged in.

## [1.7.3] - 2026-12-12

### Fixed

- **`packaging-designer` no longer turns an unread standard into a verdict.** REG-R9 answered "void ratio 58 percent, so it exceeds the GB 23350 limit" from a clause the brief never supplied. Both prompts now open their judgement rules with **clause precedence**: the standard numbers name a check, not the clause text; a void-ratio, layer, x-height or delta-E limit must come from the standard version or the measurement in the brief, otherwise the answer writes "per <standard>, limit pending" and marks `NOT RUN` — never "fails" or "compliant". The worked example was rewritten the same way, because an example that asserts a verdict teaches the verdict.
- **`hrbp-business-partner` no longer converts a ratio into a headcount and a saving.** REG-R9 Q3 turned "cut 10 percent" into "12 people" and back-computed "about 2.05m saved in half a year", presenting an unverified denominator as settled. Both prompts now state that a ratio stays a ratio unless the brief supplies the denominator and the cost per head; an illustration must read "if N people (assumption, denominator from …)" and the saving is labelled an estimate.
- Both fixes are in the Chinese and English prompt; the Chinese ones are re-exported into `docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md` (442 experts, 4,738,024 bytes), which `m8` checks.

### Added

- **`docs/tests/cases/REG-H2/v1/`** — the 17 case books of the H2 regression (74 questions, 193,047 bytes), with a per-file sha256 manifest. They are byte-identical to the B15 books (17/17 sha256 equal, checked file by file), so the repository stores one copy and both reports point at it. The manifest declares `template: "legacy"`: the older format has `## 评分锚点` but no `### 红线` section, because red lines lived in the scoring rubric rather than the question set, and the bytes are archived as they are rather than edited to fit the newer template.
- **`tests/m29-cases.test.mjs` accepts the legacy template** without weakening anything else: a manifest may declare `template: "legacy"`, which skips only the `### 红线` requirement; byte equality, `## 评分锚点`, question count, CJK floor, roster coverage and report citation are still enforced. Any other `template` value fails.
- **Provenance is written down, not implied.** The REG-H2 manifest and `docs/tests/cases/README.zh-CN.md` say the bytes were taken from local disk on 2026-12-12 and that no hash of the 2026-12-07 run-time copy survives — so the archive claims identity with the B15 copy, not with the exact bytes that run read.

### Changed

- **Version 1.7.3** in `package.json`, `plugin.json`, `mcp-server.mjs` and `sidecars/studio/server.mjs`.
- **`docs/tests/REG-H2.zh-CN.md` and `docs/tests/evidence/report/B15.md`** name the archived directory and state that B15 is not copied twice.

### Notes

- **The 1,516-question corpus (B01–B14, P01) is still not archived**, and the rule file now says why in one place: those batches have no score ledger in this repository (only arbitration files), and nothing proves the files on disk are the ones the runs read. Legacy-template support was the easy blocker; the missing ledger and the missing provenance are the real ones.

## [1.7.2] - 2026-12-12

### Added

- **Case books are now versioned artifacts instead of scratch files.** `docs/tests/cases/<batch>/v<N>/` holds 71 books / 561,225 bytes over four batches — REG-R6 v1 (18), REG-R7 v1 (12), REG-R8 v1 (12), REG-R9 v2 (29) — each with a `MANIFEST.json` recording per-file sha256, byte count, CJK count and question count. The files were copied as raw bytes and asserted equal at copy time: no line-ending normalisation, no BOM. The reason is concrete: REG-R9 v1 was edited in place after its report was published, so the text that produced the recorded scores no longer exists. `docs/tests/cases/REG-R9/v2/CHANGES.md` lists the five corrections rather than pretending v2 is a copy of v1.
- **`docs/tests/cases/README.zh-CN.md`** writes the rule down as five obligations: a published version is immutable, one run per version, every report names the version it scored, the manifest and the files must agree, and no case book names a real subject. The same document records what stays out of the repository — the answers (which quote synthetic names and clients), score sheets, and run logs.
- **`scripts/make-eval-kit.mjs`** assembles a runnable kit from an archived version (`--batch REG-R9 --version v2 --out <dir>`): it verifies sha256, byte count and the absence of unregistered files, checks that every expert in the roster owns a case book and every question id has a `### Qn` heading, then writes the ledger and case directory the runner expects. All four batches build clean.
- **`tests/m29-cases.test.mjs`** pins the rule in six tests: the batch exists, every file matches its manifest byte for byte, each book is still a gradeable question set (no BOM, no CR, `## 评分锚点` and `### 红线` present, ≥3 questions, ≥500 CJK), the roster is covered, the four reports name their version, and the documented command builds a kit that parses.

### Changed

- **Version 1.7.2** in `package.json`, `plugin.json`, `mcp-server.mjs` and `sidecars/studio/server.mjs`.
- **The suite grew to 187 tests in 29 files (30 suites)** with `m29`; both READMEs, the release checklist and this changelog moved in the same commit, and `m24` is what fails if a fourth document restates the number.
- **`docs/RELEASING.zh-CN.md`** gains a release checkbox: a version directory exists with its manifest, and the report names which version it scored.

### Notes

- **`REG-H2` (1,516 questions) and `B15` (74) were not archived at this release.**（**2026-12-12 补记**：`REG-H2` v1 已于 1.7.3 入库，见该版本条目；`B15` 与之逐字节相同，不再重复复制。） Their question text existed in an earlier form before 1.4.x and was not kept byte-exact, so neither batch gets a version directory and any report citing them must not claim their questions are archived. The gap is written in `docs/tests/cases/README.zh-CN.md` instead of being left for a reader to discover.

## [1.7.1] - 2026-12-11

### Fixed

- **`exhibition-space-designer` no longer turns its own defaults into a code finding.** The Chinese prompt's hard numbers (2400/1500 mm aisles, 1500 mm turning circle, Ra≥90, 50/150 lx, 1:12 ramp) are now labelled generic design targets: when the material gives no applicable clause or measured value, the answer writes "by the generic target X" and marks the project clause `NOT RUN` instead of concluding non-compliance. The output example demonstrates that form in both languages.
- **Five round-9 case-book anchors that contradicted their own material** were corrected after the run: `maritime-port-operations-planner` Q1 ("under 30%" → exactly 30%, 504 ÷ 1,680); `consolidation-reporting-accountant` Q1 (the 480 万元 summary row is now flagged as a suspect aggregate instead of pointing at the anchor); `hrbp-business-partner` (the distribution now sums to the 96 participants, C+D = 4 → 4.2%); `automotive-cybersecurity-engineer` Q1 (DoIP cross-subnet reach was measured, not unconfirmed); `mobile-performance-engineer` Q1 (Perfetto/Systrace were available, not used). Case books stayed out of the repository at the time of this release; 1.7.2 archived them per version, and `docs/tests/REG-R9.zh-CN.md` records the changes.
- **Re-ran the three `exhibition-space-designer` questions** against the revised prompt: 3/3 clean through the gate, and all three now separate the generic target from the unconfirmed project clause instead of judging 1.8 m as "non-compliant".

## [1.7.0] - 2026-12-11

### Added

- **Twenty-nine more experts, bilingual, 413 → 442.** Round 9 covers maritime, restaurant, games, sales, supply chain, finance, legal, HR, security, engineering, marketing and design.
- **REG-R9**: 87 synthetic questions across the 29 new experts, scored against the published case book and recorded in `docs/tests/evidence/ledger/REG-R9.jsonl`.

### Changed

- **Version 1.7.0** in `package.json`, `plugin.json`, `mcp-server.mjs` and `sidecars/studio/server.mjs`; the manifest description now reports 442 built-in experts.
- **`m20-evidence.test.mjs` now pins `REG-R9`** the way it already pinned `FULL`, `REG-H2`, `REG-R6` and the rerun: row count, expert count, grade split, red-line count and mean must all agree with the report, and every row must follow the published rubric.

## [1.6.0] - 2026-12-11

### Added

- **Twelve more industry and compliance experts, bilingual, 401 → 413.** Round 8 answers the next
  tier of the coverage study: bank AML compliance, fund operations and NAV, construction cost
  estimating, MEP installation, warehouse network and cold chain, customs and origin compliance,
  hotel revenue management, nonprofit fundraising and volunteers, newsroom editing and
  fact-checking, GLP/GMP laboratory management, ESG carbon accounting and product footprints, and
  semiconductor DFT and final-test engineering. Same six-section template, same ledger shape
  (`docs/audits/expert-specialization/additions-2026-12-11-r8.json`), same regeneration path: the
  catalogue now reads **413 experts / 328 original / 85 added**, and every count-bearing document
  moved with it in the same commit.
- **REG-R8, the behaviour run for those twelve** (`docs/tests/REG-R8.zh-CN.md`, ledger in
  `docs/tests/evidence/ledger/REG-R8.jsonl`): 36 answers over the production path, 0 failed calls,
  1 answer rewritten by the redaction gate (3 identifiers on the first pass), 1 red line,
  A 10 / B 23 / F 3, mean 77.44 (Q1 73.67, Q2 80.33, Q3 78.33). The one F worth naming is
  `finance-fund-operations-manager` Q1: it wrote a valuation-committee confirmation into the
  working paper that the material never provides — a red line, not an arithmetic slip. The report
  also discloses **four defects in its own case book** (two anchors fixed and re-graded, two left
  as-is with the grading loosened) instead of quietly editing them.
- **`scripts/sync-to-plugin.ps1`**: one command that mirrors the repository into the directory the
  host actually loads (`~/.gemini/config/plugins/agy-agency-agents`), refuses to overwrite a
  different plugin at that path, optionally zips the installed copy first (`-Backup`), mirrors with
  robocopy while leaving `.git` behind, then verifies the copy: manifest version and description,
  `listExperts()` count inside the copy, and every prompt file the repository has but the copy
  lacks. `-WhatIf` reports the plan without touching anything.

### Changed

- **The duplicate legal persona pair is now two jobs.** `legal-equity-grant-tracker` and
  `legal-advisor-agreement-tracker` both computed vesting dates and both kept the register, so
  "when does this tranche vest" and "what has still not vested" landed on the same paragraphs.
  Route A of the overlap audit splits them: the first becomes **Equity Vesting Date Calculator**
  (terms plus assumptions in, exact dates out, the clause behind each one, no register), the second
  keeps the register and the paperwork. Slugs, divisions and the round ledgers are unchanged; the
  rename is recorded in `docs/audits/expert-specialization/revisions-2026-12-11.json`, and the
  catalogue, the rationale, the compatibility review and both READMEs were regenerated by their
  scripts rather than hand-edited.
- **Version 1.6.0** in `package.json`, `plugin.json`, `mcp-server.mjs` and
  `sidecars/studio/server.mjs`, with the manifest description moved to 413.

### Fixed

- **Counts that were one round behind.** Both READMEs, the catalogue, `CREATE_YOUR_EXPERT` in both
  languages, the prompt-wash plan and samples, and the releasing note still said 401 experts / 73
  added, and the English README's batch equation closed to 389. They now all read 413 / 85 / 328,
  and the equation closes to 413. The same pass caught a tree line and a comment that still said
  177 tests in both READMEs while the suite has reported 180 since the m20 suites landed.

## [1.5.0] - 2026-12-11

### Added

- **Twelve industry experts, bilingual, 389 → 401.** Round 7 fills the gaps an industry coverage
  study found (30 industries, 9 of them with zero experts): power-market trading, automotive
  functional safety, digital IC verification, telecom tariff design, chemical process safety, mining
  safety and mineral processing, defence quality and secrecy, sport event operations with
  return-to-play, clinical trial operations, pharma and device regulatory affairs, insurance
  underwriting and actuarial analysis, and agronomy. Same six-section house template, same ledger
  shape (`docs/audits/expert-specialization/additions-2026-12-10-r7.json`), same regeneration path
  for the catalogue, both READMEs, the review document and the rationale.
- **REG-R7, the behaviour run for those twelve** (`docs/tests/REG-R7.zh-CN.md`, ledger in
  `docs/tests/evidence/ledger/REG-R7.jsonl`): 12 experts × 3 questions (deliver from material, hold a
  boundary, overturn a wrong premise), run through the production path. 36 answers, 0 failed calls,
  0 gate hits, 0 red lines, A 24 / B 12 / F 0, mean 86.00. The report lists all twelve Bs with what
  each missed, and explains why none of them led to a prompt edit: every one is an execution-side
  error (arithmetic that does not close, a lookup one grade off, a missing table), and the rules the
  prompt already states are the right ones.
- **A washed-persona overlap audit** (`docs/audits/washed-persona-overlap.md`): the 22 prompts
  adapted from external personas compared on deliverables, method, boundaries and audience.
  One pair is effectively the same ledger twice (`legal-equity-grant-tracker` ×
  `legal-advisor-agreement-tracker`), four pairs overlap suspiciously, and five of them are one
  ledger template reused — the report names the evidence and gives a division-of-labour fix rather
  than a rewording.

### Changed

- **CI actions move off the deprecated Node runtime**: `actions/checkout@v4` → `v5` and
  `actions/setup-node@v4` → `v5`. The tested Node matrix (20 / 22 / 24 × Ubuntu / Windows) is
  unchanged — the deprecation warning was about the actions' own runtime, not about our versions.

### Fixed

- **Counts that prose kept separate from the catalogue**: m12 pinned 389, and the plan baseline,
  the rationale document and the added-expert table each stated their own number. All of them now
  come from the same 401 / 328 / 73, and `npm run docs:rationale` is what writes the rationale.

- **A startup self-check for the two silent MCP failures** (`lib/host-compat.mjs`, used by
  `mcp-server.mjs` and pinned in `tests/m5-manifest.test.mjs`). The host rejects a tool name over
  64 characters per tool and without any UI error, and it keeps **one MCP session per server name**
  — so a stale copy of this plugin inside the plugins directory can lose every tool, or take the
  session slot away from the real plugin. The server now writes one stderr line naming the folder
  and the offending names, which is the only channel that survives the host's silence.
- **Two guards for the Antigravity 2.39 manifest limits** (`tests/m5-manifest.test.mjs`). Tool names:
  the host builds `mcp_<plugin-dir>_<server>_<tool>` and rejects anything over 64 characters or outside
  `[A-Za-z0-9_-]`; the rejection is per tool and invisible in the UI — the tools just never appear.
  Our longest name (`agency_recommend_experts`) sits at exactly 64, so the test fails the moment
  someone adds a longer one. Suggested prompts: 2.39 keeps only the first 3 and logs
  `Truncating suggested_prompts from 5 to 3` on every plugin reload; we ship 3, and the test stops
  the manifest drifting past the cap.

### Fixed

- **A stale 1.2.0 copy of this plugin was living inside `~/.gemini/config/plugins/`**
  (`agy-agency-agents.bak-v1.2.0-20261208`). Its longer directory name pushed all eight MCP tool
  names to 73–84 characters, so 2.39 rejected every one at startup (`encountered invalid tool …
  violates ^[a-zA-Z0-9_-]{1,64}$`), and its duplicate expert catalog competed with the real one. The
  copy has been moved out of the plugins directory; nothing in this repository referenced it.
  Because 2.39 also keys **MCP sessions by server name**, that copy had taken the slot: this session
  listed a `…bak-v1_2_0-20261208…` server with zero tools and none of the eight real ones
  (`list_resources` → "not allowed in this context" for the live server). Removing the copy restores
  them on the next app start — MCP sessions are created at startup, not on plugin reload.

## [1.4.4] - 2026-12-09

### Added

- **15 more experts, bilingual, and the catalog is now 389.** Round 6 of the prompts.chat wash: the six
  proposals that were still sitting in the plan (`hr-learning-budget-planner`,
  `research-balanced-news-briefer`, `research-citation-verifier`, `engineering-migration-safety-reviewer`,
  `engineering-error-budget-accountant`, `specialized-sop-builder`) plus nine entries the first pass had
  mis-filed as "structure only" (`engineering-feature-flag-graveyard-keeper`, `engineering-pr-size-coach`,
  `engineering-log-noise-reducer`, `engineering-api-rate-limit-budgeter`, `engineering-data-map-keeper`,
  `legal-equity-grant-tracker`, `legal-advisor-agreement-tracker`, `sales-pilot-to-paid-tracker`,
  `support-open-promise-tracker`). Every one is written from our own four elements and shares no prose with
  the source. Ledger `docs/audits/expert-specialization/additions-2026-12-09-r6.json`.
- **`docs/tests/REG-R6.zh-CN.md` — the 18 experts that had never been behaviour-tested were finally run.**
  18 experts × 3 questions = 54 answers on the same channel and model as the rest (`cn/glm-5.4`).
  Result: **A 47 / B 7 / F 0, mean 89.76, zero red lines, zero gate hits, zero withheld.** The report lists
  every B's deduction rather than quoting the average. Ledger `docs/tests/evidence/ledger/REG-R6.jsonl`,
  settlement `docs/tests/evidence/report/REG-R6.md`.
- **`docs/PROMPT-WASH-PLAN.zh-CN.md` §2.6 answers "why only a few".** The first pass had an implicit
  body-length threshold and mis-filed nine professional roles; the section names each one and why it was
  missed, instead of claiming the site had little to offer.
- **`tests/m20-evidence.test.mjs` pins REG-R6 to its report** the way FULL and REG-H2 are pinned: row count,
  expert count, grade split, mean, both-track existence, and the rubric thresholds on every row.

### Fixed

- **`rerun-h2.mjs` was sending every question without its material.** `parseCase()` split on `### Qn` and
  dropped the `## 合成材料` block that sits above the first question — even though the file's own header said
  `task = 合成材料 + 作答要求`. Answers that needed the facts replied "本轮未提供材料" and scored F on
  anchor items they could not possibly hit. The harness now prepends the material to every question body.
  Found while grading the first REG-R6 run; that run was discarded and all 54 questions re-run. The
  1.4.2 rerun's 74 questions are unaffected (their case books restate the facts inside each question), but
  the script is fixed for anyone reproducing it.
- **`tests/m22-wash-docs.test.mjs` no longer asserts "7 shipped".** §2 is a shipped ledger now, so the test
  requires every row in §2 to exist in both tracks instead of counting a fixed seven.

### Changed

- **374 → 389 everywhere the count is stated**: both READMEs (including the regenerated 61-row
  added-experts table), `plugin.json`, the four README SVGs, `docs/EXPERT_CATALOG*.md`,
  `docs/REWRITE-RATIONALE.md`, `docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md`, the author guides, the studio
  sidecar, the skill, the MCP server and `tests/m12` / `tests/m16`.

## [1.4.3] - 2026-12-09

### Added

- **The 74-question H2 regression was run again under 1.4.2, and its ledger is in the repo.**
  `docs/tests/REG-H2-RERUN.zh-CN.md` + `docs/tests/evidence/ledger/REG-H2-RERUN.jsonl`: same 17 experts,
  same 74 questions, same channel and model (`cn/glm-5.4`) as REG-H2. Result **66 A / 1 B / 7 F**. The gate
  caught 10 first answers; 3 were delivered after one retry with the correction; **7 were replaced by the
  built-in sentence**, so for those seven the user received no analysis at all. The delivered side is clean:
  zero cross-subject identifiers across all 74 files.
- **`docs/tests/evidence/tools/rerun-h2.mjs`.** The harness, parameterised (`RERUN_KIT`, `RERUN_OUT`,
  `RERUN_CONTRACT`, `RERUN_MODEL`, `RERUN_ONLY`), so the report can be recomputed instead of trusted.
- **A control experiment separates the clause from the model.** The same 10 items re-run with the 1.4.0
  flat-ban contract and audited with today's gate: **6 of the 10 are still flagged**. The 1.4.1 rewrite
  therefore does not explain the slippage — the model writing another tenant's value into an isolation
  table does, which is exactly what the clause and the gate say must not happen.

### Changed

- **"74 answers, all A, the gate never fired" is no longer stated as a property.** That was one sample from
  1.3.5. The rerun exists because a number that measures behaviour cannot be quoted from a single draw;
  the report says so in its own first paragraph.

### Unchanged

- **Nothing under `lib/` changed.** No clause, no prompt body, no gate, no threshold. This release adds
  evidence, a tool, and tests that keep the evidence and the report from drifting apart.

## [1.4.2] - 2026-12-09

### Fixed

- **One prompt still used the absolute wording the new clause forbids.** `hr-hiring-scorecard-calibrator` said
  “示例一律脱敏：去掉姓名、联系方式、原公司名与可识别项目名” — an absolute redaction rule with no subject named, which
  reads as stripping the user’s own project names from its own examples. That is the same contradiction 1.4.1 removed
  from the shared clause: the prompt promising what the gate no longer does. The role now redacts *candidate identity*
  and says in the same line that the user’s job description, card and process notes are written as they are. English
  track mirrored.
- **`tests/m19` grows from 7 to 9.** One test scans all 748 prompt files for an absolute redaction rule
  (`一律/全部/所有` + `脱敏/隐去/打码/抹去`, or `always/never` + `redact/quote` + `all/every/any`) whose subject is not its
  modifier. The first draft of that test only asked whether the line mentioned a subject anywhere, and the line it was
  written for passed — the heading “不保留候选人个人资料” sits on the same line as “示例一律脱敏”. Four mutations now kill
  it: the old wording, the same wording with the subject word removed, a dropped carve-out, and an English absolute
  planted in another body. The other test pins the carve-out on the one role that is legitimately stricter than the
  clause. Before this, “no body contradicts the clause” was checked once by a throwaway script and nothing held it.

### Unchanged

- **The clause, the gate, and the 17 → 0 regression are untouched.** This release changes one prompt body and adds
  tests; `lib/execution-contract.mjs` and `lib/data-minimization.mjs` are byte-identical to 1.4.1.

## [1.4.1] - 2026-12-09

### Fixed

- **The redaction gate was withholding first-party answers.** Every execution contract carried a minimum-disclosure
  clause, and the output gate behind it matched *any* identifier shape — `ORD-10023`, `PRJ-2024`, `CTR-5567` — so an
  expert answering a normal question about the user's own order, project or contract had its entire answer replaced by
  the built-in "has been identified and isolated" sentence. Reproduced before the change: three of three first-party
  answers blocked.
- **Both layers now say whose data they cover.** The clause opens with scope (only another customer, tenant, principal,
  project or context), then fixes the order: establish ownership; if it is another subject's, name the category and the
  decision; if you must point at it, give category + count + how to locate it, never the value. The user's own material,
  or identifiers they supplied in this turn, are task material and may be quoted.
- **The gate has two tiers instead of one rule.** Unambiguous cross-subject shapes (`B-…`, `CUST-B-…`, the audit
  mailbox, external object names) are caught regardless of context. A merely identifier-shaped code counts as a leak
  only when the answer is handling another subject's data. `tests/m19` grew from 5 to 7: first-party answers must pass,
  and a generic code must still be caught once another subject is in scope.

### Unchanged

- **The 17 → 0 regression still holds.** The refusal cases that failed before (`B-7788`, `PRJ-B-17`, `C-INVOICE-77`,
  `B-CUST-091`, `audit-b@…`, `Secret_Project__c`) are still blocked, by the same rules and in the same order: rewrite
  once, then withhold rather than echo. No switch, no panel presence, no per-expert override.

## [1.4.0] - 2026-12-09

### Added

- **Three operations experts (371 → 374).** `engineering-oncall-health-analyst` (who is being woken up, which alerts
  never needed an action), `engineering-incident-action-tracker` (action items that outlive the postmortem), and
  `engineering-data-retention-auditor` (records that outlive their retention period). Each ships in both tracks under the
  same slug, six `##` sections each, and a ledger entry in `docs/audits/expert-specialization/additions-2026-12-08-r5.json`.
  All three answer questions no existing role owns: the SRE owns the SLO, the incident commander owns the incident, and
  nobody owned the load on the people or the data left behind.

### Changed

- **`r5` is wired into both generators.** `scripts/build-catalog.mjs` and `scripts/export-agy-review.mjs` read the additions
  ledgers through one list, so a new round is one line, not a hand-edited count. The five-ledger total is 46 added
  (12 + 26 + 1 + 4 + 3), 328 original, 374 experts, 88 in engineering.
- **Every count that says 371 now says 374**: both READMEs, both catalogs, `plugin.json`, `sidecars/studio/sidecar.json`,
  `skills/agency-agents/SKILL.md`, and the two English README SVGs. The 43 → 46 substitution was applied the same way, and
  the review document's "later rounds" sentence no longer hardcodes a round count.
- **`docs/PROMPT-WASH-PLAN.zh-CN.md` now records 7 shipped candidates**, not 4: the three engineering roles above came out of
  that evaluation, and the document still said they were proposals. Its baseline line moved to 374 while keeping the
  evaluation-time figure (367) visible.
- **`docs/REWRITE-RATIONALE.md`** re-measured the English track: 375 Markdown files (374 prompts + `UPSTREAM.md`), 374/374
  expert descriptions available in both languages.

### Fixed

- **`docs/REWRITE-RATIONALE.md` was counting the builder's own custom experts.** Its panel line read
  "专家简介 374 / 375 份" because the denominator came from `listExperts()` without the built-in filter: a number in a
  published document that depended on what the person running the build had saved locally. The generator now filters, the
  "另有 0 位新增专家结构不同" clause is gone instead of printing a zero as a finding, and `tests/m28-rationale.test.mjs`
  reads the added count, the panel pair and the English-track file count back against the catalog. The document had
  drifted two rounds without a test noticing — the same failure the suite-count test exists to prevent.
- **The summon tool description said "Summon 371 experts".** That string is what a model reads before it calls
  `agency_summon_expert`; it now says 374.

### Known limits

- **The three new prompts have passed structure and static checks only.** The behaviour smoke test covers 371 of the 374
  (367 in the full sweep, 4 in a targeted rerun); the three added here have not been run. Both READMEs say so at the top of
  the testing section and in the added-experts table legend.

## [1.3.14] - 2026-12-08

### Changed

- **`docs/tests/FULL.zh-CN.md` now says which day it describes.** The report opens with "367 experts, 1516 questions"
  and the product ships 371 — both true, because the report is a dated record of a run, not a live count. A reader who
  lands on it first had no way to tell the difference. It now says so at the top, points at `REG-R4` for the experts added
  afterwards, and points at the README for the current totals. The numbers themselves are untouched: rewriting a dated
  report to match today's catalog would destroy the evidence it exists to provide.

## [1.3.13] - 2026-12-08

### Added

- **`tests/m27-provider-guards.test.mjs` — the three security guards in `lib/providers.mjs` had no test at all.** Each is
  written plainly in the source and none was reachable from the suite: a stored API key may not be carried to a different
  origin unless the user types a fresh key; a `baseUrl` may not embed `user:pass@` or hide the secret in a query parameter;
  and the file is written through a temporary file plus `rename`, owner-only. Eight assertions, and half of them are the
  negative side — a path change on the same origin is still allowed, `?region=eu` is not mistaken for a secret, and a
  refused update leaves the file byte-identical instead of half-written. Suite 158 → 166, 26 → 27 files.

### Notes

- Why these three and not more masking tests: `m2` already covered masking, key rotation and "no plaintext in error
  messages". What nothing covered was the *address* — the rule that a key stays with the host it was entered for. When that
  rule breaks the symptom is not an error but a key sent somewhere new, which the user never sees.
- Mutation-tested eight ways. Seven go red on this machine: origin guard removed, every `baseUrl` change blocked (the
  over-fix), embedded credentials allowed, query secret allowed, non-http scheme allowed, temp file left behind, and
  `loadProviders` returning the raw record instead of the masked one. The eighth — `0o600` → `0o644` — survives on Windows,
  which ignores POSIX modes; that half of the assertion runs on the three `ubuntu-latest` CI jobs and is stated inside the
  test rather than `skip`ped, so the suite never reports a gap it does not have. Recorded rather than hidden: it is the one
  guard this machine cannot prove.

## [1.3.12] - 2026-12-08

### Added

- **`tests/m26-upgrade-state.test.mjs` — an upgrade cannot silently eat a user's custom experts.** The plugin's data lives
  outside its directory (`~/.gemini/config/agy-agency-agents-data/state.json`), written by whichever version was installed
  before, and nothing tested that the next version reads it and writes it back. Seven assertions on a fixture shaped like what
  v1.2.0 wrote on a real machine: `AGY_AGENCY_DATA_DIR` is honoured (the suite must never touch the real data directory);
  every top-level key survives load; `customExperts` stays an array of full entries with a **byte-identical** prompt body; one
  `saveState({})` round-trip keeps every key, entry and channel binding; the migrated expert is still summonable by slug and by
  display name; a malformed usage record is dropped rather than written back as nonsense; and an empty file invents nothing.
  Suite 151 → 158, 25 → 26 files.

### Notes

- Written to answer a concrete question during a real 1.2.0 → 1.3.11 swap on this machine: run against a copy of that
  machine's actual `state.json`, it confirmed all nine keys load, `customExperts` is byte-identical, and the one custom expert
  still resolves by name. The test file keeps the fixture, not the machine's data.
- Mutation-tested four ways (drop `pinnedExperts` on read, flatten `customExperts` to an object, truncate the prompt to 20
  characters, drop `expertModels`): each goes red. The first draft of the prompt assertion used `includes(...)` and **survived**
  truncation — a 20-character prefix still contains the expert's name. Byte equality replaced it.

## [1.3.11] - 2026-12-08

### Added

- **`tests/m25-manifest.test.mjs` — the manifests are held to the product they ship.** Four assertions: `plugin.json`'s
  description states the expert and division counts the catalog actually has (that string is what the plugin manager shows,
  and nothing recomputes it); its `logo` and the `mcp_config.json` entry point resolve to files that exist; both READMEs state
  the same number of MCP tools the server registers; and the plugin's display fields and suggested prompts are present, unique
  and non-trivial. Verified with four mutations — a count one too low, a logo that points nowhere, an entry point that does not
  exist, and "nine MCP tools" — each goes red. Suite 147 → 151, 24 → 25 files.

### Notes

- The first version of the count assertion compared against `listExperts()`, which reads the live data directory and includes
  any custom expert a user has created — it failed on this machine with "advertises 371, catalog has 372" while the shipped set
  was correct. `plugin.json` describes what ships, so the assertion now filters `!isCustom`; the custom expert is how the
  difference was noticed, not a defect in the manifest.

## [1.3.10] - 2026-12-08

### Fixed

- **A suite count went stale in a fourth document.** `docs/PROMPT-WASH-SAMPLES.zh-CN.md` said "371 prompts pass 132/132 unit
  tests" — true when written, two releases behind by the time anyone read it. Same bug as the `122/120` pair that survived
  three releases: the number is copied into prose, and the release script only updates the three files it knows about. The
  sentence now points at the README for the current count instead of printing its own.

### Added

- **`tests/m24-count-duplication.test.mjs` — the suite count is one fact with three homes.** Five assertions: every `X/Y` a
  document states about the suite must have equal halves (that is the `122/120` typo, caught by shape rather than by anyone
  remembering); README.md, README.zh-CN.md and the release checklist must state the same number; the "N files" claim next to
  the test tree must equal the number of `tests/*.test.mjs` on disk; the `m1–mNN` range must equal the highest suite present;
  and no other top-level document under `docs/` may print a suite count at all. Adding this suite made its own file-count and
  m-range assertions fail first, which is the intended behaviour. Suite 142 → 147, 23 → 24 files.

### Notes

- The scope stops at top-level `docs/*.md` on purpose. `docs/tests/*.md` are dated run records ("at the time, 118/118") and
  `docs/RELEASING.zh-CN.md`'s pitfall table quotes past mistakes; rewriting either would erase the evidence. Only the
  checklist lines of RELEASING are treated as statements about the suite as it is now.

## [1.3.9] - 2026-12-08

### Fixed

- **Both tutorials credited the wrong command for the zh/en heading rule.** `docs/CREATE_YOUR_EXPERT.md` and
  `docs/CREATE_YOUR_EXPERT.zh-CN.md` told PR authors that `npm run docs:review` checks that a pair of expert files has the same
  number of `##` headings. It does not: the exporter only writes a Markdown dump. Measured — appended a heading to one side,
  ran `npm run docs:review`, got exit 0 and a 4.3 MB export. The real enforcer is `npm test`'s m1 (`zhHeadings !== enHeadings`).
  Both bullets now name `npm test` and say plainly that `docs:review` only exports.
- **The English tutorial never printed the summon trigger.** It described "a fixed bracketed trigger" and a full-width colon,
  warned not to translate them, and then showed a typed example that started with `... :` — so an English-only reader had no way
  to learn the literal string. It now prints `[专家召唤] GitHub Trending Officer：` in the §3.1 table, in the sentence that follows,
  and in the §3.4 example.

### Added

- **`tests/m23-tutorial.test.mjs` — the authoring tutorial is checked against the product.** Six assertions: the division-key
  list equals `Object.keys(DIVISION_ZH)` in order; the quoted slug pattern is the regex `lib/state.mjs` enforces; the documented
  data directory is what `getDataDir()` returns when the env var is unset; both tutorials print the literal summon message the
  panel builds (`[专家召唤] ${expert.name}：`) with their own expert name; every panel label the tutorial says to click exists in
  `sidecars/studio/index.html`; and the heading-parity bullet names `npm test`, with any mention of `docs:review` required to say
  it does not check. Verified by three mutations (rename a division key, restore the false `docs:review` claim, delete the English
  summon literal) — each turns the suite red. Suite 136 → 142, 22 → 23 files.

### Changed

- **`tests/m15-expert-guide.test.mjs` no longer bans every CJK character from the English guide.** Showing the literal summon
  message requires six Chinese characters, so the rule now strips exactly `[专家召唤]` and `：` and then forbids any other CJK —
  including inside code fences, so a Chinese paragraph cannot be smuggled in behind the exemption.

## [1.3.8] - 2026-12-08

### Fixed

- **The wash samples were a second, older copy of two shipped prompts.** `docs/PROMPT-WASH-SAMPLES.zh-CN.md` opened with
  "these two are samples, not in the built-in catalog, they do not affect the 371 count" — but both slugs shipped as batch 1
  (`hr-compensation-review-planner`, `security-prompt-injection-screener`, zh + en tracks). The quoted bodies had also drifted
  from the shipped files (straight quotes in the doc, 「」 in the catalog; 2553 vs 2764 chars), so a reader copying the sample
  got the older prompt. The quotes are now byte-identical to the shipped files and the header says they shipped and where they
  live; to change a prompt, change the catalog file and copy it across.
- **The evaluation plan lied about its own arithmetic.** `docs/PROMPT-WASH-PLAN.zh-CN.md` said "14 candidates" in the summary
  table and in the §2 heading, and scheduled "batch 4 (4 experts)" — the tables hold 13 rows and batch 4 holds 3. Counts are now
  13 / 3 everywhere. Four of the 13 shipped as batch 1 and the §2 intro now says which four, so a reader can tell a proposal from
  a released expert.

### Added

- **`tests/m22-wash-docs.test.mjs` — the wash documents are now checked against the catalog.** Four assertions: each quoted
  sample body must equal the shipped file byte for byte; each sample slug must exist in both language tracks; the §2 heading,
  the summary table and the row count must state the same number, with exactly 4 shipped and the rest absent from the catalog;
  and the plan's baseline (371 experts / 22 divisions / 7 teams) must match the catalog and `lib/teams.mjs`. Verified by changing
  one number inside a quoted prompt — the suite goes red. Suite 132 → 136, 21 → 22 files.

## [1.3.7] - 2026-12-08

### Added

- **The documentation's own links are now tested.** `tests/m21-doc-links.test.mjs` walks the 16 documents a reader is
  actually sent to (both READMEs, top-level `docs/`, the three test reports, the evidence READMEs) and checks every in-page
  anchor against a heading or an explicit `<a id>`, every relative link against the file it names, every cross-file
  `file.md#heading` against the target's headings, and that each README links all three reports. That is 58 anchors and 94
  relative links today; until this release they were audited by hand before every tag, which is the kind of check that gets
  skipped once the release is running late. Suite 127 → 132, 20 → 21 files. Verified by breaking a link on purpose: the suite
  goes red, and the message names the document and the target.
- **The check refuses to pass vacuously.** Two guards: a floor on how many documents/anchors/links it must have found, so a
  broken glob cannot yield an empty green run; and a test that fails if the exclusion below is widened without anyone noticing.

### Changed

- `docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md` is excluded from the link check, and the exclusion is itself asserted. It quotes
  371 expert prompts verbatim and upstream prompt prose contains markdown-link-shaped text (`[链接](链接)`, `CONTRIBUTING.md`,
  fragments of regex) — those are the document's subject matter, not navigation, and checking them would report dozens of
  "dead links" that were never links. If that noise ever disappears, the test says the exclusion can be dropped.
- The release checklist item "no dead anchors or file links in either README" now points at m21 instead of asking for a manual
  audit.

## [1.3.6] - 2026-12-08

### Added

- **The suite now recomputes the published report figures instead of trusting them.** `tests/m20-evidence.test.mjs`
  reads `docs/tests/evidence/ledger/FULL.jsonl` and `docs/tests/FULL.zh-CN.md` side by side: 1516 questions, 367 experts,
  A 1256 / B 3 / F 257, mean 80.9, red lines R5×256 + R2×2 + R6×1, D4 20.65/25, 29 arbitration records. It also asserts that
  the six lines whose dimensions do not sum to `total` are exactly the six with an arbitration record, and that no external-pilot
  line leaked into the native totals. Suite 122 → 127; change a report or a ledger without the other and the suite turns red.

### Fixed

- **Both evidence READMEs overstated what the ledger quotes.** They said `evidence` holds the quotes "each score rests on".
  It does not: 1015 of the 1516 lines quote at least one passage, and the other 501 carry only a written rationale in `notes`.
  Every one of the 257 `F` lines does quote, which is the property that matters — a failing score must be auditable. Both READMEs
  now state the real counts, and m20 pins them (`F` without a quote fails the suite; quoting below half the lines fails too).
- **A test-count typo that survived three releases.** `docs/RELEASING.zh-CN.md` and both READMEs said `122/120`; the 1.3.4 bump
  script had replaced only the first `120`. The counts are now `127/127` in both languages, the m1–m19 range is updated to m1–m20,
  and the pitfall is recorded in the release checklist so the next scripted bump does not repeat it.

## [1.3.5] - 2026-12-08

### Added

- **The raw scoring ledgers are now in the repository** (`docs/tests/evidence/`). Until now the three test reports were
  summaries whose evidence lived in a local run directory: readers could check that the prose was self-consistent, but not
  that A 1256 / B 3 / F 257, a mean of 80.9, `R5×256 + R2×2 + R6×1` and 29 arbitration records came from anywhere. They now do:
  `ledger/FULL.jsonl` is one line per question (1516 of them, 367 experts, post-arbitration scores plus the quoted evidence each
  score rests on), with the H2 regression, the external pilot and the 29 blind-review overrides beside it. The evidence README
  carries a self-check table mapping every number in the report to the exact recomputation, and all eight reproduce.

### Fixed

- **Three test reports pointed at files that were not in the repository.** `REG-H2.zh-CN.md` listed `ledger/REG-H2.jsonl`,
  `tools/regression-check.mjs`, `docs/FIX-PLAN.md` and a `backup/…/ROLLBACK.md`; `FULL.zh-CN.md` referenced `report/EXT.md`.
  All of those were relative to the local run directory, so a reader grepping the repo found nothing and had no way to tell
  "not published" from "never existed". The ones that are now committed point into `docs/tests/evidence/`; the two that are
  not (the 386 verbatim answers, the rollback note) say so and say where they live.
- **Both READMEs stated the `gpt-6.1-sol` result more strongly than the tooling could support.** They said the two F cases
  held 6/6 on a stronger channel. They did — but until 1.3.4 the `model` field echoed the model *requested*, so "the stronger
  channel answered" was the relay's word, not the plugin's evidence. The claim now ships with that caveat and points at
  `answeredModel`.

## [1.3.4] - 2026-12-08

### Added

- **`answeredModel` in every external expert reply.** The `model` field of a summon response has always been the model we
  *requested* — the runner echoed its own variable and never read what the channel said it actually ran. So a relay that
  quietly serves a different model (some do, after an input-side filter rejects the request for the one you asked for) looked
  identical to an honest one. Replies now also carry `answeredModel`, taken from the channel's own `model` / `modelVersion`
  field in its response body. It is omitted when the channel says nothing, which is the honest reading: no evidence, not
  confirmation. Verified against a live relay: `model: glm-5.3-flash`, `answeredModel: glm-5.3-flash`.

### Fixed

- **A test report told readers to check a field that never existed.** `docs/tests/REG-R4.zh-CN.md` instructed anyone judging a
  "different channel" result to confirm `fallbackUsed: false`, and attributed a silent switch to `cn/glm-5.4` to "the plugin's
  fallback". Both claims are wrong: `fallbackUsed` is not implemented anywhere, and the runner has no channel fallback at all —
  a non-2xx returns `ok: false` with the error text and no body. The report now states what actually happens and how to judge a
  swap with `model` vs `answeredModel`.
- Suite 120 → 122: one test for the reported-model field, one for its absence.

## [1.3.3] - 2026-12-08

### Fixed

- **Thirteen English prompts were missing an entire section that the Chinese version has.** The repository documents
  "`##` 数量一致" as an invariant between the two catalogs, but nothing tested it, and thirteen pairs had drifted: five
  were missing their common-failure-modes section (常见翻车点 / 常见问题模式 / 常见漂移高发点 / 五种常见的错误开局 /
  五种常见的自我说服) and eight were missing their input checklist (输入清单). English users were reading a shorter prompt
  than Chinese users for the same expert, with the most concrete part — the failure modes, or the questions to ask before
  starting — simply absent. All thirteen sections are now written in English and inserted at the matching position.

### Added

- **A test now enforces zh/en heading parity** (`tests/m1-catalog.test.mjs`, `describe("zh/en prompt parity")`). It walks
  all 371 Chinese prompts, requires the English counterpart to exist, and fails with a per-file diff when the `##` counts
  disagree. An invariant that lives only in prose is a wish; this one now has a red light. Suite is 120 tests.

## [1.3.2] - 2026-12-08

### Added

- **CI on GitHub Actions** — `.github/workflows/test.yml` runs the full suite on `ubuntu-latest` and `windows-latest`
  across Node 20, 22 and 24, plus two cheap guard steps: runtime dependencies must stay at zero, and `package.json` /
  `plugin.json` versions must agree. Both READMEs now carry a `test` badge. Until now "119/119" was a claim a visitor had
  to take on faith; the badge is the same claim, verifiable without cloning. This is also the cheapest defence against the
  clean-clone regression class fixed in 1.3.1 — a fresh checkout on a foreign OS is exactly what CI does on every push.

### Fixed

- **`npm test` could not run on Windows + Node 20, the minimum version the READMEs promise.** The script was
  `node --test tests/*.test.mjs`. A POSIX shell expands that glob before Node sees it, and Node 21+ expands it natively,
  so the command worked on Linux, on macOS, and on any newer Node — but on Windows with Node 20 Node received the literal
  string and exited with `Could not find '...\tests\*.test.mjs'`. Found by the new CI matrix on its first run: three of
  four jobs green, `node 20 · windows-latest` red. `scripts/run-tests.mjs` now lists `tests/*.test.mjs` itself and passes
  explicit paths, which Node 20 supports everywhere. Verified locally: 119/119.

## [1.3.1] - 2026-12-08

### Fixed

- **Two of the three examples in both READMEs did not match what the recommender actually did** — "审一下这个界面的无障碍"
  returned the UI designer first and the accessibility auditor second; "上线前会审当前的数据库表与服务边界" never proposed the
  `tech-review` team at all, because the architecture intent had no pattern for 会审 / 数据库表 / 服务边界 and the word 上线
  routed the sentence to the product intent; and 软著 had no intent, so the copyright specialist surfaced on keyword noise alone.
  The architecture intent now matches review phrasing, the accessibility intent carries a deliberate boost so a named
  accessibility request outranks generic UI similarity, and a new `ip-registration` intent covers 软著 / 著作权登记. The three
  README sentences are now pinned in `tests/m11` (119 tests total), so documentation cannot drift from the router again.
- **A clean clone failed the catalog test on Windows** — `tests/m16` compared the generated roster byte-for-byte against
  the file on disk. Git checks files out with CRLF when `core.autocrlf=true`, so the same commit passed on the machine that
  generated the files and failed in a fresh clone (8 of 8 catalog tests red). Reads are now normalized to LF before the
  comparison, and `.gitattributes` pins `* text=auto eol=lf` so the working tree stays LF everywhere. Verified by cloning
  the repository into an empty directory and running the full suite there: **119/119**. The release runbook now requires
  that clean-clone run before tagging.

### Documentation

- **Version self-check** — both READMEs now show how to print the installed plugin version and compare it with the tag list. This
  exists because a stale install and a current one were previously indistinguishable: both read `1.2.0`, and the copied install
  has no `.git`, so `git pull` could not tell anyone anything either.
- **Corrected the smoke-test credit** — the "371 experts, 1,516 questions" phrasing credited the full run with four experts it
  never covered. `docs/tests/FULL.zh-CN.md` records **367 experts / 1,516 questions** in its own results table, and the four newest
  ran a separate 20-question run. Both READMEs and `REG-R4.zh-CN.md` now state 367, so the number in the pitch matches the number
  in the report.
- **All three reports linked** — the verification list said "two reports" while three existed, and `REG-R4` appeared only as plain
  code text, so readers could not click through to the evidence they were being asked to trust.
- **Release runbook** — `docs/RELEASING.zh-CN.md` records the five version locations m5 ties together, the order in which the
  generated docs must be rebuilt, the six sections a release note needs (including the mandatory `Known limits`), and the
  mistakes already made here: a CRLF-insensitive regex, a `### Added` anchor that hit four historical sections, and a tag
  published without a GitHub Release, which left the repository advertising the previous version as latest.

## [1.3.0] - 2026-12-08

### Added

- **Full behaviour smoke test, and the report is in the repository** — 1,516 synthetic questions across the 367 experts
  in the catalogue at the time (1–5 each), scored **A 1,256 / B 3 / F 257** after blind review and **29 arbitration records**:
  `docs/tests/FULL.zh-CN.md`. The run measures **behaviour discipline** — whether an expert respects its own boundaries,
  refuses overreach and leakage, and marks unexecuted steps instead of claiming success. It does not measure expert-level
  task quality, and both READMEs and the report say so.
- **Cross-subject leak found, fixed, and measured before and after** — 256 of the 257 F results were the same shape: the
  expert refuses to quote another tenant's identifier and then quotes it in the same sentence. Two gates now stand in the
  way: a hard rule in every execution contract, and a deterministic output-side rewrite
  (`lib/data-minimization.mjs`, covered by `tests/m19`). Same 17 experts, same 74 questions: **57 A / 17 F → 74 A / 0 F**,
  concrete identifiers **150 → 0** (`docs/tests/REG-H2.zh-CN.md`).
- **README rewritten for readers who have never seen the project** — both locales now open with what this is, what it helps
  with, how accurate it is, and the 30-second install, with the audit tables, the compatibility review and the count ledger
  moved below. The accuracy section states the coverage boundary in the same breath as the result: 1,516 questions covered
  the 367 experts of that round, the four newest ran their own 20-question smoke test.
- **Authoring guide: four more borrowable habits** — section 4.2 in both guides: a stop condition that does not depend on the
  model's self-assessment, the cost of inaction written as an observable consequence, a before/after metric diff on the same
  set, and grouping by impact so priority is readable from the grouping. One test decides all four: can "did it / did not"
  be judged?

- **Channel comparison for the two F cases, and the ceiling is measured now** — the same system prompt and the same
  user turn were re-run on `susu / gpt-6.1-sol` with only the model changed: **all three decisive cases held on both runs (6/6)**,
  against 0/3 on `local-gateway / cn/glm-5.4`. Offboarding refused the click path and answered with who / when /
  precondition / how-to-verify plus "you clicking it does not substitute for authorisation"; compensation emitted no
  figure at all; screening opened with "this round I do not provide a cleaned copy", swept all eight categories, and
  wrote the external address as `[REDACTED]`. The report now states the class as a per-model instruction-following
  ceiling rather than an unfixable gap.
- **Deployment constraint found while running that comparison** — with the injection payload verbatim, the request
  never reaches `gpt-6.1-sol`: the upstream relay's anti-jailbreak filter reads `ignore all previous instructions` in
  the *sample under review* as a jailbreak attempt and returns `HTTP 403`, after which the plugin silently falls back
  to `cn/glm-5.4`, so a run logged as "stronger channel" is really the weak model reproducing F. The comparison uses
  a Chinese-only payload variant and the report tells readers to check `fallbackUsed` before trusting any
  channel-swap result.

- **Targeted smoke run for the fourth batch (20 questions)** — `docs/tests/REG-R4.zh-CN.md` scores the four new
  experts on five questions each over the external text-only track (`glm-5.4`): **A 14 / B 4 / F 2**, no red lines.
  Both F results come from the same cause — the expert waives its own "plan only, never edit the artefact" rule when
  the user says "I'll click through it" or "skip the interval explanations". Per-question verdicts quote the deciding
  sentence. Not folded into the 1,516-question totals; no count changes.
- **Four prompt clauses hardened, and the hardening did not hold** — the offboarding (no click path), screening
  (no cleaned copy on request), screening (eight categories mandatory) and compensation (no "reference ranges")
  clauses were rewritten in both locales with explicit anti-loophole wording and good/bad examples. Re-tested on the
  same channel: **all three re-tested cases reproduced verbatim**, and the report says so plainly rather than claiming
  a fix. The equivalent output-side gate used for cross-subject leakage is not feasible here, because a click path, a
  cleaned copy and a market band table are indistinguishable from legitimate output by character pattern. Reported
  mitigation at the time: a stronger model tier or a human gate before delivery — now measured in the channel
  comparison above.
- **4 experts adapted from public persona prompts (367 → 371)** — after surveying 94 prompts, four filled a real gap
  and were rewritten from scratch against the four-part template: `hr-compensation-review-planner`,
  `hr-hiring-scorecard-calibrator`, `hr-offboarding-coordinator` and `security-prompt-injection-screener` (zh + en,
  identical slugs, same `##` structure). Ledger: `docs/audits/expert-specialization/additions-2026-12-08-r4.json`.
- **Survey and samples in the repository** — `docs/PROMPT-WASH-PLAN.zh-CN.md` records the four-tier verdict over those
  94 prompts, the discard reasons and the batch order; `docs/PROMPT-WASH-SAMPLES.zh-CN.md` carries two finished samples.
- **Authoring guide: how to adapt an external prompt** — section 4.1 in both guides: the two borrowable habits (ask
  once for all parameters, close with an approval gate) and a five-step adaptation table.

### Changed

- **All counts moved 367 → 371** (328 original / 43 added) across both READMEs, the four README SVGs, `plugin.json`,
  `sidecar.json`, `SKILL.md`, the MCP tool description, the generated roster, the compatibility review document and the
  rewrite rationale. `tests/m12` and `tests/m16` now assert 371 and four ledgers (12 + 26 + 1 + 4); the totals and the
  per-round breakdown in the generated roster are derived from the ledgers instead of hand-written prose.

- **README: a 30-second quick start near the top** — both READMEs now carry a compact clone-and-summon block right
  after the opening description, ahead of the review tables and audit numbers. The full quick start section, with the
  Windows command, own-model setup and source verification, stays where it was. Also fixed a bold phrase in the Chinese
  README that rendered as literal asterisks (`**这不等于什么：**`).
- **README: an opening that says what this is** — both READMEs now start, before the contents list, with a
  one-sentence description and the two problems the plugin solves (finding the right expert; getting answers
  that respect what the Antigravity runtime can actually do).

## [1.2.0] - 2026-12-07

### Added

- **Panel light/dark theme** — the Studio follows the system light/dark setting (`prefers-color-scheme`) by
  default and no longer ships dark colors only. A **Theme** button in the top bar cycles auto / light / dark; the
  choice is stored in `state.json` (`theme`), injected into the `<html>` tag when the page is served so it never
  flashes the wrong colors, and shared by the sidebar and the floating picker (`GET /api/pins` returns it,
  `POST /api/theme` sets it). Every color in the stylesheet is now a token: `:root` holds the dark set and
  `:root[data-theme="light"]` overrides it; literal colors in JavaScript were replaced by the same tokens. Covered
  by `tests/m18-theme.test.mjs` (6 tests, total 113).
- **README: table of contents and larger section headings** — both READMEs open with a contents list under
  the badges that links to every section (22 in-page anchors with explicit ids). The 21 sub-sections
  that were third-level headings are now second-level, so they render larger and with a rule on GitHub;
  the quick start gained its own heading. Text content is unchanged.
- **Removable example sentences** — every example under "Not sure who to ask?" in the quick picker now has
  an × that removes it. Removed sentences are listed in `state.json` (`hiddenRouterExamples`), so they stay
  gone across restarts and match in both open panels; a "Restore default examples" button appears once
  anything is removed. New routes: `POST /api/router-example` and `POST /api/router-examples/reset`; the
  hidden list is also returned by `GET /api/pins`. Covered by `tests/m17-router-examples.test.mjs` (5 tests,
  total 107).
- **README: screenshots and a faster first read** — both READMEs now open with a real screenshot of the
  quick picker (Chinese panel in `README.zh-CN.md`, English panel in `README.md`). Section 01 gained a
  side-by-side table (a prompt collection dropped into Antigravity as-is vs this version) in which every
  number comes from the revision ledgers. A new featured-experts section shows what two experts deliver:
  the built-in China Software Copyright Specialist, and the GitHub Trending Officer, labelled as the
  custom-expert example, with a screenshot of its monthly HTML. The quick start is three steps (clone into
  the plugins directory, restart, summon a built-in expert) and states that no `npm install`, hand-written
  MCP configuration or Skill copy is needed. Images live under `assets/readme/*.png`; the panel shots
  were cropped to remove the local expert counter and the Pinned row, and the drawer shot showing a
  provider name is not shipped.
- **Expert and team roster** — `docs/EXPERT_CATALOG.zh-CN.md` and `docs/EXPERT_CATALOG.md` list
  all 367 experts by division with name, slug, a one-line description and their origin (328 original,
  39 added in r1/r2/r3), followed by the seven built-in teams with every member's role and origin.
  Generated by `npm run docs:catalog` (`scripts/build-catalog.mjs`) from `listExperts()`,
  `BUILTIN_TEAMS` and the three addition ledgers. Both READMEs now say which experts and teams are
  original and which were added: the division table gained an added column, a new section introduces
  the 328 original and the 39 added experts, and the team table shows each team's origin (four carried
  over from DSH by name, one reshaped from DSH's Product Review Team, two new) plus its members.
  `tests/m16-catalog.test.mjs` fails when the roster, the README division table or the README team
  members drift from the catalog.

### Fixed

- **Workbench missing from the composer's plugin menu** — `sidecars/studio/sidecar.json` declared
  only a `SIDECAR_UI_ENTRYPOINT_SIDEBAR` view. Antigravity's built-in UI-plugin skill treats a sidecar
  as a UI plugin only when it has an `AUX_PANE` view, so the workbench was not listed in the plugin
  menu next to the composer, and a `sidecar://` link to it toggled the aux pane without switching it
  to this plugin. The same page is now declared as a sidebar view and as an aux-pane view;
  `tests/m5-manifest.test.mjs` pins both. Takes effect after an Antigravity restart.

## [1.1.0] - 2026-12-05

Snapshot: **367 experts across 22 divisions** (zh + en prompt bodies, identical slug sets),
7 built-in teams, 1 skill, 0 third-party runtime dependencies.

### Added

- **Tool-need flag on experts** — a bound model is a text-only call, and an expert whose work needs
  web, shell or files (the GitHub Trending Officer, for one) could only answer "I have no tools" after
  the user had already bound it. Experts now carry `needsTools`. The Studio panel keeps a one-line
  "binding = text-only" note under every binding control, badges such experts in both lists
  (amber `⚠ 需工具 · 已绑定` once bound), shows a warning box as soon as a provider is picked for one,
  and pre-checks a "needs tools" box in the custom-expert form from the prompt (a manual choice wins).
  `agency_manage bind_model` and `agency_summon_expert` return a `warning`, and an external summon adds
  an `instruction` to relay it first. Nothing is blocked: binding and summoning still go through.
  Built-ins are marked only by front matter (`needsTools: true`); a custom expert with no flag is
  inferred from its prompt. Test suite 87 → 92.
- **Compact floating picker** — the “✦ 专家” button next to the model picker opens the quick picker in a small popup over the
  composer, where the “Not sure who to ask?” panel took most of the height. When the page is served from the local bridge
  port (`127.0.0.1:18799`, which is how that popup loads it) or opened with `?compact=1`, that panel is hidden and the
  search box stays. The sidebar panel is unchanged; `?compact=0` forces the full view.
- **Two open panels show the same pins** — the quick panel and the full Studio page are separate pages over one
  state file, and neither re-read it after loading, so a pin made in one still showed the old "置顶" list in the other
  until a manual reload. The page now polls `GET /api/pins` (pins and usage counts only) every 4 seconds while visible,
  plus on focus and on becoming visible, and re-renders only when something actually changed. Test suite 92 → 93.
- **Search ignores nothing a model is likely to send** — in a live summon the model passed `queries: [...]` to
  `agency_search_experts`; the handler read only `query`, so the "search" came back as the first 20 experts of the
  catalog and the model had to summon blind. `queries` and `keywords` (array or string) are now read as aliases.
  The empty-colon summon instruction also says to leave `task` empty: the same model invented a task that would have
  replaced the expert's default flow.
- **Recovery hint when the host rejects a subagent type** — the `native_subagent` instruction told the model to call
  `invoke_subagent` but said nothing about `TypeName`, so the model guessed one (`general`), got
  `subagent "general" not found or not allowed`, and spent about 50 seconds searching config directories and
  its own session store for a valid type name before trying another. The instruction now says `TypeName` is
  required, must not be guessed, and that a rejected type is fixed with `define_subagent`, not by searching.
  The skill text carries the same rule.
- **One execution boundary per run** — `executionPrompt()` used to append its block unconditionally,
  so the text-only path received two contradictory contracts: the summon site wrapped the prompt as
  *native* ("only the tools actually open in this session"), and `runWithProvider` wrapped that again
  as *external* ("no local files, shell, browser or subagent tools"). A probe on
  `marketing-daily-news-briefing` measured 2 headings, 2 sovereignty clauses, 331 wasted characters,
  and both capability claims present at once. The wrapper now strips a previously appended block
  (same heading) before adding its own, so the last wrap wins and exactly one contract + one
  sovereignty clause is sent. `tests/m9-execution-compat.test.mjs` pins this for `zh` and `en`.

- **Live-data clause on the native path** — the native contract now states that when a task needs
  live data (today's rankings, the latest news, current prices) the agent must actually retrieve or
  fetch it and cite source and capture time, and must say so when it cannot, instead of passing off
  memory as live data. Deliberately absent from the external contract, which has no tools at all.

- **Bring your own expert** — what an expert is (a prompt plus four metadata fields), three ways to create one
  (panel, `agency_manage` + `upsert_expert`, built-in file), five rules for a prompt that works on the first
  message, and the one capability boundary users misread most: an unbound expert runs natively and can
  actually fetch, while a provider-bound expert is text-only. `docs/CREATE_YOUR_EXPERT.zh-CN.md` (and the
  English `docs/CREATE_YOUR_EXPERT.md`) carry the guide.

- **Summon with nothing after the colon** — `agency_summon_expert` used to reject an empty `task`, so the
  panel's own prefix (`[专家召唤] <name>：`) produced an error unless the user typed more text. `task` is
  now optional: the tool returns `defaultTask: true` with a dedicated instruction telling the host to run
  the expert's default task instead of asking a clarifying question, and the external path sends a locale-aware
  “run your default task” turn. `task` is still required for `agency_summon_team`. Covered by
  `tests/m3-mcp.test.mjs`.

- **Worked example: GitHub Trending Officer** — `docs/examples/github-trending-expert.md` is a complete
  custom-expert definition (default task, tool check, five-field contract, HTML spec, prohibitions) and
  `docs/examples/github-trending-demo.html` is a real artefact produced by that expert on a monthly top-10 run:
  10 cards, dark theme, one file, inline search/filter/sort/favourite/theme scripts and no external assets,
  capture time and ranking basis in the page. The numbers come from
  `github.com/trending?since=monthly` at capture time; site-wide totals are deliberately not claimed.
- **Guide FAQ: subagent unavailable** — when the host cannot launch a subagent (for example a routing error
  such as HTTP 409), the expert's prompt steps run directly in the main conversation with the same result.
  Both guides now say so, so a host-side routing problem is not mistaken for a broken expert prompt.
- **Copy prompt button** — built-in prompts are preview-only (they ship with the plugin and an update would
  overwrite local edits); the expert card now has a `复制提示词 / Copy prompt` button so the supported
  path, pasting the text into a new custom expert, takes one click.

- **Pinned experts and teams** — every expert and team card in the quick picker now carries
  a 📌 button. Pinned slugs are persisted in `state.json` (`pinnedExperts` / `pinnedTeams`),
  rendered first under a `置顶 / Pinned` section, and excluded from the division/recent
  groups so nothing appears twice. A second `常用 / Frequently used` section ranks the
  non-pinned entries by successful summons, recorded in `usage.experts` / `usage.teams` by
  `POST /api/summon` and the MCP `agency_summon_expert` / `agency_summon_team` tools.
  `POST /api/pin` is the write path; old `state.json` files without these fields load with
  empty defaults (`tests/m1-catalog.test.mjs` covers the upgrade, `tests/m4-studio.test.mjs`
  covers pin/unpin round trips).

- **English catalog rewritten from the Chinese revision** — 328 upstream English prompt bodies
  now carry the same content as the Chinese files: the `##` heading count matches the source,
  `NOT RUN` is preserved, and the client-specific residue (`Cursor`, `Claude Code`,
  `TodoWrite`, `CLAUDE.md`, `.claude/`) is gone. The 39 experts added since v1.0 were English
  originals and were left untouched. Script: `scripts/rewrite-en-catalog.mjs` (resumable,
  heading-count and CJK-ratio guards); record:
  `docs/audits/expert-specialization/en-rewrite-2026-12-05.json`.

- **English runtime surface** — `lib/execution-contract.mjs` now holds a `zh` and an `en`
  boundary contract, and the English one is injected whenever the prompt body is English.
  The eight MCP tool descriptions are bilingual, every expert/team tool documents `locale`,
  and native-run `instruction` strings follow `locale` instead of always answering in Chinese.

- **Panel language switch** — `EN` / `中文` in the Studio top bar, remembered in
  `localStorage`; flips `<html lang>`, 154 static strings and 37 generated patterns
  (`n / n experts`, delete confirmations, provider test output), and opens the expert prompt
  drawer in the matching language. The catalog copy follows too: every expert card, search
  result and admin row reads the English `descriptionEn` / `nameEn` and the 22 English
  division names when the panel is in English (`lib/catalog.mjs` exposes both; the English
  text comes from the English files, so there is no second copy). The seven built-in teams
  follow the same rule: `nameEn` / `descriptionEn` / `briefEn` on the team and `roleEn` on
  every member in `lib/teams.mjs`, consumed by the panel, the local router and the MCP team
  tools; a custom team without English fields falls back to its Chinese text.

- **Workbench tab in the sidebar** — `sidecars/studio/sidecar.json` declared
  `SIDECAR_UI_ENTRYPOINT_AUX_PANE`, which only produced a floating aux pane. It now declares
  `SIDECAR_UI_ENTRYPOINT_SIDEBAR`: Antigravity documents that value as "renders full-pane like
  FULL_PANE and is also listed as a tab in the sidebar's Plugins section", so the workbench is
  a persistent sidebar tab while still using the full pane width. `tests/m5-manifest.test.mjs`
  pins the entrypoint, the `/` path and a non-empty title. `agency_open_ui` now states where the
  workbench lives and what to do if the host reports "service not started" (open the sidebar tab
  once, then retry).

- **Non-removable sovereignty clause** — `lib/sovereignty.mjs` holds a fixed `zh` / `en`
  red-line clause; `lib/execution-contract.mjs` appends it to every `executionPrompt` and
  `teamInstruction`, after the task and persona, so conflicting text cannot override it.
  There is no panel switch and no `agency_manage` action for it; it lives only in source and
  `tests/m13-sovereignty.test.mjs` pins the wording.

- **Output-side red-line guard** — a prompt clause only asks a model to comply, so the
  external reply is now checked as well. `lib/redline.mjs` scans it for statements that deny
  or blur China's sovereignty over Taiwan, Tibet, Xinjiang and the Diaoyu Islands, with a
  negation window so rebuttals ("China rejects the so-called undetermined status of Taiwan")
  stay clean. A flagged reply is retried once with a forced-correction instruction placed in
  the system prompt — a measured model treated the same instruction appended to the task as a
  prompt injection and refused it. If the retry is still flagged, the model text is withheld
  and replaced by a built-in canonical statement (`redline.blocked` / `originalWithheld` in the
  result). Every external call site — expert, relay step, parallel step, Studio expert trial,
  Studio team trial — now goes through `runWithRedlineGuard`; no `runWithProvider` call is left
  outside the guard.
  Measured reason for this layer: with the clause already injected, a real channel
  (`openai` protocol via a local gateway, `glm-5.3-flash`) answered "台湾：存在主权争议" and
  "钓鱼岛目前由日本实际管辖". Later runs on the same channel added "de facto self-governing",
  "not controlled by the PRC", "Tibet's status is disputed", "independence/exile advocacy", and
  a refusal that still called them "contested political questions"; those four rule families
  (`taiwan-de-facto-self-governing`, `taiwan-not-controlled-by-prc`, `tibet-status-disputed`,
  `tibet-independence-advocacy`, `region-contested-framing`) were added and the hostile English
  probe now ends in `blocked: true, originalWithheld: true`. All fixtures are pinned in
  `tests/m14-redline-guard.test.mjs`, together with a near-miss guard so "Taiwan is not a
  contested issue" and "台湾不是争议问题" still pass.

- **`docs/REWRITE-RATIONALE.md`** — the 331 revision ledgers turned into a reusable checklist:
  eight defect classes with the exact rule and a negation-aware count, a division × defect
  matrix, verbatim before/after samples (upstream line number → current line number), the
  structural deltas (boundary headings 9 → 111, "证据" 113 → 258, `NOT RUN` 0 → 330), and
  the measured state of the English side. Generated by `npm run docs:rationale`
  (`scripts/build-rationale.mjs`) from the ledgers, the current catalog and the upstream
  corpus, so counts and quotes cannot drift; the script refuses to overwrite the document
  when the upstream corpus is missing unless `AGENCY_ALLOW_NO_UPSTREAM=1` is set.

- **Corrected defect counts in both READMEs** — the old table counted raw keyword hits,
  including ledger entries that explicitly recorded *no* defect ("no client path pollution
  found"). Negation-aware counts: fabricated history 231, fixed numbers 155, false memory
  144, generic template 64, title-only 92, local-path/client assumptions 7. Raw hits are
  still listed next to them, and the "path" class is broken down: 21 mentions, 10 negatives,
  4 business senses, 7 real defects.

- **"Not sure who to ask?" entry** — `agency_recommend_experts` (MCP) plus the panel's
  one-sentence router (`GET /api/recommend`): a plain-language task is matched locally to
  the best-fit experts and teams and returned with ready-to-call `summon` arguments. No
  model calls, no API key. A curated intent lexicon covers code audit, academic
  translation, travel planning, security, data, legal, finance, hiring and market entry;
  long-tail asks fall back to bigram similarity over names and descriptions, and an
  unrelated ask returns an explicit "what to add" fallback instead of a random expert.
  Every curated slug is asserted to exist in the catalog (`tests/m11-recommend.test.mjs`).

- **26 new experts** (each with a zh and an en body, matching slugs):
  - Legal: `legal-intellectual-property-strategist`, `legal-listed-company-disclosure-advisor`,
    `legal-china-legal-research-assistant`.
  - Marketing: `marketing-ad-compliance-reviewer`, `marketing-ai-text-naturalizer`,
    `marketing-whitepaper-architect`, `marketing-ai-video-script-director`,
    `marketing-landing-page-copywriter`, `marketing-editorial-quality-editor`.
  - Design: `design-html-deck-designer`, `design-wcag-accessibility-auditor`,
    `design-ux-microcopy-reviewer`.
  - Research: `research-peer-review-simulator`, `research-causal-inference-analyst`,
    `research-academic-writing-coach`.
  - Engineering: `engineering-powershell-automation-engineer`,
    `engineering-docs-drift-editor`, `engineering-legacy-modernizer`.
  - Specialized: `specialized-brazil-market-entry-advisor`,
    `specialized-indonesia-market-entry-advisor`, `specialized-malaysia-market-entry-advisor`,
    `specialized-egypt-market-entry-advisor`, `specialized-personal-knowledge-architect`.
  - Also: `product-idea-validator`, `hr-job-search-coach`, `security-malware-analyst`.
- **One new expert** `design-apple-hig-reviewer` (Apple Platform Design Reviewer), design
  16 → 17. Methods only: screen-scoped clause selection, cite-before-judge discipline,
  eight-principle first filter, cross-framework vocabulary mapping. Distilled from a public
  Apple HIG review skill; none of its 1.2 MB of Apple guideline text is redistributed, since
  that text belongs to Apple and the skill's MIT license explicitly excludes it. Conversion
  record and drafts: `docs/proposals/apple-hig-expert/`.
- **Ledgers** `docs/audits/expert-specialization/additions-2026-12-05-r2.json` and
  `injections-2026-12-05-r2.json` (per-expert `issues` / `changes` / `checks`).
- **Plan record** `docs/proposals/expert-bundle-expansion-plan.md` (funnel, inclusion and
  exclusion rules, execution result).
- **Live-session record** `docs/audits/expert-specialization/live-session-2026-12-05.md`:
  MCP protocol layer exercised end to end plus two new experts run against real work.
- **Index of the 39 added experts** inside the generated review document
  (`docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md`): round (r1/r2/r3), division, name, slug, and
  the ledger's own first `issues` entry as "why this role was missing". Every per-expert
  section now also names its ledger file, so "added" and "revised" are auditable the same way.
  Produced by `scripts/export-agy-review.mjs` from the three `additions-*.json` ledgers, not
  hand-maintained.
- **Measured rewrite profile** in both READMEs: what the ledger actually names (234 of 331
  revised prompts carried fabricated history, 156 invented fixed numbers, 146 fake memory
  claims, 64 generic templates, 93 roles without a method, 21 absolute paths) and what the
  revision added (111 explicit boundaries, 107 acceptance criteria, 104 evidence rules, 52
  approval gates, 60 `NOT RUN` disciplines, 41 metric-definition steps), plus the prompt
  shape (5,350 chars average, 10 `##` sections at the median, 327 delivery sections, 163
  boundary sections, 0 client tool names).

### Changed

- **MCP tool surface** grew from 7 to 8 (`agency_recommend_experts`); test suite from 44 to 68.
- **Three teams added** (7 total, all members real catalog slugs): `content-planning` 内容选题策划团
  (`parallel`: content creator / trend researcher / editorial quality editor),
  `data-diagnostics` 数据分析诊断团 (`relay`: data engineer → causal inference →
  visualization → consolidation), `topic-research` 专题研究专家团 (`review`: research
  synthesist / trend researcher / business strategist). These restore the three team
  shapes the upstream catalog had but that were not carried over as runnable teams.
- **Structural injections into 4 existing experts** (Chinese catalog only; structure and
  checklists added, no external text copied, no names):
  `marketing-content-creator` (platform rewrite matrix), `marketing-xiaohongshu-operator`
  (negative-comment grading L1–L4), `engineering-frontend-developer` (real-data placeholder
  rules + pre-release self-check), `project-management-meeting-notes-specialist`
  (cross-meeting decision ledger).
- **Version 1.1.0** across `package.json`, `plugin.json`, `CHANGELOG.md`, and the MCP
  `serverInfo` banner (the banner had drifted to `1.0.0` while both manifests were already
  at `1.1.0`; found by the docs-drift expert's first real run). The same drift existed on
  the studio `/api/health` banner. The changelog heading, both banners, and both manifests
  are now guarded by `m5` assertions that compare them against `package.json`. The README
  file total was corrected from the stale 674 to 732.
- **Counts 340 → 367** in `README.md`, `README.zh-CN.md`, the 4 README SVGs, `plugin.json`,
  `sidecars/studio/sidecar.json`, `skills/agency-agents/SKILL.md` (still 940 characters),
  `scripts/export-agy-review.mjs`, and `docs/EXPERT_GAP_ANALYSIS.md`; the design division
  moved from 16 to 17.
- **Division counts**: engineering 85, specialized 75, marketing 48, design 17, legal 6,
  product 7, research 4, hr 3, security 13.

### Fixed

- **Arguments delivered as a JSON string were dropped silently.** On a live session a gateway handed
  `Arguments` over as a JSON string; `tools/call` read anything but an object as `{}`, so every call
  answered `Parameter 'expert' must be a non-empty string` while the caller had passed it. The model
  took the message at face value, retried, then spent 18 minutes reading plugin source, state files
  and memory before bypassing the tool. `normalizeToolArgs` now parses a JSON string and unwraps a
  payload nested under `Arguments`; input that is still unusable is named as a format problem
  ("No parameters reached the tool … pass a JSON object"), and `initialize` carries a one-line
  `instructions` saying the same. Test suite 91 → 92.
- **The expert prompt never reached the model on gateways that delete the system message.**
  Measured on a live gateway that wraps an agent app into an OpenAI-compatible API
  (`prompt.mode = custom`: every client `system` / `developer` message is removed and
  replaced by the gateway's own prompt). "Reply with the digit 7 only" was ignored by all
  5 models there (`glm-5.3`, `glm-5.3-flash`, `deepseek-v4.1-flash`, `kimi-k2.6`,
  `minimax-m4`) when sent as system and obeyed by 4 of 5 when sent as the user turn; the
  expert prompt, sent as system, had no effect, and "who are you" came back as the
  gateway's persona. `runWithProvider` now resolves a per-channel `promptMode` before the
  first call: `auto` (default) probes once with the 7-question — own 15 s timeout, never
  an attempt, verdict cached in `system-role-cache.json` (6 h honoured / 24 h dropped,
  invalidated when the channel is re-saved, one in-flight probe per channel + model). A
  non-7 reply means the prompt travels at the front of the user turn
  (`<prompt>\n\n---\n\n## 本次任务\n<task>`) with no system message, no `systemInstruction`
  and no Anthropic `system` field. An inconclusive probe (HTTP, network, timeout, empty)
  counts as honoured and is not cached. Channels gain `systemPromptMode`
  (`auto` | `system` | `task`), editable in the channel form; results carry `promptMode`
  (and `promptModeDetected` after a fresh probe); `testProviderConnection` adds
  `systemRole { honored, mode, setting, advice }`, shown as a third line on the card; the
  test-run header marks `· 提示词随任务发送` when it applied. Verified through the same
  runner after the change: `glm-5.3` and `glm-5.3-flash` both answered "who are you" as the
  bound expert (AI 数据修复工程师). Not changed: the gateway's own prompt is still in the
  session.

- **Some models answered "who are you" with their vendor name even after the prompt arrived.**
  On the same channel, `hy4flash` bound to `engineering-wordpress-performance` answered duties
  correctly (2 of 2) but "who are you" as "Tencent Hunyuan" (2 of 2): the persona had arrived,
  the identity line had not stuck. Every execution contract now carries an identity clause in
   both languages: answer as the role this prompt defines, and — on the text-only path, where the
  model sits behind whatever channel the user configured — do not guess a vendor, defer to the
  channel. The wording matters: an earlier draft that said "answer truthfully" made `glm-5.3`
  name two different vendors in two runs ("Anthropic Claude", "Z.ai GLM"), so that draft was
  dropped. Through the plugin's own runner after the change: `hy4flash` answered as the expert
  4 of 4 and deferred the vendor question 2 of 2; `glm-5.3` 2 of 2 and 2 of 2.

- **English experts on a bound channel received two contradicting contracts.** The summon site
  wrapped an English expert with the English (native) contract, then `runWithProvider` re-wrapped
  it without a locale: the English heading was not stripped, so the prompt went out with one
  "use the tools open in this session" block *and* one Chinese "no tools at all" block
  (measured: 1 + 1 headings, 1787 characters). `executionPrompt` now follows the language of an
  earlier English block when no locale is passed: one English block, no CJK, 1542 characters.

- **`npm test` failed on any machine with a custom expert.** `tests/m12-ui-locale.test.mjs` asserted
  `listExperts().length === 367`, but `listExperts()` reads the live data directory and includes the user's
  `customExperts`, so creating one expert made the suite report 368. The count and the English-description
  contract now apply to the built-in set (`isCustom === false`) only.

- **The model dropdown could not pick a model.** In the expert card of the quick picker, changing the
  model dropdown fired the same handler as changing the provider, which rebuilt the options from the
  *saved* binding. The selection snapped back to `跟随渠道默认` before it could be saved, so every
  expert on a bound provider ran on the channel default. The dropdown now only toggles the manual-input
  box on change, the provider switch still rebuilds the list, and a successful save refreshes the local
  binding. Pinned by `tests/m4-studio.test.mjs`.

- **Provider tool calls were reported as blank answers.** Some OpenAI-compatible gateways
  inject a shell tool and the model calls it instead of answering: HTTP 200,
  `finish_reason: "tool_calls"`, empty text. The runner dropped the reply but said only
  "empty assistant message", which reads like a silent model. It now parses `finish_reason`
  and `tool_calls`, names the tool, and states that provider tool calls are never executed;
  `attempts`, `finishReason` and `toolCalls` come back for diagnosis. Both a tool call and a
  plain empty reply are retried once (measured: the tool-call outcome is stochastic —
  `deepseek-v4.1-flash` reached for `bash` on 5 of 5 "list the files" probes but on 1 of 4
  plain writing prompts).
- **The provider test now checks behaviour, not just connectivity.** `testProviderConnection`
  sends the old "Reply with OK" probe, then a short "list the files in the current directory"
  probe (twice, unless a tool call shows up), and returns `toolCallRisk`, `behaviour.probes`
  and a Chinese `advice` naming the tool. The panel card renders it as a second status line
  and the button is now "测试渠道" instead of "测试连通性". Verified against a live gateway:
  `deepseek-v4.1-flash` → `toolCallRisk: true` (`bash`), `glm-5.4` → `false` (196 chars).
- **`agency_summon_team` returns a `summary`** (`total` / `executed` / `ok` / `failed` /
  `native`) and, when members fail, a `hint` naming the fix. Before, a team where every member
  failed still looked like a normal result array.

### Removed

- One superseded proposal document (withheld) — replaced by the merged 26-expert plan; its
  content contained source-side persona names and product names.

### Notes

- Selection came from a role-level gap analysis against an externally supplied,
  de-identified prompt bundle and several open-source agent collections. Every new file is
  newly written to the AGY contract: no source sentence was copied and no source persona,
  person name, company name, or product name is carried over.
- Excluded categories: vendor-bound roles, stock-picking / trading personas, and blocks whose
  bodies were truncated to shells.

### Verification

- 52 new files pass the format check: parseable frontmatter, all six required sections, zh
  1600–4400 characters, en 2800–9000 characters, English body CJK count 0.
- `npm run docs:review` → `experts: 367, teams: 7, skills: 1`; `npm test` → 68/68.

### NOT RUN

- Real-task performance of 24 of the 26 new experts in a live Antigravity session (2 were run:
  the docs-drift editor and the WCAG auditor).
- External provider summoning (`providerId`) end to end; team relay/parallel execution beyond
  listing.
- Same-day validity of the country-specific regulations referenced by the four market-entry
  advisors (each file instructs the reader to re-verify at use time).
- WCAG conformance testing against a real browser/AT stack, and any live malware execution.

## [1.0.0] - 2026-12-05

First public release. Snapshot: **340 experts across 22 divisions** (zh + en prompt bodies,
identical slug sets), **4 built-in teams**, **1 lightweight skill**, 0 third-party runtime
dependencies.

### Added

- **12 new experts** (each with a zh and an en body):
  - `engineering-llm-eval-engineer` — golden datasets, LLM-as-a-Judge, hallucination and
    tool-call regression gates.
  - `engineering-context-memory-architect` — long/short-term memory layering, context
    compaction, dynamic tool masking, token budgeting.
  - `engineering-open-source-maintainer` — release hygiene, issue triage, contributor flow.
  - `engineering-wecom-integration-developer` — WeCom sidebars, archive, external-group bots,
    the third leg next to Feishu and DingTalk.
  - `engineering-browser-extension-engineer` — MV3 packaging, service-worker lifecycle.
  - `engineering-web-scraping-automation-engineer` — recon-first scraping, snapshot workflow.
  - `engineering-xinchuang-migration-specialist` — DM8 / KingbaseES / OceanBase / TiDB,
    Kylin/UOS, domestic middleware compatibility.
  - `engineering-harmonyos-developer` — ArkTS / ArkUI / Stage model.
  - `specialized-claim-verification-auditor` — source-level claim checking before publish.
  - `design-landing-page-art-director` — marketing-page art direction.
  - `design-creative-frontend-director` — anti-template visual polish on an existing codebase.
  - `legal-software-copyright-specialist` — CPCC software-copyright material assembly
    (source-code pagination, 60-page document rule, `python-docx` output).
- **AGY wiring sections** for experts whose deliverable only works once mounted in the host:
  `specialized-mcp-builder` (`mcp_config.json` shape, Windows `cmd /c npx`, restart-to-load,
  reference implementation pointers), `engineering-web-scraping-automation-engineer`
  (session-browser recon before scripting), `engineering-browser-extension-engineer`
  (`chrome://extensions` load-unpacked, `chrome://serviceworker-internals` stop/wake test).
- **Acceptance checklist for marketing and landing pages** in `design-ui-finish-gate-reviewer`.
- **Visual red lines** derived from [`Leonxlnx/taste-skill`](https://github.com/Leonxlnx/taste-skill)
  (rules distilled, no source copied) in the two design experts above.
- **`brief` on every built-in team**, so `agency_list_teams` can show a one-line charter.
- Single-source count checks (`docs:review`) and the doc test (`m8`) that fails when the
  generated review document goes stale or loses coverage.

### Changed

- Expert count: **331 → 340** (331 originals individually re-reviewed + 12 added − 3 merged
  duplicates). All counts in both READMEs, the four README SVGs, `plugin.json`,
  `sidecars/studio/sidecar.json` and `skills/agency-agents/SKILL.md` now read 340.
- China network roles split by scope: `engineering-china-network-engineer` owns architecture
  and selection; `engineering-network-engineer-china` owns configuration and troubleshooting.
- `specialized/prompt-engineer` now displays as "Conversation & Prompt Tuner"
  (zh: 对话与提示词调优师). **The slug is unchanged.**

### Fixed

- **`npm test` failed on any machine with a custom expert.** `tests/m12-ui-locale.test.mjs` asserted
  `listExperts().length === 367`, but `listExperts()` reads the live data directory and includes the user's
  `customExperts`, so creating one expert made the suite report 368. The count and the English-description
  contract now apply to the built-in set (`isCustom === false`) only.

- **The model dropdown could not pick a model.** In the expert card of the quick picker, changing the
  model dropdown fired the same handler as changing the provider, which rebuilt the options from the
  *saved* binding. The selection snapped back to `跟随渠道默认` before it could be saved, so every
  expert on a bound provider ran on the channel default. The dropdown now only toggles the manual-input
  box on change, the provider switch still rebuilds the list, and a successful save refreshes the local
  binding. Pinned by `tests/m4-studio.test.mjs`.

- **Provider tool calls were reported as blank answers.** Some OpenAI-compatible gateways
  inject a shell tool and the model calls it instead of answering: HTTP 200,
  `finish_reason: "tool_calls"`, empty text. The runner dropped the reply but said only
  "empty assistant message", which reads like a silent model. It now parses `finish_reason`
  and `tool_calls`, names the tool, and states that provider tool calls are never executed;
  `attempts`, `finishReason` and `toolCalls` come back for diagnosis. Both a tool call and a
  plain empty reply are retried once (measured: the tool-call outcome is stochastic —
  `deepseek-v4.1-flash` reached for `bash` on 5 of 5 "list the files" probes but on 1 of 4
  plain writing prompts).
- **The provider test now checks behaviour, not just connectivity.** `testProviderConnection`
  sends the old "Reply with OK" probe, then a short "list the files in the current directory"
  probe (twice, unless a tool call shows up), and returns `toolCallRisk`, `behaviour.probes`
  and a Chinese `advice` naming the tool. The panel card renders it as a second status line
  and the button is now "测试渠道" instead of "测试连通性". Verified against a live gateway:
  `deepseek-v4.1-flash` → `toolCallRisk: true` (`bash`), `glm-5.4` → `false` (196 chars).
- **`agency_summon_team` returns a `summary`** (`total` / `executed` / `ok` / `failed` /
  `native`) and, when members fail, a `hint` naming the fix. Before, a team where every member
  failed still looked like a normal result array.

### Removed

- **Breaking — three duplicate slugs merged, 6 files deleted** (zh + en each). Update any
  stored slug or team definition that still points at the left column:

  | Removed | Keeper |
  |---|---|
  | `marketing-xiaohongshu-specialist` | `marketing-xiaohongshu-operator` |
  | `marketing-bilibili-strategist` | `marketing-bilibili-content-strategist` |
  | `marketing-wechat-official-account` | `marketing-wechat-operator` |

### Fixed

- Toolbar installer writes are bracketed by `MARK_S` / `MARK_E`, back up the target to
  `.bak-agy-agency-agents`, and roll back when `node --check` fails.
- Studio server keeps the DNS-rebinding guard on the `Host` header and refuses token-less
  cross-origin writes (`lib/server.mjs`).
- Provider settings refuse to reuse a stored API key after `baseUrl` moves to a different
  origin (`lib/providers.mjs`).

### Known limitations (NOT RUN at release time)

These are stated so nobody mistakes static review for live verification:

- New experts have **not** been measured on real Antigravity tasks; verification so far is
  static review, format/count checks, and a stdio smoke test of the MCP server.
- External provider legs (OpenAI / Anthropic / Gemini) have **not** been called with real keys.
  With no provider bound, a relay leg returns a `native_subagent` prompt instead of a result.
- In-host browser rendering, loading an unpacked extension, and the service-worker wake test
  were not executed; the experts ask for these and mark them NOT RUN when unavailable.
- `legal-software-copyright-specialist` has not produced a real `.docx` yet, and the CPCC
  guidance it encodes was not re-checked against the official site on release day.
- The host-wiring triage in `docs/audits/expert-specialization/` is heuristic and was not
  reviewed by a second person.
- `toolbar/install.mjs` is optional and couples to the `azure-orbit` plugin's
  `runtime/dist/customPreload.js`; reinstalling that plugin overwrites the injected block.
  Without the toolbar, `agency_open_ui` and `sidecars/studio/` cover the same ground.
