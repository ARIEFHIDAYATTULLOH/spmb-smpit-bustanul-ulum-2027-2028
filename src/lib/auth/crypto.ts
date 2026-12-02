
import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from 'node:crypto';

const KEY_LENGTH = 64;
const SCRYPT_OPTIONS = {
  N: 16384,
  r: 8,
  p: 1,
  maxmem: 64 * 1024 * 1024,
};

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(
      password,
      salt,
      KEY_LENGTH,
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
  const derived = await deriveKey(
    `${password}${getPasswordPepper()}`,
    salt,
  );

  return `scrypt$16384$8$1$${salt.toString('hex')}$${derived.toString('hex')}`;
}

export async function verifyPassword(
  password: string,
  encoded: string,
): Promise<boolean> {
  try {
    const [algorithm, n, r, p, saltHex, keyHex] = encoded.split('$');

    if (
      algorithm !== 'scrypt' ||
      n !== '16384' ||
      r !== '8' ||
      p !== '1' ||
      !saltHex ||
      !keyHex
    ) {
      return false;
    }

    const expected = Buffer.from(keyHex, 'hex');

    if (expected.length !== KEY_LENGTH) {
      return false;
    }

    const actual = await deriveKey(
      `${password}${getPasswordPepper()}`,
      Buffer.from(saltHex, 'hex'),
    );

    return timingSafeEqual(actual, expected);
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
