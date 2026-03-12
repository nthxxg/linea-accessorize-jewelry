# Module 08: Payment Gateway Configuration

## 1. Overview & Business Purpose

Manages payment gateway credentials, webhook handling, and transaction reconciliation. Allows admins to configure VNPay, bank transfer details, and COD settings from the dashboard without code changes.

## 2. Current State

**Existing code:**
- `backend/prisma/schema.prisma` — `PaymentMethod` enum (COD, VNPAY, BANK_TRANSFER), `Payment` model with `transactionId`, `PaymentStatus` enum
- `src/components/admin/PaymentGatewayConfig.tsx` — Admin UI with gateway cards for Stripe/VNPay/COD (mock data, toggle enable/disable, test connection)
- `backend/src/services/paymentService.ts` — Payment processing logic (if exists)
- `src/pages/admin/AdminSystemSettings.tsx` — Settings page rendering PaymentGatewayConfig
- `src/pages/Checkout.tsx` — Payment method selection at checkout

**What's missing:**
- No API for storing/retrieving gateway credentials
- No VNPay payment flow integration (redirect → callback → verify)
- No webhook signature verification
- No payment reconciliation tools
- No transaction retry / manual capture

## 3. Workflow

```
Customer (Checkout)           Backend                       VNPay
   |                            |                            |
   |-- Select VNPay ----------->|                            |
   |                            |-- Create Payment URL ----->|
   |<-- Redirect to VNPay -----|                            |
   |                            |                            |
   |-- Complete payment ------->|       (on VNPay site)      |
   |                            |                            |
   |                            |<-- Return URL callback ----|
   |                            |-- Verify signature ------->|
   |                            |-- Update Payment status    |
   |<-- Order confirmation -----|                            |
   |                            |                            |
   |                            |<-- IPN webhook ------------|
   |                            |-- Verify & reconcile       |
```

## 4. Data Model

### New Model: `PaymentGatewayConfig`
```prisma
model PaymentGatewayConfig {
  id          String  @id @default(cuid())
  gateway     String  @unique // "VNPAY", "BANK_TRANSFER", "COD"
  isActive    Boolean @default(false)
  environment String  @default("sandbox") // "sandbox" or "production"
  config      String  // Encrypted JSON with gateway-specific credentials
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@map("payment_gateway_configs")
}
```

### VNPay Config Shape (stored encrypted in `config`)
```json
{
  "tmnCode": "...",
  "hashSecret": "...",
  "paymentUrl": "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html",
  "returnUrl": "https://example.com/api/payments/vnpay/return",
  "ipnUrl": "https://example.com/api/payments/vnpay/ipn"
}
```

## 5. API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/payment/gateways` | ADMIN | List gateway configs (credentials masked) |
| PUT | `/payment/gateways/:gateway` | ADMIN | Update gateway config |
| POST | `/payment/gateways/:gateway/test` | ADMIN | Test gateway connection |
| POST | `/payment/vnpay/create` | CUSTOMER | Create VNPay payment URL |
| GET | `/payment/vnpay/return` | Public | VNPay return URL handler |
| POST | `/payment/vnpay/ipn` | Public (verified) | VNPay IPN webhook |
| GET | `/payment/transactions` | ADMIN | Transaction list with reconciliation status |

## 6. Frontend Components

- Update `src/components/admin/PaymentGatewayConfig.tsx` — Wire to real API for credential CRUD
- `src/components/checkout/VNPayButton.tsx` — Initiate VNPay payment flow
- `src/pages/PaymentResult.tsx` — VNPay return page (success/failure display)
- `src/pages/admin/AdminTransactions.tsx` — Transaction reconciliation view (optional)

## 7. Dependencies

- **VNPay SDK** — Official VNPay integration docs
- Encryption for credential storage (`crypto` or `@hapi/iron`)
- HTTPS required for VNPay callbacks

## 8. Priority

**Tier 2 — Core Commerce Gap.** Currently only COD works in practice. VNPay integration is essential for online payment in Vietnam. The admin UI exists but needs backend wiring.
