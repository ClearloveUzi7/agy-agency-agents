/**
 * A bound model runs the expert as a text-only API call: no web, no shell, no files.
 * A prompt whose work depends on those tools cannot do its job that way, and that is
 * easy to miss when binding — the user finds out only from a helpless answer.
 * `needsTools` marks such experts so the panel and the MCP result can say so first.
 *
 * The word test is a suggestion, not a verdict: it fires on action verbs only and is
 * meant to pre-check a box the user can still change.
 */

const TOOL_NEED_RULES = Object.freeze([
  // fetching live pages or data
  /抓取|爬取|联网|实时(?:数据|检索|抓取|行情|信息)|检索(?:并|后|最新|今天|今日)|\bcrawl(?:s|ing|ed)?\b|\bscrape(?:s|ing|d)?\b|\bfetch(?:es|ing|ed)?\b|live data/i,
  // running commands, scripts, tests
  /终端|命令行|运行(?:命令|脚本|测试|诊断|扫描)|执行(?:命令|脚本|测试)|\bterminal\b|\bcommand line\b|run (?:the )?(?:tests?|commands?|scripts?)|run diagnostics/i,
  // writing a file to disk
  /落盘|写入文件|保存(?:为|到)(?:文件|目录)|导出(?:为)?(?:文件|CSV|Excel)|\bwrite (?:a |the )?(?:file|html|script)|save (?:a |the )?(?:file|report)|export (?:a |the )? ?(?:csv|excel|file)/i,
  // driving a browser
  /浏览器(?:自动化|读取|打开)|\bbrowser automation\b|\bplaywright\b|\bpuppeteer\b|\bselenium\b/i
]);

/**
 * Does the prompt describe work that needs tools?
 * @param {string} prompt
 * @returns {boolean}
 */
export function detectToolNeed(prompt) {
  if (typeof prompt !== "string" || prompt === "") {
    return false;
  }
  return TOOL_NEED_RULES.some((rule) => rule.test(prompt));
}

/**
 * Shown next to every binding control, whether or not the expert needs tools.
 * @param {"zh" | "en"} locale
 * @returns {string}
 */
export function textOnlyNote(locale = "zh") {
  return locale === "en"
    ? "A bound model runs as a text-only call: no web, shell or file tools. Bind for advice, drafting and analysis only."
    : "绑定后为纯文本调用：没有联网、终端和文件工具，只适合出主意、写文案、做分析。";
}

/**
 * Warning for an expert that needs tools while a model is bound; empty when fine.
 * @param {{ needsTools?: boolean, modelBinding?: object | null }} expert
 * @param {"zh" | "en"} locale
 * @returns {string}
 */
export function bindingWarning(expert, locale = "zh") {
  if (!expert?.needsTools || !expert.modelBinding) {
    return "";
  }
  return locale === "en"
    ? "This expert needs tools (web, shell or files). Bound to a model it runs as a text-only call and cannot fetch, run or write anything; unbind it so the session's model can do the work."
    : "该专家的任务需要工具（联网、终端或读写文件）。绑定模型后只是纯文本调用，抓不了网页、跑不了命令、写不了文件；要它动手请解绑。";
}
