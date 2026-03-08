import { useState, useRef } from "react";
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
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { PaymentGatewayConfig } from "@/components/admin/PaymentGatewayConfig";
import { ShippingConfig } from "@/components/admin/ShippingConfig";

// ─── Types ────────────────────────────────────────────────────────────────────

type SettingTab = "general" | "payment" | "shipping" | "email" | "seo" | "policy";

interface ShippingZone {
  id: string;
  name: string;
  rate: string;
  days: string;
}

interface EmailTemplate {
  id: string;
  event: string;
  subject: string;
  isActive: boolean;
}

// ─── Nav items ────────────────────────────────────────────────────────────────

const NAV_ITEMS: { id: SettingTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "general",  label: "General",  icon: Settings2  },
  { id: "payment",  label: "Payment",  icon: CreditCard },
  { id: "shipping", label: "Shipping", icon: Truck      },
  { id: "email",    label: "Email",    icon: Mail       },
  { id: "seo",      label: "SEO",      icon: Search     },
  { id: "policy",   label: "Policy",   icon: FileText   },
];

// ─── Mock initial state ───────────────────────────────────────────────────────

const INITIAL_ZONES: ShippingZone[] = [
  { id: "z1", name: "Hà Nội",          rate: "25000",  days: "1-2"  },
  { id: "z2", name: "TP. Hồ Chí Minh", rate: "25000",  days: "1-2"  },
  { id: "z3", name: "Miền Bắc",        rate: "35000",  days: "2-3"  },
  { id: "z4", name: "Miền Nam",        rate: "35000",  days: "2-3"  },
  { id: "z5", name: "Miền Trung",      rate: "45000",  days: "3-5"  },
];

const INITIAL_TEMPLATES: EmailTemplate[] = [
  { id: "t1", event: "Order Confirmation",     subject: "Your Linea order has been confirmed ✓",    isActive: true },
  { id: "t2", event: "Shipping Notification",  subject: "Your order is on its way 🚚",              isActive: true },
  { id: "t3", event: "Delivery Confirmed",     subject: "Your order has been delivered",            isActive: true },
  { id: "t4", event: "Password Reset",         subject: "Reset your Linea account password",        isActive: true },
  { id: "t5", event: "Welcome Email",          subject: "Welcome to Linea Jewelry ✨",              isActive: true },
];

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

// ─── Password field with show/hide ────────────────────────────────────────────

function SecretInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input type={show ? "text" : "password"} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="pr-9" />
      <button type="button" tabIndex={-1} onClick={() => setShow(p => !p)}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

// ─── Save button ──────────────────────────────────────────────────────────────

function SaveButton({ saving, onClick }: { saving: boolean; onClick: () => void }) {
  return (
    <Button disabled={saving} onClick={onClick}
      className="bg-[hsl(var(--gold))] text-[hsl(var(--gold-foreground))] hover:bg-[hsl(var(--gold))]/90">
      {saving && <Loader2 className="h-4 w-4 animate-spin" />}
      Save Changes
    </Button>
  );
}

// ─── Payment method card ──────────────────────────────────────────────────────

function PaymentMethod({
  title, desc, enabled, onToggle, children,
}: {
  title: string; desc: string; enabled: boolean;
  onToggle: (v: boolean) => void; children?: React.ReactNode;
}) {
  return (
    <div className={cn("rounded-lg border p-4 space-y-4 transition-colors", enabled && "border-[hsl(var(--gold)/0.5)] bg-[hsl(var(--gold)/0.03)]")}>
      <div className="flex items-center justify-between">
        <div>
          <p className="font-medium text-sm">{title}</p>
          <p className="text-xs text-muted-foreground">{desc}</p>
        </div>
        <Switch checked={enabled} onCheckedChange={onToggle} />
      </div>
      {enabled && children && (
        <>
          <Separator />
          <div className="space-y-3">{children}</div>
        </>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function AdminSystemSettings() {
  const [activeTab, setActiveTab] = useState<SettingTab>("general");

  // ── Saving states ──────────────────────────────────────────────────────────
  const [saving, setSaving] = useState<Partial<Record<SettingTab, boolean>>>({});
  function save(tab: SettingTab) {
    setSaving(p => ({ ...p, [tab]: true }));
    setTimeout(() => setSaving(p => ({ ...p, [tab]: false })), 800);
  }

  // ── General ────────────────────────────────────────────────────────────────
  const [storeName,    setStoreName]    = useState("Linea Jewelry");
  const [storeDesc,    setStoreDesc]    = useState("Premium women's jewelry crafted with timeless elegance.");
  const [logoPreview,  setLogoPreview]  = useState<string | null>(null);
  const [faviconPrev,  setFaviconPrev]  = useState<string | null>(null);
  const [storeEmail,   setStoreEmail]   = useState("hello@linea.vn");
  const [supportPhone, setSupportPhone] = useState("+84 28 3823 xxxx");
  const [storeAddress, setStoreAddress] = useState("123 Đồng Khởi, Quận 1, TP. Hồ Chí Minh");
  const [currency,     setCurrency]     = useState("VND");
  const [timezone,     setTimezone]     = useState("Asia/Ho_Chi_Minh");

  // ── Payment ────────────────────────────────────────────────────────────────
  const [codEnabled,     setCodEnabled]     = useState(true);
  const [codFee,         setCodFee]         = useState("20000");
  const [vnpayEnabled,   setVnpayEnabled]   = useState(true);
  const [vnpayMerchant,  setVnpayMerchant]  = useState("LINEAJEWELRY");
  const [vnpaySecret,    setVnpaySecret]    = useState("sk_vnpay_xxxx");
  const [stripeEnabled,  setStripeEnabled]  = useState(false);
  const [stripePubKey,   setStripePubKey]   = useState("");
  const [stripeSecKey,   setStripeSecKey]   = useState("");

  // ── Shipping ───────────────────────────────────────────────────────────────
  const [baseFee,     setBaseFee]     = useState("30000");
  const [freeThresh,  setFreeThresh]  = useState("500000");
  const [zones,       setZones]       = useState<ShippingZone[]>(INITIAL_ZONES);

  function addZone() {
    setZones(p => [...p, { id: `z${Date.now()}`, name: "", rate: "", days: "" }]);
  }
  function updateZone(id: string, field: keyof ShippingZone, val: string) {
    setZones(p => p.map(z => z.id === id ? { ...z, [field]: val } : z));
  }
  function removeZone(id: string) {
    setZones(p => p.filter(z => z.id !== id));
  }

  // ── Email ──────────────────────────────────────────────────────────────────
  const [templates,          setTemplates]          = useState<EmailTemplate[]>(INITIAL_TEMPLATES);
  const [customizeTemplate,  setCustomizeTemplate]  = useState<EmailTemplate | null>(null);
  const [editSubject,        setEditSubject]        = useState("");

  function openCustomize(t: EmailTemplate) {
    setCustomizeTemplate(t);
    setEditSubject(t.subject);
  }
  function saveCustomize() {
    if (!customizeTemplate) return;
    setTemplates(p => p.map(t => t.id === customizeTemplate.id ? { ...t, subject: editSubject } : t));
    setCustomizeTemplate(null);
  }

  // ── SEO ────────────────────────────────────────────────────────────────────
  const [metaTitle,   setMetaTitle]   = useState("Linea Jewelry — Timeless Women's Jewelry");
  const [metaDesc,    setMetaDesc]    = useState("Discover premium rings, necklaces, earrings and bracelets. Handcrafted with elegance for the modern woman.");
  const [ogPreview,   setOgPreview]   = useState<string | null>(null);
  const [gaId,        setGaId]        = useState("G-XXXXXXXXXX");
  const [gscCode,     setGscCode]     = useState("");

  // ── Policy ─────────────────────────────────────────────────────────────────
  const [privacyText, setPrivacyText] = useState(`# Privacy Policy\n\nLast updated: March 2026\n\n## 1. Information We Collect\n\nWe collect information you provide directly to us, such as when you create an account, make a purchase, or contact us for support.\n\n## 2. How We Use Your Information\n\nWe use the information we collect to process transactions, send transactional and promotional communications, and improve our services.\n\n## 3. Sharing of Information\n\nWe do not sell, trade, or otherwise transfer your personally identifiable information to outside parties except as described in this policy.`);
  const [termsText,   setTermsText]   = useState(`# Terms of Service\n\nLast updated: March 2026\n\n## 1. Acceptance of Terms\n\nBy accessing and using Linea Jewelry's website and services, you accept and agree to be bound by the terms and provisions of this agreement.\n\n## 2. Products and Pricing\n\nAll prices are listed in Vietnamese Dong (VND). We reserve the right to modify prices at any time without notice.\n\n## 3. Orders and Payment\n\nBy placing an order, you agree to provide accurate and complete information. We reserve the right to refuse any order.`);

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
                    ? "bg-[hsl(var(--gold))] text-[hsl(var(--gold-foreground))]"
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
                <h2 className="text-base font-semibold">General Settings</h2>
                <p className="text-sm text-muted-foreground">Basic information about your store.</p>
              </div>
              <Separator />

              <Section title="Store Identity">
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label>Store Name</Label>
                    <Input value={storeName} onChange={e => setStoreName(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Store Description</Label>
                    <Textarea rows={3} value={storeDesc} onChange={e => setStoreDesc(e.target.value)} />
                  </div>
                </div>
              </Section>

              <Section title="Branding">
                <div className="flex flex-wrap gap-6">
                  <div className="space-y-1.5">
                    <Label>Store Logo</Label>
                    <p className="text-xs text-muted-foreground">Recommended: 120×40 px</p>
                    <UploadZone preview={logoPreview} hint="Click to upload logo" onFile={setLogoPreview} width={160} height={56} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Favicon</Label>
                    <p className="text-xs text-muted-foreground">32×32 px .ico or .png</p>
                    <UploadZone preview={faviconPrev} hint="Click to upload favicon" onFile={setFaviconPrev} width={64} height={64} />
                  </div>
                </div>
              </Section>

              <Section title="Contact">
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div className="space-y-1.5">
                    <Label>Store Email</Label>
                    <Input type="email" value={storeEmail} onChange={e => setStoreEmail(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Support Phone</Label>
                    <Input value={supportPhone} onChange={e => setSupportPhone(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Store Address</Label>
                  <Textarea rows={2} value={storeAddress} onChange={e => setStoreAddress(e.target.value)} />
                </div>
              </Section>

              <Section title="Locale">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Currency</Label>
                    <Select value={currency} onValueChange={setCurrency}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="VND">VND — Vietnamese Dong</SelectItem>
                        <SelectItem value="USD">USD — US Dollar</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Timezone</Label>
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

              <SaveButton saving={!!saving.general} onClick={() => save("general")} />
            </div>
          )}

          {/* ── PAYMENT ─────────────────────────────────────────────────── */}
          {activeTab === "payment" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-semibold">Payment Methods</h2>
                <p className="text-sm text-muted-foreground">Enable and configure accepted payment options.</p>
              </div>
              <Separator />

              <div className="space-y-4">
                <PaymentMethod title="Cash on Delivery (COD)" desc="Customers pay when the order arrives"
                  enabled={codEnabled} onToggle={setCodEnabled}>
                  <div className="space-y-1.5">
                    <Label>Additional COD Fee (₫)</Label>
                    <Input value={codFee} onChange={e => setCodFee(e.target.value)} placeholder="20000" />
                  </div>
                </PaymentMethod>

                <PaymentMethod title="VNPay" desc="Accept payments via VNPay gateway"
                  enabled={vnpayEnabled} onToggle={setVnpayEnabled}>
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label>Merchant ID</Label>
                      <Input value={vnpayMerchant} onChange={e => setVnpayMerchant(e.target.value)} placeholder="MERCHANT_ID" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Secret Key</Label>
                      <SecretInput value={vnpaySecret} onChange={setVnpaySecret} placeholder="vnpay_secret_key" />
                    </div>
                  </div>
                </PaymentMethod>

                <PaymentMethod title="Stripe" desc="Accept international credit & debit cards"
                  enabled={stripeEnabled} onToggle={setStripeEnabled}>
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label>Publishable Key</Label>
                      <Input value={stripePubKey} onChange={e => setStripePubKey(e.target.value)} placeholder="pk_live_xxxx" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Secret Key</Label>
                      <SecretInput value={stripeSecKey} onChange={setStripeSecKey} placeholder="sk_live_xxxx" />
                    </div>
                  </div>
                </PaymentMethod>
              </div>

              <SaveButton saving={!!saving.payment} onClick={() => save("payment")} />
            </div>
          )}

          {/* ── SHIPPING ────────────────────────────────────────────────── */}
          {activeTab === "shipping" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-semibold">Shipping Settings</h2>
                <p className="text-sm text-muted-foreground">Configure delivery rates and zones.</p>
              </div>
              <Separator />

              <Section title="Flat Rate">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Base Shipping Fee (₫)</Label>
                    <Input value={baseFee} onChange={e => setBaseFee(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Free Shipping Threshold (₫)</Label>
                    <Input value={freeThresh} onChange={e => setFreeThresh(e.target.value)} />
                  </div>
                </div>
              </Section>

              <Section title="Shipping Zones" desc="Override the base rate for specific regions.">
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/40">
                      <tr>
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground">Zone Name</th>
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground">Rate (₫)</th>
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground">Est. Days</th>
                        <th className="w-8" />
                      </tr>
                    </thead>
                    <tbody>
                      {zones.map((z, i) => (
                        <tr key={z.id} className={i > 0 ? "border-t" : ""}>
                          <td className="px-3 py-1.5">
                            <Input value={z.name} onChange={e => updateZone(z.id, "name", e.target.value)} className="h-8" />
                          </td>
                          <td className="px-3 py-1.5">
                            <Input value={z.rate} onChange={e => updateZone(z.id, "rate", e.target.value)} className="h-8" />
                          </td>
                          <td className="px-3 py-1.5">
                            <Input value={z.days} onChange={e => updateZone(z.id, "days", e.target.value)} placeholder="e.g. 2-3" className="h-8" />
                          </td>
                          <td className="pr-2">
                            <button onClick={() => removeZone(z.id)} className="p-1 text-muted-foreground hover:text-destructive transition-colors">
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Button variant="outline" size="sm" onClick={addZone} className="mt-2">
                  <Plus className="h-4 w-4" /> Add Zone
                </Button>
              </Section>

              <SaveButton saving={!!saving.shipping} onClick={() => save("shipping")} />
            </div>
          )}

          {/* ── EMAIL ───────────────────────────────────────────────────── */}
          {activeTab === "email" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-semibold">Email Templates</h2>
                <p className="text-sm text-muted-foreground">Manage automated email notifications.</p>
              </div>
              <Separator />

              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40">
                    <tr>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">Event</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">Subject Preview</th>
                      <th className="text-center px-4 py-3 font-medium text-muted-foreground">Status</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {templates.map((t, i) => (
                      <tr key={t.id} className={i > 0 ? "border-t" : ""}>
                        <td className="px-4 py-3 font-medium">{t.event}</td>
                        <td className="px-4 py-3 text-muted-foreground text-xs max-w-[200px] truncate">{t.subject}</td>
                        <td className="px-4 py-3 text-center">
                          <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 border-0">
                            Active
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button variant="outline" size="sm" onClick={() => openCustomize(t)}>
                            Customize
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── SEO ─────────────────────────────────────────────────────── */}
          {activeTab === "seo" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-semibold">SEO Settings</h2>
                <p className="text-sm text-muted-foreground">Optimize your store for search engines.</p>
              </div>
              <Separator />

              <Section title="Default Meta Tags">
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label>Meta Title</Label>
                    <Input value={metaTitle} onChange={e => setMetaTitle(e.target.value)} />
                    <p className="text-xs text-muted-foreground">{metaTitle.length}/60 characters</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Meta Description</Label>
                    <Textarea rows={3} value={metaDesc} onChange={e => setMetaDesc(e.target.value)} />
                    <p className="text-xs text-muted-foreground">{metaDesc.length}/160 characters</p>
                  </div>
                </div>
              </Section>

              <Section title="Open Graph Image" desc="Used when sharing on social media. Recommended: 1200×630 px">
                <UploadZone preview={ogPreview} hint="Click to upload OG image (1200×630)" onFile={setOgPreview} width={300} height={157} />
              </Section>

              <Section title="Analytics & Verification">
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label>Google Analytics ID</Label>
                    <Input value={gaId} onChange={e => setGaId(e.target.value)} placeholder="G-XXXXXXXXXX" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Google Search Console Verification</Label>
                    <Input value={gscCode} onChange={e => setGscCode(e.target.value)} placeholder="Verification meta tag content" />
                  </div>
                </div>
              </Section>

              <SaveButton saving={!!saving.seo} onClick={() => save("seo")} />
            </div>
          )}

          {/* ── POLICY ──────────────────────────────────────────────────── */}
          {activeTab === "policy" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-semibold">Policy Content</h2>
                <p className="text-sm text-muted-foreground">Edit your store's legal documents. Markdown is supported.</p>
              </div>
              <Separator />

              <div className="space-y-1.5">
                <Label>Privacy Policy</Label>
                <Textarea rows={12} value={privacyText} onChange={e => setPrivacyText(e.target.value)} className="font-mono text-xs" />
                <p className="text-xs text-muted-foreground">Markdown supported: ## Heading, **bold**, *italic*, - list</p>
              </div>

              <div className="space-y-1.5">
                <Label>Terms of Service</Label>
                <Textarea rows={12} value={termsText} onChange={e => setTermsText(e.target.value)} className="font-mono text-xs" />
              </div>

              <SaveButton saving={!!saving.policy} onClick={() => save("policy")} />
            </div>
          )}
        </div>
      </div>

      {/* Email Customize Dialog */}
      <Dialog open={!!customizeTemplate} onOpenChange={open => !open && setCustomizeTemplate(null)}>
        <DialogContent className="max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Customize — {customizeTemplate?.event}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Subject Line</Label>
              <Input value={editSubject} onChange={e => setEditSubject(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Template Preview</Label>
              <div className="border rounded-lg p-4 bg-muted/20 text-xs text-muted-foreground space-y-3">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-16 bg-[hsl(var(--gold)/0.3)] rounded" />
                  <span className="font-semibold text-foreground text-sm">Linea Jewelry</span>
                </div>
                <Separator />
                <p className="font-medium text-foreground">Hi {"{{customer_name}}"},</p>
                <p>Thank you for your order. Here are your order details:</p>
                <div className="border rounded p-2 bg-background space-y-1">
                  <p>Order #{"{{order_number}}"} — {"{{order_date}}"}</p>
                  <p>Total: {"{{order_total}}"}</p>
                </div>
                <p>If you have any questions, reply to this email or contact our support team.</p>
                <p className="text-muted-foreground">— The Linea Jewelry Team</p>
              </div>
              <p className="text-xs text-muted-foreground">Variables: {"{{customer_name}}"}, {"{{order_number}}"}, {"{{order_total}}"}</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCustomizeTemplate(null)}>Cancel</Button>
            <Button onClick={saveCustomize}
              className="bg-[hsl(var(--gold))] text-[hsl(var(--gold-foreground))] hover:bg-[hsl(var(--gold))]/90">
              Save Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
