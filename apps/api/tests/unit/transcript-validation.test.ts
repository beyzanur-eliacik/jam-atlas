import { describe, expect, it } from 'vitest';
import {
  MAX_TRANSCRIPT_PDF_BYTES,
  validateTranscriptPdfFile,
} from '../../src/lib/file-validation.js';

describe('transkript PDF dogrulama (KT 02, 19)', () => {
  it('gercek %PDF- imzali ve 10 MB altindaki PDF dosyasini kabul eder', () => {
    const pdfBuf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n', 'ascii');
    const result = validateTranscriptPdfFile({
      buffer: pdfBuf,
      declaredMimeType: 'application/pdf',
      originalName: 'transkript.pdf',
    });
    expect(result.mimeType).toBe('application/pdf');
    expect(result.sizeBytes).toBe(pdfBuf.length);
    expect(result.sha256).toHaveLength(64);
  });

  it('uzantisi .pdf ve MIME application/pdf olsa bile sahte icerigi (EXE/PNG) reddeder', () => {
    const fakePdfExe = Buffer.from('MZ\x90\x00\x03\x00\x00\x00sahte-pdf', 'binary');
    expect(() =>
      validateTranscriptPdfFile({
        buffer: fakePdfExe,
        declaredMimeType: 'application/pdf',
        originalName: 'sahte.pdf',
      }),
    ).toThrow(/magic-byte/i);
  });

  it('10 MB ustundeki transkript dosyasini reddeder', () => {
    const overLimit = Buffer.alloc(MAX_TRANSCRIPT_PDF_BYTES + 1, 0x20);
    overLimit.write('%PDF-1.4', 0, 'ascii');
    expect(() =>
      validateTranscriptPdfFile({
        buffer: overLimit,
        declaredMimeType: 'application/pdf',
        originalName: 'buyuk.pdf',
      }),
    ).toThrow(/10 MB/);
  });
});
