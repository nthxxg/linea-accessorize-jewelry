-- DropForeignKey
ALTER TABLE "products" DROP CONSTRAINT "products_brandId_fkey";

-- DropIndex
DROP INDEX "products_brandId_idx";

-- AlterTable
ALTER TABLE "products" DROP COLUMN "brandId";

-- DropTable
DROP TABLE "brands";
