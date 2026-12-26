import { getPrisma } from '../lib/prisma.js';
import type { UpdateJamConfigInput } from '@jam-atlas/shared';
export const jamConfigService = {
  async getOrCreate(eventId: string) {
    const existing = await getPrisma().jamConfig.findUnique({ where: { eventId } });
    if (existing) return existing;
    return getPrisma().jamConfig.create({ data: { eventId } });
  },
  async update(eventId: string, data: UpdateJamConfigInput) {
    return getPrisma().jamConfig.upsert({
      where: { eventId },
      create: { eventId, ...data },
      update: data,
    });
  },
};
