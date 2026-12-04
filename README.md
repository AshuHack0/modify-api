# modified-api

Backend for **MODIFIED**, the car modification configurator. The frontend lives next to this folder in
`../frontend`. The full design (data model, API contract, security, roadmap) is in
`../frontend/docs/` (start with `README.md` and `04-api-reference.md`).

Stack: NestJS 10 · TypeScript (strict) · PostgreSQL 16 + Prisma · Redis + BullMQ · Swagger at `/docs`.

## Run locally

Needs Node.js 20+ and Docker Desktop.

```bash
cp .env.example .env            # fill in values; never commit .env
docker compose up -d            # PostgreSQL on 5432, Redis on 6379
npm install
npm run db:migrate              # first run: name the migration "init"
npm run db:seed                 # loads the catalogue from ../frontend/src/data
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='at-least-12-characters' npm run admin:create   # your admin login
npm run start:dev               # http://localhost:4000/api/v1  ·  docs: http://localhost:4000/docs
npm run worker:dev              # second terminal: AI job worker
```

Frontend: set `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1` in `frontend/.env.local`.

## Folder layout

```text
src/
  main.ts                 bootstrap: /api/v1 prefix, helmet, CORS, validation, error format, Swagger
  app.module.ts
  config/env.ts           every env variable, validated with zod at startup
  common/                 ApiError + error filter, request id, pagination, visitor fingerprint
  prisma/                 PrismaService (global)
  modules/
    health/               GET /health
    catalogue/            brands, vehicles, compatibility, categories, products, paints
    pricing/              POST /quotes; price-calculator.ts holds the pure pricing rules
    builds/               save / share / edit builds (share code + hashed edit token)
    enquiries/            POST /enquiries with build snapshot, honeypot, notifier
    uploads/              pre-signed photo uploads (stub)
    ai/                   identify, visualize, job status (stub) + queue name
    auth/                 login / refresh / logout / me (stub), AdminGuard, @Roles
    admin/                staff back office routes (stub)
  worker/ai.worker.ts     BullMQ worker for visualize jobs (stub)
prisma/
  schema.prisma           all tables from docs/03-data-model.md
  seed.ts                 upserts brands, 3D assets, vehicles, categories, products, paints
test/
  unit/                   pricing rules, share codes  (npm test)
  e2e/                    public API against a seeded database  (npm run test:e2e)
```

## Status

| Area | State |
|---|---|
| Health, catalogue, quotes, builds, enquiries (create) | **Working code**, needs a database to run |
| Enquiry email / CRM webhook | Logs a warning; sending is a TODO in `notifier.service.ts` |
| Uploads, AI, auth, admin | Routes, validation and guards in place; handlers return `501 not_implemented` |
| Rate limits, idempotency keys, audit log | TODO (marked in code) |

Search the code for `TODO(` to see every open item, grouped by area (`auth`, `ai`, `uploads`, `email`, …).

## Rules

- Prices are integer INR and every total comes from `PricingService`.
- Errors always use `{ error: { code, message, details }, requestId }`; throw `ApiError` from services.
- Database changes only through Prisma migrations, reviewed in the pull request.
- `main` is protected: branch, pull request, one review, green CI (docs 5.4).
