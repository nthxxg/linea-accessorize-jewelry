import { useTranslation } from "react-i18next";

import { cn, formatVND } from "@/lib/utils";
import { getPriceInfo } from "@/lib/price";

type PriceDisplaySize = "sm" | "md" | "lg";

interface PriceDisplayProps {
  price: number;
  discountPrice?: number | null;
  size?: PriceDisplaySize;
 
  inline?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<
  PriceDisplaySize,
  { current: string; original: string }
> = {
  sm: {
    current: "text-sm font-medium",
    original: "text-xs",
  },
  md: {
    current: "text-base font-semibold",
    original: "text-sm",
  },
  lg: {
    current: "text-xl font-semibold",
    original: "text-sm font-light",
  },
};

export const PriceDisplay = ({
  price,
  discountPrice,
  size = "sm",
  
  inline = true,
  className,
}: PriceDisplayProps) => {
  const { t } = useTranslation("shop");
  const info = getPriceInfo(price, discountPrice);
  const sizes = SIZE_CLASSES[size];

  if (!info.hasDiscount) {
    return (
      <span
        className={cn(
          size === "lg" ? "text-xl font-semibold" : sizes.current,
          "text-foreground",
          className,
        )}
      >
        {formatVND(price)}
      </span>
    );
  }

  return (
    <div className={cn("flex flex-col gap-0.5", className)}>
      <div
        className={cn(
          inline ? "flex items-baseline gap-2" : "flex flex-col gap-0",
        )}
      >
        <span
          className={cn(sizes.current)}
          style={{ color: "hsl(var(--brand))" }}
        >
          {formatVND(info.effectivePrice)}
        </span>
        <span
          className={cn(sizes.original, "text-muted-foreground line-through")}
        >
          {formatVND(info.originalPrice)}
        </span>
      </div>
      
    </div>
  );
};

export default PriceDisplay;
