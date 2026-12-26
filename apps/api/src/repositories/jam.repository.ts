import type { Prisma } from '@prisma/client';
import { getPrisma } from '../lib/prisma.js';
import type {
  CreateHeartbeatInput,
  CreateTeamInput,
  CreateTeamInviteInput,
  CreativeInputUpsertInput,
} from '@jam-atlas/shared';

export const jamRepository = {
  // Creative Inputs
  upsertCreativeInput(eventId: string, userId: string, data: CreativeInputUpsertInput) {
    return getPrisma().creativeInput.upsert({
      where: { eventId_userId: { eventId, userId } },
      create: { eventId, userId, ...data },
      update: { ...data },
    });
  },

  listCreativeInputs(eventId: string) {
    return getPrisma().creativeInput.findMany({
      where: { eventId },
      include: { user: { select: { id: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
  },

  getCreativeInput(eventId: string, userId: string) {
    return getPrisma().creativeInput.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });
  },

  // Teams
  createTeam(eventId: string, leaderUserId: string, data: CreateTeamInput) {
    return getPrisma().team.create({
      data: {
        eventId,
        name: data.name,
        slug: data.slug,
        description: data.description,
        maxMembers: data.maxMembers,
        tableNumber: data.tableNumber,
        members: {
          create: {
            userId: leaderUserId,
            role: 'LEADER',
          },
        },
      },
      include: { members: { include: { user: { select: { id: true, email: true } } } } },
    });
  },

  listTeams(eventId: string) {
    return getPrisma().team.findMany({
      where: { eventId },
      include: {
        members: { include: { user: { select: { id: true, email: true } } } },
        _count: { select: { heartbeats: true, invites: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  findTeamById(teamId: string) {
    return getPrisma().team.findUnique({
      where: { id: teamId },
      include: { members: true },
    });
  },

  // Invites
  createInvite(teamId: string, inviterId: string, data: CreateTeamInviteInput) {
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
    return getPrisma().teamInvite.upsert({
      where: { teamId_inviteeId: { teamId, inviteeId: data.inviteeId } },
      create: {
        teamId,
        inviterId,
        inviteeId: data.inviteeId,
        message: data.message,
        status: 'PENDING',
        expiresAt,
      },
      update: {
        inviterId,
        message: data.message,
        status: 'PENDING',
        expiresAt,
      },
    });
  },

  listMyInvites(userId: string) {
    return getPrisma().teamInvite.findMany({
      where: { inviteeId: userId, status: 'PENDING' },
      include: {
        team: { select: { id: true, name: true, slug: true, eventId: true } },
        inviter: { select: { id: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  findInviteById(inviteId: string) {
    return getPrisma().teamInvite.findUnique({
      where: { id: inviteId },
      include: { team: { include: { members: true } } },
    });
  },

  async acceptInvite(inviteId: string, teamId: string, userId: string) {
    return getPrisma().$transaction([
      getPrisma().teamInvite.update({
        where: { id: inviteId },
        data: { status: 'ACCEPTED' },
      }),
      getPrisma().teamMember.create({
        data: { teamId, userId, role: 'MEMBER' },
      }),
    ]);
  },

  declineInvite(inviteId: string) {
    return getPrisma().teamInvite.update({
      where: { id: inviteId },
      data: { status: 'DECLINED' },
    });
  },

  // Compatibility Scores
  upsertCompatibilityScore(
    eventId: string,
    userAId: string,
    userBId: string,
    score: number,
    breakdown: Prisma.InputJsonValue,
  ) {
    const [a, b] = userAId < userBId ? [userAId, userBId] : [userBId, userAId];
    return getPrisma().teamCompatibilityScore.upsert({
      where: { eventId_userAId_userBId: { eventId, userAId: a, userBId: b } },
      create: { eventId, userAId: a, userBId: b, score, breakdown },
      update: { score, breakdown, calculatedAt: new Date() },
    });
  },

  listCompatibilityScores(eventId: string, userId: string) {
    return getPrisma().teamCompatibilityScore.findMany({
      where: {
        eventId,
        OR: [{ userAId: userId }, { userBId: userId }],
      },
      include: {
        userA: { select: { id: true, email: true } },
        userB: { select: { id: true, email: true } },
      },
      orderBy: { score: 'desc' },
    });
  },

  // Heartbeats
  createHeartbeat(teamId: string, authorId: string, data: CreateHeartbeatInput) {
    return getPrisma().teamHeartbeat.create({
      data: {
        teamId,
        authorId,
        mood: data.mood,
        summary: data.summary,
        blockers: data.blockers,
      },
      include: { author: { select: { id: true, email: true } } },
    });
  },

  listHeartbeats(teamId: string) {
    return getPrisma().teamHeartbeat.findMany({
      where: { teamId },
      include: { author: { select: { id: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  },

  removeTeamMember(teamId: string, userId: string) {
    return getPrisma().teamMember.deleteMany({
      where: { teamId, userId },
    });
  },

  async createFormedTeam(
    eventId: string,
    teamInput: { name: string; slug: string; maxMembers: number },
    memberUserIds: string[],
  ) {
    const [leaderId, ...restIds] = memberUserIds;
    if (!leaderId) return null;
    return getPrisma().team.create({
      data: {
        eventId,
        name: teamInput.name,
        slug: teamInput.slug,
        maxMembers: teamInput.maxMembers,
        status: 'FORMING',
        members: {
          create: [
            { userId: leaderId, role: 'LEADER' },
            ...restIds.map((uid) => ({ userId: uid, role: 'MEMBER' as const })),
          ],
        },
      },
      include: { members: { include: { user: { select: { id: true, email: true } } } } },
    });
  },
};
