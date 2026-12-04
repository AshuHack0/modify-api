import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { notImplemented } from '../../common/errors';
import { CreateUploadDto } from './uploads.dto';

@ApiTags('uploads')
@Controller('uploads')
export class UploadsController {
  /**
   * TODO(uploads): create an `upload` row, return a pre-signed R2 PUT URL (10 min),
   * expiresAt = now + 24 h for customer photos; a cron job deletes expired objects.
   */
  @Post()
  create(@Body() _dto: CreateUploadDto) {
    throw notImplemented('Photo upload');
  }
}
