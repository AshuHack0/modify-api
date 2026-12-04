import { Body, Controller, Delete, Get, Headers, HttpCode, Param, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ConfigurationDto } from '../pricing/pricing.dto';
import { BuildsService } from './builds.service';

@ApiTags('builds')
@Controller('builds')
export class BuildsController {
  constructor(private readonly builds: BuildsService) {}

  /** Returns the build plus `editToken` (shown once; the frontend keeps it in localStorage). */
  @Post()
  create(@Body() config: ConfigurationDto) {
    // TODO(idempotency): honour the Idempotency-Key header (docs 4.1).
    return this.builds.create(config);
  }

  @Get(':shareCode')
  get(@Param('shareCode') shareCode: string) {
    return this.builds.get(shareCode);
  }

  @Put(':shareCode')
  replace(@Param('shareCode') shareCode: string, @Headers('x-edit-token') token: string | undefined, @Body() config: ConfigurationDto) {
    return this.builds.replace(shareCode, token, config);
  }

  @Delete(':shareCode') @HttpCode(204)
  async remove(@Param('shareCode') shareCode: string, @Headers('x-edit-token') token: string | undefined) {
    await this.builds.remove(shareCode, token);
  }
}
