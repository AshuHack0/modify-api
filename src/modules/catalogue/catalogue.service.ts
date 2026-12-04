import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ApiError } from '../../common/errors';
import { Page, decodeCursor, encodeCursor } from '../../common/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { ProductListQuery, VehicleListQuery } from './catalogue.dto';

const vehicleInclude = { brand: true, asset: true, generations: { orderBy: { yearFrom: 'desc' } } } satisfies Prisma.VehicleInclude;
type VehicleRow = Prisma.VehicleGetPayload<{ include: typeof vehicleInclude }>;

const productInclude = { finishes: true } satisfies Prisma.ProductInclude;
type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

const num = (d: Prisma.Decimal | null | undefined) => (d == null ? undefined : Number(d));

@Injectable()
export class CatalogueService {
  constructor(private readonly prisma: PrismaService) {}

  async brands() {
    const rows = await this.prisma.brand.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { vehicles: { where: { status: 'published' } } } } },
    });
    return {
      data: rows.map((b) => ({ id: b.id, name: b.name, tagline: b.tagline, accentColor: b.accentColor, vehicleCount: b._count.vehicles })),
    };
  }

  async vehicles(q: VehicleListQuery): Promise<Page<ReturnType<CatalogueService['vehicleSummary']>>> {
    const after = decodeCursor(q.cursor);
    const rows = await this.prisma.vehicle.findMany({
      where: { status: 'published', brandId: q.brand, body: q.body },
      include: vehicleInclude,
      orderBy: { id: 'asc' },
      take: q.limit + 1,
      ...(after ? { cursor: { id: after }, skip: 1 } : {}),
    });
    const page = rows.slice(0, q.limit);
    return { data: page.map((v) => this.vehicleSummary(v)), nextCursor: rows.length > q.limit ? encodeCursor(page[page.length - 1].id) : null };
  }

  async vehicle(id: string) {
    const v = await this.prisma.vehicle.findFirst({ where: { id, status: 'published' }, include: vehicleInclude });
    if (!v) throw new ApiError(HttpStatus.NOT_FOUND, 'not_found', `Vehicle ${id} not found.`);
    return {
      ...this.vehicleSummary(v),
      status: v.status,
      defaultGeneration: v.defaultGeneration,
      generations: v.generations.map((g) => ({ code: g.code, label: g.label, yearFrom: g.yearFrom, yearTo: g.yearTo ?? undefined })),
      photo: v.photoUrl ? { url: v.photoUrl, credit: v.photoCredit ?? undefined } : undefined,
      asset: {
        id: v.asset.id,
        modelUrl: v.asset.modelUrl,
        fileSizeBytes: v.asset.fileSizeBytes ?? undefined,
        gpuTextureMb: num(v.asset.gpuTextureMb),
        standIn: v.asset.standIn,
        credit: v.asset.credit,
        config: v.asset.config,
      },
    };
  }

  /** What each component can do on this vehicle's 3D body. */
  async compatibility(vehicleId: string) {
    const v = await this.prisma.vehicle.findFirst({
      where: { id: vehicleId, status: 'published' },
      include: { asset: { include: { supports: true } } },
    });
    if (!v) throw new ApiError(HttpStatus.NOT_FOUND, 'not_found', `Vehicle ${vehicleId} not found.`);
    return {
      vehicleId,
      assetId: v.assetId,
      standIn: v.asset.standIn,
      components: v.asset.supports.map((s) => ({ component: s.component, support: s.support, note: s.note ?? undefined })),
    };
  }

  async categories() {
    const [cats, slots] = await Promise.all([
      this.prisma.category.findMany({ orderBy: { sortOrder: 'asc' } }),
      this.prisma.product.groupBy({ by: ['categoryId', 'slot'], where: { status: 'published' } }),
    ]);
    return {
      data: cats.map((c) => ({ id: c.id, name: c.name, blurb: c.blurb, slots: slots.filter((s) => s.categoryId === c.id).map((s) => s.slot) })),
    };
  }

  async products(q: ProductListQuery) {
    const after = decodeCursor(q.cursor);
    const rows = await this.prisma.product.findMany({
      where: { status: 'published', categoryId: q.category, slot: q.slot },
      include: productInclude,
      orderBy: { id: 'asc' },
      take: q.limit + 1,
      ...(after ? { cursor: { id: after }, skip: 1 } : {}),
    });
    const supports = q.vehicleId ? await this.supportMap(q.vehicleId) : undefined;
    const page = rows.slice(0, q.limit);
    return {
      data: page.map((p) => this.productView(p, supports)),
      nextCursor: rows.length > q.limit ? encodeCursor(page[page.length - 1].id) : null,
    };
  }

  async product(id: string) {
    const p = await this.prisma.product.findFirst({ where: { id, status: 'published' }, include: productInclude });
    if (!p) throw new ApiError(HttpStatus.NOT_FOUND, 'not_found', `Product ${id} not found.`);
    return this.productView(p);
  }

  async paints() {
    const rows = await this.prisma.paint.findMany({ orderBy: { sortOrder: 'asc' } });
    return {
      data: rows.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        metalness: num(p.metalness),
        roughness: num(p.roughness),
        clearcoat: num(p.clearcoat),
        clearcoatRoughness: num(p.clearcoatRoughness),
        price: p.price,
      })),
    };
  }

  private async supportMap(vehicleId: string) {
    const v = await this.prisma.vehicle.findUnique({ where: { id: vehicleId }, include: { asset: { include: { supports: true } } } });
    if (!v) throw new ApiError(HttpStatus.NOT_FOUND, 'not_found', `Vehicle ${vehicleId} not found.`);
    return new Map(v.asset.supports.map((s) => [s.component, s.support]));
  }

  private vehicleSummary(v: VehicleRow) {
    return {
      id: v.id,
      brand: { id: v.brand.id, name: v.brand.name, tagline: v.brand.tagline, accentColor: v.brand.accentColor },
      model: v.model,
      body: v.body,
      basePrice: v.basePrice,
      power: v.power,
      photoUrl: v.photoUrl ?? undefined,
      fully3d: !v.asset.standIn,
    };
  }

  private productView(p: ProductRow, supports?: Map<string, string>) {
    return {
      id: p.id,
      slot: p.slot,
      category: p.categoryId,
      name: p.name,
      description: p.description,
      price: p.price,
      component: p.component,
      impl: p.impl,
      thumb: p.thumb ?? undefined,
      finishes: p.finishes.map((f) => ({
        id: f.id,
        name: f.name,
        color: f.color,
        metalness: num(f.metalness),
        roughness: num(f.roughness),
        clearcoat: num(f.clearcoat),
        price: f.price,
      })),
      defaultFinish: p.defaultFinishId ?? undefined,
      support: supports ? (supports.get(p.component) ?? 'none') : undefined,
    };
  }
}
