import { getPrisma } from '../lib/prisma.js';

export async function pingDatabase(): Promise<boolean> {
  try {
    const prisma = getPrisma();
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
