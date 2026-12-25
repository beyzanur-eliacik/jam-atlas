import { trainingRepository } from '../repositories/training.repository.js';
import { AppError } from '../lib/errors.js';

export const trainingService = {
  createSession: (eventId: string, input: {
    title: string;
    description?: string;
    startsAt: string;
    endsAt: string;
    plannedMinutes: number;
    location?: string;
    isAttendanceRequired: boolean;
    instructors: Array<{ userId: string; role: 'LEAD' | 'ASSISTANT' }>;
  }) =>
    trainingRepository.createSession({
      eventId,
      ...input,
      startsAt: new Date(input.startsAt),
      endsAt: new Date(input.endsAt),
    }),

  listSessions: (eventId: string) => trainingRepository.listSessionsByEvent(eventId),

  getSessionDetail: async (sessionId: string) => {
    const session = await trainingRepository.getSessionById(sessionId);
    if (!session) throw new AppError({ statusCode: 404, code: 'NOT_FOUND', message: 'Eğitim oturumu bulunamadı' });
    return session;
  },

  updateActualMinutes: (sessionId: string, actualMinutes: number) =>
    trainingRepository.updateActualMinutes(sessionId, actualMinutes),

  addMaterial: (sessionId: string, uploadedById: string, input: {
    type: 'NOTE' | 'SLIDE' | 'PDF' | 'CODE' | 'VIDEO' | 'LINK';
    title: string;
    url?: string;
    storedFileId?: string;
  }) => trainingRepository.addMaterial({ sessionId, uploadedById, ...input }),

  askQuestion: (sessionId: string, authorId: string, question: string) =>
    trainingRepository.addQuestion({ sessionId, authorId, question }),

  answerQuestion: (questionId: string, answeredById: string, answer: string) =>
    trainingRepository.answerQuestion(questionId, answeredById, answer),

  submitEvaluation: (sessionId: string, userId: string, rating: number, comment?: string) =>
    trainingRepository.upsertEvaluation({ sessionId, userId, rating, comment }),

  getEvaluationSummary: (sessionId: string) => trainingRepository.getEvaluationSummary(sessionId),
};
