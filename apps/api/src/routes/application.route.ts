import {
  Router,
  type NextFunction,
  type Request,
  type Response,
  type Router as ExpressRouter,
} from 'express';
import multer from 'multer';
import * as appController from '../controllers/application.controller.js';
import { ValidationError } from '../lib/errors.js';
import { MAX_TRANSCRIPT_PDF_BYTES } from '../lib/file-validation.js';
import { createIpRateLimiter } from '../middlewares/rate-limit.middleware.js';

export const applicationRouter: ExpressRouter = Router();

const publicApplyRateLimit = createIpRateLimiter({
  maxRequests: 20,
  windowMs: 15 * 60 * 1000,
});

const transcriptUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_TRANSCRIPT_PDF_BYTES + 1024 },
});

function handleOptionalTranscript(req: Request, res: Response, next: NextFunction): void {
  const contentType = req.get('content-type') ?? '';
  if (!contentType.includes('multipart/form-data')) {
    next();
    return;
  }

  transcriptUpload.single('transcript')(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      next(new ValidationError('Transkript PDF dosyası 10 MB sınırını aşıyor.'));
      return;
    }
    if (err) {
      next(err);
      return;
    }
    next();
  });
}

// Hesapsiz basvuru & takip
applicationRouter.get('/events/:slug/form', appController.handleGetPublicFormConfig);
applicationRouter.post(
  '/events/:slug/submit',
  publicApplyRateLimit,
  handleOptionalTranscript,
  appController.handleSubmitPublicApplication,
);
applicationRouter.get('/track', appController.handleGetTrackedApplication);
applicationRouter.patch(
  '/track',
  publicApplyRateLimit,
  handleOptionalTranscript,
  appController.handleUpdateTrackedApplication,
);

// Giris yapmis adayin kendi basvurulari & davet yaniti
applicationRouter.get('/my', appController.handleListMyApplications);
applicationRouter.post('/:applicationId/respond', appController.handleRespondToOffer);

// Organizator secim/form yapilandirmasi & liste
applicationRouter.get('/manage/:eventId/config', appController.handleGetSelectionConfig);
applicationRouter.put('/manage/:eventId/settings', appController.handleUpdateSelectionSettings);
applicationRouter.put('/manage/:eventId/criteria', appController.handleReplaceSelectionCriteria);
applicationRouter.get('/manage/:eventId', appController.handleListEventApplications);
applicationRouter.post(
  '/manage/:eventId/process-overdue',
  appController.handleProcessOverdueInvitations,
);

// Organizator aday detay, transkript imzali URL, GitHub yenileme, bagimsiz puanlama, kabul/yedek/ret
applicationRouter.get('/:applicationId', appController.handleGetApplicationDetail);
applicationRouter.get('/:applicationId/transcript-url', appController.handleGetTranscriptUrl);
applicationRouter.post('/:applicationId/github-refresh', appController.handleRefreshGithubCache);
applicationRouter.put('/:applicationId/review', appController.handleUpsertMyReview);
applicationRouter.post('/:applicationId/decide', appController.handleDecideApplication);
