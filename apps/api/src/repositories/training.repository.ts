import { getPrisma } from '../lib/prisma.js';

export const trainingRepository = {
  createSession: (data: {
    eventId: string;
    title: string;
    description?: string;
    startsAt: Date;
    endsAt: Date;
    plannedMinutes: number;
    location?: string;
    isAttendanceRequired: boolean;
    instructors: Array<{ userId: string; role: 'LEAD' | 'ASSISTANT' }>;
  }) =>
    getPrisma().trainingSession.create({
      data: {
        eventId: data.eventId,
        title: data.title,
        description: data.description,
        startsAt: data.startsAt,
        endsAt: data.endsAt,
        plannedMinutes: data.plannedMinutes,
        location: data.location,
        isAttendanceRequired: data.isAttendanceRequired,
        instructors: {
          create: data.instructors.map((i) => ({ userId: i.userId, role: i.role })),
        },
      },
      include: { instructors: true },
    }),

  listSessionsByEvent: (eventId: string) =>
    getPrisma().trainingSession.findMany({
      where: { eventId },
      orderBy: { startsAt: 'asc' },
      include: {
        instructors: true,
        _count: { select: { materials: true, questions: true, evaluations: true } },
      },
    }),

  getSessionById: (sessionId: string) =>
    getPrisma().trainingSession.findUnique({
      where: { id: sessionId },
      include: {
        instructors: true,
        materials: { orderBy: { createdAt: 'desc' } },
        questions: { orderBy: { createdAt: 'desc' } },
      },
    }),

  updateActualMinutes: (sessionId: string, actualMinutes: number) =>
    getPrisma().trainingSession.update({
      where: { id: sessionId },
      data: { actualMinutes },
    }),

  addMaterial: (data: {
    sessionId: string;
    uploadedById: string;
    type: 'NOTE' | 'SLIDE' | 'PDF' | 'CODE' | 'VIDEO' | 'LINK';
    title: string;
    url?: string;
    storedFileId?: string;
  }) => getPrisma().sessionMaterial.create({ data }),

  addQuestion: (data: { sessionId: string; authorId: string; question: string }) =>
    getPrisma().sessionQuestion.create({ data }),

  findQuestionById: (questionId: string) =>
    getPrisma().sessionQuestion.findUnique({
      where: { id: questionId },
      include: { session: { select: { id: true, eventId: true } } },
    }),

  answerQuestion: (questionId: string, answeredById: string, answer: string) =>
    getPrisma().sessionQuestion.update({
      where: { id: questionId },
      data: { answer, answeredById, answeredAt: new Date() },
    }),

  upsertEvaluation: (data: {
    sessionId: string;
    userId: string;
    rating: number;
    comment?: string;
  }) =>
    getPrisma().sessionEvaluation.upsert({
      where: { sessionId_userId: { sessionId: data.sessionId, userId: data.userId } },
      create: data,
      update: { rating: data.rating, comment: data.comment },
    }),

  getEvaluationSummary: (sessionId: string) =>
    getPrisma().sessionEvaluation.aggregate({
      where: { sessionId },
      _avg: { rating: true },
      _count: { _all: true },
    }),
};
