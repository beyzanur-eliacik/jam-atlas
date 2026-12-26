import { Router, type Request, type Response, type NextFunction } from 'express';
import { getPrisma } from '../lib/prisma.js';

export const notificationsRouter: Router = Router();

notificationsRouter.get('/notifications/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as Request & { user?: { id: string } }).user?.id;
    if (!userId) { res.status(401).json({ message: 'Oturum açmalısınız.' }); return; }
    const items = await getPrisma().notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    res.json(items);
  } catch (e) { next(e); }
});

notificationsRouter.patch('/notifications/:id/read', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as Request & { user?: { id: string } }).user?.id;
    if (!userId) { res.status(401).json({ message: 'Oturum açmalısınız.' }); return; }
    const updated = await getPrisma().notification.updateMany({
      where: { id: String(req.params.id), userId },
      data: { readAt: new Date() },
    });
    if (updated.count === 0) { res.status(404).json({ message: 'Bildirim bulunamadı.' }); return; }
    res.json({ ok: true });
  } catch (e) { next(e); }
});
