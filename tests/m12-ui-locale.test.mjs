import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

import { DIVISION_EN, DIVISION_ZH, listExperts, searchExperts } from '../lib/catalog.mjs';
import { BUILTIN_TEAMS, getTeam } from '../lib/teams.mjs';

const html = fs.readFileSync(new URL('../sidecars/studio/index.html', import.meta.url), 'utf8');

function loadTranslator() {
  const blocks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const block = blocks.find((text) => text.includes('agyStudioLocale'));
  assert.ok(block, 'the studio panel must ship the locale script');
  const start = block.indexOf('const I18N_EN = {');
  const end = block.indexOf('    const SKIP_TAGS');
  assert.ok(start > -1 && end > start, 'dictionary and rules must be extractable');
  const factory = new Function(`${block.slice(start, end)}\nreturn { translate, I18N_EN };`);
  return factory();
}

test('studio panel ships a zh/en switch that keeps the document language in sync', () => {
  assert.match(html, /id="langToggle"/);
  assert.match(html, /data-i18n-skip/);
  assert.match(html, /agyStudioLocale/);
  assert.match(html, /document\.documentElement\.lang = lang/);
  // The tag also carries the theme preference slot the server fills in before serving.
  assert.match(html, /<html lang="zh-CN" data-theme-pref="auto">/);
});

test('UI dictionary swaps chrome only and survives a round trip', () => {
  const { translate, I18N_EN } = loadTranslator();
  assert.ok(Object.keys(I18N_EN).length >= 150, 'dictionary should cover most static UI strings');
  assert.equal(translate('专家工作台', true), 'Expert Studio');
  assert.equal(translate('⚡ 快选面板', true), '⚡ Quick pick');
  assert.equal(translate('367 / 367 位专家', true), '367 / 367 experts');
  assert.equal(translate('测试渠道', true), 'Test provider');
  for (const sample of ['专家工作台', '测试渠道', '367 / 367 位专家']) {
    assert.equal(translate(translate(sample, true), false), sample);
  }
  const persona = 'Craftsman of checkpoint discipline, never invents test results';
  assert.equal(translate(persona, true), persona);
  assert.equal(translate('这是一段不该被改写的专家描述', true), '这是一段不该被改写的专家描述');
});

test('every expert carries an English description the panel can switch to', () => {
  // listExperts() reads the live data dir, so a custom expert created on this machine may be present.
  // The 401 count and the English-description contract apply to the built-in set only.
  const allExperts = listExperts();
  const experts = allExperts.filter((item) => !item.isCustom);
  assert.equal(experts.length, 401);
  const missing = experts.filter((item) => !item.descriptionEn || item.descriptionEn.trim() === '');
  assert.deepEqual(missing.map((item) => item.slug), [], 'no expert may lack an English description');
  const leftoverHan = experts.filter((item) => /[\u4e00-\u9fff]/.test(item.descriptionEn));
  assert.deepEqual(leftoverHan.map((item) => item.slug), [], 'the English description must not be Chinese');

  assert.deepEqual(Object.keys(DIVISION_EN).sort(), Object.keys(DIVISION_ZH).sort());
  const noDivisionEn = experts.filter((item) => !item.divisionEn);
  assert.deepEqual(noDivisionEn.map((item) => item.slug), []);

  // The English copy is searchable too, so a query in English finds the right expert.
  const hit = searchExperts({ query: 'cultural systems rituals kinship', limit: 5 });
  assert.ok(hit.total > 0, 'English description text must be indexed');
  assert.ok(hit.items.some((item) => item.slug === 'academic-anthropologist'));
});

test('panel renders catalog copy from the language-specific field and re-renders on switch', () => {
  assert.match(html, /descriptionEn/);
  assert.match(html, /divisionsEn/);
  assert.match(html, /el\.defaultView\.__agyStudioRerender|window\.__agyStudioRerender/);
  assert.match(html, /function expertDesc\(/);
  assert.match(html, /function divisionLabel\(/);
  assert.match(html, /text: expertDesc\(expert\)/);
});

test('every built-in team and member role carries an English field', () => {
  assert.equal(BUILTIN_TEAMS.length, 7);
  for (const team of BUILTIN_TEAMS) {
    assert.ok(team.nameEn, `${team.id} needs an English name`);
    assert.ok(team.descriptionEn, `${team.id} needs an English description`);
    assert.ok(team.briefEn, `${team.id} needs an English brief`);
    for (const text of [team.nameEn, team.descriptionEn, team.briefEn]) {
      assert.doesNotMatch(text, /[\u4e00-\u9fff]/, `${team.id} English copy must not contain Chinese`);
    }
    for (const member of team.members) {
      assert.ok(member.roleEn, `${team.id}/${member.slug} needs an English role`);
      assert.doesNotMatch(member.roleEn, /[\u4e00-\u9fff]/, `${team.id}/${member.slug} role must be English`);
    }
  }
  assert.equal(getTeam('Technical Design Review Board')?.id, 'tech-review');

  assert.match(html, /function teamName\(/);
  assert.match(html, /function teamDesc\(/);
  assert.match(html, /function teamRole\(/);
  assert.match(html, /text: teamName\(team\)/);
});
