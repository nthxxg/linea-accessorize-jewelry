import { useState, useMemo } from "react";
import { format } from "date-fns";
import { useTranslation } from "react-i18next";
import {
  getMaterialLabel as getConstantsMaterialLabel,
  getMaterialColor as getConstantsMaterialColor,
} from "@/constants/materials";
import { getSizeCategoryKey } from "@/constants/sizes";
import {
  CheckCircle,
  XCircle,
  Eye,
  Loader2,
  Package,
} from "lucide-react";
import { cn, formatVND } from "@/lib/utils";
import { getErrorMessage } from "@/services/apiClient";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
  useAdminProducts,
  useAdminProduct,
  useUpdateProduct,
} from "@/hooks/useAdminQueries";
import { usePermission } from "@/hooks/usePermission";
import type { ProductListItem } from "@/types/api.types";

// ─── Helpers ───────────────────────────────────────────────────────────────────

// ─── Component ─────────────────────────────────────────────────────────────────

export default function ProductApprovalWorkflow() {
  const { t } = useTranslation("admin");
  const { can } = usePermission();
  const canPublish = can("product:publish");

  const { data: pendingData, isLoading, isError, error } = useAdminProducts({
    status: "PENDING_APPROVAL",
    limit: 50,
  });
  const updateProduct = useUpdateProduct();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [approveAlertOpen, setApproveAlertOpen] = useState(false);

  const { data: reviewProduct, isLoading: reviewLoading } = useAdminProduct(
    selectedId ?? undefined
  );

  const products = pendingData?.data ?? [];

  // ── Derive materials & sizes from variant attributes (same as ProductInfo.tsx) ──
  const apiMaterials = reviewProduct?.materials ?? [];
  const apiSizes = reviewProduct?.sizes ?? [];
  const variants = reviewProduct?.variants ?? [];
  const hasVariants = (reviewProduct?.hasVariants ?? false) && variants.length > 0;

  const { displayMaterials, displaySizes } = useMemo(() => {
    // Extract from variant attributes
    const matSet = new Set<string>();
    const sizeSet = new Set<string>();
    if (hasVariants) {
      for (const v of variants) {
        for (const attr of v.attributes) {
          if (attr.name === "Material") matSet.add(attr.value);
          if (attr.name === "Size") sizeSet.add(attr.value);
        }
      }
    }
    const variantMaterials = Array.from(matSet);
    // Preserve size ordering from product's size records when available
    const knownSizes = apiSizes.map((s) => s.value);
    const variantSizes = knownSizes.length > 0
      ? knownSizes.filter((s) => sizeSet.has(s))
      : Array.from(sizeSet);

    // Priority: variant attributes first, then direct Material/Size records
    const dm = (hasVariants && variantMaterials.length > 0)
      ? variantMaterials
      : apiMaterials.filter((m) => m.isActive).map((m) => m.value);
    const ds = hasVariants
      ? variantSizes
      : apiSizes.filter((s) => s.isActive).map((s) => s.value);

    return { displayMaterials: dm, displaySizes: ds };
  }, [hasVariants, variants, apiMaterials, apiSizes]);

  // Label & color lookups: product materials first, then hardcoded constants
  const materialLabelMap = useMemo(() => new Map(apiMaterials.map((m) => [m.value, m.label])), [apiMaterials]);
  const materialColorMap = useMemo(() => new Map(apiMaterials.map((m) => [m.value, m.colorHex])), [apiMaterials]);
  const getMaterialLabel = (value: string) => materialLabelMap.get(value) ?? getConstantsMaterialLabel(value);
  const getMaterialColor = (value: string) => materialColorMap.get(value) ?? getConstantsMaterialColor(value);

  const openReview = (p: ProductListItem) => {
    setSelectedId(p.id);
    setActiveImageIdx(0);
    setRejectMode(false);
    setRejectReason("");
    setReviewOpen(true);
  };

  const closeReview = () => {
    setReviewOpen(false);
    setRejectMode(false);
    setRejectReason("");
    setSelectedId(null);
  };

  const handleApproveConfirm = async () => {
    if (!selectedId) return;
    try {
      await updateProduct.mutateAsync({ id: selectedId, payload: { status: "ACTIVE" } });
      toast.success(t("approval.toastApproveSuccess"), {
        description: t("approval.toastApproveSuccessDesc", { name: reviewProduct?.name }),
      });
      setApproveAlertOpen(false);
      closeReview();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleRejectConfirm = async () => {
    if (!selectedId || rejectReason.trim().length < 10) return;
    try {
      await updateProduct.mutateAsync({ id: selectedId, payload: { status: "DRAFT" } });
      toast.error(t("approval.toastRejectTitle"), {
        description: t("approval.toastRejectDesc", { name: reviewProduct?.name }),
      });
      closeReview();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const rejectValid = rejectReason.trim().length >= 10;
  const loading = updateProduct.isPending;

  // ── Loading State ──
  if (isLoading) {
    return (
      <div className="bg-background rounded-2xl shadow-sm border border-border overflow-hidden">
        <div className="p-5 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="w-12 h-12 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-8 w-20" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── Error State ──
  if (isError) {
    return (
      <div className="bg-background rounded-2xl shadow-sm border border-border flex flex-col items-center justify-center py-20 gap-3">
        <XCircle size={48} className="text-destructive" strokeWidth={1.5} />
        <p className="text-base font-medium text-foreground">{t("approval.errorHeading")}</p>
        <p className="text-sm text-muted-foreground">{getErrorMessage(error)}</p>
      </div>
    );
  }

  // ── Empty State ──
  if (products.length === 0) {
    return (
      <div className="bg-background rounded-2xl shadow-sm border border-border flex flex-col items-center justify-center py-20 gap-3">
        <CheckCircle size={48} className="text-green-500" strokeWidth={1.5} />
        <p className="text-base font-medium text-foreground">{t("approval.emptyHeading")}</p>
        <p className="text-sm text-muted-foreground">{t("approval.emptyDesc")}</p>
      </div>
    );
  }

  return (
    <>
      {/* ── Pending Table ── */}
      <div className="bg-background rounded-2xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border">
              <tr className="text-left">
                <th className="pl-5 py-3 pr-3 w-14 text-xs font-medium text-muted-foreground">{t("approval.colImage")}</th>
                <th className="py-3 pr-4 text-xs font-medium text-muted-foreground">{t("approval.colProduct")}</th>
                <th className="py-3 pr-4 text-xs font-medium text-muted-foreground hidden md:table-cell">{t("approval.colCategory")}</th>
                <th className="py-3 pr-4 text-xs font-medium text-muted-foreground text-right">{t("approval.colPrice")}</th>
                <th className="py-3 pr-4 text-xs font-medium text-muted-foreground hidden lg:table-cell text-center">{t("approval.colStock")}</th>
                <th className="py-3 pr-5 text-xs font-medium text-muted-foreground text-right">{t("approval.colActions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {products.map((product) => {
                const primaryImg = product.images?.find((img) => img.isPrimary);
                const imgUrl = primaryImg?.url ?? product.images?.[0]?.url ?? "/placeholder.svg";
                return (
                  <tr key={product.id} className="hover:bg-muted/20 transition-colors">
                    <td className="pl-5 py-3 pr-3">
                      <img
                        src={imgUrl}
                        alt={product.name}
                        className="w-12 h-12 rounded-lg object-cover bg-muted"
                      />
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-foreground text-sm">{product.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{product.slug}</p>
                    </td>
                    <td className="py-3 pr-4 hidden md:table-cell">
                      <Badge variant="outline" className="text-xs font-normal">{product.category?.name}</Badge>
                    </td>
                    <td className="py-3 pr-4 text-right whitespace-nowrap">
                      <span className="text-sm font-medium">{formatVND(product.price)}</span>
                    </td>
                    <td className="py-3 pr-4 hidden lg:table-cell text-center">
                      <span className="text-sm font-medium">{product.stockQuantity}</span>
                    </td>
                    <td className="py-3 pr-5 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openReview(product)}
                        className="h-8 text-xs rounded-none gap-1.5"
                        style={{ borderColor: "hsl(var(--brand))", color: "hsl(var(--brand))" }}
                      >
                        <Eye size={13} /> {t("approval.reviewButton")}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Review Dialog ── */}
      <Dialog open={reviewOpen} onOpenChange={(o) => !o && closeReview()}>
        <DialogContent className="max-w-[820px] !rounded-none p-0 max-h-[92vh] flex flex-col">
          <DialogHeader className="px-6 pt-5 pb-0 shrink-0">
            <DialogTitle className="font-serif font-light text-lg">
              {t("approval.dialogTitle", { name: reviewProduct?.name ?? "" })}
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="flex-1 px-6 py-4">
            {reviewLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 size={24} className="animate-spin text-muted-foreground" />
                <span className="ml-2 text-sm text-muted-foreground">{t("approval.loading")}</span>
              </div>
            ) : reviewProduct ? (
              <div className="space-y-6">
                {/* ── Two-column: image gallery + all product details side by side ── */}
                <div className="grid grid-cols-[1fr_1fr] gap-7">

                  {/* ── Left: Image gallery ── */}
                  <div className="space-y-2">
                    <div className="aspect-square rounded-xl overflow-hidden bg-muted border border-border relative">
                      <img
                        src={reviewProduct.images?.[activeImageIdx]?.url ?? "/placeholder.svg"}
                        alt={reviewProduct.name}
                        className="w-full h-full object-cover"
                      />
                      {(reviewProduct.images?.length ?? 0) > 1 && (
                        <span className="absolute bottom-2 right-2 bg-black/50 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                          {activeImageIdx + 1} / {reviewProduct.images!.length}
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {reviewProduct.images?.slice(0, 4).map((img, i) => (
                        <button
                          key={img.id}
                          onClick={() => setActiveImageIdx(i)}
                          className={cn(
                            "w-14 h-14 rounded-md overflow-hidden border-2 transition-colors shrink-0",
                            activeImageIdx === i
                              ? "border-[hsl(var(--brand))]"
                              : "border-border hover:border-muted-foreground"
                          )}
                        >
                          <img src={img.url} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* ── Right: All product info (product-page style) ── */}
                  <div className="flex flex-col gap-4 overflow-y-auto max-h-[520px] pr-1">

                    {/* Name + badges */}
                    <div className="space-y-2">
                      <h3 className="font-semibold text-lg text-foreground leading-tight">
                        {reviewProduct.name}
                      </h3>
                      <div className="flex gap-2 flex-wrap">
                        {reviewProduct.category && (
                          <Badge variant="outline" className="text-xs">{reviewProduct.category.name}</Badge>
                        )}
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-700 border border-amber-200">
                          {t("approval.pendingBadge")}
                        </span>
                      </div>
                    </div>

                    {/* Price */}
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-semibold" style={{ color: "hsl(var(--brand))" }}>
                        {formatVND(reviewProduct.discountPrice ?? reviewProduct.price)}
                      </span>
                      {reviewProduct.discountPrice != null && (
                        <span className="text-sm text-muted-foreground line-through">
                          {formatVND(reviewProduct.price)}
                        </span>
                      )}
                    </div>

                    <Separator />

                    {/* Key detail rows */}
                    <div className="space-y-3 text-sm">

                      {/* Materials — derived from variant attributes + direct records */}
                      <div>
                        <span className="text-sm font-light text-foreground">
                          {t("approval.materialLabel")}:
                          {displayMaterials.length > 0 && (
                            <span className="text-muted-foreground ml-1 text-xs">
                              ({displayMaterials.length})
                            </span>
                          )}
                        </span>
                        {displayMaterials.length > 0 ? (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {displayMaterials.map((value) => {
                              const color = getMaterialColor(value);
                              const label = getMaterialLabel(value);
                              return (
                                <span
                                  key={value}
                                  className="inline-flex items-center gap-2 border border-border px-4 py-2 text-sm font-light"
                                >
                                  {color && (
                                    <span
                                      className="w-3 h-3 rounded-full shrink-0"
                                      style={{ backgroundColor: color }}
                                    />
                                  )}
                                  {label}
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="mt-1 text-muted-foreground text-sm">—</p>
                        )}
                      </div>

                      {/* Sizes — derived from variant attributes + direct records */}
                      <div>
                        <span className="text-sm font-light text-foreground">
                          Kích cỡ:
                          {displaySizes.length > 0 && (
                            <span className="text-muted-foreground ml-1 text-xs">
                              ({displaySizes.length})
                            </span>
                          )}
                        </span>
                        {displaySizes.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {displaySizes.map((value) => (
                              <span
                                key={value}
                                className="min-w-[2.5rem] px-3 py-2 border border-border text-sm font-light text-center"
                              >
                                {value}
                              </span>
                            ))}
                          </div>
                        ) : getSizeCategoryKey(reviewProduct.category?.slug) === null ? (
                          <p className="mt-1.5 text-muted-foreground text-sm italic">
                            Không áp dụng cho danh mục này
                          </p>
                        ) : (
                          <p className="mt-1 text-muted-foreground text-sm">—</p>
                        )}
                      </div>

                      <Separator />

                      {/* 2-col mini grid for numeric/text fields */}
                      <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                        <div>
                          <p className="text-xs text-muted-foreground">{t("approval.skuLabel")}</p>
                          <p className="font-medium mt-0.5">{reviewProduct.sku ?? "—"}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">{t("approval.barcodeLabel")}</p>
                          <p className="font-medium mt-0.5">{reviewProduct.barcode ?? "—"}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">{t("approval.weightLabel")}</p>
                          <p className="font-medium mt-0.5">
                            {reviewProduct.weight != null ? `${reviewProduct.weight}${t("approval.weightUnit")}` : "—"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">{t("approval.stockLabel")}</p>
                          <p className="font-medium mt-0.5">{reviewProduct.stockQuantity} {t("approval.stockUnit")}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">{t("approval.costPriceLabel")}</p>
                          <p className="font-medium mt-0.5">
                            {reviewProduct.costPrice != null ? formatVND(reviewProduct.costPrice) : "—"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Ngày tạo</p>
                          <p className="font-medium mt-0.5">
                            {format(new Date(reviewProduct.createdAt), "dd/MM/yyyy HH:mm")}
                          </p>
                        </div>
                        {hasVariants && (
                          <div>
                            <p className="text-xs text-muted-foreground">Biến thể</p>
                            <p className="font-medium mt-0.5">{variants.length}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── Description (full width below the two columns) ── */}
                {reviewProduct.shortDescription && (
                  <>
                    <Separator />
                    <div>
                      <p className="text-xs text-muted-foreground mb-1.5 uppercase tracking-wide">{t("approval.shortDescLabel")}</p>
                      <p className="text-sm text-foreground leading-relaxed">{reviewProduct.shortDescription}</p>
                    </div>
                  </>
                )}
                {reviewProduct.description && (
                  <>
                    <Separator />
                    <div>
                      <p className="text-xs text-muted-foreground mb-1.5 uppercase tracking-wide">{t("approval.descriptionLabel")}</p>
                      <p className="text-sm text-foreground leading-relaxed">{reviewProduct.description}</p>
                    </div>
                  </>
                )}

              </div>
            ) : null}
          </ScrollArea>

          {/* ── Footer ── */}
          <DialogFooter className="px-6 py-4 shrink-0 flex items-center justify-between gap-3">
            {canPublish ? (
              !rejectMode ? (
                <>
                  <Button
                    variant="outline"
                    onClick={() => setRejectMode(true)}
                    className="rounded-none gap-1.5 border-destructive text-destructive hover:bg-destructive/5"
                  >
                    <XCircle size={15} /> {t("approval.rejectButton")}
                  </Button>
                  <div className="flex gap-2 ml-auto">
                    <Button variant="ghost" onClick={closeReview} className="rounded-none font-light">
                      {t("approval.cancelButton")}
                    </Button>
                    <Button
                      onClick={() => setApproveAlertOpen(true)}
                      className="rounded-none gap-1.5 bg-green-600 hover:bg-green-700 text-white"
                    >
                      <CheckCircle size={15} /> {t("approval.approveButton")}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="flex flex-col gap-3 w-full">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-destructive">{t("approval.rejectReasonLabel")}</label>
                    <Textarea
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder={t("approval.rejectPlaceholder")}
                      rows={3}
                      className="rounded-none resize-none text-sm"
                    />
                    {rejectReason.trim().length > 0 && rejectReason.trim().length < 10 && (
                      <p className="text-xs text-destructive">{t("approval.rejectReasonMin")}</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <Button
                      variant="ghost"
                      onClick={() => { setRejectMode(false); setRejectReason(""); }}
                      className="rounded-none font-light"
                      disabled={loading}
                    >
                      {t("approval.cancelButton")}
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={handleRejectConfirm}
                      disabled={!rejectValid || loading}
                      className="rounded-none gap-1.5"
                    >
                      {loading ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
                      {t("approval.confirmReject")}
                    </Button>
                  </div>
                </div>
              )
            ) : (
              <>
                <p className="text-sm text-muted-foreground">
                  {t("approval.permissionNote")}
                </p>
                <Button variant="ghost" onClick={closeReview} className="rounded-none font-light ml-auto">
                  {t("approval.closeButton")}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Approve AlertDialog ── */}
      <AlertDialog open={approveAlertOpen} onOpenChange={(o) => !o && setApproveAlertOpen(false)}>
        <AlertDialogContent className="!rounded-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif font-light">{t("approval.approveDialogTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("approval.approveDialogDesc", { name: reviewProduct?.name ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none font-light" disabled={loading}>{t("approval.cancelButton")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleApproveConfirm}
              disabled={loading}
              className="rounded-none gap-1.5 bg-green-600 hover:bg-green-700"
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
              {t("approval.approveDialogConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Fallback for empty icon usage */}
      <span className="hidden"><Package /></span>
    </>
  );
}
