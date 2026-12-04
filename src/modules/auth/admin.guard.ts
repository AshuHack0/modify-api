import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { ApiError, notImplemented } from '../../common/errors';

/**
 * Protects every /admin route.
 * TODO(auth): verify the Bearer JWT (JWT_ACCESS_SECRET, 15 min), load the admin_user,
 * reject disabled users, check @Roles(), and attach the user to the request.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<Request>();
    const header = req.header('authorization') ?? '';
    if (!header.startsWith('Bearer ')) {
      throw new ApiError(HttpStatus.UNAUTHORIZED, 'unauthorized', 'Sign in required.');
    }
    throw notImplemented('Admin sign-in');
  }
}
