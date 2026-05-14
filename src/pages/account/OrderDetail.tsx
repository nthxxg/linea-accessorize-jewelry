import { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import ArrowLeft from "lucide-react/dist/esm/icons/arrow-left";
import MapPin from "lucide-react/dist/esm/icons/map-pin";
import CreditCard from "lucide-react/dist/esm/icons/credit-card";
import Banknote from "lucide-react/dist/esm/icons/banknote";
import RotateCcw from "lucide-react/dist/esm/icons/rotate-ccw";
import Loader2 from "lucide-react/dist/esm/icons/loader-2";
import ImagePlus from "lucide-react/dist/esm/icons/image-plus";
import X from "lucide-react/dist/esm/icons/x";
import { ReorderButton } from "@/components/account/ReorderButton";
import { OrderStatusTimeline } from "@/components/OrderStatusTimeline";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { cn, formatVND } from "@/lib/utils";
import { toast } from "sonner";
import { orderService } from "@/services/orderService";
import { paymentService } from "@/services/paymentService";
import { useOrderDetail, useCancelMyOrder } from "@/hooks/useAccountQueries";
import { getErrorMessage } from "@/services/apiClient";
import type { OrderStatus } from "@/types/api.types";

// ── Cancel reason taxonomy ────────────────────────────────────────────────────
// Persisted into OrderStatusHistory.note as `<CODE>: <human label or free text>`.
// Codes are stable; labels are i18n-driven (account.orderDetail.cancelReasons.*).
const CANCEL_REASONS = [
  { code: "CHANGED_MIND",          labelKey: "orderDetail.cancelReasons.changedMind" },
  { code: "FOUND_BETTER_PRICE",    labelKey: "orderDetail.cancelReasons.foundBetterPrice" },
  { code: "WRONG_ITEM",            labelKey: "orderDetail.cancelReasons.wrongItem" },
  { code: "DELIVERY_TOO_SLOW",     labelKey: "orderDetail.cancelReasons.deliveryTooSlow" },
  { code: "WANT_DIFFERENT_PAYMENT", labelKey: "orderDetail.cancelReasons.wantDifferentPayment" },
  { code: "OTHER",                 labelKey: "orderDetail.cancelReasons.other" },
] as const;

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("vi-VN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function differenceInDays(a: Date, b: Date) {
  return Math.floor((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24));
}

// ── StatusBadge ───────────────────────────────────────────────────────────────

type StatusKey = "pending" | "confirmed" | "packaging" | "shipping" | "delivered" | "cancelled" | "return_requested" | "returned";

const STATUS_CLASS: Record<StatusKey, string> = {
  pending:          "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-50",
  confirmed:        "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50",
  packaging:        "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-50",
  shipping:         "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-50",
  delivered:        "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50",
  cancelled:        "bg-red-50 text-red-700 border-red-200 hover:bg-red-50",
  return_requested: "bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-50",
  returned:         "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-50",
};

function StatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useTranslation('account');
  const key = status.toLowerCase() as StatusKey;
  const className = STATUS_CLASS[key] ?? STATUS_CLASS.pending;
  return (
    <Badge variant="outline" className={cn("text-xs font-medium", className)}>
      {t(`orderDetail.status.${status}`)}
    </Badge>
  );
}

// ── Loading Skeleton ─────────────────────────────────────────────────────────

function OrderDetailSkeleton() {
  return (
    <div className="px-6 md:px-10 py-10 space-y-6">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-32 w-full rounded-2xl" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function OrderDetailPage() {
  const { t } = useTranslation('account');
  const { orderId } = useParams<{ orderId: string }>();
  const { data: order, isLoading, error } = useOrderDetail(orderId);
  const cancelOrder = useCancelMyOrder();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReasonCode, setCancelReasonCode] = useState<string>("");
  const [cancelReasonNote, setCancelReasonNote] = useState("");
  const [isRetryingPayment, setIsRetryingPayment] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnReason, setReturnReason] = useState("");
  const [submittingReturn, setSubmittingReturn] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [evidencePreviews, setEvidencePreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (isLoading) return <OrderDetailSkeleton />;

  if (error || !order) {
    return (
      <div className="px-6 md:px-10 py-10">
        <Link
          to="/tai-khoan/don-hang"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft size={14} />
          {t('orderDetail.back')}
        </Link>
        <div className="py-24 text-center">
          <p className="text-lg text-muted-foreground">
            {t('orderDetail.notFound')}
          </p>
        </div>
      </div>
    );
  }

  const statusLower = order.orderStatus.toLowerCase() as StatusKey;
  const canCancel =
    statusLower === "pending" ||
    statusLower === "confirmed" ||
    statusLower === "packaging";
  // Backend provides returnExpiresAt (deliveredAt + RETURN_WINDOW_DAYS) when status is DELIVERED.
  // Falls back to the 7-day hardcode in case returnExpiresAt is missing (older API).
  const canReturn =
    statusLower === "delivered" &&
    (order.returnExpiresAt
      ? new Date(order.returnExpiresAt).getTime() > Date.now()
      : !!order.deliveredAt && differenceInDays(new Date(), new Date(order.deliveredAt)) <= 7);

  const isCancelled = order.orderStatus === "CANCELLED";

  // VNPay retry: customer closed the gateway tab / payment failed → let them
  // re-trigger a fresh payment URL. Only meaningful while the order itself is
  // still recoverable (PENDING) and not yet paid.
  const canRetryVNPayPayment =
    order.paymentMethod === "VNPAY" &&
    order.orderStatus === "PENDING" &&
    (order.paymentStatus === "PENDING" || order.paymentStatus === "FAILED");

  async function handleRetryVNPayPayment() {
    if (!order || isRetryingPayment) return;
    setIsRetryingPayment(true);
    try {
      const { paymentUrl } = await paymentService.createVNPayUrl({
        orderId: order.id,
        language: "vn",
      });
      window.location.href = paymentUrl; // full nav out to VNPay
    } catch (err) {
      toast.error(getErrorMessage(err));
      setIsRetryingPayment(false);
    }
  }

  const cancelReasonValid =
    cancelReasonCode !== "" &&
    (cancelReasonCode !== "OTHER" || cancelReasonNote.trim().length > 0);

  function resetCancelForm() {
    setCancelReasonCode("");
    setCancelReasonNote("");
  }

  function handleCancelOpenChange(open: boolean) {
    setCancelOpen(open);
    if (!open) resetCancelForm();
  }

  function handleCancel() {
    if (!cancelReasonValid) return;
    const meta = CANCEL_REASONS.find((r) => r.code === cancelReasonCode);
    const reason =
      cancelReasonCode === "OTHER"
        ? `OTHER: ${cancelReasonNote.trim()}`
        : `${cancelReasonCode}: ${meta ? t(meta.labelKey) : cancelReasonCode}`;
    cancelOrder.mutate(
      { orderId: order!.id, reason },
      {
        onSuccess: () => {
          toast.success(t('orderDetail.cancelSuccess'));
          handleCancelOpenChange(false);
        },
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );
  }

  async function handleEvidenceSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const incoming = Array.from(e.target.files || []);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (incoming.length === 0) return;

    const EVIDENCE_MAX_FILES = 5;
    const EVIDENCE_MAX_VIDEOS = 1;
    const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
    const VIDEO_MAX_BYTES = 50 * 1024 * 1024;
    const VIDEO_MAX_SECONDS = 60;
    const ALLOWED_IMAGE = ['image/jpeg', 'image/png', 'image/webp'];
    const ALLOWED_VIDEO = ['video/mp4', 'video/quicktime', 'video/webm'];

    const existingVideos = evidenceFiles.filter((f) => f.type.startsWith('video/')).length;
    let videoCount = existingVideos;

    const accepted: File[] = [];
    for (const file of incoming) {
      if (evidenceFiles.length + accepted.length >= EVIDENCE_MAX_FILES) {
        toast.error(t('orderDetail.returnEvidence.errors.tooMany'));
        break;
      }
      const isImage = ALLOWED_IMAGE.includes(file.type);
      const isVideo = ALLOWED_VIDEO.includes(file.type);
      if (!isImage && !isVideo) {
        toast.error(t('orderDetail.returnEvidence.errors.invalidType'));
        continue;
      }
      if (isImage && file.size > IMAGE_MAX_BYTES) {
        toast.error(t('orderDetail.returnEvidence.errors.imageTooLarge', { name: file.name }));
        continue;
      }
      if (isVideo) {
        if (videoCount >= EVIDENCE_MAX_VIDEOS) {
          toast.error(t('orderDetail.returnEvidence.errors.tooManyVideos'));
          continue;
        }
        if (file.size > VIDEO_MAX_BYTES) {
          toast.error(t('orderDetail.returnEvidence.errors.videoTooLarge', { name: file.name }));
          continue;
        }
        // Check duration
        const durationOk = await new Promise<boolean>((resolve) => {
          const probeUrl = URL.createObjectURL(file);
          const probe = document.createElement('video');
          probe.preload = 'metadata';
          probe.onloadedmetadata = () => {
            const ok = isFinite(probe.duration) && probe.duration <= VIDEO_MAX_SECONDS;
            URL.revokeObjectURL(probeUrl);
            resolve(ok);
          };
          probe.onerror = () => {
            URL.revokeObjectURL(probeUrl);
            resolve(false);
          };
          probe.src = probeUrl;
        });
        if (!durationOk) {
          toast.error(t('orderDetail.returnEvidence.errors.videoTooLong', { name: file.name }));
          continue;
        }
        videoCount += 1;
      }
      accepted.push(file);
    }

    if (accepted.length === 0) return;

    setEvidenceFiles((prev) => [...prev, ...accepted]);
    const newPreviews = accepted.map((f) => URL.createObjectURL(f));
    setEvidencePreviews((prev) => [...prev, ...newPreviews]);
  }

  function removeEvidence(index: number) {
    URL.revokeObjectURL(evidencePreviews[index]);
    setEvidenceFiles((prev) => prev.filter((_, i) => i !== index));
    setEvidencePreviews((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleReturnSubmit() {
    if (!returnReason.trim()) {
      toast.error(t('orderDetail.returnReasonRequired'));
      return;
    }
    setSubmittingReturn(true);
    setUploadProgress(0);
    try {
      let evidenceUrls: string[] = [];
      if (evidenceFiles.length > 0) {
        evidenceUrls = await orderService.uploadReturnEvidence(
          evidenceFiles,
          orderId!,
          (pct) => setUploadProgress(pct),
        );
      }
      await orderService.requestReturn(orderId!, {
        reason: returnReason,
        evidence: evidenceUrls.length > 0 ? evidenceUrls : undefined,
      });
      setReturnOpen(false);
      setReturnReason("");
      setEvidenceFiles([]);
      evidencePreviews.forEach((url) => URL.revokeObjectURL(url));
      setEvidencePreviews([]);
      toast.success(t('orderDetail.returnSuccess'));
    } catch (err) {
      const e = err as {
        isTimeout?: boolean;
        response?: { status?: number; data?: { message?: string } };
      };
      // Refresh-token interceptor already toasted "session expired" and
      // cleared state on a 401 that survived refresh — skip our own toast.
      if (e.response?.status === 401) {
        // no-op
      } else if (e.isTimeout) {
        toast.error(t('orderDetail.returnErrorTimeout'));
      } else if (e.response?.status === 400 && e.response.data?.message) {
        toast.error(e.response.data.message);
      } else {
        toast.error(t('orderDetail.returnError'));
      }
    } finally {
      setSubmittingReturn(false);
      setUploadProgress(0);
    }
  }

  return (
    <div className="px-6 md:px-10 py-10">
      {/* ── Back link ── */}
      <Link
        to="/tai-khoan/don-hang"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
      >
        <ArrowLeft size={14} />
        {t('orderDetail.back')}
      </Link>

      {/* ── Order header ── */}
      <div className="flex flex-wrap items-center gap-3 mb-2">
        <h2 className="font-serif text-2xl text-foreground">
          {t('orderDetail.heading', { code: order.orderCode })}
        </h2>
        <StatusBadge status={order.orderStatus} />
      </div>
      <p className="text-sm text-muted-foreground mb-8">
        {t('orderDetail.placedOn', { date: formatDate(order.createdAt) })}
      </p>

      {/* ── Delivery Timeline ── */}
      {!isCancelled && (
        <Card className="rounded-2xl shadow-sm mb-8">
          <CardContent className="px-6 py-6">
            <OrderStatusTimeline
              order={order}
              labels={{
                PENDING: t('orderDetail.timeline.placed'),
                CONFIRMED: t('orderDetail.timeline.confirmed'),
                PACKAGING: t('orderDetail.timeline.packaged'),
                SHIPPING: t('orderDetail.timeline.shipped'),
                DELIVERED: t('orderDetail.timeline.delivered'),
              }}
              pendingPlaceholder={t('orderDetail.status.PENDING')}
            />
          </CardContent>
        </Card>
      )}

      {/* ── Two-column layout ── */}
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
        {/* ── LEFT: Items + Actions ── */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Items table */}
          <Card className="rounded-2xl shadow-sm">
            <CardHeader className="px-6 pb-2">
              <CardTitle className="font-serif text-lg font-normal text-foreground">
                {t('orderDetail.products')}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6 font-sans text-xs uppercase tracking-wider">
                      {t('orderDetail.productCol')}
                    </TableHead>
                    <TableHead className="font-sans text-xs uppercase tracking-wider text-center w-16">
                      {t('orderDetail.qtyCol')}
                    </TableHead>
                    <TableHead className="font-sans text-xs uppercase tracking-wider text-right w-32">
                      {t('orderDetail.unitPriceCol')}
                    </TableHead>
                    <TableHead className="pr-6 font-sans text-xs uppercase tracking-wider text-right w-32">
                      {t('orderDetail.totalPriceCol')}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="pl-6 py-4">
                        <div className="flex items-center gap-3">
                          {item.productImage && (
                            <img
                              src={item.productImage}
                              alt={item.productName}
                              className="h-12 w-12 rounded-lg object-cover shrink-0 bg-muted"
                            />
                          )}
                          <div>
                            <p className="text-sm font-medium text-foreground leading-tight">
                              {item.productName}
                            </p>
                            {item.variantAttributes && (() => {
                              try {
                                const attrs = JSON.parse(item.variantAttributes);
                                return (
                                  <p className="text-xs text-muted-foreground mt-0.5">
                                    {Object.values(attrs as Record<string, string>).join(" · ")}
                                  </p>
                                );
                              } catch { return null; }
                            })()}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-center text-muted-foreground">
                        {item.quantity}
                      </TableCell>
                      <TableCell className="text-sm text-right text-muted-foreground">
                        {formatVND(item.unitPrice)}
                      </TableCell>
                      <TableCell className="pr-6 text-sm text-right font-medium text-foreground">
                        {formatVND(item.totalPrice)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* ── Conditional Actions ── */}
          <div className="flex flex-wrap gap-3">
            <ReorderButton
              orderId={order.id}
              orderNumber={order.orderCode}
              items={order.items.map((item) => ({
                productId: item.productId,
                productSlug: item.productSlug ?? null,
                variantId: item.variantId ?? null,
                variantAttributes: item.variantAttributes ?? null,
                productName: item.productName,
                imageUrl: item.productImage ?? "",
                quantity: item.quantity,
                price: item.unitPrice,
              }))}
            />
            {canRetryVNPayPayment && (
              <Button
                onClick={handleRetryVNPayPayment}
                disabled={isRetryingPayment}
                className="rounded-none mr-3"
                style={{ backgroundColor: "#9CBCC9", color: "#172D34" }}
              >
                {isRetryingPayment ? (
                  <>
                    <Loader2 size={14} className="animate-spin mr-2" />
                    Đang chuyển đến VNPay...
                  </>
                ) : (
                  <>
                    <CreditCard size={14} className="mr-2" />
                    Thanh toán lại
                  </>
                )}
              </Button>
            )}

            {canCancel && (
              <AlertDialog open={cancelOpen} onOpenChange={handleCancelOpenChange}>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="border-destructive text-destructive hover:bg-destructive/5 hover:text-destructive"
                    disabled={cancelOrder.isPending}
                  >
                    {cancelOrder.isPending ? (
                      <>
                        <Loader2 size={14} className="animate-spin mr-2" />
                        {t('orderDetail.cancellingOrder')}
                      </>
                    ) : (
                      t('orderDetail.cancelOrder')
                    )}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t('orderDetail.cancelDialogTitle')}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t('orderDetail.cancelDialogDesc', { code: `#${order.orderCode}` })}
                    </AlertDialogDescription>
                  </AlertDialogHeader>

                  <div className="space-y-3 py-2">
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">
                        {t('orderDetail.cancelReasonLabel')}
                        <span className="text-destructive ml-0.5">*</span>
                      </label>
                      <Select value={cancelReasonCode} onValueChange={setCancelReasonCode}>
                        <SelectTrigger>
                          <SelectValue placeholder={t('orderDetail.cancelReasonPlaceholder')} />
                        </SelectTrigger>
                        <SelectContent>
                          {CANCEL_REASONS.map((r) => (
                            <SelectItem key={r.code} value={r.code}>
                              {t(r.labelKey)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {cancelReasonCode === "OTHER" && (
                      <div className="space-y-1.5">
                        <Textarea
                          value={cancelReasonNote}
                          onChange={(e) => setCancelReasonNote(e.target.value.slice(0, 200))}
                          placeholder={t('orderDetail.cancelReasonOtherPlaceholder')}
                          rows={3}
                        />
                        <p className="text-xs text-muted-foreground text-right">
                          {cancelReasonNote.length}/200
                        </p>
                      </div>
                    )}
                  </div>

                  <AlertDialogFooter>
                    <AlertDialogCancel>{t('orderDetail.keepOrder')}</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={(e) => {
                        e.preventDefault();
                        handleCancel();
                      }}
                      disabled={!cancelReasonValid || cancelOrder.isPending}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {t('orderDetail.confirmCancel')}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}

            {canReturn && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setReturnOpen(true)}
                  className="gap-2"
                >
                  <RotateCcw size={14} />
                  {t('orderDetail.requestReturn')}
                </Button>

                <Dialog open={returnOpen} onOpenChange={setReturnOpen}>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle className="font-sans font-normal text-lg">
                        {t('orderDetail.returnDialogTitle')}
                      </DialogTitle>
                    </DialogHeader>
                    <p className="text-sm text-muted-foreground -mt-2">
                      {t('orderDetail.returnDialogDesc')}
                    </p>
                    <Textarea
                      placeholder={t('orderDetail.returnPlaceholder')}
                      value={returnReason}
                      onChange={(e) => setReturnReason(e.target.value)}
                      className="min-h-[100px] resize-none text-sm"
                    />

                    {/* Evidence upload (ảnh + 1 video) */}
                    <div className="space-y-2">
                      <p className="text-sm font-medium">{t('orderDetail.returnEvidence.label')}</p>
                      <div className="flex flex-wrap gap-2">
                        {evidencePreviews.map((url, i) => {
                          const file = evidenceFiles[i];
                          const isVideo = file?.type.startsWith('video/');
                          return (
                            <div key={i} className="relative w-16 h-16 rounded-md overflow-hidden border bg-muted/30">
                              {isVideo ? (
                                <video src={url} muted className="w-full h-full object-cover" />
                              ) : (
                                <img src={url} alt={`evidence-${i}`} className="w-full h-full object-cover" />
                              )}
                              <button
                                type="button"
                                aria-label={t('orderDetail.returnEvidence.remove')}
                                onClick={() => removeEvidence(i)}
                                className="absolute top-0 right-0 bg-black/60 text-white rounded-bl p-0.5"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          );
                        })}
                        {evidenceFiles.length < 5 && (
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            aria-label={t('orderDetail.returnEvidence.add')}
                            className="w-16 h-16 rounded-md border-2 border-dashed border-muted-foreground/30 flex items-center justify-center hover:border-muted-foreground/50 transition-colors"
                          >
                            <ImagePlus size={20} className="text-muted-foreground/50" />
                          </button>
                        )}
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
                        multiple
                        onChange={handleEvidenceSelect}
                        className="hidden"
                      />
                      <p className="text-xs text-muted-foreground">{t('orderDetail.returnEvidence.hint')}</p>
                    </div>

                    {submittingReturn && evidenceFiles.length > 0 && (
                      <div className="space-y-1.5">
                        <Progress value={uploadProgress} />
                        <p className="text-xs text-muted-foreground">
                          {uploadProgress < 100
                            ? t('orderDetail.returnEvidence.uploading', { progress: uploadProgress })
                            : t('orderDetail.returnEvidence.processing')}
                        </p>
                      </div>
                    )}

                    <DialogFooter>
                      <DialogClose asChild>
                        <Button variant="outline" size="sm">
                          {t('orderDetail.cancel')}
                        </Button>
                      </DialogClose>
                      <Button
                        size="sm"
                        disabled={submittingReturn}
                        onClick={handleReturnSubmit}
                        style={{
                          background: "hsl(var(--primary))",
                          color: "hsl(var(--primary-foreground))",
                        }}
                      >
                        {submittingReturn ? t('orderDetail.submitting') : t('orderDetail.submitReturn')}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </>
            )}
          </div>
        </div>

        {/* ── RIGHT: Info cards (320px) ── */}
        <div className="w-full lg:w-80 shrink-0 space-y-4">
          {/* Shipping Address */}
          <Card className="rounded-2xl shadow-sm">
            <CardHeader className="px-5 pt-5 pb-2">
              <div className="flex items-center gap-2">
                <MapPin size={14} style={{ color: "hsl(var(--primary))" }} />
                <CardTitle className="font-sans text-xs font-medium uppercase tracking-widest text-muted-foreground">
                  {t('orderDetail.shippingAddress')}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <p className="text-sm font-medium text-foreground">
                {order.recipientName}
              </p>
              <p className="text-sm text-muted-foreground mt-0.5">
                {order.recipientPhone}
              </p>
              <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                {[order.shippingAddress, order.shippingWard, order.shippingDistrict, order.shippingProvince]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            </CardContent>
          </Card>

          {/* Payment Method */}
          <Card className="rounded-2xl shadow-sm">
            <CardHeader className="px-5 pt-5 pb-2">
              <div className="flex items-center gap-2">
                <CreditCard
                  size={14}
                  style={{ color: "hsl(var(--primary))" }}
                />
                <CardTitle className="font-sans text-xs font-medium uppercase tracking-widest text-muted-foreground">
                  {t('orderDetail.paymentMethod')}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <div className="flex items-center gap-2">
                {order.paymentMethod === "COD" ? (
                  <Banknote size={18} className="text-foreground" />
                ) : (
                  <CreditCard size={18} className="text-foreground" />
                )}
                <span className="text-sm font-medium text-foreground">
                  {order.paymentMethod === "COD"
                    ? t('orderDetail.codPayment')
                    : order.paymentMethod === "VNPAY"
                      ? t('orderDetail.vnpayPayment')
                      : t('orderDetail.bankTransferPayment')}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Order Summary */}
          <Card className="rounded-2xl shadow-sm">
            <CardHeader className="px-5 pt-5 pb-2">
              <CardTitle className="font-sans text-xs font-medium uppercase tracking-widest text-muted-foreground">
                {t('orderDetail.orderSummary')}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{t('orderDetail.subtotal')}</span>
                <span className="text-foreground">
                  {formatVND(order.totalAmount)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{t('orderDetail.shipping')}</span>
                <span className="text-foreground">
                  {formatVND(order.shippingFee)}
                </span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    {t('orderDetail.voucherDiscount')}
                  </span>
                  <span className="text-emerald-600">
                    −{formatVND(order.discountAmount)}
                  </span>
                </div>
              )}
              <Separator className="my-2" />
              <div className="flex justify-between">
                <span className="text-sm font-semibold text-foreground">
                  {t('orderDetail.total')}
                </span>
                <span
                  className="text-base font-bold"
                  style={{ color: "hsl(var(--primary))" }}
                >
                  {formatVND(order.finalAmount)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
