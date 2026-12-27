import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, scryptSync } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { hashPassword, verifyPassword } from '../../src/lib/auth/crypto';

test('hashPassword uses Workers-native Web Crypto PBKDF2-SHA256 (100k) and verifies correctly', async () => {
  const prevPepper = process.env.PASSWORD_PEPPER;
  process.env.PASSWORD_PEPPER = 'test-pepper-at-least-32-characters-long-123456';
  try {
    const encoded = await hashPassword('SandiSuperAdmin2027!');
    assert.match(encoded, /^pbkdf2\$sha256\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    assert.equal(await verifyPassword('SandiSuperAdmin2027!', encoded), true);
    assert.equal(await verifyPassword('SandiSalah2027!', encoded), false);
    // Iterations > 100000 must be rejected to protect Cloudflare Workers Web Crypto cap.
    const excessiveIter = encoded.replace('$100000$', '$600000$');
    assert.equal(await verifyPassword('SandiSuperAdmin2027!', excessiveIter), false);
  } finally {
    if (prevPepper === undefined) delete process.env.PASSWORD_PEPPER;
    else process.env.PASSWORD_PEPPER = prevPepper;
  }
});

test('verifyPassword remains backward-compatible with legacy scrypt hashes', async () => {
  const prevPepper = process.env.PASSWORD_PEPPER;
  process.env.PASSWORD_PEPPER = 'test-pepper-at-least-32-characters-long-123456';
  try {
    const salt = randomBytes(16);
    const derived = scryptSync(
      `LegacyPass2027!${process.env.PASSWORD_PEPPER}`,
      salt,
      64,
      { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
    );
    const legacy = `scrypt$16384$8$1$${salt.toString('hex')}$${derived.toString('hex')}`;
    assert.equal(await verifyPassword('LegacyPass2027!', legacy), true);
    assert.equal(await verifyPassword('WrongPass2027!', legacy), false);
  } finally {
    if (prevPepper === undefined) delete process.env.PASSWORD_PEPPER;
    else process.env.PASSWORD_PEPPER = prevPepper;
  }
});

test('db pool is capped at <= 4 connections for Cloudflare Workers 6-socket limit', () => {
  const dbSource = fs.readFileSync(path.join(process.cwd(), 'src/lib/db.ts'), 'utf8');
  assert.match(dbSource, /max:\s*[1-4]\b/);
});
