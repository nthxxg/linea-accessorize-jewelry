export const MATERIAL_OPTIONS = [
  { value: "Yellow Gold", label: "Vàng", color: "#D4AF37" },
  { value: "White Gold", label: "Vàng trắng", color: "#E5E4E2" },
  { value: "Rose Gold", label: "Vàng hồng", color: "#B76E79" },
  { value: "Silver", label: "Bạc", color: "#AAA9AD" },
] as const;

const colorMap: Map<string, string> = new Map(MATERIAL_OPTIONS.map((o) => [o.value, o.color]));

export function getMaterialColor(value: string): string | undefined {
  return colorMap.get(value);
}

const labelMap: Map<string, string> = new Map(MATERIAL_OPTIONS.map((o) => [o.value, o.label]));

export function parseMaterials(value?: string | null): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function getMaterialLabel(value: string): string {
  return labelMap.get(value) ?? value;
}

export function formatMaterials(values: string[]): string {
  return values.join(",");
}
