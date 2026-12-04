import { SetMetadata } from '@nestjs/common';
import type { AdminRole } from '@prisma/client';

export const ROLES_KEY = 'roles';
/** `@Roles('admin')` on a route: only admins. No decorator: any signed-in staff user. */
export const Roles = (...roles: AdminRole[]) => SetMetadata(ROLES_KEY, roles);
