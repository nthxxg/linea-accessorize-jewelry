import { useState, useMemo } from "react";
import { format, subDays, subMonths, startOfYear } from "date-fns";
import { Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";

// ─── Types ───────────────────────────────────────────────────────────────────

type ExportFormat = "xlsx" | "csv" | "pdf";

interface ExportConfig {
  format: ExportFormat;
  dateFrom: string;
  dateTo: string;
  sections: {
    revenue: boolean;
    orders: boolean;
    products: boolean;
    customers: boolean;
    inventory: boolean;
  };
}

export interface ReportExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentTab?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const FORMAT_LABELS: Record<ExportFormat, string> = {
  xlsx: "Excel (.xlsx)",
  csv: "CSV (.csv)",
  pdf: "PDF (.pdf)",
};

const FORMAT_EXT: Record<ExportFormat, string> = {
  xlsx: "xlsx",
  csv: "csv",
  pdf: "pdf",
};

const FILE_SIZE_MOCK: Record<ExportFormat, string> = {
  xlsx: "~2.4 MB",
  csv: "~0.8 MB",
  pdf: "~3.1 MB",
};

const SECTION_LABELS: Array<{ key: keyof ExportConfig["sections"]; label: string }> = [
  { key: "revenue", label: "Revenue Summary" },
  { key: "orders", label: "Order Details" },
  { key: "products", label: "Product Performance" },
  { key: "customers", label: "Customer Analytics" },
  { key: "inventory", label: "Inventory Status" },
];

function toInputDate(d: Date) {
  return format(d, "yyyy-MM-dd");
}

function formatDisplayDate(dateStr: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(dateStr));
}

function defaultSectionsForTab(tab?: string): ExportConfig["sections"] {
  return {
    revenue: tab !== "products" && tab !== "customers",
    orders: tab !== "products" && tab !== "customers",
    products: tab === "products" || !tab,
    customers: tab === "customers" || !tab,
    inventory: false,
  };
}

// ─── Component ───────────────────────────────────────────────────────────────

export function ReportExportDialog({ isOpen, onClose, currentTab }: ReportExportDialogProps) {
  const [format_, setFormat] = useState<ExportFormat>("xlsx");
  const [dateFrom, setDateFrom] = useState(() => toInputDate(subDays(new Date(), 29)));
  const [dateTo, setDateTo] = useState(() => toInputDate(new Date()));
  const [sections, setSections] = useState<ExportConfig["sections"]>(() =>
    defaultSectionsForTab(currentTab)
  );
  const [generating, setGenerating] = useState(false);

  const selectedCount = useMemo(() => Object.values(sections).filter(Boolean).length, [sections]);
  const generateDisabled = selectedCount === 0 || generating;

  function applyPreset(preset: "7d" | "30d" | "90d" | "year") {
    const now = new Date();
    const map = {
      "7d": subDays(now, 6),
      "30d": subDays(now, 29),
      "90d": subDays(now, 89),
      "year": startOfYear(now),
    };
    setDateFrom(toInputDate(map[preset]));
    setDateTo(toInputDate(now));
  }

  function toggleSection(key: keyof ExportConfig["sections"]) {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleGenerate() {
    if (generateDisabled) return;
    setGenerating(true);

    await new Promise((r) => setTimeout(r, 2000));

    // Build mock CSV content
    const sectionNames = SECTION_LABELS
      .filter((s) => sections[s.key])
      .map((s) => s.label)
      .join(", ");

    const content = [
      "LINEA JEWELRY — REPORT EXPORT",
      `Export Date: ${new Date().toISOString()}`,
      `Format: ${FORMAT_LABELS[format_]}`,
      `Period: ${dateFrom} to ${dateTo}`,
      `Sections: ${sectionNames}`,
      "",
      "--- REVENUE SUMMARY ---",
      "Date,Revenue,Orders",
      "2026-01-01,15000000,42",
      "2026-01-02,18500000,51",
      "2026-01-03,12000000,35",
      "",
      "--- ORDER DETAILS ---",
      "Order#,Customer,Total,Status",
      "ORD-2026-001,Nguyen Thi Lan,1200000,Delivered",
      "ORD-2026-002,Tran Van Minh,850000,Pending",
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `linea-report-${format_}-${new Date().toISOString().split("T")[0]}.${FORMAT_EXT[format_]}`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    toast.success("Report exported successfully", {
      description: `${FORMAT_LABELS[format_]} · ${sectionNames}`,
    });

    setGenerating(false);
    onClose();
  }

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[480px] w-full gap-0 p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border">
          <div className="flex items-center gap-2.5">
            <Download size={18} style={{ color: "hsl(var(--brand))" }} />
            <DialogTitle className="text-base font-semibold">Export Report</DialogTitle>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Configure and download your report data
          </p>
        </DialogHeader>

        <div className="px-6 py-5 space-y-5 overflow-y-auto max-h-[70vh]">
          {/* Format */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Export Format</Label>
            <Select value={format_} onValueChange={(v) => setFormat(v as ExportFormat)}>
              <SelectTrigger className="h-9 rounded-none text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="xlsx">
                  <span className="flex items-center gap-2">
                    <FileSpreadsheet size={14} className="text-green-600" />
                    Excel (.xlsx)
                  </span>
                </SelectItem>
                <SelectItem value="csv">
                  <span className="flex items-center gap-2">
                    <FileText size={14} className="text-blue-600" />
                    CSV (.csv)
                  </span>
                </SelectItem>
                <SelectItem value="pdf">
                  <span className="flex items-center gap-2">
                    <FileText size={14} className="text-red-600" />
                    PDF (.pdf)
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Date range */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Date Range</Label>
            <div className="flex gap-2">
              <div className="flex-1">
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-9 rounded-none text-sm"
                />
              </div>
              <span className="flex items-center text-muted-foreground text-sm">—</span>
              <div className="flex-1">
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-9 rounded-none text-sm"
                />
              </div>
            </div>
            {/* Presets */}
            <div className="flex gap-1.5 flex-wrap">
              {(["7d", "30d", "90d", "year"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => applyPreset(p)}
                  className="px-2.5 py-1 text-[11px] rounded border border-border text-muted-foreground hover:border-[hsl(var(--brand))] hover:text-foreground transition-colors"
                >
                  {p === "7d" ? "7 days" : p === "30d" ? "30 days" : p === "90d" ? "90 days" : "This Year"}
                </button>
              ))}
            </div>
          </div>

          {/* Sections */}
          <div className="space-y-2">
            <Label className="text-xs font-medium">Include in Report</Label>
            <div className="space-y-2.5">
              {SECTION_LABELS.map(({ key, label }) => (
                <div key={key} className="flex items-center gap-2.5">
                  <Checkbox
                    id={`section-${key}`}
                    checked={sections[key]}
                    onCheckedChange={() => toggleSection(key)}
                  />
                  <Label htmlFor={`section-${key}`} className="text-sm font-normal cursor-pointer">
                    {label}
                  </Label>
                </div>
              ))}
            </div>
            {selectedCount === 0 && (
              <p className="text-[11px] text-destructive">Please select at least one section.</p>
            )}
          </div>

          {/* Preview summary */}
          <Card className="rounded-xl border-border bg-muted/40">
            <CardContent className="p-4 space-y-1.5">
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span>
                  <span className="font-medium text-foreground">Format:</span>{" "}
                  {FORMAT_LABELS[format_]}
                </span>
                <span className="text-border">|</span>
                <span>
                  <span className="font-medium text-foreground">Period:</span>{" "}
                  {dateFrom ? formatDisplayDate(dateFrom) : "—"}{" "}
                  –{" "}
                  {dateTo ? formatDisplayDate(dateTo) : "—"}
                </span>
                <span className="text-border">|</span>
                <span>
                  <span className="font-medium text-foreground">Sections:</span>{" "}
                  {selectedCount} selected
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Estimated file size:{" "}
                <span className="font-medium text-foreground">{FILE_SIZE_MOCK[format_]}</span>
              </p>
            </CardContent>
          </Card>
        </div>

        <DialogFooter className="px-6 py-4 border-t border-border gap-2">
          <Button variant="ghost" size="sm" className="rounded-none" onClick={onClose} disabled={generating}>
            Cancel
          </Button>
          <Button
            size="sm"
            className="rounded-none gap-2 min-w-[160px]"
            style={
              !generateDisabled
                ? { background: "hsl(var(--brand))", color: "hsl(var(--brand-foreground))" }
                : undefined
            }
            onClick={handleGenerate}
            disabled={generateDisabled}
          >
            {generating ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Download size={14} />
                Generate &amp; Download
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default ReportExportDialog;
