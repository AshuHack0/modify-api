import { Module } from '@nestjs/common';
import { BuildsModule } from '../builds/builds.module';
import { PricingModule } from '../pricing/pricing.module';
import { EnquiriesController } from './enquiries.controller';
import { EnquiriesService } from './enquiries.service';
import { NotifierService } from './notifier.service';

@Module({
  imports: [BuildsModule, PricingModule],
  controllers: [EnquiriesController],
  providers: [EnquiriesService, NotifierService],
  exports: [EnquiriesService],
})
export class EnquiriesModule {}
