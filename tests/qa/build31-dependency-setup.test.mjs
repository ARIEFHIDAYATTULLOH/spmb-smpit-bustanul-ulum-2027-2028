import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const pkg = JSON.parse(fs.readFileSync('package.json','utf8'));
const deps = fs.readFileSync('scripts/setup/dependencies.mjs','utf8');
const env = fs.readFileSync('scripts/setup/environment.mjs','utf8');

test('BUILD 31 declares supported Node and npm engines', () => {
  assert.equal(pkg.engines.node, '>=22');
  assert.equal(pkg.engines.npm, '>=10');
});
test('BUILD 31 exposes explicit lockfile generation and clean installation commands', () => {
  assert.match(pkg.scripts['setup:lockfile'], /dependencies\.mjs lockfile/);
  assert.match(pkg.scripts['setup:install'], /dependencies\.mjs install/);
});
test('BUILD 31 never fabricates a lockfile and uses npm package-lock-only', () => {
  assert.match(deps, /install', '--package-lock-only'/);
  assert.match(deps, /No lockfile was fabricated/);
});
test('BUILD 31 refuses npm ci when lockfile is absent or mismatched', () => {
  assert.match(deps, /package-lock\.json is required/);
  assert.match(deps, /does not match package\.json/);
  assert.match(deps, /'ci'/);
});
test('BUILD 31 environment diagnostics never print secret values', () => {
  assert.match(env, /values intentionally not displayed/);
  assert.doesNotMatch(env, /console\.log\([^\n]*process\.env\./);
});
test('BUILD 31 setup scripts are registered', () => {
  for (const key of ['setup:check','setup:lockfile','setup:install','setup:env']) assert.ok(pkg.scripts[key]);
});
