import type { Prisma } from '@prisma/client';
import { getPrisma } from '../lib/prisma.js';
import type { DbClient } from './user.repository.js';

export async function createStoredFile(
  data: Prisma.StoredFileUncheckedCreateInput,
  db: DbClient = getPrisma(),
) {
  return db.storedFile.create({ data });
}
