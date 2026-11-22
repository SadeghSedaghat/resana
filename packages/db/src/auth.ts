import crypto from 'crypto';

let argon2Module: any = null;

async function getArgon2() {
  if (argon2Module === undefined) return null;
  if (!argon2Module) {
    try {
      argon2Module = await import('argon2');
    } catch {
      argon2Module = undefined;
    }
  }
  return argon2Module;
}

/**
 * Hash password using Argon2id with secure memory and time parameters.
 * Seamlessly falls back to crypto.scrypt if native Argon2 binary is not built for host Node ABI (e.g. Node 26).
 */
export async function hashPassword(password: string): Promise<string> {
  const argon = await getArgon2();
  if (argon?.hash) {
    try {
      return await argon.hash(password, {
        type: argon.argon2id,
        memoryCost: 2 ** 16, // 64 MB
        timeCost: 3,
        parallelism: 1,
      });
    } catch {
      // Fallback if native ABI is mismatched
    }
  }

  // Secure scrypt fallback
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) reject(err);
      resolve(`scrypt:${salt}:${derivedKey.toString('hex')}`);
    });
  });
}

/**
 * Verify plaintext password against Argon2 / scrypt hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (hash.startsWith('scrypt:')) {
    return new Promise((resolve) => {
      const parts = hash.split(':');
      if (parts.length !== 3) return resolve(false);
      const [, salt, originalKey] = parts;
      crypto.scrypt(password, salt, 64, (err, derivedKey) => {
        if (err) return resolve(false);
        const originalBuf = Buffer.from(originalKey, 'hex');
        if (originalBuf.length !== derivedKey.length) {
          return resolve(false);
        }
        try {
          resolve(crypto.timingSafeEqual(originalBuf, derivedKey));
        } catch {
          resolve(false);
        }
      });
    });
  }

  const argon = await getArgon2();
  if (argon?.verify) {
    try {
      return await argon.verify(hash, password);
    } catch {
      return false;
    }
  }

  return false;
}
