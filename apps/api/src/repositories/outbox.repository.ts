import { getPrisma } from '../lib/prisma.js';
import type { DbClient } from './user.repository.js';

export async function createEmailOutbox(
  data: {
    recipientEmail: string;
    templateKey: string;
    subject: string;
    encryptedPayload: string;
  },
  db: DbClient = getPrisma(),
) {
  return db.emailOutbox.create({
    data: {
      recipientEmail: data.recipientEmail.toLowerCase(),
      templateKey: data.templateKey,
      subject: data.subject,
      encryptedPayload: data.encryptedPayload,
      status: 'pending',
    },
    select: { id: true },
  });
}
