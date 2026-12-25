import {
  Router,
  type NextFunction,
  type Request,
  type Response,
  type Router as ExpressRouter,
} from 'express';
import multer from 'multer';
import * as fileController from '../controllers/file.controller.js';
import { MAX_PUBLIC_IMAGE_BYTES } from '../lib/file-validation.js';
import { ValidationError } from '../lib/errors.js';

export const fileRouter: ExpressRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PUBLIC_IMAGE_BYTES + 1024 },
});

function handleSingleUpload(req: Request, res: Response, next: NextFunction): void {
  upload.single('file')(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      next(new ValidationError('Dosya boyutu 5 MB sınırını aşıyor.'));
      return;
    }
    if (err) {
      next(err);
      return;
    }
    next();
  });
}

fileRouter.post(
  '/events/:eventId/public-image',
  handleSingleUpload,
  fileController.handleUploadPublicEventImage,
);
