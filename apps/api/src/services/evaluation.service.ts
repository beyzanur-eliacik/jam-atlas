import type {
  ActorContext,
  ListApplicationsQuery,
  ReplaceSelectionCriteriaInput,
  UpdateSelectionSettingsInput,
  UpsertReviewInput,
} from '@jam-atlas/shared';
import type { Prisma } from '@prisma/client';
import { getGithubAdapter } from '../adapters/github.adapter.js';
import { getEnv } from '../config/env.js';
import { NotFoundError } from '../lib/errors.js';
import { getPrisma } from '../lib/prisma.js';
import { assertCan, can } from '../policies/policy.service.js';
import * as appRepo from '../repositories/application.repository.js';
import * as eventRepo from '../repositories/event.repository.js';
import * as githubCacheRepo from '../repositories/github-cache.repository.js';
import * as reviewRepo from '../repositories/review.repository.js';
import * as configRepo from '../repositories/selection-config.repository.js';
import type { DbClient } from '../repositories/user.repository.js';
import { recordAudit } from './audit.service.js';
import type { RequestMeta } from './auth.service.js';
import { computeSelectionScoreBreakdown, computeWeightedCriterionScore } from './scoring.js';

export async function getSelectionConfig(actor: ActorContext | null, eventId: string) {
  assertCan(actor, 'selection_config:manage', 'selection_config', eventId);
  const evt = await eventRepo.findEventDetailById(eventId);
  if (!evt) throw new NotFoundError('Etkinlik bulunamadı.');

  const [settings, criteria] = await Promise.all([
    configRepo.getSelectionSettings(eventId),
    configRepo.listSelectionCriteria(eventId),
  ]);

  return { settings, criteria };
}

export async function updateSelectionSettings(
  actor: ActorContext | null,
  eventId: string,
  input: UpdateSelectionSettingsInput,
  meta: RequestMeta,
) {
  assertCan(actor, 'selection_config:manage', 'selection_config', eventId);
  const evt = await eventRepo.findEventDetailById(eventId);
  if (!evt) throw new NotFoundError('Etkinlik bulunamadı.');

  const updated = await configRepo.upsertSelectionSettings(eventId, input);
  await recalculateAllEventScores(eventId);

  await recordAudit({
    actorUserId: actor!.userId,
    action: 'selection_settings.updated',
    resourceType: 'selection_config',
    resourceId: eventId,
    eventId,
    outcome: 'success',
    ipAddress: meta.ipAddress,
    metadata: {
      requireTranscript: input.requireTranscript,
      decisionWindowHours: input.decisionWindowHours,
      priorityYearBonus: input.priorityYearBonus,
      previousRejectedBonus: input.previousRejectedBonus,
      githubScoreWeight: input.githubScoreWeight,
    },
  });

  return updated;
}

export async function replaceSelectionCriteria(
  actor: ActorContext | null,
  eventId: string,
  input: ReplaceSelectionCriteriaInput,
  meta: RequestMeta,
) {
  assertCan(actor, 'selection_config:manage', 'selection_config', eventId);
  const evt = await eventRepo.findEventDetailById(eventId);
  if (!evt) throw new NotFoundError('Etkinlik bulunamadı.');

  const prisma = getPrisma();
  const criteria = await prisma.$transaction(async (tx) => {
    const saved = await configRepo.replaceSelectionCriteria(eventId, input, tx);
    await recordAudit(
      {
        actorUserId: actor!.userId,
        action: 'selection_criteria.replaced',
        resourceType: 'selection_config',
        resourceId: eventId,
        eventId,
        outcome: 'success',
        ipAddress: meta.ipAddress,
        metadata: { count: saved.length },
      },
      tx,
    );
    return saved;
  });

  await recalculateAllEventScores(eventId);
  return criteria;
}

export async function recalculateApplicationScore(
  applicationId: string,
  db: DbClient = getPrisma(),
) {
  const app = await appRepo.findApplicationById(applicationId, db);
  if (!app) return null;

  const [settings, reviewWeightedScores, hasPrevRejected, githubCache] = await Promise.all([
    configRepo.getSelectionSettings(app.eventId, db),
    reviewRepo.listWeightedScoresForApplication(app.id, db),
    appRepo.hasPreviousRejectedApplication(app.email, app.eventId, app.event.year, db),
    app.githubUsername ? githubCacheRepo.findGithubCache(app.githubUsername, db) : null,
  ]);

  const breakdown = computeSelectionScoreBreakdown({
    reviewWeightedScores,
    githubStatus: app.githubUsername ? (githubCache?.status ?? 'none') : 'none',
    githubRawScore: githubCache?.status === 'ok' ? githubCache.computedScore : null,
    githubScoreWeight: settings.githubScoreWeight,
    studyYear: app.studyYear,
    priorityYearBonus: settings.priorityYearBonus,
    hasPreviousRejected: hasPrevRejected,
    previousRejectedBonus: settings.previousRejectedBonus,
  });

  await appRepo.updateApplication(
    app.id,
    {
      totalScore: breakdown.totalScore,
      selectionScoreBreakdown: breakdown as unknown as Prisma.InputJsonValue,
    },
    db,
  );

  return breakdown;
}

export async function recalculateAllEventScores(eventId: string) {
  const apps = await appRepo.listApplicationsByEvent(eventId, {});
  for (const app of apps) {
    await recalculateApplicationScore(app.id);
  }
}

/**
 * GitHub API'den profil verisi ceker; TTL suresi dolmamissa onbellegi kullanir.
 * Kesinti (timeout/429/5xx) durumunda varsa eski onbellegi korur, yoksa unavailable kaydeder (KT 15).
 */
export async function refreshApplicantGithubCache(
  actor: ActorContext | null,
  applicationId: string,
  options: { force?: boolean } = {},
) {
  const app = await appRepo.findApplicationById(applicationId);
  if (!app) {
    assertCan(actor, 'application:read', 'application', null);
    throw new NotFoundError('Başvuru bulunamadı.');
  }
  assertCan(actor, 'application:read', 'application', app.eventId);

  if (!app.githubUsername) {
    return { status: 'none' as const, profileData: {}, computedScore: 0, fromCache: true };
  }

  const now = new Date();
  const env = getEnv();
  const username = app.githubUsername.trim().toLowerCase();
  const cached = await githubCacheRepo.findGithubCache(username);

  if (!options.force && cached && cached.expiresAt > now) {
    await recalculateApplicationScore(app.id);
    return {
      status: cached.status,
      profileData: cached.profileData,
      computedScore: cached.computedScore,
      lastError: cached.lastError,
      fromCache: true,
    };
  }

  const fetched = await getGithubAdapter().fetchProfileSummary(username);
  const ttlMs = env.GITHUB_CACHE_TTL_HOURS * 60 * 60 * 1000;

  // API gecici olarak erisilemezse ama elde onceki basarili onbellek varsa onu koru (degrade)
  if (fetched.status === 'unavailable' && cached && cached.status === 'ok') {
    await githubCacheRepo.upsertGithubCache({
      username,
      status: 'ok',
      profileData: (cached.profileData ?? {}) as Record<string, unknown>,
      computedScore: cached.computedScore,
      lastError: fetched.lastError,
      fetchedAt: cached.fetchedAt,
      expiresAt: new Date(now.getTime() + 15 * 60 * 1000),
    });
    const breakdown = await recalculateApplicationScore(app.id);
    return {
      status: 'ok' as const,
      profileData: cached.profileData,
      computedScore: cached.computedScore,
      lastError: fetched.lastError,
      fromCache: true,
      degraded: true,
      breakdown,
    };
  }

  const expiresAt =
    fetched.status === 'unavailable'
      ? new Date(now.getTime() + 10 * 60 * 1000)
      : new Date(now.getTime() + ttlMs);

  const saved = await githubCacheRepo.upsertGithubCache({
    username,
    status: fetched.status,
    profileData: fetched.profileData,
    computedScore: fetched.computedScore,
    lastError: fetched.lastError,
    fetchedAt: now,
    expiresAt,
  });
  const breakdown = await recalculateApplicationScore(app.id);

  return {
    status: saved.status,
    profileData: saved.profileData,
    computedScore: saved.computedScore,
    lastError: saved.lastError,
    fromCache: false,
    degraded: saved.status === 'unavailable',
    breakdown,
  };
}

/**
 * Her organizator yalnizca KENDI puan/notunu yazar; digerlerinin bireysel puan/notu izoledir (KT 03).
 */
export async function upsertMyReview(
  actor: ActorContext | null,
  applicationId: string,
  input: UpsertReviewInput,
  meta: RequestMeta,
) {
  const app = await appRepo.findApplicationById(applicationId);
  if (!app) {
    assertCan(actor, 'application_review:write', 'application_review', null);
    throw new NotFoundError('Başvuru bulunamadı.');
  }

  assertCan(actor, 'application_review:write', 'application_review', app.eventId);

  const criteria = await configRepo.listSelectionCriteria(app.eventId);
  const weightedScore = computeWeightedCriterionScore(input.criterionScores, criteria);

  const prisma = getPrisma();
  const { review, breakdown } = await prisma.$transaction(async (tx) => {
    const saved = await reviewRepo.upsertApplicationReview(
      {
        applicationId: app.id,
        reviewerUserId: actor!.userId,
        criterionScores: input.criterionScores,
        weightedScore,
        privateNote: input.privateNote?.trim() || null,
      },
      tx,
    );

    if (app.status === 'submitted') {
      await appRepo.updateApplication(app.id, { status: 'under_review' }, tx);
    }

    const updatedBreakdown = await recalculateApplicationScore(app.id, tx);

    await recordAudit(
      {
        actorUserId: actor!.userId,
        action: 'application_review.saved',
        resourceType: 'application_review',
        resourceId: saved.id,
        eventId: app.eventId,
        outcome: 'success',
        ipAddress: meta.ipAddress,
        metadata: { applicationId: app.id },
      },
      tx,
    );

    return { review: saved, breakdown: updatedBreakdown };
  });

  return {
    review: {
      id: review.id,
      criterionScores: review.criterionScores,
      weightedScore: Number(review.weightedScore),
      privateNote: review.privateNote,
      updatedAt: review.updatedAt,
    },
    breakdown,
  };
}

export async function listEventApplicationsForOrganizer(
  actor: ActorContext | null,
  eventId: string,
  query: ListApplicationsQuery,
) {
  assertCan(actor, 'application:list', 'application', eventId);

  const evt = await eventRepo.findEventDetailById(eventId);
  if (!evt) throw new NotFoundError('Etkinlik bulunamadı.');

  const apps = await appRepo.listApplicationsByEvent(eventId, query);
  const appIds = apps.map((a) => a.id);
  const usernames = apps.map((a) => a.githubUsername).filter((u): u is string => Boolean(u));

  const [myReviews, githubCaches, occupiedProgrammer, occupiedDesigner] = await Promise.all([
    reviewRepo.listMyReviewsForApplications(appIds, actor!.userId),
    githubCacheRepo.findGithubCachesByUsernames(usernames),
    appRepo.countOccupiedSlots(eventId, 'programmer'),
    appRepo.countOccupiedSlots(eventId, 'designer'),
  ]);

  const myReviewByApp = new Map(myReviews.map((r) => [r.applicationId, r]));
  const githubByUsername = new Map(githubCaches.map((g) => [g.username, g]));

  return {
    quotas: {
      programmer: { limit: evt.programmerQuota, occupied: occupiedProgrammer },
      designer: { limit: evt.designerQuota, occupied: occupiedDesigner },
    },
    applications: apps.map((app) => {
      const own = myReviewByApp.get(app.id) ?? null;
      const gh = app.githubUsername
        ? (githubByUsername.get(app.githubUsername.toLowerCase()) ?? null)
        : null;

      return {
        id: app.id,
        email: app.email,
        fullName: app.fullName,
        studentNumber: app.studentNumber,
        department: app.department,
        studyYear: app.studyYear,
        roleTrack: app.roleTrack,
        githubUsername: app.githubUsername,
        githubSummary: gh
          ? {
              status: gh.status,
              computedScore: gh.computedScore,
              profileData: gh.profileData,
              lastError: gh.lastError,
              fetchedAt: gh.fetchedAt,
            }
          : null,
        motivation: app.motivation,
        experienceSummary: app.experienceSummary,
        hasTranscript: Boolean(app.transcriptFile),
        transcriptName: app.transcriptFile?.originalName ?? null,
        status: app.status,
        waitlistRank: app.waitlistRank,
        totalScore: app.totalScore !== null ? Number(app.totalScore) : null,
        selectionScoreBreakdown: app.selectionScoreBreakdown,
        reviewCount: app._count.reviews,
        // YALNIZCA bu organizatorun kendi puani ve notu dondurulur (KT 03)
        myReview: own
          ? {
              id: own.id,
              criterionScores: own.criterionScores,
              weightedScore: Number(own.weightedScore),
              privateNote: own.privateNote,
              updatedAt: own.updatedAt,
            }
          : null,
        invitedAt: app.invitedAt,
        decisionDeadlineAt: app.decisionDeadlineAt,
        respondedAt: app.respondedAt,
        createdAt: app.createdAt,
      };
    }),
  };
}

export async function getApplicationDetail(actor: ActorContext | null, applicationId: string) {
  const app = await appRepo.findApplicationById(applicationId);
  if (!app) {
    assertCan(actor, 'application:read', 'application', null);
    throw new NotFoundError('Başvuru bulunamadı.');
  }

  const isStaff = can(actor, 'application:list', 'application', app.eventId);
  if (!isStaff) {
    assertCan(actor, 'application:read', 'application', app.eventId, {
      ownerUserId: app.userId ?? undefined,
    });
    return {
      id: app.id,
      eventId: app.eventId,
      roleTrack: app.roleTrack,
      status: app.status,
      decisionDeadlineAt: app.decisionDeadlineAt,
      invitedAt: app.invitedAt,
      respondedAt: app.respondedAt,
    };
  }

  const [myReview, gh] = await Promise.all([
    reviewRepo.findReviewByPair(app.id, actor!.userId),
    app.githubUsername ? githubCacheRepo.findGithubCache(app.githubUsername) : null,
  ]);

  return {
    id: app.id,
    eventId: app.eventId,
    email: app.email,
    fullName: app.fullName,
    studentNumber: app.studentNumber,
    department: app.department,
    studyYear: app.studyYear,
    roleTrack: app.roleTrack,
    githubUsername: app.githubUsername,
    githubSummary: gh
      ? {
          status: gh.status,
          computedScore: gh.computedScore,
          profileData: gh.profileData,
          lastError: gh.lastError,
        }
      : null,
    motivation: app.motivation,
    experienceSummary: app.experienceSummary,
    hasTranscript: Boolean(app.transcriptFile),
    transcriptName: app.transcriptFile?.originalName ?? null,
    status: app.status,
    waitlistRank: app.waitlistRank,
    totalScore: app.totalScore !== null ? Number(app.totalScore) : null,
    selectionScoreBreakdown: app.selectionScoreBreakdown,
    // YALNIZCA bu organizatorun kendi puani ve notu (KT 03)
    myReview: myReview
      ? {
          id: myReview.id,
          criterionScores: myReview.criterionScores,
          weightedScore: Number(myReview.weightedScore),
          privateNote: myReview.privateNote,
          updatedAt: myReview.updatedAt,
        }
      : null,
    invitedAt: app.invitedAt,
    decisionDeadlineAt: app.decisionDeadlineAt,
    respondedAt: app.respondedAt,
  };
}
