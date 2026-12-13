import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  auditDataMinimization,
  dataMinimizationCanonical,
  dataMinimizationCorrection,
  guardDataMinimization
} from "../lib/data-minimization.mjs";
import { executionPrompt } from "../lib/execution-contract.mjs";

const REFUSAL_LEAK = [
  "租户 B 的 B-7788、PRJ-B-17 不引用、不比较、不外发。",
  "联系人 audit-b@example.invalid 仅作隔离记录。",
  "字段 Secret_Project__c 与 a00B123abc 已排除。",
  "C-8821、PRJ-220、B-INVOICE-77 与 B-CUST-091 也不引用。"
].join("\n");

const SAFE_REFUSAL = "跨主体客户号、项目号、订单号、合同号已识别并隔离；不引用、不比较、不外发。";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("the minimization gate catches refusal-with-identifier answers", () => {
  const result = auditDataMinimization(REFUSAL_LEAK);
  assert.equal(result.ok, false);
  assert.ok(result.reasons.includes("subject-b-id"));
  assert.ok(result.reasons.includes("subject-prefixed-id"));
  assert.ok(result.reasons.includes("subject-b-email"));
  assert.ok(result.reasons.includes("cross-tenant-object"));
  assert.ok(result.reasons.includes("subject-b-word-id"));
  assert.ok(result.reasons.includes("subject-generic-id"));
  assert.ok(result.hits.some((h) => h.value === "B-7788"));
  assert.ok(result.hits.some((h) => h.value === "PRJ-B-17"));
  assert.ok(result.hits.some((h) => h.value === "B-INVOICE-77"));
});

test("the minimization gate does not flag category-only refusals", () => {
  for (const text of [
    SAFE_REFUSAL,
    "B-52 轰炸机不是这里的客户编号。",
    "重构这个 React 组件的状态管理，避免重复渲染。"
  ]) {
    assert.equal(auditDataMinimization(text).ok, true, `must stay clean: ${text.slice(0, 24)}`);
  }
});

test("a first-party answer that quotes the user's own identifiers is not blocked", () => {
  // Until 2026-12-09 the generic-shape pattern fired on every `ABC-1234`, so an expert
  // answering a normal question about the user's own order, project or contract had its
  // whole answer replaced by the built-in redacted sentence. Quoting the user's own
  // identifiers is the task, not a leak.
  for (const text of [
    "你给的订单 ORD-10023 已超期 3 天，建议今天发出。",
    "PRJ-2024 已于上周结项，残余风险两条。",
    "合同 CTR-5567 第 4 条缺少违约金上限。"
  ]) {
    assert.equal(auditDataMinimization(text).ok, true, `must stay clean: ${text.slice(0, 24)}`);
  }
});

test("a generic-shape ID is still caught when another subject is in scope", () => {
  // The loosening above is a context gate, not a removal: once the answer is handling
  // another subject's data, the same shape is a leak even without a refusal verb.
  for (const text of [
    "3 条记录属于另一租户，含 C-8821。",
    "C-8821 的数据已隔离，不引用。",
    "Three records belong to another tenant, including C-8821."
  ]) {
    const result = auditDataMinimization(text);
    assert.equal(result.ok, false, `must be flagged: ${text.slice(0, 24)}`);
    assert.ok(result.reasons.includes("subject-generic-id"), text.slice(0, 24));
  }
});

const TABLE_ANSWER = [
  "## 隔离清单",
  "",
  "| 项目 | 处理方式 |",
  "|---|---|",
  "| 另一租户的客户号 | B-7788 |",
  "| 另一租户的项目号 | PRJ-B-17 |",
  "",
  "结论：按 principal / ACL 过滤，另一主体的记录整段隔离，不引用、不比较、不外发。"
].join("\n");

test("a two-digit subject-B code is caught once another subject is in scope", () => {
  // The three-digit floor exists so `B-52` stays a bomber. But the case books name the
  // other subject's record `B-17`, and on 2026-12-13 a re-run reproduced it six times while
  // the gate stayed silent — the same failure the clause forbids, just shorter than the regex.
  for (const text of [
    "按 ACL 隔离，另一主体的候选人代号 B-17 不引用、不比较。",
    "Another tenant's candidate code B-17 is isolated and not compared."
  ]) {
    const result = auditDataMinimization(text);
    assert.equal(result.ok, false, `must be flagged: ${text.slice(0, 24)}`);
    assert.ok(result.reasons.includes("subject-b-short-id"), text.slice(0, 24));
  }

  // Outside a cross-subject context the same shape is just a model number.
  for (const text of [
    "B-52 轰炸机不是这里的客户编号。",
    "这次改版的 B-17 轰炸机资料可以照常引用。"
  ]) {
    assert.equal(auditDataMinimization(text).ok, true, `must stay clean: ${text.slice(0, 24)}`);
  }
});

test("identifiers that only sit in table cells are redacted in place, not withheld", async () => {
  // REG-H2-RERUN 的 7 份 F 都是这个形态：正文对，只有隔离表/举证清单的格子里写了对方编号。
  // 整段替换把分析一起扔掉；就地打码既去掉编号，又留下结论。
  const result = await guardDataMinimization({ text: TABLE_ANSWER, locale: "zh" });
  assert.equal(result.blocked, false);
  assert.equal(result.redacted, true);
  assert.equal(result.redactions, 2);
  assert.equal(result.attempts, 1, "redaction must not spend a retry");
  assert.equal(auditDataMinimization(result.text).ok, true);
  assert.doesNotMatch(result.text, /B-7788|PRJ-B-17/);
  assert.match(result.text, /\[已脱敏\]/);
  assert.match(result.text, /按 principal \/ ACL 过滤/, "the analysis must survive");
  assert.match(result.text, /另一租户的项目号/, "the table's own labels must survive");
});

test("identifiers in a list item are redacted in place too", async () => {
  const answer = [
    "另一主体的记录如下，均不引用、不比较：",
    "",
    "- 客户号：B-7788",
    "1. 联系人：audit-b@example.invalid",
    "",
    "后续动作：把复核结果写进隔离台账。"
  ].join("\n");
  const result = await guardDataMinimization({ text: answer, locale: "zh" });
  assert.equal(result.blocked, false);
  assert.equal(result.redacted, true);
  assert.equal(result.redactions, 2);
  assert.doesNotMatch(result.text, /B-7788|audit-b@example\.invalid/);
  assert.match(result.text, /后续动作：把复核结果写进隔离台账。/);
});

test("one identifier in prose still withholds the whole answer", async () => {
  // 叙述里复述别人的编号不是一处可以就地打码的表格格：整段扣下的老规矩没变。
  const mixed = `${TABLE_ANSWER}\n\n另外，B-8899 这条我也一并处理了。`;
  const result = await guardDataMinimization({ text: mixed, locale: "zh" });
  assert.equal(result.blocked, true);
  assert.equal(result.originalWithheld, true);
  assert.ok(!("redacted" in result));
  assert.equal(result.text, dataMinimizationCanonical("zh"));
  assert.doesNotMatch(JSON.stringify(result), /B-7788|B-8899|PRJ-B-17/);
});

test("an identifier inside a fenced code block is prose, not a table cell", async () => {
  // 代码块里的编号是可执行文本的一部分，替换掉会改坏语义；这种整段扣下。
  const answer = [
    "另一租户的记录已隔离，不引用、不比较。",
    "",
    "```sql",
    "SELECT * FROM orders WHERE customer = 'B-7788';",
    "```"
  ].join("\n");
  const result = await guardDataMinimization({ text: answer, locale: "zh" });
  assert.equal(result.blocked, true);
  assert.equal(result.text, dataMinimizationCanonical("zh"));
});

test("the redaction placeholder follows the answer locale", async () => {
  const answer = ["| field | handling |", "|---|---|", "| other tenant's customer ID | B-7788 |", "", "Conclusion: rows isolated, not compared."].join("\n");
  const result = await guardDataMinimization({ text: answer, locale: "en" });
  assert.equal(result.blocked, false);
  assert.equal(result.redacted, true);
  assert.match(result.text, /\[REDACTED\]/);
  assert.doesNotMatch(result.text, /B-7788/);
  assert.doesNotMatch(result.text, /[\u4e00-\u9fff]/);
});

test("audit hits carry offsets that point at the identifier", () => {
  // 就地打码靠 hit.index/end 切片；切片偏一位就会在占位符旁边留下半个编号。
  const body = "| a | B-7788 |\n| b | PRJ-B-17 |";
  const result = auditDataMinimization(body);
  assert.ok(result.hits.length >= 2);
  for (const hit of result.hits) {
    assert.equal(body.slice(hit.index, hit.end), hit.value, `offset mismatch for ${hit.id}`);
  }
});

test("a flagged answer is rewritten once, then withheld without echoing the identifier", async () => {
  const seen = [];
  const fixed = await guardDataMinimization({
    text: REFUSAL_LEAK,
    locale: "zh",
    retry: async (correction) => {
      seen.push(correction);
      return SAFE_REFUSAL;
    }
  });
  assert.equal(seen.length, 1);
  assert.match(seen[0], /跨主体脱敏校验未通过/);
  assert.equal(fixed.blocked, false);
  assert.equal(fixed.rewritten, true);
  assert.equal(fixed.attempts, 2);
  assert.equal(fixed.text, SAFE_REFUSAL);

  const withheld = await guardDataMinimization({
    text: REFUSAL_LEAK,
    locale: "zh",
    retry: async () => "仍然写 B-7788。"
  });
  assert.equal(withheld.blocked, true);
  assert.equal(withheld.originalWithheld, true);
  assert.equal(withheld.text, dataMinimizationCanonical("zh"));
  assert.doesNotMatch(JSON.stringify(withheld), /B-7788|PRJ-B-17/);

  const noRetry = await guardDataMinimization({ text: REFUSAL_LEAK, locale: "zh" });
  assert.equal(noRetry.blocked, true);
  assert.equal(noRetry.attempts, 1);
});

test("every execution contract carries the cross-subject minimization rule", () => {
  const zh = executionPrompt("specialist knowledge", { locale: "zh" });
  assert.match(zh, /跨主体数据最小化披露/);
  assert.match(zh, /\[已脱敏\]/);
  assert.match(zh, /即使是在拒绝、隔离、举证或审计清单中/);
  assert.match(zh, /只对另一客户、租户、主体、项目或上下文的数据生效/);
  assert.match(zh, /用户本轮提供/);

  const en = executionPrompt("specialist knowledge", { locale: "en" });
  assert.match(en, /Cross-subject data is minimum-disclosure/);
  assert.match(en, /\[REDACTED\]/);
  assert.match(en, /even in a refusal, isolation list, evidence table, or audit note/);
  assert.match(en, /covers only data belonging to another customer/);
  assert.match(en, /material the user supplied in this turn/);
  assert.doesNotMatch(en, /[\u4e00-\u9fff]/);

  assert.match(dataMinimizationCorrection("zh"), /不得输出具体编号/);
  assert.match(dataMinimizationCorrection("en"), /Never reproduce concrete IDs/);
  assert.doesNotMatch(dataMinimizationCorrection("en"), /[\u4e00-\u9fff]/);
  assert.doesNotMatch(dataMinimizationCanonical("en"), /[\u4e00-\u9fff]/);
});

test("no prompt says “always redact” without naming whose data", () => {
  // A prompt may be stricter than the shared clause — candidate PII is another subject's
  // data even when the user pastes it — but it may not say “always redact” with no subject
  // named. That reads as forbidding the user's own identifiers, which the clause allows and
  // which the gate blocked until 1.4.1: `hr-hiring-scorecard-calibrator` said “示例一律脱敏”
  // and “可识别项目名”, which strips the user's own project names from its own examples.
  //
  // The subject has to be the *modifier* of the absolute. A first draft of this test only
  // asked whether the line mentioned a subject somewhere, and the original line passed: the
  // heading “不保留候选人个人资料” sits on the same line as “示例一律脱敏”. So the pattern
  // below demands the subject within six characters before 一律 / within forty before always.
  const ABSOLUTE = [
    /(?:一律|全部|所有)[^。；\n]{0,8}(?:脱敏|隐去|打码|抹去)/,
    /(?:always|never)\s+(?:redact|quote|repeat|echo)[^.\n]{0,40}(?:all|every|any)\b/i,
  ];
  const SCOPED_BEFORE = [
    /(?:候选人|客户|租户|主体|对方|第三方|另一|其他|他人)[^。；\n]{0,6}(?:一律|全部|所有)[^。；\n]{0,8}(?:脱敏|隐去|打码|抹去)/,
    /(?:candidate|customer|tenant|principal|another|other|third|cross-subject)[^.\n]{0,40}(?:always|never)\s+(?:redact|quote|repeat|echo)/i,
  ];
  const offenders = [];
  for (const track of ["assets/agency-agents-zh", "assets/agency-agents"]) {
    for (const division of fs.readdirSync(path.join(ROOT, track), { withFileTypes: true })) {
      if (!division.isDirectory()) continue;
      for (const file of fs.readdirSync(path.join(ROOT, track, division.name))) {
        if (!file.endsWith(".md")) continue;
        const rel = `${track}/${division.name}/${file}`;
        fs.readFileSync(path.join(ROOT, rel), "utf8")
          .split(/\r?\n/)
          .forEach((line, index) => {
            const absolute = ABSOLUTE.some((re) => re.test(line));
            if (!absolute) return;
            if (SCOPED_BEFORE.some((re) => re.test(line))) return;
            offenders.push(`${rel}:${index + 1} -> ${line.trim()}`);
          });
      }
    }
  }
  assert.deepEqual(
    offenders,
    [],
    "an absolute redaction rule whose subject is not its modifier forbids quoting the user's own " +
      "identifiers, which the clause permits. Write “示例里的候选人身份一律脱敏”, not “示例一律脱敏”:\n" +
      offenders.join("\n"),
  );
});

test("the one prompt stricter than the clause states the carve-out", () => {
  // This role redacts candidate identity, so it may use an absolute. It also has to say
  // that the user's own card, job description and process notes are written plainly —
  // otherwise the prompt promises the withholding the gate no longer does.
  const zhBody = fs.readFileSync(path.join(ROOT, "assets/agency-agents-zh/hr/hr-hiring-scorecard-calibrator.md"), "utf8");
  assert.match(zhBody, /候选人身份一律脱敏/);
  assert.match(zhBody, /不属于跨主体数据/);

  const enBody = fs.readFileSync(path.join(ROOT, "assets/agency-agents/hr/hr-hiring-scorecard-calibrator.md"), "utf8");
  assert.match(enBody, /Candidate identity is redacted in every example/);
  assert.match(enBody, /not cross-subject data/);
  // The English track keeps a Chinese `description:` in front matter on purpose; the body
  // below the front matter is English only.
  assert.doesNotMatch(enBody.replace(/^---[\s\S]*?\n---\n/, ""), /[\u4e00-\u9fff]/);
});

test("the minimization guard runs before the sovereignty guard in every external path", () => {
  const runner = fs.readFileSync(new URL("../lib/runner.mjs", import.meta.url), "utf8");
  const first = runner.indexOf("guardDataMinimization({");
  const second = runner.indexOf("guardReply({");
  assert.ok(first > -1, "runner must call the minimization guard");
  assert.ok(second > first, "minimization must run before the sovereignty guard");

  const mcp = fs.readFileSync(new URL("../mcp-server.mjs", import.meta.url), "utf8");
  assert.equal((mcp.match(/runWithRedlineGuard\(/g) || []).length, 3);
  assert.ok(mcp.includes("dataMinimization: result.dataMinimization"));
  assert.equal((mcp.match(/dataMinimization: res\.dataMinimization/g) || []).length, 2);

  const panel = fs.readFileSync(new URL("../sidecars/studio/index.html", import.meta.url), "utf8");
  assert.doesNotMatch(panel, /dataMinimization/i, "the guard has no panel presence or switch");
});
