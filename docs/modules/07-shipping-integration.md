# Module 07: Shipping Integration

## 1. Overview & Business Purpose

Integrates with Vietnamese shipping carriers (GHN, GHTK, VNPost) for automated shipping rate calculation, label generation, order dispatch, and real-time tracking. Replaces the current manual tracking number entry.

## 2. Current State

**Existing code:**
- `backend/prisma/schema.prisma` — `Order.trackingNumber` (plain String?)
- `src/components/admin/ShippingConfig.tsx` — Admin UI for shipping configuration (mock data, carrier toggles, zone settings)
- `src/pages/admin/AdminOrders.tsx` — Order management with status updates
- `src/pages/admin/AdminSystemSettings.tsx` — Settings page (renders ShippingConfig)
- `src/pages/account/OrderDetail.tsx` — Customer order view (shows tracking number as text)

**What's missing:**
- No carrier API integration
- No automated rate calculation at checkout
- No shipping label generation
- No tracking webhook handlers
- No estimated delivery date calculation

## 3. Workflow

```
Checkout                      Staff                         Carrier API
   |                            |                              |
   |-- Select shipping -------->|                              |
   |   (auto-calculated rate)   |                              |
   |                            |                              |
   |                            |-- Create Shipment ---------->|
   |                            |   (after CONFIRMED status)   |-- Returns: tracking#, label
   |                            |                              |
   |                            |<-- Print Label --------------|
   |                            |                              |
   |                            |-- Hand off package --------->|
   |                            |                              |
   |                            |<-- Webhook: status update ---|
   |                            |   (picked up, in transit,    |
   |                            |    delivered)                |
```

## 4. Data Model

### New Model: `Shipment`
```prisma
model Shipment {
  id              String   @id @default(cuid())
  orderId         String   @unique
  order           Order    @relation(fields: [orderId], references: [id])
  carrier         String   // "GHN", "GHTK", "VNPOST"
  trackingNumber  String?
  shippingLabelUrl String?
  estimatedDelivery DateTime?
  shippingFee     Decimal  @db.Decimal(12, 2)
  weight          Int?     // grams
  status          String   @default("PENDING") // PENDING, PICKED_UP, IN_TRANSIT, DELIVERED, FAILED
  rawWebhookData  String?  // Last webhook payload (JSON)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@map("shipments")
}
```

### New Model: `CarrierConfig`
```prisma
model CarrierConfig {
  id          String  @id @default(cuid())
  carrier     String  @unique // "GHN", "GHTK", "VNPOST"
  apiKey      String  // Encrypted
  shopId      String?
  isActive    Boolean @default(false)
  environment String  @default("sandbox") // "sandbox" or "production"

  @@map("carrier_configs")
}
```

## 5. API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/shipping/calculate` | Public | Calculate rates for cart (at checkout) |
| POST | `/orders/:id/shipment` | STAFF / ADMIN | Create shipment with carrier |
| GET | `/orders/:id/shipment` | CUSTOMER (owner) / STAFF / ADMIN | Get shipment details |
| POST | `/webhooks/shipping/:carrier` | Public (verified) | Carrier webhook receiver |
| GET | `/shipping/carriers` | ADMIN | List carrier configs |
| PUT | `/shipping/carriers/:carrier` | ADMIN | Update carrier config |

## 6. Frontend Components

- Update `src/components/admin/ShippingConfig.tsx` — Wire to real API, add credential management
- `src/components/checkout/ShippingMethodSelector.tsx` — Rate selection at checkout
- `src/components/admin/ShipmentPanel.tsx` — Create shipment + print label in order detail
- Update `src/pages/account/OrderDetail.tsx` — Live tracking display with carrier link

## 7. Dependencies

- **GHN API** — https://api.ghn.vn (most popular in Vietnam)
- **GHTK API** — https://services.giaohangtietkiem.vn
- **VNPost API** — For postal service option
- Encryption library for API key storage (e.g., `crypto` built-in)

## 8. Priority

**Tier 2 — Core Commerce Gap.** Shipping is fundamental to e-commerce. The admin UI already exists but uses mock data. Requires carrier API accounts for implementation.
