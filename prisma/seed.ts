/**
 * Loads today's catalogue from the frontend data files into the database.
 * Safe to re-run: every row is upserted.
 *
 *   CATALOGUE_DIR=../car-configurator/src/data npm run db:seed
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();
const dir = path.resolve(process.env.CATALOGUE_DIR ?? path.join(__dirname, '../../car-configurator/src/data'));
const cdn = process.env.CDN_BASE_URL ?? '';

const load = (file: string) => import(pathToFileURL(path.join(dir, file)).href);

/** JSON cannot hold RegExp: store `{ regex, flags }` and rebuild it in the frontend. */
function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(
    JSON.stringify(value, (_k, v) => (v instanceof RegExp ? { regex: v.source, flags: v.flags } : v)),
  );
}

function licenceOf(credit: string): string {
  return credit.match(/CC[ -]BY[A-Z0-9 .-]*/)?.[0].trim() ?? (credit.includes('CGTrader') ? 'CGTrader (to check)' : 'Unknown');
}

async function main() {
  const { BRANDS, VEHICLES } = await load('vehicles.ts');
  const { CATEGORIES, PRODUCTS, PAINTS, CUSTOM_PAINT_PRICE } = await load('products.ts');
  const { VEHICLE_ASSETS } = await load('demoAssets.ts');
  const { PHOTOS, photoUrl } = await load('photos.ts');
  console.log(`Seeding from ${dir}`);

  for (const [i, b] of BRANDS.entries()) {
    const data = { name: b.name, tagline: b.tagline, accentColor: b.accent, sortOrder: i };
    await prisma.brand.upsert({ where: { id: b.id }, create: { id: b.id, ...data }, update: data });
  }

  for (const a of Object.values<any>(VEHICLE_ASSETS)) {
    const licence = licenceOf(a.credit ?? '');
    const data = {
      label: a.label,
      modelUrl: cdn + a.modelUrl,
      standIn: Boolean(a.standIn),
      config: toJson(a),
      credit: a.credit ?? '',
      licence,
      licenceChecked: licence.startsWith('CC'),
    };
    await prisma.vehicleAsset.upsert({ where: { id: a.id }, create: { id: a.id, ...data }, update: data });
    await prisma.assetSupport.deleteMany({ where: { assetId: a.id } });
    await prisma.assetSupport.createMany({
      data: Object.entries<string>(a.support ?? {}).map(([component, support]) => ({
        assetId: a.id,
        component,
        support: support as any,
        note: a.unsupportedNotes?.[component],
      })),
    });
  }

  for (const v of VEHICLES) {
    const photoKey = photoUrl(v.id)?.match(/\/photos\/(.+)\.jpg$/)?.[1];
    const data = {
      brandId: v.brand,
      model: v.model,
      body: v.body,
      defaultGeneration: v.generation,
      basePrice: v.basePrice,
      power: v.power,
      assetId: v.assetId,
      photoUrl: photoKey ? `${cdn}/photos/${photoKey}.jpg` : null,
      photoCredit: photoKey ? toJson(PHOTOS[photoKey]) : Prisma.DbNull,
      status: 'published' as const,
    };
    await prisma.vehicle.upsert({ where: { id: v.id }, create: { id: v.id, ...data }, update: data });
    await prisma.generation.deleteMany({ where: { vehicleId: v.id } });
    await prisma.generation.createMany({
      data: v.generations.map((g: any) => ({
        vehicleId: v.id,
        code: g.code,
        label: g.label,
        yearFrom: Math.min(...g.years),
        yearTo: /present/i.test(g.label) ? null : Math.max(...g.years),
      })),
    });
  }

  for (const [i, c] of CATEGORIES.entries()) {
    const data = { name: c.name, blurb: c.blurb, sortOrder: i };
    await prisma.category.upsert({ where: { id: c.id }, create: { id: c.id, ...data }, update: data });
  }

  for (const p of PRODUCTS) {
    const data = {
      categoryId: p.category,
      slot: p.slot,
      component: p.component,
      name: p.name,
      description: p.description ?? '',
      price: p.price,
      impl: toJson(p.impl),
      thumb: p.thumb ? toJson(p.thumb) : Prisma.DbNull,
      defaultFinishId: p.defaultFinish ?? null,
      status: 'published' as const,
    };
    await prisma.product.upsert({ where: { id: p.id }, create: { id: p.id, ...data }, update: data });
    await prisma.finish.deleteMany({ where: { productId: p.id } });
    if (p.finishes?.length) {
      await prisma.finish.createMany({
        data: p.finishes.map((f: any) => ({
          id: f.id,
          productId: p.id,
          name: f.name,
          color: f.color,
          metalness: f.metalness,
          roughness: f.roughness,
          clearcoat: f.clearcoat ?? null,
          price: f.price ?? 0,
        })),
      });
    }
  }

  const paints = [
    ...PAINTS,
    { id: 'custom', name: 'Custom colour (paint to sample)', color: '#888888', metalness: 0.4, roughness: 0.4, clearcoat: 1, price: CUSTOM_PAINT_PRICE },
  ];
  for (const [i, p] of paints.entries()) {
    const data = {
      name: p.name,
      color: p.color,
      metalness: p.metalness,
      roughness: p.roughness,
      clearcoat: p.clearcoat ?? 0,
      clearcoatRoughness: p.clearcoatRoughness ?? null,
      price: p.price,
      sortOrder: i,
    };
    await prisma.paint.upsert({ where: { id: p.id }, create: { id: p.id, ...data }, update: data });
  }

  console.log(
    `Seeded ${BRANDS.length} brands, ${Object.keys(VEHICLE_ASSETS).length} 3D assets, ${VEHICLES.length} vehicles, ` +
      `${CATEGORIES.length} categories, ${PRODUCTS.length} products, ${paints.length} paints.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
