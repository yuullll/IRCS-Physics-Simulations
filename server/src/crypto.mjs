import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(crypto.scrypt);

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;

// 64-character URL-safe Base64url alphabet (64^11 ≈ 7.38 × 10^19 unique 11-char share codes)
const SHARE_CODE_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
export const SHARE_CODE_LENGTH = 11;
export const SHARE_CODE_REGEX = /^[A-Za-z0-9_-]{11}$/;

// Unambiguous uppercase join-code alphabet (excludes 0/O/1/I/L; length 12 formatted XXXX-XXXX-XXXX)
const INVITE_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const INVITE_CODE_LENGTH = 12;

/**
 * Hashes a plaintext password using Node's native CSPRNG salt + scrypt KDF.
 */
export async function hashPassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new Error('Password must be a non-empty string.');
  }
  const salt = crypto.randomBytes(32);
  const derived = await scryptAsync(password, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: 64 * 1024 * 1024,
  });
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString('hex')}$${Buffer.from(derived).toString('hex')}`;
}

/**
 * Verifies a plaintext password against a stored scrypt hash in constant time.
 */
export async function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') {
    return false;
  }
  const parts = storedHash.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') {
    return false;
  }
  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const salt = Buffer.from(parts[4], 'hex');
  const expected = Buffer.from(parts[5], 'hex');
  if (!N || !r || !p || salt.length === 0 || expected.length === 0) {
    return false;
  }
  try {
    const derived = Buffer.from(
      await scryptAsync(password, salt, expected.length, {
        N,
        r,
        p,
        maxmem: 64 * 1024 * 1024,
      })
    );
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

// Pre-computed dummy hash for constant-time login mitigation against user enumeration
let cachedDummyHash = null;
export async function verifyDummyPassword(password) {
  if (!cachedDummyHash) {
    cachedDummyHash = await hashPassword('dummy_mitigation_placeholder_key');
  }
  await verifyPassword(password || 'invalid', cachedDummyHash);
}

/**
 * Generates an opaque 256-bit random session token and its SHA-256 storage digest.
 */
export function generateSessionToken() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  return {
    rawToken,
    tokenHash: hashSessionToken(rawToken),
  };
}

export function hashSessionToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

export function generateId(prefix) {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

/**
 * Generates a cryptographically random 11-character YouTube-style Base64url share code.
 * Since 64 divides 256 evenly, `byte & 63` is strictly uniform with zero modulo bias.
 */
export function generateShareCode() {
  const bytes = crypto.randomBytes(SHARE_CODE_LENGTH);
  let out = '';
  for (let i = 0; i < SHARE_CODE_LENGTH; i++) {
    out += SHARE_CODE_ALPHABET[bytes[i] & 63];
  }
  return out;
}

/**
 * Generates a cryptographically random 12-character unambiguous uppercase class join code
 * formatted as XXXX-XXXX-XXXX using unbiased rejection sampling.
 */
export function generateClassInviteCode() {
  const alphaLen = INVITE_CODE_ALPHABET.length;
  const maxUnbiasedByte = Math.floor(256 / alphaLen) * alphaLen;
  let normalized = '';

  while (normalized.length < INVITE_CODE_LENGTH) {
    const buf = crypto.randomBytes(24);
    for (let i = 0; i < buf.length && normalized.length < INVITE_CODE_LENGTH; i++) {
      if (buf[i] < maxUnbiasedByte) {
        normalized += INVITE_CODE_ALPHABET[buf[i] % alphaLen];
      }
    }
  }

  return {
    normalized,
    formatted: `${normalized.slice(0, 4)}-${normalized.slice(4, 8)}-${normalized.slice(8, 12)}`,
  };
}

/**
 * Normalizes a student-entered class join code by stripping hyphens/spaces and uppercasing.
 */
export function normalizeClassInviteCode(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\s-]+/g, '').toUpperCase();
}
