import { randomBytes } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

/** Gives every request an id (or keeps the caller's `X-Request-Id`) and echoes it back. */
export function requestId(req: Request & { requestId?: string }, res: Response, next: NextFunction) {
  const incoming = req.header('x-request-id');
  const id = incoming && incoming.length <= 64 ? incoming : `req_${randomBytes(6).toString('hex')}`;
  req.requestId = id;
  res.setHeader('X-Request-Id', id);
  next();
}
