import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from 'node:crypto';

const PBKDF2_ITERATIONS = 100_000; // Cloudflare Workers Web Crypto native max; stays within 10ms Free CPU budget.
const PBKDF2_KEY_LENGTH = 32;
const SCRYPT_KEY_LENGTH = 64;
const SCRYPT_OPTIONS = {
  N: 16384,
  r: 8,
  p: 1,
  maxmem: 64 * 1024 * 1024,
};

function deriveScryptKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(
      password,
      salt,
      SCRYPT_KEY_LENGTH,
      SCRYPT_OPTIONS,
      (error, derivedKey) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(derivedKey);
      },
    );
  });
}

async function derivePbkdf2Key(
  password: string,
  salt: Uint8Array,
  iterations: number,
  keyLength = PBKDF2_KEY_LENGTH,
): Promise<Buffer> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API tidak tersedia.');
  }
  const encoder = new TextEncoder();
  const keyMaterial = await subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const saltBytes = new Uint8Array(salt);
  const bits = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: saltBytes,
      iterations,
    },
    keyMaterial,
    keyLength * 8,
  );
  return Buffer.from(bits);
}

function getPasswordPepper(): string {
  const pepper = process.env.PASSWORD_PEPPER;

  if (!pepper || pepper.length < 32) {
    throw new Error('PASSWORD_PEPPER wajib diisi dengan minimal 32 karakter.');
  }

  return pepper;
}

function getTokenPepper(): string {
  const pepper = process.env.AUTH_SECRET;

  if (!pepper || pepper.length < 32) {
    throw new Error('AUTH_SECRET wajib diisi dengan minimal 32 karakter.');
  }

  return pepper;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await derivePbkdf2Key(
    `${password}${getPasswordPepper()}`,
    salt,
    PBKDF2_ITERATIONS,
  );

  return `pbkdf2$sha256$${PBKDF2_ITERATIONS}$${salt.toString('hex')}$${derived.toString('hex')}`;
}

export async function verifyPassword(
  password: string,
  encoded: string,
): Promise<boolean> {
  try {
    const parts = encoded.split('$');

    if (parts[0] === 'pbkdf2') {
      const [, digest, iterStr, saltHex, keyHex] = parts;
      const iterations = Number(iterStr);
      if (
        digest !== 'sha256' ||
        !Number.isInteger(iterations) ||
        iterations < 10_000 ||
        iterations > PBKDF2_ITERATIONS ||
        !saltHex ||
        !keyHex
      ) {
        return false;
      }

      const expected = Buffer.from(keyHex, 'hex');
      if (expected.length !== PBKDF2_KEY_LENGTH) {
        return false;
      }

      const actual = await derivePbkdf2Key(
        `${password}${getPasswordPepper()}`,
        Buffer.from(saltHex, 'hex'),
        iterations,
      );

      return actual.length === expected.length && timingSafeEqual(actual, expected);
    }

    if (parts[0] === 'scrypt') {
      const [, n, r, p, saltHex, keyHex] = parts;
      if (n !== '16384' || r !== '8' || p !== '1' || !saltHex || !keyHex) {
        return false;
      }

      const expected = Buffer.from(keyHex, 'hex');
      if (expected.length !== SCRYPT_KEY_LENGTH) {
        return false;
      }

      const actual = await deriveScryptKey(
        `${password}${getPasswordPepper()}`,
        Buffer.from(saltHex, 'hex'),
      );

      return actual.length === expected.length && timingSafeEqual(actual, expected);
    }

    return false;
  } catch {
    return false;
  }
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

export function hashToken(token: string): string {
  return createHash('sha256')
    .update(`${token}.${getTokenPepper()}`)
    .digest('hex');
}

export function hashRateLimitKey(value: string): string {
  return createHash('sha256')
    .update(`${value.toLowerCase().trim()}.${getTokenPepper()}`)
    .digest('hex');
}
