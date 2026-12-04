import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ConfigurationDto } from './pricing.dto';
import { PricingService } from './pricing.service';

@ApiTags('pricing')
@Controller('quotes')
export class PricingController {
  constructor(private readonly pricing: PricingService) {}

  @Post() @HttpCode(200)
  quote(@Body() config: ConfigurationDto) {
    return this.pricing.quote(config);
  }
}
