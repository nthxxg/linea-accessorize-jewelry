-- CreateTable
CREATE TABLE "public"."return_status_history" (
    "id" TEXT NOT NULL,
    "returnRequestId" TEXT NOT NULL,
    "fromStatus" "public"."ReturnStatus",
    "toStatus" "public"."ReturnStatus" NOT NULL,
    "note" TEXT,
    "changedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "return_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "return_status_history_returnRequestId_idx" ON "public"."return_status_history"("returnRequestId");

-- AddForeignKey
ALTER TABLE "public"."return_status_history" ADD CONSTRAINT "return_status_history_returnRequestId_fkey" FOREIGN KEY ("returnRequestId") REFERENCES "public"."return_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."return_status_history" ADD CONSTRAINT "return_status_history_changedBy_fkey" FOREIGN KEY ("changedBy") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill: 1 entry initial PENDING cho mỗi return cũ (changedBy = userId của khách hàng tạo yêu cầu)
INSERT INTO "public"."return_status_history" ("id", "returnRequestId", "fromStatus", "toStatus", "note", "changedBy", "createdAt")
SELECT
  CONCAT('rsh_init_', "id"),
  "id",
  NULL,
  'PENDING',
  '[Migrated from legacy data] Khách hàng tạo yêu cầu',
  "userId",
  "createdAt"
FROM "public"."return_requests";

-- Backfill: 1 entry transition cho mỗi return đã được xử lý (status != PENDING)
INSERT INTO "public"."return_status_history" ("id", "returnRequestId", "fromStatus", "toStatus", "note", "changedBy", "createdAt")
SELECT
  CONCAT('rsh_proc_', "id"),
  "id",
  'PENDING',
  "status",
  CONCAT('[Migrated from legacy data] ', COALESCE("adminNotes", '')),
  "processedBy",
  COALESCE("processedAt", "updatedAt")
FROM "public"."return_requests"
WHERE "status" != 'PENDING';
