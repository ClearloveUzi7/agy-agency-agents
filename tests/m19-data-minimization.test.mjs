import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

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
