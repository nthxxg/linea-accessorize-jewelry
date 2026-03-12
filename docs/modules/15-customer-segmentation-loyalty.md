# Module 15: Customer Segmentation & Loyalty Program

## 1. Overview & Business Purpose

Implements a points-based loyalty program with tiered rewards. Customers earn points on purchases and redeem them for discounts. Admins can segment customers by behavior (spend level, frequency) for targeted marketing.

## 2. Current State

**Existing code:**
- `backend/prisma/schema.prisma` — `User` model (no loyalty fields), `Voucher` model (discount codes)
- `src/pages/admin/AdminCustomers.tsx` — Customer list (basic info only)
- `src/pages/account/AccountDashboard.tsx` — Customer account overview
- No loyalty, points, or tier models exist

**What's missing:**
- Loyalty program configuration
- Points earning and redemption system
- Customer tier system (Bronze → Silver → Gold → Platinum)
- Segment-based targeting
- Points history and balance display

## 3. Workflow

```
Admin configures loyalty program
  └─> Set points earning rate (e.g., 1 point per 10,000 VND)
      └─> Define tiers and benefits
          └─> Customer places order → earns points (after delivery)
              └─> Customer reaches tier threshold → auto-upgrade
                  └─> Customer redeems points at checkout
                      └─> Points deducted, discount applied
```

## 4. Data Model

```prisma
model LoyaltyTier {
  id              String  @id @default(cuid())
  name            String  // "Bronze", "Silver", "Gold", "Platinum"
  minPoints       Int     // Points threshold to reach this tier
  pointsMultiplier Decimal @db.Decimal(3, 2) @default(1.00) // e.g., 1.5x for Gold
  benefits        String? // JSON description of tier benefits
  displayOrder    Int     @default(0)

  @@map("loyalty_tiers")
}

model PointTransaction {
  id          String   @id @default(cuid())
  userId      String
  user        User     @relation(fields: [userId], references: [id])
  points      Int      // Positive = earned, Negative = redeemed
  type        String   // "EARN", "REDEEM", "EXPIRE", "ADJUST"
  description String?
  orderId     String?
  order       Order?   @relation(fields: [orderId], references: [id])
  createdAt   DateTime @default(now())

  @@index([userId])
  @@map("point_transactions")
}
```

### Modified: `User`
- Add `loyaltyPoints Int @default(0)` — Current balance
- Add `lifetimePoints Int @default(0)` — Total ever earned (for tier calculation)

## 5. API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/loyalty/me` | CUSTOMER | Get points balance, tier, history |
| GET | `/loyalty/tiers` | Public | List loyalty tiers and benefits |
| POST | `/loyalty/redeem` | CUSTOMER | Redeem points at checkout |
| GET | `/admin/loyalty/config` | ADMIN | Get loyalty program config |
| PUT | `/admin/loyalty/config` | ADMIN | Update earning rates, tiers |
| POST | `/admin/loyalty/adjust` | ADMIN | Manual points adjustment |
| GET | `/admin/customers/segments` | ADMIN | Customer segments by behavior |

## 6. Frontend Components

- `src/components/loyalty/LoyaltyBadge.tsx` — Tier badge display
- `src/components/loyalty/PointsHistory.tsx` — Points transaction list
- `src/pages/account/LoyaltyDashboard.tsx` — Customer loyalty overview
- `src/components/checkout/PointsRedemption.tsx` — Points redemption at checkout
- `src/pages/admin/AdminLoyalty.tsx` — Program configuration
- Update `src/pages/admin/AdminCustomers.tsx` — Show tier, points, segments

## 7. Dependencies

- Cron job for points expiration (e.g., `node-cron`)
- Points earned after order delivery (webhook/event on status change)

## 8. Priority

**Tier 4 — Nice-to-Have.** Loyalty programs drive repeat purchases in jewelry. However, requires a critical mass of customers to be effective. Build after core commerce is solid.
