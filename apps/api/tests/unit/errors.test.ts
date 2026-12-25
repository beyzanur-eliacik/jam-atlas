import { Writable } from 'node:stream';
import type { Request, Response } from 'express';
import { afterEach, describe, expect, it } from 'vitest';
import { NotFoundError, ValidationError } from '../../src/lib/errors.js';
import { createLogger } from '../../src/lib/logger.js';
import { errorHandler } from '../../src/middlewares/error-handler.js';

describe('AppError ve merkezi hata yonetimi', () => {
  const originalNodeEnv = process.env['NODE_ENV'];

  afterEach(() => {
    process.env['NODE_ENV'] = originalNodeEnv;
  });

  it('uretim ortaminda stack trace sizdirmaz', () => {
    process.env['NODE_ENV'] = 'production';
    let capturedBody: Record<string, unknown> | undefined;
    let capturedStatus = 0;

    const res = {
      status(code: number) {
        capturedStatus = code;
        return this;
      },
      json(body: Record<string, unknown>) {
        capturedBody = body;
        return this;
      },
    } as unknown as Response;

    errorHandler(
      new ValidationError('Hatali giris', { field: 'email' }),
      { path: '/api/test', method: 'POST' } as Request,
      res,
      () => {},
    );

    expect(capturedStatus).toBe(400);
    const errorObj = capturedBody?.['error'] as Record<string, unknown>;
    expect(errorObj['code']).toBe('VALIDATION_ERROR');
    expect(errorObj['stack']).toBeUndefined();
    expect(errorObj['details']).toBeUndefined();
  });

  it('bilinmeyen hatalarda 500 dondurur ve uretimde detay gizler', () => {
    process.env['NODE_ENV'] = 'production';
    let capturedStatus = 0;
    let capturedBody: Record<string, unknown> | undefined;

    const res = {
      status(code: number) {
        capturedStatus = code;
        return this;
      },
      json(body: Record<string, unknown>) {
        capturedBody = body;
        return this;
      },
    } as unknown as Response;

    errorHandler(
      new Error('ic veritabani ayrintisi'),
      { path: '/api/boom', method: 'GET' } as Request,
      res,
      () => {},
    );

    expect(capturedStatus).toBe(500);
    const errorObj = capturedBody?.['error'] as Record<string, unknown>;
    expect(errorObj['code']).toBe('INTERNAL_ERROR');
    expect(errorObj['message']).not.toContain('ic veritabani');
    expect(errorObj['stack']).toBeUndefined();
  });

  it('NotFoundError dogru durum kodu uretir', () => {
    const err = new NotFoundError('Bulunamadi');
    expect(err.statusCode).toBe(404);
    expect(err.isOperational).toBe(true);
  });
});

describe('pino logger gizli alan maskelemesi', () => {
  it('parola, token, ogrenci numarasi ve transkript yolunu maskeler', () => {
    const lines: string[] = [];
    const destination = new Writable({
      write(chunk: Buffer | string, _encoding, callback) {
        lines.push(chunk.toString());
        callback();
      },
    });

    const log = createLogger({ level: 'info', destination });
    log.info(
      {
        password: 'super-secret-password',
        token: 'raw-session-token',
        studentNumber: '20240001001',
        transcriptPath: '/private/transcripts/abc.pdf',
        safeField: 'gorunur-deger',
      },
      'Test log kaydi',
    );

    const output = lines.join('');
    expect(output).toContain('[REDACTED]');
    expect(output).toContain('gorunur-deger');
    expect(output).not.toContain('super-secret-password');
    expect(output).not.toContain('raw-session-token');
    expect(output).not.toContain('20240001001');
    expect(output).not.toContain('/private/transcripts/abc.pdf');
  });
});
