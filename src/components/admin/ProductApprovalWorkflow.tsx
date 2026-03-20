import { useState } from "react";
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
import { parseMaterials } from "@/constants/materials";
import type { ProductListItem } from "@/types/api.types";

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffH = Math.floor(diffMs / 3_600_000);
  if (diffH < 1) return "just now";
  if (diffH < 24) return `${diffH} hour${diffH > 1 ? "s" : ""} ago`;
  const diffD = Math.floor(diffH / 24);
  return `${diffD} day${diffD > 1 ? "s" : ""} ago`;
}

// ─── Component ─────────────────────────────────────────────────────────────────

export default function ProductApprovalWorkflow() {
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
      toast.success("Product approved and published", {
        description: `"${reviewProduct?.name}" is now visible to customers.`,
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
      toast.error("Product rejected", {
        description: `"${reviewProduct?.name}" has been moved to Draft.`,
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
        <p className="text-base font-medium text-foreground">Failed to load pending products</p>
        <p className="text-sm text-muted-foreground">{getErrorMessage(error)}</p>
      </div>
    );
  }

  // ── Empty State ──
  if (products.length === 0) {
    return (
      <div className="bg-background rounded-2xl shadow-sm border border-border flex flex-col items-center justify-center py-20 gap-3">
        <CheckCircle size={48} className="text-green-500" strokeWidth={1.5} />
        <p className="text-base font-medium text-foreground">All products have been reviewed</p>
        <p className="text-sm text-muted-foreground">No products are awaiting approval</p>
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
                <th className="pl-5 py-3 pr-3 w-14 text-xs font-medium text-muted-foreground">Image</th>
                <th className="py-3 pr-4 text-xs font-medium text-muted-foreground">Product</th>
                <th className="py-3 pr-4 text-xs font-medium text-muted-foreground hidden md:table-cell">Category</th>
                <th className="py-3 pr-4 text-xs font-medium text-muted-foreground text-right">Price</th>
                <th className="py-3 pr-4 text-xs font-medium text-muted-foreground hidden lg:table-cell text-center">Stock</th>
                <th className="py-3 pr-5 text-xs font-medium text-muted-foreground text-right">Actions</th>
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
                        <Eye size={13} /> Review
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
        <DialogContent className="max-w-[720px] !rounded-none p-0 max-h-[92vh] flex flex-col">
          <DialogHeader className="px-6 pt-5 pb-0 shrink-0">
            <DialogTitle className="font-serif font-light text-lg">
              Review Product —{" "}
              <span className="text-foreground font-medium">{reviewProduct?.name}</span>
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="flex-1 px-6 py-4">
            {reviewLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 size={24} className="animate-spin text-muted-foreground" />
                <span className="ml-2 text-sm text-muted-foreground">Loading product data...</span>
              </div>
            ) : reviewProduct ? (
              <div className="space-y-5">
                {/* ── Two-column top ── */}
                <div className="grid grid-cols-2 gap-6">
                  {/* Left: Image gallery */}
                  <div className="space-y-2">
                    <div className="aspect-square rounded-xl overflow-hidden bg-muted border border-border">
                      <img
                        src={reviewProduct.images?.[activeImageIdx]?.url ?? "/placeholder.svg"}
                        alt={reviewProduct.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    {(reviewProduct.images?.length ?? 0) > 1 && (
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
                    )}
                  </div>

                  {/* Right: Product details */}
                  <div className="space-y-3">
                    <h3 className="font-semibold text-lg text-foreground leading-tight">
                      {reviewProduct.name}
                    </h3>
                    <div className="flex gap-2 flex-wrap">
                      {reviewProduct.category && (
                        <Badge variant="outline" className="text-xs">{reviewProduct.category.name}</Badge>
                      )}
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-700 border border-amber-200">
                        Pending Approval
                      </span>
                    </div>

                    {/* Price */}
                    <div className="flex items-baseline gap-2">
                      <span
                        className="text-xl font-semibold"
                        style={{ color: "hsl(var(--brand))" }}
                      >
                        {formatVND(reviewProduct.discountPrice ?? reviewProduct.price)}
                      </span>
                      {reviewProduct.discountPrice != null && (
                        <span className="text-sm text-muted-foreground line-through">
                          {formatVND(reviewProduct.price)}
                        </span>
                      )}
                    </div>

                    {/* Key-value grid */}
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                      {reviewProduct.sku && (
                        <div>
                          <span className="text-muted-foreground text-xs">SKU</span>
                          <p className="font-medium text-foreground">{reviewProduct.sku}</p>
                        </div>
                      )}
                      {reviewProduct.barcode && (
                        <div>
                          <span className="text-muted-foreground text-xs">Barcode</span>
                          <p className="font-medium text-foreground">{reviewProduct.barcode}</p>
                        </div>
                      )}
                      {reviewProduct.material && (
                        <div>
                          <span className="text-muted-foreground text-xs">Material</span>
                          <div className="flex flex-wrap gap-1 mt-0.5">
                            {parseMaterials(reviewProduct.material).map((m) => (
                              <span key={m} className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium bg-muted text-foreground border border-border">
                                {m}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {reviewProduct.color && (
                        <div>
                          <span className="text-muted-foreground text-xs">Color</span>
                          <p className="font-medium text-foreground">{reviewProduct.color}</p>
                        </div>
                      )}
                      {reviewProduct.weight != null && (
                        <div>
                          <span className="text-muted-foreground text-xs">Weight</span>
                          <p className="font-medium text-foreground">{reviewProduct.weight}g</p>
                        </div>
                      )}
                      <div>
                        <span className="text-muted-foreground text-xs">Stock</span>
                        <p className="font-medium text-foreground">{reviewProduct.stockQuantity} units</p>
                      </div>
                      {reviewProduct.costPrice != null && (
                        <div>
                          <span className="text-muted-foreground text-xs">Cost Price</span>
                          <p className="font-medium text-foreground">{formatVND(reviewProduct.costPrice)}</p>
                        </div>
                      )}
                    </div>

                    {/* Created at */}
                    <div className="pt-2">
                      <p className="text-xs text-muted-foreground">
                        Created {formatRelativeTime(reviewProduct.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Description */}
                {reviewProduct.description && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1.5 uppercase tracking-wide">Description</p>
                    <p className="text-sm text-muted-foreground leading-relaxed">{reviewProduct.description}</p>
                  </div>
                )}

                {/* Short Description */}
                {reviewProduct.shortDescription && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1.5 uppercase tracking-wide">Short Description</p>
                    <p className="text-sm text-muted-foreground leading-relaxed">{reviewProduct.shortDescription}</p>
                  </div>
                )}

                {/* Reject reason textarea (shown in reject mode) */}
                {rejectMode && (
                  <div className="space-y-2 pt-1">
                    <Separator />
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium text-destructive">Reason for Rejection</label>
                      <Textarea
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Explain why this product is being rejected (min 10 characters)..."
                        rows={3}
                        className="rounded-none resize-none text-sm"
                      />
                      {rejectReason.trim().length > 0 && rejectReason.trim().length < 10 && (
                        <p className="text-xs text-destructive">Reason must be at least 10 characters</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </ScrollArea>

          {/* ── Footer ── */}
          <DialogFooter className="px-6 py-4 border-t border-border shrink-0 flex items-center justify-between gap-3">
            {!rejectMode ? (
              <>
                <Button
                  variant="outline"
                  onClick={() => setRejectMode(true)}
                  className="rounded-none gap-1.5 border-destructive text-destructive hover:bg-destructive/5"
                >
                  <XCircle size={15} /> Reject
                </Button>
                <div className="flex gap-2 ml-auto">
                  <Button variant="ghost" onClick={closeReview} className="rounded-none font-light">
                    Cancel
                  </Button>
                  <Button
                    onClick={() => setApproveAlertOpen(true)}
                    className="rounded-none gap-1.5 bg-green-600 hover:bg-green-700 text-white"
                  >
                    <CheckCircle size={15} /> Approve
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  onClick={() => { setRejectMode(false); setRejectReason(""); }}
                  className="rounded-none font-light"
                  disabled={loading}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleRejectConfirm}
                  disabled={!rejectValid || loading}
                  className="rounded-none gap-1.5 ml-auto"
                >
                  {loading ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
                  Confirm Rejection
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
            <AlertDialogTitle className="font-serif font-light">Approve this product?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong className="font-medium text-foreground">{reviewProduct?.name}</strong> will be published and
              immediately visible to customers on the storefront.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none font-light" disabled={loading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleApproveConfirm}
              disabled={loading}
              className="rounded-none gap-1.5 bg-green-600 hover:bg-green-700"
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
              Approve & Publish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Fallback for empty icon usage */}
      <span className="hidden"><Package /></span>
    </>
  );
}
