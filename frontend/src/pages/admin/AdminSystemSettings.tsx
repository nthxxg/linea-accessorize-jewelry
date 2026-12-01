import { useState, useRef, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  Settings2, CreditCard, Truck, Mail, Search, FileText,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { PaymentGatewayConfig } from "@/components/admin/PaymentGatewayConfig";
import { ShippingConfig } from "@/components/admin/ShippingConfig";
import { EmailTemplateManager } from "@/components/admin/EmailTemplateManager";
import { useSettings, useUpsertSetting } from "@/hooks/useAdminQueries";

// ─── Types ────────────────────────────────────────────────────────────────────

type SettingTab = "general" | "payment" | "shipping" | "email" | "seo" | "policy";

// ─── Setting keys ─────────────────────────────────────────────────────────────

const SETTING_KEYS = {
  storeName: "storeName",
  storeDesc: "storeDescription",
  storeEmail: "storeEmail",
  supportPhone: "supportPhone",
  storeAddress: "storeAddress",
  currency: "currency",
  timezone: "timezone",
  metaTitle: "metaTitle",
  metaDesc: "metaDescription",
  gaId: "googleAnalyticsId",
  gscCode: "googleSearchConsoleCode",
  privacyText: "privacyPolicy",
  termsText: "termsOfService",
} as const;

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1 pb-5">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {desc && <p className="text-xs text-muted-foreground">{desc}</p>}
      <div className="pt-2">{children}</div>
    </div>
  );
}

// ─── Upload drop zone ─────────────────────────────────────────────────────────

function UploadZone({
  preview, hint, onFile, width, height,
}: {
  preview: string | null;
  hint: string;
  onFile: (url: string) => void;
  width: number;
  height: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const handleFile = (f: File) => {
    const url = URL.createObjectURL(f);
    onFile(url);
  };
  return (
    <div
      className="border-2 border-dashed border-border rounded-lg flex items-center justify-center cursor-pointer hover:bg-muted/40 transition-colors"
      style={{ width, height }}
      onClick={() => inputRef.current?.click()}
    >
      {preview
        ? <img src={preview} alt="preview" className="object-contain max-w-full max-h-full" />
        : <p className="text-xs text-muted-foreground text-center px-2">{hint}</p>
      }
      <input ref={inputRef} type="file" accept="image/*" className="hidden"
        onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
    </div>
  );
}

// ─── Save button ──────────────────────────────────────────────────────────────

function SaveButton({ saving, onClick }: { saving: boolean; onClick: () => void }) {
  const { t } = useTranslation("adminSettings");
  return (
    <Button disabled={saving} onClick={onClick}
      className="bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] hover:bg-[hsl(var(--brand))]/90">
      {saving && <Loader2 className="h-4 w-4 animate-spin" />}
      {t("general.saveButton")}
    </Button>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function AdminSystemSettings() {
  const { t } = useTranslation("adminSettings");

  const NAV_ITEMS: { id: SettingTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "general",  label: t("tabs.general"),  icon: Settings2  },
    { id: "payment",  label: t("tabs.payment"),  icon: CreditCard },
    { id: "shipping", label: t("tabs.shipping"), icon: Truck      },
    { id: "email",    label: t("tabs.email"),    icon: Mail       },
    { id: "seo",      label: t("tabs.seo"),      icon: Search     },
    { id: "policy",   label: t("tabs.policy"),   icon: FileText   },
  ];

  const [activeTab, setActiveTab] = useState<SettingTab>("general");

  // ── API hooks ─────────────────────────────────────────────────────────────
  const { data: settings, isLoading } = useSettings();
  const upsertSetting = useUpsertSetting();

  // Helper to look up a setting value
  const getSetting = useCallback(
    (key: string, fallback = "") => settings?.find((s) => s.key === key)?.value ?? fallback,
    [settings],
  );

  // ── General ────────────────────────────────────────────────────────────────
  const [storeName,    setStoreName]    = useState("");
  const [storeDesc,    setStoreDesc]    = useState("");
  const [logoPreview,  setLogoPreview]  = useState<string | null>(null);
  const [faviconPrev,  setFaviconPrev]  = useState<string | null>(null);
  const [storeEmail,   setStoreEmail]   = useState("");
  const [supportPhone, setSupportPhone] = useState("");
  const [storeAddress, setStoreAddress] = useState("");
  const [currency,     setCurrency]     = useState("VND");
  const [timezone,     setTimezone]     = useState("Asia/Ho_Chi_Minh");

  // ── SEO ────────────────────────────────────────────────────────────────────
  const [metaTitle,   setMetaTitle]   = useState("");
  const [metaDesc,    setMetaDesc]    = useState("");
  const [ogPreview,   setOgPreview]   = useState<string | null>(null);
  const [gaId,        setGaId]        = useState("");
  const [gscCode,     setGscCode]     = useState("");

  // ── Policy ─────────────────────────────────────────────────────────────────
  const [privacyText, setPrivacyText] = useState("");
  const [termsText,   setTermsText]   = useState("");

  // ── Hydrate form from API ──────────────────────────────────────────────────
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    if (!settings || hydrated) return;
    setStoreName(getSetting(SETTING_KEYS.storeName, "Linea Jewelry"));
    setStoreDesc(getSetting(SETTING_KEYS.storeDesc, "Trang sức nữ cao cấp được chế tác với sự thanh lịch vượt thời gian."));
    setStoreEmail(getSetting(SETTING_KEYS.storeEmail, "hello@linea.vn"));
    setSupportPhone(getSetting(SETTING_KEYS.supportPhone, "+84 28 3823 xxxx"));
    setStoreAddress(getSetting(SETTING_KEYS.storeAddress, "123 Đồng Khởi, Quận 1, TP. Hồ Chí Minh"));
    setCurrency(getSetting(SETTING_KEYS.currency, "VND"));
    setTimezone(getSetting(SETTING_KEYS.timezone, "Asia/Ho_Chi_Minh"));
    setMetaTitle(getSetting(SETTING_KEYS.metaTitle, "Linea Jewelry — Trang sức nữ vượt thời gian"));
    setMetaDesc(getSetting(SETTING_KEYS.metaDesc, "Khám phá nhẫn, dây chuyền, bông tai và vòng tay cao cấp."));
    setGaId(getSetting(SETTING_KEYS.gaId, ""));
    setGscCode(getSetting(SETTING_KEYS.gscCode, ""));
    setPrivacyText(getSetting(SETTING_KEYS.privacyText, ""));
    setTermsText(getSetting(SETTING_KEYS.termsText, ""));
    setHydrated(true);
  }, [settings, hydrated, getSetting]);

  // ── Save helpers ──────────────────────────────────────────────────────────
  const [savingTab, setSavingTab] = useState<SettingTab | null>(null);

  async function saveSettings(tab: SettingTab, pairs: { key: string; value: string }[]) {
    setSavingTab(tab);
    try {
      await Promise.all(pairs.map(({ key, value }) => upsertSetting.mutateAsync({ key, value })));
    } finally {
      setSavingTab(null);
    }
  }

  function saveGeneral() {
    saveSettings("general", [
      { key: SETTING_KEYS.storeName, value: storeName },
      { key: SETTING_KEYS.storeDesc, value: storeDesc },
      { key: SETTING_KEYS.storeEmail, value: storeEmail },
      { key: SETTING_KEYS.supportPhone, value: supportPhone },
      { key: SETTING_KEYS.storeAddress, value: storeAddress },
      { key: SETTING_KEYS.currency, value: currency },
      { key: SETTING_KEYS.timezone, value: timezone },
    ]);
  }

  function saveSeo() {
    saveSettings("seo", [
      { key: SETTING_KEYS.metaTitle, value: metaTitle },
      { key: SETTING_KEYS.metaDesc, value: metaDesc },
      { key: SETTING_KEYS.gaId, value: gaId },
      { key: SETTING_KEYS.gscCode, value: gscCode },
    ]);
  }

  function savePolicy() {
    saveSettings("policy", [
      { key: SETTING_KEYS.privacyText, value: privacyText },
      { key: SETTING_KEYS.termsText, value: termsText },
    ]);
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex gap-6 min-h-[600px]">
      {/* Left nav */}
      <aside className="w-48 flex-shrink-0">
        <nav className="space-y-1">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left",
                  active
                    ? "bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))]"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Right content */}
      <div className="flex-1 min-w-0">
        <div className="border rounded-lg bg-card p-6">

          {/* ── GENERAL ─────────────────────────────────────────────────── */}
          {activeTab === "general" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-semibold">{t("general.heading")}</h2>
                <p className="text-sm text-muted-foreground">{t("general.description")}</p>
              </div>
              <Separator />

              {isLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : (
                <>
                  <Section title={t("general.storeInfoTitle")}>
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <Label>{t("general.storeNameLabel")}</Label>
                        <Input value={storeName} onChange={e => setStoreName(e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{t("general.storeDescLabel")}</Label>
                        <Textarea rows={3} value={storeDesc} onChange={e => setStoreDesc(e.target.value)} />
                      </div>
                    </div>
                  </Section>

                  <Section title={t("general.brandingTitle")}>
                    <div className="flex flex-wrap gap-6">
                      <div className="space-y-1.5">
                        <Label>{t("general.logoLabel")}</Label>
                        <p className="text-xs text-muted-foreground">{t("general.logoHint")}</p>
                        <UploadZone preview={logoPreview} hint={t("general.logoUpload")} onFile={setLogoPreview} width={160} height={56} />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{t("general.faviconLabel")}</Label>
                        <p className="text-xs text-muted-foreground">{t("general.faviconHint")}</p>
                        <UploadZone preview={faviconPrev} hint={t("general.faviconUpload")} onFile={setFaviconPrev} width={64} height={64} />
                      </div>
                    </div>
                  </Section>

                  <Section title={t("general.contactTitle")}>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div className="space-y-1.5">
                        <Label>{t("general.storeEmailLabel")}</Label>
                        <Input type="email" value={storeEmail} onChange={e => setStoreEmail(e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{t("general.supportPhoneLabel")}</Label>
                        <Input value={supportPhone} onChange={e => setSupportPhone(e.target.value)} />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t("general.storeAddressLabel")}</Label>
                      <Textarea rows={2} value={storeAddress} onChange={e => setStoreAddress(e.target.value)} />
                    </div>
                  </Section>

                  <Section title={t("general.localeTitle")}>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label>{t("general.currencyLabel")}</Label>
                        <Select value={currency} onValueChange={setCurrency}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="VND">{t("general.currencyVnd")}</SelectItem>
                            <SelectItem value="USD">{t("general.currencyUsd")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>{t("general.timezoneLabel")}</Label>
                        <Select value={timezone} onValueChange={setTimezone}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Asia/Ho_Chi_Minh">Asia/Ho_Chi_Minh (GMT+7)</SelectItem>
                            <SelectItem value="UTC">UTC (GMT+0)</SelectItem>
                            <SelectItem value="America/New_York">America/New_York (GMT-5)</SelectItem>
                            <SelectItem value="Europe/Paris">Europe/Paris (GMT+1)</SelectItem>
                            <SelectItem value="Asia/Tokyo">Asia/Tokyo (GMT+9)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </Section>

                  <SaveButton saving={savingTab === "general"} onClick={saveGeneral} />
                </>
              )}
            </div>
          )}

          {/* ── PAYMENT ─────────────────────────────────────────────────── */}
          {activeTab === "payment" && (
            <PaymentGatewayConfig />
          )}

          {/* ── SHIPPING ────────────────────────────────────────────────── */}
          {activeTab === "shipping" && (
            <ShippingConfig />
          )}

          {/* ── EMAIL ───────────────────────────────────────────────────── */}
          {activeTab === "email" && (
            <EmailTemplateManager />
          )}

          {/* ── SEO ─────────────────────────────────────────────────────── */}
          {activeTab === "seo" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-semibold">{t("seo.heading")}</h2>
                <p className="text-sm text-muted-foreground">{t("seo.description")}</p>
              </div>
              <Separator />

              {isLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : (
                <>
                  <Section title={t("seo.metaTitle")}>
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <Label>{t("seo.metaTitleLabel")}</Label>
                        <Input value={metaTitle} onChange={e => setMetaTitle(e.target.value)} />
                        <p className="text-xs text-muted-foreground">{metaTitle.length}/60 {t("seo.chars")}</p>
                      </div>
                      <div className="space-y-1.5">
                        <Label>{t("seo.metaDescLabel")}</Label>
                        <Textarea rows={3} value={metaDesc} onChange={e => setMetaDesc(e.target.value)} />
                        <p className="text-xs text-muted-foreground">{metaDesc.length}/160 {t("seo.chars")}</p>
                      </div>
                    </div>
                  </Section>

                  <Section title={t("seo.ogTitle")} desc={t("seo.ogDescription")}>
                    <UploadZone preview={ogPreview} hint={t("seo.ogUpload")} onFile={setOgPreview} width={300} height={157} />
                  </Section>

                  <Section title={t("seo.analyticsTitle")}>
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <Label>{t("seo.gaIdLabel")}</Label>
                        <Input value={gaId} onChange={e => setGaId(e.target.value)} placeholder={t("seo.gaIdPlaceholder")} />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{t("seo.gscLabel")}</Label>
                        <Input value={gscCode} onChange={e => setGscCode(e.target.value)} placeholder={t("seo.gscPlaceholder")} />
                      </div>
                    </div>
                  </Section>

                  <SaveButton saving={savingTab === "seo"} onClick={saveSeo} />
                </>
              )}
            </div>
          )}

          {/* ── POLICY ──────────────────────────────────────────────────── */}
          {activeTab === "policy" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-semibold">{t("policy.heading")}</h2>
                <p className="text-sm text-muted-foreground">{t("policy.description")}</p>
              </div>
              <Separator />

              {isLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-48 w-full" />
                  <Skeleton className="h-48 w-full" />
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <Label>{t("policy.privacyPolicyLabel")}</Label>
                    <Textarea rows={12} value={privacyText} onChange={e => setPrivacyText(e.target.value)} className="font-mono text-xs" />
                    <p className="text-xs text-muted-foreground">{t("policy.markdownHint")}</p>
                  </div>

                  <div className="space-y-1.5">
                    <Label>{t("policy.termsOfServiceLabel")}</Label>
                    <Textarea rows={12} value={termsText} onChange={e => setTermsText(e.target.value)} className="font-mono text-xs" />
                  </div>

                  <SaveButton saving={savingTab === "policy"} onClick={savePolicy} />
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
