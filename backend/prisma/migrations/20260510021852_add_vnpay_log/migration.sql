-- CreateEnum
CREATE TYPE "public"."VNPayLogEndpoint" AS ENUM ('IPN', 'RETURN');

-- CreateEnum
CREATE TYPE "public"."VNPayLogAction" AS ENUM ('MARKED_PAID', 'DUPLICATE', 'AMOUNT_MISMATCH', 'INVALID_SIGNATURE', 'ORDER_NOT_FOUND', 'PAYMENT_FAILED', 'PAID_AFTER_CANCEL', 'DISPLAY_ONLY');

-- CreateTable
CREATE TABLE "public"."vnpay_logs" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT,
    "vnpTxnRef" TEXT NOT NULL,
    "vnpTransactionNo" TEXT,
    "vnpResponseCode" TEXT,
    "vnpAmount" TEXT,
    "rawQuery" JSONB NOT NULL,
    "signatureValid" BOOLEAN NOT NULL,
    "endpoint" "public"."VNPayLogEndpoint" NOT NULL,
    "action" "public"."VNPayLogAction" NOT NULL,
    "rspCode" TEXT,
    "rspMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vnpay_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vnpay_logs_vnpTxnRef_idx" ON "public"."vnpay_logs"("vnpTxnRef");

-- CreateIndex
CREATE INDEX "vnpay_logs_paymentId_idx" ON "public"."vnpay_logs"("paymentId");

-- CreateIndex
CREATE INDEX "vnpay_logs_createdAt_idx" ON "public"."vnpay_logs"("createdAt");

-- AddForeignKey
ALTER TABLE "public"."vnpay_logs" ADD CONSTRAINT "vnpay_logs_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "public"."payments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
