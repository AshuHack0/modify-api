import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { notImplemented } from '../../common/errors';
import { IdentifyDto, VisualizeDto } from './ai.dto';

/**
 * Port of the Next.js routes /api/identify and /api/visualize (car-configurator/src/app/api).
 * Rules: prompts are built on the server from catalogue data only; every call checks
 * AI_MONTHLY_BUDGET_USD and the per-visitor daily limits (10 identify, 5 visualize) first.
 */
@ApiTags('ai')
@Controller('ai')
export class AiController {
  /** TODO(ai): synchronous; returns IdentifyResult. Reuse src/lib/identify/core.ts from the frontend. */
  @Post('identify')
  identify(@Body() _dto: IdentifyDto) {
    throw notImplemented('Car identification');
  }

  /** TODO(ai): create ai_job (queued), add to AI_QUEUE, return 202 { jobId }. */
  @Post('visualize')
  visualize(@Body() _dto: VisualizeDto) {
    throw notImplemented('Photo visualisation');
  }

  /** TODO(ai): read ai_job; succeeded → signed resultUrl. */
  @Get('jobs/:jobId')
  job(@Param('jobId') _jobId: string) {
    throw notImplemented('AI job status');
  }
}
