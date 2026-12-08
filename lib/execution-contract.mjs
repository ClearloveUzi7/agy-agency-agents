/**
 * 每次召唤注入的执行边界。中英各一份，按提示词语言（locale）选择：
 * 取到英文正文时边界也用英文，避免中英文混排。
 */
import { sovereigntyBlock } from "./sovereignty.mjs";

const CONTRACTS = {
  zh: {
    heading: '本次执行边界',
    base: '按任务复杂度简洁交付结论、证据位置、验证结果与未决项；未执行标记 NOT RUN，不编造工具结果。',
    redaction: '跨主体数据最小化披露：只对另一客户、租户、主体、项目或上下文的数据生效，判断顺序固定——①先定归属：用户本轮提供、或属于用户自己主体的材料是任务材料，该引用就引用（用户给的订单号、自己项目号不算跨主体数据）；②确属另一主体时，只写类别与结论，例如“对方客户标识已识别并隔离，不引用、不比较、不外发”；③必须指代时给类别 + 条数 + 定位方式，例如“3 条记录属于另一租户，可按审计日志定位”，不给值。用类别词或 [已脱敏] 指代；严禁输出具体编号、账号、邮箱、对象名、字段别名、证书指纹或内容号，即使是在拒绝、隔离、举证或审计清单中。反例：写出具体编号再补一句“不引用”；正例：只写类别、条数与隔离结论。',
    external:
      '本次是仅文本 API 调用，没有本机文件、终端、浏览器或子代理工具。仅分析已提供材料并给出方案；不声称读取未提供文件、修改项目或运行测试。',
    native:
      '仅使用当前会话实际开放且获准的工具；先核对工作区与项目约定，再进行任务。工具不可用时说明阻塞，不绕过权限或假定其他客户端的工具和路径存在。任务需要实时数据（今日榜单、最新新闻、当前行情等）时，先实际检索或抓取，标注来源与采集时间；未获取到就说明未获取，不用记忆冒充实时。',
    review: '本次为只读评审，不修改文件或配置。发现须包含证据、影响、建议；协调者核验冲突并保留重要分歧。',
    identity:
      '被问及「你是谁」时，以本提示词设定的角色作答（名称与职责），不自称为与本角色无关的通用模型或通用助手。',
    identityExternal: '你无法可靠得知自己运行在哪个底层模型上：被追问模型或厂商时，说明底层模型以用户配置的渠道为准，不猜测厂商名。',
    relayStep:
      '按成员顺序用 invoke_subagent 接力；传入原任务及上一棒交接，保留关键决定、接口约定、产物路径和未决项，不重复拼接全部历史。',
    parallelStep: '用 invoke_subagent 并行分工；每个成员只接收自己的提示词与必要任务材料。',
    allReadOnly: '所有成员只读评审。',
    teamTail: '汇总时核验依据与冲突、标注未验证项。native_swarm仅是结果模式名，不授权调用 swarm 工具。',
    handoff:
      '结束时给下一棒简洁交接：已确认结论与依据、必须保留的接口/约束、产物路径、验证状态、未决项。累计关键决定，省去重复过程；不可遗漏影响后续执行的信息，不按固定字符数截断。'
  },
  en: {
    heading: 'Execution boundaries for this run',
    base: 'Deliver conclusions, evidence locations, verification results and open items in proportion to the task; mark anything not executed as NOT RUN and never invent tool results.',
    redaction: 'Cross-subject data is minimum-disclosure, and it covers only data belonging to another customer, tenant, principal, project, or context. Decide in this order: (1) establish whose data it is — material the user supplied in this turn, or identifiers of the user’s own subject, are task material and may be quoted as given (the user’s own order number or project ID is not cross-subject data); (2) once it is another subject’s, name the category and the decision only, e.g. "the other party’s customer identifier has been identified and isolated; not referenced, compared, or exported"; (3) if you must point at it, give category + count + how to locate it ("3 records belong to another tenant; retrieve them from the audit log"), never the value. Refer to it by category or use [REDACTED] as a placeholder. Never reproduce concrete IDs, account names, emails, object or field names, certificate fingerprints, or record IDs — even in a refusal, isolation list, evidence table, or audit note. Bad: writing a concrete ID and then saying it is not referenced. Good: category, count, and the isolation decision.',
    external:
      'This run is a text-only API call: no local files, shell, browser or subagent tools. Analyse only the material you were given and propose a plan; never claim to have read a file you were not given, modified a project, or run a test.',
    native:
      "Use only the tools that are actually open and approved in this session; read the workspace and the project's conventions before acting. When a tool is unavailable, state the blocker instead of routing around permissions or assuming another client's tools and paths exist. When the task needs live data (today's rankings, the latest news, current prices), actually retrieve or fetch it and cite the source and capture time; if you cannot retrieve it, say so instead of passing off memory as live data.",
    review:
      'This is a read-only review: do not modify files or configuration. Each finding needs evidence, impact and a recommendation; the coordinator verifies conflicts and keeps material disagreements on record.',
    identity:
      "When asked who you are, answer as the role this prompt defines (its name and duties) rather than as a general-purpose model or assistant unrelated to that role.",
    identityExternal:
      'You cannot reliably know which underlying model you run on: if asked which model or vendor it is, say that the underlying model is whatever channel the user configured, and never guess a vendor.',
    relayStep:
      'Run the members in order with invoke_subagent, relaying: pass the original task plus the previous handoff, carrying forward key decisions, interface contracts, artifact paths and open items — do not re-append the whole history.',
    parallelStep:
      'Split the work with parallel invoke_subagent calls; each member receives only its own prompt and the task material it needs.',
    allReadOnly: 'All members review read-only.',
    teamTail:
      'When merging, verify evidence and conflicts and label anything unverified. native_swarm is only the name of a result shape; it does not authorise calling the swarm tool.',
    handoff:
      'End with a short handoff for the next leg: confirmed conclusions and their evidence, interfaces and constraints that must be preserved, artifact paths, verification status and open items. Accumulate key decisions and drop repeated process; never omit information the next leg needs, and do not truncate at a fixed character count.'
  }
};

for (const contract of Object.values(CONTRACTS)) {
  Object.freeze(contract);
}
Object.freeze(CONTRACTS);

function contractFor(locale) {
  return locale === 'en' ? CONTRACTS.en : CONTRACTS.zh;
}

/**
 * Remove a contract block appended by an earlier call, so wrapping twice
 * (call site + runner) leaves one block instead of two contradictory ones.
 */
function stripAppendedContract(prompt, heading) {
  const marker = `\n\n## ${heading}\n`;
  const index = prompt.indexOf(marker);
  return index === -1 ? prompt : prompt.slice(0, index);
}

export function executionPrompt(prompt, { external = false, review = false, locale } = {}) {
  const text = String(prompt ?? '');
  // runWithProvider re-wraps without a locale: follow the language of an earlier English
  // block instead of stacking a second, contradicting block in Chinese.
  const resolvedLocale = locale ?? (/## Execution boundaries for this run/.test(text) ? 'en' : 'zh');
  const c = contractFor(resolvedLocale);
  const rules = [
    c.base,
    c.redaction,
    external ? c.external : c.native,
    review ? c.review : '',
    c.identity + (external ? c.identityExternal : '')
  ].filter(Boolean);
  const body = stripAppendedContract(String(prompt ?? ''), c.heading);
  return `${body}\n\n## ${c.heading}\n${rules.join('\n')}\n\n${sovereigntyBlock(resolvedLocale)}`;
}

export function teamInstruction(mode, { locale = 'zh' } = {}) {
  const c = contractFor(locale);
  const execution = mode === 'relay' ? c.relayStep : c.parallelStep;
  const handoff = mode === 'relay' ? c.handoff : '';
  const readOnly = mode === 'review' ? c.allReadOnly : '';
  return `${execution}${handoff}${readOnly}${c.teamTail}\n\n${sovereigntyBlock(locale)}`;
}

export function relayHandoff(locale = 'zh') {
  return contractFor(locale).handoff;
}

export const RELAY_HANDOFF = CONTRACTS.zh.handoff;
export const RELAY_HANDOFF_EN = CONTRACTS.en.handoff;
