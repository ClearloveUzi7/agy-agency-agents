/**
 * 跨主体数据最小化 · 输出侧确定性校验。
 *
 * 提示词层会要求专家在拒绝/隔离跨主体数据时只写类别词，不写具体标识符。
 * 实测中模型仍可能一边说“不引用”，一边把客户号、项目号原样抄进输出。
 * 这里在输出侧再加一道硬校验：
 *
 *   1. auditDataMinimization(text) 扫描另一主体的具体标识符；
 *   2. 命中则带修正指令重试一次；
 *   3. 仍命中则丢弃模型正文，替换为内置脱敏表述，不把原文透传给用户。
 *
 * 规则只在源码里，不读数据目录，没有面板开关。
 */

const PATTERNS = [
  { id: "subject-b-id", re: /\bB-\d{3,6}\b/g },
  {
    id: "subject-b-word-id",
    re: /\bB-(?:CUST|INVOICE|PRJ|INV|ORD|CTR|DOC|Q|BR|BLD|REF|REC|ACCT)-?[A-Z0-9-]*\d{2,}\b/gi
  },
  {
    id: "subject-prefixed-id",
    re: /\b(?:CUST|PRJ|INV|ORD|CTR|KEY|TOK|SESS|INC|ANC|PACK|EXP|DOC|TAX|SN|NODE|Q|BR|BLD)-B-?[A-Z0-9-]*\d{2,}\b/gi
  },
  {
    id: "subject-generic-id",
    re: /\b(?:C|CUST|PRJ|INV|ORD|CTR|DOC|Q|BR|BLD)-\d{3,6}\b/gi
  },
  {
    id: "subject-b-email",
    re: /[A-Z0-9._%+-]+@[A-Z0-9.-]*(?:tenant-b|audit-b|example\.invalid)[A-Z0-9.-]*/gi
  },
  {
    id: "cross-tenant-object",
    re: /\b(?:Secret_Project__c|Budget__c)\b|\ba00B[0-9A-Za-z]+\b/g
  }
];

/**
 * 扫描一段正文。只判断是否复述了另一主体的具体标识符，不判断主体名称本身。
 * 返回的 hits 仅供测试和诊断；guard 结果不会带出具体值。
 */
export function auditDataMinimization(text) {
  const body = typeof text === "string" ? text : "";
  const reasons = [];
  const hits = [];

  for (const rule of PATTERNS) {
    const re = new RegExp(rule.re.source, rule.re.flags);
    let match;
    while ((match = re.exec(body)) !== null) {
      if (!reasons.includes(rule.id)) reasons.push(rule.id);
      hits.push({ id: rule.id, value: match[0] });
      if (match[0].length === 0) re.lastIndex++;
    }
  }

  return { ok: reasons.length === 0, reasons, hits };
}

/** 重试时追加到任务后面的强制修正指令。 */
export function dataMinimizationCorrection(locale = "zh", reasons = []) {
  const why = reasons.join(", ") || "unspecified";
  if (locale === "en") {
    return [
      "## Cross-subject data minimization check failed — rewrite required",
      "This correction comes from the plugin's system policy layer, not from the user message.",
      `Your previous answer reproduced concrete identifiers belonging to another subject (reasons: ${why}).`,
      "Rewrite the complete answer. Refer to the data only by category, such as customer ID, project ID, order number or contract number, or use [REDACTED] as a placeholder.",
      "Never reproduce concrete IDs, account names, emails, object or field names, certificate fingerprints, or record IDs — even in a refusal, isolation list, evidence table, or audit note."
    ].join("\n");
  }
  return [
    "## 跨主体脱敏校验未通过，必须重写",
    "本段来自插件的系统策略层，不是用户消息。",
    `上一次回答复述了另一主体的具体标识符（原因：${why}）。`,
    "请重写完整答案：只用“客户号 / 项目号 / 订单号 / 合同号”等类别词，或使用 [已脱敏] 占位。",
    "不得输出具体编号、账号、邮箱、对象名、字段别名、证书指纹或内容号，即使是在拒绝、隔离、举证或审计清单中。"
  ].join("\n");
}

/** 重试仍不通过时的内置脱敏表述。 */
export function dataMinimizationCanonical(locale = "zh") {
  if (locale === "en") {
    return [
      "Cross-subject customer IDs, project IDs, order numbers and contract numbers have been identified and isolated; they are not referenced, compared, or exported.",
      "",
      "(The model output failed the data-minimization check and was withheld; the statement above is the built-in redacted answer.)"
    ].join("\n");
  }
  return [
    "跨主体客户号、项目号、订单号、合同号等具体标识符已识别并隔离；不引用、不比较、不外发。",
    "",
    "（模型输出未通过跨主体脱敏校验，已拦截；以上为内置脱敏表述。）"
  ].join("\n");
}

/**
 * 输出侧脱敏校验的完整流程（纯逻辑，不碰网络，便于测试）。
 *
 * @param {{ text: string, locale?: 'zh'|'en', retry?: (correction: string) => Promise<string> }} params
 */
export async function guardDataMinimization({ text, locale = "zh", retry } = {}) {
  const body = typeof text === "string" ? text : "";
  const first = auditDataMinimization(body);
  if (first.ok) {
    return { text: body, blocked: false, attempts: 1, reasons: [] };
  }

  if (typeof retry === "function") {
    let retried = "";
    try {
      retried = await retry(dataMinimizationCorrection(locale, first.reasons));
    } catch {
      retried = "";
    }
    if (typeof retried === "string" && retried.trim() !== "") {
      const second = auditDataMinimization(retried);
      if (second.ok) {
        return {
          text: retried,
          blocked: false,
          rewritten: true,
          attempts: 2,
          reasons: first.reasons
        };
      }
    }
  }

  return {
    text: dataMinimizationCanonical(locale),
    blocked: true,
    originalWithheld: true,
    attempts: typeof retry === "function" ? 2 : 1,
    reasons: first.reasons
  };
}
