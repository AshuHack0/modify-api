import { createHash, randomBytes } from 'node:crypto';
import { HttpStatus, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AdminRole, AdminUser } from '@prisma/client';
import * as argon2 from 'argon2';
import { ApiError } from '../../common/errors';
import { env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginLimiter } from './login-limiter';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
}

const ACCESS_TTL_SECONDS = 15 * 60;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
const toSessionUser = (u: AdminUser): SessionUser => ({ id: u.id, email: u.email, name: u.name, role: u.role });
const badLogin = () => new ApiError(HttpStatus.UNAUTHORIZED, 'unauthorized', 'Wrong email or password.');
const expired = () => new ApiError(HttpStatus.UNAUTHORIZED, 'unauthorized', 'Session expired. Sign in again.');

@Injectable()
export class AuthService {
  /** Verified against when the email is unknown, so both cases take the same time. */
  private readonly decoyHash = argon2.hash(randomBytes(32).toString('hex'));

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly limiter: LoginLimiter,
  ) {}

  async login(email: string, password: string, ip: string) {
    const address = email.trim().toLowerCase();
    const keys = [`ip:${ip}`, `account:${address}`];
    this.limiter.check(keys);

    const user = await this.prisma.adminUser.findUnique({ where: { email: address } });
    const matches = await argon2.verify(user?.passwordHash ?? (await this.decoyHash), password);
    if (!user || !matches || user.disabled) {
      this.limiter.fail(keys);
      throw badLogin();
    }

    this.limiter.reset(keys);
    await this.prisma.adminUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return { ...(await this.issue(user)), user: toSessionUser(user) };
  }

  /** Rotates the refresh token: each one works exactly once. */
  async refresh(refreshToken: string) {
    const row = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(refreshToken) },
      include: { user: true },
    });
    if (!row || row.user.disabled || row.expiresAt < new Date()) throw expired();

    // The conditional update makes two parallel refreshes safe: only one wins.
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id: row.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (count === 0) throw expired();
    return this.issue(row.user);
  }

  async logout(refreshToken: string) {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: hashToken(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /** Used by the guard: the token must be valid and the user still allowed in. */
  async authenticate(accessToken: string): Promise<SessionUser> {
    let userId: string;
    try {
      ({ sub: userId } = await this.jwt.verifyAsync<{ sub: string }>(accessToken, { secret: this.secret() }));
    } catch {
      throw expired();
    }
    const user = await this.prisma.adminUser.findUnique({ where: { id: userId } });
    if (!user || user.disabled) throw expired();
    return toSessionUser(user);
  }

  private async issue(user: AdminUser) {
    const accessToken = await this.jwt.signAsync({ sub: user.id }, { secret: this.secret(), expiresIn: ACCESS_TTL_SECONDS });
    const refreshToken = randomBytes(48).toString('base64url');
    await this.prisma.refreshToken.create({
      data: { userId: user.id, tokenHash: hashToken(refreshToken), expiresAt: new Date(Date.now() + REFRESH_TTL_MS) },
    });
    return { accessToken, refreshToken, expiresIn: ACCESS_TTL_SECONDS };
  }

  private secret(): string {
    const secret = env().JWT_ACCESS_SECRET;
    if (!secret || secret.length < 32) {
      throw new ApiError(HttpStatus.SERVICE_UNAVAILABLE, 'not_configured', 'Set JWT_ACCESS_SECRET (32+ characters).');
    }
    return secret;
  }
}
