import type {
  ActorContext,
  AutoFormTeamsInput,
  CreateHeartbeatInput,
  CreateTeamInput,
  CreateTeamInviteInput,
  CreativeInputUpsertInput,
  RespondTeamInviteInput,
} from '@jam-atlas/shared';
import {
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../lib/errors.js';
import { getPrisma } from '../lib/prisma.js';
import { assertCan, can } from '../policies/policy.service.js';
import { jamRepository } from '../repositories/jam.repository.js';
import { recordAudit } from './audit.service.js';
import {
  assertHardTeamRules,
  calculateCompatibility,
  type CompatibilityWeights,
  type ParticipantProfile,
} from './jam-compatibility.js';

function computeCompatibility(
  a: { preferredRole: string; skills: string[] },
  b: { preferredRole: string; skills: string[] },
) {
  const roleScore = a.preferredRole.toLowerCase() !== b.preferredRole.toLowerCase() ? 45 : 15;
  const setA = new Set(a.skills.map((s) => s.toLowerCase()));
  const setB = new Set(b.skills.map((s) => s.toLowerCase()));
  let shared = 0;
  for (const s of setA) {
    if (setB.has(s)) shared++;
  }
  const unionSize = new Set([...setA, ...setB]).size || 1;
  const complementaryCount = unionSize - shared;
  const skillScore = Math.min(55, Math.round((complementaryCount / unionSize) * 40 + shared * 5));
  const total = Math.min(100, roleScore + skillScore);
  return {
    score: total,
    breakdown: {
      roleComplementarity: roleScore,
      skillComplementarity: skillScore,
      sharedSkills: shared,
      totalUniqueSkills: unionSize,
    },
  };
}

export const jamService = {
  upsertCreativeInput(
    actor: ActorContext | null,
    eventId: string,
    input: CreativeInputUpsertInput,
  ) {
    if (!actor) throw new UnauthorizedError('Oturum açmanız gerekiyor.');
    assertCan(actor, 'creative_input:write', 'creative_input', eventId, {
      ownerUserId: actor.userId,
    });
    return jamRepository.upsertCreativeInput(eventId, actor.userId, input);
  },

  async listCreativeInputs(actor: ActorContext | null, eventId: string) {
    if (!actor) throw new UnauthorizedError('Oturum açmanız gerekiyor.');
    if (can(actor, 'creative_input:list_event', 'creative_input', eventId)) {
      return jamRepository.listCreativeInputs(eventId);
    }
    assertCan(actor, 'creative_input:read_own', 'creative_input', eventId, {
      ownerUserId: actor.userId,
    });
    const own = await jamRepository.getCreativeInput(eventId, actor.userId);
    return own ? [own] : [];
  },

  createTeam(actor: ActorContext | null, eventId: string, input: CreateTeamInput) {
    if (!actor) throw new UnauthorizedError('Oturum açmanız gerekiyor.');
    assertCan(actor, 'team:create', 'team', eventId);
    return jamRepository.createTeam(eventId, actor.userId, input);
  },

  listTeams(actor: ActorContext | null, eventId: string) {
    assertCan(actor, 'team:read', 'team', eventId);
    return jamRepository.listTeams(eventId);
  },

  async createInvite(actor: ActorContext | null, teamId: string, input: CreateTeamInviteInput) {
    if (!actor) throw new UnauthorizedError('Oturum açmanız gerekiyor.');
    const team = await jamRepository.findTeamById(teamId);
    if (!team) {
      throw new NotFoundError('Takım bulunamadı.');
    }
    assertCan(actor, 'team:invite', 'team', team.eventId);
    const isMember = team.members.some((m: { userId: string }) => m.userId === actor.userId);
    if (!isMember) {
      throw new ForbiddenError('Sadece takım üyeleri davet gönderebilir.');
    }
    if (team.members.length >= team.maxMembers) {
      throw new ValidationError('Takım maksimum üye sayısına ulaştı.');
    }
    return jamRepository.createInvite(teamId, actor.userId, input);
  },

  listMyInvites(actor: ActorContext | null) {
    if (!actor) throw new UnauthorizedError('Oturum açmanız gerekiyor.');
    return jamRepository.listMyInvites(actor.userId);
  },

  async respondInvite(actor: ActorContext | null, inviteId: string, input: RespondTeamInviteInput) {
    if (!actor) throw new UnauthorizedError('Oturum açmanız gerekiyor.');
    const invite = await jamRepository.findInviteById(inviteId);
    if (!invite) {
      throw new NotFoundError('Davet bulunamadı.');
    }
    assertCan(actor, 'team:invite', 'team', invite.team.eventId);
    if (invite.inviteeId !== actor.userId) {
      throw new ForbiddenError('Bu davet size ait değil.');
    }
    if (invite.status !== 'PENDING') {
      throw new ValidationError('Davet zaten yanıtlanmış.');
    }
    if (input.action === 'DECLINE') {
      return jamRepository.declineInvite(inviteId);
    }
    if (invite.team.members.length >= invite.team.maxMembers) {
      throw new ValidationError('Takım dolu olduğu için kabul edilemez.');
    }
    await jamRepository.acceptInvite(inviteId, invite.teamId, actor.userId);
    return { status: 'ACCEPTED', teamId: invite.teamId };
  },

  async calculateCompatibilityForUser(actor: ActorContext | null, eventId: string) {
    if (!actor) throw new UnauthorizedError('Oturum açmanız gerekiyor.');
    assertCan(actor, 'team:read', 'team', eventId);
    const allInputs = await jamRepository.listCreativeInputs(eventId);
    const mine = allInputs.find((i: { userId: string }) => i.userId === actor.userId);
    if (!mine) {
      return [];
    }
    for (const other of allInputs) {
      if (other.userId === actor.userId) continue;
      const { score, breakdown } = computeCompatibility(mine, other);
      await jamRepository.upsertCompatibilityScore(
        eventId,
        actor.userId,
        other.userId,
        score,
        breakdown,
      );
    }
    return jamRepository.listCompatibilityScores(eventId, actor.userId);
  },

  listCompatibilityScores(actor: ActorContext | null, eventId: string) {
    if (!actor) throw new UnauthorizedError('Oturum açmanız gerekiyor.');
    assertCan(actor, 'team:read', 'team', eventId);
    return jamRepository.listCompatibilityScores(eventId, actor.userId);
  },

  async createHeartbeat(actor: ActorContext | null, teamId: string, input: CreateHeartbeatInput) {
    if (!actor) throw new UnauthorizedError('Oturum açmanız gerekiyor.');
    const team = await jamRepository.findTeamById(teamId);
    if (!team) {
      throw new NotFoundError('Takım bulunamadı.');
    }
    assertCan(actor, 'heartbeat:write', 'heartbeat', team.eventId);
    const isMember = team.members.some((m: { userId: string }) => m.userId === actor.userId);
    if (!isMember) {
      throw new ForbiddenError('Sadece takım üyeleri kalp atışı gönderebilir.');
    }
    return jamRepository.createHeartbeat(teamId, actor.userId, input);
  },

  async listHeartbeats(actor: ActorContext | null, teamId: string) {
    if (!actor) throw new UnauthorizedError('Oturum açmanız gerekiyor.');
    const team = await jamRepository.findTeamById(teamId);
    if (!team) {
      throw new NotFoundError('Takım bulunamadı.');
    }
    if (can(actor, 'heartbeat:read_event', 'heartbeat', team.eventId)) {
      return jamRepository.listHeartbeats(teamId);
    }
    assertCan(actor, 'heartbeat:read_own_team', 'heartbeat', team.eventId);
    const isMember = team.members.some((m: { userId: string }) => m.userId === actor.userId);
    if (!isMember) {
      throw new ForbiddenError('Takımlar diğer takımların kalp atışını göremez.');
    }
    return jamRepository.listHeartbeats(teamId);
  },

  async leaveOrRemoveMember(actor: ActorContext | null, teamId: string, targetUserId: string) {
    if (!actor) throw new UnauthorizedError('Oturum açmanız gerekiyor.');
    const team = await jamRepository.findTeamById(teamId);
    if (!team) {
      throw new NotFoundError('Takım bulunamadı.');
    }
    assertCan(actor, 'team:leave', 'team', team.eventId);

    const canManageEvent = can(actor, 'jam_config:manage', 'jam_config', team.eventId);
    if (!canManageEvent && actor.userId !== targetUserId) {
      throw new ForbiddenError('Yalnızca kendi takım üyeliğinizi sonlandırabilirsiniz.');
    }

    const res = await jamRepository.removeTeamMember(teamId, targetUserId);
    if (res.count === 0) {
      throw new NotFoundError('Takım üyeliği bulunamadı.');
    }

    await recordAudit({
      actorUserId: actor.userId,
      action: 'team.member_removed',
      resourceType: 'team',
      resourceId: teamId,
      eventId: team.eventId,
      outcome: 'success',
      metadata: { targetUserId },
    });

    return { ok: true, teamId, removedUserId: targetUserId };
  },

  async autoFormTeams(
    actor: ActorContext | null,
    eventId: string,
    input: AutoFormTeamsInput,
    confirm: boolean,
  ) {
    assertCan(actor, 'team:create', 'team', eventId);
    assertCan(actor, 'jam_config:manage', 'jam_config', eventId);

    const prisma = getPrisma();
    const [inputs, rawCfg] = await Promise.all([
      jamRepository.listCreativeInputs(eventId),
      prisma.jamConfig.findUnique({ where: { eventId } }),
    ]);

    const participants: ParticipantProfile[] = inputs.map((item) => ({
      userId: item.userId,
      preferredRole: item.preferredRole,
      skills: item.skills,
      colors: item.colors,
      concepts: item.concepts,
      oneLiner: item.oneLiner,
    }));

    try {
      assertHardTeamRules(participants, input.teamCount, input.minDesignersPerTeam);
    } catch (err) {
      throw new ValidationError(
        err instanceof Error ? err.message : 'Sert takım kuralı ihlal edildi.',
      );
    }

    if (participants.length < input.teamCount) {
      throw new ValidationError('Takım sayısı için yeterli yaratıcı girdi bulunmuyor.');
    }

    const weights: CompatibilityWeights = {
      randomSeed: rawCfg?.randomSeed ?? 42,
      weightTechOverlap: rawCfg?.weightTechOverlap ?? 1.0,
      enableTechOverlap: rawCfg?.enableTechOverlap ?? true,
      weightSkillBalance: rawCfg?.weightSkillBalance ?? 1.0,
      enableSkillBalance: rawCfg?.enableSkillBalance ?? true,
      weightColorHarmony: rawCfg?.weightColorHarmony ?? 0.8,
      enableColorHarmony: rawCfg?.enableColorHarmony ?? true,
      weightConceptMatch: rawCfg?.weightConceptMatch ?? 0.8,
      enableConceptMatch: rawCfg?.enableConceptMatch ?? true,
      weightDiversity: rawCfg?.weightDiversity ?? 1.0,
      enableDiversity: rawCfg?.enableDiversity ?? true,
      weightNewAcquaintance: rawCfg?.weightNewAcquaintance ?? 1.2,
      enableNewAcquaintance: rawCfg?.enableNewAcquaintance ?? true,
    };

    const isDesigner = (p: ParticipantProfile) =>
      p.preferredRole.toLowerCase().includes('tasar') ||
      p.preferredRole.toLowerCase().includes('design');

    const designers = participants.filter(isDesigner);
    const others = participants.filter((p) => !isDesigner(p));

    const buckets: Array<{ name: string; slug: string; members: ParticipantProfile[] }> = [];
    for (let i = 0; i < input.teamCount; i += 1) {
      buckets.push({
        name: `Keşif Ekibi ${i + 1}`,
        slug: `kesif-ekibi-${i + 1}-${Date.now().toString(36)}`,
        members: [],
      });
    }

    // Sert kural: her takıma önce minimum tasarımcı atanır
    let dIdx = 0;
    for (let round = 0; round < input.minDesignersPerTeam; round += 1) {
      for (const bucket of buckets) {
        const candidate = designers[dIdx];
        if (!candidate) break;
        bucket.members.push(candidate);
        dIdx += 1;
      }
    }

    const remaining = [...designers.slice(dIdx), ...others];
    for (const candidate of remaining) {
      let bestBucket: (typeof buckets)[number] | null = null;
      let bestScore = -1;
      for (const bucket of buckets) {
        if (bucket.members.length >= input.maxMembersPerTeam) continue;
        if (bucket.members.length === 0) {
          bestBucket = bucket;
          bestScore = Number.MAX_SAFE_INTEGER;
          break;
        }
        const avg =
          bucket.members.reduce(
            (sum, m) => sum + calculateCompatibility(m, candidate, weights).totalScore,
            0,
          ) / bucket.members.length;
        if (avg > bestScore) {
          bestScore = avg;
          bestBucket = bucket;
        }
      }
      if (bestBucket) {
        bestBucket.members.push(candidate);
      }
    }

    const preview = buckets.map((b) => {
      let pairSum = 0;
      let pairs = 0;
      for (let i = 0; i < b.members.length; i += 1) {
        for (let j = i + 1; j < b.members.length; j += 1) {
          pairSum += calculateCompatibility(b.members[i]!, b.members[j]!, weights).totalScore;
          pairs += 1;
        }
      }
      return {
        name: b.name,
        slug: b.slug,
        memberUserIds: b.members.map((m) => m.userId),
        designerCount: b.members.filter(isDesigner).length,
        averageCompatibilityScore: pairs > 0 ? Number((pairSum / pairs).toFixed(2)) : 100,
      };
    });

    if (!confirm) {
      return { mode: 'preview' as const, teams: preview };
    }

    const created = [];
    for (const item of preview) {
      const team = await jamRepository.createFormedTeam(
        eventId,
        { name: item.name, slug: item.slug, maxMembers: input.maxMembersPerTeam },
        item.memberUserIds,
      );
      if (team) created.push(team);
    }

    return { mode: 'confirmed' as const, teams: created };
  },
};
