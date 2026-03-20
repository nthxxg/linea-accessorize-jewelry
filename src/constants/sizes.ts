/**
 * Category-based size options for variant generation.
 * Extracted from the hardcoded getSizesForCategory() in ProductInfo.tsx.
 */

export const SIZE_OPTIONS: Record<string, string[]> = {
  ring: ["3", "3.5", "4", "4.5", "5", "5.5", "6", "6.5", "7", "7.5", "8", "8.5", "9"],
  bracelet: ['6.5"', '7"', '7.5"', '8"'],
  necklace: ['16"', '18"', '20"', '24"'],
};

/**
 * Determine which size category a product belongs to based on category slug.
 * Returns empty array for categories without sizes (e.g., earrings).
 */
export function getSizesForCategorySlug(slug: string | undefined): string[] {
  if (!slug) return [];
  if (slug.includes("nhan") || slug.includes("ring")) return SIZE_OPTIONS.ring;
  if (slug.includes("vong") || slug.includes("bracelet")) return SIZE_OPTIONS.bracelet;
  if (slug.includes("day-chuyen") || slug.includes("necklace")) return SIZE_OPTIONS.necklace;
  return [];
}

export function getSizeCategoryKey(slug: string | undefined): string | null {
  if (!slug) return null;
  if (slug.includes("nhan") || slug.includes("ring")) return "ring";
  if (slug.includes("vong") || slug.includes("bracelet")) return "bracelet";
  if (slug.includes("day-chuyen") || slug.includes("necklace")) return "necklace";
  return null;
}
