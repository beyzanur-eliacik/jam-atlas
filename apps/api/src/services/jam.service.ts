import { jamRepository } from '../repositories/jam.repository.js';
import type {
  CreateHeartbeatInput,
  CreateTeamInput,
  CreateTeamInviteInput,
  CreativeInputUpsertInput,
  RespondTeamInviteInput,
} from '@jam-atlas/shared';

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
  upsertCreativeInput(eventId: string, userId: string, input: CreativeInputUpsertInput) {
    return jamRepository.upsertCreativeInput(eventId, userId, input);
  },

  listCreativeInputs(eventId: string) {
    return jamRepository.listCreativeInputs(eventId);
  },

  createTeam(eventId: string, userId: string, input: CreateTeamInput) {
    return jamRepository.createTeam(eventId, userId, input);
  },

  listTeams(eventId: string) {
    return jamRepository.listTeams(eventId);
  },

  async createInvite(teamId: string, inviterId: string, input: CreateTeamInviteInput) {
    const team = await jamRepository.findTeamById(teamId);
    if (!team) {
      throw Object.assign(new Error('Takım bulunamadı.'), { status: 404 });
    }
    const isMember = team.members.some((m: { userId: string }) => m.userId === inviterId);
    if (!isMember) {
      throw Object.assign(new Error('Sadece takım üyeleri davet gönderebilir.'), { status: 403 });
    }
    if (team.members.length >= team.maxMembers) {
      throw Object.assign(new Error('Takım maksimum üye sayısına ulaştı.'), { status: 400 });
    }
    return jamRepository.createInvite(teamId, inviterId, input);
  },

  listMyInvites(userId: string) {
    return jamRepository.listMyInvites(userId);
  },

  async respondInvite(inviteId: string, userId: string, input: RespondTeamInviteInput) {
    const invite = await jamRepository.findInviteById(inviteId);
    if (!invite) {
      throw Object.assign(new Error('Davet bulunamadı.'), { status: 404 });
    }
    if (invite.inviteeId !== userId) {
      throw Object.assign(new Error('Bu davet size ait değil.'), { status: 403 });
    }
    if (invite.status !== 'PENDING') {
      throw Object.assign(new Error('Davet zaten yanıtlanmış.'), { status: 400 });
    }
    if (input.action === 'DECLINE') {
      return jamRepository.declineInvite(inviteId);
    }
    if (invite.team.members.length >= invite.team.maxMembers) {
      throw Object.assign(new Error('Takım dolu olduğu için kabul edilemez.'), { status: 400 });
    }
    await jamRepository.acceptInvite(inviteId, invite.teamId, userId);
    return { status: 'ACCEPTED', teamId: invite.teamId };
  },

  async calculateCompatibilityForUser(eventId: string, userId: string) {
    const allInputs = await jamRepository.listCreativeInputs(eventId);
    const mine = allInputs.find((i: { userId: string }) => i.userId === userId);
    if (!mine) {
      return [];
    }
    const results = [];
    for (const other of allInputs) {
      if (other.userId === userId) continue;
      const { score, breakdown } = computeCompatibility(mine, other);
      const saved = await jamRepository.upsertCompatibilityScore(
        eventId,
        userId,
        other.userId,
        score,
        breakdown,
      );
      results.push(saved);
    }
    return jamRepository.listCompatibilityScores(eventId, userId);
  },

  listCompatibilityScores(eventId: string, userId: string) {
    return jamRepository.listCompatibilityScores(eventId, userId);
  },

  async createHeartbeat(teamId: string, authorId: string, input: CreateHeartbeatInput) {
    const team = await jamRepository.findTeamById(teamId);
    if (!team) {
      throw Object.assign(new Error('Takım bulunamadı.'), { status: 404 });
    }
    const isMember = team.members.some((m: { userId: string }) => m.userId === authorId);
    if (!isMember) {
      throw Object.assign(new Error('Sadece takım üyeleri kalp atışı gönderebilir.'), { status: 403 });
    }
    return jamRepository.createHeartbeat(teamId, authorId, input);
  },

  listHeartbeats(teamId: string) {
    return jamRepository.listHeartbeats(teamId);
  },
};