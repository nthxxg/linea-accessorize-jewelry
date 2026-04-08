/**
 * Size preset suggestions for common jewelry categories.
 * These are optional — admin/staff can always add custom sizes per product.
 */

export type SizePresetKey = "ring" | "bracelet" | "necklace";

export const SIZE_PRESETS: Record<SizePresetKey, { label: string; unit: string; values: string[] }> = {
  ring: {
    label: "Nhẫn",
    unit: "mm",
    values: ["6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20"],
  },
  bracelet: {
    label: "Vòng tay / Lắc tay",
    unit: "cm",
    values: ["36", "38", "40", "42", "44", "46", "50", "51", "52", "53", "54", "55", "60"],
  },
  necklace: {
    label: "Dây chuyền",
    unit: "cm",
    values: ["36", "38", "40", "42", "45", "48", "50", "55", "60"],
  },
};

/** Get preset size values for a given preset key. */
export function getSizePresetValues(key: SizePresetKey): string[] {
  return SIZE_PRESETS[key]?.values ?? [];
}

/** Get the default unit for a given preset key. */
export function getSizePresetUnit(key: SizePresetKey): string {
  return SIZE_PRESETS[key]?.unit ?? "mm";
}
