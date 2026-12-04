import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ApiError } from '../../common/errors';
import { PrismaService } from '../../prisma/prisma.service';
import { BuildsService } from '../builds/builds.service';
import { PricingService } from '../pricing/pricing.service';
import { CreateEnquiryDto } from './enquiries.dto';
import { NotifierService } from './notifier.service';

@Injectable()
export class EnquiriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly builds: BuildsService,
    private readonly pricing: PricingService,
    private readonly notifier: NotifierService,
  ) {}

  async create(dto: CreateEnquiryDto) {
    if (!dto.email && !dto.phone) {
      throw new ApiError(HttpStatus.BAD_REQUEST, 'validation_failed', 'Give an email or a phone number.', [
        { field: 'email', issue: 'email_or_phone_required' },
      ]);
    }
    const isSpam = Boolean(dto.website);

    // Snapshot the build and its prices now: catalogue prices can change later.
    let buildId: string | undefined;
    let snapshot: Prisma.InputJsonValue | undefined;
    if (dto.buildShareCode) {
      const build = await this.builds.find(dto.buildShareCode);
      const view = await this.builds.view(build);
      buildId = build.id;
      snapshot = JSON.parse(JSON.stringify({ configuration: view.configuration, quote: view.quote }));
    } else if (dto.build) {
      const quote = await this.pricing.quote(dto.build);
      snapshot = JSON.parse(JSON.stringify({ configuration: dto.build, quote }));
    }

    const enquiry = await this.prisma.$transaction(async (tx) => {
      const reference = await this.nextReference(tx);
      return tx.enquiry.create({
        data: {
          reference,
          buildId,
          buildSnapshot: snapshot,
          name: dto.name,
          email: dto.email,
          phone: dto.phone,
          city: dto.city,
          preferredContact: dto.preferredContact,
          message: dto.message,
          consentMarketing: dto.consentMarketing,
          consentAt: dto.consentMarketing ? new Date() : null,
          source: dto.source,
          utm: dto.utm,
          status: isSpam ? 'spam' : 'new',
        },
      });
    });

    if (!isSpam) await this.notifier.newEnquiry(enquiry);
    // Spam gets the same answer, so bots cannot tell they were caught.
    return { id: enquiry.id, reference: enquiry.reference, status: 'received' };
  }

  /** ENQ-<year>-<6 digits>. TODO: move to a Postgres sequence before launch (this can race). */
  private async nextReference(tx: Prisma.TransactionClient) {
    const year = new Date().getUTCFullYear();
    const count = await tx.enquiry.count({ where: { reference: { startsWith: `ENQ-${year}-` } } });
    return `ENQ-${year}-${String(count + 1).padStart(6, '0')}`;
  }
}
