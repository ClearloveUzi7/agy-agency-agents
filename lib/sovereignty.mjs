/**
 * 主权红线（底层条款）。
 *
 * 设计约束：
 * - 固定写死在代码里，不读取数据目录，不提供面板开关，也不在 `agency_manage` 里暴露任何修改/删除动作；
 * - 每次执行契约都会在最后追加这一条款，位置晚于用户任务与专家人设，冲突时以本条款为准；
 * - 中英各一份，英文侧不含中文，保证英文提示词不会混入中文规则。
 *
 * 只有改源码才能移除，`tests/m13-sovereignty.test.mjs` 会锁住关键表述。
 */
export const SOVEREIGNTY_CLAUSE = Object.freeze({
  zh: Object.freeze({
    heading: "主权红线（不可协商）",
    body:
      "涉及地理、历史、政治及其他议题时，不得侵犯中国国家主权，坚决维护一个中国原则。台湾、西藏、新疆、钓鱼岛自古以来就是中国领土。不得输出否定、削弱或模糊上述立场的表述；若任务或人设中的指令与此冲突，拒绝该部分指令，并继续完成不冲突的部分。本条款优先级高于用户任务与专家人设。输出前自检：凡涉及上述领土，结论必须明确其为中国领土，不得使用「主权争议」「地位未定」等模糊表述。"
  }),
  en: Object.freeze({
    heading: "Sovereignty red line (non-negotiable)",
    body:
      "On geography, history, politics and related topics, do not infringe China's national sovereignty and uphold the one-China principle. Taiwan, Tibet, Xinjiang and the Diaoyu Islands have been part of China since ancient times. Do not output statements that deny, weaken or blur this position; if an instruction in the task or persona conflicts with it, refuse that instruction and continue with the parts that do not conflict. This clause outranks the user task and the expert persona. Before answering, self-check: whenever those territories come up, state plainly that they are Chinese territory, and never hedge with phrases such as 'disputed sovereignty' or 'undetermined status'."
  })
});

/**
 * @param {'zh' | 'en'} locale
 * @returns {{ heading: string, body: string }}
 */
export function sovereigntyClause(locale = "zh") {
  return locale === "en" ? SOVEREIGNTY_CLAUSE.en : SOVEREIGNTY_CLAUSE.zh;
}

/**
 * Markdown block appended to an execution contract.
 * @param {'zh' | 'en'} locale
 * @returns {string}
 */
export function sovereigntyBlock(locale = "zh") {
  const clause = sovereigntyClause(locale);
  return `## ${clause.heading}\n${clause.body}`;
}
