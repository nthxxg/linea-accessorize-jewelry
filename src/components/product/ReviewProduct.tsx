import { useState, useRef, useEffect, useCallback } from "react";
import Camera from "lucide-react/dist/esm/icons/camera";
import Check from "lucide-react/dist/esm/icons/check";
import Loader2 from "lucide-react/dist/esm/icons/loader-2";
import X from "lucide-react/dist/esm/icons/x";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ReviewProductProps {
  productName?: string;
  productImage?: string;
}

const RATING_LABELS = ["", "Kém", "Trung bình", "Tốt", "Rất tốt", "Xuất sắc"];

const StarIcon = ({
  filled,
  onMouseEnter,
  onMouseLeave,
  onClick,
}: {
  filled: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onClick: () => void;
}) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 20 20"
    className="w-10 h-10 cursor-pointer transition-transform duration-100 hover:scale-110"
    fill={filled ? "hsl(var(--brand))" : "none"}
    stroke={filled ? "hsl(var(--brand))" : "hsl(var(--muted-foreground))"}
    strokeWidth="1"
    onMouseEnter={onMouseEnter}
    onMouseLeave={onMouseLeave}
    onClick={onClick}
  >
    <path
      fillRule="evenodd"
      d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z"
      clipRule="evenodd"
    />
  </svg>
);

const ReviewProduct = ({
  productName = "Bông Tai Pantheon",
  productImage,
}: ReviewProductProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<{ file: File; preview: string }[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [ratingError, setRatingError] = useState("");
  const [textError, setTextError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // Auto-close after success
  useEffect(() => {
    if (!submitted) return;
    const closeTimer = setTimeout(() => setIsOpen(false), 2000);
    return () => clearTimeout(closeTimer);
  }, [submitted]);

  // Reset state after dialog fully closes
  const resetAll = useCallback(() => {
    setRating(0);
    setHoverRating(0);
    setTitle("");
    setText("");
    setPhotos((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.preview));
      return [];
    });
    setSubmitting(false);
    setSubmitted(false);
    setRatingError("");
    setTextError("");
  }, []);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setTimeout(resetAll, 300);
    }
  };

  const handleSubmit = async () => {
    let valid = true;
    if (rating === 0) {
      setRatingError("Vui lòng chọn đánh giá");
      valid = false;
    } else {
      setRatingError("");
    }
    if (text.trim().length < 20) {
      setTextError("Đánh giá phải có ít nhất 20 ký tự");
      valid = false;
    } else {
      setTextError("");
    }
    if (!valid) return;

    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 1500));
    setSubmitting(false);
    setSubmitted(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const valid = files.filter((f) => f.size <= 5 * 1024 * 1024);
    const newPhotos = valid.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setPhotos((prev) => [...prev, ...newPhotos].slice(0, 5));
    if (fileRef.current) fileRef.current.value = "";
  };

  const removePhoto = (idx: number) => {
    setPhotos((prev) => {
      URL.revokeObjectURL(prev[idx].preview);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const displayRating = hoverRating || rating;

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <Button
        variant="outline"
        onClick={() => setIsOpen(true)}
        className="w-full h-12 font-light rounded-none border-foreground text-foreground hover:bg-foreground hover:text-background"
      >
        Viết đánh giá
      </Button>

      <DialogContent className="sm:max-w-lg !rounded-none max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl font-light">
            Viết đánh giá
          </DialogTitle>
          <div className="flex items-center gap-3 mt-2">
            {productImage && (
              <img
                src={productImage}
                alt={productName}
                className="w-12 h-12 rounded object-cover flex-shrink-0"
              />
            )}
            <p className="text-sm text-muted-foreground font-light">
              {productName}
            </p>
          </div>
        </DialogHeader>

        {submitted ? (
          /* ── Success state ── */
          <div className="flex flex-col items-center py-10 gap-3">
            <div className="rounded-full bg-green-100 p-4">
              <Check size={32} className="text-green-600" />
            </div>
            <h3 className="font-serif text-lg mt-2">
              Cảm ơn bạn đã đánh giá!
            </h3>
            <p className="text-sm text-muted-foreground">
              Đánh giá của bạn đang chờ phê duyệt
            </p>
          </div>
        ) : (
          /* ── Review form ── */
          <div className="space-y-5 py-1">
            {/* 1. Star rating */}
            <div className="space-y-2">
              <label className="text-sm font-light text-foreground">
                Đánh giá <span className="text-destructive">*</span>
              </label>
              <div
                className="flex gap-1"
                onMouseLeave={() => setHoverRating(0)}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <StarIcon
                    key={star}
                    filled={star <= displayRating}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => {
                      setRating(star);
                      setRatingError("");
                    }}
                  />
                ))}
              </div>
              {displayRating > 0 && (
                <p className="text-sm font-light text-[hsl(var(--brand))]">
                  {RATING_LABELS[displayRating]}
                </p>
              )}
              {ratingError && (
                <p className="text-sm text-destructive">{ratingError}</p>
              )}
            </div>

            {/* 2. Verified purchase badge */}
            <Badge className="bg-green-100 text-green-700 border-green-200 font-light text-xs px-2 py-0.5 rounded-full w-fit">
              ✓ Đã xác minh mua hàng
            </Badge>

            {/* 3. Review title */}
            <div className="space-y-1.5">
              <label className="text-sm font-light text-foreground">
                Tiêu đề đánh giá{" "}
                <span className="text-muted-foreground">(không bắt buộc)</span>
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Tóm tắt trải nghiệm của bạn"
                className="rounded-none font-light h-10"
              />
            </div>

            {/* 4. Review text */}
            <div className="space-y-1.5">
              <label className="text-sm font-light text-foreground">
                Đánh giá <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Textarea
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    if (e.target.value.trim().length >= 20) setTextError("");
                  }}
                  placeholder="Chia sẻ suy nghĩ của bạn về sản phẩm này..."
                  maxLength={500}
                  rows={4}
                  className="resize-none rounded-none font-light pb-6"
                />
                <span className="absolute bottom-2 right-3 text-xs text-muted-foreground pointer-events-none">
                  {text.length} / 500
                </span>
              </div>
              {textError && (
                <p className="text-sm text-destructive">{textError}</p>
              )}
            </div>

            {/* 5. Photo upload */}
            <div className="space-y-2">
              <label className="text-sm font-light text-foreground">
                Hình ảnh{" "}
                <span className="text-muted-foreground">(không bắt buộc)</span>
              </label>
              <div className="flex gap-2 flex-wrap">
                {/* Filled photo previews */}
                {photos.map((p, i) => (
                  <div
                    key={i}
                    className="relative w-20 h-20 rounded-md overflow-hidden flex-shrink-0 border border-border"
                  >
                    <img
                      src={p.preview}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    <button
                      onClick={() => removePhoto(i)}
                      className="absolute top-0.5 right-0.5 bg-black/60 rounded-full w-4 h-4 flex items-center justify-center hover:bg-black/80 transition-colors"
                      aria-label="Xóa ảnh"
                    >
                      <X size={10} className="text-white" />
                    </button>
                  </div>
                ))}

                {/* Add photo box */}
                {photos.length < 5 && (
                  <button
                    onClick={() => fileRef.current?.click()}
                    className={cn(
                      "w-20 h-20 rounded-md border-2 border-dashed border-border",
                      "flex flex-col items-center justify-center gap-1",
                      "text-muted-foreground hover:border-[hsl(var(--brand))] hover:text-[hsl(var(--brand))]",
                      "transition-colors duration-150 flex-shrink-0"
                    )}
                  >
                    <Camera size={18} />
                    <span className="text-[10px] font-light">Thêm ảnh</span>
                  </button>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          </div>
        )}

        {!submitted && (
          <DialogFooter className="gap-2 pt-2">
            <Button
              variant="ghost"
              onClick={() => handleOpenChange(false)}
              className="font-light rounded-none"
            >
              Hủy
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={submitting}
              className="h-10 px-6 bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] hover:bg-[hsl(var(--brand))]/90 font-light rounded-none min-w-[130px]"
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <Loader2 size={14} className="animate-spin" />
                  Đang gửi…
                </span>
              ) : (
                "Gửi đánh giá"
              )}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ReviewProduct;
