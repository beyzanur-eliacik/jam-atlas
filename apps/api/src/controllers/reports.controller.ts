import type { Request, Response, NextFunction } from 'express';
import { reportsService } from '../services/reports.service.js';

export const reportsController = {
  async getReport(req: Request, res: Response, next: NextFunction) {
    try {
      const report = await reportsService.getEventReport(String(req.params.eventId));
      if (!report) { res.status(404).json({ message: 'Etkinlik bulunamadı.' }); return; }
      res.json(report);
    } catch (e) { next(e); }
  },
  async getArchive(req: Request, res: Response, next: NextFunction) {
    try {
      const archive = await reportsService.getArchive(String(req.params.eventId));
      if (!archive) { res.status(404).json({ message: 'Etkinlik bulunamadı.' }); return; }
      res.json(archive);
    } catch (e) { next(e); }
  },
  async exportData(req: Request, res: Response, next: NextFunction) {
    try {
      const format = String(req.query.format ?? 'json').toLowerCase();
      const report = await reportsService.getEventReport(String(req.params.eventId));
      if (!report) { res.status(404).json({ message: 'Etkinlik bulunamadı.' }); return; }

      if (format === 'csv') {
        const csv = reportsService.toSubmissionsCsv(report.submissions);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="jam-atlas-${report.event.id}.csv"`);
        res.send(csv);
        return;
      }

      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="jam-atlas-${report.event.id}.json"`);
      res.send(JSON.stringify(report, null, 2));
    } catch (e) { next(e); }
  },
};
