import { Module } from '@nestjs/common';
import { PricingModule } from '../pricing/pricing.module';
import { BuildsController } from './builds.controller';
import { BuildsService } from './builds.service';

@Module({ imports: [PricingModule], controllers: [BuildsController], providers: [BuildsService], exports: [BuildsService] })
export class BuildsModule {}
