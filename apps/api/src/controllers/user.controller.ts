import type {
  CreateTempUserInput,
  SetUserStatusInput,
  UpdateProfileInput,
} from '@jam-atlas/shared';
import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError, ValidationError } from '../lib/errors.js';
import * as userService from '../services/user.service.js';

function getMeta(req: Request) {
  return {
    ipAddress: req.ip || 'unknown',
    userAgent: req.get('user-agent') ?? null,
  };
}

export async function handleListUsers(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = typeof req.query['eventId'] === 'string' ? req.query['eventId'] : null;
    const users = await userService.listUsersDirectory(req.actor, eventId);
    res.json({ users });
  } catch (err) {
    next(err);
  }
}

export async function handleGetUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const paramId = typeof req.params['userId'] === 'string' ? req.params['userId'] : undefined;
    const targetId = paramId ?? req.actor?.userId;
    if (!targetId) {
      throw new UnauthorizedError('Kimlik doğrulaması gerekiyor.');
    }
    const user = await userService.getUserProfile(req.actor, targetId);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateUserProfile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const paramId = typeof req.params['userId'] === 'string' ? req.params['userId'] : undefined;
    const targetId = paramId === 'me' ? req.actor?.userId : paramId;
    if (!targetId) {
      throw new UnauthorizedError('Kimlik doğrulaması gerekiyor.');
    }
    const user = await userService.updateUserProfile(
      req.actor,
      targetId,
      req.body as UpdateProfileInput,
      getMeta(req),
    );
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export async function handleSetUserStatus(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const targetId = typeof req.params['userId'] === 'string' ? req.params['userId'] : '';
    if (!targetId) {
      throw new ValidationError('Kullanıcı ID zorunludur.');
    }
    const user = await userService.setUserStatus(
      req.actor,
      targetId,
      req.body as SetUserStatusInput,
      getMeta(req),
    );
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export async function handleCreateTempUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await userService.createUserWithTemporaryPassword(
      req.actor,
      req.body as CreateTempUserInput,
      getMeta(req),
    );
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
}
