import { cn } from "@/lib/utils";
import { getMaterialColor } from "@/constants/materials";

export interface SwatchMaterial {
  id: string;
  value: string;
  label: string;
  colorHex: string | null;
}

interface MaterialSwatchRowProps {
  materials: SwatchMaterial[];
  selectedMaterialId: string | null;
  onSelect: (materialId: string) => void;
  /** sm = listing card (22px circle), md = detail page (24px circle). Defaults to sm. */
  size?: "sm" | "md";
  /** Stops click events from bubbling to a wrapping <Link>. Defaults to true. */
  stopPropagation?: boolean;
  className?: string;
}

const MaterialSwatchRow = ({
  materials,
  selectedMaterialId,
  onSelect,
  size = "sm",
  stopPropagation = true,
  className,
}: MaterialSwatchRowProps) => {
  if (!materials || materials.length === 0) return null;

  const buttonSize = size === "sm" ? "w-[22px] h-[22px]" : "w-6 h-6";

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {materials.map((m) => {
        const color = m.colorHex ?? getMaterialColor(m.value) ?? "#CCCCCC";
        const isSelected = selectedMaterialId === m.id;
        return (
          <button
            key={m.id}
            type="button"
            title={m.label}
            aria-label={m.label}
            aria-pressed={isSelected}
            onClick={(e) => {
              if (stopPropagation) {
                e.preventDefault();
                e.stopPropagation();
              }
              onSelect(m.id);
            }}
            style={{ backgroundColor: color }}
            className={cn(
              "rounded-full border-2 border-background transition-[outline] outline-offset-1",
              buttonSize,
              isSelected
                ? "outline outline-1 outline-foreground"
                : "outline outline-1 outline-transparent hover:outline-foreground/40",
            )}
          />
        );
      })}
    </div>
  );
};

export default MaterialSwatchRow;
