import crypto from 'node:crypto';

export function generateOpaqueToken(byteLength = 32): string {
  return crypto.randomBytes(byteLength).toString('base64url');
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Oturuma veya anonim tarayici baglamina bagli HMAC imzali CSRF token uretir.
 */
export function createCsrfToken(bindingKey: string, secret: string): string {
  const nonce = crypto.randomBytes(16).toString('hex');
  const sig = crypto.createHmac('sha256', secret).update(`${bindingKey}:${nonce}`).digest('hex');
  return `${nonce}.${sig}`;
}

export function verifyCsrfToken(token: string, bindingKey: string, secret: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return false;
  }
  const [nonce, providedSig] = parts;
  if (!nonce || !providedSig) {
    return false;
  }

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${bindingKey}:${nonce}`)
    .digest('hex');
  return timingSafeEqualStrings(providedSig, expectedSig);
}

function deriveAesKey(secret: string): Buffer {
  return crypto.createHash('sha256').update(secret, 'utf8').digest();
}

/**
 * E-posta outbox icindeki tek kullanimlik link/gecici sifre gibi hassas verileri
 * AES-256-GCM ile sifreler; worker gonderdikten sonra temizler.
 */
export function encryptOutboxPayload(payload: Record<string, unknown>, secret: string): string {
  const key = deriveAesKey(secret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plaintext = Buffer.from(JSON.stringify(payload), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptOutboxPayload<T = Record<string, unknown>>(
  encoded: string,
  secret: string,
): T {
  const parts = encoded.split('.');
  if (parts.length !== 3) {
    throw new Error('Gecersiz outbox sifreli yuk formati.');
  }
  const [ivB64, tagB64, dataB64] = parts as [string, string, string];
  const key = deriveAesKey(secret);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64url')),
    decipher.final(),
  ]);
  return JSON.parse(decrypted.toString('utf8')) as T;
}
