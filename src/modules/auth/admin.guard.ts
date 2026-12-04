import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AdminRole } from '@prisma/client';
import type { Request } from 'express';
import { ApiError } from '../../common/errors';
import { AuthService, SessionUser } from './auth.service';
import { ROLES_KEY } from './roles.decorator';

export type AdminRequest = Request & { user: SessionUser };

/** Protects every /admin route: valid access token, active user, and the @Roles() of the route. */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<AdminRequest>();
    const header = req.header('authorization') ?? '';
    if (!header.startsWith('Bearer ')) {
      throw new ApiError(HttpStatus.UNAUTHORIZED, 'unauthorized', 'Sign in required.');
    }
    req.user = await this.auth.authenticate(header.slice('Bearer '.length));

    const roles = this.reflector.getAllAndOverride<AdminRole[]>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (roles?.length && !roles.includes(req.user.role)) {
      throw new ApiError(HttpStatus.FORBIDDEN, 'forbidden', 'Only an admin can do this.');
    }
    return true;
  }
}
