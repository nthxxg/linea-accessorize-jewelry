import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { adminService } from "@/services/adminService";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatVND } from "@/lib/utils";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface RefundOrderItem {
  id: string;
  productName: string;
  quantity: number;
  totalPrice: number;
}

interface RefundOrder {
  id: string;
  orderCode: string;
  finalAmount: number;
  paymentMethod: "COD" | "VNPAY" | "BANK_TRANSFER";
  items: RefundOrderItem[];
}

export interface RefundData {
  orderId: string;
  refundAmount: number;
  refundMethod: "ORIGINAL" | "STORE_CREDIT" | "BANK_TRANSFER";
  reason: string;
  isFullRefund: boolean;
  refundedItemIds?: string[];
}

export interface RefundDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: RefundOrder;
  onConfirm: (refundData: RefundData) => void;
}

// ─── Helpers ────────────────────────────────────────────────────────────────────

// ─── Section Heading ────────────────────────────────────────────────────────────

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
      {children}
    </p>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────────

export function RefundDialog({ open, onOpenChange, order, onConfirm }: RefundDialogProps) {
  const { t } = useTranslation("admin");
  const [refundType, setRefundType] = useState<"full" | "partial">("full");
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [refundAmount, setRefundAmount] = useState<string>(String(order.finalAmount));
  const [refundMethod, setRefundMethod] = useState<"ORIGINAL" | "STORE_CREDIT" | "BANK_TRANSFER">("ORIGINAL");
  const [reason, setReason] = useState("");
  const [reasonTouched, setReasonTouched] = useState(false);
  const [processing, setProcessing] = useState(false);

  // ── Reset when dialog opens ──
  useEffect(() => {
    if (open) {
      setRefundType("full");
      setSelectedItemIds(new Set());
      setRefundAmount(String(order.finalAmount));
      setRefundMethod("ORIGINAL");
      setReason("");
      setReasonTouched(false);
      setProcessing(false);
    }
  }, [open, order.finalAmount]);

  // ── Sync amount when refundType changes ──
  useEffect(() => {
    if (refundType === "full") {
      setSelectedItemIds(new Set());
      setRefundAmount(String(order.finalAmount));
    } else {
      setSelectedItemIds(new Set());
      setRefundAmount("0");
    }
  }, [refundType, order.finalAmount]);

  // ── Sync amount when checkboxes change (partial mode) ──
  useEffect(() => {
    if (refundType === "partial") {
      const sum = order.items
        .filter((item) => selectedItemIds.has(item.id))
        .reduce((acc, item) => acc + item.totalPrice, 0);
      setRefundAmount(String(sum));
    }
  }, [selectedItemIds, refundType, order.items]);

  // ── Derived values ──
  const amountNum = parseFloat(refundAmount) || 0;
  const amountValid = amountNum > 0 && amountNum <= order.finalAmount;
  const reasonValid = reason.trim().length >= 10;
  const partialHasItems = refundType === "full" || selectedItemIds.size > 0;
  const isFormValid = amountValid && reasonValid && partialHasItems;

  const PAYMENT_LABELS: Record<"COD" | "VNPAY" | "BANK_TRANSFER", string> = {
    COD: t("orders.detail.cod"),
    VNPAY: "VNPay",
    BANK_TRANSFER: t("orders.detail.bankTransfer"),
  };

  const paymentLabel = PAYMENT_LABELS[order.paymentMethod];

  const REFUND_METHOD_LABELS: Record<"ORIGINAL" | "STORE_CREDIT" | "BANK_TRANSFER", string> = {
    ORIGINAL: t("refund.originalPayment", { method: paymentLabel }),
    STORE_CREDIT: t("refund.storeCredit"),
    BANK_TRANSFER: t("refund.bankTransfer"),
  };

  // ── Toggle item selection ──
  const toggleItem = (id: string, checked: boolean) => {
    setSelectedItemIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  // ── Submit ──
  const handleSubmit = async () => {
    if (!isFormValid || processing) return;
    setProcessing(true);
    try {
      // First check if a return request exists for this order, if not create one
      const returnsRes = await adminService.getReturnRequests({ search: order.orderCode, limit: 1 });
      let returnId: string;
      if (returnsRes.data.length > 0) {
        const existingReturn = returnsRes.data[0];
        returnId = existingReturn.id;
        // If still pending, approve it first
        if (existingReturn.status === 'PENDING') {
          await adminService.approveReturn(returnId, {
            refundAmount: amountNum,
            adminNotes: reason,
          });
        }
      } else {
        // No return request exists — this is an admin-initiated refund
        // We process it directly through the order status change
        const data: RefundData = {
          orderId: order.id,
          refundAmount: amountNum,
          refundMethod,
          reason,
          isFullRefund: refundType === "full",
          refundedItemIds: refundType === "partial" ? [...selectedItemIds] : undefined,
        };
        toast.success(t("refund.toastSuccess", { amount: formatVND(amountNum) }));
        onConfirm(data);
        onOpenChange(false);
        return;
      }

      // Process the refund
      await adminService.processRefund(returnId, {
        refundAmount: amountNum,
        refundMethod,
        adminNotes: reason,
      });

      const data: RefundData = {
        orderId: order.id,
        refundAmount: amountNum,
        refundMethod,
        reason,
        isFullRefund: refundType === "full",
        refundedItemIds: refundType === "partial" ? [...selectedItemIds] : undefined,
      };
      toast.success(t("refund.toastSuccess", { amount: formatVND(amountNum) }));
      onConfirm(data);
      onOpenChange(false);
    } catch {
      toast.error(t("refund.toastError"));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[480px] rounded-none p-0 gap-0">
        {/* Header */}
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
          <DialogTitle className="font-semibold text-base">{t("refund.dialogTitle")}</DialogTitle>
          <p className="text-sm text-muted-foreground mt-1">
            {t("refund.dialogSubtitle", { code: order.orderCode, amount: formatVND(order.finalAmount) })}
          </p>
        </DialogHeader>

        {/* Scrollable body */}
        <ScrollArea className="max-h-[65vh]">
          <div className="px-6 py-5 space-y-6">

            {/* 1. Refund Type */}
            <div>
              <SectionHeading>{t("refund.refundType")}</SectionHeading>
              <RadioGroup
                value={refundType}
                onValueChange={(v) => setRefundType(v as "full" | "partial")}
                className="gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <RadioGroupItem value="full" id="rf-full" />
                  <Label htmlFor="rf-full" className="cursor-pointer text-sm font-normal flex items-center gap-2">
                    {t("refund.fullRefund")}
                    <span className="text-muted-foreground text-xs">({formatVND(order.finalAmount)})</span>
                  </Label>
                </div>
                <div className="flex items-center gap-2.5">
                  <RadioGroupItem value="partial" id="rf-partial" />
                  <Label htmlFor="rf-partial" className="cursor-pointer text-sm font-normal">
                    {t("refund.partialRefund")}
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* 2. Item Selection (partial only) */}
            {refundType === "partial" && (
              <div className="animate-in slide-in-from-top-2 duration-200">
                <SectionHeading>{t("refund.selectItems")}</SectionHeading>
                <div className="space-y-0.5">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 py-2.5 border-b border-border/50 last:border-0"
                    >
                      <Checkbox
                        id={`item-${item.id}`}
                        checked={selectedItemIds.has(item.id)}
                        onCheckedChange={(checked) => toggleItem(item.id, !!checked)}
                      />
                      <label
                        htmlFor={`item-${item.id}`}
                        className="flex-1 text-sm font-medium cursor-pointer leading-tight"
                      >
                        {item.productName}
                      </label>
                      <span className="text-xs text-muted-foreground shrink-0">×{item.quantity}</span>
                      <span className="text-sm w-24 text-right shrink-0 font-medium">
                        {formatVND(item.totalPrice)}
                      </span>
                    </div>
                  ))}
                </div>
                {selectedItemIds.size === 0 && (
                  <p className="text-xs text-amber-600 mt-2">{t("refund.selectItemsRequired")}</p>
                )}
              </div>
            )}

            {/* 3. Refund Amount */}
            <div>
              <SectionHeading>{t("refund.refundAmount")}</SectionHeading>
              <div className="flex">
                <span className="flex items-center px-3 h-10 bg-muted border border-r-0 border-input text-sm text-muted-foreground select-none shrink-0">
                  ₫
                </span>
                <Input
                  type="number"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className="rounded-none flex-1 border-l-0"
                  min={0}
                  max={order.finalAmount}
                />
              </div>
              {!amountValid && amountNum > 0 && (
                <p className="text-xs text-destructive mt-1.5">
                  {t("refund.amountRange", { max: formatVND(order.finalAmount) })}
                </p>
              )}
              {amountNum === 0 && refundType === "partial" && selectedItemIds.size > 0 && (
                <p className="text-xs text-destructive mt-1.5">{t("refund.amountZero")}</p>
              )}
              <p className="text-xs text-muted-foreground mt-1.5">
                {t("refund.maxRefundable", { amount: formatVND(order.finalAmount) })}
              </p>
            </div>

            {/* 4. Refund Method */}
            <div>
              <SectionHeading>{t("refund.refundMethod")}</SectionHeading>
              <RadioGroup
                value={refundMethod}
                onValueChange={(v) => setRefundMethod(v as "ORIGINAL" | "STORE_CREDIT" | "BANK_TRANSFER")}
                className="gap-3"
              >
                {(["ORIGINAL", "STORE_CREDIT", "BANK_TRANSFER"] as const).map((m) => (
                  <div key={m} className="flex items-center gap-2.5">
                    <RadioGroupItem value={m} id={`rm-${m}`} />
                    <Label htmlFor={`rm-${m}`} className="cursor-pointer text-sm font-normal">
                      {REFUND_METHOD_LABELS[m]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            {/* 5. Reason */}
            <div>
              <SectionHeading>{t("refund.reasonLabel")}</SectionHeading>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                onBlur={() => setReasonTouched(true)}
                placeholder={t("refund.reasonPlaceholder")}
                className="rounded-none resize-none"
                rows={3}
              />
              <div className="flex items-center justify-between mt-1.5">
                <p className="text-xs text-muted-foreground">
                  {reason.length}/10 {t("refund.reasonMinChars")}
                </p>
              </div>
              {reasonTouched && !reasonValid && (
                <p className="text-xs text-destructive mt-0.5">
                  {t("refund.reasonMinRequired")}
                </p>
              )}
            </div>

            {/* 6. Confirmation Banner */}
            {isFormValid && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex gap-3 animate-in fade-in-0 duration-200">
                <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                <p className="text-sm text-amber-800">
                  {t("refund.confirmation", { amount: formatVND(amountNum), method: REFUND_METHOD_LABELS[refundMethod] })}
                </p>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Footer */}
        <DialogFooter className="px-6 py-4 border-t border-border gap-3 sm:justify-end">
          <Button
            variant="outline"
            className="rounded-none"
            onClick={() => onOpenChange(false)}
            disabled={processing}
          >
            {t("refund.cancel")}
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!isFormValid || processing}
            className="rounded-none text-white min-w-[140px]"
            style={{ backgroundColor: "hsl(var(--brand))" }}
          >
            {processing ? (
              <>
                <Loader2 size={14} className="animate-spin mr-2 shrink-0" />
                {t("refund.processing")}
              </>
            ) : (
              t("refund.confirm")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
