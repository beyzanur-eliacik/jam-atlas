import type { ActorContext } from '@jam-atlas/shared';

declare global {
  namespace Express {
    interface Request {
      actor: ActorContext | null;
      actorFullName: string | null;
      sessionId: string | null;
      rawSessionToken: string | null;
      csrfBindingKey: string | null;
    }
  }
}

export {};
