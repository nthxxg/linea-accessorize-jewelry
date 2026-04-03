/**
 * Category-based size options for variant generation.
 * Extracted from the hardcoded getSizesForCategory() in ProductInfo.tsx.
 */

export const SIZE_OPTIONS: Record<string, string[]> = {
  ring: ["6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20"],
  bracelet: ["36", "38", "40", "42", "44", "46", "50", "51", "52", "53", "54", "55", "60"],
  necklace: ["36", "38", "40", "42", "45", "48", "50", "55", "60"],
};

/**
 * Determine which size category a product belongs to based on category slug.
 * Returns empty array for categories without sizes (e.g., earrings).
 */
export function getSizesForCategorySlug(slug: string | undefined): string[] {
  if (!slug) return [];
  // Earrings contain "ring" substring but have no sizes — check first
  if (slug.includes("earring") || slug.includes("bong-tai") || slug.includes("hoa-tai")) return [];
  if (slug.includes("nhan") || slug.includes("ring")) return SIZE_OPTIONS.ring;
  if (slug.includes("vong") || slug.includes("bracelet")) return SIZE_OPTIONS.bracelet;
  if (slug.includes("day-chuyen") || slug.includes("necklace")) return SIZE_OPTIONS.necklace;
  return [];
}

export function getSizeCategoryKey(slug: string | undefined): string | null {
  if (!slug) return null;
  if (slug.includes("earring") || slug.includes("bong-tai") || slug.includes("hoa-tai")) return null;
  if (slug.includes("nhan") || slug.includes("ring")) return "ring";
  if (slug.includes("vong") || slug.includes("bracelet")) return "bracelet";
  if (slug.includes("day-chuyen") || slug.includes("necklace")) return "necklace";
  return null;
}
