import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader2, AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatVND } from "@/lib/utils";
import { useGrnDetail } from "@/hooks/useAdminQueries";
import type { ConfirmGrnReceivedItem } from "@/services/adminService";

interface ConfirmGrnDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  grnId: string | null;
  isPending?: boolean;
  onConfirm: (receivedItems: ConfirmGrnReceivedItem[]) => void;
}

export function ConfirmGrnDialog({
  open, onOpenChange, grnId, isPending, onConfirm,
}: ConfirmGrnDialogProps) {
  const { t } = useTranslation("admin");
  const { data: grn, isLoading } = useGrnDetail(open ? grnId : null);

  // itemId → received quantity (string for input control; coerced on submit)
  const [received, setReceived] = useState<Record<string, string>>({});

  // Initialise received qty defaults whenever a new GRN is loaded
  useEffect(() => {
    if (!grn) return;
    const next: Record<string, string> = {};
    for (const item of grn.items) next[item.id] = String(item.quantity);
    setReceived(next);
  }, [grn]);

  const totals = useMemo(() => {
    if (!grn) return { ordered: 0, receivedSum: 0, varianceCount: 0 };
    let ordered = 0;
    let receivedSum = 0;
    let varianceCount = 0;
    for (const item of grn.items) {
      const recvStr = received[item.id] ?? "";
      const recv = Number(recvStr);
      const safeRecv = Number.isFinite(recv) && recv >= 0 ? recv : 0;
      ordered += item.quantity * Number(item.unitCost);
      receivedSum += safeRecv * Number(item.unitCost);
      if (safeRecv !== item.quantity) varianceCount += 1;
    }
    return { ordered, receivedSum, varianceCount };
  }, [grn, received]);

  const allValid = grn?.items.every(item => {
    const v = Number(received[item.id]);
    return Number.isInteger(v) && v >= 0;
  }) ?? false;

  const handleSubmit = () => {
    if (!grn || !allValid) return;
    const payload: ConfirmGrnReceivedItem[] = grn.items.map(item => ({
      itemId: item.id,
      receivedQuantity: Number(received[item.id]),
    }));
    onConfirm(payload);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0 gap-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
          <DialogTitle>
            {grn
              ? t("inventory.grn.confirmDialogTitle", { code: grn.grnCode })
              : t("inventory.grn.confirmButton")}
          </DialogTitle>
          <DialogDescription>{t("inventory.grn.confirmDialogDesc")}</DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[65vh]">
        {isLoading || !grn ? (
          <div className="flex justify-center py-10">
            <Loader2 size={24} className="animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="px-6 py-5 space-y-4">
            <div className="rounded-md border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>{t("inventory.grn.colProduct")}</TableHead>
                    <TableHead>{t("inventory.grn.colVariant")}</TableHead>
                    <TableHead className="text-right">{t("inventory.grn.colOrderedQty")}</TableHead>
                    <TableHead className="text-right w-32">{t("inventory.grn.colReceivedHeader")}</TableHead>
                    <TableHead className="text-right">{t("inventory.grn.colUnitPrice")}</TableHead>
                    <TableHead className="text-right">{t("inventory.grn.colReceivedTotal")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {grn.items.map(item => {
                    const recvStr = received[item.id] ?? "";
                    const recv = Number(recvStr);
                    const isVariance = Number.isFinite(recv) && recv !== item.quantity;
                    const lineTotal = (Number.isFinite(recv) && recv >= 0 ? recv : 0) * Number(item.unitCost);
                    return (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.product.name}</TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {item.variant?.sku ?? "—"}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {item.quantity}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Input
                              type="number"
                              min={0}
                              value={recvStr}
                              onChange={e => setReceived(prev => ({ ...prev, [item.id]: e.target.value }))}
                              className="h-8 w-20 text-right"
                            />
                            {isVariance && (
                              <Badge
                                variant="outline"
                                className="text-amber-700 border-amber-300 bg-amber-50 dark:text-amber-400 dark:border-amber-800 dark:bg-amber-950/30"
                              >
                                {t("inventory.grn.varianceBadge")}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {formatVND(Number(item.unitCost))}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatVND(lineTotal)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            <p className="text-xs text-muted-foreground">{t("inventory.grn.receivedQtyHelp")}</p>

            {totals.varianceCount > 0 && (
              <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
                <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                <span>{t("inventory.grn.varianceWarning", { count: totals.varianceCount })}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-md border border-border bg-muted/20 px-4 py-3">
                <p className="text-xs text-muted-foreground mb-0.5">{t("inventory.grn.totalOrdered")}</p>
                <p className="text-lg font-semibold">{formatVND(totals.ordered)}</p>
              </div>
              <div className="rounded-md border border-border bg-muted/40 px-4 py-3">
                <p className="text-xs text-muted-foreground mb-0.5">{t("inventory.grn.totalReceived")}</p>
                <p className="text-lg font-bold">{formatVND(totals.receivedSum)}</p>
              </div>
            </div>
          </div>
        )}
        </ScrollArea>

        <DialogFooter className="px-6 py-4 border-t border-border">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            {t("inventory.grn.deleteDialogCancel")}
          </Button>
          <Button
            className="bg-green-600 hover:bg-green-700 text-white"
            disabled={!grn || !allValid || isPending}
            onClick={handleSubmit}
          >
            {isPending ? (
              <><Loader2 size={14} className="animate-spin mr-2" />{t("inventory.grn.confirmingButton")}</>
            ) : (
              t("inventory.grn.confirmSubmitButton")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
