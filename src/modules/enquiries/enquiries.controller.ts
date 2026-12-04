import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateEnquiryDto } from './enquiries.dto';
import { EnquiriesService } from './enquiries.service';

@ApiTags('enquiries')
@Controller('enquiries')
export class EnquiriesController {
  constructor(private readonly enquiries: EnquiriesService) {}

  @Post()
  create(@Body() dto: CreateEnquiryDto) {
    // TODO(rate-limit): 5 enquiries per visitor per hour (docs 4.1).
    return this.enquiries.create(dto);
  }
}
