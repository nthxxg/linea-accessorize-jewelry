import { useState, useRef, useMemo, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  Mail, CheckCircle, Truck, Package, Lock, UserPlus, XCircle,
  Pencil, Monitor, Smartphone, Loader2, ChevronDown, ChevronRight,
} from "lucide-react";
import { adminService } from "@/services/adminService";
import type { EmailTemplate as EmailTemplateType } from "@/services/adminService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter,
} from "@/components/ui/sheet";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

type TriggerEvent =
  | "order_confirmation"
  | "shipping_notification"
  | "delivery_confirmed"
  | "password_reset"
  | "welcome"
  | "order_cancelled";

interface EmailTemplate {
  id: string;
  name: string;
  slug: string;
  triggerEvent: TriggerEvent;
  subject: string;
  body: string;
  isActive: boolean;
  updatedAt?: string;
}

interface EmailTemplateVariable {
  key: string;
  label: string;
  sampleValue: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const TEMPLATE_ICON_META: Record<TriggerEvent, {
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
}> = {
  order_confirmation: {
    icon: CheckCircle,
    iconBg: "bg-green-100 dark:bg-green-900/30",
    iconColor: "text-green-600 dark:text-green-400",
  },
  shipping_notification: {
    icon: Truck,
    iconBg: "bg-blue-100 dark:bg-blue-900/30",
    iconColor: "text-blue-600 dark:text-blue-400",
  },
  delivery_confirmed: {
    icon: Package,
    iconBg: "bg-purple-100 dark:bg-purple-900/30",
    iconColor: "text-purple-600 dark:text-purple-400",
  },
  password_reset: {
    icon: Lock,
    iconBg: "bg-amber-100 dark:bg-amber-900/30",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  welcome: {
    icon: UserPlus,
    iconBg: "bg-[hsl(var(--brand)/0.15)]",
    iconColor: "text-[hsl(var(--brand))]",
  },
  order_cancelled: {
    icon: XCircle,
    iconBg: "bg-red-100 dark:bg-red-900/30",
    iconColor: "text-red-600 dark:text-red-400",
  },
};

// Templates are now loaded from the API — no hardcoded data

// ─── Helpers ──────────────────────────────────────────────────────────────────

function substituteVars(text: string, sampleValues: Record<string, string>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_, k) => sampleValues[k] ?? `{{${k}}}`);
}

// ─── Component ────────────────────────────────────────────────────────────────

export function EmailTemplateManager() {
  const { t } = useTranslation("adminSettings");

  const VARIABLES: EmailTemplateVariable[] = [
    { key: "customerName",   label: t("emailTemplates.customerNameVar"),   sampleValue: t("emailTemplates.sampleCustomerName") },
    { key: "orderNumber",    label: t("emailTemplates.orderNumberVar"),    sampleValue: t("emailTemplates.sampleOrderNumber") },
    { key: "orderTotal",     label: t("emailTemplates.orderTotalVar"),     sampleValue: t("emailTemplates.sampleOrderTotal") },
    { key: "trackingNumber", label: t("emailTemplates.trackingNumberVar"), sampleValue: t("emailTemplates.sampleTrackingNumber") },
    { key: "deliveryDate",   label: t("emailTemplates.deliveryDateVar"),   sampleValue: t("emailTemplates.sampleDeliveryDate") },
    { key: "storeName",      label: t("emailTemplates.storeNameVar"),      sampleValue: t("emailTemplates.sampleStoreName") },
    { key: "supportEmail",   label: t("emailTemplates.supportEmailVar"),   sampleValue: t("emailTemplates.sampleSupportEmail") },
  ];

  const SAMPLE_VALUES: Record<string, string> = Object.fromEntries(
    VARIABLES.map(v => [v.key, v.sampleValue])
  );

  const TEMPLATE_META: Record<TriggerEvent, {
    icon: React.ElementType;
    iconBg: string;
    iconColor: string;
    description: string;
  }> = {
    order_confirmation:    { ...TEMPLATE_ICON_META.order_confirmation,    description: t("emailTemplates.descOrderConfirmation") },
    shipping_notification: { ...TEMPLATE_ICON_META.shipping_notification, description: t("emailTemplates.descOrderShipped") },
    delivery_confirmed:    { ...TEMPLATE_ICON_META.delivery_confirmed,    description: t("emailTemplates.descOrderDelivered") },
    password_reset:        { ...TEMPLATE_ICON_META.password_reset,        description: t("emailTemplates.descPasswordReset") },
    welcome:               { ...TEMPLATE_ICON_META.welcome,               description: t("emailTemplates.descWelcome") },
    order_cancelled:       { ...TEMPLATE_ICON_META.order_cancelled,       description: t("emailTemplates.descOrderCancelled") },
  };

  function relativeTime(iso?: string): string {
    if (!iso) return t("emailTemplates.neverEdited");
    const diffMs = Date.now() - new Date(iso).getTime();
    const diffH  = diffMs / 3_600_000;
    if (diffH < 1)  return t("emailTemplates.justNow");
    if (diffH < 24) return t("emailTemplates.hoursAgo", { count: Math.floor(diffH) });
    return t("emailTemplates.daysAgo", { count: Math.floor(diffH / 24) });
  }

  const [templates,       setTemplates]       = useState<EmailTemplate[]>([]);
  const [loading,         setLoading]         = useState(true);
  const [sheetOpen,       setSheetOpen]       = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);
  const [editSubject,     setEditSubject]     = useState("");
  const [editBody,        setEditBody]        = useState("");
  const [deviceMode,      setDeviceMode]      = useState<"desktop" | "mobile">("desktop");
  const [saving,          setSaving]          = useState(false);
  const [discardOpen,     setDiscardOpen]     = useState(false);
  const [disableTarget,   setDisableTarget]   = useState<EmailTemplate | null>(null);
  const [helpOpen,        setHelpOpen]        = useState(false);
  const [selectedVar,     setSelectedVar]     = useState<string>("");

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // ── Fetch templates from API ───────────────────────────────────────────────
  const fetchTemplates = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminService.getEmailTemplates();
      setTemplates(res.data as EmailTemplate[]);
    } catch {
      toast.error(t("emailTemplates.toast.loadError"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTemplates(); }, [fetchTemplates]);

  // ── Derived ────────────────────────────────────────────────────────────────
  const isDirty = useMemo(() => {
    if (!editingTemplate) return false;
    return editSubject !== editingTemplate.subject || editBody !== editingTemplate.body;
  }, [editingTemplate, editSubject, editBody]);

  const previewSubject = substituteVars(editSubject, SAMPLE_VALUES);
  const previewBody    = substituteVars(editBody, SAMPLE_VALUES);

  // ── Handlers ───────────────────────────────────────────────────────────────
  function openEdit(t: EmailTemplate) {
    setEditingTemplate(t);
    setEditSubject(t.subject);
    setEditBody(t.body);
    setDeviceMode("desktop");
    setHelpOpen(false);
    setSheetOpen(true);
  }

  function requestDiscard() {
    if (isDirty) { setDiscardOpen(true); } else { closeSheet(); }
  }

  function closeSheet() {
    setSheetOpen(false);
    setEditingTemplate(null);
    setDiscardOpen(false);
  }

  async function handleSave() {
    if (!editingTemplate) return;
    setSaving(true);
    try {
      await adminService.updateEmailTemplate(editingTemplate.slug, {
        subject: editSubject,
        body: editBody,
      });
      setTemplates(prev =>
        prev.map(t => t.id === editingTemplate.id
          ? { ...t, subject: editSubject, body: editBody, updatedAt: new Date().toISOString() }
          : t
        )
      );
      toast.success(t("emailTemplates.toast.saveSuccess"));
      closeSheet();
    } catch {
      toast.error(t("emailTemplates.toast.saveError"));
    } finally {
      setSaving(false);
    }
  }

  function insertVariable() {
    if (!selectedVar || !textareaRef.current) return;
    const el    = textareaRef.current;
    const start = el.selectionStart ?? editBody.length;
    const end   = el.selectionEnd   ?? start;
    const token = `{{${selectedVar}}}`;
    const next  = editBody.slice(0, start) + token + editBody.slice(end);
    setEditBody(next);
    setSelectedVar("");
    // Restore focus + cursor after React re-render
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  }

  function toggleActive(t: EmailTemplate, checked: boolean) {
    if (!checked) {
      setDisableTarget(t);
    } else {
      adminService.updateEmailTemplate(t.slug, { isActive: true })
        .then(() => {
          setTemplates(prev => prev.map(x => x.id === t.id ? { ...x, isActive: true } : x));
        })
        .catch(() => toast.error(t("emailTemplates.toast.enableError")));
    }
  }

  function confirmDisable() {
    if (!disableTarget) return;
    adminService.updateEmailTemplate(disableTarget.slug, { isActive: false })
      .then(() => {
        setTemplates(prev => prev.map(x => x.id === disableTarget.id ? { ...x, isActive: false } : x));
        setDisableTarget(null);
      })
      .catch(() => toast.error(t("emailTemplates.toast.disableError")));
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-[hsl(var(--brand)/0.12)]">
          <Mail className="h-5 w-5 text-[hsl(var(--brand))]" />
        </div>
        <div>
          <h3 className="text-base font-bold text-foreground">Email Templates</h3>
          <p className="text-sm text-muted-foreground">
            Customize transactional email templates sent to customers
          </p>
        </div>
      </div>

      <Separator />

      {/* Template cards grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {templates.map(t => {
          const meta = TEMPLATE_META[t.triggerEvent];
          const Icon = meta.icon;
          return (
            <div
              key={t.id}
              className="rounded-2xl border bg-card shadow-sm p-4 flex items-start gap-4"
            >
              {/* Icon */}
              <div className={cn("w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0", meta.iconBg)}>
                <Icon className={cn("h-6 w-6", meta.iconColor)} />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0 space-y-0.5">
                <p className="font-semibold text-sm text-foreground">{t.name}</p>
                <p className="text-xs text-muted-foreground leading-snug">{meta.description}</p>
                <p className="text-[11px] text-muted-foreground/70 pt-0.5">
                  {relativeTime(t.updatedAt)}
                </p>
              </div>

              {/* Right controls */}
              <div className="flex flex-col items-end gap-2 flex-shrink-0">
                <Badge
                  className={cn(
                    "border-0 text-[11px] px-2 py-0",
                    t.isActive
                      ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {t.isActive ? "Active" : "Draft"}
                </Badge>
                <Switch
                  checked={t.isActive}
                  onCheckedChange={checked => toggleActive(t, checked)}
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs h-7 px-2.5"
                  onClick={() => openEdit(t)}
                >
                  <Pencil className="h-3 w-3 mr-1" />
                  Edit
                </Button>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {/* ── Edit Template Sheet ─────────────────────────────────────────────── */}
      <Sheet open={sheetOpen} onOpenChange={open => { if (!open) requestDiscard(); }}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-[700px] p-0 flex flex-col"
        >
          <SheetHeader className="px-6 py-4 border-b flex-shrink-0">
            <SheetTitle className="text-base">
              {editingTemplate?.name ?? "Edit Template"}
            </SheetTitle>
            <p className="text-xs text-muted-foreground">Edit Template</p>
          </SheetHeader>

          {/* Body — two columns */}
          <div className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-[55%_45%] gap-0 h-full">

              {/* Left — Editor */}
              <div className="p-6 space-y-4 border-r">
                {/* Subject */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-medium">Subject Line</Label>
                    <span className="text-[11px] text-muted-foreground">
                      {editSubject.length}/100
                    </span>
                  </div>
                  <Input
                    value={editSubject}
                    onChange={e => setEditSubject(e.target.value)}
                    maxLength={100}
                    placeholder="Tiêu đề email..."
                    className="text-sm"
                  />
                </div>

                {/* Variable insertion */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Chèn biến</Label>
                  <div className="flex gap-2">
                    <Select value={selectedVar} onValueChange={setSelectedVar}>
                      <SelectTrigger className="h-8 text-xs flex-1">
                        <SelectValue placeholder="Chọn biến..." />
                      </SelectTrigger>
                      <SelectContent>
                        {VARIABLES.map(v => (
                          <SelectItem key={v.key} value={v.key} className="text-xs">
                            <span className="font-mono text-blue-600 dark:text-blue-400">{`{{${v.key}}}`}</span>
                            <span className="text-muted-foreground ml-1">— {v.label}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs px-3"
                      onClick={insertVariable}
                      disabled={!selectedVar}
                    >
                      Chèn
                    </Button>
                  </div>
                </div>

                {/* Body textarea */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Nội dung email</Label>
                  <Textarea
                    ref={textareaRef}
                    value={editBody}
                    onChange={e => setEditBody(e.target.value)}
                    rows={12}
                    className="font-mono text-xs resize-none"
                    placeholder="Viết nội dung email tại đây..."
                  />
                </div>

                {/* Formatting help collapsible */}
                <Collapsible open={helpOpen} onOpenChange={setHelpOpen}>
                  <CollapsibleTrigger className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                    {helpOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                    Hướng dẫn định dạng
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="mt-2 rounded-lg bg-muted/50 p-3 space-y-2 text-xs text-muted-foreground">
                      <p className="font-medium text-foreground">Cú pháp biến</p>
                      <p>Sử dụng <code className="font-mono bg-background rounded px-1 text-blue-600 dark:text-blue-400">{"{{variableName}}"}</code> để chèn nội dung động.</p>
                      <div className="grid grid-cols-2 gap-1 pt-1">
                        {VARIABLES.map(v => (
                          <div key={v.key} className="flex items-center gap-1.5">
                            <code className="font-mono text-[10px] text-blue-600 dark:text-blue-400">{`{{${v.key}}}`}</code>
                            <span className="text-[10px]">→ {v.sampleValue}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </div>

              {/* Right — Preview */}
              <div className="p-4 bg-muted/20 space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium">Xem trước</Label>
                  <div className="flex items-center gap-1 border rounded-md p-0.5">
                    <button
                      onClick={() => setDeviceMode("desktop")}
                      className={cn(
                        "p-1 rounded transition-colors",
                        deviceMode === "desktop" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                      )}
                      aria-label="Xem trước máy tính"
                    >
                      <Monitor className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setDeviceMode("mobile")}
                      className={cn(
                        "p-1 rounded transition-colors",
                        deviceMode === "mobile" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                      )}
                      aria-label="Xem trước di động"
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Email frame */}
                <div
                  className={cn(
                    "mx-auto transition-all duration-300 rounded-lg border bg-white dark:bg-zinc-900 shadow-sm overflow-hidden text-sm",
                    deviceMode === "mobile" ? "max-w-[300px]" : "max-w-full"
                  )}
                >
                  {/* Gold header */}
                  <div className="bg-[hsl(var(--brand))] px-4 py-3 text-center">
                    <p className="font-serif text-[hsl(var(--brand-foreground))] text-sm tracking-widest font-bold">
                      LINEA JEWELRY
                    </p>
                  </div>

                  {/* From / subject */}
                  <div className="px-4 py-3 border-b bg-muted/30 space-y-1">
                    <p className="text-[11px] text-muted-foreground font-mono">
                      From: Linea Jewelry &lt;hello@linea.vn&gt;
                    </p>
                    <p className="text-xs font-bold text-foreground leading-snug">
                      {previewSubject || <span className="italic text-muted-foreground">No subject</span>}
                    </p>
                  </div>

                  {/* Body */}
                  <div className="px-4 py-3">
                    <pre className="text-xs text-foreground whitespace-pre-wrap font-sans leading-relaxed">
                      {previewBody || <span className="italic text-muted-foreground">No content</span>}
                    </pre>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <SheetFooter className="px-6 py-4 border-t flex-shrink-0 flex items-center justify-between gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={requestDiscard}
              className="text-muted-foreground"
            >
              Discard Changes
            </Button>
            <Button
              size="sm"
              disabled={saving}
              onClick={handleSave}
              className="bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] hover:bg-[hsl(var(--brand))]/90"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
              Save Template
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* ── Discard Alert ────────────────────────────────────────────────────── */}
      <AlertDialog open={discardOpen} onOpenChange={setDiscardOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes to this template. They will be lost if you discard now.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDiscardOpen(false)}>Keep editing</AlertDialogCancel>
            <AlertDialogAction
              onClick={closeSheet}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Disable Alert ────────────────────────────────────────────────────── */}
      <AlertDialog open={!!disableTarget} onOpenChange={open => { if (!open) setDisableTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disable {disableTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Disabling will stop sending <strong>{disableTarget?.name}</strong> emails to customers. You can re-enable this at any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDisable}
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
