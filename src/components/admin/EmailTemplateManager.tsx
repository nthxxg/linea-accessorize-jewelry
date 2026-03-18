import { useState, useRef, useMemo } from "react";
import {
  Mail, CheckCircle, Truck, Package, Lock, UserPlus, XCircle,
  Pencil, Monitor, Smartphone, Loader2, ChevronDown, ChevronRight,
} from "lucide-react";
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
  lastEditedAt?: string;
}

interface EmailTemplateVariable {
  key: string;
  label: string;
  sampleValue: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const VARIABLES: EmailTemplateVariable[] = [
  { key: "customerName",  label: "Customer Name",   sampleValue: "Nguyễn Thị Mai" },
  { key: "orderNumber",   label: "Order Number",    sampleValue: "#ORD-2026-001" },
  { key: "orderTotal",    label: "Order Total",     sampleValue: "₫1,250,000" },
  { key: "trackingNumber",label: "Tracking Number", sampleValue: "VN123456789" },
  { key: "deliveryDate",  label: "Delivery Date",   sampleValue: "March 15, 2026" },
  { key: "storeName",     label: "Store Name",      sampleValue: "Linea Jewelry" },
  { key: "supportEmail",  label: "Support Email",   sampleValue: "care@linea.vn" },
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
  order_confirmation: {
    icon: CheckCircle,
    iconBg: "bg-green-100 dark:bg-green-900/30",
    iconColor: "text-green-600 dark:text-green-400",
    description: "Sent when an order is successfully placed",
  },
  shipping_notification: {
    icon: Truck,
    iconBg: "bg-blue-100 dark:bg-blue-900/30",
    iconColor: "text-blue-600 dark:text-blue-400",
    description: "Sent when the order has been shipped",
  },
  delivery_confirmed: {
    icon: Package,
    iconBg: "bg-purple-100 dark:bg-purple-900/30",
    iconColor: "text-purple-600 dark:text-purple-400",
    description: "Sent when the order has been delivered",
  },
  password_reset: {
    icon: Lock,
    iconBg: "bg-amber-100 dark:bg-amber-900/30",
    iconColor: "text-amber-600 dark:text-amber-400",
    description: "Sent when a customer requests a password reset",
  },
  welcome: {
    icon: UserPlus,
    iconBg: "bg-[hsl(var(--brand)/0.15)]",
    iconColor: "text-[hsl(var(--brand))]",
    description: "Sent when a new account is created",
  },
  order_cancelled: {
    icon: XCircle,
    iconBg: "bg-red-100 dark:bg-red-900/30",
    iconColor: "text-red-600 dark:text-red-400",
    description: "Sent when an order is cancelled",
  },
};

const INITIAL_TEMPLATES: EmailTemplate[] = [
  {
    id: "t1", name: "Order Confirmation", slug: "order-confirmation",
    triggerEvent: "order_confirmation",
    subject: "Your Linea order #{{orderNumber}} has been confirmed ✓",
    body: `Dear {{customerName}},

Thank you for your order! We're delighted to confirm that your purchase has been successfully placed.

Order Details:
  Order Number: {{orderNumber}}
  Order Total: {{orderTotal}}

We'll begin preparing your items right away and will notify you once your order has shipped.

If you have any questions, please don't hesitate to contact us at {{supportEmail}}.

With warmth,
{{storeName}} Team`,
    isActive: true, lastEditedAt: "2026-03-06T10:00:00Z",
  },
  {
    id: "t2", name: "Shipping Notification", slug: "shipping-notification",
    triggerEvent: "shipping_notification",
    subject: "Your Linea order is on its way 🚚",
    body: `Hi {{customerName}},

Great news! Your order {{orderNumber}} has been shipped and is now on its way to you.

Tracking Information:
  Tracking Number: {{trackingNumber}}
  Estimated Delivery: {{deliveryDate}}

You can use your tracking number to monitor your shipment's progress.

Thank you for choosing {{storeName}}.

Warmly,
{{storeName}} Team`,
    isActive: true, lastEditedAt: "2026-03-05T14:30:00Z",
  },
  {
    id: "t3", name: "Delivery Confirmed", slug: "delivery-confirmed",
    triggerEvent: "delivery_confirmed",
    subject: "Your Linea order has been delivered 📦",
    body: `Dear {{customerName}},

Your order {{orderNumber}} has been successfully delivered! We hope you love your new jewelry.

If you have any concerns about your order, please contact us within 7 days at {{supportEmail}}.

We'd love to hear your thoughts — please consider leaving a review to help other customers.

Thank you for being a valued customer of {{storeName}}.

With love,
{{storeName}} Team`,
    isActive: true, lastEditedAt: "2026-03-04T09:15:00Z",
  },
  {
    id: "t4", name: "Password Reset", slug: "password-reset",
    triggerEvent: "password_reset",
    subject: "Reset your Linea account password",
    body: `Hello {{customerName}},

We received a request to reset the password for your {{storeName}} account.

Click the link below to reset your password. This link will expire in 24 hours.

[Reset My Password]

If you did not request a password reset, please ignore this email or contact us at {{supportEmail}} if you have concerns.

Security note: We will never ask for your password via email.

Best regards,
{{storeName}} Security Team`,
    isActive: true, lastEditedAt: "2026-03-01T16:45:00Z",
  },
  {
    id: "t5", name: "Welcome Email", slug: "welcome",
    triggerEvent: "welcome",
    subject: "Welcome to Linea Jewelry ✨",
    body: `Dear {{customerName}},

Welcome to {{storeName}}! We're thrilled to have you as part of our community.

As a new member, you'll enjoy:
  • Exclusive access to new collections
  • Early sale notifications
  • Personalized recommendations
  • Dedicated customer care at {{supportEmail}}

Start exploring our curated collection of premium women's jewelry — crafted with timeless elegance for the modern woman.

Thank you for choosing {{storeName}}.

With joy,
{{storeName}} Team`,
    isActive: true, lastEditedAt: undefined,
  },
  {
    id: "t6", name: "Order Cancelled", slug: "order-cancelled",
    triggerEvent: "order_cancelled",
    subject: "Your Linea order {{orderNumber}} has been cancelled",
    body: `Dear {{customerName}},

We're sorry to inform you that your order {{orderNumber}} has been cancelled.

If a payment was made, a full refund of {{orderTotal}} will be processed within 3–5 business days.

If you did not request this cancellation or have any questions, please contact us immediately at {{supportEmail}}.

We apologize for any inconvenience and hope to serve you again soon.

Sincerely,
{{storeName}} Team`,
    isActive: false, lastEditedAt: "2026-02-20T11:00:00Z",
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function relativeTime(iso?: string): string {
  if (!iso) return "Never edited";
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffH  = diffMs / 3_600_000;
  if (diffH < 1)  return "Just now";
  if (diffH < 24) return `${Math.floor(diffH)} hours ago`;
  return `${Math.floor(diffH / 24)} days ago`;
}

function substituteVars(text: string): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_, k) => SAMPLE_VALUES[k] ?? `{{${k}}}`);
}

// ─── Component ────────────────────────────────────────────────────────────────

export function EmailTemplateManager() {
  const [templates,       setTemplates]       = useState<EmailTemplate[]>(INITIAL_TEMPLATES);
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

  // ── Derived ────────────────────────────────────────────────────────────────
  const isDirty = useMemo(() => {
    if (!editingTemplate) return false;
    return editSubject !== editingTemplate.subject || editBody !== editingTemplate.body;
  }, [editingTemplate, editSubject, editBody]);

  const previewSubject = substituteVars(editSubject);
  const previewBody    = substituteVars(editBody);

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

  function handleSave() {
    if (!editingTemplate) return;
    setSaving(true);
    setTimeout(() => {
      setTemplates(prev =>
        prev.map(t => t.id === editingTemplate.id
          ? { ...t, subject: editSubject, body: editBody, lastEditedAt: new Date().toISOString() }
          : t
        )
      );
      setSaving(false);
      toast.success("Template saved successfully");
      closeSheet();
    }, 900);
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
      setTemplates(prev => prev.map(x => x.id === t.id ? { ...x, isActive: true } : x));
    }
  }

  function confirmDisable() {
    if (!disableTarget) return;
    setTemplates(prev => prev.map(x => x.id === disableTarget.id ? { ...x, isActive: false } : x));
    setDisableTarget(null);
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
                  {relativeTime(t.lastEditedAt)}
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
                    placeholder="Email subject..."
                    className="text-sm"
                  />
                </div>

                {/* Variable insertion */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Insert Variable</Label>
                  <div className="flex gap-2">
                    <Select value={selectedVar} onValueChange={setSelectedVar}>
                      <SelectTrigger className="h-8 text-xs flex-1">
                        <SelectValue placeholder="Select variable..." />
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
                      Insert
                    </Button>
                  </div>
                </div>

                {/* Body textarea */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Email Body</Label>
                  <Textarea
                    ref={textareaRef}
                    value={editBody}
                    onChange={e => setEditBody(e.target.value)}
                    rows={12}
                    className="font-mono text-xs resize-none"
                    placeholder="Write your email body here..."
                  />
                </div>

                {/* Formatting help collapsible */}
                <Collapsible open={helpOpen} onOpenChange={setHelpOpen}>
                  <CollapsibleTrigger className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                    {helpOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                    Formatting help
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="mt-2 rounded-lg bg-muted/50 p-3 space-y-2 text-xs text-muted-foreground">
                      <p className="font-medium text-foreground">Variable syntax</p>
                      <p>Use <code className="font-mono bg-background rounded px-1 text-blue-600 dark:text-blue-400">{"{{variableName}}"}</code> to insert dynamic content.</p>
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
                  <Label className="text-xs font-medium">Preview</Label>
                  <div className="flex items-center gap-1 border rounded-md p-0.5">
                    <button
                      onClick={() => setDeviceMode("desktop")}
                      className={cn(
                        "p-1 rounded transition-colors",
                        deviceMode === "desktop" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                      )}
                      aria-label="Desktop preview"
                    >
                      <Monitor className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setDeviceMode("mobile")}
                      className={cn(
                        "p-1 rounded transition-colors",
                        deviceMode === "mobile" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                      )}
                      aria-label="Mobile preview"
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
