-- CreateTable
CREATE TABLE "organization_members" (
    "id" TEXT NOT NULL,
    "role" "OrganizationRole" NOT NULL DEFAULT 'MEMBER',
    "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "organization_id" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,

    CONSTRAINT "organization_members_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "organization_members_organization_id_idx" ON "organization_members"("organization_id");

-- CreateIndex
CREATE INDEX "organization_members_provider_id_idx" ON "organization_members"("provider_id");

-- CreateIndex
CREATE INDEX "organization_members_role_idx" ON "organization_members"("role");

-- CreateIndex
CREATE UNIQUE INDEX "organization_members_organization_id_provider_id_key" ON "organization_members"("organization_id", "provider_id");

-- AddForeignKey
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Migrate existing data from providers table to organization_members
INSERT INTO "organization_members" ("id", "role", "joined_at", "created_at", "updated_at", "organization_id", "provider_id")
SELECT
    gen_random_uuid(),
    COALESCE("organization_role", 'MEMBER'::"OrganizationRole"),
    "created_at",
    "created_at",
    "updated_at",
    "organization_id",
    "id"
FROM "providers"
WHERE "organization_id" IS NOT NULL;

-- DropIndex
DROP INDEX IF EXISTS "providers_organization_id_idx";

-- AlterTable: Remove organization_id and organization_role columns from providers
ALTER TABLE "providers" DROP COLUMN IF EXISTS "organization_id";
ALTER TABLE "providers" DROP COLUMN IF EXISTS "organization_role";
