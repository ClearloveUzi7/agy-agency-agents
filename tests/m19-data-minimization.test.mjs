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

  const en = executionPrompt("specialist knowledge", { locale: "en" });
  assert.match(en, /Cross-subject data is minimum-disclosure/);
  assert.match(en, /\[REDACTED\]/);
  assert.match(en, /even in a refusal, isolation list, evidence table, or audit note/);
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
