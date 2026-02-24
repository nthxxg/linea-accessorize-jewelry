# PHASE 1B: Neon PostgreSQL Setup + Prisma Schema Review

**Project:** Linea Accessorize Jewelry E-Commerce  
**Date:** 24/02/2026  
**Scope:** Neon setup guide, schema review, filling gaps

---

## PART 1: NEON POSTGRESQL SETUP GUIDE

### Step 1: Create a Neon Account

1. Visit **https://neon.tech** → Click **"Sign Up"**
2. Choose a registration method (GitHub recommended for developers):
   - **GitHub** (recommended — direct integration)
   - Google Account
   - Email + Password
3. Verify your email if registering with email
4. Complete the onboarding survey (can be skipped)

### Step 2: Create a New Project

1. After logging in → Dashboard → Click **"New Project"**
2. Configure the Project:

| Field | Recommended Value |
|-------|-------------------|
| **Project name** | `linea-jewelry-dev` |
| **Postgres version** | `17` (latest stable) |
| **Cloud provider** | AWS |
| **Region** | `Asia Pacific (Singapore)` — **ap-southeast-1** (closest to Vietnam, lowest latency ~30–50ms) |

3. Click **"Create Project"** → Wait ~10 seconds

> **⚠️ IMPORTANT NOTE:** Immediately after creating the project, Neon will display **Connection Details** including the password. **Copy and save the password right away** because Neon only shows the password once. If forgotten, you must reset the password.

### Step 3: Retrieve Connection Strings for Prisma

1. In the newly created project Dashboard → Click **"Connection Details"** (left sidebar)
2. **Select "Prisma"** from the "Connection string" dropdown (default is psql)
3. Neon will display **2 connection strings**:

```
# Pooled connection (hostname contains "-pooler")
DATABASE_URL="postgresql://neondb_owner:xxxx@ep-xxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"

# Direct connection (NO "-pooler")
DIRECT_URL="postgresql://neondb_owner:xxxx@ep-xxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
```

4. **Copy both strings**

> **Explanation of the 2 URLs:**
> - **DATABASE_URL (Pooled):** Routes through the PgBouncer connection pooler → used for app runtime (queries). More efficient when handling many concurrent connections.
> - **DIRECT_URL (Direct):** Connects directly to PostgreSQL → used for `prisma migrate` because DDL statements (CREATE TABLE, ALTER TABLE) are incompatible with connection pooling.

### Step 4: Configure .env in the Project

Open the file `/backend/.env` and replace the 2 placeholder URLs:

```env
# Paste connection strings from Neon Dashboard:
DATABASE_URL="postgresql://neondb_owner:YOUR_ACTUAL_PASSWORD@ep-YOUR-ENDPOINT-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
DIRECT_URL="postgresql://neondb_owner:YOUR_ACTUAL_PASSWORD@ep-YOUR-ENDPOINT.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
```

### Step 5: Test the Connection

```bash
cd /Users/mista/src/linea-accessorize-jewelry/backend

# Test connection using Prisma
npx prisma db pull

# If successful, you will see:
# Prisma schema was successfully updated...
# (schema will be empty because the DB is new and has no tables yet)
```

If you encounter the error `P1001: Can't reach database server`, check:
- Password is correct (no special characters incorrectly escaped)
- Region in the URL matches the selected region
- `sslmode=require` is present in the URL

### Step 6: Run the First Migration

```bash
# Create migration from schema.prisma
npx prisma migrate dev --name init

# Expected output:
# ✓ Generated Prisma Client
# ✓ The following migration(s) have been created and applied:
#   migrations/20260224_init/migration.sql
```

### Step 7: Verify on Neon Dashboard

1. Go back to Neon Dashboard → **"Tables"** (left sidebar)
2. You will see all tables have been created:
   - `categories`, `brands`, `suppliers`, `users`, `products`, `orders`...
3. You can run SQL directly in the **"SQL Editor"** tab to verify

### Step 8: Generate Prisma Client

```bash
npx prisma generate
```

Prisma Client is now ready to be imported in code:
```typescript
import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()
```

---

## PART 2: NEON FREE TIER EVALUATION

### 2.1 Free Tier Specifications (updated 02/2026)

| Resource | Free Tier Limit | Assessment for the Project |
|----------|-----------------|----------------------------|
| **Storage** | 0.5 GB | ✅ Sufficient — e-commerce with ~5,000 products + orders uses only ~50–100 MB |
| **Compute hours** | 191.9 compute hours/month | ✅ Sufficient — equivalent to ~6.4h/day continuously. With auto-suspend, more than enough |
| **Branches** | 10 branches | ✅ Good — can create branches for dev/staging/testing |
| **Projects** | 1 project | ⚠️ Limited — only 1 project, but sufficient for a single learning project |
| **Compute size** | 0.25 vCPU, 1 GB RAM | ✅ Sufficient for dev — good performance for development and demo |
| **Auto-suspend** | After 5 minutes idle | ⚠️ Cold start ~0.5–1.5s on wake-up — acceptable for development |
| **History retention** | 1 day (point-in-time restore) | ⚠️ Can only restore within 24h — manual backup recommended if needed |
| **Data transfer** | Reasonable use | ✅ No hard limit for typical usage levels |

### 2.2 Advantages for the Linea Jewelry Project

1. **Zero setup complexity:** No need to install PostgreSQL locally, Docker, or manage servers
2. **Serverless auto-scaling:** Compute shuts down automatically when idle → saves compute hours
3. **Branching:** Create database branches like Git — extremely useful for testing migrations without affecting main data
4. **Built-in connection pooling (PgBouncer):** Prisma + Neon integrate well, no additional configuration needed
5. **SQL Editor on Dashboard:** Debug queries directly on the web without needing a separate tool
6. **Prisma-first support:** Neon provides dedicated guides for Prisma, with pre-formatted connection strings

### 2.3 Limitations to Be Aware Of

| Limitation | Impact | Solution |
|------------|--------|----------|
| Cold start 0.5–1.5s | First API request after idle is slow | Acceptable for dev. Production will use paid plan or always-on |
| 0.5 GB storage | May fill up if seeding large amounts of test data | Seed data conservatively, do not import tens of thousands of records |
| 1 project only | Cannot create a separate project for staging | Use Neon Branches instead (create a `staging` branch) |
| 1 day history | Data loss if accidentally deleted | Export SQL backups periodically: `pg_dump` or Neon snapshot |
| Singapore region | Latency from Vietnam ~30–50ms | Fully acceptable for development |

### 2.4 Conclusion

**Rating: 9/10 for learning and development environments**

Neon Free Tier is the optimal choice for this academic e-commerce project. 0.5 GB storage and 191.9 compute hours/month are fully sufficient for development + demo. The branching feature is a major bonus that other free alternatives (Supabase, Railway) do not offer at a comparable level.

**Quick comparison with alternatives:**

| | Neon Free | Supabase Free | Railway Free |
|--|-----------|---------------|-------------|
| Storage | 0.5 GB | 500 MB | 1 GB |
| Compute | 191.9h/month | Always-on (shared) | $5 credit/month |
| Branching | ✅ 10 branches | ❌ | ❌ |
| Prisma support | ✅ Native | ✅ Good | ✅ Good |
| Cold start | ⚠️ Yes | ❌ No (always-on) | ⚠️ Yes |
| Extra features | SQL Editor, Branching | Auth, Storage, Realtime | Redis, Cron |

---

## PART 3: CURRENT PRISMA SCHEMA REVIEW

### 3.1 What Has Been Done Well ✅

The current schema has **20 models** organized into 8 logical groups — very well structured:

- ✅ **Complete enums:** Role, OrderStatus, PaymentMethod, PaymentStatus, ProductStatus, VoucherType, InventoryType — covers all business logic
- ✅ **Self-referential Category:** `CategoryTree` relation for parent-child categories
- ✅ **Order snapshot pattern:** OrderItem stores `productName`, `productImage`, `unitPrice` at time of purchase — not affected by product changes afterward
- ✅ **Shipping info snapshot:** Order stores shipping information directly, without referencing UserAddress — correct practice
- ✅ **OrderStatusHistory:** Audit trail for all order status changes
- ✅ **Persistent cart:** CartItem with `@@unique([userId, productId])`
- ✅ **Soft delete pattern:** ProductStatus.DELETED instead of hard deletion
- ✅ **AuditLog:** Records all important system activities
- ✅ **Database indexes:** Indexes added for frequently queried fields
- ✅ **Neon dual URL:** `url` + `directUrl` correctly configured for PgBouncer

### 3.2 Identified Gaps 🔍

Comparing the current schema against **SYSTEM_ANALYSIS.md**, I identified **3 important business logic gaps:**

#### GAP 1: Missing VoucherUsage — Cannot Enforce `usageLimitPerUser`

**Problem:** The schema has `usageLimitPerUser` on the Voucher model but **no model tracks how many times each user has used a voucher**. Without this data, the condition cannot be checked.

**System Analysis reference:** Section "Promotions Management" → "Limit usage count per customer"

**Fix:** Add the `VoucherUsage` model

#### GAP 2: Missing Voucher Applicability — Cannot Apply Vouchers to Specific Categories/Products

**Problem:** The System Analysis requires vouchers to be applicable to "specific categories" and "specific products", but the current schema has no join tables for these many-to-many relationships.

**System Analysis reference:** Section "Create promotion codes/vouchers" → "Applicable conditions"

**Fix:** Add `VoucherCategory` and `VoucherProduct` join tables

#### GAP 3: Missing Notification Model — Cannot Record User Notifications

**Problem:** The System Analysis describes multiple notification types (new order for staff, status updates for customers, low-stock alerts) but the schema has no Notification model.

**System Analysis reference:** System flow Step 3 "Send notification", Staff section "Receive real-time notifications"

**Fix:** Add the `Notification` model

---

## PART 4: SCHEMA SUPPLEMENTS

The following 3 models need to be added at the end of `schema.prisma`:

### Model 1: VoucherUsage

```prisma
model VoucherUsage {
  id        String   @id @default(cuid())
  voucherId String
  voucher   Voucher  @relation(fields: [voucherId], references: [id])
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  orderId   String
  order     Order    @relation(fields: [orderId], references: [id])
  usedAt    DateTime @default(now())

  // Prevent duplicate: one voucher usage per user per order
  @@unique([voucherId, userId, orderId])
  @@index([voucherId, userId])
  @@map("voucher_usages")
}
```

**Business logic:** When a customer applies a voucher, the backend queries:
```sql
SELECT COUNT(*) FROM voucher_usages WHERE voucher_id = ? AND user_id = ?
```
This is compared against `usageLimitPerUser` to allow or deny the application.

### Model 2: VoucherCategory + VoucherProduct

```prisma
model VoucherCategory {
  id         String   @id @default(cuid())
  voucherId  String
  voucher    Voucher  @relation(fields: [voucherId], references: [id], onDelete: Cascade)
  categoryId String
  category   Category @relation(fields: [categoryId], references: [id])

  @@unique([voucherId, categoryId])
  @@map("voucher_categories")
}

model VoucherProduct {
  id        String  @id @default(cuid())
  voucherId String
  voucher   Voucher @relation(fields: [voucherId], references: [id], onDelete: Cascade)
  productId String
  product   Product @relation(fields: [productId], references: [id])

  @@unique([voucherId, productId])
  @@map("voucher_products")
}
```

**Business logic:** If a voucher has no records in `voucher_categories` and `voucher_products` → it applies to everything. If records exist → it applies only to the specified categories/products.

### Model 3: Notification

```prisma
enum NotificationType {
  ORDER_STATUS      // Order status change
  NEW_ORDER         // New order (for staff/admin)
  LOW_STOCK         // Low stock alert
  PROMOTION         // Promotion notification
  SYSTEM            // System notification
}

model Notification {
  id        String           @id @default(cuid())
  userId    String
  user      User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  type      NotificationType
  title     String
  message   String
  linkUrl   String?          // Deep link to the related resource
  isRead    Boolean          @default(false)
  createdAt DateTime         @default(now())

  @@index([userId, isRead])
  @@index([createdAt])
  @@map("notifications")
}
```

### Relations to Add to Existing Models

The following relation fields need to be added to existing models:

**User model — add:**
```prisma
voucherUsages  VoucherUsage[]
notifications  Notification[]
```

**Voucher model — add:**
```prisma
usages              VoucherUsage[]
applicableCategories VoucherCategory[]
applicableProducts   VoucherProduct[]
```

**Order model — add:**
```prisma
voucherUsage   VoucherUsage?
```

**Category model — add:**
```prisma
voucherCategories VoucherCategory[]
```

**Product model — add:**
```prisma
voucherProducts VoucherProduct[]
```

---

## PART 5: CHANGE SUMMARY

| Item | Before | After |
|------|--------|-------|
| Models | 20 | **24** (+VoucherUsage, VoucherCategory, VoucherProduct, Notification) |
| Enums | 7 | **8** (+NotificationType) |
| Gaps covered | — | usageLimitPerUser enforcement, voucher applicability, in-app notifications |

**Execution order:**
1. ✅ Set up Neon → retrieve connection strings
2. ✅ Update `.env` with actual credentials
3. ✅ Apply schema supplements (see patched schema file)
4. ✅ `npx prisma migrate dev --name init`
5. ✅ `npx prisma generate`
6. ✅ Verify tables on Neon Dashboard
