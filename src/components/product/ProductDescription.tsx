import { useState } from "react";
import ChevronDown from "lucide-react/dist/esm/icons/chevron-down";
import ChevronUp from "lucide-react/dist/esm/icons/chevron-up";
import { Button } from "@/components/ui/button";
import ReviewProduct from "./ReviewProduct";
import ReportReviewDialog from "./ReportReviewDialog";
import type { Product } from "@/types/api.types";

const CustomStar = ({ filled, className }: { filled: boolean; className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 20 20"
    fill="currentColor"
    className={`w-3 h-3 ${filled ? 'text-foreground' : 'text-muted-foreground/30'} ${className}`}
  >
    <path
      fillRule="evenodd"
      d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z"
      clipRule="evenodd"
    />
  </svg>
);

interface ProductDescriptionProps {
  product: Product;
}

const ProductDescription = ({ product }: ProductDescriptionProps) => {
  const [isDescriptionOpen, setIsDescriptionOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isCareOpen, setIsCareOpen] = useState(false);
  const [isReviewsOpen, setIsReviewsOpen] = useState(false);

  const reviews = product.reviews ?? [];
  const avgRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  return (
    <div className="space-y-0 mt-8 border-t border-border">
      {/* Description */}
      {product.description && (
        <div className="border-b border-border">
          <Button
            variant="ghost"
            onClick={() => setIsDescriptionOpen(!isDescriptionOpen)}
            className="w-full h-14 px-0 justify-between hover:bg-transparent font-light rounded-none"
          >
            <span>Mô tả</span>
            {isDescriptionOpen ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
          {isDescriptionOpen && (
            <div className="pb-6 space-y-4">
              <p className="text-sm font-light text-muted-foreground leading-relaxed">
                {product.description}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Product Details */}
      <div className="border-b border-border">
        <Button
          variant="ghost"
          onClick={() => setIsDetailsOpen(!isDetailsOpen)}
          className="w-full h-14 px-0 justify-between hover:bg-transparent font-light rounded-none"
        >
          <span>Chi tiết sản phẩm</span>
          {isDetailsOpen ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </Button>
        {isDetailsOpen && (
          <div className="pb-6 space-y-3">
            {product.sku && (
              <div className="flex justify-between">
                <span className="text-sm font-light text-muted-foreground">SKU</span>
                <span className="text-sm font-light text-foreground">{product.sku}</span>
              </div>
            )}
            {product.material && (
              <div className="flex justify-between">
                <span className="text-sm font-light text-muted-foreground">Chất liệu</span>
                <span className="text-sm font-light text-foreground">{product.material}</span>
              </div>
            )}
            {product.color && (
              <div className="flex justify-between">
                <span className="text-sm font-light text-muted-foreground">Màu sắc</span>
                <span className="text-sm font-light text-foreground">{product.color}</span>
              </div>
            )}
            {product.weight && (
              <div className="flex justify-between">
                <span className="text-sm font-light text-muted-foreground">Trọng lượng</span>
                <span className="text-sm font-light text-foreground">{product.weight}g</span>
              </div>
            )}
            {product.category && (
              <div className="flex justify-between">
                <span className="text-sm font-light text-muted-foreground">Danh mục</span>
                <span className="text-sm font-light text-foreground">{product.category.name}</span>
              </div>
            )}
            {product.brand && (
              <div className="flex justify-between">
                <span className="text-sm font-light text-muted-foreground">Thương hiệu</span>
                <span className="text-sm font-light text-foreground">{product.brand.name}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Care Instructions */}
      <div className="border-b border-border">
        <Button
          variant="ghost"
          onClick={() => setIsCareOpen(!isCareOpen)}
          className="w-full h-14 px-0 justify-between hover:bg-transparent font-light rounded-none"
        >
          <span>Bảo quản & Vệ sinh</span>
          {isCareOpen ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </Button>
        {isCareOpen && (
          <div className="pb-6 space-y-4">
            <ul className="space-y-2">
              <li className="text-sm font-light text-muted-foreground">• Lau bằng vải mềm, khô sau mỗi lần đeo</li>
              <li className="text-sm font-light text-muted-foreground">• Tránh tiếp xúc với nước hoa, kem dưỡng và các sản phẩm tẩy rửa</li>
              <li className="text-sm font-light text-muted-foreground">• Bảo quản trong túi đựng trang sức khi không đeo</li>
              <li className="text-sm font-light text-muted-foreground">• Tháo ra trước khi bơi, tập thể dục hoặc tắm</li>
            </ul>
            <p className="text-sm font-light text-muted-foreground">
              Để vệ sinh chuyên nghiệp, hãy đến tiệm kim hoàn gần nhất hoặc liên hệ đội ngũ chăm sóc khách hàng của chúng tôi.
            </p>
          </div>
        )}
      </div>

      {/* Customer Reviews */}
      <div className="border-b border-border lg:mb-16">
        <Button
          variant="ghost"
          onClick={() => setIsReviewsOpen(!isReviewsOpen)}
          className="w-full h-14 px-0 justify-between hover:bg-transparent font-light rounded-none"
        >
          <div className="flex items-center gap-3">
            <span>Đánh giá từ khách hàng</span>
            {reviews.length > 0 && (
              <div className="flex items-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <CustomStar
                    key={star}
                    filled={star <= Math.round(avgRating)}
                  />
                ))}
                <span className="text-sm font-light text-muted-foreground ml-1">
                  {avgRating.toFixed(1)}
                </span>
              </div>
            )}
            {reviews.length === 0 && (
              <span className="text-sm font-light text-muted-foreground">Chưa có đánh giá</span>
            )}
          </div>
          {isReviewsOpen ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </Button>
        {isReviewsOpen && (
          <div className="pb-6 space-y-6">
            <ReviewProduct />

            {reviews.length > 0 ? (
              <div className="space-y-6">
                {reviews.map((review) => {
                  const reviewerName = `${review.user.firstName} ${review.user.lastName.charAt(0)}.`;
                  return (
                    <div key={review.id} className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="flex items-center">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <CustomStar key={star} filled={star <= review.rating} />
                            ))}
                          </div>
                          <span className="text-sm font-light text-muted-foreground">
                            {reviewerName}
                          </span>
                        </div>
                        <ReportReviewDialog
                          reviewId={review.id}
                          reviewerName={reviewerName}
                          rating={review.rating}
                          reviewText={review.comment ?? ""}
                        />
                      </div>
                      {review.comment && (
                        <p className="text-sm font-light text-muted-foreground leading-relaxed">
                          &ldquo;{review.comment}&rdquo;
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm font-light text-muted-foreground">
                Hãy là người đầu tiên đánh giá sản phẩm này.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductDescription;
