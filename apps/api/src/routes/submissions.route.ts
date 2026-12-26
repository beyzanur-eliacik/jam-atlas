import {
  createGameBuildSchema,
  createSubmissionSchema,
  updateSubmissionStatusSchema,
} from '@jam-atlas/shared';
import {
  Router,
  type NextFunction,
  type Request,
  type Response,
  type Router as ExpressRouter,
} from 'express';
import multer from 'multer';
import { submissionsController } from '../controllers/submissions.controller.js';
import { ValidationError } from '../lib/errors.js';
import { validateBody } from '../middlewares/validate.middleware.js';

export const submissionsRouter: ExpressRouter = Router();

const MAX_GAME_BUILD_BYTES = 25 * 1024 * 1024;
const gameUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_GAME_BUILD_BYTES },
});

function handleGameUpload(req: Request, res: Response, next: NextFunction): void {
  gameUpload.single('file')(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      next(new ValidationError('Oyun paketi boyutu 25 MB sınırını aşıyor.'));
      return;
    }
    if (err) {
      next(err);
      return;
    }
    next();
  });
}

submissionsRouter.get('/events/:eventId/submissions', submissionsController.list);
submissionsRouter.post(
  '/events/:eventId/submissions',
  validateBody(createSubmissionSchema),
  submissionsController.create,
);
submissionsRouter.get('/submissions/:submissionId', submissionsController.getById);
submissionsRouter.patch(
  '/submissions/:submissionId/status',
  validateBody(updateSubmissionStatusSchema),
  submissionsController.updateStatus,
);
submissionsRouter.post(
  '/submissions/:submissionId/builds',
  validateBody(createGameBuildSchema),
  submissionsController.addBuild,
);
submissionsRouter.post(
  '/submissions/:submissionId/builds/upload',
  handleGameUpload,
  submissionsController.uploadWebBuild,
);
