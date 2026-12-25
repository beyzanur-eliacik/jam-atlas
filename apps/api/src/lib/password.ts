import crypto from 'node:crypto';
import argon2 from 'argon2';

// OWASP ASVS uyumlu Argon2id parametreleri
const ARGON2_OPTIONS = {
  type: argon2.argon2id as 0 | 1 | 2,
  memoryCost: 65536, // 64 MiB
  timeCost: 3,
  parallelism: 1,
  raw: false as const,
};

// Kullanici bulunamadiginda da sabit zamanli dogrulama yapmak icin kullanilir
let cachedDummyHash: string | null = null;

async function getDummyHash(): Promise<string> {
  if (!cachedDummyHash) {
    cachedDummyHash = await argon2.hash('JamAtlas-Dummy-Timing-Guard-99!', ARGON2_OPTIONS);
  }
  return cachedDummyHash;
}

export async function hashPassword(plainPassword: string): Promise<string> {
  return argon2.hash(plainPassword, ARGON2_OPTIONS);
}

export async function verifyPassword(
  storedHash: string | null | undefined,
  candidatePassword: string,
): Promise<boolean> {
  if (!storedHash) {
    // Kullanici yoksa bile Argon2id suresi kadar calisarak timing farkini azaltir
    const dummy = await getDummyHash();
    await argon2.verify(dummy, candidatePassword).catch(() => false);
    return false;
  }

  try {
    return await argon2.verify(storedHash, candidatePassword);
  } catch {
    return false;
  }
}

export function generateTemporaryPassword(): string {
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const all = lower + upper + digits;

  const pick = (charset: string) => charset[crypto.randomInt(0, charset.length)] ?? 'x';

  const chars = [pick(lower), pick(upper), pick(digits)];
  for (let i = 0; i < 13; i += 1) {
    chars.push(pick(all));
  }

  // Fisher-Yates karistirma (kriptografik rastgelelik)
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = chars[i]!;
    chars[i] = chars[j]!;
    chars[j] = tmp;
  }

  return chars.join('');
}
