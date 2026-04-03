import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { format, subDays, startOfYear } from "date-fns";
import { Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import apiClient from "@/services/apiClient";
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
  const { t } = useTranslation("adminSettings");

  const FORMAT_LABELS: Record<ExportFormat, string> = {
    xlsx: t("reportExport.formatXlsx"),
    csv: t("reportExport.formatCsv"),
    pdf: t("reportExport.formatPdf"),
  };

  const SECTION_LABELS: Array<{ key: keyof ExportConfig["sections"]; label: string }> = [
    { key: "revenue",   label: t("reportExport.sectionRevenue") },
    { key: "orders",    label: t("reportExport.sectionOrders") },
    { key: "products",  label: t("reportExport.sectionProducts") },
    { key: "customers", label: t("reportExport.sectionCustomers") },
    { key: "inventory", label: t("reportExport.sectionInventory") },
  ];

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

    try {
      const selectedSections = SECTION_LABELS
        .filter((s) => sections[s.key])
        .map((s) => s.key)
        .join(",");

      const sectionNames = SECTION_LABELS
        .filter((s) => sections[s.key])
        .map((s) => s.label)
        .join(", ");

      const response = await apiClient.get("/reports/export", {
        params: {
          format: format_,
          sections: selectedSections,
          dateFrom,
          dateTo,
        },
        responseType: "blob",
      });

      const blob = new Blob([response.data], { type: response.headers["content-type"] || "text/csv" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `linea-report-${new Date().toISOString().split("T")[0]}.${FORMAT_EXT[format_]}`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      toast.success(t("reportExport.toastSuccess"), {
        description: `${FORMAT_LABELS[format_]} · ${sectionNames}`,
      });

      onClose();
    } catch {
      toast.error(t("reportExport.toastError"));
    } finally {
      setGenerating(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[480px] w-full gap-0 p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border">
          <div className="flex items-center gap-2.5">
            <Download size={18} style={{ color: "hsl(var(--brand))" }} />
            <DialogTitle className="text-base font-semibold">{t("reportExport.dialogTitle")}</DialogTitle>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {t("reportExport.dialogDescription")}
          </p>
        </DialogHeader>

        <div className="px-6 py-5 space-y-5 overflow-y-auto max-h-[70vh]">
          {/* Format */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{t("reportExport.formatLabel")}</Label>
            <Select value={format_} onValueChange={(v) => setFormat(v as ExportFormat)}>
              <SelectTrigger className="h-9 rounded-none text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="xlsx">
                  <span className="flex items-center gap-2">
                    <FileSpreadsheet size={14} className="text-green-600" />
                    {t("reportExport.formatXlsx")}
                  </span>
                </SelectItem>
                <SelectItem value="csv">
                  <span className="flex items-center gap-2">
                    <FileText size={14} className="text-blue-600" />
                    {t("reportExport.formatCsv")}
                  </span>
                </SelectItem>
                <SelectItem value="pdf">
                  <span className="flex items-center gap-2">
                    <FileText size={14} className="text-red-600" />
                    {t("reportExport.formatPdf")}
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Date range */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{t("reportExport.dateRangeLabel")}</Label>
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
                  {p === "7d" ? t("reportExport.preset7days") : p === "30d" ? t("reportExport.preset30days") : p === "90d" ? t("reportExport.preset90days") : t("reportExport.presetThisYear")}
                </button>
              ))}
            </div>
          </div>

          {/* Sections */}
          <div className="space-y-2">
            <Label className="text-xs font-medium">{t("reportExport.sectionsLabel")}</Label>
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
              <p className="text-[11px] text-destructive">{t("reportExport.sectionRequired")}</p>
            )}
          </div>

          {/* Preview summary */}
          <Card className="rounded-xl border-border bg-muted/40">
            <CardContent className="p-4 space-y-1.5">
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span>
                  <span className="font-medium text-foreground">{t("reportExport.previewFormat")}</span>{" "}
                  {FORMAT_LABELS[format_]}
                </span>
                <span className="text-border">|</span>
                <span>
                  <span className="font-medium text-foreground">{t("reportExport.previewPeriod")}</span>{" "}
                  {dateFrom ? formatDisplayDate(dateFrom) : "—"}{" "}
                  –{" "}
                  {dateTo ? formatDisplayDate(dateTo) : "—"}
                </span>
                <span className="text-border">|</span>
                <span>
                  <span className="font-medium text-foreground">{t("reportExport.previewSections")}</span>{" "}
                  {selectedCount} {t("reportExport.previewSelected")}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {t("reportExport.estimatedSize")}{" "}
                <span className="font-medium text-foreground">{FILE_SIZE_MOCK[format_]}</span>
              </p>
            </CardContent>
          </Card>
        </div>

        <DialogFooter className="px-6 py-4 border-t border-border gap-2">
          <Button variant="ghost" size="sm" className="rounded-none" onClick={onClose} disabled={generating}>
            {t("reportExport.cancel")}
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
                {t("reportExport.generating")}
              </>
            ) : (
              <>
                <Download size={14} />
                {t("reportExport.generateButton")}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default ReportExportDialog;
