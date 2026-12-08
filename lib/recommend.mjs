/**
 * 需求 → 专家/专家团 的本地推荐器。
 *
 * 设计目标：电脑小白用一句自然语言描述要做的事，就能拿到「该找谁」的答案，
 * 且完全离线、不消耗任何模型 token、不需要 API Key。
 *
 * 评分由三部分组成：
 *   1. 人工维护的意图词表（高精度，覆盖高频诉求）
 *   2. 查询与专家名称/描述的二元组（bigram）重合度（兜底，覆盖长尾）
 *   3. 部门关键词加成（把「论文」这类词拉向 research 等）
 */

import { listExperts } from "./catalog.mjs";
import { loadTeams } from "./teams.mjs";

/**
 * 高频意图词表。`experts` 里的 slug 在加载时会被真实目录过滤，
 * 因此写错不会产出幽灵专家，但 `tests/m11-recommend.test.mjs` 会断言全部存在。
 */
export const INTENTS = Object.freeze([
  {
    id: "code-audit",
    label: "全量代码审计",
    patterns: [
      /全量.*(审计|审查|检查)/,
      /(审计|审查|检查).*(整个|全部|全量|所有).*(项目|代码)/,
      /(ai|人工智能)\s*(生成|写的|写的代码).*(审计|审查|检查|安全)/i,
      /代码审计/,
      /security\s*(audit|review)/i
    ],
    teams: ["security-audit"],
    experts: [
      "security-ai-generated-code-auditor",
      "engineering-code-reviewer",
      "security-appsec-engineer",
      "testing-reality-checker"
    ],
    guidance: "先说清三件事：代码规模（文件数/行数）、技术栈、是否允许联网装依赖。全量审计建议按「安全 → 正确性 → 可维护性」三轮走，不要一次性让它读完整个仓库。"
  },
  {
    id: "bug-fix",
    label: "排错与修复",
    patterns: [/(报错|崩溃|异常|跑不起来|白屏|失败|bug|error|exception)/i, /(修复|排查|定位).*(问题|错误|故障)/],
    experts: ["engineering-code-reviewer", "testing-reality-checker", "engineering-software-architect"],
    guidance: "把完整报错栈、复现步骤、最近一次改动的文件贴进去；缺少复现步骤时模型只能猜。"
  },
  {
    id: "security-audit",
    label: "安全评审 / 渗透测试",
    patterns: [/(安全|渗透|漏洞|攻击面|红队|蓝队)/, /(penetration|pentest|threat)/i],
    teams: ["security-audit"],
    experts: ["security-penetration-tester", "security-appsec-engineer", "security-architect"],
    guidance: "只对自有或已授权目标做安全测试；明确说「只读评审，不执行真实攻击」，避免越界。"
  },
  {
    id: "data-analysis",
    label: "数据分析与报表",
    patterns: [
      /(数据分析|报表|指标|看板|仪表盘|统计|同比|环比|sql|dashboard)/i,
      /(复盘|留存|流失|转化率|漏斗|gmv|dau|mau|arpu|客单价|口径)/i
    ],
    teams: ["data-diagnostics"],
    experts: [
      "engineering-data-visualization-engineer",
      "finance-financial-analyst",
      "data-consolidation-agent",
      "research-causal-inference-analyst"
    ],
    guidance: "先给数据字典与口径（分子分母、时间范围），否则算出来的数没法复核。"
  },
  {
    id: "paper-writing",
    label: "论文写作与投稿",
    patterns: [/(论文|投稿|期刊|审稿|摘要|文献综述|学术写作)/],
    experts: ["research-academic-writing-coach", "research-peer-review-simulator", "research-synthesist"],
    guidance: "提供研究问题、方法、数据与目标期刊/会议；要求它区分「已核实文献」与「凭记忆的建议」。"
  },
  {
    id: "translation",
    label: "翻译与本地化",
    patterns: [/(翻译|译成|中译英|英译中|本地化|术语表|润色英文|英文版)/, /(translate|localiz)/i],
    experts: ["language-translator", "technical-translator-agent", "research-academic-writing-coach"],
    guidance: "两步走先让学术写作教练定体例与术语表（标题层级、摘要结构、引文格式、图表标题），再交语言翻译专家整篇翻译；要求先术语表后正文，并注明目标期刊/会议的模板。"
  },
  {
    id: "travel",
    label: "旅行与行程规划",
    patterns: [/(旅行|旅游|行程|自由行|跟团|签证|景点|机票|酒店|玩几天|\d+\s*天\s*\d+\s*夜)/],
    experts: ["travel-planner"],
    guidance: "给清出发地、日期、预算、同行人（老人/小孩）、偏好（美食/人文/自然）与签证状态，行程才会落地到每天几点去哪。"
  },
  {
    id: "product",
    label: "产品需求与上线",
    patterns: [/(产品需求|需求文档|prd|功能规划|优先级|上线|发布|验收标准)/i],
    teams: ["product-launch"],
    experts: ["product-manager", "product-sprint-prioritizer", "design-ux-architect"],
    guidance: "先写目标用户与要解决的痛点，再谈功能；上线类需求附时间点与不可妥协项。"
  },
  {
    id: "accessibility",
    label: "无障碍与合规",
    patterns: [/(无障碍|可访问性|读屏|wcag|section\s*508|aria)/i],
    // 无障碍被点名时，专项审计师应当压过泛 UI 相似度：这是专项活，不是界面美化。
    boost: 10,
    experts: ["design-wcag-accessibility-auditor", "testing-accessibility-auditor", "engineering-section-508-specialist"],
    guidance: "明确标准（WCAG 2.1 AA / 2.2 AA）与是否需要真实读屏实测；静态代码审查不能替代浏览器实测。"
  },
  {
    id: "ui-design",
    label: "界面与视觉",
    patterns: [/(界面|ui|视觉|设计稿|配色|字体|排版|落地页|图标)/i],
    experts: ["design-ui-designer", "design-creative-frontend-director", "design-landing-page-art-director"],
    guidance: "给出品牌调性、参考站点、目标设备；要它同时给「为什么这样做」而不只是效果描述。"
  },
  {
    id: "marketing",
    label: "营销与增长",
    patterns: [/(营销|增长|获客|投放|文案|种草|seo|转化率|私域)/i],
    experts: ["marketing-growth-hacker", "marketing-seo-specialist", "marketing-landing-page-copywriter"],
    guidance: "给出产品、目标人群、渠道与预算；要它区分「可验证的行业惯例」与「拍脑袋的创意」。"
  },
  {
    id: "ad-compliance",
    label: "广告与宣传合规",
    patterns: [/(广告法|绝对化用语|极限词|功效宣称|宣传合规|广告合规)/],
    experts: ["marketing-ad-compliance-reviewer", "legal-china-legal-research-assistant"],
    guidance: "把待审文案原文贴全，注明投放平台与品类（医疗/教育/金融的规则更严）。"
  },
  {
    id: "legal",
    label: "合同与法律",
    patterns: [/(合同|协议|条款|法律|合规|知识产权|商标|专利)/],
    experts: ["legal-contract-reviewer", "legal-china-legal-research-assistant", "legal-intellectual-property-strategist"],
    guidance: "说明适用法域与你的立场（甲方/乙方）；AI 意见不构成法律意见，重大条款仍需执业律师复核。"
  },
  {
    id: "ip-registration",
    label: "知识产权与登记",
    patterns: [/(软著|软件著作权|著作权登记|版权登记|双软认定|作品登记)/],
    experts: ["legal-software-copyright-specialist"],
    guidance: "说明申请主体（个人 / 公司）、软件名称与版本、开发完成日期、是否已发表；材料必须与真实源码一致，不要为了过审改写事实。"
  },
  {
    id: "finance",
    label: "财务与记账",
    patterns: [/(财务|记账|对账|预算|税务|报表|报销|现金流)/],
    experts: ["finance-bookkeeper-controller", "finance-financial-analyst", "finance-fpa-analyst"],
    guidance: "给清币种、期间与口径；涉及申报/审计的结论要求它标注「需会计师复核」。"
  },
  {
    id: "hiring",
    label: "招聘与面试",
    patterns: [/(招聘|面试|简历|jd|岗位描述|绩效|入职)/i],
    experts: ["hr-recruiter", "recruitment-specialist", "resume-tailor"],
    guidance: "给出岗位、级别、团队规模与预算区间；简历类需求附目标 JD 原文。"
  },
  {
    id: "architecture",
    label: "架构与技术方案评审",
    patterns: [/(架构|技术方案|技术选型|系统设计|高可用|容灾|微服务|数据库表|表结构|服务边界|接口契约|会审)/],
    teams: ["tech-review"],
    experts: ["engineering-software-architect", "engineering-backend-architect", "engineering-sre"],
    guidance: "附现有架构图或目录结构、QPS/数据量级、不可变更的约束；评审要它给取舍理由而不是罗列方案。"
  },
  {
    id: "delivery",
    label: "从需求到交付",
    patterns: [/(做个|开发一个|实现一个|从零|全栈|小程序|网站|app)/i],
    teams: ["fullstack-delivery", "product-launch"],
    experts: ["product-manager", "design-ui-designer", "engineering-frontend-developer", "engineering-backend-architect"],
    guidance: "先让产品经理出验收标准，再进入设计与开发；一次性把「做完的样子」说清楚。"
  },
  {
    id: "content-planning",
    label: "内容选题与排期",
    patterns: [/(选题|内容策划|内容计划|排期|标题|大纲|公众号|小红书|b站|抖音|短视频脚本)/i],
    teams: ["content-planning"],
    experts: ["marketing-content-creator", "marketing-editorial-quality-editor", "product-trend-researcher"],
    guidance: "先说清平台、受众与发布节奏；选题阶段要它同时给「标题 + 大纲 + 需补素材」，不要直接要成稿。"
  },
  {
    id: "deck",
    label: "演示稿与汇报",
    patterns: [/(ppt|演示稿|幻灯片|汇报|路演|deck)/i],
    experts: ["design-html-deck-designer", "design-landing-page-art-director"],
    guidance: "给受众、时长、必须回答的三个问题；先定叙事骨架再排版。"
  },
  {
    id: "market-entry",
    label: "出海与市场进入",
    patterns: [/(出海|市场进入|准入|注册公司|海外市场|本地化合规)/],
    experts: [
      "specialized-brazil-market-entry-advisor",
      "specialized-indonesia-market-entry-advisor",
      "specialized-malaysia-market-entry-advisor",
      "specialized-egypt-market-entry-advisor"
    ],
    guidance: "说明目标国家、业务模式（卖货/服务/投资）与时间表；合规结论要求标「需当地律师确认」。"
  },
  {
    id: "research-general",
    label: "资料研究与证据整理",
    patterns: [/(调研|资料整理|文献|证据|竞品|行业研究|综述|专题|研究报告|政策走向|监管走向|态势研判)/],
    teams: ["topic-research"],
    experts: ["research-synthesist", "product-trend-researcher", "research-causal-inference-analyst"],
    guidance: "要求它给来源与时间，并区分「已核实」与「凭记忆」；没有来源的结论一律标未核实。"
  }
]);

const DIVISION_HINTS = Object.freeze({
  research: ["论文", "学术", "文献", "研究", "综述", "投稿"],
  specialized: ["翻译", "旅行", "旅游", "行程", "出海", "签证"],
  security: ["安全", "漏洞", "渗透", "攻击", "审计"],
  testing: ["测试", "用例", "覆盖率", "回归"],
  design: ["界面", "视觉", "配色", "无障碍", "字体"],
  legal: ["合同", "条款", "法律", "合规"],
  finance: ["财务", "记账", "报表", "税务"],
  hr: ["招聘", "面试", "绩效", "入职"],
  marketing: ["营销", "投放", "文案", "增长", "seo"],
  product: ["需求", "prd", "优先级", "上线"],
  engineering: ["架构", "接口", "后端", "前端", "性能", "部署"]
});

const PUNCT_RE = /[，。！？、；：""''（）【】《》,.!?;:()[\]{}<>/"'`~@#$%^&*+=|\\_-]/g;

function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(PUNCT_RE, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isCjk(text) {
  return /[\u4e00-\u9fff]/.test(text);
}

function bigrams(text) {
  const out = new Set();
  for (const run of String(text).split(/[^\u4e00-\u9fff0-9a-z]+/i)) {
    if (!run) continue;
    if (isCjk(run)) {
      if (run.length === 1) {
        out.add(run);
      } else {
        for (let i = 0; i < run.length - 1; i += 1) {
          out.add(run.slice(i, i + 2));
        }
      }
    } else if (run.length >= 2) {
      out.add(run);
    }
  }
  return out;
}

function overlapRatio(queryBigrams, docBigrams) {
  if (queryBigrams.size === 0) return 0;
  let hit = 0;
  for (const token of queryBigrams) {
    if (docBigrams.has(token)) hit += 1;
  }
  return hit / queryBigrams.size;
}

function clampLimit(value, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(Math.floor(n), 1), 10);
}

/**
 * 推荐专家与专家团。
 * @param {string} query 用户的一句话需求
 * @param {{ limit?: number, teamLimit?: number }} [options]
 * @returns {object}
 */
export function recommendExperts(query, options = {}) {
  const rawQuery = String(query || "").trim();
  const limit = clampLimit(options.limit, 3);
  const teamLimit = clampLimit(options.teamLimit, 3);

  if (rawQuery === "") {
    throw new Error("Invalid query: expected a non-empty task description");
  }

  const normalized = normalize(rawQuery);
  const queryBigrams = bigrams(rawQuery);
  const experts = listExperts();
  const expertsBySlug = new Map(experts.map((item) => [item.slug, item]));
  const teams = loadTeams();
  const teamsById = new Map(teams.map((team) => [team.id, team]));

  const matchedIntents = [];
  const expertWeights = new Map();
  const teamWeights = new Map();
  const guidanceParts = [];

  for (const intent of INTENTS) {
    const hit = intent.patterns.some((re) => re.test(rawQuery) || re.test(normalized));
    if (!hit) continue;
    matchedIntents.push({ id: intent.id, label: intent.label });
    if (intent.guidance) guidanceParts.push(intent.guidance);

    intent.experts.forEach((slug, index) => {
      if (!expertsBySlug.has(slug)) return;
      const weight = 70 - index * 3 + (intent.boost || 0);
      const prev = expertWeights.get(slug) || { weight: 0, why: [] };
      prev.weight = Math.max(prev.weight, weight);
      if (!prev.why.includes(intent.label)) prev.why.push(intent.label);
      expertWeights.set(slug, prev);
    });

    for (const teamId of intent.teams || []) {
      if (!teamsById.has(teamId)) continue;
      const prev = teamWeights.get(teamId) || { weight: 0, why: [] };
      prev.weight = Math.max(prev.weight, 75);
      if (!prev.why.includes(intent.label)) prev.why.push(intent.label);
      teamWeights.set(teamId, prev);
    }
  }

  const scored = [];
  for (const expert of experts) {
    const haystack = normalize(
      [expert.name, expert.nameEn, expert.description, expert.divisionZh, expert.division, expert.slug].join(" ")
    );
    const sim = overlapRatio(queryBigrams, bigrams(haystack));
    let score = sim * 40;
    const why = [];

    const explicit = expertWeights.get(expert.slug);
    if (explicit) {
      score += explicit.weight;
      why.push(...explicit.why);
    }

    // 名称整词命中（防 bigram 噪音）
    const shortName = normalize(expert.name);
    if (shortName && normalized.includes(shortName)) {
      score += 18;
      if (!why.includes("名称命中")) why.push("名称命中");
    }

    for (const [division, keywords] of Object.entries(DIVISION_HINTS)) {
      if (expert.division !== division) continue;
      const hits = keywords.filter((word) => rawQuery.toLowerCase().includes(word));
      if (hits.length > 0) {
        score += 8 * Math.min(hits.length, 2);
        if (!why.includes("领域关键词")) why.push("领域关键词");
      }
    }

    if (score <= 0) continue;
    scored.push({ expert, score, why });
  }

  scored.sort((a, b) => b.score - a.score || a.expert.slug.localeCompare(b.expert.slug));
  const cutoff = Math.max(15, (scored[0]?.score || 0) * 0.35);
  const top = scored.filter((item) => item.score >= cutoff).slice(0, limit);

  const topSlugs = new Set(top.map((item) => item.expert.slug));
  for (const team of teams) {
    let weight = teamWeights.get(team.id)?.weight || 0;
    if (weight === 0) {
      const memberHits = team.members.filter((m) => topSlugs.has(m.slug)).length;
      if (memberHits >= 2) weight = 20 + memberHits * 6;
    }
    if (weight === 0) continue;
    const prev = teamWeights.get(team.id) || { weight: 0, why: [] };
    teamWeights.set(team.id, {
      weight: Math.max(prev.weight, weight),
      why: prev.why.length > 0 ? prev.why : ["与你点名的专家高度重合"]
    });
  }

  const teamResults = [...teamWeights.entries()]
    .filter(([id]) => teamsById.has(id))
    .map(([id, meta]) => {
      const team = teamsById.get(id);
      return {
        id: team.id,
        name: team.name,
        nameEn: team.nameEn,
        description: team.description,
        descriptionEn: team.descriptionEn,
        brief: team.brief,
        briefEn: team.briefEn,
        mode: team.mode,
        why: meta.why,
        members: team.members.map((m) => ({
          slug: m.slug,
          name: expertsBySlug.get(m.slug)?.name || m.slug,
          nameEn: expertsBySlug.get(m.slug)?.nameEn || "",
          role: m.role,
          roleEn: m.roleEn || ""
        })),
        summon: `agency_summon_team({"team":"${team.id}","task":"<把这里替换成你的任务>"})`
      };
    })
    .sort((a, b) => (teamWeights.get(b.id).weight || 0) - (teamWeights.get(a.id).weight || 0))
    .slice(0, teamLimit);

  const results = top.map((item) => ({
    slug: item.expert.slug,
    name: item.expert.name,
    nameEn: item.expert.nameEn,
    division: item.expert.division,
    divisionZh: item.expert.divisionZh,
    description: item.expert.description,
    enabled: item.expert.enabled,
    score: Math.round(item.score),
    why: item.why,
    summon: `agency_summon_expert({"expert":"${item.expert.slug}","task":"<把这里替换成你的任务>"})`
  }));

  const fallback = results.length === 0 || results[0].score < 15;
  const guidance = fallback
    ? "没有高度匹配的专家。请再补三件事：产出物是什么（文档/代码/表格/方案）、给谁看、有什么硬约束（时间、预算、合规）。补完再问一次，命中率会明显提高。"
    : guidanceParts.slice(0, 2).join(" ");

  return {
    query: rawQuery,
    intents: matchedIntents,
    teams: teamResults,
    experts: results,
    fallback,
    guidance,
    howToUse: "选定后直接把 summon 字段里的 task 换成你的真实任务调用即可；未配置外部模型时返回的是原生 subagent 指引。"
  };
}
