import crypto from 'node:crypto';
import { ValidationError } from './errors.js';

export const MAX_PUBLIC_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_TRANSCRIPT_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export type AllowedImageMime = 'image/png' | 'image/jpeg' | 'image/webp';

const MIME_EXTENSIONS: Record<AllowedImageMime, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

/**
 * Dosya iceriginin ilk baytlarina (magic bytes) bakarak gercek gorsel turunu dogrular.
 * Uzanti veya istemci MIME beyanina guvenmez (PDF Madde 24 & Kabul Testi 19).
 */
export function detectImageMagicBytes(buffer: Buffer): AllowedImageMime | null {
  if (buffer.length < 12) {
    return null;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

export function validatePublicImageFile(input: {
  buffer: Buffer;
  declaredMimeType: string;
  originalName: string;
}): { mimeType: AllowedImageMime; extension: string; sizeBytes: number; sha256: string } {
  if (!input.buffer || input.buffer.length === 0) {
    throw new ValidationError('Boş dosya yüklenemez.');
  }

  if (input.buffer.length > MAX_PUBLIC_IMAGE_BYTES) {
    throw new ValidationError('Görsel dosyası en fazla 5 MB olabilir.');
  }

  const detectedMime = detectImageMagicBytes(input.buffer);
  if (!detectedMime) {
    throw new ValidationError(
      'Geçersiz veya desteklenmeyen dosya içeriği. Yalnızca gerçek PNG, JPEG veya WEBP yüklenebilir.',
    );
  }

  // Beyan edilen MIME tipi sahte/uyumsuz ise (ornegin application/x-msdownload veya image/svg+xml) reddet
  const normalizedDeclared = input.declaredMimeType.toLowerCase();
  const isJpgAlias =
    detectedMime === 'image/jpeg' &&
    (normalizedDeclared === 'image/jpeg' || normalizedDeclared === 'image/jpg');
  if (!isJpgAlias && normalizedDeclared !== detectedMime) {
    throw new ValidationError('Dosya MIME tipi ile dosya içeriği uyuşmuyor.');
  }

  const sha256 = crypto.createHash('sha256').update(input.buffer).digest('hex');

  return {
    mimeType: detectedMime,
    extension: MIME_EXTENSIONS[detectedMime],
    sizeBytes: input.buffer.length,
    sha256,
  };
}

/**
 * Transkript PDF dosyasini magic byte (%PDF-), MIME tipi ve 10 MB siniriyla dogrular.
 * Sahte uzanti/MIME yuklemelerini engeller (PDF Madde 03, 24 & KT 02, 19).
 */
export function isPdfMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 5) {
    return false;
  }
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

export function validateTranscriptPdfFile(input: {
  buffer: Buffer;
  declaredMimeType: string;
  originalName: string;
}): { mimeType: 'application/pdf'; extension: 'pdf'; sizeBytes: number; sha256: string } {
  if (!input.buffer || input.buffer.length === 0) {
    throw new ValidationError('Boş transkript dosyası yüklenemez.');
  }

  if (input.buffer.length > MAX_TRANSCRIPT_PDF_BYTES) {
    throw new ValidationError('Transkript PDF dosyası en fazla 10 MB olabilir.');
  }

  if (input.declaredMimeType.toLowerCase() !== 'application/pdf') {
    throw new ValidationError('Transkript yalnızca PDF (application/pdf) formatında olabilir.');
  }

  if (!isPdfMagicBytes(input.buffer)) {
    throw new ValidationError(
      'Dosya içeriği geçerli bir PDF değil (magic-byte doğrulaması başarısız).',
    );
  }

  const sha256 = crypto.createHash('sha256').update(input.buffer).digest('hex');

  return {
    mimeType: 'application/pdf',
    extension: 'pdf',
    sizeBytes: input.buffer.length,
    sha256,
  };
}
