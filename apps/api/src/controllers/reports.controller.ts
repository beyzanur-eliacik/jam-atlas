import type { Request, Response, NextFunction } from 'express';
import { buildSimplePdf } from '../lib/pdf.js';
import { reportsService } from '../services/reports.service.js';

export const reportsController = {
  getReport: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const report = await reportsService.getEventReport(req.actor, String(req.params.eventId));
      res.json(report);
    } catch (e) {
      next(e);
    }
  },
  getArchive: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const archive = await reportsService.getArchive(req.actor, String(req.params.eventId));
      res.json(archive);
    } catch (e) {
      next(e);
    }
  },
  exportData: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rawFormat = req.query['format'];
      const format = typeof rawFormat === 'string' ? rawFormat.toLowerCase() : 'json';
      const report = await reportsService.exportReport(req.actor, String(req.params.eventId));

      if (format === 'csv') {
        const csv = reportsService.toSubmissionsCsv(report.submissions);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="jam-atlas-${report.event.id}.csv"`,
        );
        res.send(csv);
        return;
      }

      if (format === 'pdf') {
        const lines: string[] = [
          `Olusturulma: ${report.generatedAt}`,
          `Ekip Sayisi: ${report.stats.teamCount}`,
          `Oyun Teslimi / Yayin: ${report.stats.submissionCount} / ${report.stats.publishedCount}`,
          `Toplam Oy: ${report.stats.voteCount}`,
          `Sertifika Sayisi: ${report.stats.certificateCount}`,
          `Sponsor Sayisi: ${report.stats.sponsorCount}`,
          `Toplam Sponsor Butcesi: ${report.stats.totalBudget} TRY`,
          '--- Oyun Teslimleri ---',
          ...report.submissions.map((s) => `${s.title} (${s.team.name}) - ${s.status}`),
        ];
        const pdf = buildSimplePdf(`Jam Atlas Raporu - ${report.event.title}`, lines);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="jam-atlas-${report.event.id}.pdf"`,
        );
        res.send(pdf);
        return;
      }

      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="jam-atlas-${report.event.id}.json"`,
      );
      res.send(JSON.stringify(report, null, 2));
    } catch (e) {
      next(e);
    }
  },
};
