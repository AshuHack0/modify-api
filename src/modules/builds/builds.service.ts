import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma, Slot } from '@prisma/client';
import { ApiError } from '../../common/errors';
import { PrismaService } from '../../prisma/prisma.service';
import { ConfigurationDto } from '../pricing/pricing.dto';
import { PricingService } from '../pricing/pricing.service';
import { hashToken, newEditToken, newShareCode, tokenMatches } from './share-code';

const PUBLIC_SITE = process.env.PUBLIC_SITE_URL ?? 'http://localhost:3123';
const buildInclude = { items: true } satisfies Prisma.BuildInclude;
type BuildRow = Prisma.BuildGetPayload<{ include: typeof buildInclude }>;

@Injectable()
export class BuildsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pricing: PricingService,
  ) {}

  async create(config: ConfigurationDto) {
    const quote = await this.pricing.quote(config);
    const editToken = newEditToken();

    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const build = await this.prisma.build.create({
          data: {
            shareCode: newShareCode(),
            editTokenHash: hashToken(editToken),
            vehicleId: config.vehicleId,
            generationCode: config.generation,
            year: config.year,
            paint: { ...config.paint },
            total: quote.total,
            priceVersion: quote.priceVersion,
            items: { create: this.items(config, quote.lineItems) },
          },
          include: buildInclude,
        });
        return { ...(await this.view(build)), editToken };
      } catch (e) {
        // Share code collision: try another code.
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') continue;
        throw e;
      }
    }
    throw new ApiError(HttpStatus.CONFLICT, 'conflict', 'Could not create a share code, please retry.');
  }

  async get(shareCode: string) {
    return this.view(await this.find(shareCode));
  }

  async replace(shareCode: string, editToken: string | undefined, config: ConfigurationDto) {
    const existing = await this.find(shareCode);
    this.assertToken(existing, editToken);
    const quote = await this.pricing.quote(config);
    const build = await this.prisma.build.update({
      where: { id: existing.id },
      data: {
        vehicleId: config.vehicleId,
        generationCode: config.generation,
        year: config.year,
        paint: { ...config.paint },
        total: quote.total,
        priceVersion: quote.priceVersion,
        items: { deleteMany: {}, create: this.items(config, quote.lineItems) },
      },
      include: buildInclude,
    });
    return this.view(build);
  }

  async remove(shareCode: string, editToken: string | undefined) {
    const existing = await this.find(shareCode);
    this.assertToken(existing, editToken);
    await this.prisma.build.delete({ where: { id: existing.id } });
  }

  async find(shareCode: string) {
    const build = await this.prisma.build.findUnique({ where: { shareCode: shareCode.toUpperCase() }, include: buildInclude });
    if (!build) throw new ApiError(HttpStatus.NOT_FOUND, 'not_found', `Build ${shareCode} not found.`);
    return build;
  }

  /** The stored build as a configuration, re-priced at today's prices. */
  async view(build: BuildRow) {
    const configuration: ConfigurationDto = {
      vehicleId: build.vehicleId,
      generation: build.generationCode ?? undefined,
      year: build.year ?? undefined,
      paint: build.paint as unknown as ConfigurationDto['paint'],
      selections: Object.fromEntries(
        build.items.map((i) => [i.slot, { productId: i.productId, ...(i.finishId ? { finishId: i.finishId } : {}) }]),
      ),
    };
    return {
      id: build.id,
      shareCode: build.shareCode,
      shareUrl: `${PUBLIC_SITE}/b/${build.shareCode}`,
      configuration,
      quote: await this.pricing.quote(configuration),
      createdAt: build.createdAt,
      updatedAt: build.updatedAt,
    };
  }

  /** One row per selected slot, with the price charged at save time. */
  private items(config: ConfigurationDto, lineItems: { slot: string; price: number }[]) {
    return Object.entries(config.selections).map(([slot, sel]) => ({
      slot: slot as Slot,
      productId: sel.productId,
      finishId: sel.finishId,
      unitPrice: lineItems.find((li) => li.slot === slot)?.price ?? 0,
    }));
  }

  private assertToken(build: BuildRow, token: string | undefined) {
    if (!tokenMatches(token, build.editTokenHash)) {
      throw new ApiError(HttpStatus.FORBIDDEN, 'invalid_edit_token', 'This edit token does not match the build.');
    }
  }
}
