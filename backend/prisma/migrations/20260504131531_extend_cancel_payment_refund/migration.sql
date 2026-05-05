-- AlterEnum
ALTER TYPE "public"."PaymentStatus" ADD VALUE 'REFUND_PENDING';

-- AlterTable
ALTER TABLE "public"."payments" ADD COLUMN     "refundedAt" TIMESTAMP(3);
