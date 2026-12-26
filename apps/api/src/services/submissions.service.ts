import crypto from 'node:crypto';
import type {
  ActorContext,
  CreateGameBuildInput,
  CreateSubmissionInput,
  UpdateSubmissionStatusInput,
} from '@jam-atlas/shared';
import { getStorageAdapter } from '../adapters/storage.adapter.js';
import { getEnv } from '../config/env.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../lib/errors.js';
import { getPrisma } from '../lib/prisma.js';
import { assertCan, can } from '../policies/policy.service.js';
import { jamRepository } from '../repositories/jam.repository.js';
import { submissionsRepository } from '../repositories/submissions.repository.js';

const DEFAULT_SANDBOX_FLAGS = 'allow-scripts allow-pointer-lock';

function sanitizeSandboxFlags(raw?: string | null): string {
  if (!raw) return DEFAULT_SANDBOX_FLAGS;
  const tokens = raw
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(
      (t) =>
        Boolean(t) &&
        t !== 'allow-same-origin' &&
        t !== 'allow-top-navigation' &&
        t !== 'allow-top-navigation-by-user-activation',
    );
  return tokens.length > 0 ? tokens.join(' ') : DEFAULT_SANDBOX_FLAGS;
}

function assertIsolatedWebBuildUrl(entryUrl: string): void {
  const env = getEnv();
  let parsed: URL;
  try {
    parsed = new URL(entryUrl);
  } catch {
    throw new ValidationError('Geçerli bir oyun giriş URL si giriniz.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ValidationError('Yalnızca http veya https protokolü desteklenir.');
  }
  const appOrigin = new URL(env.APP_ORIGIN).origin;
  if (parsed.origin === appOrigin) {
    throw new ValidationError(
      'HTML5 oyun derlemeleri ana uygulama origin i üzerinde barındırılamaz; izole GAMES_ORIGIN veya harici güvenli origin kullanın.',
    );
  }
}

function assertWithinSubmissionDeadline(
  jamEndsAt: Date | null | undefined,
  now: Date = new Date(),
): void {
  if (jamEndsAt && now.getTime() > jamEndsAt.getTime()) {
    throw new ValidationError('Oyun teslim süresi dolmuştur.');
  }
}

export const submissionsService = {
  listByEvent(actor: ActorContext | null, eventId: string) {
    assertCan(actor, 'submission:read', 'submission', eventId);
    return submissionsRepository.listByEvent(eventId);
  },

  async getById(actor: ActorContext | null, submissionId: string) {
    const item = await submissionsRepository.findById(submissionId);
    if (!item) {
      throw new NotFoundError('Oyun teslimi bulunamadı.');
    }
    assertCan(actor, 'submission:read', 'submission', item.eventId);
    return item;
  },

  async create(actor: ActorContext | null, eventId: string, data: CreateSubmissionInput) {
    assertCan(actor, 'submission:create', 'submission', eventId);

    const [event, team] = await Promise.all([
      getPrisma().event.findUnique({
        where: { id: eventId },
        select: { id: true, jamEndsAt: true },
      }),
      jamRepository.findTeamById(data.teamId),
    ]);
    if (!event) {
      throw new NotFoundError('Etkinlik bulunamadı.');
    }
    if (!team || team.eventId !== eventId) {
      throw new NotFoundError('Takım bulunamadı.');
    }

    const canManageAll = can(actor, 'submission:manage', 'submission', eventId);
    if (!canManageAll) {
      const isMember = team.members.some((m) => m.userId === actor!.userId);
      if (!isMember) {
        throw new ForbiddenError('Yalnızca üyesi olduğunuz takım adına teslim oluşturabilirsiniz.');
      }
      assertWithinSubmissionDeadline(event.jamEndsAt);
    }

    return submissionsRepository.create(eventId, data);
  },

  async updateStatus(
    actor: ActorContext | null,
    submissionId: string,
    data: UpdateSubmissionStatusInput,
  ) {
    const item = await submissionsRepository.findById(submissionId);
    if (!item) {
      throw new NotFoundError('Oyun teslimi bulunamadı.');
    }
    if (data.status === 'SUBMITTED') {
      const canManage = can(actor, 'submission:manage', 'submission', item.eventId);
      if (!canManage) {
        assertCan(actor, 'submission:create', 'submission', item.eventId);
        const isMember = item.team.members.some((m) => m.userId === actor!.userId);
        if (!isMember) {
          throw new ForbiddenError('Bu teslimi gönderme yetkiniz yok.');
        }
        assertWithinSubmissionDeadline(item.event.jamEndsAt);
      } else {
        assertCan(actor, 'submission:manage', 'submission', item.eventId);
      }
    } else {
      assertCan(actor, 'submission:manage', 'submission', item.eventId);
    }
    return submissionsRepository.updateStatus(submissionId, data.status);
  },

  async addBuild(actor: ActorContext | null, submissionId: string, data: CreateGameBuildInput) {
    const item = await submissionsRepository.findById(submissionId);
    if (!item) {
      throw new NotFoundError('Oyun teslimi bulunamadı.');
    }
    assertCan(actor, 'submission:create', 'submission', item.eventId);

    const canManageAll = can(actor, 'submission:manage', 'submission', item.eventId);
    if (!canManageAll) {
      const isMember = item.team.members.some((m) => m.userId === actor!.userId);
      if (!isMember) {
        throw new ForbiddenError(
          'Yalnızca üyesi olduğunuz takımın teslimine build ekleyebilirsiniz.',
        );
      }
      assertWithinSubmissionDeadline(item.event.jamEndsAt);
    }

    if (data.platform === 'WEB') {
      assertIsolatedWebBuildUrl(data.entryUrl);
    }

    return submissionsRepository.addBuild(submissionId, {
      ...data,
      sandboxFlags:
        data.platform === 'WEB' ? sanitizeSandboxFlags(data.sandboxFlags) : data.sandboxFlags,
    });
  },

  async uploadIsolatedWebBuild(
    actor: ActorContext | null,
    submissionId: string,
    params: {
      buffer: Buffer;
      originalName: string;
      mimeType: string;
      version?: string;
    },
  ) {
    const item = await submissionsRepository.findById(submissionId);
    if (!item) {
      throw new NotFoundError('Oyun teslimi bulunamadı.');
    }
    assertCan(actor, 'submission:create', 'submission', item.eventId);

    const canManageAll = can(actor, 'submission:manage', 'submission', item.eventId);
    if (!canManageAll) {
      const isMember = item.team.members.some((m) => m.userId === actor!.userId);
      if (!isMember) {
        throw new ForbiddenError(
          'Yalnızca üyesi olduğunuz takımın teslimine build yükleyebilirsiniz.',
        );
      }
      assertWithinSubmissionDeadline(item.event.jamEndsAt);
    }

    if (!params.buffer || params.buffer.length === 0) {
      throw new ValidationError('Boş oyun paketi yüklenemez.');
    }

    const lowerName = params.originalName.toLowerCase();
    const isHtml = lowerName.endsWith('.html') || lowerName.endsWith('.htm');
    const isZip = lowerName.endsWith('.zip');
    if (!isHtml && !isZip) {
      throw new ValidationError('Yalnızca .html veya .zip HTML5 oyun paketi yüklenebilir.');
    }

    const ext = isZip ? 'zip' : 'html';
    const contentType = isZip ? 'application/zip' : 'text/html; charset=utf-8';
    const objectKey = `events/${item.eventId}/submissions/${item.id}/${crypto.randomUUID()}.${ext}`;
    const uploaded = await getStorageAdapter().putGameObject({
      objectKey,
      body: params.buffer,
      contentType,
    });

    return submissionsRepository.addBuild(submissionId, {
      platform: 'WEB',
      version: params.version ?? '1.0.0',
      entryUrl: uploaded.publicUrl,
      isPlayable: true,
      sandboxFlags: DEFAULT_SANDBOX_FLAGS,
    });
  },
};
