-- CreateEnum
CREATE TYPE "ServiceKind" AS ENUM ('SERVICE', 'PRODUCT');

-- AlterTable
ALTER TABLE "services" ADD COLUMN     "kind" "ServiceKind" NOT NULL DEFAULT 'SERVICE';
