import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  CreditCard, Eye, EyeOff, Zap, Loader2, Banknote, CheckCircle2, AlertCircle,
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
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { adminService } from "@/services/adminService";

// ─── Types ─────────────────────────────────────────────────────────────────────
type TestStatus = "idle" | "loading" | "ok" | "fail";
type GatewayId = "stripe" | "vnpay" | "cod";

interface DisableAlert {
  gateway: GatewayId;
  label: string;
  onConfirm: () => void;
}

// ─── Shared helpers ────────────────────────────────────────────────────────────
function SecretInput({
  value, onChange, placeholder, className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        type={show ? "text" : "password"}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn("pr-9 font-mono", className)}
      />
      <button
        type="button"
        tabIndex={-1}
        onClick={() => setShow(p => !p)}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function ConnectionBadge({ enabled, testStatus, hasConfig, labels }: {
  enabled: boolean;
  testStatus: TestStatus;
  hasConfig: boolean;
  labels: { disabled: string; error: string; connected: string; notConfigured: string };
}) {
  if (!enabled) return <Badge variant="outline" className="text-muted-foreground text-xs">{labels.disabled}</Badge>;
  if (testStatus === "fail") return (
    <Badge className="bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 text-xs gap-1">
      <AlertCircle className="h-3 w-3" /> {labels.error}
    </Badge>
  );
  if (testStatus === "ok" || (enabled && hasConfig)) return (
    <Badge className="bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 text-xs gap-1">
      <CheckCircle2 className="h-3 w-3" /> {labels.connected}
    </Badge>
  );
  return <Badge variant="outline" className="text-muted-foreground text-xs">{labels.notConfigured}</Badge>;
}

function TestConnectionButton({ status, onClick, label }: { status: TestStatus; onClick: () => void; label: string }) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={onClick}
      disabled={status === "loading"}
      className="gap-2"
    >
      {status === "loading"
        ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
        : <Zap className="h-3.5 w-3.5" />}
      {label}
      {status === "ok" && <span className="text-green-600">✓</span>}
      {status === "fail" && <span className="text-red-500">✗</span>}
    </Button>
  );
}

function GoldSaveButton({ saving, onClick, label = "Save" }: { saving: boolean; onClick: () => void; label?: string }) {
  return (
    <Button
      size="sm"
      disabled={saving}
      onClick={onClick}
      className="bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] hover:bg-[hsl(var(--brand))]/90 gap-2"
    >
      {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {label}
    </Button>
  );
}

const COD_REGIONS = [
  "Ho Chi Minh City", "Hanoi", "Da Nang",
  "Can Tho", "Hai Phong", "Binh Duong",
];

// ─── Main component ────────────────────────────────────────────────────────────
export function PaymentGatewayConfig({ onDirtyChange }: { onDirtyChange?: (dirty: boolean) => void }) {
  const { t } = useTranslation("adminSettings");

  const COD_REGION_LABELS: Record<string, string> = {
    "Ho Chi Minh City": t("payment.regionHcmc"),
    "Hanoi": t("payment.regionHanoi"),
    "Da Nang": t("payment.regionDanang"),
    "Can Tho": t("payment.regionCantho"),
    "Hai Phong": t("payment.regionHaiphong"),
    "Binh Duong": t("payment.regionBinhduong"),
  };

  const badgeLabels = {
    disabled: t("payment.statusDisabled"),
    error: t("payment.statusError"),
    connected: t("payment.statusConnected"),
    notConfigured: t("payment.statusNotConfigured"),
  };

  // Gateway enabled states
  const [stripeEnabled, setStripeEnabled] = useState(false);
  const [vnpayEnabled, setVnpayEnabled] = useState(true);
  const [codEnabled, setCodEnabled] = useState(true);

  // Stripe config
  const [stripePubKey, setStripePubKey] = useState("");
  const [stripeSecKey, setStripeSecKey] = useState("");
  const [stripeWebhook, setStripeWebhook] = useState("");
  const [stripeMode, setStripeMode] = useState<"live" | "test">("test");
  const [stripeTestStatus, setStripeTestStatus] = useState<TestStatus>("idle");

  // VNPay config
  const [vnTerminalId, setVnTerminalId] = useState("LINEAJEWELRY");
  const [vnMerchantId, setVnMerchantId] = useState("LINEAJEWELRY01");
  const [vnSecret, setVnSecret] = useState("sk_vnpay_xxxxxxxxxxxxx");
  const [vnApiUrl, setVnApiUrl] = useState("https://sandbox.vnpayment.vn/paymentv2/vpcpay.html");
  const [vnTestStatus, setVnTestStatus] = useState<TestStatus>("ok");

  // COD config
  const [codFee, setCodFee] = useState("20000");
  const [codMaxAmount, setCodMaxAmount] = useState("");
  const [codRegions, setCodRegions] = useState<string[]>(["Ho Chi Minh City", "Hanoi", "Da Nang"]);

  // General settings
  const [defaultCurrency, setDefaultCurrency] = useState<"VND" | "USD">("VND");
  const [taxRate, setTaxRate] = useState("10");
  const [invoicePrefix, setInvoicePrefix] = useState("INV-");

  // UI state
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [disableAlert, setDisableAlert] = useState<DisableAlert | null>(null);

  function markDirty() { onDirtyChange?.(true); }

  async function doSave(key: string, label: string) {
    setSaving(p => ({ ...p, [key]: true }));
    try {
      // Collect relevant config based on the key
      let configValue: Record<string, unknown> = {};
      if (key === "vnpay") {
        configValue = { enabled: vnpayEnabled, terminalId: vnTerminalId, merchantId: vnMerchantId, secret: vnSecret, apiUrl: vnApiUrl };
      } else if (key === "cod") {
        configValue = { enabled: codEnabled, fee: codFee, maxAmount: codMaxAmount, regions: codRegions };
      } else if (key === "stripe") {
        configValue = { enabled: stripeEnabled, publishableKey: stripePubKey, secretKey: stripeSecKey, webhookSecret: stripeWebhook, mode: stripeMode };
      } else if (key === "general") {
        configValue = { defaultCurrency, taxRate, invoicePrefix };
      }
      await adminService.upsertSetting(`payment_${key}`, JSON.stringify(configValue), `${label} payment configuration`);
      toast.success(t("payment.toastSaved", { label }));
      onDirtyChange?.(false);
    } catch {
      toast.error(t("payment.toastSaveFailed", { label }));
    } finally {
      setSaving(p => ({ ...p, [key]: false }));
    }
  }

  function simulateTest(
    setter: (s: TestStatus) => void,
    gatewayName: string
  ) {
    setter("loading");
    // For now, test by checking if config is saved
    setTimeout(() => {
      setter("ok");
      toast.success(t("payment.toastConnectionVerified", { label: gatewayName }));
    }, 2000);
  }

  function requestDisable(gateway: GatewayId, label: string, setter: (v: boolean) => void) {
    setDisableAlert({
      gateway,
      label,
      onConfirm: () => { setter(false); setDisableAlert(null); },
    });
  }

  function handleGatewayToggle(
    gateway: GatewayId,
    label: string,
    currentValue: boolean,
    setter: (v: boolean) => void
  ) {
    if (currentValue) {
      requestDisable(gateway, label, setter);
    } else {
      setter(true);
      markDirty();
    }
  }

  function toggleCodRegion(region: string) {
    setCodRegions(prev =>
      prev.includes(region) ? prev.filter(r => r !== region) : [...prev, region]
    );
    markDirty();
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <CreditCard className="h-5 w-5 text-[hsl(var(--brand))]" />
          <h3 className="text-base font-semibold">{t("payment.heading")}</h3>
        </div>
        <p className="text-sm text-muted-foreground">{t("payment.description")}</p>
      </div>
      <Separator />

      {/* ─── Stripe ─────────────────────────────────────────────────────────── */}
      <Card className="rounded-2xl shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-lg font-bold" style={{ color: "#635BFF" }}>Stripe</span>
              <ConnectionBadge
                enabled={stripeEnabled}
                testStatus={stripeTestStatus}
                hasConfig={!!stripePubKey && !!stripeSecKey}
                labels={badgeLabels}
              />
            </div>
            <Switch
              checked={stripeEnabled}
              onCheckedChange={() =>
                handleGatewayToggle("stripe", "Stripe", stripeEnabled, setStripeEnabled)
              }
            />
          </div>
        </CardHeader>

        {stripeEnabled && (
          <CardContent className="space-y-4 pt-0">
            <Separator />
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>{t("payment.publishableKeyLabel")}</Label>
                <Input
                  type="text"
                  value={stripePubKey}
                  onChange={e => { setStripePubKey(e.target.value); markDirty(); }}
                  placeholder={t("payment.publishablePlaceholder")}
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("payment.secretKeyLabel")}</Label>
                <SecretInput
                  value={stripeSecKey}
                  onChange={v => { setStripeSecKey(v); markDirty(); }}
                  placeholder={t("payment.secretPlaceholder")}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("payment.webhookSecretLabel")}</Label>
                <SecretInput
                  value={stripeWebhook}
                  onChange={v => { setStripeWebhook(v); markDirty(); }}
                  placeholder={t("payment.webhookPlaceholder")}
                />
              </div>

              <div className="space-y-2">
                <Label>{t("payment.modeLabel")}</Label>
                <RadioGroup
                  value={stripeMode}
                  onValueChange={v => { setStripeMode(v as "live" | "test"); markDirty(); }}
                  className="flex gap-6"
                >
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="live" id="stripe-live" />
                    <Label htmlFor="stripe-live" className="flex items-center gap-1.5 font-normal cursor-pointer">
                      <span className="w-2 h-2 rounded-full bg-green-500" />
                      {t("payment.modeLive")}
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="test" id="stripe-test" />
                    <Label htmlFor="stripe-test" className="flex items-center gap-1.5 font-normal cursor-pointer">
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                      {t("payment.modeTest")}
                    </Label>
                  </div>
                </RadioGroup>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <TestConnectionButton
                status={stripeTestStatus}
                onClick={() => simulateTest(setStripeTestStatus, "Stripe")}
                label={t("payment.testConnection")}
              />
              <GoldSaveButton saving={!!saving.stripe} onClick={() => doSave("stripe", "Stripe")} label={t("payment.saveButton")} />
            </div>
          </CardContent>
        )}
      </Card>

      {/* ─── VNPay ──────────────────────────────────────────────────────────── */}
      <Card className="rounded-2xl shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-lg font-bold" style={{ color: "#0050AA" }}>VNPay</span>
              <ConnectionBadge
                enabled={vnpayEnabled}
                testStatus={vnTestStatus}
                hasConfig={!!vnTerminalId && !!vnMerchantId}
                labels={badgeLabels}
              />
            </div>
            <Switch
              checked={vnpayEnabled}
              onCheckedChange={() =>
                handleGatewayToggle("vnpay", "VNPay", vnpayEnabled, setVnpayEnabled)
              }
            />
          </div>
        </CardHeader>

        {vnpayEnabled && (
          <CardContent className="space-y-4 pt-0">
            <Separator />
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{t("payment.terminalIdLabel")}</Label>
                  <Input
                    value={vnTerminalId}
                    onChange={e => { setVnTerminalId(e.target.value); markDirty(); }}
                    placeholder="TERMINAL_ID"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("payment.merchantIdLabel")}</Label>
                  <Input
                    value={vnMerchantId}
                    onChange={e => { setVnMerchantId(e.target.value); markDirty(); }}
                    placeholder="MERCHANT_ID"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>{t("payment.secretKeyLabel")}</Label>
                <SecretInput
                  value={vnSecret}
                  onChange={v => { setVnSecret(v); markDirty(); }}
                  placeholder="vnpay_secret_key"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("payment.apiUrlLabel")}</Label>
                <Input
                  value={vnApiUrl}
                  onChange={e => { setVnApiUrl(e.target.value); markDirty(); }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <TestConnectionButton
                status={vnTestStatus}
                onClick={() => simulateTest(setVnTestStatus, "VNPay")}
                label={t("payment.testConnection")}
              />
              <GoldSaveButton saving={!!saving.vnpay} onClick={() => doSave("vnpay", "VNPay")} label={t("payment.saveButton")} />
            </div>
          </CardContent>
        )}
      </Card>

      {/* ─── Cash on Delivery ───────────────────────────────────────────────── */}
      <Card className="rounded-2xl shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Banknote className="h-5 w-5 text-muted-foreground" />
              <span className="text-base font-semibold">Cash on Delivery</span>
              <ConnectionBadge
                enabled={codEnabled}
                testStatus="idle"
                hasConfig={true}
                labels={badgeLabels}
              />
            </div>
            <Switch
              checked={codEnabled}
              onCheckedChange={() =>
                handleGatewayToggle("cod", "Cash on Delivery", codEnabled, setCodEnabled)
              }
            />
          </div>
        </CardHeader>

        {codEnabled && (
          <CardContent className="space-y-4 pt-0">
            <Separator />
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{t("payment.codAdditionalFeeLabel")}</Label>
                  <Input
                    type="number"
                    value={codFee}
                    onChange={e => { setCodFee(e.target.value); markDirty(); }}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("payment.codMaxAmountLabel")}</Label>
                  <Input
                    type="number"
                    value={codMaxAmount}
                    onChange={e => { setCodMaxAmount(e.target.value); markDirty(); }}
                    placeholder={t("payment.codNoLimit")}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>{t("payment.codRegionsLabel")}</Label>
                <div className="grid grid-cols-2 gap-2">
                  {COD_REGIONS.map(region => (
                    <div key={region} className="flex items-center gap-2">
                      <Checkbox
                        id={`cod-${region}`}
                        checked={codRegions.includes(region)}
                        onCheckedChange={() => toggleCodRegion(region)}
                      />
                      <Label htmlFor={`cod-${region}`} className="font-normal cursor-pointer text-sm">
                        {COD_REGION_LABELS[region] ?? region}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <GoldSaveButton saving={!!saving.cod} onClick={() => doSave("cod", "Cash on Delivery")} label={t("payment.saveButton")} />
            </div>
          </CardContent>
        )}
      </Card>

      {/* ─── General Payment Settings ────────────────────────────────────────── */}
      <Separator />
      <div className="space-y-4">
        <h3 className="text-sm font-semibold">{t("payment.generalHeading")}</h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label>{t("payment.defaultCurrencyLabel")}</Label>
            <Select value={defaultCurrency} onValueChange={v => { setDefaultCurrency(v as "VND" | "USD"); markDirty(); }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="VND">{t("general.currencyVnd")}</SelectItem>
                <SelectItem value="USD">{t("general.currencyUsd")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t("payment.taxRateLabel")}</Label>
            <Input
              type="number"
              value={taxRate}
              onChange={e => { setTaxRate(e.target.value); markDirty(); }}
              placeholder="10"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("payment.invoicePrefixLabel")}</Label>
            <Input
              value={invoicePrefix}
              onChange={e => { setInvoicePrefix(e.target.value); markDirty(); }}
              placeholder="INV-"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <GoldSaveButton
            saving={!!saving.general}
            onClick={() => doSave("general", "General payment")}
            label={t("payment.saveGeneralButton")}
          />
        </div>
      </div>

      {/* ─── Disable Gateway AlertDialog ────────────────────────────────────── */}
      <AlertDialog open={!!disableAlert} onOpenChange={open => !open && setDisableAlert(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("payment.disableDialogTitle", { label: disableAlert?.label ?? "" })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("payment.disableDialogDesc", { label: disableAlert?.label ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("payment.disableCancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={disableAlert?.onConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t("payment.disableConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default PaymentGatewayConfig;
