import { describe, expect, it } from 'vitest';
import {
  detectImageMagicBytes,
  MAX_PUBLIC_IMAGE_BYTES,
  validatePublicImageFile,
} from '../../src/lib/file-validation.js';

const VALID_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const VALID_JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);
const FAKE_EXE = Buffer.from('MZ\x90\x00This is a PE executable payload');

describe('dosya magic-byte ve boyut dogrulamasi', () => {
  it('gercek PNG ve JPEG magic-byte basliklarini tanir', () => {
    expect(detectImageMagicBytes(VALID_PNG)).toBe('image/png');
    expect(detectImageMagicBytes(VALID_JPEG)).toBe('image/jpeg');

    const res = validatePublicImageFile({
      buffer: VALID_PNG,
      declaredMimeType: 'image/png',
      originalName: 'logo.png',
    });
    expect(res.extension).toBe('png');
    expect(res.sha256).toHaveLength(64);
  });

  it('uzantisi .png olsa bile sahte/zararli icerigi reddeder (Kabul Testi 19)', () => {
    expect(detectImageMagicBytes(FAKE_EXE)).toBeNull();
    expect(() =>
      validatePublicImageFile({
        buffer: FAKE_EXE,
        declaredMimeType: 'image/png',
        originalName: 'zararli.png',
      }),
    ).toThrow(/Geçersiz veya desteklenmeyen/);
  });

  it('beyan edilen MIME tipi ile gercek magic-byte uyusmazsa reddeder', () => {
    expect(() =>
      validatePublicImageFile({
        buffer: VALID_PNG,
        declaredMimeType: 'image/jpeg',
        originalName: 'sahte.jpg',
      }),
    ).toThrow(/uyuşmuyor/);
  });

  it('5 MB ustundeki dosyalari reddeder', () => {
    const oversized = Buffer.alloc(MAX_PUBLIC_IMAGE_BYTES + 1);
    VALID_PNG.copy(oversized);
    expect(() =>
      validatePublicImageFile({
        buffer: oversized,
        declaredMimeType: 'image/png',
        originalName: 'buyuk.png',
      }),
    ).toThrow(/5 MB/);
  });
});
