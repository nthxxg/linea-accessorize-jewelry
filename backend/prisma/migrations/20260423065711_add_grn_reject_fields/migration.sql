-- AlterEnum
ALTER TYPE "public"."GrnStatus" ADD VALUE 'REJECTED';

-- AlterTable
ALTER TABLE "public"."goods_receipt_notes" ADD COLUMN     "rejectedAt" TIMESTAMP(3),
ADD COLUMN     "rejectedById" TEXT,
ADD COLUMN     "rejectedReason" TEXT;

-- AddForeignKey
ALTER TABLE "public"."goods_receipt_notes" ADD CONSTRAINT "goods_receipt_notes_rejectedById_fkey" FOREIGN KEY ("rejectedById") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
