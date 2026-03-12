# Module 14: Multi-Currency Support

## 1. Overview & Business Purpose

Enables displaying prices in multiple currencies (USD, EUR) alongside VND for international customers. VND remains the base currency for all transactions; other currencies are display-only with real-time or daily exchange rates.

## 2. Current State

**Existing code:**
- All prices stored as `Decimal(12,2)` in VND
- `src/pages/admin/AdminDashboard.tsx` — `formatVND()` helper hardcoded for VND formatting
- Product prices, order totals, shipping fees — all VND
- No currency selection UI

**What's missing:**
- Exchange rate data source
- Currency conversion logic
- Currency selector UI
- Multi-currency price display
- Currency-aware formatting throughout the app

## 3. Workflow

```
Admin sets supported currencies and rate source
  └─> System fetches daily exchange rates (or manual entry)
      └─> Customer selects display currency (header toggle)
          └─> All prices converted and displayed in selected currency
              └─> Checkout always processes in VND (base currency)
                  └─> Order confirmation shows both VND and selected currency
```

## 4. Data Model

```prisma
model ExchangeRate {
  id           String   @id @default(cuid())
  currencyCode String   // "USD", "EUR", "JPY"
  rate         Decimal  @db.Decimal(18, 8) // Rate relative to VND
  isActive     Boolean  @default(true)
  updatedAt    DateTime @updatedAt

  @@unique([currencyCode])
  @@map("exchange_rates")
}
```

## 5. API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/currencies` | Public | List active currencies with rates |
| PUT | `/currencies/:code` | ADMIN | Update exchange rate |
| POST | `/currencies/sync` | ADMIN | Fetch latest rates from external API |

## 6. Frontend Components

- `src/components/CurrencySelector.tsx` — Currency picker (header)
- `src/hooks/useCurrency.ts` — Currency context + conversion helper
- Update price display components throughout the app
- `src/components/admin/CurrencySettings.tsx` — Rate management in admin

## 7. Dependencies

- Exchange rate API (e.g., exchangerate-api.com, openexchangerates.org)
- Currency formatting library (`Intl.NumberFormat` built-in)

## 8. Priority

**Tier 4 — Nice-to-Have.** VND-only is sufficient for the domestic Vietnamese market. Multi-currency becomes relevant for international e-commerce expansion.
