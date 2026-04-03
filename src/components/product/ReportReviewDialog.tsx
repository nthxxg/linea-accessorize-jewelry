import { useState } from "react";
import { useTranslation } from "react-i18next";
import Flag from "lucide-react/dist/esm/icons/flag";
import Loader2 from "lucide-react/dist/esm/icons/loader-2";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
// Migrated from useToast to Sonner for consistent toast notifications
import { toast } from "sonner";
import { reviewService } from "@/services/reviewService";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface ReportReviewData {
  reviewId: string;
  reason: "spam" | "inappropriate" | "fake" | "harassment" | "other";
  details?: string;
}

export interface ReportReviewDialogProps {
  reviewId: string;
  reviewerName: string;
  rating: number;
  reviewText: string;
  isReported?: boolean;
  onReport?: (data: ReportReviewData) => void;
}

type ReasonKey = ReportReviewData["reason"];

const MAX_DETAILS = 500;

// ─── Mini star row ─────────────────────────────────────────────────────────────
function MiniStars({ rating }: { rating: number }) {
  const filled = Math.round(rating);
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg
          key={s}
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className={`w-3 h-3 ${s <= filled ? "text-[hsl(var(--brand))]" : "text-muted-foreground/30"}`}
        >
          <path
            fillRule="evenodd"
            d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z"
            clipRule="evenodd"
          />
        </svg>
      ))}
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────
export function ReportReviewDialog({
  reviewId,
  reviewerName,
  rating,
  reviewText,
  isReported = false,
  onReport,
}: ReportReviewDialogProps) {
  const { t } = useTranslation('shop');
  const REASONS: { value: ReasonKey; label: string }[] = [
    { value: "spam", label: t('report.spam') },
    { value: "inappropriate", label: t('report.inappropriate') },
    { value: "fake", label: t('report.fake') },
    { value: "harassment", label: t('report.harassment') },
    { value: "other", label: t('report.other') },
  ];
  const [open, setOpen] = useState(false);
  const [reported, setReported] = useState(isReported);
  const [reason, setReason] = useState<ReasonKey | "">("");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const handleOpen = () => {
    if (reported) return;
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setReason("");
    setDetails("");
  };

  const handleSubmit = async () => {
    if (!reason) return;
    setSubmitting(true);
    try {
      await reviewService.reportReview(reviewId, {
        reason: reason as ReasonKey,
        details: details.trim() || undefined,
      });
      const data: ReportReviewData = {
        reviewId,
        reason: reason as ReasonKey,
        details: details.trim() || undefined,
      };
      onReport?.(data);
      setReported(true);
      handleClose();
      toast.success(t('report.successTitle'), { description: t('report.successDesc') });
    } catch {
      toast.error(t('report.errorTitle'), { description: t('report.errorDesc') });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={`h-8 w-8 transition-colors ${
              reported
                ? "text-muted-foreground cursor-not-allowed"
                : "text-muted-foreground hover:text-red-500"
            }`}
            disabled={reported}
            onClick={handleOpen}
            aria-label={reported ? t('report.reportedAriaLabel') : t('report.reportAriaLabel')}
          >
            <Flag
              size={16}
              className={reported ? "fill-muted-foreground" : ""}
            />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          {reported ? t('report.reportedTooltip') : t('report.reportTooltip')}
        </TooltipContent>
      </Tooltip>

      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-[440px] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">
              {t('report.dialogTitle')}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {t('report.dialogDesc')}
            </DialogDescription>
          </DialogHeader>

          {/* Review preview */}
          <Card className="p-3 bg-muted/40 border-border rounded-xl">
            <div className="flex items-center gap-2 mb-1.5">
              <MiniStars rating={rating} />
              <span className="text-xs font-medium text-foreground">
                {reviewerName}
              </span>
            </div>
            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
              {reviewText}
            </p>
          </Card>

          {/* Reason selection */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">
              {t('report.reasonLabel')} <span className="text-red-500">*</span>
            </p>
            <RadioGroup
              value={reason}
              onValueChange={(v) => setReason(v as ReasonKey)}
              className="space-y-1"
            >
              {REASONS.map((r) => (
                <div key={r.value} className="flex items-center gap-3">
                  <RadioGroupItem
                    value={r.value}
                    id={`reason-${reviewId}-${r.value}`}
                    className="border-border data-[state=checked]:border-[hsl(var(--brand))] data-[state=checked]:bg-[hsl(var(--brand))] data-[state=checked]:text-[hsl(var(--brand-foreground))]"
                  />
                  <Label
                    htmlFor={`reason-${reviewId}-${r.value}`}
                    className="text-sm font-normal text-foreground cursor-pointer"
                  >
                    {r.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Additional details */}
          <div className="space-y-1.5">
            <Label className="text-sm font-medium text-foreground">
              {t('report.additionalLabel')}{" "}
              <span className="text-muted-foreground font-normal">
                {t('report.additionalOptional')}
              </span>
            </Label>
            <div className="relative">
              <Textarea
                placeholder={t('report.additionalPlaceholder')}
                rows={3}
                value={details}
                onChange={(e) =>
                  setDetails(e.target.value.slice(0, MAX_DETAILS))
                }
                className="resize-none rounded-xl text-sm pr-3"
              />
              <span className="absolute bottom-2 right-3 text-xs text-muted-foreground">
                {details.length} / {MAX_DETAILS}
              </span>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-1">
            <Button
              variant="ghost"
              onClick={handleClose}
              className="rounded-xl text-sm"
            >
              {t('report.cancel')}
            </Button>
            <Button
              disabled={!reason || submitting}
              onClick={handleSubmit}
              className="bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] hover:bg-[hsl(var(--brand))]/90 rounded-xl text-sm min-w-[130px]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t('report.submitting')}
                </>
              ) : (
                t('report.submit')
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default ReportReviewDialog;
