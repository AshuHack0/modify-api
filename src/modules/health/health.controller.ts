import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../../prisma/prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    let db: 'ok' | 'down' = 'ok';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      db = 'down';
    }
    // TODO(queue): ping Redis once the AI worker is wired up.
    return { status: db === 'ok' ? 'ok' : 'degraded', version: process.env.npm_package_version ?? '0.1.0', db, queue: 'not_configured' };
  }
}
