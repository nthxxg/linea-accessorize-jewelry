import { useEffect, useMemo, useState, useRef } from "react";
import ImageZoom from "./ImageZoom";
import { cn } from "@/lib/utils";
import type { ProductImage } from "@/types/api.types";

interface ProductImageGalleryProps {
  images: ProductImage[];
  productName: string;
  /** When set, the gallery jumps to the first image whose materialId matches. */
  selectedMaterialId?: string | null;
}

const ProductImageGallery = ({ images, productName, selectedMaterialId }: ProductImageGalleryProps) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [zoomInitialIndex, setZoomInitialIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const sorted = useMemo(
    () => [...images].sort((a, b) => a.displayOrder - b.displayOrder),
    [images],
  );
  const imageUrls = sorted.map((img) => img.url);

  if (imageUrls.length === 0) {
    imageUrls.push("/placeholder.svg");
  }

  // Jump to the first image tagged with the selected material. Graceful no-op when no match.
  useEffect(() => {
    if (!selectedMaterialId) return;
    const idx = sorted.findIndex((img) => img.materialId === selectedMaterialId);
    if (idx >= 0) setCurrentImageIndex(idx);
  }, [selectedMaterialId, sorted]);

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % imageUrls.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + imageUrls.length) % imageUrls.length);
  };

  const handleImageClick = (index: number) => {
    setZoomInitialIndex(index);
    setIsZoomOpen(true);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;

    const difference = touchStartX.current - touchEndX.current;
    const minSwipeDistance = 50;

    if (Math.abs(difference) > minSwipeDistance) {
      if (difference > 0) nextImage();
      else prevImage();
    }

    touchStartX.current = null;
    touchEndX.current = null;
  };

  return (
    <div className="w-full">
      {/* Desktop: Thumbnail + main image gallery */}
      <div className="hidden lg:flex gap-4">
        {/* Thumbnail strip */}
        {imageUrls.length > 1 && (
          <div className="w-20 flex flex-col gap-3 max-h-[700px] overflow-y-auto shrink-0">
            {imageUrls.map((url, index) => (
              <button
                key={index}
                onClick={() => setCurrentImageIndex(index)}
                className={cn(
                  "w-20 h-20 overflow-hidden border transition-colors",
                  index === currentImageIndex
                    ? "border-foreground"
                    : "border-transparent hover:border-muted-foreground/40"
                )}
              >
                <img
                  src={url}
                  alt={sorted[index]?.altText ?? `${productName} thumbnail ${index + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}

        {/* Main image */}
        <div
          className="flex-1 aspect-square overflow-hidden cursor-pointer group"
          onClick={() => handleImageClick(currentImageIndex)}
        >
          <img
            src={imageUrls[currentImageIndex]}
            alt={sorted[currentImageIndex]?.altText ?? `${productName} view ${currentImageIndex + 1}`}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>
      </div>

      {/* Tablet/Mobile: Image slider */}
      <div className="lg:hidden">
        <div className="relative">
          <div
            className="w-full aspect-square overflow-hidden cursor-pointer group touch-pan-y"
            onClick={() => handleImageClick(currentImageIndex)}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <img
              src={imageUrls[currentImageIndex]}
              alt={sorted[currentImageIndex]?.altText ?? `${productName} view ${currentImageIndex + 1}`}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] select-none"
            />
          </div>

          {imageUrls.length > 1 && (
            <div className="flex justify-center mt-4 gap-2">
              {imageUrls.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentImageIndex(index)}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    index === currentImageIndex ? "bg-foreground" : "bg-muted"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Image Zoom Modal */}
      <ImageZoom
        images={imageUrls}
        initialIndex={zoomInitialIndex}
        isOpen={isZoomOpen}
        onClose={() => setIsZoomOpen(false)}
      />
    </div>
  );
};

export default ProductImageGallery;
