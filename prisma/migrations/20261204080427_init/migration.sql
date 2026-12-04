-- CreateEnum
CREATE TYPE "BodyType" AS ENUM ('sedan', 'suv', 'coupe');

-- CreateEnum
CREATE TYPE "PublishStatus" AS ENUM ('draft', 'published', 'archived');

-- CreateEnum
CREATE TYPE "Support" AS ENUM ('replace', 'attach', 'material', 'none');

-- CreateEnum
CREATE TYPE "Slot" AS ENUM ('wheels', 'spoiler', 'frontBumper', 'rearBumper', 'diffuser', 'sideSkirts', 'grille', 'mirrors', 'headlights', 'taillights', 'roof', 'exhaust', 'carbonTrim', 'interior');

-- CreateEnum
CREATE TYPE "PreferredContact" AS ENUM ('phone', 'email', 'whatsapp');

-- CreateEnum
CREATE TYPE "EnquiryStatus" AS ENUM ('new', 'contacted', 'quoted', 'won', 'lost', 'spam');

-- CreateEnum
CREATE TYPE "UploadKind" AS ENUM ('identify_photo', 'visualize_photo', 'asset_model', 'vehicle_photo');

-- CreateEnum
CREATE TYPE "AiJobKind" AS ENUM ('identify', 'visualize');

-- CreateEnum
CREATE TYPE "AiJobStatus" AS ENUM ('queued', 'running', 'succeeded', 'failed');

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('admin', 'staff');

-- CreateTable
CREATE TABLE "brand" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tagline" TEXT NOT NULL DEFAULT '',
    "accent_color" TEXT NOT NULL DEFAULT '#ffffff',
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "brand_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicle" (
    "id" TEXT NOT NULL,
    "brand_id" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "body" "BodyType" NOT NULL,
    "default_generation" TEXT NOT NULL,
    "base_price" INTEGER NOT NULL,
    "power" TEXT NOT NULL DEFAULT '',
    "asset_id" TEXT NOT NULL,
    "photo_url" TEXT,
    "photo_credit" JSONB,
    "status" "PublishStatus" NOT NULL DEFAULT 'draft',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vehicle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "generation" (
    "id" UUID NOT NULL,
    "vehicle_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "year_from" INTEGER NOT NULL,
    "year_to" INTEGER,

    CONSTRAINT "generation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicle_asset" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "model_url" TEXT NOT NULL,
    "file_size_bytes" INTEGER,
    "gpu_texture_mb" DECIMAL(8,1),
    "stand_in" BOOLEAN NOT NULL DEFAULT false,
    "config" JSONB NOT NULL,
    "credit" TEXT NOT NULL DEFAULT '',
    "licence" TEXT NOT NULL DEFAULT '',
    "licence_checked" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "vehicle_asset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asset_support" (
    "asset_id" TEXT NOT NULL,
    "component" TEXT NOT NULL,
    "support" "Support" NOT NULL,
    "note" TEXT,

    CONSTRAINT "asset_support_pkey" PRIMARY KEY ("asset_id","component")
);

-- CreateTable
CREATE TABLE "category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "blurb" TEXT NOT NULL DEFAULT '',
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product" (
    "id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "slot" "Slot" NOT NULL,
    "component" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "price" INTEGER NOT NULL,
    "impl" JSONB NOT NULL,
    "thumb" JSONB,
    "default_finish_id" TEXT,
    "status" "PublishStatus" NOT NULL DEFAULT 'draft',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finish" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "metalness" DECIMAL(4,3) NOT NULL,
    "roughness" DECIMAL(4,3) NOT NULL,
    "clearcoat" DECIMAL(4,3),
    "price" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "finish_pkey" PRIMARY KEY ("product_id","id")
);

-- CreateTable
CREATE TABLE "paint" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "metalness" DECIMAL(4,3) NOT NULL,
    "roughness" DECIMAL(4,3) NOT NULL,
    "clearcoat" DECIMAL(4,3) NOT NULL DEFAULT 0,
    "clearcoat_roughness" DECIMAL(4,3),
    "price" INTEGER NOT NULL DEFAULT 0,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "paint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "build" (
    "id" UUID NOT NULL,
    "share_code" TEXT NOT NULL,
    "edit_token_hash" TEXT NOT NULL,
    "vehicle_id" TEXT NOT NULL,
    "generation_code" TEXT,
    "year" INTEGER,
    "paint" JSONB NOT NULL,
    "total" INTEGER NOT NULL,
    "price_version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "expires_at" TIMESTAMP(3),

    CONSTRAINT "build_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "build_item" (
    "build_id" UUID NOT NULL,
    "slot" "Slot" NOT NULL,
    "product_id" TEXT NOT NULL,
    "finish_id" TEXT,
    "unit_price" INTEGER NOT NULL,

    CONSTRAINT "build_item_pkey" PRIMARY KEY ("build_id","slot")
);

-- CreateTable
CREATE TABLE "enquiry" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "build_id" UUID,
    "build_snapshot" JSONB,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "city" TEXT,
    "preferred_contact" "PreferredContact",
    "message" TEXT,
    "consent_marketing" BOOLEAN NOT NULL DEFAULT false,
    "consent_at" TIMESTAMP(3),
    "source" TEXT NOT NULL DEFAULT 'configurator',
    "utm" JSONB,
    "status" "EnquiryStatus" NOT NULL DEFAULT 'new',
    "assigned_to" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enquiry_note" (
    "id" UUID NOT NULL,
    "enquiry_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enquiry_note_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "upload" (
    "id" UUID NOT NULL,
    "kind" "UploadKind" NOT NULL,
    "storage_key" TEXT NOT NULL,
    "media_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3),

    CONSTRAINT "upload_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_job" (
    "id" UUID NOT NULL,
    "kind" "AiJobKind" NOT NULL,
    "status" "AiJobStatus" NOT NULL DEFAULT 'queued',
    "input" JSONB NOT NULL,
    "result" JSONB,
    "provider" TEXT,
    "model" TEXT,
    "cost_usd" DECIMAL(10,4),
    "error_code" TEXT,
    "client_fingerprint" TEXT,
    "vehicle_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(3),

    CONSTRAINT "ai_job_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_user" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'staff',
    "last_login_at" TIMESTAMP(3),
    "disabled" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "admin_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_token" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),

    CONSTRAINT "refresh_token_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_log" (
    "id" UUID NOT NULL,
    "actor_id" UUID,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vehicle_brand_id_status_idx" ON "vehicle"("brand_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "generation_vehicle_id_code_key" ON "generation"("vehicle_id", "code");

-- CreateIndex
CREATE INDEX "product_category_id_slot_status_idx" ON "product"("category_id", "slot", "status");

-- CreateIndex
CREATE UNIQUE INDEX "build_share_code_key" ON "build"("share_code");

-- CreateIndex
CREATE UNIQUE INDEX "enquiry_reference_key" ON "enquiry"("reference");

-- CreateIndex
CREATE INDEX "enquiry_status_created_at_idx" ON "enquiry"("status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ai_job_status_created_at_idx" ON "ai_job"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "admin_user_email_key" ON "admin_user"("email");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_token_token_hash_key" ON "refresh_token"("token_hash");

-- AddForeignKey
ALTER TABLE "vehicle" ADD CONSTRAINT "vehicle_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brand"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle" ADD CONSTRAINT "vehicle_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "vehicle_asset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "generation" ADD CONSTRAINT "generation_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_support" ADD CONSTRAINT "asset_support_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "vehicle_asset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product" ADD CONSTRAINT "product_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finish" ADD CONSTRAINT "finish_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "build" ADD CONSTRAINT "build_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "build_item" ADD CONSTRAINT "build_item_build_id_fkey" FOREIGN KEY ("build_id") REFERENCES "build"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "build_item" ADD CONSTRAINT "build_item_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enquiry" ADD CONSTRAINT "enquiry_build_id_fkey" FOREIGN KEY ("build_id") REFERENCES "build"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enquiry" ADD CONSTRAINT "enquiry_assigned_to_fkey" FOREIGN KEY ("assigned_to") REFERENCES "admin_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enquiry_note" ADD CONSTRAINT "enquiry_note_enquiry_id_fkey" FOREIGN KEY ("enquiry_id") REFERENCES "enquiry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enquiry_note" ADD CONSTRAINT "enquiry_note_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "admin_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_job" ADD CONSTRAINT "ai_job_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_token" ADD CONSTRAINT "refresh_token_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "admin_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "admin_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
