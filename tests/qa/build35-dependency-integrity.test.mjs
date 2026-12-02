import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const manifestScript = path.join(root, 'scripts/setup/manifest-integrity.mjs');
const dependencyScript = path.join(root, 'scripts/setup/dependencies.mjs');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

const run = (script, args = [], cwd = root, env = process.env) =>
  spawnSync(process.execPath, [script, ...args], {
    cwd, env, encoding: 'utf8',
  });

test('BUILD 35 manifest audit reports a missing lockfile as a warning', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spmb-build35-manifest-'));

  try {
    const setupDir = path.join(tmp, 'scripts', 'setup');
    fs.mkdirSync(setupDir, { recursive: true });

    const fixtureScript = path.join(setupDir, 'manifest-integrity.mjs');
    fs.copyFileSync(manifestScript, fixtureScript);

    const fixturePackage = {
      name: 'spmb-fixture',
      version: '1.0.0',
      scripts: {},
      engines: { node: '>=22', npm: '>=10' },
      dependencies: {
        '@prisma/client': '^6.19.3',
        next: '16.4.6',
        react: '19.2.0',
        'react-dom': '19.2.0',
      },
      devDependencies: {
        prisma: '^6.19.3',
        'eslint-config-next': '16.4.6',
      },
    };

    fs.writeFileSync(
      path.join(tmp, 'package.json'),
      JSON.stringify(fixturePackage, null, 2)
    );

    const r = run(fixtureScript, ['check'], tmp);

    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stdout, /Dependencies:/);
    assert.match(r.stdout, /package-lock\.json is missing/);
    assert.doesNotMatch(
      r.stderr,
      /Prisma major mismatch|next and eslint-config-next|react and react-dom/
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('BUILD 35 exposes an explicit registry diagnostic mode', () => {
  const r = run(manifestScript, ['help']);

  assert.equal(r.status, 0);
  assert.match(r.stdout, /registry runs npm ping/);
  assert.match(pkg.scripts['setup:registry'], /manifest-integrity\.mjs registry/);
});

test('BUILD 35 lockfile generation restores previous lockfile after npm failure', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spmb-build35-'));

  try {
    const setupDir = path.join(tmp, 'scripts', 'setup');
    fs.mkdirSync(setupDir, { recursive: true });

    fs.copyFileSync(dependencyScript, path.join(setupDir, 'dependencies.mjs'));

    fs.writeFileSync(
      path.join(tmp, 'package.json'),
      JSON.stringify({
        name: 'fixture',
        version: '1.0.0',
        dependencies: { a: '1.0.0' },
      })
    );

    const originalLock = JSON.stringify({
      name: 'fixture',
      version: '1.0.0',
      lockfileVersion: 3,
      packages: {
        '': {
          name: 'fixture',
          version: '1.0.0',
          dependencies: { a: '1.0.0' },
        },
      },
    });

    fs.writeFileSync(path.join(tmp, 'package-lock.json'), originalLock);

    const fakeBin = path.join(tmp, 'bin');
    fs.mkdirSync(fakeBin);

    const fakeNpm = process.platform === 'win32'
      ? path.join(fakeBin, 'npm.cmd')
      : path.join(fakeBin, 'npm');

    if (process.platform === 'win32') {
      fs.writeFileSync(
        fakeNpm,
        '@echo off\r\necho {"partial":true}> package-lock.json\r\nexit /b 1\r\n'
      );
    } else {
      fs.writeFileSync(
        fakeNpm,
        '#!/bin/sh\nprintf "{\\\"partial\\\":true}" > package-lock.json\nexit 1\n',
        { mode: 0o755 }
      );
    }

    const env = {
      ...process.env,
      PATH: `${fakeBin}${path.delimiter}${process.env.PATH}`,
    };

    const r = run(
      path.join(setupDir, 'dependencies.mjs'),
      ['lockfile'],
      tmp,
      env
    );

    assert.notEqual(r.status, 0);
    assert.equal(
      fs.readFileSync(path.join(tmp, 'package-lock.json'), 'utf8'),
      originalLock
    );
    assert.equal(
      fs.existsSync(path.join(tmp, 'package-lock.json.build35-backup')),
      false
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('BUILD 35 removes partial lockfile when npm fails and no previous lockfile exists', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spmb-build35-empty-'));

  try {
    const setupDir = path.join(tmp, 'scripts', 'setup');
    fs.mkdirSync(setupDir, { recursive: true });

    fs.copyFileSync(dependencyScript, path.join(setupDir, 'dependencies.mjs'));

    fs.writeFileSync(
      path.join(tmp, 'package.json'),
      JSON.stringify({
        name: 'fixture',
        version: '1.0.0',
        dependencies: { a: '1.0.0' },
      })
    );

    const fakeBin = path.join(tmp, 'bin');
    fs.mkdirSync(fakeBin);

    const fakeNpm = process.platform === 'win32'
      ? path.join(fakeBin, 'npm.cmd')
      : path.join(fakeBin, 'npm');

    if (process.platform === 'win32') {
      fs.writeFileSync(
        fakeNpm,
        '@echo off\r\necho {"partial":true}> package-lock.json\r\nexit /b 1\r\n'
      );
    } else {
      fs.writeFileSync(
        fakeNpm,
        '#!/bin/sh\nprintf "{\\\"partial\\\":true}" > package-lock.json\nexit 1\n',
        { mode: 0o755 }
      );
    }

    const env = {
      ...process.env,
      PATH: `${fakeBin}${path.delimiter}${process.env.PATH}`,
    };

    const r = run(
      path.join(setupDir, 'dependencies.mjs'),
      ['lockfile'],
      tmp,
      env
    );

    assert.notEqual(r.status, 0);
    assert.equal(fs.existsSync(path.join(tmp, 'package-lock.json')), false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('BUILD 35 package scripts expose offline manifest check and opt-in registry check', () => {
  assert.match(pkg.scripts['setup:manifest'], /manifest-integrity\.mjs check/);
  assert.match(pkg.scripts['setup:registry'], /manifest-integrity\.mjs registry/);
});
