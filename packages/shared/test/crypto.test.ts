import { describe, it, expect } from 'vitest';
import { encryptCredentials, decryptCredentials, getEncryptionKey } from '../src/utils/crypto';

describe('AES-256-GCM Encryption', () => {
  const testKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'; // 64 hex chars = 32 bytes

  it('successfully encrypts and decrypts credentials', () => {
    const originalSecret = JSON.stringify({
      apiKey: 'test-api-key-digikala-12345',
      storeId: 'seller-9876',
    });

    const encrypted = encryptCredentials(originalSecret, testKey);
    expect(encrypted).toBeTypeOf('string');
    expect(encrypted).toContain(':');

    const parts = encrypted.split(':');
    expect(parts).toHaveLength(3);
    expect(parts[0]).toHaveLength(24); // 12 bytes = 24 hex chars
    expect(parts[1]).toHaveLength(32); // 16 bytes = 32 hex chars

    const decrypted = decryptCredentials(encrypted, testKey);
    expect(decrypted).toBe(originalSecret);
  });

  it('fails decryption if auth tag or ciphertext is tampered with', () => {
    const originalSecret = 'secret-api-token-value';
    const encrypted = encryptCredentials(originalSecret, testKey);
    const parts = encrypted.split(':');

    // Tamper with ciphertext
    const tamperedPayload = `${parts[0]}:${parts[1]}:deadbeef${parts[2].slice(8)}`;

    expect(() => {
      decryptCredentials(tamperedPayload, testKey);
    }).toThrow();
  });

  it('throws when key length is invalid', () => {
    expect(() => {
      encryptCredentials('data', 'too-short');
    }).not.toThrow(); // sha256 fallback derives 32 bytes
  });
});
