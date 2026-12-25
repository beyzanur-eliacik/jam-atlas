import type { AssignRoleInput } from '@jam-atlas/shared';
import type { NextFunction, Request, Response } from 'express';
import { ValidationError } from '../lib/errors.js';
import * as roleService from '../services/role.service.js';

function getMeta(req: Request) {
  return {
    ipAddress: req.ip || 'unknown',
    userAgent: req.get('user-agent') ?? null,
  };
}

export async function handleListAccessibleEvents(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const events = await roleService.listAccessibleEvents(req.actor);
    res.json({ events });
  } catch (err) {
    next(err);
  }
}

export async function handleListRoleDefinitions(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = typeof req.query['eventId'] === 'string' ? req.query['eventId'] : null;
    const roles = await roleService.listRoleDefinitions(req.actor, eventId);
    res.json({ roles });
  } catch (err) {
    next(err);
  }
}

export async function handleListEventRoles(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = typeof req.params['eventId'] === 'string' ? req.params['eventId'] : '';
    if (!eventId) {
      throw new ValidationError('Etkinlik ID zorunludur.');
    }
    const assignments = await roleService.listEventRoleAssignments(req.actor, eventId);
    res.json({ assignments });
  } catch (err) {
    next(err);
  }
}

export async function handleAssignEventRole(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = req.body as AssignRoleInput;
    const paramEventId =
      typeof req.params['eventId'] === 'string' ? req.params['eventId'] : undefined;
    const eventId = paramEventId ?? body.eventId ?? null;
    const assignment = await roleService.assignRole(req.actor, { ...body, eventId }, getMeta(req));
    res.status(201).json({ assignment });
  } catch (err) {
    next(err);
  }
}

export async function handleRevokeRole(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const assignmentId =
      typeof req.params['assignmentId'] === 'string' ? req.params['assignmentId'] : '';
    if (!assignmentId) {
      throw new ValidationError('Rol atama ID zorunludur.');
    }
    await roleService.revokeRole(req.actor, assignmentId, getMeta(req));
    res.json({ message: 'Rol ataması kaldırıldı.' });
  } catch (err) {
    next(err);
  }
}
