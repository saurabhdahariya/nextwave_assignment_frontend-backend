-- AddColumn
ALTER TABLE "Organization" ADD COLUMN "slug" TEXT;

-- Backfill existing rows with a stable unique slug.
UPDATE "Organization"
SET "slug" = CONCAT(
  LOWER(REGEXP_REPLACE(TRIM("name"), '[^a-zA-Z0-9]+', '-', 'g')),
  '-',
  SUBSTRING("id", 1, 6)
)
WHERE "slug" IS NULL;

-- Enforce tenant-aware org identity.
ALTER TABLE "Organization" ALTER COLUMN "slug" SET NOT NULL;

-- DropIndex
DROP INDEX "User_email_key";

-- CreateIndex
CREATE UNIQUE INDEX "Organization_slug_key" ON "Organization"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "User_organizationId_email_key" ON "User"("organizationId", "email");