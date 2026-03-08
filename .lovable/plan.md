
## Modules 14 & 15: Payment Gateway Config + Shipping Configuration

### Context Summary

`AdminSystemSettings.tsx` (629 lines) has a payment tab (lines 359–408) and shipping tab (lines 410–472) with basic content. The approach is to:
1. Create two new standalone components: `PaymentGatewayConfig.tsx` and `ShippingConfig.tsx`  
2. Replace the existing payment and shipping tab content in `AdminSystemSettings.tsx` with these components
3. No new routes needed — both render inside the existing settings page

Existing shared helpers in AdminSystemSettings (`SecretInput`, `SaveButton`, `Section`) can be reused since both new components live in the same page file OR replicated inside the new components (safer, since they're standalone exports).

---

### Files to Create / Modify

**1. `src/components/admin/PaymentGatewayConfig.tsx` — NEW**

Props: none (self-contained with mock state)

**State:**
- Per-gateway: `stripeEnabled`, `vnpayEnabled`, `codEnabled` (booleans)
- Stripe: `stripePubKey`, `stripeSecKey`, `stripeWebhook`, `stripeMode: 'live'|'test'`, `stripeTestStatus: 'idle'|'loading'|'ok'|'fail'`
- VNPay: `vnTerminalId`, `vnMerchantId`, `vnSecret`, `vnApiUrl` (default: `"https://sandbox.vnpayment.vn/paymentv2/vpcpay.html"`), `vnTestStatus`
- COD: `codFee`, `codMaxAmount`, `codRegions: string[]`
- General: `defaultCurrency: 'VND'|'USD'`, `taxRate: string`, `invoicePrefix: string`
- `saving: Record<string, boolean>`, `disableAlert: {open, gateway, onConfirm} | null`

**Gateway Cards structure** — each is a `<Card className="rounded-2xl shadow-sm border">`:

Card header row: branded name + connection badge + Switch  
- When Switch goes from on→off: show `AlertDialog` confirming disable before applying  
- Connection badge: green "Connected" if enabled+configured, gray "Not configured" if enabled+empty, red "Error" if testStatus=fail

**Stripe Card** (expanded when enabled):
- Publishable Key: `<Input type="text" className="font-mono" placeholder="pk_live_..."/>`  
- Secret Key: `<SecretInput placeholder="sk_live_..."/>`  
- Webhook Secret: `<SecretInput placeholder="whsec_..."/>`  
- Mode RadioGroup: `Live` (green dot) | `Test` (amber dot)  
- "Test Connection" Button (outline, `<Zap>` icon) → 2s loading → updates `stripeTestStatus`
- "Save" gold button → 1s spinner → toast

**VNPay Card** (expanded when enabled):
- Terminal ID, Merchant ID (text Inputs)
- Secret Key (SecretInput)
- API URL (Input, pre-filled)
- Test Connection + Save same as Stripe

**COD Card** (expanded when enabled):
- COD Fee (₫ number Input)
- Max Amount (₫ number Input, placeholder "No limit")
- Available Regions: checkbox list (6 regions) using `<Checkbox>` + `<Label>` in a 2-col grid

**General Settings** section below a `<Separator>`:
- Currency Select (VND/USD)
- Tax Rate Input (number)
- Invoice Prefix Input
- "Save General Settings" gold button

**Unsaved changes indicator**: track `isDirty` boolean. When true, show small amber dot `<span className="w-2 h-2 rounded-full bg-amber-400"/>` next to the tab label. This is passed out via a callback prop `onDirtyChange?: (dirty: boolean) => void`.

---

**2. `src/components/admin/ShippingConfig.tsx` — NEW**

Props: none (self-contained)

**State:**
- `zones: ShippingZone[]` — 4 mock zones
- `zoneDialogOpen`, `editingZone: ShippingZone | null`
- `deleteAlertZone: ShippingZone | null`
- `carriers: ShippingCarrier[]` — 3 mock carriers (standard/express/same_day)
- `carrierDisableAlert: {carrier, onConfirm} | null`
- `freeShipping: FreeShippingRules`
- `saving: Record<string, boolean>`

**Section 1 — Shipping Zones:**

Header row: "Shipping Zones" h3 + "Add Zone" small gold Button (`<Plus>`)

Table (`rounded-2xl shadow-sm border`):
| Zone Name | Regions | Base Rate | Est. Days | Status | Actions |
- Regions shown as truncated list: first 2 + "+ N more" if >2
- Status: `<Switch checked={zone.isActive}/>` (toggle inline, no confirm needed)
- Actions: `<DropdownMenu>` with Edit (opens dialog pre-filled) + Delete (opens AlertDialog)

**Add/Edit Zone Dialog** (`max-w-[520px]`):
- Zone Name Input
- Regions: scrollable `max-h-[200px]` div with 2-col checkbox grid (10 regions)
- Base Rate ₫ Input + Per kg Rate ₫ Input side by side
- Min days – Max days inputs side by side
- Free Shipping Threshold ₫ Input
- Active Switch
- Footer: Cancel + Save → updates zones array in state, closes dialog

**Delete Alert**: "Delete zone '[name]'? Orders to these regions will use the default rate."

**Section 2 — Shipping Carriers:**

3-col responsive grid (`grid-cols-1 md:grid-cols-3 gap-4`)

Each carrier Card (`rounded-2xl border shadow-sm`):
- Header: icon + title + Switch (disable → AlertDialog)
- Expanded config per carrier type:
  - Standard: tracking URL Input + rate type RadioGroup ("Use zone rates" | "Flat rate" → ₫ Input)
  - Express: flat rate ₫ Input + estimated days Input + surcharge multiplier Input (e.g., 1.5)
  - Same Day: flat rate ₫ Input + cutoff time Select + "Ho Chi Minh City only" label
- "Save" gold small button at bottom of each card

**Section 3 — Free Shipping Rules:**

Under a `<Separator>` heading:
- Global threshold: ₫ Input + "Apply globally" Switch
- Per-zone overrides: simple table with zone name + editable threshold Input per row
- Promo switch: "Allow voucher codes to grant free shipping"
- "Save All Settings" gold full-width Button at very bottom

---

**3. `src/pages/admin/AdminSystemSettings.tsx` — EDIT**

Replace the payment tab content block (lines 359–408):
```tsx
{activeTab === "payment" && (
  <PaymentGatewayConfig />
)}
```

Replace the shipping tab content block (lines 410–472):
```tsx
{activeTab === "shipping" && (
  <ShippingConfig />
)}
```

Add imports at top:
```tsx
import { PaymentGatewayConfig } from "@/components/admin/PaymentGatewayConfig";
import { ShippingConfig } from "@/components/admin/ShippingConfig";
```

Remove now-unused state variables (`codEnabled`, `codFee`, `vnpayEnabled`, `vnpayMerchant`, `vnpaySecret`, `stripeEnabled`, `stripePubKey`, `stripeSecKey`, `baseFee`, `freeThresh`, `zones`/zone handlers) — or leave them (they won't cause errors, just dead code). Cleaner to remove.

---

### Implementation Notes

- `toast` from `sonner` for all save/test success messages
- `AlertDialog` for: disabling a gateway, deleting a zone, disabling a carrier
- `SecretInput` replicated inside each new component (or re-export from a shared utility file — but simpler to keep inline)
- Mock zones: Southern Vietnam (HCMC, Binh Duong, Dong Nai), Northern Vietnam (Hanoi, Hai Phong), Central Vietnam (Da Nang, Hue), National (all)
- Mock carriers: Standard enabled, Express enabled, Same Day disabled
- `formatVND(n: number) = new Intl.NumberFormat('vi-VN').format(n)` for display
- Checkbox regions array: `['Ho Chi Minh City', 'Hanoi', 'Da Nang', 'Can Tho', 'Hai Phong', 'Binh Duong', 'Dong Nai', 'Other Northern', 'Other Central', 'Other Southern']`
- Test Connection simulation: `setStatus('loading') → setTimeout 2000 → setStatus('ok')`
- "Unsaved changes" amber dot: track with a simple `isDirty` state set on any input change, cleared on save
