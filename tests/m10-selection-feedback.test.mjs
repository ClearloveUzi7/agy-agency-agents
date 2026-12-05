import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
const html = fs.readFileSync(new URL('../sidecars/studio/index.html', import.meta.url), 'utf8');
const code = html.slice(html.indexOf('async function selectCommand(text)'), html.indexOf('async function copyText(text)'));
for (const mode of ['ack', 'no receiver', 'copy failed']) {
 test(`selection feedback: ${mode}`, async () => {
 const listeners = new Set();
 const messages = [];
 let context;
 const parent = { postMessage(data) {
 if (mode === 'ack') for (const listener of listeners) listener({ source: parent, data: {type: 'agy-agency-insert-result', requestId: data.requestId, ok: true} });
 }};
 const window = { parent, addEventListener(_, fn) {listeners.add(fn);}, removeEventListener(_, fn) {listeners.delete(fn);} };
 context = vm.createContext({window, setTimeout, clearTimeout, copyText: async () => mode !== 'copy failed', showToast: (text) => messages.push(text)});
 await vm.runInContext(`${code}; selectCommand('[专家召唤] 测试：')`, context);
 assert.equal(listeners.size,0);
 assert.equal(messages.length,1);
 if (mode === 'ack') assert.match(messages[0], /已填入/);
 else {
 assert.doesNotMatch(messages[0], /已填入/);
 assert.match(messages[0], mode === 'no receiver' ? /Ctrl\+V/ : /手动输入/);
 }
 });
}
