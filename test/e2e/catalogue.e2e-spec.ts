/**
 * Needs a seeded database: docker compose up -d && npm run db:migrate && npm run db:seed
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { HttpErrorFilter } from '../../src/common/http-error.filter';

describe('public API (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    app.useGlobalFilters(new HttpErrorFilter());
    await app.init();
  });

  afterAll(() => app.close());

  it('GET /health', () => request(app.getHttpServer()).get('/api/v1/health').expect(200).expect((r) => expect(r.body.db).toBe('ok')));

  it('GET /vehicles lists published cars', async () => {
    const r = await request(app.getHttpServer()).get('/api/v1/vehicles?limit=5').expect(200);
    expect(r.body.data.length).toBeGreaterThan(0);
  });

  it('GET /vehicles/unknown is a 404 in the error shape', async () => {
    const r = await request(app.getHttpServer()).get('/api/v1/vehicles/unknown').expect(404);
    expect(r.body.error.code).toBe('not_found');
  });

  it('saves a build and reads it back by share code', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/builds')
      .send({ vehicleId: 'volvo-s90-v3', paint: { id: 'racing-red' }, selections: {} })
      .expect(201);
    expect(created.body.editToken).toBeDefined();
    const got = await request(app.getHttpServer()).get(`/api/v1/builds/${created.body.shareCode}`).expect(200);
    expect(got.body.quote.total).toBe(created.body.quote.total);
  });

  it('rejects an enquiry with neither email nor phone', async () => {
    const r = await request(app.getHttpServer())
      .post('/api/v1/enquiries')
      .send({ name: 'Test', consentMarketing: false, source: 'configurator' })
      .expect(400);
    expect(r.body.error.code).toBe('validation_failed');
  });
});
