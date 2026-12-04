import { Module } from '@nestjs/common';
import { AdminModule } from './modules/admin/admin.module';
import { AiModule } from './modules/ai/ai.module';
import { AuthModule } from './modules/auth/auth.module';
import { BuildsModule } from './modules/builds/builds.module';
import { CatalogueModule } from './modules/catalogue/catalogue.module';
import { EnquiriesModule } from './modules/enquiries/enquiries.module';
import { HealthModule } from './modules/health/health.module';
import { PricingModule } from './modules/pricing/pricing.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    PrismaModule,
    HealthModule,
    CatalogueModule,
    PricingModule,
    BuildsModule,
    EnquiriesModule,
    UploadsModule,
    AiModule,
    AuthModule,
    AdminModule,
  ],
})
export class AppModule {}
