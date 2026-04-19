import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  Truck, Plus, Loader2, Zap, Clock, MoreHorizontal, Pencil, Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { cn, formatVND } from "@/lib/utils";
import { adminService } from "@/services/adminService";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface ShippingZone {
  id: string;
  name: string;
  regions: string[];
  baseRate: number;
  perKgRate: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  freeShippingThreshold: number;
  isActive: boolean;
}

interface ShippingCarrier {
  id: string;
  name: string;
  type: "standard" | "express" | "same_day";
  isEnabled: boolean;
  flatRate?: number;
  trackingUrlPattern?: string;
  cutoffTime?: string;
  surchargeMultiplier?: number;
  estimatedDays?: number;
  rateType?: "zone" | "flat";
}

interface FreeShippingRules {
  globalThreshold: number;
  isGlobalEnabled: boolean;
  allowVoucherFreeShipping: boolean;
  zoneOverrides: { zoneId: string; threshold: number }[];
}

// ─── Constants ─────────────────────────────────────────────────────────────────

const ALL_REGIONS = [
  "Ho Chi Minh City", "Hanoi", "Da Nang", "Can Tho", "Hai Phong",
  "Binh Duong", "Dong Nai", "Other Northern", "Other Central", "Other Southern",
];

const CUTOFF_TIMES = [
  "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
  "1:00 PM", "2:00 PM", "3:00 PM",
];

// ─── Mock initial data ──────────────────────────────────────────────────────────

const INITIAL_ZONES: ShippingZone[] = [
  {
    id: "z1", name: "Southern Vietnam",
    regions: ["Ho Chi Minh City", "Binh Duong", "Dong Nai", "Other Southern"],
    baseRate: 25000, perKgRate: 5000, estimatedDaysMin: 1, estimatedDaysMax: 2,
    freeShippingThreshold: 500000, isActive: true,
  },
  {
    id: "z2", name: "Northern Vietnam",
    regions: ["Hanoi", "Hai Phong", "Other Northern"],
    baseRate: 35000, perKgRate: 6000, estimatedDaysMin: 2, estimatedDaysMax: 3,
    freeShippingThreshold: 600000, isActive: true,
  },
  {
    id: "z3", name: "Central Vietnam",
    regions: ["Da Nang", "Other Central"],
    baseRate: 40000, perKgRate: 7000, estimatedDaysMin: 3, estimatedDaysMax: 4,
    freeShippingThreshold: 700000, isActive: true,
  },
  {
    id: "z4", name: "National (All)",
    regions: [...ALL_REGIONS],
    baseRate: 45000, perKgRate: 8000, estimatedDaysMin: 3, estimatedDaysMax: 5,
    freeShippingThreshold: 1000000, isActive: false,
  },
];

const INITIAL_CARRIERS: ShippingCarrier[] = [
  {
    id: "c1", name: "Standard Delivery", type: "standard", isEnabled: true,
    trackingUrlPattern: "https://tracking.ghtk.com/order/{trackingNumber}",
    rateType: "zone",
  },
  {
    id: "c2", name: "Express Delivery", type: "express", isEnabled: true,
    flatRate: 60000, estimatedDays: 1, surchargeMultiplier: 1.5,
  },
  {
    id: "c3", name: "Same Day (HCMC)", type: "same_day", isEnabled: false,
    flatRate: 150000, cutoffTime: "12:00 PM",
  },
];

// ─── Helpers ───────────────────────────────────────────────────────────────────

function GoldSaveButton({ saving, onClick, label = "Save", fullWidth = false }: {
  saving: boolean; onClick: () => void; label?: string; fullWidth?: boolean;
}) {
  return (
    <Button
      size="sm"
      disabled={saving}
      onClick={onClick}
      className={cn(
        "bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] hover:bg-[hsl(var(--brand))]/90 gap-2",
        fullWidth && "w-full h-10"
      )}
    >
      {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {label}
    </Button>
  );
}

// ─── Empty zone form ───────────────────────────────────────────────────────────

function emptyZone(): ShippingZone {
  return {
    id: `z${Date.now()}`,
    name: "", regions: [], baseRate: 0, perKgRate: 0,
    estimatedDaysMin: 1, estimatedDaysMax: 3,
    freeShippingThreshold: 0, isActive: true,
  };
}

// ─── Main component ────────────────────────────────────────────────────────────

export function ShippingConfig() {
  const { t } = useTranslation("adminSettings");
  const [zones, setZones] = useState<ShippingZone[]>(INITIAL_ZONES);
  const [zoneDialogOpen, setZoneDialogOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<ShippingZone | null>(null);
  const [deleteAlertZone, setDeleteAlertZone] = useState<ShippingZone | null>(null);

  const [carriers, setCarriers] = useState<ShippingCarrier[]>(INITIAL_CARRIERS);
  const [carrierDisableAlert, setCarrierDisableAlert] = useState<{
    carrier: ShippingCarrier;
    onConfirm: () => void;
  } | null>(null);

  const [freeShipping, setFreeShipping] = useState<FreeShippingRules>({
    globalThreshold: 500000,
    isGlobalEnabled: true,
    allowVoucherFreeShipping: true,
    zoneOverrides: INITIAL_ZONES.map(z => ({ zoneId: z.id, threshold: z.freeShippingThreshold })),
  });

  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [loaded, setLoaded] = useState(false);

  // Load shipping config from SystemSettings on mount
  useEffect(() => {
    async function loadConfig() {
      try {
        const settings = await adminService.getSettings();
        const zonesRaw = settings.find(s => s.key === "shipping_zones");
        const carriersRaw = settings.find(s => s.key === "shipping_carriers");
        const freeRaw = settings.find(s => s.key === "shipping_free_rules");
        if (zonesRaw) setZones(JSON.parse(zonesRaw.value));
        if (carriersRaw) setCarriers(JSON.parse(carriersRaw.value));
        if (freeRaw) setFreeShipping(JSON.parse(freeRaw.value));
      } catch {
        // Use defaults on first load / error
      } finally {
        setLoaded(true);
      }
    }
    loadConfig();
  }, []);

  async function doSave(key: string, label: string) {
    setSaving(p => ({ ...p, [key]: true }));
    try {
      if (key === "freeShipping") {
        // Save all three settings at once
        await Promise.all([
          adminService.upsertSetting("shipping_zones", JSON.stringify(zones)),
          adminService.upsertSetting("shipping_carriers", JSON.stringify(carriers)),
          adminService.upsertSetting("shipping_free_rules", JSON.stringify(freeShipping)),
        ]);
      } else if (key.startsWith("carrier-")) {
        await adminService.upsertSetting("shipping_carriers", JSON.stringify(carriers));
      }
      toast.success(t("shipping.toast.saveSuccess", { label }));
    } catch {
      toast.error(t("shipping.toast.saveError"));
    } finally {
      setSaving(p => ({ ...p, [key]: false }));
    }
  }

  // Zone handlers
  function openAddZone() {
    setEditingZone(emptyZone());
    setZoneDialogOpen(true);
  }

  function openEditZone(zone: ShippingZone) {
    setEditingZone({ ...zone });
    setZoneDialogOpen(true);
  }

  function saveZone() {
    if (!editingZone || !editingZone.name.trim()) return;
    setZones(prev => {
      const exists = prev.find(z => z.id === editingZone.id);
      if (exists) return prev.map(z => z.id === editingZone.id ? editingZone : z);
      return [...prev, editingZone];
    });
    // Sync freeShipping overrides
    setFreeShipping(prev => {
      const alreadyHas = prev.zoneOverrides.find(o => o.zoneId === editingZone.id);
      if (alreadyHas) return {
        ...prev,
        zoneOverrides: prev.zoneOverrides.map(o =>
          o.zoneId === editingZone.id ? { ...o, threshold: editingZone.freeShippingThreshold } : o
        ),
      };
      return {
        ...prev,
        zoneOverrides: [...prev.zoneOverrides, { zoneId: editingZone.id, threshold: editingZone.freeShippingThreshold }],
      };
    });
    setZoneDialogOpen(false);
    toast.success(t("shipping.toast.zoneSaved"));
    // Persist zone changes
    adminService.upsertSetting("shipping_zones", JSON.stringify(
      zones.map(z => z.id === editingZone.id ? editingZone : z).find(z => z.id === editingZone.id)
        ? zones.map(z => z.id === editingZone.id ? editingZone : z)
        : [...zones, editingZone]
    )).catch(() => {});
  }

  function deleteZone(zone: ShippingZone) {
    setZones(prev => prev.filter(z => z.id !== zone.id));
    setFreeShipping(prev => ({
      ...prev,
      zoneOverrides: prev.zoneOverrides.filter(o => o.zoneId !== zone.id),
    }));
    setDeleteAlertZone(null);
    toast.success(t("shipping.toast.zoneDeleted", { name: zone.name }));
    // Persist zone deletion
    const updatedZones = zones.filter(z => z.id !== zone.id);
    adminService.upsertSetting("shipping_zones", JSON.stringify(updatedZones)).catch(() => {});
  }

  function toggleZoneRegion(region: string) {
    if (!editingZone) return;
    const regions = editingZone.regions.includes(region)
      ? editingZone.regions.filter(r => r !== region)
      : [...editingZone.regions, region];
    setEditingZone({ ...editingZone, regions });
  }

  // Carrier handlers
  function handleCarrierToggle(carrier: ShippingCarrier) {
    if (carrier.isEnabled) {
      setCarrierDisableAlert({
        carrier,
        onConfirm: () => {
          setCarriers(prev => prev.map(c => c.id === carrier.id ? { ...c, isEnabled: false } : c));
          setCarrierDisableAlert(null);
        },
      });
    } else {
      setCarriers(prev => prev.map(c => c.id === carrier.id ? { ...c, isEnabled: true } : c));
    }
  }

  function updateCarrier<K extends keyof ShippingCarrier>(id: string, field: K, value: ShippingCarrier[K]) {
    setCarriers(prev => prev.map(c => c.id === id ? { ...c, [field]: value } : c));
  }

  function updateZoneOverride(zoneId: string, threshold: number) {
    setFreeShipping(prev => ({
      ...prev,
      zoneOverrides: prev.zoneOverrides.map(o =>
        o.zoneId === zoneId ? { ...o, threshold } : o
      ),
    }));
  }

  const truncateRegions = (regions: string[]) => {
    if (regions.length <= 2) return regions.join(", ");
    return `${regions.slice(0, 2).join(", ")} +${regions.length - 2} more`;
  };

  if (!loaded) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Truck className="h-5 w-5 text-[hsl(var(--brand))]" />
          <h3 className="text-base font-semibold">{t("shipping.heading")}</h3>
        </div>
        <p className="text-sm text-muted-foreground">{t("shipping.description")}</p>
      </div>
      <Separator />

      {/* ─── Section 1: Zones ─────────────────────────────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">{t("shipping.zonesHeading")}</h3>
          <Button
            size="sm"
            onClick={openAddZone}
            className="bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] hover:bg-[hsl(var(--brand))]/90 gap-1.5 h-8"
          >
            <Plus className="h-3.5 w-3.5" /> {t("shipping.addZoneButton")}
          </Button>
        </div>

        <div className="rounded-2xl border shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">{t("shipping.colZoneName")}</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">{t("shipping.colRegions")}</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">{t("shipping.colBaseRate")}</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">{t("shipping.colEstDays")}</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">{t("shipping.colStatus")}</th>
                <th className="w-12 px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {zones.map((zone, i) => (
                <tr key={zone.id} className={cn("transition-colors hover:bg-muted/20", i > 0 && "border-t")}>
                  <td className="px-4 py-3 font-medium">{zone.name}</td>
                  <td className="px-4 py-3 text-muted-foreground text-xs max-w-[200px]">
                    {truncateRegions(zone.regions)}
                  </td>
                  <td className="px-4 py-3">{formatVND(zone.baseRate)}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {zone.estimatedDaysMin}–{zone.estimatedDaysMax} days
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Switch
                      checked={zone.isActive}
                      onCheckedChange={checked =>
                        setZones(prev => prev.map(z => z.id === zone.id ? { ...z, isActive: checked } : z))
                      }
                    />
                  </td>
                  <td className="px-4 py-3">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEditZone(zone)}>
                          <Pencil className="h-4 w-4 mr-2" /> {t("shipping.actionEdit")}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => setDeleteAlertZone(zone)}
                        >
                          <Trash2 className="h-4 w-4 mr-2" /> {t("shipping.actionDelete")}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── Section 2: Carriers ──────────────────────────────────────────────── */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold">{t("shipping.carriersHeading")}</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {carriers.map(carrier => {
            const Icon = carrier.type === "express" ? Zap : carrier.type === "same_day" ? Clock : Truck;
            return (
              <Card key={carrier.id} className="rounded-2xl shadow-sm">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium text-sm">{carrier.name}</span>
                    </div>
                    <Switch
                      checked={carrier.isEnabled}
                      onCheckedChange={() => handleCarrierToggle(carrier)}
                    />
                  </div>
                </CardHeader>

                {carrier.isEnabled && (
                  <CardContent className="pt-0 space-y-3">
                    <Separator />

                    {carrier.type === "standard" && (
                      <>
                        <div className="space-y-1.5">
                          <Label className="text-xs">{t("shipping.trackingUrlLabel")}</Label>
                          <Input
                            value={carrier.trackingUrlPattern ?? ""}
                            onChange={e => updateCarrier(carrier.id, "trackingUrlPattern", e.target.value)}
                            placeholder={t("shipping.trackingUrlPlaceholder")}
                            className="text-xs h-8"
                          />
                          <p className="text-xs text-muted-foreground">{t("shipping.trackingUrlHint")}</p>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">{t("shipping.rateTypeLabel")}</Label>
                          <RadioGroup
                            value={carrier.rateType ?? "zone"}
                            onValueChange={v => updateCarrier(carrier.id, "rateType", v as "zone" | "flat")}
                            className="flex gap-4"
                          >
                            <div className="flex items-center gap-1.5">
                              <RadioGroupItem value="zone" id={`${carrier.id}-zone`} />
                              <Label htmlFor={`${carrier.id}-zone`} className="text-xs font-normal cursor-pointer">{t("shipping.useZoneRates")}</Label>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <RadioGroupItem value="flat" id={`${carrier.id}-flat`} />
                              <Label htmlFor={`${carrier.id}-flat`} className="text-xs font-normal cursor-pointer">{t("shipping.flatRateOption")}</Label>
                            </div>
                          </RadioGroup>
                        </div>
                        {carrier.rateType === "flat" && (
                          <div className="space-y-1.5">
                            <Label className="text-xs">{t("shipping.flatRateLabel")}</Label>
                            <Input
                              type="number"
                              value={carrier.flatRate ?? ""}
                              onChange={e => updateCarrier(carrier.id, "flatRate", Number(e.target.value))}
                              className="h-8"
                            />
                          </div>
                        )}
                      </>
                    )}

                    {carrier.type === "express" && (
                      <>
                        <div className="space-y-1.5">
                          <Label className="text-xs">{t("shipping.flatRateLabel")}</Label>
                          <Input
                            type="number"
                            value={carrier.flatRate ?? ""}
                            onChange={e => updateCarrier(carrier.id, "flatRate", Number(e.target.value))}
                            className="h-8"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">{t("shipping.estDaysLabel")}</Label>
                          <Input
                            type="number"
                            value={carrier.estimatedDays ?? ""}
                            onChange={e => updateCarrier(carrier.id, "estimatedDays", Number(e.target.value))}
                            className="h-8"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">{t("shipping.surchargeLabel")}</Label>
                          <Input
                            type="number"
                            step="0.1"
                            value={carrier.surchargeMultiplier ?? ""}
                            onChange={e => updateCarrier(carrier.id, "surchargeMultiplier", Number(e.target.value))}
                            className="h-8"
                          />
                        </div>
                      </>
                    )}

                    {carrier.type === "same_day" && (
                      <>
                        <div className="space-y-1.5">
                          <Label className="text-xs">{t("shipping.flatRateLabel")}</Label>
                          <Input
                            type="number"
                            value={carrier.flatRate ?? ""}
                            onChange={e => updateCarrier(carrier.id, "flatRate", Number(e.target.value))}
                            className="h-8"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">{t("shipping.cutoffTimeLabel")}</Label>
                          <Select
                            value={carrier.cutoffTime ?? "12:00 PM"}
                            onValueChange={v => updateCarrier(carrier.id, "cutoffTime", v)}
                          >
                            <SelectTrigger className="h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {CUTOFF_TIMES.map(t => (
                                <SelectItem key={t} value={t}>{t}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" />
                          {t("shipping.hcmcOnly")}
                        </p>
                      </>
                    )}

                    <div className="pt-1">
                      <GoldSaveButton
                        saving={!!saving[`carrier-${carrier.id}`]}
                        onClick={() => doSave(`carrier-${carrier.id}`, carrier.name)}
                      />
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      {/* ─── Section 3: Free Shipping Rules ──────────────────────────────────── */}
      <div className="space-y-4">
        <Separator />
        <h3 className="text-sm font-semibold">{t("shipping.freeShippingHeading")}</h3>

        {/* Global threshold */}
        <div className="flex items-center gap-4 p-4 rounded-xl border bg-muted/20">
          <div className="flex-1 space-y-1.5">
            <Label>{t("shipping.globalThresholdLabel")}</Label>
            <Input
              type="number"
              value={freeShipping.globalThreshold}
              onChange={e => setFreeShipping(p => ({ ...p, globalThreshold: Number(e.target.value) }))}
              className="max-w-[200px]"
            />
          </div>
          <div className="flex items-center gap-2">
            <Switch
              checked={freeShipping.isGlobalEnabled}
              onCheckedChange={checked => setFreeShipping(p => ({ ...p, isGlobalEnabled: checked }))}
            />
            <Label className="text-sm font-normal">{t("shipping.applyGloballyLabel")}</Label>
          </div>
        </div>

        {/* Per-zone overrides */}
        {zones.length > 0 && (
          <div className="rounded-xl border overflow-hidden">
            <div className="bg-muted/40 px-4 py-2 border-b">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{t("shipping.perZoneOverridesHeading")}</p>
            </div>
            <table className="w-full text-sm">
              <tbody>
                {zones.map((zone, i) => {
                  const override = freeShipping.zoneOverrides.find(o => o.zoneId === zone.id);
                  return (
                    <tr key={zone.id} className={cn("hover:bg-muted/20", i > 0 && "border-t")}>
                      <td className="px-4 py-2.5 font-medium">{zone.name}</td>
                      <td className="px-4 py-2.5 w-48">
                        <Input
                          type="number"
                          value={override?.threshold ?? zone.freeShippingThreshold}
                          onChange={e => updateZoneOverride(zone.id, Number(e.target.value))}
                          className="h-8"
                          placeholder="0 = no free shipping"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">
                        {formatVND(override?.threshold ?? zone.freeShippingThreshold)} {t("shipping.thresholdText")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Promo voucher switch */}
        <div className="flex items-center gap-3 p-3 rounded-xl border">
          <Switch
            checked={freeShipping.allowVoucherFreeShipping}
            onCheckedChange={checked => setFreeShipping(p => ({ ...p, allowVoucherFreeShipping: checked }))}
          />
          <div>
            <Label className="font-medium cursor-pointer">{t("shipping.voucherFreeShippingLabel")}</Label>
            <p className="text-xs text-muted-foreground">{t("shipping.voucherFreeShippingHint")}</p>
          </div>
        </div>

        <GoldSaveButton
          saving={!!saving.freeShipping}
          onClick={() => doSave("freeShipping", "Shipping")}
          label={t("shipping.saveAllButton")}
          fullWidth
        />
      </div>

      {/* ─── Add/Edit Zone Dialog ─────────────────────────────────────────────── */}
      <Dialog open={zoneDialogOpen} onOpenChange={open => !open && setZoneDialogOpen(false)}>
        <DialogContent className="max-w-[520px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif font-light text-xl">
              {zones.find(z => z.id === editingZone?.id) ? t("shipping.dialogEditTitle") : t("shipping.dialogAddTitle")}
            </DialogTitle>
          </DialogHeader>

          {editingZone && (
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label>{t("shipping.zoneNameLabel")} <span className="text-destructive">*</span></Label>
                <Input
                  value={editingZone.name}
                  onChange={e => setEditingZone({ ...editingZone, name: e.target.value })}
                  placeholder={t("shipping.zoneNamePlaceholder")}
                />
              </div>

              <div className="space-y-2">
                <Label>{t("shipping.regionsLabel")}</Label>
                <div className="border rounded-lg p-3 max-h-[200px] overflow-y-auto">
                  <div className="grid grid-cols-2 gap-2">
                    {ALL_REGIONS.map(region => (
                      <div key={region} className="flex items-center gap-2">
                        <Checkbox
                          id={`edit-${region}`}
                          checked={editingZone.regions.includes(region)}
                          onCheckedChange={() => toggleZoneRegion(region)}
                        />
                        <Label htmlFor={`edit-${region}`} className="font-normal text-sm cursor-pointer">
                          {region}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
                {editingZone.regions.length > 0 && (
                  <p className="text-xs text-muted-foreground">{t("shipping.regionsSelected", { count: editingZone.regions.length })}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{t("shipping.baseRateLabel")}</Label>
                  <Input
                    type="number"
                    value={editingZone.baseRate}
                    onChange={e => setEditingZone({ ...editingZone, baseRate: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("shipping.perKgRateLabel")}</Label>
                  <Input
                    type="number"
                    value={editingZone.perKgRate}
                    onChange={e => setEditingZone({ ...editingZone, perKgRate: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{t("shipping.minDaysLabel")}</Label>
                  <Input
                    type="number"
                    value={editingZone.estimatedDaysMin}
                    onChange={e => setEditingZone({ ...editingZone, estimatedDaysMin: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("shipping.maxDaysLabel")}</Label>
                  <Input
                    type="number"
                    value={editingZone.estimatedDaysMax}
                    onChange={e => setEditingZone({ ...editingZone, estimatedDaysMax: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>{t("shipping.freeShippingThresholdLabel")}</Label>
                <Input
                  type="number"
                  value={editingZone.freeShippingThreshold}
                  onChange={e => setEditingZone({ ...editingZone, freeShippingThreshold: Number(e.target.value) })}
                  placeholder={t("shipping.freeShippingHint")}
                />
              </div>

              <div className="flex items-center gap-3">
                <Switch
                  checked={editingZone.isActive}
                  onCheckedChange={checked => setEditingZone({ ...editingZone, isActive: checked })}
                />
                <Label className="font-normal cursor-pointer">{t("shipping.activeLabel")}</Label>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="ghost" onClick={() => setZoneDialogOpen(false)}>{t("shipping.deleteCancel")}</Button>
            <Button
              onClick={saveZone}
              disabled={!editingZone?.name.trim()}
              className="bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] hover:bg-[hsl(var(--brand))]/90"
            >
              {t("shipping.saveZoneButton")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Delete Zone AlertDialog ──────────────────────────────────────────── */}
      <AlertDialog open={!!deleteAlertZone} onOpenChange={open => !open && setDeleteAlertZone(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("shipping.deleteZoneDialogTitle", { name: deleteAlertZone?.name ?? "" })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("shipping.deleteZoneDialogDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("shipping.deleteCancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteAlertZone && deleteZone(deleteAlertZone)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t("shipping.deleteConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ─── Carrier Disable AlertDialog ─────────────────────────────────────── */}
      <AlertDialog open={!!carrierDisableAlert} onOpenChange={open => !open && setCarrierDisableAlert(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("shipping.disableDialogTitle", { name: carrierDisableAlert?.carrier.name ?? "" })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("shipping.disableDialogDesc", { name: carrierDisableAlert?.carrier.name ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("shipping.deleteCancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={carrierDisableAlert?.onConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t("shipping.deleteConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default ShippingConfig;
