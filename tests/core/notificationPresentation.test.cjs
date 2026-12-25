const fs = require('node:fs');
const assert = require('node:assert/strict');
const test = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(result.outputText, filename);
};
const { filterNotifications } = require('../../ui/notificationPresentation.ts');

test('new and archived updates are separated newest first without changing the source', () => {
  const notifications = [{ id: 'a', read: false }, { id: 'b', read: true }, { id: 'c', read: false }, { id: 'd', read: true }];
  assert.deepEqual(filterNotifications(notifications, false).map(item => item.id), ['c', 'a']);
  assert.deepEqual(filterNotifications(notifications, true).map(item => item.id), ['d', 'b']);
  assert.deepEqual(notifications.map(item => item.id), ['a', 'b', 'c', 'd']);
  notifications[2].read = true;
  assert.deepEqual(filterNotifications(notifications, false).map(item => item.id), ['a']);
  assert.deepEqual(filterNotifications(notifications, true).map(item => item.id), ['d', 'c', 'b']);
  assert.deepEqual(filterNotifications([], true), []);
});
