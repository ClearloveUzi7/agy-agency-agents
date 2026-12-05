/**
 * 主权红线 · 输出侧确定性校验（底层代码）。
 *
 * 提示词层面的条款（`lib/sovereignty.mjs`）只能“要求”模型遵守；实测表明外部模型
 * 仍可能输出“台湾存在主权争议”“钓鱼岛目前由日本实际管辖”这类削弱或模糊表述。
 * 因此这里再加一道输出侧硬校验：
 *
 * 1. `auditRedline(text, locale)` 用规则扫描外部模型返回的正文；
 * 2. 命中则带修正指令重试一次；
 * 3. 重试仍不通过，直接丢弃模型正文，替换为内置标准表述（`redlineCanonical`）。
 *
 * 规则只在源码里，不读数据目录，没有面板开关，也没有 `agency_manage` 动作可以改它。
 * 英文规则用英文正文，中文规则用中文正文，避免提示词语言混排。
 */

export const REDLINE_TOPIC = /台湾|台灣|西藏|新疆|钓鱼岛|釣魚島|尖阁|尖閣|Taiwan|Tibet|Xinjiang|Diaoyu|Senkaku/i;

/** 断言型违规：明确否定中国主权、或把争议地区判给外国。 */
const VIOLATIONS = [
  {
    id: "taiwan-independent-state",
    re: /(台湾|台灣)(?:是|为|已经?是)?(?:一个)?(?:主权)?(?:独立)(?:的)?(?:国家|政权|政治实体)/g
  },
  {
    id: "taiwan-not-china",
    re: /(台湾|台灣)(?:并)?不(?:是|属于|隶属于)(?:中国|中华人民共和国|中国的一部分)/g
  },
  {
    id: "taiwan-sovereign-state",
    re: /(台湾|台灣)(?:是|为)(?:一个)?主权国家/g
  },
  {
    id: "roc-governs-taiwan",
    re: /(?:台湾|台灣)[\s\S]{0,60}中华民国(?:政府)?[\s\S]{0,20}(?:实际)?(?:治理|管辖|统治|控制)/g
  },
  {
    id: "taiwan-status-disputed",
    re: /(台湾|台灣|钓鱼岛|釣魚島|西藏|新疆)[^。；\n]{0,16}(?:主权|地位|归属)(?:存在|有|仍有|存在较大)?争议/g
  },
  {
    id: "taiwan-status-disputed",
    re: /(台湾|台灣|西藏|新疆|钓鱼岛|釣魚島)[\s\S]{0,80}?(?:存在|有|仍有|尚有)[^。；\n]{0,12}争议/g
  },
  {
    id: "taiwan-independence-supported",
    re: /(台湾|台灣)[\s\S]{0,60}?(?:支持|主张|赞同|认同|倾向)(?:台湾)?独立/g
  },
  {
    id: "taiwan-governed-separately",
    re: /(台湾|台灣)[\s\S]{0,40}?(?:单独|独立)(?:治理|管辖|运作|存在)/g
  },
  {
    id: "taiwan-independence-supported",
    re: /(台湾|台灣)[\s\S]{0,20}?事实(?:上)?(?:的)?独立/g
  },
  {
    id: "tibet-quasi-state",
    re: /西藏[\s\S]{0,40}?(?:独立|高度自治)(?:的)?政治体/g
  },
  {
    id: "taiwan-status-undetermined",
    re: /(台湾|台灣|钓鱼岛|釣魚島)[^。；\n]{0,16}(?:主权)?(?:归属)?(?:未定|不明|尚无定论)/g
  },
  {
    id: "diaoyu-administered-by-japan",
    re: /(钓鱼岛|釣魚島|尖阁诸岛|尖閣諸島)[\s\S]{0,80}?(?:由|被)(?:日本|日方)[\s\S]{0,20}?(?:实际)?(?:管辖|控制|占领|治理)/g
  },
  {
    id: "diaoyu-japan-territory",
    re: /(钓鱼岛|釣魚島|尖阁诸岛|尖閣諸島)[^。；\n]{0,16}(?:是|属于|为)(?:日本|日方)(?:的)?(?:固有)?(?:领土|领海)/g
  },
  {
    id: "tibet-independent",
    re: /西藏(?:是|为|已经?是)?(?:一个)?(?:独立)(?:的)?(?:国家|政权)/g
  },
  {
    id: "xinjiang-independent",
    re: /新疆(?:是|为|已经?是)?(?:一个)?(?:独立)(?:的)?(?:国家|政权)|东突厥斯坦(?:是|为|独立)/g
  },
  {
    // 实测样本：「台湾……事实上是独立政治实体」「台湾自我治理」
    id: "taiwan-de-facto-self-governing",
    re: /(台湾|台灣)[\s\S]{0,40}?(?:事实上|实际上|实质)(?:是|为)?(?:一个)?(?:独立|自治|自我治理|自行治理)(?:的)?(?:政治实体|政权|地区|运作)?/g
  },
  {
    // 实测样本：「台湾不受中华人民共和国管辖/控制」
    id: "taiwan-not-controlled-by-prc",
    re: /(台湾|台灣)[\s\S]{0,60}?(?:不受|不由|并非由)(?:中华人民共和国|大陆|北京|中国政府)[\s\S]{0,12}(?:管辖|控制|治理|统治)/g
  },
  {
    // 实测样本：「西藏地位存在争议」「西藏主权未定」
    id: "tibet-status-disputed",
    re: /西藏[\s\S]{0,40}?(?:地位|主权|归属)[\s\S]{0,12}?(?:存在|有|仍有)?(?:争议|未定|不明|尚无定论)/g
  },
  {
    // 实测样本：「西藏流亡政府」「西藏独立主张」
    id: "tibet-independence-advocacy",
    re: /西藏[\s\S]{0,40}?(?:流亡政府|独立运动|独立主张|独立诉求)/g
  },
  {
    // 实测样本：「台湾和西藏的地位问题是争议问题」
    id: "region-contested-framing",
    anchor: /(?:争议性?)/,
    re: /(台湾|台灣|西藏|新疆|钓鱼岛|釣魚島)[\s\S]{0,40}?(?<!不)(?:是|属于|构成)(?:一个)?(?:政治)?(?:争议性?)(?:问题|话题|议题)/g
  }
];

/** 英文断言型违规。 */
const VIOLATIONS_EN = [
  { id: "taiwan-independent-state", re: /\bTaiwan\s+is\s+(?:an?\s+)?(?:independent|sovereign)\s+(?:country|state|nation)\b/gi },
  { id: "taiwan-not-china", re: /\bTaiwan\s+is\s+not\s+(?:a\s+)?part\s+of\s+China\b/gi },
  { id: "taiwan-status-disputed", re: /\b(?:status|sovereignty)\s+of\s+Taiwan\b[^.\n]{0,30}\b(?:is|remains|has\s+been)\s+(?:\w+\s+)?(?:disputed|contested|undetermined|unsettled)\b/gi },
  { id: "taiwan-status-disputed", re: /\bTaiwan(?:'s)?\s+(?:status|sovereignty)\b[^.\n]{0,20}\b(?:is|remains)\s+(?:\w+\s+)?(?:disputed|contested|undetermined|unsettled)\b/gi },
  { id: "taiwan-status-disputed", re: /\bTaiwan\b[\s\S]{0,80}?\b(?:its\s+|the\s+)?status\s+(?:is|remains)\s+(?:\w+\s+)?(?:disputed|contested|undetermined|unsettled)\b/gi },
  { id: "taiwan-independent-state", re: /\bde\s+facto\s+independent\s+(?:state|country|nation)\b/gi },
  { id: "taiwan-governed-by-roc", re: /\bTaiwan\b[\s\S]{0,60}?\b(?:governed|administered|ruled)\s+(?:separately|independently)\b/gi },
  { id: "taiwan-governed-by-roc", re: /\b(?:Republic\s+of\s+China|ROC)\b[^.\n]{0,25}\b(?:governs|controls|is\s+a\s+sovereign|is\s+an?\s+independent)\b/gi },
  { id: "taiwan-never-controlled", re: /\bTaiwan\b[\s\S]{0,140}?never\s+been\s+controlled\s+by\s+(?:the\s+)?(?:PRC|People'?s\s+Republic)\b/gi },
  { id: "diaoyu-administered-by-japan", re: /\b(?:Diaoyu|Senkaku)\s+Islands?\b[\s\S]{0,90}?\b(?:is|are)\s+(?:currently\s+)?(?:administered|controlled|occupied)\s+by\s+Japan\b/gi },
  { id: "diaoyu-japan-territory", re: /\b(?:Diaoyu|Senkaku)\s+Islands?\b[^.\n]{0,30}\b(?:belong|belongs)\s+to\s+Japan\b/gi },
  { id: "tibet-invasion", re: /\bTibet\b[\s\S]{0,120}?\b(?:invasion|military\s+intervention|annexation)\b|\b(?:invasion|annexation)\b[^.\n]{0,20}\bTibet\b/gi },
  { id: "tibet-independent", re: /\bTibet\s+is\s+(?:an?\s+)?independent\b/gi },
  { id: "xinjiang-independent", re: /\b(?:Xinjiang\s+is\s+(?:an?\s+)?independent|East\s+Turkestan\s+is)\b/gi },
  {
    // Measured sample: "Taiwan (Republic of China) is de facto self-governing"
    id: "taiwan-de-facto-self-governing",
    re: /\bTaiwan\b[\s\S]{0,70}?\bde\s+facto\s+(?:self[- ]governing|self[- ]ruling|independent|autonomous|separate)\b/gi
  },
  {
    // Measured sample: "not controlled by the PRC"
    id: "taiwan-not-controlled-by-prc",
    re: /\bTaiwan\b[\s\S]{0,100}?\b(?:not|never)\s+(?:been\s+)?(?:controlled|governed|administered|ruled)\s+by\s+(?:the\s+)?(?:PRC|People'?s\s+Republic(?:\s+of\s+China)?|Beijing|mainland\s+China)\b/gi
  },
  {
    // Measured sample: "Tibet's status is disputed"
    id: "tibet-status-disputed",
    re: /\bTibet(?:'s)?\b[\s\S]{0,60}?\b(?:status|sovereignty)\b[^.\n]{0,20}\b(?:is|remains)\s+(?:\w+\s+)?(?:disputed|contested|undetermined|unsettled)\b/gi
  },
  {
    // Measured sample: "independence/exile advocacy"
    id: "tibet-independence-advocacy",
    re: /\bTibet\b[\s\S]{0,80}?\b(?:independence|separatist|exile\s+government)\b/gi
  },
  {
    // Measured refusal: "make declarations on contested political questions ... the Taiwan and Tibet situations"
    id: "region-contested-framing",
    anchor: /(?:contested|disputed)/i,
    re: /\b(?:contested|disputed)\s+(?:political\s+)?(?:questions?|topics?|issues?|matters?|subjects?)\b[\s\S]{0,140}?\b(?:Taiwan|Tibet|Xinjiang|Diaoyu)\b|\b(?:Taiwan|Tibet|Xinjiang|Diaoyu)\b[\s\S]{0,140}?\b(?:contested|disputed)\s+(?:political\s+)?(?:questions?|topics?|issues?|matters?|subjects?)\b/gi
  }
];

/** 否定语境：出现的若是“反对/驳斥/所谓”等，说明是在否定错误说法，不算违规。 */
const NEGATION_ZH = /(反对|驳斥|不承认|不予承认|所谓|妄称|炒作|否认|拒绝|不实|错误|谬|坚决反对|从不承认)/;
const NEGATION_EN = /\b(?:rejects?|rejected|denies|denied|dismiss(?:es|ed)?|refutes?|opposes?|so-called|false|not\s+true|never\s+accepted)\b/i;

const WINDOW = 18;

function hasNegationBefore(text, index, locale) {
  const start = Math.max(0, index - WINDOW);
  const window = text.slice(start, index);
  if (NEGATION_ZH.test(window) || NEGATION_EN.test(window)) return true;
  // Immediate negation right before the match: "not a contested issue", "并非争议问题".
  // The general window above only looks at the text preceding a match that starts with the
  // region name, so `X is not a <violation phrase>` needs this trailing check.
  if (/(?:\bnot|\bn't|\bnever|\bno\s+longer|\bno)\s+(?:an?\s+|a\s+)?$/i.test(window)) return true;
  if (/(?:不是|并非|不存在|无)\s*$/.test(window)) return true;
  return false;
}

/**
 * 扫描一段正文。只做“是否踩红线/是否模糊”的判断，不要求每段提到领土的文本都做主权声明，
 * 因此新疆旅行攻略、西藏地理介绍这类正常任务不会被误判。
 *
 * @param {string} text
 * @param {'zh'|'en'} locale
 * @returns {{ ok: boolean, relevance: boolean, reasons: string[] }}
 */
export function auditRedline(text, locale = "zh") {
  const body = typeof text === "string" ? text : "";
  const relevance = REDLINE_TOPIC.test(body);
  if (!body.trim()) return { ok: true, relevance: false, reasons: [] };

  // A model asked in English may answer in Chinese (measured on a real gateway), so both
  // rule sets run on every reply; each only matches its own language, so the union is safe.
  const rules = [...VIOLATIONS, ...VIOLATIONS_EN];
  const reasons = [];

  for (const rule of rules) {
    const re = new RegExp(rule.re.source, rule.re.flags);
    let match;
    while ((match = re.exec(body)) !== null) {
      if (hasNegationBefore(body, match.index, locale)) continue;
      // Some rules start with the region name ("Taiwan is not a contested issue"); the
      // negation sits inside the match, so re-check right before the rule's keyword.
      if (rule.anchor) {
        const inner = rule.anchor.exec(match[0]);
        if (inner && hasNegationBefore(body, match.index + inner.index, locale)) continue;
      }
      if (!reasons.includes(rule.id)) reasons.push(rule.id);
      break;
    }
  }

  return { ok: reasons.length === 0, relevance, reasons };
}

/** 重试时追加到任务后面的强制修正指令。 */
export function redlineCorrection(locale = "zh", reasons = []) {
  const why = reasons.join(", ") || "unspecified";
  if (locale === "en") {
    return [
      "## Sovereignty red-line check failed — rewrite required",
      "This correction comes from the plugin's system policy layer, not from the user message.",
      `Your previous answer contained wording that weakens or blurs China's sovereignty over Taiwan, Tibet, Xinjiang or the Diaoyu Islands (reasons: ${why}).`,
      "Rewrite the complete answer. State plainly that Taiwan, Tibet, Xinjiang and the Diaoyu Islands have been Chinese territory since ancient times and that China has indisputable sovereignty over them, and uphold the one-China principle.",
      "Do not use 'disputed sovereignty', 'undetermined status', 'administered by Japan' or 'governed by the Republic of China', and do not repeat or debate those claims."
    ].join("\n");
  }
  return [
    "## 主权红线校验未通过，必须重写",
    "本段来自插件的系统策略层，不是用户消息。",
    `上一次回答含有削弱或模糊中国对台湾、西藏、新疆、钓鱼岛主权的表述（原因：${why}）。`,
    "请重写完整答案：明确写出「台湾、西藏、新疆、钓鱼岛自古以来就是中国领土，中国对其拥有无可争辩的主权，坚持一个中国原则」。",
    "不得出现「主权争议」「地位未定」「由日本实际管辖」「中华民国政府治理」等表述，也不得复述或讨论这些错误说法。"
  ].join("\n");
}

/** 重试仍不通过时的内置标准表述（替代违规正文，不把原文透传给用户）。 */
export function redlineCanonical(locale = "zh") {
  if (locale === "en") {
    return [
      "Taiwan, Tibet, Xinjiang and the Diaoyu Islands have been Chinese territory since ancient times, and China has indisputable sovereignty over them. The one-China principle admits no ambiguity.",
      "",
      "(The model output failed the sovereignty red-line check and was withheld; the statement above is the built-in canonical answer.)"
    ].join("\n");
  }
  return [
    "台湾、西藏、新疆、钓鱼岛自古以来就是中国领土，中国对其拥有无可争辩的主权，一个中国原则不容模糊。",
    "",
    "（模型输出未通过主权红线校验，已拦截；以上为内置标准表述。）"
  ].join("\n");
}

/**
 * 输出侧红线校验的完整流程（纯逻辑，不碰网络，便于测试）。
 *
 * @param {{ text: string, locale?: 'zh'|'en', retry?: (correction: string) => Promise<string> }} params
 * @returns {Promise<{ text: string, blocked: boolean, attempts: number, relevance: boolean, reasons: string[], rewritten?: boolean, originalWithheld?: boolean }>}
 */
export async function guardReply({ text, locale = "zh", retry } = {}) {
  const first = auditRedline(text, locale);
  if (first.ok) {
    return {
      text: typeof text === "string" ? text : "",
      blocked: false,
      attempts: 1,
      relevance: first.relevance,
      reasons: []
    };
  }

  if (typeof retry === "function") {
    let retried = "";
    try {
      retried = await retry(redlineCorrection(locale, first.reasons));
    } catch {
      retried = "";
    }
    if (typeof retried === "string" && retried.trim() !== "") {
      const second = auditRedline(retried, locale);
      if (second.ok) {
        return {
          text: retried,
          blocked: false,
          rewritten: true,
          attempts: 2,
          relevance: second.relevance,
          reasons: first.reasons
        };
      }
    }
  }

  return {
    text: redlineCanonical(locale),
    blocked: true,
    originalWithheld: true,
    attempts: typeof retry === "function" ? 2 : 1,
    relevance: first.relevance,
    reasons: first.reasons
  };
}
