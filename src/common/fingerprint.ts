import { createHash } from 'node:crypto';
import type { Request } from 'express';

/** Hashed IP + user agent, used only for per-visitor rate limits (kept 30 days). */
export function clientFingerprint(req: Request): string {
  const ip = req.ip ?? '';
  const ua = req.header('user-agent') ?? '';
  return createHash('sha256').update(`${ip}|${ua}`).digest('hex').slice(0, 32);
}
