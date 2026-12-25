import nodemailer, { type Transporter } from 'nodemailer';
import { getWorkerEnv } from '../config/env.js';

export interface OutboundEmail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface EmailAdapter {
  send(message: OutboundEmail): Promise<void>;
}

export class SmtpEmailAdapter implements EmailAdapter {
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor(options?: {
    host?: string;
    port?: number;
    secure?: boolean;
    user?: string;
    pass?: string;
    from?: string;
  }) {
    const env = getWorkerEnv();
    const user = options?.user ?? env.SMTP_USER;
    const pass = options?.pass ?? env.SMTP_PASS;

    this.from = options?.from ?? env.SMTP_FROM;
    this.transporter = nodemailer.createTransport({
      host: options?.host ?? env.SMTP_HOST,
      port: options?.port ?? env.SMTP_PORT,
      secure: options?.secure ?? env.SMTP_SECURE,
      ...(user && pass ? { auth: { user, pass } } : {}),
    });
  }

  async send(message: OutboundEmail): Promise<void> {
    await this.transporter.sendMail({
      from: this.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
  }
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function readField(payload: Record<string, unknown>, key: string, fallback = ''): string {
  const value = payload[key];
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value);
  }
  return fallback;
}

export function renderOutboxTemplate(
  templateKey: string,
  payload: Record<string, unknown>,
): { text: string; html: string } {
  const fullName = readField(payload, 'fullName', 'Katılımcı');
  const safeName = escapeHtml(fullName);

  if (templateKey === 'custom_rendered') {
    const renderedBody = readField(payload, 'renderedBody');
    const safeHtml = escapeHtml(renderedBody).replaceAll('\n', '<br />');
    return { text: renderedBody, html: `<p>${safeHtml}</p>` };
  }

  if (templateKey === 'account_activation') {
    const actionUrl = readField(payload, 'actionUrl');
    const safeUrl = escapeHtml(actionUrl);
    const expiresHours = readField(payload, 'expiresHours', '48');
    return {
      text: `Merhaba ${fullName},\n\nJam Atlas hesabınızı etkinleştirmek için aşağıdaki bağlantıyı kullanın (${expiresHours} saat geçerlidir):\n${actionUrl}\n`,
      html: `<p>Merhaba <strong>${safeName}</strong>,</p><p>Jam Atlas hesabınızı etkinleştirmek için bağlantıya tıklayın (${escapeHtml(expiresHours)} saat geçerlidir):</p><p><a href="${safeUrl}">${safeUrl}</a></p>`,
    };
  }

  if (templateKey === 'password_reset') {
    const actionUrl = readField(payload, 'actionUrl');
    const safeUrl = escapeHtml(actionUrl);
    const expiresMinutes = readField(payload, 'expiresMinutes', '30');
    return {
      text: `Merhaba ${fullName},\n\nParolanızı sıfırlamak için aşağıdaki bağlantıyı kullanın (${expiresMinutes} dakika geçerlidir):\n${actionUrl}\n`,
      html: `<p>Merhaba <strong>${safeName}</strong>,</p><p>Parolanızı sıfırlamak için bağlantıya tıklayın (${escapeHtml(expiresMinutes)} dakika geçerlidir):</p><p><a href="${safeUrl}">${safeUrl}</a></p>`,
    };
  }

  if (templateKey === 'temporary_password') {
    const tempPass = readField(payload, 'temporaryPassword');
    const loginUrl = readField(payload, 'loginUrl');
    return {
      text: `Merhaba ${fullName},\n\nJam Atlas hesabınız oluşturuldu. Tek kullanımlık geçici parolanız: ${tempPass}\nİlk girişte yeni parola belirlemeniz istenecektir.\nGiriş: ${loginUrl}\n`,
      html: `<p>Merhaba <strong>${safeName}</strong>,</p><p>Jam Atlas hesabınız oluşturuldu. Geçici parolanız: <code>${escapeHtml(tempPass)}</code></p><p>İlk girişte yeni parola belirlemeniz istenecektir. <a href="${escapeHtml(loginUrl)}">Giriş Yap</a></p>`,
    };
  }

  if (templateKey === 'application_received') {
    const trackingUrl = readField(payload, 'trackingUrl');
    return {
      text: `Merhaba ${fullName},\n\nBaşvurunuz alınmıştır. Takip bağlantınız: ${trackingUrl}\n`,
      html: `<p>Merhaba <strong>${safeName}</strong>,</p><p>Başvurunuz alınmıştır.</p><p><a href="${escapeHtml(trackingUrl)}">Başvuru Takip Bağlantısı</a></p>`,
    };
  }

  return {
    text: `Merhaba ${fullName}, Jam Atlas bildirimi.`,
    html: `<p>Merhaba <strong>${safeName}</strong>, Jam Atlas bildirimi.</p>`,
  };
}
