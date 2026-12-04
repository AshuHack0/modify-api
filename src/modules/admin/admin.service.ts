import { HttpStatus, Injectable } from '@nestjs/common';
import { EnquiryStatus, Prisma } from '@prisma/client';
import { ApiError } from '../../common/errors';
import { decodeCursor, encodeCursor } from '../../common/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { EnquiryListQuery, UpdateEnquiryDto, UpdatePaintDto, UpdateProductDto, UpdateVehicleDto } from './admin.dto';
import { csv } from './csv';

const person = { select: { id: true, name: true } } as const;
const notFound = (what: string) => new ApiError(HttpStatus.NOT_FOUND, 'not_found', `${what} not found.`);
const isUuid = (id: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
const json = (v: unknown) => JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue;
const pick = <T extends object>(row: T, keys: object) =>
  json(Object.fromEntries(Object.keys(keys).map((k) => [k, row[k as keyof T]])));

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------------------------------------------------------------- Enquiries

  async enquiries(q: EnquiryListQuery) {
    const after = decodeCursor(q.cursor);
    const where = this.enquiryFilter(q);
    const [rows, total] = await Promise.all([
      this.prisma.enquiry.findMany({
        where,
        include: { assignedTo: person },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: q.limit + 1,
        ...(after ? { cursor: { id: after }, skip: 1 } : {}),
      }),
      this.prisma.enquiry.count({ where }),
    ]);
    const page = rows.slice(0, q.limit);
    return {
      data: page.map(({ buildSnapshot: _s, utm: _u, ...row }) => row),
      nextCursor: rows.length > q.limit ? encodeCursor(page[page.length - 1].id) : null,
      total,
    };
  }

  async enquiry(id: string) {
    const row = isUuid(id)
      ? await this.prisma.enquiry.findUnique({
          where: { id },
          include: { assignedTo: person, notes: { include: { author: person }, orderBy: { createdAt: 'asc' } } },
        })
      : null;
    if (!row) throw notFound('Enquiry');
    return row;
  }

  async updateEnquiry(id: string, dto: UpdateEnquiryDto, actorId: string) {
    const before = await this.enquiry(id);
    if (dto.assignedToId) {
      const assignee = await this.prisma.adminUser.findFirst({ where: { id: dto.assignedToId, disabled: false } });
      if (!assignee) throw notFound('Team member');
    }
    const data = { status: dto.status, assignedToId: dto.assignedToId };
    await this.prisma.$transaction([
      this.prisma.enquiry.update({ where: { id }, data }),
      this.audit(actorId, 'update', 'enquiry', id, pick(before, dto), json(dto)),
    ]);
    return this.enquiry(id);
  }

  async addNote(id: string, body: string, authorId: string) {
    await this.enquiry(id);
    await this.prisma.enquiryNote.create({ data: { enquiryId: id, authorId, body } });
    return this.enquiry(id);
  }

  async exportEnquiries(q: EnquiryListQuery) {
    const rows = await this.prisma.enquiry.findMany({
      where: this.enquiryFilter(q),
      include: { assignedTo: person },
      orderBy: { createdAt: 'desc' },
      take: 5000,
    });
    return csv([
      ['reference', 'createdAt', 'status', 'name', 'email', 'phone', 'city', 'preferredContact', 'source', 'marketingConsent', 'assignedTo', 'message'],
      ...rows.map((r) => [
        r.reference, r.createdAt, r.status, r.name, r.email, r.phone, r.city, r.preferredContact, r.source,
        r.consentMarketing, r.assignedTo?.name, r.message,
      ]),
    ]);
  }

  team() {
    return this.prisma.adminUser.findMany({ where: { disabled: false }, select: { id: true, name: true }, orderBy: { name: 'asc' } });
  }

  private enquiryFilter(q: EnquiryListQuery): Prisma.EnquiryWhereInput {
    const text = q.q?.trim();
    return {
      status: q.status,
      ...(text
        ? { OR: (['name', 'email', 'phone', 'reference'] as const).map((f) => ({ [f]: { contains: text, mode: 'insensitive' } })) }
        : {}),
    };
  }

  // ---------------------------------------------------------------- Catalogue

  async vehicles() {
    const data = await this.prisma.vehicle.findMany({
      select: { id: true, model: true, body: true, basePrice: true, status: true, updatedAt: true, brand: person },
      orderBy: [{ brandId: 'asc' }, { model: 'asc' }],
    });
    return { data };
  }

  async updateVehicle(id: string, dto: UpdateVehicleDto, actorId: string) {
    const before = await this.prisma.vehicle.findUnique({ where: { id } });
    if (!before) throw notFound('Vehicle');
    const [row] = await this.prisma.$transaction([
      this.prisma.vehicle.update({ where: { id }, data: { ...dto } }),
      this.audit(actorId, 'update', 'vehicle', id, pick(before, dto), json(dto)),
    ]);
    return row;
  }

  async products() {
    const data = await this.prisma.product.findMany({
      select: { id: true, name: true, description: true, price: true, status: true, slot: true, updatedAt: true, category: person },
      orderBy: [{ categoryId: 'asc' }, { name: 'asc' }],
    });
    return { data };
  }

  async updateProduct(id: string, dto: UpdateProductDto, actorId: string) {
    const before = await this.prisma.product.findUnique({ where: { id } });
    if (!before) throw notFound('Product');
    const [row] = await this.prisma.$transaction([
      this.prisma.product.update({ where: { id }, data: { ...dto } }),
      this.audit(actorId, 'update', 'product', id, pick(before, dto), json(dto)),
    ]);
    return row;
  }

  async paints() {
    const rows = await this.prisma.paint.findMany({ orderBy: { sortOrder: 'asc' } });
    return { data: rows.map((p) => ({ id: p.id, name: p.name, color: p.color, price: p.price })) };
  }

  async updatePaint(id: string, dto: UpdatePaintDto, actorId: string) {
    const before = await this.prisma.paint.findUnique({ where: { id } });
    if (!before) throw notFound('Paint');
    const [row] = await this.prisma.$transaction([
      this.prisma.paint.update({ where: { id }, data: { ...dto } }),
      this.audit(actorId, 'update', 'paint', id, pick(before, dto), json(dto)),
    ]);
    return row;
  }

  // ---------------------------------------------------------------- Reports

  async stats() {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const real: Prisma.EnquiryWhereInput = { status: { not: 'spam' } };
    const [byStatus, enquiries30d, builds30d, vehicles, products, recent] = await Promise.all([
      this.prisma.enquiry.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.enquiry.count({ where: { ...real, createdAt: { gte: since } } }),
      this.prisma.build.count({ where: { createdAt: { gte: since } } }),
      this.prisma.vehicle.count({ where: { status: 'published' } }),
      this.prisma.product.count({ where: { status: 'published' } }),
      this.prisma.enquiry.findMany({
        where: real,
        select: { id: true, reference: true, name: true, status: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);
    const counts = Object.fromEntries(Object.values(EnquiryStatus).map((s) => [s, 0])) as Record<EnquiryStatus, number>;
    for (const row of byStatus) counts[row.status] = row._count._all;
    return { enquiries30d, builds30d, publishedVehicles: vehicles, publishedProducts: products, enquiriesByStatus: counts, recent };
  }

  private audit(actorId: string, action: string, entity: string, entityId: string, before: Prisma.InputJsonValue, after: Prisma.InputJsonValue) {
    return this.prisma.auditLog.create({ data: { actorId, action, entity, entityId, before, after } });
  }
}
