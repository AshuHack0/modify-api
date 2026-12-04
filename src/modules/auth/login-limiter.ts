import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiError } from '../../common/errors';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;

/**
 * 5 failed sign-ins per 15 minutes, per IP and per account.
 * Kept in memory: move to Redis before running more than one API instance.
 */
@Injectable()
export class LoginLimiter {
  private readonly failures = new Map<string, number[]>();

  check(keys: string[], now = Date.now()) {
    if (keys.some((k) => this.recent(k, now).length >= MAX_FAILURES)) {
      throw new ApiError(HttpStatus.TOO_MANY_REQUESTS, 'rate_limited', 'Too many attempts. Try again in 15 minutes.');
    }
  }

  fail(keys: string[], now = Date.now()) {
    for (const k of keys) this.failures.set(k, [...this.recent(k, now), now]);
  }

  reset(keys: string[]) {
    for (const k of keys) this.failures.delete(k);
  }

  private recent(key: string, now: number) {
    const list = (this.failures.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
    if (list.length) this.failures.set(key, list);
    else this.failures.delete(key);
    return list;
  }
}
