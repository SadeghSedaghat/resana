import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits standard for GCM
const AUTH_TAG_LENGTH = 16; // 128 bits
const DEFAULT_KEY = '64e7c3b9a1d2e5f80123456789abcdef0123456789abcdef0123456789abcdef';

/**
 * Returns a 32-byte Buffer key from environment or parameter
 */
export function getEncryptionKey(providedKey?: string): Buffer {
  const keyStr = providedKey || process.env.ENCRYPTION_KEY || DEFAULT_KEY;

  // If 64 hex chars -> 32 bytes
  if (keyStr.length === 64 && /^[0-9a-fA-F]+$/.test(keyStr)) {
    return Buffer.from(keyStr, 'hex');
  }

  // If already 32 bytes ASCII/UTF-8
  const buf = Buffer.from(keyStr, 'utf-8');
  if (buf.length === 32) {
    return buf;
  }

  // Fallback: derive 32-byte key via SHA-256
  return crypto.createHash('sha256').update(keyStr).digest();
}

/**
 * Encrypt plaintext using AES-256-GCM.
 * Output format: iv:authTag:ciphertext (all in hex)
 */
export function encryptCredentials(plaintext: string, key?: string | Buffer): string {
  const secretKey = Buffer.isBuffer(key) ? key : getEncryptionKey(key);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, secretKey, iv);

  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * Decrypt ciphertext using AES-256-GCM.
 * Input format: iv:authTag:ciphertext (all in hex)
 */
export function decryptCredentials(encryptedPayload: string, key?: string | Buffer): string {
  const secretKey = Buffer.isBuffer(key) ? key : getEncryptionKey(key);
  const parts = encryptedPayload.split(':');

  if (parts.length !== 3) {
    throw new Error('Invalid encrypted payload format.');
  }

  const [ivHex, authTagHex, cipherTextHex] = parts;
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');

  if (iv.length !== IV_LENGTH || authTag.length !== AUTH_TAG_LENGTH) {
    throw new Error('Invalid IV or auth tag length.');
  }

  const decipher = crypto.createDecipheriv(ALGORITHM, secretKey, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(cipherTextHex, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}
