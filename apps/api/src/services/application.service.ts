import crypto from 'node:crypto';
import type {
  ActorContext,
  ApplicationFieldRules,
  SubmitApplicationInput,
  UpdateTrackedApplicationInput,
} from '@jam-atlas/shared';
import { getStorageAdapter } from '../adapters/storage.adapter.js';
import { getEnv } from '../config/env.js';
import { enqueueEmailOutboxProcessing } from '../lib/boss.js';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../lib/errors.js';
import { validateTranscriptPdfFile } from '../lib/file-validation.js';
import { logger } from '../lib/logger.js';
import { getPrisma } from '../lib/prisma.js';
import { encryptOutboxPayload, generateOpaqueToken, hashToken } from '../lib/tokens.js';
import { assertCan } from '../policies/policy.service.js';
import * as appRepo from '../repositories/application.repository.js';
import * as templateRepo from '../repositories/email-template.repository.js';
import * as eventRepo from '../repositories/event.repository.js';
import * as fileRepo from '../repositories/file.repository.js';
import * as outboxRepo from '../repositories/outbox.repository.js';
import * as configRepo from '../repositories/selection-config.repository.js';
import { applyTemplateVariables } from './announcement.service.js';
import { recordAudit } from './audit.service.js';
import type { RequestMeta } from './auth.service.js';

export interface UploadedFileInput {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
}

function isApplicationWindowOpen(
  startsAt: Date | null,
  endsAt: Date | null,
  now: Date,
): { isOpen: boolean; reason: string | null } {
  if (startsAt && now < startsAt) {
    return { isOpen: false, reason: 'Başvuru dönemi henüz başlamadı.' };
  }
  if (endsAt && now > endsAt) {
    return { isOpen: false, reason: 'Başvuru süresi sona erdi.' };
  }
  return { isOpen: true, reason: null };
}

function assertAllowedEmailDomain(email: string, allowedDomains: string[]): void {
  const normalized = email.trim().toLowerCase();
  const domain = normalized.split('@')[1] ?? '';
  const allowed = allowedDomains.map((d) => d.trim().toLowerCase());
  if (!domain || !allowed.includes(domain)) {
    throw new ValidationError(
      `Yalnızca izinli üniversite e-posta alan adlarıyla başvuru yapılabilir: ${allowed.join(', ')}`,
    );
  }
}

function enforceDynamicFieldRules(
  input: {
    studentNumber?: string | null;
    department?: string | null;
    studyYear?: number | null;
    githubUsername?: string | null;
    motivation?: string | null;
    experienceSummary?: string | null;
  },
  rules: ApplicationFieldRules,
): {
  studentNumber: string | null;
  department: string | null;
  studyYear: number | null;
  githubUsername: string | null;
  motivation: string | null;
  experienceSummary: string | null;
} {
  const checkText = (
    val: string | null | undefined,
    mode: 'required' | 'optional' | 'hidden',
    label: string,
  ): string | null => {
    if (mode === 'hidden') return null;
    const trimmed = val?.trim() ?? '';
    if (mode === 'required' && !trimmed) {
      throw new ValidationError(`${label} alanı zorunludur.`);
    }
    return trimmed || null;
  };

  let studyYear: number | null = null;
  if (rules.studyYear !== 'hidden') {
    if (rules.studyYear === 'required' && !input.studyYear) {
      throw new ValidationError('Sınıf alanı zorunludur.');
    }
    studyYear = input.studyYear ?? null;
  }

  return {
    studentNumber: checkText(input.studentNumber, rules.studentNumber, 'Öğrenci numarası'),
    department: checkText(input.department, rules.department, 'Bölüm'),
    studyYear,
    githubUsername:
      checkText(
        input.githubUsername,
        rules.githubUsername,
        'GitHub kullanıcı adı',
      )?.toLowerCase() ?? null,
    motivation: checkText(input.motivation, rules.motivation, 'Motivasyon'),
    experienceSummary: checkText(input.experienceSummary, rules.experienceSummary, 'Deneyim özeti'),
  };
}

export async function getPublicApplicationFormConfig(slug: string) {
  const evt = await eventRepo.findEventDetailBySlug(slug);
  if (!evt || evt.visibility === 'private') {
    throw new NotFoundError('Etkinlik bulunamadı.');
  }

  const settings = await configRepo.getSelectionSettings(evt.id);
  const windowState = isApplicationWindowOpen(
    evt.applicationStartsAt,
    evt.applicationEndsAt,
    new Date(),
  );

  return {
    event: {
      id: evt.id,
      slug: evt.slug,
      title: evt.title,
      year: evt.year,
      status: evt.status,
      applicationStartsAt: evt.applicationStartsAt,
      applicationEndsAt: evt.applicationEndsAt,
      programmerQuota: evt.programmerQuota,
      designerQuota: evt.designerQuota,
    },
    form: {
      allowedEmailDomains: settings.allowedEmailDomains,
      fieldRules: settings.fieldRules,
      requireTranscript: settings.requireTranscript,
      decisionWindowHours: settings.decisionWindowHours,
      isOpen: windowState.isOpen && evt.status === 'published',
      closedReason:
        evt.status !== 'published' ? 'Etkinlik henüz başvuruya açık değil.' : windowState.reason,
    },
  };
}

async function storeTranscriptPrivate(eventId: string, file: UploadedFileInput) {
  const validated = validateTranscriptPdfFile({
    buffer: file.buffer,
    declaredMimeType: file.mimetype,
    originalName: file.originalname,
  });

  const objectKey = `transcripts/${eventId}/${crypto.randomUUID()}.pdf`;
  const uploaded = await getStorageAdapter().putPrivateObject({
    objectKey,
    body: file.buffer,
    contentType: validated.mimeType,
  });

  return {
    bucket: uploaded.bucket,
    objectKey: uploaded.objectKey,
    originalName: file.originalname.slice(0, 200),
    mimeType: validated.mimeType,
    sizeBytes: validated.sizeBytes,
    sha256: validated.sha256,
  };
}

export async function submitPublicApplication(
  slug: string,
  input: SubmitApplicationInput,
  file: UploadedFileInput | undefined,
  meta: RequestMeta,
) {
  const evt = await eventRepo.findEventDetailBySlug(slug);
  if (!evt || evt.visibility === 'private') {
    throw new NotFoundError('Etkinlik bulunamadı.');
  }
  if (evt.status !== 'published') {
    throw new ConflictError('Bu etkinlik henüz başvuruya açık değil.');
  }

  const now = new Date();
  const windowState = isApplicationWindowOpen(evt.applicationStartsAt, evt.applicationEndsAt, now);
  if (!windowState.isOpen) {
    throw new ConflictError(windowState.reason ?? 'Başvuru süresi aktif değil.');
  }

  const settings = await configRepo.getSelectionSettings(evt.id);
  const email = input.email.trim().toLowerCase();
  assertAllowedEmailDomain(email, settings.allowedEmailDomains);

  const normalizedFields = enforceDynamicFieldRules(input, settings.fieldRules);

  if (settings.requireTranscript && !file) {
    throw new ValidationError('Transkript PDF dosyası yüklenmesi zorunludur.');
  }

  const existingByEmail = await appRepo.findApplicationByEventAndEmail(evt.id, email);
  if (existingByEmail) {
    throw new ConflictError('Bu e-posta adresi ile bu etkinliğe daha önce başvurulmuş.');
  }
  if (normalizedFields.studentNumber) {
    const existingByNo = await appRepo.findApplicationByEventAndStudentNo(
      evt.id,
      normalizedFields.studentNumber,
    );
    if (existingByNo) {
      throw new ConflictError('Bu öğrenci numarası ile bu etkinliğe daha önce başvurulmuş.');
    }
  }

  const transcriptMeta = file ? await storeTranscriptPrivate(evt.id, file) : null;
  const rawTrackingToken = generateOpaqueToken(32);
  const trackingTokenHash = hashToken(rawTrackingToken);
  const env = getEnv();
  const prisma = getPrisma();

  const { created, outboxId } = await prisma.$transaction(async (tx) => {
    let transcriptFileId: string | null = null;
    if (transcriptMeta) {
      const stored = await fileRepo.createStoredFile(
        {
          eventId: evt.id,
          bucket: transcriptMeta.bucket,
          objectKey: transcriptMeta.objectKey,
          originalName: transcriptMeta.originalName,
          mimeType: transcriptMeta.mimeType,
          sizeBytes: transcriptMeta.sizeBytes,
          sha256: transcriptMeta.sha256,
          uploadedBy: null,
        },
        tx,
      );
      transcriptFileId = stored.id;
    }

    const app = await appRepo.createApplication(
      {
        eventId: evt.id,
        transcriptFileId,
        trackingTokenHash,
        email,
        fullName: input.fullName.trim(),
        roleTrack: input.roleTrack,
        studentNumber: normalizedFields.studentNumber,
        department: normalizedFields.department,
        studyYear: normalizedFields.studyYear,
        githubUsername: normalizedFields.githubUsername,
        motivation: normalizedFields.motivation,
        experienceSummary: normalizedFields.experienceSummary,
        status: 'submitted',
      },
      tx,
    );

    const trackingUrl = `${env.APP_ORIGIN.replace(/\/+$/, '')}/applications/track?token=${rawTrackingToken}`;
    const template = await templateRepo.resolveTemplate(evt.id, 'application_received', tx);
    const vars = {
      fullName: input.fullName.trim(),
      eventTitle: evt.title,
      trackingUrl,
    };
    const subject = template
      ? applyTemplateVariables(template.subjectTemplate, vars)
      : `${evt.title} — Başvurunuz Alındı`;
    const renderedBody = template
      ? applyTemplateVariables(template.bodyTemplate, vars)
      : `Merhaba ${vars.fullName},\n\nBaşvurunuz alındı. Takip bağlantınız: ${trackingUrl}`;

    const encryptedPayload = encryptOutboxPayload(
      { fullName: vars.fullName, renderedBody },
      env.OUTBOX_ENCRYPTION_KEY,
    );
    const outbox = await outboxRepo.createEmailOutbox(
      {
        recipientEmail: email,
        templateKey: 'custom_rendered',
        subject,
        encryptedPayload,
      },
      tx,
    );

    await recordAudit(
      {
        actorUserId: null,
        action: 'application.submitted',
        resourceType: 'application',
        resourceId: app.id,
        eventId: evt.id,
        outcome: 'success',
        ipAddress: meta.ipAddress,
        metadata: { roleTrack: input.roleTrack, hasTranscript: Boolean(transcriptFileId) },
      },
      tx,
    );

    return { created: app, outboxId: outbox.id };
  });

  await enqueueEmailOutboxProcessing(outboxId);
  logger.info({ applicationId: created.id, eventId: evt.id }, 'Yeni basvuru alindi');

  return {
    applicationId: created.id,
    trackingToken: rawTrackingToken,
    status: created.status,
    submittedAt: created.createdAt,
  };
}

export async function getTrackedApplication(rawToken: string) {
  if (!rawToken || rawToken.trim().length < 20) {
    throw new ValidationError('Geçersiz takip anahtarı.');
  }
  const app = await appRepo.findApplicationByTrackingTokenHash(hashToken(rawToken.trim()));
  if (!app) {
    throw new NotFoundError('Başvuru bulunamadı.');
  }

  const windowState = isApplicationWindowOpen(
    app.event.applicationStartsAt,
    app.event.applicationEndsAt,
    new Date(),
  );
  const editableStatuses = new Set(['submitted', 'under_review']);

  return {
    id: app.id,
    event: {
      id: app.event.id,
      slug: app.event.slug,
      title: app.event.title,
      year: app.event.year,
      applicationEndsAt: app.event.applicationEndsAt,
    },
    email: app.email,
    fullName: app.fullName,
    roleTrack: app.roleTrack,
    studentNumber: app.studentNumber,
    department: app.department,
    studyYear: app.studyYear,
    githubUsername: app.githubUsername,
    motivation: app.motivation,
    experienceSummary: app.experienceSummary,
    hasTranscript: Boolean(app.transcriptFile),
    transcriptName: app.transcriptFile?.originalName ?? null,
    status: app.status,
    decisionDeadlineAt: app.decisionDeadlineAt,
    canEdit: windowState.isOpen && editableStatuses.has(app.status),
    updatedAt: app.updatedAt,
  };
}

export async function updateTrackedApplication(
  input: UpdateTrackedApplicationInput,
  file: UploadedFileInput | undefined,
  meta: RequestMeta,
) {
  const tokenHash = hashToken(input.token.trim());
  const app = await appRepo.findApplicationByTrackingTokenHash(tokenHash);
  if (!app) {
    throw new NotFoundError('Başvuru bulunamadı.');
  }

  const windowState = isApplicationWindowOpen(
    app.event.applicationStartsAt,
    app.event.applicationEndsAt,
    new Date(),
  );
  if (!windowState.isOpen) {
    throw new ConflictError('Başvuru süresi dolduğu için güncelleme yapılamaz.');
  }
  if (app.status !== 'submitted' && app.status !== 'under_review') {
    throw new ConflictError('Değerlendirme kararı verilmiş başvurular güncellenemez.');
  }

  const settings = await configRepo.getSelectionSettings(app.eventId);
  const normalized = enforceDynamicFieldRules(
    {
      studentNumber: input.studentNumber !== undefined ? input.studentNumber : app.studentNumber,
      department: input.department !== undefined ? input.department : app.department,
      studyYear: input.studyYear !== undefined ? input.studyYear : app.studyYear,
      githubUsername:
        input.githubUsername !== undefined ? input.githubUsername : app.githubUsername,
      motivation: input.motivation !== undefined ? input.motivation : app.motivation,
      experienceSummary:
        input.experienceSummary !== undefined ? input.experienceSummary : app.experienceSummary,
    },
    settings.fieldRules,
  );

  if (normalized.studentNumber && normalized.studentNumber !== app.studentNumber) {
    const dup = await appRepo.findApplicationByEventAndStudentNo(
      app.eventId,
      normalized.studentNumber,
    );
    if (dup && dup.id !== app.id) {
      throw new ConflictError('Bu öğrenci numarası başka bir başvuruda kullanılıyor.');
    }
  }

  const transcriptMeta = file ? await storeTranscriptPrivate(app.eventId, file) : null;
  const prisma = getPrisma();

  await prisma.$transaction(async (tx) => {
    let transcriptFileId = app.transcriptFileId;
    if (transcriptMeta) {
      const stored = await fileRepo.createStoredFile(
        {
          eventId: app.eventId,
          bucket: transcriptMeta.bucket,
          objectKey: transcriptMeta.objectKey,
          originalName: transcriptMeta.originalName,
          mimeType: transcriptMeta.mimeType,
          sizeBytes: transcriptMeta.sizeBytes,
          sha256: transcriptMeta.sha256,
          uploadedBy: null,
        },
        tx,
      );
      transcriptFileId = stored.id;
    }

    await appRepo.updateApplication(
      app.id,
      {
        fullName: input.fullName?.trim() ?? app.fullName,
        roleTrack: input.roleTrack ?? app.roleTrack,
        studentNumber: normalized.studentNumber,
        department: normalized.department,
        studyYear: normalized.studyYear,
        githubUsername: normalized.githubUsername,
        motivation: normalized.motivation,
        experienceSummary: normalized.experienceSummary,
        transcriptFileId,
      },
      tx,
    );

    await recordAudit(
      {
        actorUserId: null,
        action: 'application.updated_via_token',
        resourceType: 'application',
        resourceId: app.id,
        eventId: app.eventId,
        outcome: 'success',
        ipAddress: meta.ipAddress,
        metadata: { transcriptReplaced: Boolean(transcriptMeta) },
      },
      tx,
    );
  });

  return getTrackedApplication(input.token);
}

export async function getTranscriptDownloadUrl(
  actor: ActorContext | null,
  applicationId: string,
  meta: RequestMeta,
) {
  const app = await appRepo.findApplicationById(applicationId);
  if (!app) {
    assertCan(actor, 'application:download_transcript', 'application', null);
    throw new NotFoundError('Başvuru bulunamadı.');
  }

  assertCan(actor, 'application:download_transcript', 'application', app.eventId);

  if (!app.transcriptFile) {
    throw new NotFoundError('Bu başvuruya ait transkript dosyası bulunmuyor.');
  }

  const env = getEnv();
  const signedUrl = await getStorageAdapter().createSignedDownloadUrl({
    bucket: app.transcriptFile.bucket,
    objectKey: app.transcriptFile.objectKey,
    expiresInSeconds: env.SIGNED_URL_TTL_SECONDS,
    downloadFilename: app.transcriptFile.originalName,
  });

  await recordAudit({
    actorUserId: actor!.userId,
    action: 'application.transcript_url_issued',
    resourceType: 'application',
    resourceId: app.id,
    eventId: app.eventId,
    outcome: 'success',
    ipAddress: meta.ipAddress,
    metadata: { ttlSeconds: env.SIGNED_URL_TTL_SECONDS },
  });

  return {
    url: signedUrl,
    expiresInSeconds: env.SIGNED_URL_TTL_SECONDS,
    filename: app.transcriptFile.originalName,
  };
}

export async function listMyApplications(actor: ActorContext | null) {
  if (!actor) {
    throw new ForbiddenError('Bu işlem için oturum açmalısınız.');
  }
  return appRepo.listApplicationsByUser(actor.userId);
}
