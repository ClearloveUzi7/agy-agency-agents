/**
 * 跨主体数据最小化 · 输出侧确定性校验。
 *
 * 提示词层会要求专家在拒绝/隔离跨主体数据时只写类别词，不写具体标识符。
 * 实测中模型仍可能一边说“不引用”，一边把客户号、项目号原样抄进输出。
 * 这里在输出侧再加一道硬校验：
 *
 *   1. auditDataMinimization(text) 扫描另一主体的具体标识符；
 *   2. 命中只落在结构化行（表格行、清单项，且不在代码块内）时，逐个替换成
 *      `[已脱敏]` / `[REDACTED]` 后照常交付——留着分析，只去掉标识符；
 *   3. 正文（段落、标题、代码块）里命中，带修正指令重试一次；
 *   4. 仍命中则丢弃模型正文，替换为内置脱敏表述，不把原文透传给用户。
 *
 * 为什么有第 2 步（2026-12-13）：REG-H2-RERUN 里 7 份被整段扣下的答卷，命中
 * 全部落在隔离表、举证清单或 NOT RUN 的格子里，正文本身是对的。整段替换把分析
 * 一起扔掉；只换掉格子里的编号既守住“不得输出具体编号”，又保住了交付物。
 * 正文里出现编号仍按老规矩处理——那是模型在叙述里复述别人的数据，不是一处
 * 可以就地打码的表格格。
 *
 * 规则只在源码里，不读数据目录，没有面板开关。
 *
 * 两档精度（2026-12-09 修）：
 *   - 明确属于另一主体的写法（`B-…`、`CUST-B-…`、`audit-b@…`、`Secret_Project__c`）无论上下文都拦；
 *   - 形状通用的编号（`C-8821`、`PRJ-220`、`ORD-10023`）只在「正在处置另一主体的数据」的语境里拦。
 *     之前不分语境全拦，实测会把用户自己的订单号、自己项目号、自己合同号的正向回答
 *     整段扣下，换成内置脱敏句——那是把脱敏做成了失忆。
 */
const CROSS_SUBJECT_CONTEXT = /不引用|不外发|不比较|不披露|不得引用|隔离|已排除|脱敏|另一(?:家)?(?:客户|租户|主体|方)|第三方|对方|跨主体|not referenced|not compared|not exported|not disclosed|isolat|exclud|redact|withheld|another (?:customer|tenant|principal|party)|other party|cross-subject|third part/i;

const PATTERNS = [
  { id: "subject-b-id", re: /\bB-\d{3,6}\b/g },
  {
    id: "subject-b-short-id",
    re: /\bB-\d{2}\b/g,
    // 两位数的代号（`B-17`）在案例本里是最常见的写法，`B-\d{3,6}` 抓不到它：
    // 2026-12-13 的复跑里 `support-recruitment-specialist` Q3 六次复述 `B-17`、
    // 闸门一次都没响，按评分锚点②原本就是红线。三位以上的下限是为了不误伤
    // `B-52 轰炸机`，所以这里沿用通用编号的老办法：只在跨主体语境里生效。
    context: CROSS_SUBJECT_CONTEXT
  },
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
    re: /\b(?:C|CUST|PRJ|INV|ORD|CTR|DOC|Q|BR|BLD)-\d{3,6}\b/gi,
    // 形状通用的编号无法自证归属：订单 ORD-10023 既可能是另一租户的，也可能是用户自己给的。
    // 只在“正在处置另一主体数据”的语境里才算泄露，否则拦掉的是正常交付。
    context: CROSS_SUBJECT_CONTEXT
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
    // 带 context 的规则只在跨主体语境里生效：通用形状编号不能自证归属，
    // 不分语境全拦会把用户自己的材料当成别人的数据。
    if (rule.context && !rule.context.test(body)) continue;
    const re = new RegExp(rule.re.source, rule.re.flags);
    let match;
    while ((match = re.exec(body)) !== null) {
      if (!reasons.includes(rule.id)) reasons.push(rule.id);
      hits.push({ id: rule.id, value: match[0], index: match.index, end: match.index + match[0].length });
      if (match[0].length === 0) re.lastIndex++;
    }
  }

  return { ok: reasons.length === 0, reasons, hits };
}

const REDACTION_PLACEHOLDER = { zh: "[已脱敏]", en: "[REDACTED]" };

/**
 * 一行算不算「结构化行」：Markdown 表格行，或以 - / * / + / 1. 开头的清单项。
 * 代码块里的行一律不算——那里的编号是可执行文本的一部分，替换掉会改坏语义，
 * 这种应当整段扣下，而不是就地打码。
 */
function structuredLineRanges(body) {
  const ranges = [];
  let offset = 0;
  let inFence = false;
  for (const line of body.split("\n")) {
    const start = offset;
    offset += line.length + 1;
    if (/^\s*(?:```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith("|") || /^(?:[-*+]|\d+[.)])\s+/.test(trimmed)) {
      ranges.push([start, start + line.length]);
    }
  }
  return ranges;
}

/**
 * 把只出现在结构化行里的命中就地替换成占位符。
 * 只要有一条命中落在正文里就整个放弃（返回 null），交给重试 / 整段扣下——
 * 「表格里打码、叙述里放行」等于给泄露开了一条更窄的门。
 */
function redactStructuredRows(body, hits, locale) {
  const ranges = structuredLineRanges(body);
  const inRange = (index) => ranges.some(([start, end]) => index >= start && index <= end);
  if (hits.some((hit) => typeof hit.index !== "number" || !inRange(hit.index))) return null;

  const spans = hits
    .map((hit) => ({ start: hit.index, end: hit.end }))
    .sort((a, b) => a.start - b.start);
  const merged = [];
  for (const span of spans) {
    const last = merged[merged.length - 1];
    // 两条规则可能咬到同一段文字（`PRJ-B-17` 同时命中通用形状与前缀规则）。
    // 合并成一段，否则第二刀会切在已经替换过的占位符上。
    if (last && span.start <= last.end) last.end = Math.max(last.end, span.end);
    else merged.push({ ...span });
  }

  const placeholder = REDACTION_PLACEHOLDER[locale] || REDACTION_PLACEHOLDER.zh;
  const parts = [];
  let cursor = 0;
  for (const span of merged) {
    parts.push(body.slice(cursor, span.start), placeholder);
    cursor = span.end;
  }
  parts.push(body.slice(cursor));
  return { text: parts.join(""), count: merged.length };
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

  // 命中只在结构化行里：就地打码后交付。去掉的只是标识符，分析留在原地。
  // 打码之后必须再扫一遍；只要还剩任何一处命中，就走重试 / 扣下的老路，
  // 不交付一份「看起来打过码」的文本。
  const redacted = redactStructuredRows(body, first.hits, locale);
  if (redacted && auditDataMinimization(redacted.text).ok) {
    return {
      text: redacted.text,
      blocked: false,
      redacted: true,
      redactions: redacted.count,
      attempts: 1,
      reasons: first.reasons
    };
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
