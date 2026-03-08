import { useState } from "react";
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
import { cn } from "@/lib/utils";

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

const formatVND = (n: number) => new Intl.NumberFormat("vi-VN").format(n);

function GoldSaveButton({ saving, onClick, label = "Save", fullWidth = false }: {
  saving: boolean; onClick: () => void; label?: string; fullWidth?: boolean;
}) {
  return (
    <Button
      size="sm"
      disabled={saving}
      onClick={onClick}
      className={cn(
        "bg-[hsl(var(--gold))] text-[hsl(var(--gold-foreground))] hover:bg-[hsl(var(--gold))]/90 gap-2",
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

  function doSave(key: string, label: string) {
    setSaving(p => ({ ...p, [key]: true }));
    setTimeout(() => {
      setSaving(p => ({ ...p, [key]: false }));
      toast.success(`${label} settings saved`);
    }, 1000);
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
    toast.success("Shipping zone saved");
  }

  function deleteZone(zone: ShippingZone) {
    setZones(prev => prev.filter(z => z.id !== zone.id));
    setFreeShipping(prev => ({
      ...prev,
      zoneOverrides: prev.zoneOverrides.filter(o => o.zoneId !== zone.id),
    }));
    setDeleteAlertZone(null);
    toast.success(`Zone "${zone.name}" deleted`);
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

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Truck className="h-5 w-5 text-[hsl(var(--gold))]" />
          <h3 className="text-base font-semibold">Shipping Configuration</h3>
        </div>
        <p className="text-sm text-muted-foreground">Manage shipping zones, carriers, and delivery rules</p>
      </div>
      <Separator />

      {/* ─── Section 1: Zones ─────────────────────────────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Shipping Zones</h3>
          <Button
            size="sm"
            onClick={openAddZone}
            className="bg-[hsl(var(--gold))] text-[hsl(var(--gold-foreground))] hover:bg-[hsl(var(--gold))]/90 gap-1.5 h-8"
          >
            <Plus className="h-3.5 w-3.5" /> Add Zone
          </Button>
        </div>

        <div className="rounded-2xl border shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Zone Name</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Regions</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Base Rate</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Est. Days</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">Status</th>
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
                  <td className="px-4 py-3">₫{formatVND(zone.baseRate)}</td>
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
                          <Pencil className="h-4 w-4 mr-2" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => setDeleteAlertZone(zone)}
                        >
                          <Trash2 className="h-4 w-4 mr-2" /> Delete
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
        <h3 className="text-sm font-semibold">Shipping Carriers</h3>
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
                          <Label className="text-xs">Tracking URL Pattern</Label>
                          <Input
                            value={carrier.trackingUrlPattern ?? ""}
                            onChange={e => updateCarrier(carrier.id, "trackingUrlPattern", e.target.value)}
                            placeholder="https://tracking.example.com/{trackingNumber}"
                            className="text-xs h-8"
                          />
                          <p className="text-xs text-muted-foreground">Use {"{trackingNumber}"} as placeholder</p>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Rate Type</Label>
                          <RadioGroup
                            value={carrier.rateType ?? "zone"}
                            onValueChange={v => updateCarrier(carrier.id, "rateType", v as "zone" | "flat")}
                            className="flex gap-4"
                          >
                            <div className="flex items-center gap-1.5">
                              <RadioGroupItem value="zone" id={`${carrier.id}-zone`} />
                              <Label htmlFor={`${carrier.id}-zone`} className="text-xs font-normal cursor-pointer">Use zone rates</Label>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <RadioGroupItem value="flat" id={`${carrier.id}-flat`} />
                              <Label htmlFor={`${carrier.id}-flat`} className="text-xs font-normal cursor-pointer">Flat rate</Label>
                            </div>
                          </RadioGroup>
                        </div>
                        {carrier.rateType === "flat" && (
                          <div className="space-y-1.5">
                            <Label className="text-xs">Flat Rate (₫)</Label>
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
                          <Label className="text-xs">Flat Rate (₫)</Label>
                          <Input
                            type="number"
                            value={carrier.flatRate ?? ""}
                            onChange={e => updateCarrier(carrier.id, "flatRate", Number(e.target.value))}
                            className="h-8"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Estimated Days</Label>
                          <Input
                            type="number"
                            value={carrier.estimatedDays ?? ""}
                            onChange={e => updateCarrier(carrier.id, "estimatedDays", Number(e.target.value))}
                            className="h-8"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Surcharge Multiplier (× standard)</Label>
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
                          <Label className="text-xs">Flat Rate (₫)</Label>
                          <Input
                            type="number"
                            value={carrier.flatRate ?? ""}
                            onChange={e => updateCarrier(carrier.id, "flatRate", Number(e.target.value))}
                            className="h-8"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Order Cutoff Time</Label>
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
                          Ho Chi Minh City only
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
        <h3 className="text-sm font-semibold">Free Shipping Rules</h3>

        {/* Global threshold */}
        <div className="flex items-center gap-4 p-4 rounded-xl border bg-muted/20">
          <div className="flex-1 space-y-1.5">
            <Label>Global Free Shipping Threshold (₫)</Label>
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
            <Label className="text-sm font-normal">Apply globally</Label>
          </div>
        </div>

        {/* Per-zone overrides */}
        {zones.length > 0 && (
          <div className="rounded-xl border overflow-hidden">
            <div className="bg-muted/40 px-4 py-2 border-b">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Per-zone Overrides</p>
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
                        ₫{formatVND(override?.threshold ?? zone.freeShippingThreshold)} threshold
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
            <Label className="font-medium cursor-pointer">Allow voucher codes to grant free shipping</Label>
            <p className="text-xs text-muted-foreground">Vouchers with free shipping benefit will override all zone rates</p>
          </div>
        </div>

        <GoldSaveButton
          saving={!!saving.freeShipping}
          onClick={() => doSave("freeShipping", "Shipping")}
          label="Save All Settings"
          fullWidth
        />
      </div>

      {/* ─── Add/Edit Zone Dialog ─────────────────────────────────────────────── */}
      <Dialog open={zoneDialogOpen} onOpenChange={open => !open && setZoneDialogOpen(false)}>
        <DialogContent className="max-w-[520px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif font-light text-xl">
              {zones.find(z => z.id === editingZone?.id) ? "Edit" : "Add"} Shipping Zone
            </DialogTitle>
          </DialogHeader>

          {editingZone && (
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label>Zone Name <span className="text-destructive">*</span></Label>
                <Input
                  value={editingZone.name}
                  onChange={e => setEditingZone({ ...editingZone, name: e.target.value })}
                  placeholder="e.g. Southern Vietnam"
                />
              </div>

              <div className="space-y-2">
                <Label>Regions</Label>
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
                  <p className="text-xs text-muted-foreground">{editingZone.regions.length} region(s) selected</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Base Rate (₫)</Label>
                  <Input
                    type="number"
                    value={editingZone.baseRate}
                    onChange={e => setEditingZone({ ...editingZone, baseRate: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Per kg Rate (₫)</Label>
                  <Input
                    type="number"
                    value={editingZone.perKgRate}
                    onChange={e => setEditingZone({ ...editingZone, perKgRate: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Min Delivery Days</Label>
                  <Input
                    type="number"
                    value={editingZone.estimatedDaysMin}
                    onChange={e => setEditingZone({ ...editingZone, estimatedDaysMin: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Max Delivery Days</Label>
                  <Input
                    type="number"
                    value={editingZone.estimatedDaysMax}
                    onChange={e => setEditingZone({ ...editingZone, estimatedDaysMax: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Free Shipping Threshold (₫)</Label>
                <Input
                  type="number"
                  value={editingZone.freeShippingThreshold}
                  onChange={e => setEditingZone({ ...editingZone, freeShippingThreshold: Number(e.target.value) })}
                  placeholder="0 = no free shipping for this zone"
                />
              </div>

              <div className="flex items-center gap-3">
                <Switch
                  checked={editingZone.isActive}
                  onCheckedChange={checked => setEditingZone({ ...editingZone, isActive: checked })}
                />
                <Label className="font-normal cursor-pointer">Active</Label>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="ghost" onClick={() => setZoneDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={saveZone}
              disabled={!editingZone?.name.trim()}
              className="bg-[hsl(var(--gold))] text-[hsl(var(--gold-foreground))] hover:bg-[hsl(var(--gold))]/90"
            >
              Save Zone
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Delete Zone AlertDialog ──────────────────────────────────────────── */}
      <AlertDialog open={!!deleteAlertZone} onOpenChange={open => !open && setDeleteAlertZone(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete zone "{deleteAlertZone?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              Orders to these regions will use the default rate. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteAlertZone && deleteZone(deleteAlertZone)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ─── Carrier Disable AlertDialog ─────────────────────────────────────── */}
      <AlertDialog open={!!carrierDisableAlert} onOpenChange={open => !open && setCarrierDisableAlert(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disable {carrierDisableAlert?.carrier.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove <strong>{carrierDisableAlert?.carrier.name}</strong> as a delivery option for customers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={carrierDisableAlert?.onConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Disable
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default ShippingConfig;
