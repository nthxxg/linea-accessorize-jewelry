# Module 05: Return & Refund Workflow

## 1. Overview & Business Purpose

Enables customers to request returns for delivered orders and processes refunds through the original payment method. Covers the full lifecycle: return request, staff inspection, approval/rejection, stock restoration, and refund issuance.

## 2. Current State

**Existing code:**
- `backend/prisma/schema.prisma` — `OrderStatus` enum includes `RETURN_REQUESTED` and `RETURNED`
- `backend/prisma/schema.prisma` — `InventoryType` enum includes `RETURN_ADD`
- `backend/prisma/schema.prisma` — `PaymentStatus` enum includes `REFUNDED`
- `src/pages/admin/AdminOrders.tsx` — Status update UI supports transitioning to `RETURN_REQUESTED` → `RETURNED`
- `backend/src/services/orderService.ts` — Order status update logic (no return-specific handling)

**What's missing:**
- No return request API for customers
- No return reason / evidence upload
- No inspection workflow
- No refund processing integration
- No return policy enforcement (time window, conditions)

## 3. Workflow

```
Customer                    Staff/Admin                    System
   |                            |                            |
   |-- Request Return --------->|                            |
   |   (reason, photos)        |                            |
   |                           |-- Review Request ---------->|
   |                           |   (inspect evidence)        |
   |                           |                             |
   |                           |-- Approve/Reject ---------->|
   |                           |                             |-- Update OrderStatus
   |                           |                             |-- Create ReturnRecord
   |<-- Notification --------- |                             |
   |                           |                             |
   |-- Ship Return Item ------>|                             |
   |                           |-- Receive & Inspect ------->|
   |                           |                             |-- RETURN_ADD inventory
   |                           |-- Process Refund ---------->|
   |                           |                             |-- Update PaymentStatus
   |<-- Refund Confirmation ---|                             |
```

## 4. Data Model

### New Model: `ReturnRequest`
```prisma
model ReturnRequest {
  id            String       @id @default(cuid())
  orderId       String
  order         Order        @relation(fields: [orderId], references: [id])
  reason        String       // Customer's reason
  evidence      String[]     // Photo URLs
  status        ReturnStatus @default(PENDING)
  staffNotes    String?
  refundAmount  Decimal?     @db.Decimal(12, 2)
  refundedAt    DateTime?
  processedBy   String?
  processedUser User?        @relation(fields: [processedBy], references: [id])
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt

  @@map("return_requests")
}

enum ReturnStatus {
  PENDING
  APPROVED
  REJECTED
  ITEM_RECEIVED
  REFUNDED
}
```

### Modified: `Order`
- Add relation: `returnRequest ReturnRequest?`

## 5. API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/orders/:id/return` | CUSTOMER (owner) | Submit return request |
| GET | `/orders/:id/return` | CUSTOMER (owner) / STAFF / ADMIN | Get return details |
| GET | `/returns` | STAFF / ADMIN | List all return requests |
| PUT | `/returns/:id/approve` | STAFF / ADMIN | Approve return |
| PUT | `/returns/:id/reject` | STAFF / ADMIN | Reject return |
| PUT | `/returns/:id/receive` | STAFF / ADMIN | Mark item received |
| PUT | `/returns/:id/refund` | ADMIN | Process refund |

## 6. Frontend Components

- `src/pages/account/ReturnRequest.tsx` — Customer return request form
- `src/pages/admin/AdminReturns.tsx` — Staff return management list
- `src/components/admin/ReturnDetailSheet.tsx` — Return detail side panel (like order detail)
- Add return status display to `src/pages/account/OrderDetail.tsx`

## 7. Dependencies

- Image upload service (Cloudinary — already used for product images)
- Payment gateway refund APIs (VNPay refund, bank transfer reversal)
- Email notification for return status changes

## 8. Priority

**Tier 2 — Core Commerce Gap.** Essential for post-purchase customer experience. The enum infrastructure already exists; needs business logic and UI.
