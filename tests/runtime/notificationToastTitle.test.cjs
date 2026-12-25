const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  module._compile(compiled.outputText, filename);
};
const test = require('node:test');
const assert = require('node:assert/strict');
const { notificationToastTitle } = require('../../ui/components/notificationToastTitle.ts');

test('toast titles describe the actual update', () => {
  assert.equal(notificationToastTitle({ type: 'tournamentComplete' }), 'Tournament completed');
  assert.equal(notificationToastTitle({ type: 'draw' }), 'Draw ready');
  assert.equal(notificationToastTitle({ type: 'rejected' }), 'Application unsuccessful');
});
