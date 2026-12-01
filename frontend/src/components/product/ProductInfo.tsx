import { useState, useMemo, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Minus from "lucide-react/dist/esm/icons/minus";
import Plus from "lucide-react/dist/esm/icons/plus";
import Ruler from "lucide-react/dist/esm/icons/ruler";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cartStore";
import { toast } from "sonner";
import SizeChartDialog from "./SizeChartDialog";
import PriceDisplay from "@/components/product/PriceDisplay";
import { resolveProductPricing } from "@/lib/price";
import { getMaterialLabel as getConstantsMaterialLabel, getMaterialColor as getConstantsMaterialColor } from "@/constants/materials";
import type { Product, ProductVariant } from "@/types/api.types";

function getDefaultTab(slug: string | undefined): "nhan" | "vong-tay" | "day-chuyen" {
  if (!slug) return "nhan";
  if (slug.includes("vong") || slug.includes("bracelet")) return "vong-tay";
  if (slug.includes("day-chuyen") || slug.includes("necklace")) return "day-chuyen";
  return "nhan";
}

function isBraceletCategory(slug: string | undefined): boolean {
  if (!slug) return false;
  return slug.includes("vong") || slug.includes("bracelet");
}

interface ProductInfoProps {
  product: Product;
  /** Currently selected material id (controlled by parent for image-gallery sync). Optional. */
  selectedMaterialId?: string | null;
  /** Notifies parent when the user picks a material so the parent can sync the gallery. */
  onMaterialChange?: (materialId: string | null) => void;
}

const ProductInfo = ({ product, selectedMaterialId: controlledMaterialId, onMaterialChange }: ProductInfoProps) => {
  const { t } = useTranslation('shop');
  const navigate = useNavigate();
  const [quantity, setQuantity] = useState(1);
  
  const [isSizeChartOpen, setIsSizeChartOpen] = useState(false);
  const addItem = useCartStore((state) => state.addItem);

  const categorySlug = product.category?.slug;
  const showBraceletKit = isBraceletCategory(categorySlug);
  const hasVariants = product.hasVariants && (product.variants?.length ?? 0) > 0;
  const variants = useMemo(() => product.variants ?? [], [product.variants]);

  // Materials and sizes come directly from the product (product-scoped)
  const apiMaterials = useMemo(() => product.materials ?? [], [product.materials]);
  const apiSizes = useMemo(() => product.sizes ?? [], [product.sizes]);

  // Build lookup maps from product materials
  const materialLabelMap = useMemo(() => new Map(apiMaterials.map((m) => [m.value, m.label])), [apiMaterials]);
  const materialColorMap = useMemo(() => new Map(apiMaterials.map((m) => [m.value, m.colorHex])), [apiMaterials]);
  const getMaterialLabel = (value: string) => materialLabelMap.get(value) ?? getConstantsMaterialLabel(value);
  const getMaterialColor = (value: string) => materialColorMap.get(value) ?? getConstantsMaterialColor(value);

  // Extract unique materials and sizes from variant attributes
  const { variantMaterials, variantSizes } = useMemo(() => {
    if (!hasVariants) return { variantMaterials: [] as string[], variantSizes: [] as string[] };

    const materialsSet = new Set<string>();
    const sizesSet = new Set<string>();
    for (const v of variants) {
      for (const attr of v.attributes) {
        if (attr.name === "Material") materialsSet.add(attr.value);
        if (attr.name === "Size") sizesSet.add(attr.value);
      }
    }
    // Preserve a sensible order for sizes using the product's size list
    const knownSizes = apiSizes.map((s) => s.value);
    const orderedSizes = knownSizes.length > 0
      ? knownSizes.filter((s) => sizesSet.has(s))
      : Array.from(sizesSet);

    return {
      variantMaterials: Array.from(materialsSet),
      variantSizes: orderedSizes,
    };
  }, [hasVariants, variants, apiSizes]);

  const usingVariantMaterials = hasVariants && variantMaterials.length > 0;
  // Materials to display: from variants if available, otherwise from product's material records
  const materials = useMemo(() => {
    if (usingVariantMaterials) return variantMaterials;
    return apiMaterials.filter((m) => m.isActive).map((m) => m.value);
  }, [usingVariantMaterials, variantMaterials, apiMaterials]);
  const sizes = useMemo(
    () => (hasVariants ? variantSizes : apiSizes.filter((s) => s.isActive).map((s) => s.value)),
    [hasVariants, variantSizes, apiSizes],
  );

  // Maps for converting between material `value` (used for variant matching) and database `id` (used for image linking)
  const valueToIdMap = useMemo(
    () => new Map(apiMaterials.map((m) => [m.value, m.id])),
    [apiMaterials],
  );
  const idToValueMap = useMemo(
    () => new Map(apiMaterials.map((m) => [m.id, m.value])),
    [apiMaterials],
  );

  // Material is fully controlled by the parent (ProductDetail). Derive the display value from
  // the controlled id; fall back to the first material when the parent hasn't initialised yet
  // or holds a stale id from a previous product (during SPA navigation).
  const selectedMaterial: string | null = useMemo(() => {
    if (controlledMaterialId) {
      const fromMap = idToValueMap.get(controlledMaterialId);
      if (fromMap !== undefined) return fromMap;
    }
    return materials[0] ?? null;
  }, [controlledMaterialId, idToValueMap, materials]);

  const [selectedSize, setSelectedSize] = useState<string | null>(sizes[0] ?? null);

  // Find the matching variant for the current selection
  const selectedVariant: ProductVariant | null = useMemo(() => {
    if (!hasVariants) return null;
    return variants.find((v) => {
      const attrMap = Object.fromEntries(v.attributes.map((a) => [a.name, a.value]));
      const materialMatch = !usingVariantMaterials || !selectedMaterial || attrMap["Material"] === selectedMaterial;
      const sizeMatch = !selectedSize || attrMap["Size"] === selectedSize;
      return materialMatch && sizeMatch && v.isActive;
    }) ?? null;
  }, [hasVariants, variants, selectedMaterial, selectedSize, usingVariantMaterials]);

  // Determine availability of each size for the selected material
  const sizeAvailability = useMemo(() => {
    if (!hasVariants) return new Map<string, boolean>();
    const map = new Map<string, boolean>();
    for (const size of sizes) {
      const v = variants.find((v) => {
        const attrMap = Object.fromEntries(v.attributes.map((a) => [a.name, a.value]));
        const materialMatch = !usingVariantMaterials || !selectedMaterial || attrMap["Material"] === selectedMaterial;
        return materialMatch && attrMap["Size"] === size && v.isActive;
      });
      map.set(size, v ? v.stockQuantity > 0 : false);
    }
    return map;
  }, [hasVariants, variants, sizes, selectedMaterial, usingVariantMaterials]);

  // Resolve display price & stock
  // Discount luôn lấy từ cấp product; variant chỉ override base price (xem docs/promotional-price-display-bug-analysis.md)
  const { price: originalPrice, discountPrice: variantDiscountPrice } =
    resolveProductPricing({
      productPrice: product.price,
      productDiscountPrice: product.discountPrice,
      variantPrice: hasVariants && selectedVariant ? selectedVariant.price : null,
    });
  const currentStock = hasVariants && selectedVariant
    ? selectedVariant.stockQuantity
    : product.stockQuantity;
  const outOfStock = currentStock <= 0;

  // Reactive clamp: when the user switches variant to one with less stock,
  // shrink `quantity` to fit so it never exceeds what we'll ship. The "+"
  // button is already disabled at the cap, but switching variant can leave
  // `quantity` orphaned above the new stock — this reconciles that.
  useEffect(() => {
    if (currentStock <= 0) return;
    setQuantity((prev) => {
      if (prev > currentStock) {
        toast.info(t('product.quantityAdjusted', { qty: currentStock }));
        return currentStock;
      }
      return prev;
    });
  }, [selectedVariant?.id, currentStock, t]);

  const buildCartItem = () => {
    if (hasVariants && !selectedVariant) {
      toast.error(t('product.selectVariantTitle'), {
        description: t('product.selectVariantDesc'),
      });
      return null;
    }

    const primaryImage = product.images?.find((img) => img.isPrimary);
    const imageUrl = primaryImage?.url ?? product.images?.[0]?.url ?? "/placeholder.svg";

    const variantAttributes = selectedVariant
      ? Object.fromEntries(selectedVariant.attributes.map((a) => [a.name, a.value]))
      : null;

    if (variantAttributes && !usingVariantMaterials && selectedMaterial) {
      variantAttributes["Material"] = selectedMaterial;
    }

    return {
      productId: product.id,
      variantId: selectedVariant?.id ?? null,
      name: product.name,
      slug: product.slug,
      sku: selectedVariant?.sku ?? product.sku ?? null,
      price: originalPrice,
      discountPrice: variantDiscountPrice,
      image: imageUrl,
      category: product.category?.name ?? "",
      maxStock: currentStock,
      variantAttributes,
    };
  };

  const handleAddToBag = () => {
    const item = buildCartItem();
    if (!item) return;

    const safeQty = Math.min(quantity, currentStock);
    addItem(item, safeQty);
    toast.success(t('product.addedToCart'), {
      description: t('product.addedToCartDesc', {
        qty: safeQty,
        name: product.name,
        variant: selectedVariant ? ` (${selectedVariant.attributes.map((a) => a.value).join(", ")})` : "",
      }),
    });
  };

  const handleBuyNow = () => {
    const item = buildCartItem();
    if (!item) return;

    const safeQty = Math.min(quantity, currentStock);
    navigate('/thanh-toan', {
      state: { buyNowItem: { ...item, quantity: safeQty } },
    });
  };

  const incrementQuantity = () =>
    setQuantity((prev) => Math.min(prev + 1, currentStock));
  const decrementQuantity = () =>
    setQuantity((prev) => Math.max(1, prev - 1));

  return (
    <div className="space-y-6">

      {/* Product title and price — stacked */}
      <div className="space-y-3">

        <h1 className="text-sm md:text-2xl font-sans font-normal text-foreground">
          {product.name}
        </h1>
        {(selectedVariant?.sku ?? product.sku) && (
          <p className="text-xs font-light text-muted-foreground">
            Mã: {selectedVariant?.sku ?? product.sku}
          </p>
        )}
        <div className="pt-1">
          <PriceDisplay
            price={originalPrice}
            discountPrice={variantDiscountPrice}
            size="lg"
            inline={true}
            
          />
        </div>
      </div>

      {/* Material */}
      {materials.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-light text-foreground">{t('product.material')}</h3>
          <div className="flex flex-wrap gap-2">
            {materials.map((m) => (
              <button
                key={m}
                onClick={() => {
                  if (!onMaterialChange) return;
                  onMaterialChange(valueToIdMap.get(m) ?? null);
                }}
                title={getMaterialLabel(m)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-none border px-5 py-2.5 text-sm font-light transition-colors",
                  selectedMaterial === m
                    ? "border-foreground "
                    : "border-border hover:border-foreground"
                )}
              >
                <div
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: getMaterialColor(m) }}
                />
                {getMaterialLabel(m)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Size selector */}
      {sizes.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-light text-foreground">{t('product.size')}</h3>
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => {
              const isAvailable = hasVariants ? (sizeAvailability.get(size) ?? true) : true;
              return (
                <button
                  key={size}
                  onClick={() => isAvailable && setSelectedSize(size)}
                  disabled={!isAvailable}
                  className={cn(
                    "min-w-[3rem] px-3 py-2 border text-sm font-light transition-colors",
                    selectedSize === size
                      ? "border-foreground"
                      : isAvailable
                        ? "border-border hover:border-foreground"
                        : "border-border opacity-30 cursor-not-allowed line-through"
                  )}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
      )}

      
      {/* Quantity and Add to Cart */}
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <span className="text-sm font-light text-foreground">{t('product.quantity')}</span>
          <div className="flex items-center border border-border">
            <Button
              variant="ghost"
              size="sm"
              onClick={decrementQuantity}
              disabled={outOfStock}
              className="h-10 w-10 p-0 hover:bg-transparent hover:opacity-50 rounded-none border-none"
            >
              <Minus className="h-4 w-4" />
            </Button>
            <span className="h-10 flex items-center px-4 text-sm font-light min-w-12 justify-center border-l border-r border-border">
              {quantity}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={incrementQuantity}
              disabled={outOfStock || quantity >= currentStock}
              className="h-10 w-10 p-0 hover:bg-transparent hover:opacity-50 rounded-none border-none"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Size chart button — only for categories with sizes */}
        {sizes.length > 0 && (
          <button
            onClick={() => setIsSizeChartOpen(true)}
            className="flex items-center gap-2 text-sm font-light text-muted-foreground hover:text-foreground transition-colors"
          >
            <Ruler className="h-4 w-4" />
            {t('product.sizeChart')}
          </button>
        )}

        <Button
          className="w-full h-12 bg-foreground text-background hover:bg-foreground/90 font-light rounded-none"
          onClick={handleBuyNow}
          disabled={outOfStock}
        >
          {outOfStock ? t('product.outOfStock') : t('product.buyNow')}
        </Button>

        <Button
          variant="outline"
          className="w-full h-12 font-light rounded-none border-foreground"
          onClick={handleAddToBag}
          disabled={outOfStock}
        >
          {outOfStock ? t('product.outOfStock') : t('product.addToCart')}
        </Button>
      </div>

      {/* Size chart dialog */}
      <SizeChartDialog
        open={isSizeChartOpen}
        onOpenChange={setIsSizeChartOpen}
        defaultTab={getDefaultTab(categorySlug)}
      />
    </div>
  );
};

export default ProductInfo;
