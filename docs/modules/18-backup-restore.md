# Module 18: Backup & Restore

## 1. Overview & Business Purpose

Provides database backup management, point-in-time restore capabilities, and data export tools. Ensures business continuity and disaster recovery for the e-commerce platform.

## 2. Current State

**Existing code:**
- Database hosted on **Neon** (PostgreSQL) — has built-in branching and point-in-time restore
- `backend/prisma/schema.prisma` — Full schema definition
- No backup management UI or API
- No data export functionality
- No backup scheduling

**What's missing:**
- Admin UI for backup management
- Scheduled backup configuration
- Data export (full database or per-table)
- Restore workflow with confirmation
- Backup status monitoring

## 3. Workflow

```
Automated Backups:
  Neon branching (built-in)
    └─> Point-in-time restore available by default
        └─> Admin dashboard shows last backup status

Manual Backups:
  Admin triggers backup
    └─> pg_dump runs on database
        └─> Backup file stored in cloud storage (S3/R2)
            └─> Admin can download or restore from backup

Data Export:
  Admin selects tables/date range
    └─> System generates CSV/JSON export
        └─> Download link provided
```

## 4. Data Model

```prisma
model BackupRecord {
  id          String   @id @default(cuid())
  type        String   // "FULL", "INCREMENTAL", "EXPORT"
  status      String   @default("PENDING") // PENDING, IN_PROGRESS, COMPLETED, FAILED
  fileUrl     String?  // Cloud storage URL
  fileSize    BigInt?  // Bytes
  tables      String[] // Tables included (empty = all)
  note        String?
  triggeredBy String?
  user        User?    @relation(fields: [triggeredBy], references: [id])
  startedAt   DateTime @default(now())
  completedAt DateTime?
  expiresAt   DateTime? // Auto-cleanup date

  @@map("backup_records")
}
```

## 5. API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/admin/backups` | ADMIN | List backup records |
| POST | `/admin/backups` | ADMIN | Trigger manual backup |
| GET | `/admin/backups/:id/download` | ADMIN | Download backup file |
| POST | `/admin/backups/:id/restore` | ADMIN | Restore from backup (with confirmation) |
| POST | `/admin/export` | ADMIN | Export specific tables as CSV/JSON |
| GET | `/admin/backups/status` | ADMIN | Neon branch status + last backup info |

## 6. Frontend Components

- `src/pages/admin/AdminBackups.tsx` — Backup management page
- `src/components/admin/BackupList.tsx` — Backup history with status indicators
- `src/components/admin/RestoreConfirmDialog.tsx` — Multi-step restore confirmation
- `src/components/admin/DataExportDialog.tsx` — Table/date range selector for export
- Add backup status indicator to `src/pages/admin/AdminSystemSettings.tsx`

## 7. Dependencies

- **Neon API** — For branch management and point-in-time restore
- **Cloud storage** — AWS S3 or Cloudflare R2 for backup file storage
- **pg_dump** — PostgreSQL backup utility (via child process)
- **node-cron** — For scheduled backups
- **archiver** — For compressing backup files

## 8. Priority

**Tier 4 — Nice-to-Have.** Neon already provides built-in point-in-time restore and branching, which covers disaster recovery. This module adds convenience (admin UI, exports) but is not critical for operations. Prioritize only if handling sensitive data at scale.
