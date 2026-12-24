import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatVND } from "@/lib/utils";
import type { RefundMethod } from "@/types/api.types";

// ─── Shared footer ────────────────────────────────────────────────

function DialogButtons({
  onClose,
  onSubmit,
  submitLabel,
  submitDisabled,
  isSubmitting,
}: {
  onClose: () => void;
  onSubmit: () => void;
  submitLabel: string;
  submitDisabled: boolean;
  isSubmitting: boolean;
}) {
  const { t } = useTranslation("admin");
  return (
    <DialogFooter className="gap-2 sm:justify-end">
      <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
        {t("returns.dialog.dismiss")}
      </Button>
      <Button
        onClick={onSubmit}
        disabled={submitDisabled || isSubmitting}
        className="min-w-[140px] text-white"
        style={{ backgroundColor: "hsl(var(--brand))" }}
      >
        {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : submitLabel}
      </Button>
    </DialogFooter>
  );
}

// ─── Shared refund amount check (backend enforces the same limits) ─

function getAmountError(amount: number, maxRefund: number) {
  if (!Number.isInteger(amount) || amount <= 0) return "returns.dialog.amountInvalid";
  if (amount > maxRefund) return "returns.dialog.amountTooHigh";
  return null;
}

function AmountHint({ id, maxRefund, error }: { id: string; maxRefund: number; error: string | null }) {
  const { t } = useTranslation("admin");
  return (
    <div id={id} className="text-xs mt-1.5 space-y-1">
      <p className="text-muted-foreground">{t("returns.dialog.maxRefund", { amount: formatVND(maxRefund) })}</p>
      {error && <p className="text-destructive">{t(error)}</p>}
    </div>
  );
}

// ─── Approve ──────────────────────────────────────────────────────

export interface ApprovePayload {
  refundAmount: number;
  adminNotes?: string;
}

export function ApproveReturnDialog({
  open,
  onOpenChange,
  defaultRefundAmount,
  maxRefund,
  onSubmit,
  isSubmitting,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultRefundAmount: number;
  maxRefund: number;
  onSubmit: (payload: ApprovePayload) => void;
  isSubmitting: boolean;
}) {
  const { t } = useTranslation("admin");
  const [amount, setAmount] = useState(String(defaultRefundAmount));
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (open) {
      setAmount(String(defaultRefundAmount));
      setNotes("");
    }
  }, [open, defaultRefundAmount]);

  const amountNum = Number(amount);
  const amountError = getAmountError(amountNum, maxRefund);
  const valid = !amountError;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("returns.dialog.approve.title")}</DialogTitle>
          <DialogDescription>{t("returns.dialog.approve.description")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <Label htmlFor="approve-amount">{t("returns.dialog.approve.refundLabel")}</Label>
            <Input
              id="approve-amount"
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-invalid={!!amountError}
              aria-describedby="approve-amount-hint"
            />
            <AmountHint id="approve-amount-hint" maxRefund={maxRefund} error={amountError} />
          </div>
          <div>
            <Label htmlFor="approve-notes">{t("returns.dialog.approve.notesLabel")}</Label>
            <Textarea
              id="approve-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("returns.dialog.approve.notesPlaceholder")}
              rows={3}
            />
          </div>
        </div>

        <DialogButtons
          onClose={() => onOpenChange(false)}
          onSubmit={() => onSubmit({ refundAmount: amountNum, adminNotes: notes.trim() || undefined })}
          submitLabel={t("returns.dialog.approve.submit")}
          submitDisabled={!valid}
          isSubmitting={isSubmitting}
        />
      </DialogContent>
    </Dialog>
  );
}

// ─── Reject / Cancel (shared shape: adminNotes required) ──────────

function NotesRequiredDialog({
  open,
  onOpenChange,
  title,
  description,
  notesLabel,
  notesPlaceholder,
  submitLabel,
  onSubmit,
  isSubmitting,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  notesLabel: string;
  notesPlaceholder: string;
  submitLabel: string;
  onSubmit: (notes: string) => void;
  isSubmitting: boolean;
}) {
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (open) setNotes("");
  }, [open]);

  const valid = notes.trim().length >= 5;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-2 py-2">
          <Label htmlFor="notes">{notesLabel}</Label>
          <Textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={notesPlaceholder}
            rows={4}
          />
        </div>

        <DialogButtons
          onClose={() => onOpenChange(false)}
          onSubmit={() => onSubmit(notes.trim())}
          submitLabel={submitLabel}
          submitDisabled={!valid}
          isSubmitting={isSubmitting}
        />
      </DialogContent>
    </Dialog>
  );
}

export function RejectReturnDialog(props: Omit<Parameters<typeof NotesRequiredDialog>[0], "title" | "description" | "notesLabel" | "notesPlaceholder" | "submitLabel">) {
  const { t } = useTranslation("admin");
  return (
    <NotesRequiredDialog
      {...props}
      title={t("returns.dialog.reject.title")}
      description={t("returns.dialog.reject.description")}
      notesLabel={t("returns.dialog.reject.notesLabel")}
      notesPlaceholder={t("returns.dialog.reject.notesPlaceholder")}
      submitLabel={t("returns.dialog.reject.submit")}
    />
  );
}

export function CancelReturnDialog(props: Omit<Parameters<typeof NotesRequiredDialog>[0], "title" | "description" | "notesLabel" | "notesPlaceholder" | "submitLabel">) {
  const { t } = useTranslation("admin");
  return (
    <NotesRequiredDialog
      {...props}
      title={t("returns.dialog.cancel.title")}
      description={t("returns.dialog.cancel.description")}
      notesLabel={t("returns.dialog.cancel.notesLabel")}
      notesPlaceholder={t("returns.dialog.cancel.notesPlaceholder")}
      submitLabel={t("returns.dialog.cancel.submit")}
    />
  );
}

// ─── Refund ───────────────────────────────────────────────────────

export interface RefundPayload {
  refundAmount: number;
  refundMethod: RefundMethod;
  adminNotes?: string;
}

export function ProcessRefundDialog({
  open,
  onOpenChange,
  defaultRefundAmount,
  maxRefund,
  onSubmit,
  isSubmitting,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultRefundAmount: number;
  maxRefund: number;
  onSubmit: (payload: RefundPayload) => void;
  isSubmitting: boolean;
}) {
  const { t } = useTranslation("admin");
  const [amount, setAmount] = useState(String(defaultRefundAmount));
  const [method, setMethod] = useState<RefundMethod>("ORIGINAL");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (open) {
      setAmount(String(defaultRefundAmount));
      setMethod("ORIGINAL");
      setNotes("");
    }
  }, [open, defaultRefundAmount]);

  const amountNum = Number(amount);
  const amountError = getAmountError(amountNum, maxRefund);
  const valid = !amountError && !!method;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("returns.dialog.refund.title")}</DialogTitle>
          <DialogDescription>{t("returns.dialog.refund.description")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <Label htmlFor="refund-amount">{t("returns.dialog.refund.refundLabel")}</Label>
            <Input
              id="refund-amount"
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-invalid={!!amountError}
              aria-describedby="refund-amount-hint"
            />
            <AmountHint id="refund-amount-hint" maxRefund={maxRefund} error={amountError} />
          </div>
          <div>
            <Label htmlFor="refund-method">{t("returns.dialog.refund.methodLabel")}</Label>
            <Select value={method} onValueChange={(v) => setMethod(v as RefundMethod)}>
              <SelectTrigger id="refund-method">
                <SelectValue placeholder={t("returns.dialog.refund.methodPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ORIGINAL">{t("returns.refundMethod.ORIGINAL")}</SelectItem>
                <SelectItem value="STORE_CREDIT">{t("returns.refundMethod.STORE_CREDIT")}</SelectItem>
                <SelectItem value="BANK_TRANSFER">{t("returns.refundMethod.BANK_TRANSFER")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="refund-notes">{t("returns.dialog.refund.notesLabel")}</Label>
            <Textarea
              id="refund-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("returns.dialog.refund.notesPlaceholder")}
              rows={3}
            />
          </div>
        </div>

        <DialogButtons
          onClose={() => onOpenChange(false)}
          onSubmit={() =>
            onSubmit({ refundAmount: amountNum, refundMethod: method, adminNotes: notes.trim() || undefined })
          }
          submitLabel={t("returns.dialog.refund.submit")}
          submitDisabled={!valid}
          isSubmitting={isSubmitting}
        />
      </DialogContent>
    </Dialog>
  );
}
