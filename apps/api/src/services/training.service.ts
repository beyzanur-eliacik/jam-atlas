import type { ActorContext } from '@jam-atlas/shared';
import { trainingRepository } from '../repositories/training.repository.js';
import { assertCan } from '../policies/policy.service.js';
import { NotFoundError } from '../lib/errors.js';

async function requireSession(sessionId: string) {
  const session = await trainingRepository.getSessionById(sessionId);
  if (!session) throw new NotFoundError('Eğitim oturumu bulunamadı.');
  return session;
}

export const trainingService = {
  createSession: (
    actor: ActorContext | null,
    eventId: string,
    input: {
      title: string;
      description?: string;
      startsAt: string;
      endsAt: string;
      plannedMinutes: number;
      location?: string;
      isAttendanceRequired: boolean;
      instructors: Array<{ userId: string; role: 'LEAD' | 'ASSISTANT' }>;
    },
  ) => {
    assertCan(actor, 'training_session:manage', 'training_session', eventId);
    return trainingRepository.createSession({
      eventId,
      ...input,
      startsAt: new Date(input.startsAt),
      endsAt: new Date(input.endsAt),
    });
  },

  listSessions: (actor: ActorContext | null, eventId: string) => {
    assertCan(actor, 'training_session:read', 'training_session', eventId);
    return trainingRepository.listSessionsByEvent(eventId);
  },

  getSessionDetail: async (actor: ActorContext | null, sessionId: string) => {
    const session = await requireSession(sessionId);
    assertCan(actor, 'training_session:read', 'training_session', session.eventId);
    return session;
  },

  updateActualMinutes: async (
    actor: ActorContext | null,
    sessionId: string,
    actualMinutes: number,
  ) => {
    const session = await requireSession(sessionId);
    assertCan(actor, 'training_session:manage', 'training_session', session.eventId);
    return trainingRepository.updateActualMinutes(sessionId, actualMinutes);
  },

  addMaterial: async (
    actor: ActorContext | null,
    sessionId: string,
    input: {
      type: 'NOTE' | 'SLIDE' | 'PDF' | 'CODE' | 'VIDEO' | 'LINK';
      title: string;
      url?: string;
      storedFileId?: string;
    },
  ) => {
    const session = await requireSession(sessionId);
    assertCan(actor, 'training_material:manage', 'training_material', session.eventId);
    return trainingRepository.addMaterial({ sessionId, uploadedById: actor!.userId, ...input });
  },

  askQuestion: async (actor: ActorContext | null, sessionId: string, question: string) => {
    const session = await requireSession(sessionId);
    assertCan(actor, 'training_qa:write', 'training_qa', session.eventId);
    return trainingRepository.addQuestion({ sessionId, authorId: actor!.userId, question });
  },

  answerQuestion: async (actor: ActorContext | null, questionId: string, answer: string) => {
    const q = await trainingRepository.findQuestionById(questionId);
    if (!q) throw new NotFoundError('Soru bulunamadı.');
    assertCan(actor, 'training_qa:answer', 'training_qa', q.session.eventId);
    return trainingRepository.answerQuestion(questionId, actor!.userId, answer);
  },

  submitEvaluation: async (
    actor: ActorContext | null,
    sessionId: string,
    rating: number,
    comment?: string,
  ) => {
    const session = await requireSession(sessionId);
    assertCan(actor, 'training_feedback:write', 'training_feedback', session.eventId);
    return trainingRepository.upsertEvaluation({
      sessionId,
      userId: actor!.userId,
      rating,
      comment,
    });
  },

  getEvaluationSummary: async (actor: ActorContext | null, sessionId: string) => {
    const session = await requireSession(sessionId);
    assertCan(actor, 'training_feedback:read_summary', 'training_feedback', session.eventId);
    return trainingRepository.getEvaluationSummary(sessionId);
  },
};
