
## Module 3: Refund Processing Dialog

### Context

`AdminOrders.tsx` currently has:
- A "View" button and a "PrintDocuments" button per row in the table (lines 553–591)
- The `OrderDetailSheet` sub-component for order detail
- `formatVND` helper already defined (line 100–102)
- `toast` is NOT imported — the `sonner` package is used throughout the project, so I'll import from `sonner`

**Strategy:**
1. Create `src/components/admin/RefundDialog.tsx` — standalone exported `RefundDialog` component
2. Wire it into `AdminOrders.tsx` — add a "Refund" button to the actions column for orders with `DELIVERED` or `RETURNED` status (the only states where refunds make sense), plus a trigger in the `OrderDetailSheet`

---

### Files to Create / Modify

**1. `src/components/admin/RefundDialog.tsx` — NEW**

**Props interface:**
```ts
interface RefundDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: {
    id: string;
    orderCode: string;
    finalAmount: number;
    paymentMethod: 'COD' | 'VNPAY' | 'BANK_TRANSFER';
    items: { id: string; productName: string; quantity: number; totalPrice: number; }[];
  };
  onConfirm: (refundData: RefundData) => void;
}
interface RefundData {
  orderId: string; refundAmount: number;
  refundMethod: 'ORIGINAL' | 'STORE_CREDIT' | 'BANK_TRANSFER';
  reason: string; isFullRefund: boolean; refundedItemIds?: string[];
}
```

**State:**
- `refundType: 'full' | 'partial'` — default `'full'`
- `selectedItemIds: Set<string>` — for partial mode
- `refundAmount: string` — number input value (string for controlled input)
- `refundMethod: 'ORIGINAL' | 'STORE_CREDIT' | 'BANK_TRANSFER'` — default `'ORIGINAL'`
- `reason: string`
- `reasonTouched: boolean` — for blur validation
- `processing: boolean` — spinner state

**Derived values:**
- `partialSum`: sum of `totalPrice` for items in `selectedItemIds`
- `amountNum = parseFloat(refundAmount) || 0`
- `amountValid = amountNum > 0 && amountNum <= order.finalAmount`
- `reasonValid = reason.trim().length >= 10`
- `isFormValid = amountValid && reasonValid && (refundType === 'full' || selectedItemIds.size > 0)`

**Effect:** When `refundType` changes:
- `'full'` → `setRefundAmount(String(order.finalAmount))`; `setSelectedItemIds(new Set())`
- `'partial'` → `setRefundAmount('0')`; `setSelectedItemIds(new Set())`

**Effect:** When `selectedItemIds` changes in partial mode → `setRefundAmount(String(partialSum))`

**Payment method label map:**
```ts
{ COD: 'Cash on Delivery', VNPAY: 'VNPay', BANK_TRANSFER: 'Bank Transfer' }
```

**Refund method label** (for confirmation banner):
```ts
{ ORIGINAL: `Original Payment (${paymentLabel})`, STORE_CREDIT: 'Store Credit', BANK_TRANSFER: 'Bank Transfer' }
```

**Structure:**

```
<Dialog open={open} onOpenChange={onOpenChange}>
  <DialogContent className="max-w-[480px] rounded-none p-0">
    <DialogHeader className="px-6 pt-6 pb-4 border-b">
      <DialogTitle>Process Refund</DialogTitle>
      <p className="text-sm text-muted-foreground">
        Order #ORD-2026-0312 · Original Total: ₫8,250,000
      </p>
    </DialogHeader>
    
    <ScrollArea className="max-h-[70vh]">
      <div className="px-6 py-5 space-y-6">
        {/* Section 1: Refund Type */}
        <SectionHeading>Refund Type</SectionHeading>
        <RadioGroup value={refundType} onValueChange={setRefundType}>
          <RadioItem value="full" label="Full Refund" detail={formatVND(finalAmount)} />
          <RadioItem value="partial" label="Partial Refund" />
        </RadioGroup>

        {/* Section 2: Item Selection — animated, shown only in partial mode */}
        {refundType === 'partial' && (
          <div className="space-y-2 animate-in slide-in-from-top-2 duration-200">
            <SectionHeading>Select Items to Refund</SectionHeading>
            {order.items.map(item => (
              <div key={item.id} className="flex items-center gap-3 py-2 border-b border-border/50">
                <Checkbox checked={selectedItemIds.has(item.id)} onCheckedChange={...} />
                <span className="flex-1 text-sm font-medium">{item.productName}</span>
                <span className="text-xs text-muted-foreground">×{item.quantity}</span>
                <span className="text-sm w-24 text-right">{formatVND(item.totalPrice)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Section 3: Refund Amount */}
        <SectionHeading>Refund Amount</SectionHeading>
        <div className="flex">
          <span className="flex items-center px-3 h-10 bg-muted border border-r-0 border-input text-sm">₫</span>
          <Input type="number" value={refundAmount} onChange={...} className="rounded-none flex-1" />
        </div>
        {!amountValid && amountNum !== 0 && <p className="text-xs text-destructive">...</p>}
        <p className="text-xs text-muted-foreground">Max refundable: {formatVND(finalAmount)}</p>

        {/* Section 4: Refund Method */}
        <SectionHeading>Refund Method</SectionHeading>
        <RadioGroup value={refundMethod} onValueChange={setRefundMethod}>
          <RadioItem value="ORIGINAL" label={`Original Payment Method (${paymentLabel})`} />
          <RadioItem value="STORE_CREDIT" label="Store Credit" />
          <RadioItem value="BANK_TRANSFER" label="Bank Transfer" />
        </RadioGroup>

        {/* Section 5: Reason */}
        <SectionHeading>Reason</SectionHeading>
        <Textarea value={reason} onChange={...} onBlur={() => setReasonTouched(true)} placeholder="Enter refund reason..." className="rounded-none" rows={3} />
        <p className="text-xs text-muted-foreground">{reason.length}/10 characters minimum</p>
        {reasonTouched && !reasonValid && <p className="text-xs text-destructive">Reason must be at least 10 characters</p>}

        {/* Section 6: Confirmation Banner — shown when valid */}
        {isFormValid && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex gap-3">
            <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={16} />
            <p className="text-sm text-amber-800">
              You are about to refund {formatVND(amountNum)} to the customer via {refundMethodLabel}.
            </p>
          </div>
        )}
      </div>
    </ScrollArea>

    <DialogFooter className="px-6 py-4 border-t gap-3">
      <Button variant="outline" className="rounded-none" onClick={() => onOpenChange(false)}>Cancel</Button>
      <Button disabled={!isFormValid || processing} onClick={handleSubmit}
        style={{ backgroundColor: '#C9A96E' }} className="rounded-none text-white">
        {processing ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
        Process Refund
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

**`handleSubmit`:**
```ts
setProcessing(true);
setTimeout(() => {
  const data: RefundData = { orderId: order.id, refundAmount: amountNum, refundMethod, reason, isFullRefund: refundType === 'full', refundedItemIds: [...selectedItemIds] };
  console.log('Refund processed', data);
  toast.success(`Refund of ${formatVND(amountNum)} processed successfully`);
  onConfirm(data);
  setProcessing(false);
  onOpenChange(false);
}, 2000);
```

**`ScrollArea`** from `@/components/ui/scroll-area` to prevent dialog overflow on small screens.

---

**2. `src/pages/admin/AdminOrders.tsx` — EDIT**

Add state: `refundOrder: Order | null` (line ~383)

Add import: `RefundDialog` from `@/components/admin/RefundDialog`

In the table actions column (currently lines 551–593), add a "Refund" button after "View" for orders where status is `DELIVERED` or `RETURNED`:
```tsx
{(order.orderStatus === 'DELIVERED' || order.orderStatus === 'RETURNED') && (
  <Button variant="outline" size="sm" onClick={() => setRefundOrder(order)}
    className="h-7 px-3 rounded-none text-xs text-amber-700 border-amber-300 hover:bg-amber-50">
    Refund
  </Button>
)}
```

Add `RefundDialog` at the bottom of the component JSX (after `OrderDetailSheet`):
```tsx
{refundOrder && (
  <RefundDialog
    open={!!refundOrder}
    onOpenChange={(o) => !o && setRefundOrder(null)}
    order={{
      id: refundOrder.id,
      orderCode: refundOrder.orderCode,
      finalAmount: refundOrder.finalAmount,
      paymentMethod: refundOrder.paymentMethod,
      items: refundOrder.items.map(i => ({
        id: i.id,
        productName: i.productName,
        quantity: i.quantity,
        totalPrice: i.totalPrice,
      })),
    }}
    onConfirm={(data) => {
      console.log('Refund confirmed from AdminOrders:', data);
      setRefundOrder(null);
    }}
  />
)}
```

Also add a "Refund" button inside the `OrderDetailSheet` in the existing status section, shown when the order is DELIVERED or RETURNED. This requires passing `onRefundClick` prop to the sheet.

Actually, to keep things minimal:
- Just add the Refund button in the table row for now (keeping the sheet simpler)
- The dialog uses the full `Order` type from the API, which has `id`, `orderCode`, `finalAmount`, `paymentMethod`, `items` — all available

---

### Implementation Notes

- `ScrollArea` wraps the dialog body to handle overflow gracefully on small screens
- `toast` imported from `sonner`  
- Section headings: `<p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">`
- The animated slide-in on the items section: `className="animate-in slide-in-from-top-2 duration-200"` (Tailwind animate-in is available via `tailwindcss-animate`)
- `amountNum !== 0` guard prevents showing "invalid" immediately before user types anything
- The `refundAmount` effect dependency must NOT re-trigger when user manually edits — use a `isManualEdit` ref flag OR: simply don't auto-update amount from checkbox changes if user has manually edited. Simpler: only auto-update when checkbox changes, accept that manual edits get overwritten if checkbox changes again (per spec: "Manual amount edit overrides the checkbox-calculated amount" but "Refund amount input updates live as checkboxes toggle" — so checkboxes winning over manual edit is fine per spec)
- `DialogContent` needs `className="max-w-[480px] p-0"` — the `p-0` removes default padding so sections can control their own padding
- The `DialogContent` default close button (X) in the existing `dialog.tsx` is fine — it's at `right-4 top-4`
