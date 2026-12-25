import type {
  ActorContext,
  CloneEventInput,
  CreateEventInput,
  UpdateEventInput,
  UpsertFaqInput,
  UpsertScheduleItemInput,
} from '@jam-atlas/shared';
import { Prisma } from '@prisma/client';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../lib/errors.js';
import { computeEventStage } from '../lib/event-stage.js';
import { getPrisma } from '../lib/prisma.js';
import { assertCan, can } from '../policies/policy.service.js';
import * as eventRepo from '../repositories/event.repository.js';
import * as themeRepo from '../repositories/theme.repository.js';
import { recordAudit } from './audit.service.js';
import type { RequestMeta } from './auth.service.js';

function toNullableDate(value: string | null | undefined): Date | null | undefined {
  if (value === undefined) return undefined;
  return value === null ? null : new Date(value);
}

export async function listPublicEvents(actor: ActorContext | null, year?: number) {
  const isGlobalAdmin =
    actor?.roles.some((r) => r.roleCode === 'system_admin' && r.eventId === null) ?? false;
  const rows = await eventRepo.listPublicEvents({ year, includeAll: isGlobalAdmin });

  return rows.map((evt) => {
    const stageInfo = computeEventStage(evt);
    return {
      ...evt,
      computedStage: stageInfo.currentStage,
      countdown: stageInfo.countdown,
    };
  });
}

export async function getEventDetailBySlug(
  actor: ActorContext | null,
  slug: string,
  options: { preview?: boolean } = {},
) {
  const evt = await eventRepo.findEventDetailBySlug(slug);
  if (!evt) {
    throw new NotFoundError('Etkinlik bulunamadı.');
  }

  const canManage = can(actor, 'event:manage', 'event', evt.id);
  const canReadPrivate = can(actor, 'event:read', 'event', evt.id);

  if (evt.status === 'draft' && !canManage) {
    throw new NotFoundError('Etkinlik henüz yayımlanmamış.');
  }
  if (evt.visibility === 'private' && !canReadPrivate && !canManage) {
    throw new ForbiddenError('Bu etkinliği görüntüleme yetkiniz yok.');
  }

  // On izleme modu yalnizca etkinligi yonetebilen organizator/admin icin aktif temayi gecici olarak en son snapshot ile degistirir
  const latestSnapshot = evt.themeSnapshots[0] ?? null;
  const previewSnapshot =
    options.preview && canManage && latestSnapshot ? latestSnapshot : evt.activeThemeSnapshot;

  const faqs = canManage ? evt.faqs : evt.faqs.filter((f) => f.isVisible);
  const scheduleItems = canManage
    ? evt.scheduleItems
    : evt.scheduleItems.filter((s) => s.isVisible);
  const stageInfo = computeEventStage(evt);

  return {
    id: evt.id,
    slug: evt.slug,
    title: evt.title,
    year: evt.year,
    status: evt.status,
    visibility: evt.visibility,
    description: evt.description,
    location: evt.location,
    contactEmail: evt.contactEmail,
    rulesMarkdown: evt.rulesMarkdown,
    programmerQuota: evt.programmerQuota,
    designerQuota: evt.designerQuota,
    applicationStartsAt: evt.applicationStartsAt,
    applicationEndsAt: evt.applicationEndsAt,
    trainingStartsAt: evt.trainingStartsAt,
    trainingEndsAt: evt.trainingEndsAt,
    jamStartsAt: evt.jamStartsAt,
    jamEndsAt: evt.jamEndsAt,
    resultsAt: evt.resultsAt,
    config: evt.config,
    activeThemeSnapshot: previewSnapshot,
    isPreviewMode: Boolean(options.preview && canManage),
    faqs,
    scheduleItems,
    computedStage: stageInfo.currentStage,
    countdown: stageInfo.countdown,
  };
}

export async function createEvent(
  actor: ActorContext | null,
  input: CreateEventInput,
  meta: RequestMeta,
) {
  assertCan(actor, 'event:create', 'event', null);

  const prisma = getPrisma();
  try {
    const created = await prisma.$transaction(async (tx) => {
      const evt = await eventRepo.createEvent(
        {
          slug: input.slug,
          title: input.title,
          year: input.year,
          status: 'draft',
          visibility: input.visibility,
          description: input.description ?? null,
          location: input.location ?? null,
          contactEmail: input.contactEmail ?? null,
          rulesMarkdown: input.rulesMarkdown ?? null,
          programmerQuota: input.programmerQuota,
          designerQuota: input.designerQuota,
          applicationStartsAt: toNullableDate(input.applicationStartsAt) ?? null,
          applicationEndsAt: toNullableDate(input.applicationEndsAt) ?? null,
          trainingStartsAt: toNullableDate(input.trainingStartsAt) ?? null,
          trainingEndsAt: toNullableDate(input.trainingEndsAt) ?? null,
          jamStartsAt: toNullableDate(input.jamStartsAt) ?? null,
          jamEndsAt: toNullableDate(input.jamEndsAt) ?? null,
          resultsAt: toNullableDate(input.resultsAt) ?? null,
          config: (input.config ?? {}) as Prisma.InputJsonValue,
        },
        tx,
      );

      // Varsayilan Harita Masasi tema snapshot'i olustur
      const snapshot = await themeRepo.createThemeSnapshot(
        {
          eventId: evt.id,
          version: 1,
          primaryColor: '#125e8a',
          accentColor: '#c8521a',
          surfaceColor: '#fffdf8',
          canvasColor: '#f6f1e6',
          fontDisplay: 'Fraunces',
          fontSans: 'IBM Plex Sans',
          layoutVariant: 'atlas_classic',
          createdBy: actor!.userId,
        },
        tx,
      );

      const updated = await eventRepo.updateEventById(
        evt.id,
        { activeThemeSnapshot: { connect: { id: snapshot.id } } },
        tx,
      );

      await recordAudit(
        {
          actorUserId: actor!.userId,
          action: 'event.created',
          resourceType: 'event',
          resourceId: evt.id,
          eventId: evt.id,
          outcome: 'success',
          ipAddress: meta.ipAddress,
          metadata: { slug: evt.slug, year: evt.year },
        },
        tx,
      );

      return updated;
    });

    return created;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new ConflictError('Bu slug ile kayıtlı başka bir etkinlik zaten var.');
    }
    throw err;
  }
}

export async function updateEvent(
  actor: ActorContext | null,
  eventId: string,
  input: UpdateEventInput,
  meta: RequestMeta,
) {
  assertCan(actor, 'event:manage', 'event', eventId);

  const existing = await eventRepo.findEventDetailById(eventId);
  if (!existing) {
    throw new NotFoundError('Etkinlik bulunamadı.');
  }

  try {
    const updated = await eventRepo.updateEventById(eventId, {
      ...(input.slug !== undefined ? { slug: input.slug } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.year !== undefined ? { year: input.year } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.visibility !== undefined ? { visibility: input.visibility } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.location !== undefined ? { location: input.location } : {}),
      ...(input.contactEmail !== undefined ? { contactEmail: input.contactEmail } : {}),
      ...(input.rulesMarkdown !== undefined ? { rulesMarkdown: input.rulesMarkdown } : {}),
      ...(input.programmerQuota !== undefined ? { programmerQuota: input.programmerQuota } : {}),
      ...(input.designerQuota !== undefined ? { designerQuota: input.designerQuota } : {}),
      ...(input.applicationStartsAt !== undefined
        ? { applicationStartsAt: toNullableDate(input.applicationStartsAt) ?? null }
        : {}),
      ...(input.applicationEndsAt !== undefined
        ? { applicationEndsAt: toNullableDate(input.applicationEndsAt) ?? null }
        : {}),
      ...(input.trainingStartsAt !== undefined
        ? { trainingStartsAt: toNullableDate(input.trainingStartsAt) ?? null }
        : {}),
      ...(input.trainingEndsAt !== undefined
        ? { trainingEndsAt: toNullableDate(input.trainingEndsAt) ?? null }
        : {}),
      ...(input.jamStartsAt !== undefined
        ? { jamStartsAt: toNullableDate(input.jamStartsAt) ?? null }
        : {}),
      ...(input.jamEndsAt !== undefined
        ? { jamEndsAt: toNullableDate(input.jamEndsAt) ?? null }
        : {}),
      ...(input.resultsAt !== undefined
        ? { resultsAt: toNullableDate(input.resultsAt) ?? null }
        : {}),
      ...(input.config !== undefined ? { config: input.config as Prisma.InputJsonValue } : {}),
    });

    await recordAudit({
      actorUserId: actor!.userId,
      action: 'event.updated',
      resourceType: 'event',
      resourceId: eventId,
      eventId,
      outcome: 'success',
      ipAddress: meta.ipAddress,
      metadata: { status: updated.status },
    });

    return updated;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new ConflictError('Bu slug ile kayıtlı başka bir etkinlik zaten var.');
    }
    throw err;
  }
}

export async function cloneEventFromPrevious(
  actor: ActorContext | null,
  sourceEventId: string,
  input: CloneEventInput,
  meta: RequestMeta,
) {
  assertCan(actor, 'event:clone', 'event', sourceEventId);

  const source = await eventRepo.findEventDetailById(sourceEventId);
  if (!source) {
    throw new NotFoundError('Kopyalanacak kaynak etkinlik bulunamadı.');
  }

  const prisma = getPrisma();
  try {
    return await prisma.$transaction(async (tx) => {
      const cloned = await eventRepo.createEvent(
        {
          slug: input.slug,
          title: input.title,
          year: input.year,
          status: 'draft',
          visibility: source.visibility,
          description: source.description,
          location: source.location,
          contactEmail: source.contactEmail,
          rulesMarkdown: source.rulesMarkdown,
          programmerQuota: source.programmerQuota,
          designerQuota: source.designerQuota,
          config: source.config as Prisma.InputJsonValue,
        },
        tx,
      );

      // Kaynak etkinligin aktif temasini bagimsiz yeni snapshot olarak kopyala
      const srcTheme = source.activeThemeSnapshot;
      const snapshot = await themeRepo.createThemeSnapshot(
        {
          eventId: cloned.id,
          version: 1,
          primaryColor: srcTheme?.primaryColor ?? '#125e8a',
          accentColor: srcTheme?.accentColor ?? '#c8521a',
          surfaceColor: srcTheme?.surfaceColor ?? '#fffdf8',
          canvasColor: srcTheme?.canvasColor ?? '#f6f1e6',
          fontDisplay: srcTheme?.fontDisplay ?? 'Fraunces',
          fontSans: srcTheme?.fontSans ?? 'IBM Plex Sans',
          layoutVariant: srcTheme?.layoutVariant ?? 'atlas_classic',
          logoUrl: srcTheme?.logoUrl ?? null,
          coverUrl: srcTheme?.coverUrl ?? null,
          backgroundUrl: srcTheme?.backgroundUrl ?? null,
          sectionsConfig: (srcTheme?.sectionsConfig ?? {}) as Prisma.InputJsonValue,
          createdBy: actor!.userId,
        },
        tx,
      );

      for (const faq of source.faqs) {
        await eventRepo.createEventFaq(
          {
            eventId: cloned.id,
            question: faq.question,
            answer: faq.answer,
            sortOrder: faq.sortOrder,
            isVisible: faq.isVisible,
          },
          tx,
        );
      }

      // Eger kaynakta organizator rolunden kopyalaniyorsa kopyalayan kisiye yeni etkinlikte organizator rolu ver
      const isGlobalAdmin = actor!.roles.some(
        (r) => r.roleCode === 'system_admin' && r.eventId === null,
      );
      if (!isGlobalAdmin) {
        await tx.roleAssignment.create({
          data: {
            userId: actor!.userId,
            roleCode: 'organizer',
            eventId: cloned.id,
            assignedBy: actor!.userId,
          },
        });
      }

      const finalCloned = await eventRepo.updateEventById(
        cloned.id,
        { activeThemeSnapshot: { connect: { id: snapshot.id } } },
        tx,
      );

      await recordAudit(
        {
          actorUserId: actor!.userId,
          action: 'event.cloned',
          resourceType: 'event',
          resourceId: cloned.id,
          eventId: cloned.id,
          outcome: 'success',
          ipAddress: meta.ipAddress,
          metadata: { sourceEventId, slug: cloned.slug },
        },
        tx,
      );

      return finalCloned;
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new ConflictError('Bu slug ile kayıtlı başka bir etkinlik zaten var.');
    }
    throw err;
  }
}

export async function addEventFaq(
  actor: ActorContext | null,
  eventId: string,
  input: UpsertFaqInput,
) {
  assertCan(actor, 'event:manage', 'event', eventId);
  return eventRepo.createEventFaq({ eventId, ...input });
}

export async function removeEventFaq(actor: ActorContext | null, eventId: string, faqId: string) {
  assertCan(actor, 'event:manage', 'event', eventId);
  const faq = await eventRepo.findFaqById(faqId);
  if (!faq || faq.eventId !== eventId) {
    throw new NotFoundError('SSS kaydı bulunamadı.');
  }
  await eventRepo.deleteFaqById(faqId);
}

export async function addScheduleItem(
  actor: ActorContext | null,
  eventId: string,
  input: UpsertScheduleItemInput,
) {
  assertCan(actor, 'event:manage', 'event', eventId);
  const startsAt = new Date(input.startsAt);
  const endsAt = new Date(input.endsAt);
  if (endsAt < startsAt) {
    throw new ValidationError('Bitiş tarihi başlangıç tarihinden önce olamaz.');
  }
  return eventRepo.createScheduleItem({
    eventId,
    stage: input.stage,
    title: input.title,
    description: input.description ?? null,
    startsAt,
    endsAt,
    isVisible: input.isVisible,
  });
}

export async function removeScheduleItem(
  actor: ActorContext | null,
  eventId: string,
  itemId: string,
) {
  assertCan(actor, 'event:manage', 'event', eventId);
  const item = await eventRepo.findScheduleItemById(itemId);
  if (!item || item.eventId !== eventId) {
    throw new NotFoundError('Takvim öğesi bulunamadı.');
  }
  await eventRepo.deleteScheduleItemById(itemId);
}
