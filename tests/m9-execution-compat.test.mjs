import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { executionPrompt, teamInstruction, RELAY_HANDOFF } from '../lib/execution-contract.mjs';
import { getExpertPrompt } from '../lib/catalog.mjs';

test('execution contracts preserve persona and distinguish actual capabilities', () => {
 const original = 'specialist knowledge';
 assert.ok(executionPrompt(original).startsWith(original));
 assert.match(executionPrompt(original, { external: true }), /仅文本 API/);
 assert.match(executionPrompt(original, { review: true }), /只读评审/);
 assert.match(teamInstruction('review'), /只读评审/);
 assert.match(teamInstruction('relay'), /不重复拼接全部历史/);
 assert.match(RELAY_HANDOFF, /累计关键决定/);
});

test('execution contracts switch to English when the prompt is English', () => {
 const original = 'specialist knowledge';
 const en = executionPrompt(original, { external: true, locale: 'en' });
 assert.ok(en.startsWith(original));
 assert.match(en, /Execution boundaries for this run/);
 assert.match(en, /text-only API call/);
 assert.doesNotMatch(en, /[\u4e00-\u9fff]/);
 const native = executionPrompt(original, { locale: 'en' });
 assert.match(native, /tools that are actually open and approved/);
 assert.match(native, /NOT RUN/);
 assert.match(native, /actually retrieve or fetch it/);
 assert.doesNotMatch(en, /actually retrieve or fetch it/);
 const review = teamInstruction('review', { locale: 'en' });
 assert.match(review, /read-only review|review read-only/);
 assert.doesNotMatch(review, /[\u4e00-\u9fff]/);
 const relay = teamInstruction('relay', { locale: 'en' });
 assert.match(relay, /previous handoff/);
 assert.match(relay, /swarm tool/);
});

test('wrapping an already-wrapped prompt keeps one contract block and one capability claim', () => {
  const original = 'specialist knowledge';
  // The summon path wraps for the native case, then runWithProvider wraps again
  // for the text-only case. Only the last wrap may survive.
  const external = executionPrompt(executionPrompt(original, { locale: 'zh' }), { external: true });
  assert.ok(external.startsWith(original));
  assert.equal(external.split('## 本次执行边界').length - 1, 1);
  assert.match(external, /仅文本 API/);
  assert.doesNotMatch(external, /仅使用当前会话实际开放/);
  assert.equal(external.split('一个中国原则').length - 1, 1);

  // runWithProvider re-wraps without a locale; an English block must stay single and English.
  const enExternalNoLocale = executionPrompt(executionPrompt(original, { locale: 'en' }), { external: true });
  assert.equal(enExternalNoLocale.split('Execution boundaries for this run').length - 1, 1);
  assert.doesNotMatch(enExternalNoLocale, /[\u4e00-\u9fff]/);
  assert.match(enExternalNoLocale, /text-only API call/);

  const enExternal = executionPrompt(
    executionPrompt(original, { locale: 'en' }),
    { external: true, locale: 'en' }
  );
  assert.equal(enExternal.split('Execution boundaries for this run').length - 1, 1);
  assert.match(enExternal, /text-only API call/);
  assert.doesNotMatch(enExternal, /tools that are actually open and approved/);
});

test('every run tells the model to answer identity questions as the expert role', () => {
  const original = 'specialist knowledge';
  for (const opts of [{}, { external: true }, { review: true }, { external: true, review: true }]) {
    const zh = executionPrompt(original, opts);
    assert.equal(zh.split('以本提示词设定的角色作答').length - 1, 1, JSON.stringify(opts));
    const en = executionPrompt(original, { ...opts, locale: 'en' });
    assert.equal(en.split('answer as the role this prompt defines').length - 1, 1, JSON.stringify(opts));
    assert.doesNotMatch(en, /[\u4e00-\u9fff]/);
  }
  // Native runs keep the host identity honest; text-only runs defer to the configured channel.
  assert.doesNotMatch(executionPrompt(original), /以用户配置的渠道为准/);
  assert.match(executionPrompt(original, { external: true }), /以用户配置的渠道为准/);
  assert.doesNotMatch(executionPrompt(original, { locale: 'en' }), /whatever channel the user configured/);
  assert.match(executionPrompt(original, { external: true, locale: 'en' }), /whatever channel the user configured/);
  // The clause sits inside the single execution block, ahead of the red-line tail.
  const full = executionPrompt(original, { external: true });
  assert.match(full, /## 本次执行边界\n[\s\S]*以本提示词设定的角色作答[\s\S]*\n\n## 主权红线/);
});

test('four migrated personas no longer require foreign client paths', () => {
 for(const slug of ['engineering-senior-developer','project-management-jira-workflow-steward','accounts-payable-agent','zk-steward']) {
 const { prompt } = getExpertPrompt(slug, 'zh');
 assert.doesNotMatch(prompt, /ai\/system\/|ai\/agents\/|codex\/feature\/|claude_desktop_config\.json|\.cursor\/skills\//);
 assert.ok(prompt.length >1000, slug);
 }
});

test('routing instructions retain lightweight identity and explicit swarm boundary', () => {
 const skill=fs.readFileSync(new URL('../skills/agency-agents/SKILL.md',import.meta.url),'utf8');
 assert.match(skill, /mode: "info"/);
 assert.match(skill, /不是调用 swarm 的授权/);
 assert.match(skill, /外部模型接口仅处理已提供文本/);
});

test('no expert prompt carries Claude Code-only syntax', () => {
  // These prompts were ported from Claude Code agents, where `$ARGUMENTS` is substituted,
  // `subagent_type` picks a named agent, and `[Extended thinking: ...]` is a directive.
  // Antigravity does none of that, so any of them in a prompt is a silent no-op the model
  // then tries to honour. Measured today: 0 hits across 885 files — this test keeps it 0.
  const root = fileURLToPath(new URL('../assets/', import.meta.url));
  const walk = (dir, out = []) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(full, out);
      else if (entry.name.endsWith('.md')) out.push(full);
    }
    return out;
  };
  const files = walk(root);
  assert.ok(files.length >= 800, `expected both catalog trees, found ${files.length} files`);

  const offenders = [];
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    for (const pattern of [/\$ARGUMENTS/, /subagent_type/, /\bTask tool\b/, /\[Extended thinking:/]) {
      if (pattern.test(text)) offenders.push(`${file.slice(root.length)}: ${pattern}`);
    }
  }
  assert.deepEqual(offenders, [], `Claude Code-only syntax found:\n${offenders.join('\n')}`);
});
