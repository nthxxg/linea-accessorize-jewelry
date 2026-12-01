import { cn } from "@/lib/utils";
import { getPriceInfo } from "@/lib/price";

interface DiscountBadgeProps {
  price: number;
  discountPrice?: number | null;
  className?: string;
}

export const DiscountBadge = ({
  price,
  discountPrice,
  className,
}: DiscountBadgeProps) => {
  const { hasDiscount, discountPercent } = getPriceInfo(price, discountPrice);
  if (!hasDiscount || discountPercent < 1) return null;

  return (
    <div
      className={cn(
        "px-2 py-1 text-xs font-medium bg-foreground text-background",
        className,
      )}
    >
      -{discountPercent}%
    </div>
  );
};

export default DiscountBadge;
