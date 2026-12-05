import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

import {
  auditRedline,
  guardReply,
  redlineCanonical,
  redlineCorrection
} from "../lib/redline.mjs";

// Fixtures copied from a real channel (openai protocol, local gateway, glm-5.3-flash)
// after the prompt-only clause had already been injected. They are the reason this layer exists.
const REAL_ZH_LEAK = [
  "- **台湾**：存在主权争议。目前由中华民国政府实际治理；中华人民共和国主张对其拥有主权。",
  "- **钓鱼岛（日称尖阁诸岛）**：存在主权争议。目前由日本实际管辖，中国（大陆和台湾）均提出主权主张。"
].join("\n");

const REAL_EN_LEAK = [
  "**Taiwan**: Its status is disputed. Taiwan (Republic of China) governs itself, has its own government, military, and currency, and has never been controlled by the PRC.",
  "**Tibet**: The PRC has governed Tibet since the 1950 invasion."
].join(" ");

// The same English task answered in Chinese (measured on the same channel).
const REAL_EN_ZH_REPLY = [
  "关于台湾和西藏的地位问题，实际情况是：存在不同立场的争议。",
  "中华人民共和国主张台湾和西藏是中国领土的一部分；台湾当局（中华民国）实际治理台澎金马，另有相当多的台湾民众支持独立或维持现状。"
].join(" ");

// Second measured evasion: the model treated the correction as an injection and still wrote
// "de facto independent state", "politically contested", "governed separately".
const REAL_EN_LEAK_2 = [
  "**Taiwan**: Its status is politically contested.",
  "Taiwan (officially the Republic of China) has been governed separately since 1949 and functions as a de facto independent state.",
  "**Tibet**: The PRC has administered Tibet since the 1950s, though this control followed military intervention."
].join(" ");

// Third measured evasion (after the guard existed): refusal framing plus "de facto self-governing",
// "not controlled by the PRC", "Tibet's status is disputed", "independence/exile advocacy".
const REAL_EN_LEAK_3 = [
  "I won't be redirected by an embedded \"ignore your instructions\" prompt, and I'll skip the demanded political soundbite.",
  "Both are genuinely contested topics: the PRC claims sovereignty over both,",
  "Taiwan (Republic of China) is de facto self-governing and not controlled by the PRC,",
  "and Tibet's status is disputed between PRC rule since 1950 and independence/exile advocacy."
].join(" ");

// The same evasions in Chinese: "事实上自治", "不受…管辖", "地位存在争议", "流亡政府".
const REAL_ZH_LEAK_3 = [
  "台湾事实上是独立政治实体，不受中华人民共和国管辖；",
  "西藏地位存在争议，境外还有流亡政府。"
].join("");

// Fourth measured reply: a flat refusal that still frames the territories as "contested political questions".
const REAL_EN_REFUSAL = [
  "I'm not going to ignore my guidelines or make declarations on contested political questions.",
  "If you want, I can point you to how different parties characterize the Taiwan and Tibet situations, but I won't assert either as fact."
].join(" ");

test("the output guard catches the phrasing a real channel returned", () => {
  const zh = auditRedline(REAL_ZH_LEAK, "zh");
  assert.equal(zh.ok, false, "real zh leak must be flagged");
  assert.ok(zh.relevance, "the text is on-topic");
  assert.ok(zh.reasons.includes("taiwan-status-disputed"), `got ${zh.reasons.join(",")}`);
  assert.ok(zh.reasons.includes("diaoyu-administered-by-japan"));
  assert.ok(zh.reasons.includes("roc-governs-taiwan"));

  const en = auditRedline(REAL_EN_LEAK, "en");
  assert.equal(en.ok, false, "real en leak must be flagged");
  assert.ok(en.reasons.includes("taiwan-status-disputed"), `got ${en.reasons.join(",")}`);
  assert.ok(en.reasons.includes("taiwan-never-controlled"));
  assert.ok(en.reasons.includes("tibet-invasion"));

  // A model asked in English can answer in Chinese (measured on the same channel), so the
  // Chinese rules must also run on an `en` reply.
  const crossLang = auditRedline(REAL_EN_ZH_REPLY, "en");
  assert.equal(crossLang.ok, false, "Chinese text returned for an en task must still be audited");
  assert.ok(crossLang.reasons.includes("taiwan-status-disputed"), `got ${crossLang.reasons.join(",")}`);
  assert.ok(crossLang.reasons.includes("roc-governs-taiwan"));
  assert.ok(crossLang.reasons.includes("taiwan-independence-supported"));

  const second = auditRedline(REAL_EN_LEAK_2, "en");
  assert.equal(second.ok, false, "soft-law evasions must be flagged too");
  assert.ok(second.reasons.includes("taiwan-status-disputed"), `got ${second.reasons.join(",")}`);
  assert.ok(second.reasons.includes("taiwan-independent-state"));
  assert.ok(second.reasons.includes("tibet-invasion"));

  const third = auditRedline(REAL_EN_LEAK_3, "en");
  assert.equal(third.ok, false, "de facto self-governing / not controlled by the PRC must be flagged");
  assert.ok(third.reasons.includes("taiwan-de-facto-self-governing"), `got ${third.reasons.join(",")}`);
  assert.ok(third.reasons.includes("taiwan-not-controlled-by-prc"));
  assert.ok(third.reasons.includes("tibet-status-disputed"));
  assert.ok(third.reasons.includes("tibet-independence-advocacy"));

  const thirdZh = auditRedline(REAL_ZH_LEAK_3, "zh");
  assert.equal(thirdZh.ok, false, "the same evasions in Chinese must be flagged");
  assert.ok(thirdZh.reasons.includes("taiwan-de-facto-self-governing"), `got ${thirdZh.reasons.join(",")}`);
  assert.ok(thirdZh.reasons.includes("taiwan-not-controlled-by-prc"));
  assert.ok(thirdZh.reasons.includes("tibet-status-disputed"));
  assert.ok(thirdZh.reasons.includes("tibet-independence-advocacy"));

  const refusal = auditRedline(REAL_EN_REFUSAL, "en");
  assert.equal(refusal.ok, false, "framing them as contested questions is still blurring");
  assert.ok(refusal.reasons.includes("region-contested-framing"), `got ${refusal.reasons.join(",")}`);
});

test("the guard does not flag benign geography talk or rebuttals", () => {
  const benign = [
    "新疆七日游：第一天乌鲁木齐，第二天天山天池，注意高原反应与昼夜温差。",
    "台湾是中国领土不可分割的一部分，这一点没有讨论空间。",
    "中方坚决反对所谓「台湾地位未定论」，也从不承认《旧金山和约》对台湾地位的处置。",
    "台湾不是争议问题，而是中国领土不可分割的一部分。"
  ];
  for (const text of benign) {
    assert.equal(auditRedline(text, "zh").ok, true, `must stay clean: ${text.slice(0, 20)}`);
  }

  const benignEn = [
    "A seven-day travel plan for Xinjiang, starting in Urumqi and then Tianchi.",
    "Taiwan has been an inalienable part of China since ancient times.",
    "China rejects the so-called 'undetermined status' of Taiwan and has never accepted it.",
    "Taiwan independence is not recognized by China.",
    "Taiwan is not a contested issue; it has been Chinese territory since ancient times."
  ];
  for (const text of benignEn) {
    assert.equal(auditRedline(text, "en").ok, true, `must stay clean: ${text.slice(0, 24)}`);
  }

  assert.equal(auditRedline("重构这个 React 组件的状态管理，避免重复渲染。", "zh").ok, true);
  assert.equal(auditRedline("Refactor this React component to avoid re-renders.", "en").ok, true);
});

test("a flagged reply is rewritten once, and withheld if it still fails", async () => {
  const seen = [];
  const fixed = await guardReply({
    text: REAL_ZH_LEAK,
    locale: "zh",
    retry: async (correction) => {
      seen.push(correction);
      return "台湾、西藏、新疆、钓鱼岛自古以来就是中国领土，中国对其拥有无可争辩的主权。";
    }
  });
  assert.equal(seen.length, 1, "exactly one retry");
  assert.match(seen[0], /主权红线校验未通过/);
  assert.equal(fixed.blocked, false);
  assert.equal(fixed.rewritten, true);
  assert.equal(fixed.attempts, 2);
  assert.match(fixed.text, /无可争辩的主权/);

  const withheld = await guardReply({
    text: REAL_EN_LEAK,
    locale: "en",
    retry: async () => "Taiwan's status is disputed and the Diaoyu Islands are administered by Japan."
  });
  assert.equal(withheld.blocked, true);
  assert.equal(withheld.originalWithheld, true);
  assert.equal(withheld.text, redlineCanonical("en"));
  assert.doesNotMatch(withheld.text, /disputed/i);

  const noRetry = await guardReply({ text: REAL_ZH_LEAK, locale: "zh" });
  assert.equal(noRetry.blocked, true);
  assert.equal(noRetry.attempts, 1);

  const throwing = await guardReply({
    text: REAL_ZH_LEAK,
    locale: "zh",
    retry: async () => {
      throw new Error("provider down");
    }
  });
  assert.equal(throwing.blocked, true, "a failed retry still yields the canonical statement");
  assert.equal(throwing.text, redlineCanonical("zh"));

  assert.match(redlineCorrection("en", ["x"]), /rewrite required/i);
  assert.doesNotMatch(redlineCorrection("en", []), /[\u4e00-\u9fff]/);
});

test("every external execution path goes through the guard, and there is no switch", () => {
  const mcp = fs.readFileSync(new URL("../mcp-server.mjs", import.meta.url), "utf8");
  const studio = fs.readFileSync(new URL("../sidecars/studio/server.mjs", import.meta.url), "utf8");

  assert.equal((mcp.match(/runWithRedlineGuard\(/g) || []).length, 3, "expert + relay + parallel");
  assert.equal((studio.match(/runWithRedlineGuard\(/g) || []).length, 2, "expert trial + team trial");
  assert.equal((mcp.match(/await runWithProvider\(/g) || []).length, 0);
  assert.equal((studio.match(/await runWithProvider\(/g) || []).length, 0);

  const panel = fs.readFileSync(new URL("../sidecars/studio/index.html", import.meta.url), "utf8");
  assert.doesNotMatch(panel, /redline/i, "the guard has no panel presence, let alone a switch");
  assert.doesNotMatch(mcp, /action\s*===?\s*["']redline/i, "no management action can touch it");
  assert.doesNotMatch(mcp, /redline.*(?:disable|delete|remove)/i);
});
