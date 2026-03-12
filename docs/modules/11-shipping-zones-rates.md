# Module 11 — Shipping Zones & Rates

## 1. Overview & Business Purpose

Implement a configurable shipping zones and rates system for the Vietnam market. Shipping costs vary significantly by region (HCMC local vs. northern provinces), and the business needs admin control over zone definitions, rate calculations, carrier options, and free shipping thresholds. This module replaces the current mock-data admin UI with a persisted, API-driven shipping configuration that integrates into the checkout and order flow.

## 2. Current State

### Existing code

| Asset | Path | Notes |
|-------|------|-------|
| Admin shipping config UI | `src/components/admin/ShippingConfig.tsx` | Full-featured UI with zones table, carrier cards, and free shipping rules. **All data is mock** (`INITIAL_ZONES`, `INITIAL_CARRIERS`) stored in React state — nothing persists to the backend. |
| Order model | `backend/prisma/schema.prisma` → `Order` | Has `shippingFee Decimal`, `shippingProvince String`, `shippingDistrict String`, `shippingWard String`, `shippingAddress String`. |
| Checkout page | `src/pages/Checkout.tsx` | Collects shipping address but shipping fee is either hardcoded or passed as a static value. |
| Cart store | `src/stores/cartStore.ts` | Tracks cart items but has no shipping cost calculation. |

### What the ShippingConfig UI already supports (mock only)

- **Zones management**: CRUD for zones with name, regions (from a list of 10 Vietnamese regions), base rate, per-kg rate, estimated delivery days, free shipping threshold, active toggle.
- **Carriers**: Standard (zone-based or flat rate, tracking URL pattern), Express (flat rate + surcharge multiplier), Same Day HCMC (flat rate + cutoff time).
- **Free shipping rules**: Global threshold toggle, per-zone threshold overrides, voucher free shipping toggle.
- All saves are fake (`setTimeout` + toast).

### Limitations

- No `ShippingZone` or `ShippingRate` Prisma models — zone data lives only in frontend state.
- No shipping fee calculation API — checkout cannot dynamically compute fees based on address.
- No carrier/method selection in checkout flow.
- Shipping fee on Order is set manually or hardcoded.
- No weight tracking on products (the UI references `perKgRate` but products have no `weight` field).

## 3. Workflow

### Admin zone configuration flow

1. Admin navigates to Shipping Configuration in admin panel.
2. Creates/edits shipping zones, assigning Vietnamese regions to each zone.
3. Sets base rate, per-kg rate, estimated delivery days, and free shipping threshold per zone.
4. Enables/disables carriers (Standard, Express, Same Day) with their rate configuration.
5. Configures global free shipping threshold and per-zone overrides.
6. Saves → data persisted via API to database.

### Checkout shipping calculation flow

1. Customer enters shipping address (province, district, ward) on checkout page.
2. Frontend calls `GET /api/shipping/calculate` with province and cart details.
3. Backend matches province to a shipping zone.
4. Calculates rate: `baseRate + (totalWeight * perKgRate)`. If cart total exceeds zone's free shipping threshold, fee is 0.
5. Returns available shipping methods (Standard, Express, Same Day if applicable) with calculated fees and estimated delivery dates.
6. Customer selects a shipping method → fee stored with order on submission.

### Order creation flow

1. Customer submits order with selected shipping method and calculated fee.
2. Backend validates the fee by recalculating server-side (prevents tampering).
3. Order created with `shippingFee`, `shippingMethod`, and address fields.

## 4. Data Model

### New Prisma models

```prisma
model ShippingZone {
  id                    String   @id @default(cuid())
  name                  String
  regions               String[] // Vietnamese region identifiers
  baseRate              Decimal  @db.Decimal(10, 0)
  perKgRate             Decimal  @db.Decimal(10, 0)
  estimatedDaysMin      Int
  estimatedDaysMax      Int
  freeShippingThreshold Decimal  @db.Decimal(10, 0) @default(0)
  isActive              Boolean  @default(true)
  createdAt             DateTime @default(now())
  updatedAt             DateTime @updatedAt

  rates ShippingRate[]
}

model ShippingRate {
  id             String       @id @default(cuid())
  zoneId         String
  carrierType    String       // "standard" | "express" | "same_day"
  flatRate       Decimal?     @db.Decimal(10, 0)
  surchargeMultiplier Float?  @default(1.0)
  estimatedDays  Int?
  cutoffTime     String?      // e.g. "12:00" for same-day
  isEnabled      Boolean      @default(true)
  createdAt      DateTime     @default(now())
  updatedAt      DateTime     @updatedAt

  zone ShippingZone @relation(fields: [zoneId], references: [id], onDelete: Cascade)

  @@unique([zoneId, carrierType])
}

model ShippingCarrier {
  id                 String  @id @default(cuid())
  name               String
  type               String  @unique // "standard" | "express" | "same_day"
  isEnabled          Boolean @default(true)
  trackingUrlPattern String?
  createdAt          DateTime @default(now())
  updatedAt          DateTime @updatedAt
}

model FreeShippingConfig {
  id                        String  @id @default(cuid())
  globalThreshold           Decimal @db.Decimal(10, 0) @default(500000)
  isGlobalEnabled           Boolean @default(true)
  allowVoucherFreeShipping  Boolean @default(true)
  updatedAt                 DateTime @updatedAt
}
```

### Modified Prisma models

```prisma
model Product {
  // ... existing fields ...
  weight  Float?  // Weight in grams, used for per-kg shipping calculation
}

model Order {
  // ... existing fields ...
  shippingMethod  String?  // "standard" | "express" | "same_day"
  // shippingFee already exists as Decimal
}
```

## 5. API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/shipping/zones` | Admin | List all shipping zones with their rates. |
| `POST` | `/api/shipping/zones` | Admin | Create a shipping zone. Body: `name`, `regions[]`, `baseRate`, `perKgRate`, `estimatedDaysMin`, `estimatedDaysMax`, `freeShippingThreshold`. |
| `PATCH` | `/api/shipping/zones/:id` | Admin | Update a shipping zone. |
| `DELETE` | `/api/shipping/zones/:id` | Admin | Delete a shipping zone. |
| `GET` | `/api/shipping/carriers` | Admin | List all carriers with enabled status. |
| `PATCH` | `/api/shipping/carriers/:id` | Admin | Update carrier settings (tracking URL, enabled, etc.). |
| `GET` | `/api/shipping/rates/:zoneId` | Admin | List shipping rates for a zone. |
| `PUT` | `/api/shipping/rates/:zoneId` | Admin | Upsert shipping rates for a zone (array of rate objects). |
| `GET` | `/api/shipping/calculate` | Public | Calculate shipping for a cart. Query: `province`, `cartTotal`, `totalWeight`. Returns available methods with fees and estimated days. |
| `GET` | `/api/shipping/free-shipping-config` | Admin | Get free shipping configuration. |
| `PUT` | `/api/shipping/free-shipping-config` | Admin | Update free shipping configuration (global threshold, zone overrides, voucher toggle). |

## 6. Frontend Components

### Modified components

| Component | Path | Changes |
|-----------|------|---------|
| `ShippingConfig` | `src/components/admin/ShippingConfig.tsx` | Replace `useState` mock data with React Query hooks that call shipping API endpoints. Replace `doSave` fake timeout with real API mutations. Keep existing UI structure (zones table, carrier cards, free shipping rules). |
| `Checkout` | `src/pages/Checkout.tsx` | After address entry, call `/api/shipping/calculate` and display shipping method options with prices. Store selected method in order payload. |

### New components

| Component | Path | Purpose |
|-----------|------|---------|
| `ShippingMethodSelector` | `src/components/checkout/ShippingMethodSelector.tsx` | Radio group showing available shipping methods with prices and estimated delivery dates. Rendered in checkout after address step. |
| `ShippingEstimate` | `src/components/product/ShippingEstimate.tsx` | Optional widget on product page showing estimated shipping cost for a given province (province selector + live calculation). |

### New hooks

| Hook | Path | Purpose |
|------|------|---------|
| `useShippingZones` | `src/hooks/useShippingQueries.ts` | CRUD queries/mutations for admin zone management. |
| `useShippingCalculate` | `src/hooks/useShippingQueries.ts` | Query hook for `GET /api/shipping/calculate` used in checkout. |

### New backend services

| Service | Path | Purpose |
|---------|------|---------|
| `shippingService` | `backend/src/services/shippingService.ts` | Zone matching (province → zone), rate calculation logic, free shipping threshold evaluation. |
| Shipping routes | `backend/src/routes/shipping.ts` | Express router for all `/api/shipping/*` endpoints. |

## 7. Dependencies

| Dependency | Purpose | Notes |
|------------|---------|-------|
| Vietnam provinces dataset | Map province names to shipping zones | Hardcoded list of 63 provinces/cities grouped into regions (already partially represented by `ALL_REGIONS` in `ShippingConfig.tsx`: HCMC, Hanoi, Da Nang, Can Tho, Hai Phong, Binh Duong, Dong Nai, Other Northern/Central/Southern). |

### No external services required

Shipping calculation is internal. If carrier API integration (GHTK, GHN, Viettel Post) is desired in the future, the `ShippingCarrier` model and rate type system support adding real-time carrier rate lookups.

## 8. Priority

**Tier 1 — Core Feature**

Accurate shipping fee calculation is essential for the checkout flow. The admin UI already exists and is well-structured — the primary work is building the backend persistence layer, calculation API, and connecting the existing frontend to real data. This directly impacts order revenue (customers abandoning carts due to unclear shipping costs).
