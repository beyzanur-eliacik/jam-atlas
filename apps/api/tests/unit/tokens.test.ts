import { describe, expect, it } from 'vitest';
import {
  createCsrfToken,
  decryptOutboxPayload,
  encryptOutboxPayload,
  generateOpaqueToken,
  hashToken,
  timingSafeEqualStrings,
  verifyCsrfToken,
} from '../../src/lib/tokens.js';

describe('token, CSRF ve outbox sifreleme araclari', () => {
  it('benzersiz token uretir ve deterministik SHA-256 hash hesaplar', () => {
    const t1 = generateOpaqueToken(32);
    const t2 = generateOpaqueToken(32);
    expect(t1).not.toBe(t2);
    expect(hashToken(t1)).toBe(hashToken(t1));
    expect(hashToken(t1)).toHaveLength(64);
  });

  it('CSRF tokenini yalnizca dogru baglam ve sir ile kabul eder', () => {
    const secret = 'test-csrf-secret-value-at-least-32-chars';
    const token = createCsrfToken('session-123', secret);

    expect(verifyCsrfToken(token, 'session-123', secret)).toBe(true);
    expect(verifyCsrfToken(token, 'session-999', secret)).toBe(false);
    expect(verifyCsrfToken(`${token}x`, 'session-123', secret)).toBe(false);
  });

  it('outbox yukunu AES-256-GCM ile sifrelenip cozer', () => {
    const key = 'test-outbox-encryption-key-32-chars!!';
    const encrypted = encryptOutboxPayload(
      { fullName: 'Test Kullanici', actionUrl: 'https://example.local/activate?token=abc' },
      key,
    );
    expect(encrypted).not.toContain('abc');

    const decrypted = decryptOutboxPayload<{ fullName: string; actionUrl: string }>(encrypted, key);
    expect(decrypted.fullName).toBe('Test Kullanici');
    expect(decrypted.actionUrl).toContain('token=abc');
  });

  it('timingSafeEqualStrings farkli uzunluklari reddeder', () => {
    expect(timingSafeEqualStrings('abc', 'abc')).toBe(true);
    expect(timingSafeEqualStrings('abc', 'abcd')).toBe(false);
    expect(timingSafeEqualStrings('abc', 'abd')).toBe(false);
  });
});
