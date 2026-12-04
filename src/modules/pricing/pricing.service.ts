import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiError } from '../../common/errors';
import { PrismaService } from '../../prisma/prisma.service';
import { ConfigurationDto } from './pricing.dto';
import { PricingError, Quote, calculateQuote } from './price-calculator';

/** Bump when catalogue prices change, so saved builds know which prices they used. */
export const PRICE_VERSION = 1;

/** The single source of truth for prices: every total in the API comes from here. */
@Injectable()
export class PricingService {
  constructor(private readonly prisma: PrismaService) {}

  async quote(config: ConfigurationDto): Promise<Quote> {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id: config.vehicleId, status: 'published' },
      include: { asset: { include: { supports: true } } },
    });
    if (!vehicle) throw new ApiError(HttpStatus.NOT_FOUND, 'not_found', `Vehicle ${config.vehicleId} not found.`);

    const productIds = Object.values(config.selections ?? {}).map((s) => s?.productId).filter(Boolean);
    const [products, paints] = await Promise.all([
      this.prisma.product.findMany({ where: { id: { in: productIds }, status: 'published' }, include: { finishes: true } }),
      this.prisma.paint.findMany(),
    ]);

    try {
      return calculateQuote(config, {
        products: new Map(products.map((p) => [p.id, p])),
        paints: new Map(paints.map((p) => [p.id, p])),
        support: new Map(vehicle.asset.supports.map((s) => [s.component, s.support])),
        priceVersion: PRICE_VERSION,
      });
    } catch (e) {
      if (e instanceof PricingError) {
        const status = e.code === 'not_found' ? HttpStatus.NOT_FOUND : HttpStatus.BAD_REQUEST;
        throw new ApiError(status, e.code, e.message, e.field ? [{ field: e.field, issue: e.code }] : undefined);
      }
      throw e;
    }
  }
}
