import { useState, useMemo, useRef } from "react";
import {
  Megaphone,
  Search,
  MoreHorizontal,
  Mail,
  Bell,
  MessageSquare,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Copy,
  PauseCircle,
  PlayCircle,
  BarChart2,
  Users,
  Download,
  Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface Campaign {
  id: string;
  name: string;
  type: "email" | "push" | "sms";
  status: "draft" | "scheduled" | "active" | "completed" | "paused";
  segmentId: string;
  segmentName: string;
  content: { subject?: string; body: string; previewText?: string };
  stats: { sent: number; delivered: number; opened: number; clicked: number };
  scheduledAt?: string;
  sentAt?: string;
  createdAt: string;
}

interface CustomerSegment {
  id: string;
  name: string;
  description: string;
  customerCount: number;
  campaignCount: number;
  filters: {
    minOrders?: number;
    minSpent?: number;
    registeredAfter?: string;
    lastOrderWithin?: number;
  };
}

// ─── Mock Data ─────────────────────────────────────────────────────────────────

const MOCK_CAMPAIGNS: Campaign[] = [
  {
    id: "c1",
    name: "Spring Collection Launch",
    type: "email",
    status: "active",
    segmentId: "s1",
    segmentName: "All Customers",
    content: { subject: "Introducing Spring 2026 ✨", body: "Discover our newest collection...", previewText: "New arrivals just dropped" },
    stats: { sent: 4_820, delivered: 4_750, opened: 1_140, clicked: 287 },
    sentAt: "2026-03-01T09:00:00Z",
    createdAt: "2026-02-25T10:00:00Z",
  },
  {
    id: "c2",
    name: "VIP Early Access — Pantheon Series",
    type: "email",
    status: "scheduled",
    segmentId: "s4",
    segmentName: "VIP Customers",
    content: { subject: "You're invited: early access to Pantheon Series", body: "As a valued VIP customer...", previewText: "Exclusive preview before public launch" },
    stats: { sent: 0, delivered: 0, opened: 0, clicked: 0 },
    scheduledAt: "2026-03-15T08:00:00Z",
    createdAt: "2026-03-07T14:00:00Z",
  },
  {
    id: "c3",
    name: "Win-Back Inactive Customers",
    type: "email",
    status: "paused",
    segmentId: "s5",
    segmentName: "Inactive Customers",
    content: { subject: "We miss you, {{customerName}} 💛", body: "It's been a while since your last visit...", previewText: "A special offer just for you" },
    stats: { sent: 1_200, delivered: 1_150, opened: 98, clicked: 21 },
    sentAt: "2026-01-20T10:00:00Z",
    createdAt: "2026-01-15T09:00:00Z",
  },
  {
    id: "c4",
    name: "Flash Sale Push Alert",
    type: "push",
    status: "completed",
    segmentId: "s1",
    segmentName: "All Customers",
    content: { body: "⚡ 24-hour flash sale — up to 30% off selected pieces!" },
    stats: { sent: 3_500, delivered: 3_320, opened: 892, clicked: 445 },
    sentAt: "2026-02-14T12:00:00Z",
    createdAt: "2026-02-13T16:00:00Z",
  },
  {
    id: "c5",
    name: "Order Ready SMS",
    type: "sms",
    status: "active",
    segmentId: "s2",
    segmentName: "Recent Buyers",
    content: { body: "Hi {{customerName}}, your LINEA order #{{orderCount}} is ready for pickup!" },
    stats: { sent: 340, delivered: 338, opened: 338, clicked: 0 },
    sentAt: "2026-03-05T11:00:00Z",
    createdAt: "2026-03-04T09:00:00Z",
  },
  {
    id: "c6",
    name: "New Member Welcome",
    type: "email",
    status: "draft",
    segmentId: "s2",
    segmentName: "New Customers",
    content: { subject: "Welcome to LINEA Jewelry 🌿", body: "Thank you for joining us...", previewText: "Your exclusive welcome offer inside" },
    stats: { sent: 0, delivered: 0, opened: 0, clicked: 0 },
    createdAt: "2026-03-08T08:00:00Z",
  },
];

const MOCK_SEGMENTS: CustomerSegment[] = [
  {
    id: "s1",
    name: "All Customers",
    description: "Every registered customer in the database",
    customerCount: 5_240,
    campaignCount: 3,
    filters: {},
  },
  {
    id: "s2",
    name: "New Customers",
    description: "Customers who registered within the last 30 days",
    customerCount: 312,
    campaignCount: 2,
    filters: { registeredAfter: "2026-02-06" },
  },
  {
    id: "s3",
    name: "Repeat Customers",
    description: "Customers with 2 or more completed orders",
    customerCount: 1_870,
    campaignCount: 1,
    filters: { minOrders: 2 },
  },
  {
    id: "s4",
    name: "VIP Customers",
    description: "High-value customers who have spent over ₫5,000,000",
    customerCount: 428,
    campaignCount: 2,
    filters: { minSpent: 5_000_000 },
  },
  {
    id: "s5",
    name: "Inactive Customers",
    description: "Customers with no orders in the last 90 days",
    customerCount: 890,
    campaignCount: 1,
    filters: { lastOrderWithin: 90 },
  },
];

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatVND(n: number) {
  return "₫ " + n.toLocaleString("vi-VN");
}

const TYPE_CONFIG: Record<Campaign["type"], { label: string; className: string; Icon: React.ElementType }> = {
  email: { label: "Email", className: "bg-blue-100 text-blue-700 border-blue-200", Icon: Mail },
  push:  { label: "Push",  className: "bg-purple-100 text-purple-700 border-purple-200", Icon: Bell },
  sms:   { label: "SMS",   className: "bg-green-100 text-green-700 border-green-200", Icon: MessageSquare },
};

const STATUS_CONFIG: Record<Campaign["status"], { label: string; className: string }> = {
  draft:     { label: "Draft",     className: "bg-gray-100 text-gray-600 border-gray-200" },
  scheduled: { label: "Scheduled", className: "bg-blue-100 text-blue-700 border-blue-200" },
  active:    { label: "Active",    className: "bg-green-100 text-green-700 border-green-200" },
  completed: { label: "Completed", className: "bg-purple-100 text-purple-700 border-purple-200" },
  paused:    { label: "Paused",    className: "bg-amber-100 text-amber-700 border-amber-200" },
};

function openRateColor(pct: number) {
  if (pct >= 20) return "text-green-600";
  if (pct >= 10) return "text-amber-600";
  return "text-red-500";
}

function formatDate(iso?: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function getDateRange(days: number) {
  const to = new Date();
  const from = new Date(Date.now() - (days - 1) * 86_400_000);
  return {
    from: from.toISOString().split("T")[0],
    to: to.toISOString().split("T")[0],
  };
}

const WIZARD_STEPS = ["Details", "Audience", "Content", "Schedule"];

const FIXED_SEGMENTS = [
  { id: "s1", label: "All Customers", desc: "All registered customers", count: 5_240 },
  { id: "s2", label: "New Customers", desc: "Registered in last 30 days", count: 312 },
  { id: "s3", label: "Repeat Customers", desc: "2 or more completed orders", count: 1_870 },
  { id: "s4", label: "VIP Customers", desc: "Total spent > ₫5,000,000", count: 428 },
  { id: "s5", label: "Inactive", desc: "No order in last 90 days", count: 890 },
  { id: "custom", label: "Custom Filter", desc: "Define your own rules", count: null },
];

// ─── Sub-components ────────────────────────────────────────────────────────────

function StepIndicator({ current }: { current: number }) {
  return (
    <div className="flex items-center mb-8">
      {WIZARD_STEPS.map((label, i) => {
        const step = i + 1;
        const done = step < current;
        const active = step === current;
        return (
          <div key={step} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold border-2 transition-all",
                  done
                    ? "border-transparent text-white"
                    : active
                    ? "border-[hsl(var(--gold))] text-[hsl(var(--gold))] animate-pulse bg-transparent"
                    : "border-border text-muted-foreground bg-transparent"
                )}
                style={done ? { background: "hsl(var(--gold))" } : undefined}
              >
                {done ? <Check size={14} /> : step}
              </div>
              <span
                className={cn(
                  "text-[10px] whitespace-nowrap",
                  active ? "font-semibold text-foreground" : "text-muted-foreground"
                )}
              >
                {label}
              </span>
            </div>
            {i < WIZARD_STEPS.length - 1 && (
              <div
                className={cn("flex-1 h-0.5 mx-2 mt-[-12px]", done ? "bg-[hsl(var(--gold))]" : "bg-border")}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Campaigns Tab ─────────────────────────────────────────────────────────────

function CampaignsTab({
  campaigns,
  setCampaigns,
  onCreateClick,
}: {
  campaigns: Campaign[];
  setCampaigns: React.Dispatch<React.SetStateAction<Campaign[]>>;
  onCreateClick: () => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const PER_PAGE = 10;

  const filtered = useMemo(() => {
    let list = campaigns;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((c) => c.name.toLowerCase().includes(q));
    }
    if (statusFilter !== "all") list = list.filter((c) => c.status === statusFilter);
    return list;
  }, [campaigns, search, statusFilter]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const handleTogglePause = (id: string) => {
    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, status: c.status === "paused" ? "active" : "paused" } : c
      )
    );
  };

  const handleDelete = (id: string) => {
    setCampaigns((prev) => prev.filter((c) => c.id !== id));
    toast.success("Campaign deleted");
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48 max-w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search campaigns..."
            className="pl-8 h-9 rounded-none text-sm"
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="h-9 w-40 rounded-none text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="scheduled">Scheduled</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="paused">Paused</SelectItem>
          </SelectContent>
        </Select>
        <Button
          onClick={onCreateClick}
          className="h-9 rounded-none gap-1.5 font-light ml-auto"
          style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}
        >
          <Plus size={15} /> New Campaign
        </Button>
      </div>

      {/* Table */}
      <div className="bg-background rounded-2xl shadow-sm border border-border overflow-hidden">
        {paginated.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Megaphone size={40} className="text-muted-foreground/40" strokeWidth={1.5} />
            <p className="text-base font-medium text-muted-foreground">No campaigns yet</p>
            <Button variant="outline" size="sm" onClick={onCreateClick} className="rounded-none gap-1.5 text-xs">
              <Plus size={13} /> Create your first campaign
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border">
                <tr className="text-left">
                  {["Campaign", "Status", "Segment", "Sent / Delivered", "Open Rate", "Click Rate", "Date", ""].map((h) => (
                    <th key={h} className="py-3 px-4 text-xs font-medium text-muted-foreground whitespace-nowrap first:pl-5 last:pr-5">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paginated.map((c) => {
                  const typeConf = TYPE_CONFIG[c.type];
                  const statusConf = STATUS_CONFIG[c.status];
                  const openRate = c.stats.delivered > 0 ? Math.round((c.stats.opened / c.stats.delivered) * 100) : 0;
                  const clickRate = c.stats.delivered > 0 ? Math.round((c.stats.clicked / c.stats.delivered) * 100) : 0;
                  const TypeIcon = typeConf.Icon;
                  return (
                    <tr key={c.id} className="hover:bg-muted/20 transition-colors">
                      <td className="py-3 pl-5 pr-4">
                        <p className="font-medium text-foreground text-sm">{c.name}</p>
                        <div className="flex items-center gap-1 mt-0.5">
                          <TypeIcon size={11} />
                          <span className={cn("inline-block px-1.5 py-0 rounded-full text-[10px] font-medium border", typeConf.className)}>
                            {typeConf.label}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={cn("inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border", statusConf.className)}>
                          {statusConf.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-muted-foreground whitespace-nowrap">{c.segmentName}</td>
                      <td className="py-3 px-4 text-sm whitespace-nowrap">
                        {c.stats.sent > 0 ? `${c.stats.sent.toLocaleString()} / ${c.stats.delivered.toLocaleString()}` : "—"}
                      </td>
                      <td className="py-3 px-4">
                        <span className={cn("text-sm font-medium", c.stats.delivered > 0 ? openRateColor(openRate) : "text-muted-foreground")}>
                          {c.stats.delivered > 0 ? `${openRate}%` : "—"}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm text-muted-foreground">
                          {c.stats.delivered > 0 ? `${clickRate}%` : "—"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(c.sentAt ?? c.scheduledAt)}
                      </td>
                      <td className="py-3 pr-5 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button className="p-1.5 text-muted-foreground hover:text-foreground transition-colors rounded hover:bg-muted">
                              <MoreHorizontal size={15} />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem className="gap-2 text-sm cursor-pointer">
                              <BarChart2 size={13} /> View Stats
                            </DropdownMenuItem>
                            <DropdownMenuItem className="gap-2 text-sm cursor-pointer">
                              <Copy size={13} /> Duplicate
                            </DropdownMenuItem>
                            {(c.status === "active" || c.status === "paused") && (
                              <DropdownMenuItem onClick={() => handleTogglePause(c.id)} className="gap-2 text-sm cursor-pointer">
                                {c.status === "paused" ? <PlayCircle size={13} /> : <PauseCircle size={13} />}
                                {c.status === "paused" ? "Resume" : "Pause"}
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleDelete(c.id)} className="gap-2 text-sm cursor-pointer text-destructive focus:text-destructive">
                              <Trash2 size={13} /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-border">
            <p className="text-xs text-muted-foreground">
              Showing {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, filtered.length)} of {filtered.length}
            </p>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="h-7 px-2 rounded-none text-xs gap-1">
                <ChevronLeft size={12} /> Prev
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="h-7 px-2 rounded-none text-xs gap-1">
                Next <ChevronRight size={12} />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Content Preview Panel ─────────────────────────────────────────────────────

function ContentPreview({
  type,
  content,
}: {
  type: "email" | "push" | "sms";
  content: { subject?: string; body?: string; previewText?: string; title?: string; imageUrl?: string };
}) {
  if (type === "email") {
    return (
      <div className="border border-border rounded-xl overflow-hidden bg-background shadow-sm text-sm">
        <div className="bg-muted/50 px-4 py-2.5 border-b border-border flex items-center gap-2">
          <Mail size={13} className="text-muted-foreground" />
          <span className="text-xs text-muted-foreground">From: <strong className="text-foreground">LINEA JEWELRY</strong></span>
        </div>
        <div className="px-4 py-3 border-b border-border">
          <p className="font-semibold text-foreground text-sm">{content.subject || "Subject line preview"}</p>
          {content.previewText && <p className="text-xs text-muted-foreground mt-0.5">{content.previewText}</p>}
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-muted-foreground whitespace-pre-line leading-relaxed">
            {content.body || "Your email content will appear here..."}
          </p>
        </div>
      </div>
    );
  }
  if (type === "push") {
    return (
      <div className="border border-border rounded-2xl bg-background shadow-md p-3 max-w-xs text-sm">
        <div className="flex items-start gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: "hsl(var(--gold) / 0.15)" }}>
            <Bell size={14} style={{ color: "hsl(var(--gold))" }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-foreground text-xs truncate">{content.title || "Notification title"}</p>
            <p className="text-muted-foreground text-xs mt-0.5 line-clamp-2">{content.body || "Notification body text preview..."}</p>
          </div>
          <span className="text-[10px] text-muted-foreground shrink-0">now</span>
        </div>
      </div>
    );
  }
  // SMS
  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <div className="bg-muted rounded-2xl rounded-tr-sm px-3 py-2 max-w-[80%]">
          <p className="text-sm text-foreground whitespace-pre-line">
            {content.body || "Your SMS message will appear here..."}
          </p>
        </div>
      </div>
      <p className="text-[10px] text-muted-foreground text-right pr-1">
        {content.body ? `${content.body.length} / 160 chars` : "0 / 160 chars"}
      </p>
    </div>
  );
}

// ─── Create Campaign Wizard Tab ────────────────────────────────────────────────

function CreateCampaignTab({
  onSuccess,
  segments,
}: {
  onSuccess: () => void;
  segments: CustomerSegment[];
}) {
  const [step, setStep] = useState(1);
  const [campaignName, setCampaignName] = useState("");
  const [campaignType, setCampaignType] = useState<"email" | "push" | "sms">("email");
  const [description, setDescription] = useState("");
  const [selectedSegment, setSelectedSegment] = useState("s1");
  const [showCustom, setShowCustom] = useState(false);
  const [customMinOrders, setCustomMinOrders] = useState("");
  const [customMinSpent, setCustomMinSpent] = useState("");
  const [customRegAfter, setCustomRegAfter] = useState("");
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [subject, setSubject] = useState("");
  const [previewText, setPreviewText] = useState("");
  const [body, setBody] = useState("");
  const [pushTitle, setPushTitle] = useState("");
  const [pushImageUrl, setPushImageUrl] = useState("");
  const [sendNow, setSendNow] = useState(true);
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("09:00");
  const [loading, setLoading] = useState(false);
  const [sendAlertOpen, setSendAlertOpen] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const [insertVar, setInsertVar] = useState("");

  const selectedSeg = FIXED_SEGMENTS.find((s) => s.id === selectedSegment);
  const estReach = selectedSeg?.count ?? 245;

  const handleInsertVar = () => {
    if (!insertVar || !bodyRef.current) return;
    const el = bodyRef.current;
    const start = el.selectionStart ?? body.length;
    const newBody = body.slice(0, start) + insertVar + body.slice(start);
    setBody(newBody);
    setInsertVar("");
    setTimeout(() => { el.focus(); el.setSelectionRange(start + insertVar.length, start + insertVar.length); }, 0);
  };

  const handleSend = async () => {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1500));
    setLoading(false);
    setSendAlertOpen(false);
    toast.success(sendNow ? "Campaign sent successfully!" : "Campaign scheduled successfully!", {
      description: `"${campaignName}" will reach ~${(estReach ?? 0).toLocaleString()} customers.`,
    });
    // Reset wizard
    setStep(1);
    setCampaignName(""); setCampaignType("email"); setDescription("");
    setSelectedSegment("s1"); setSubject(""); setPreviewText(""); setBody("");
    setPushTitle(""); setScheduledDate(""); setSendNow(true);
    onSuccess();
  };

  const canNext1 = campaignName.trim().length > 0;
  const canNext3 = campaignType === "email" ? subject.trim().length > 0 && body.trim().length > 0 : body.trim().length > 0;

  const timeOptions = Array.from({ length: 24 }, (_, i) => {
    const h = String(i).padStart(2, "0");
    return `${h}:00`;
  });

  return (
    <div className="max-w-3xl mx-auto">
      <StepIndicator current={step} />

      {/* Step 1 — Campaign Details */}
      {step === 1 && (
        <Card className="rounded-2xl shadow-sm border border-border">
          <CardHeader className="pb-2">
            <h3 className="font-semibold text-base text-foreground">Campaign Details</h3>
            <p className="text-sm text-muted-foreground">Name your campaign and choose the channel</p>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-1.5">
              <Label className="text-sm font-light">Campaign Name <span className="text-destructive">*</span></Label>
              <Input
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                placeholder="e.g. Spring Collection Launch"
                className="rounded-none"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-light">Campaign Type</Label>
              <RadioGroup value={campaignType} onValueChange={(v) => setCampaignType(v as "email" | "push" | "sms")}>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: "email", label: "Email", Icon: Mail, desc: "Rich HTML emails" },
                    { value: "push", label: "Push Notification", Icon: Bell, desc: "Mobile & web push" },
                    { value: "sms", label: "SMS", Icon: MessageSquare, desc: "Text messages" },
                  ].map(({ value, label, Icon, desc }) => (
                    <label
                      key={value}
                      className={cn(
                        "flex flex-col gap-1.5 p-4 border rounded-xl cursor-pointer transition-colors",
                        campaignType === value
                          ? "border-[hsl(var(--gold))] bg-[hsl(var(--gold)/0.05)]"
                          : "border-border hover:border-muted-foreground"
                      )}
                    >
                      <RadioGroupItem value={value} className="sr-only" />
                      <Icon size={20} style={campaignType === value ? { color: "hsl(var(--gold))" } : undefined} className="text-muted-foreground" />
                      <span className="font-medium text-sm text-foreground">{label}</span>
                      <span className="text-xs text-muted-foreground">{desc}</span>
                    </label>
                  ))}
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-light">Description <span className="text-muted-foreground">(optional)</span></Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Internal notes about this campaign..."
                rows={2}
                className="rounded-none resize-none text-sm"
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button
                onClick={() => setStep(2)}
                disabled={!canNext1}
                className="rounded-none px-6 gap-1.5"
                style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}
              >
                Next <ChevronRight size={15} />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2 — Audience */}
      {step === 2 && (
        <Card className="rounded-2xl shadow-sm border border-border">
          <CardHeader className="pb-2">
            <h3 className="font-semibold text-base text-foreground">Select Audience</h3>
            <p className="text-sm text-muted-foreground">Choose which customers will receive this campaign</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <RadioGroup value={selectedSegment} onValueChange={(v) => { setSelectedSegment(v); setShowCustom(v === "custom"); }}>
              <div className="space-y-2">
                {FIXED_SEGMENTS.map((seg) => (
                  <label
                    key={seg.id}
                    className={cn(
                      "flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition-colors",
                      selectedSegment === seg.id
                        ? "border-[hsl(var(--gold))] bg-[hsl(var(--gold)/0.05)]"
                        : "border-border hover:border-muted-foreground"
                    )}
                  >
                    <RadioGroupItem value={seg.id} />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-foreground">{seg.label}</p>
                      <p className="text-xs text-muted-foreground">{seg.desc}</p>
                    </div>
                    {seg.count !== null && (
                      <Badge variant="outline" className="text-xs shrink-0">
                        {seg.count.toLocaleString()} customers
                      </Badge>
                    )}
                  </label>
                ))}
              </div>
            </RadioGroup>

            {/* Custom filter inputs */}
            {showCustom && (
              <div className="border border-dashed border-border rounded-xl p-4 space-y-3 bg-muted/20">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Custom Filter Rules</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-light">Min Orders</Label>
                    <Input value={customMinOrders} onChange={(e) => setCustomMinOrders(e.target.value)} type="number" placeholder="e.g. 2" className="rounded-none h-8 text-sm" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-light">Min Total Spent (₫)</Label>
                    <Input value={customMinSpent} onChange={(e) => setCustomMinSpent(e.target.value)} type="number" placeholder="e.g. 1000000" className="rounded-none h-8 text-sm" />
                  </div>
                  <div className="space-y-1 col-span-2">
                    <Label className="text-xs font-light">Registered After</Label>
                    <Input value={customRegAfter} onChange={(e) => setCustomRegAfter(e.target.value)} type="date" className="rounded-none h-8 text-sm" />
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewCount(Math.floor(Math.random() * 400) + 50)}
                  className="rounded-none h-7 text-xs gap-1.5"
                >
                  <Users size={12} /> Preview Count
                </Button>
                {previewCount !== null && (
                  <p className="text-xs font-medium text-amber-700">
                    ~{previewCount} customers match these filters
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <Button variant="outline" onClick={() => setStep(1)} className="rounded-none gap-1.5">
                <ChevronLeft size={15} /> Back
              </Button>
              <Button
                onClick={() => setStep(3)}
                className="rounded-none px-6 gap-1.5"
                style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}
              >
                Next <ChevronRight size={15} />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3 — Compose Content */}
      {step === 3 && (
        <Card className="rounded-2xl shadow-sm border border-border">
          <CardHeader className="pb-2">
            <h3 className="font-semibold text-base text-foreground">Compose Content</h3>
            <p className="text-sm text-muted-foreground">Write the message your customers will receive</p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-[1fr_2fr] gap-6 items-start">
              {/* Preview panel */}
              <div className="sticky top-0 space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Preview</p>
                <ContentPreview
                  type={campaignType}
                  content={{ subject, body: campaignType === "push" ? body : body, previewText, title: pushTitle, imageUrl: pushImageUrl }}
                />
              </div>

              {/* Form */}
              <div className="space-y-4">
                {campaignType === "email" && (
                  <>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-light">Subject Line <span className="text-destructive">*</span></Label>
                      <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Discover our Spring 2026 Collection ✨" className="rounded-none" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-light">Preview Text <span className="text-muted-foreground text-xs">(shows in email client)</span></Label>
                      <Input value={previewText} onChange={(e) => setPreviewText(e.target.value)} placeholder="Brief teaser text..." className="rounded-none" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-light">Email Body <span className="text-destructive">*</span></Label>
                      <Textarea
                        ref={bodyRef}
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        rows={8}
                        placeholder="Write your email content here..."
                        className="rounded-none resize-none text-sm"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Select value={insertVar} onValueChange={setInsertVar}>
                        <SelectTrigger className="rounded-none h-8 text-xs flex-1"><SelectValue placeholder="Insert variable..." /></SelectTrigger>
                        <SelectContent>
                          {["{{customerName}}", "{{orderCount}}", "{{lastOrderDate}}"].map((v) => (
                            <SelectItem key={v} value={v}>{v}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button variant="outline" size="sm" onClick={handleInsertVar} disabled={!insertVar} className="rounded-none h-8 text-xs shrink-0">
                        Insert
                      </Button>
                    </div>
                  </>
                )}

                {campaignType === "push" && (
                  <>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-light">Title <span className="text-destructive">*</span></Label>
                        <span className="text-xs text-muted-foreground">{pushTitle.length} / 50</span>
                      </div>
                      <Input value={pushTitle} onChange={(e) => setPushTitle(e.target.value.slice(0, 50))} placeholder="Push notification title" className="rounded-none" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-light">Body <span className="text-destructive">*</span></Label>
                        <span className="text-xs text-muted-foreground">{body.length} / 200</span>
                      </div>
                      <Textarea
                        value={body}
                        onChange={(e) => setBody(e.target.value.slice(0, 200))}
                        rows={4}
                        placeholder="Push notification body text..."
                        className="rounded-none resize-none text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-light">Image URL <span className="text-muted-foreground text-xs">(optional)</span></Label>
                      <Input value={pushImageUrl} onChange={(e) => setPushImageUrl(e.target.value)} placeholder="https://..." className="rounded-none" />
                    </div>
                  </>
                )}

                {campaignType === "sms" && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-light">Message <span className="text-destructive">*</span></Label>
                      <span className={cn("text-xs", body.length > 140 ? "text-amber-600" : "text-muted-foreground")}>
                        {body.length} / 160
                      </span>
                    </div>
                    <Textarea
                      value={body}
                      onChange={(e) => setBody(e.target.value.slice(0, 160))}
                      rows={5}
                      placeholder="Your SMS message text..."
                      className="rounded-none resize-none text-sm"
                    />
                    <p className="text-xs text-muted-foreground">
                      Estimated reach: <span className="font-medium text-foreground">~{(estReach ?? 0).toLocaleString()} customers</span>
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 mt-4 border-t border-border">
              <Button variant="outline" onClick={() => setStep(2)} className="rounded-none gap-1.5">
                <ChevronLeft size={15} /> Back
              </Button>
              <Button
                onClick={() => setStep(4)}
                disabled={!canNext3}
                className="rounded-none px-6 gap-1.5"
                style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}
              >
                Next <ChevronRight size={15} />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 4 — Schedule & Review */}
      {step === 4 && (
        <Card className="rounded-2xl shadow-sm border border-border">
          <CardHeader className="pb-2">
            <h3 className="font-semibold text-base text-foreground">Schedule & Review</h3>
            <p className="text-sm text-muted-foreground">Choose when to send and review your campaign</p>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-3">
              <Label className="text-sm font-light">When to Send</Label>
              <RadioGroup value={sendNow ? "now" : "later"} onValueChange={(v) => setSendNow(v === "now")}>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: "now", label: "Send Now", desc: "Immediately after confirmation" },
                    { value: "later", label: "Schedule for Later", desc: "Choose a specific date & time" },
                  ].map(({ value, label, desc }) => (
                    <label
                      key={value}
                      className={cn(
                        "flex items-start gap-3 p-3 border rounded-xl cursor-pointer transition-colors",
                        (sendNow ? "now" : "later") === value
                          ? "border-[hsl(var(--gold))] bg-[hsl(var(--gold)/0.05)]"
                          : "border-border hover:border-muted-foreground"
                      )}
                    >
                      <RadioGroupItem value={value} className="mt-0.5" />
                      <div>
                        <p className="font-medium text-sm text-foreground">{label}</p>
                        <p className="text-xs text-muted-foreground">{desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </RadioGroup>

              {!sendNow && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <Label className="text-xs font-light flex items-center gap-1"><Calendar size={12} /> Date</Label>
                    <Input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="rounded-none h-9 text-sm" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-light">Time</Label>
                    <Select value={scheduledTime} onValueChange={setScheduledTime}>
                      <SelectTrigger className="rounded-none h-9 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {timeOptions.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
            </div>

            <Separator />

            {/* Review summary */}
            <div className="bg-muted/30 border border-border rounded-xl p-4 space-y-2 text-sm">
              <p className="font-semibold text-foreground">Campaign Summary</p>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1.5">
                <div>
                  <span className="text-xs text-muted-foreground">Name</span>
                  <p className="font-medium truncate">{campaignName}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Type</span>
                  <p className="font-medium capitalize">{campaignType}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Audience</span>
                  <p className="font-medium">{FIXED_SEGMENTS.find(s => s.id === selectedSegment)?.label ?? "Custom"}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Est. Reach</span>
                  <p className="font-medium">{(estReach ?? 0).toLocaleString()} customers</p>
                </div>
              </div>
              {(subject || body) && (
                <div className="pt-1">
                  <span className="text-xs text-muted-foreground">Content preview</span>
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{subject ? `${subject} — ` : ""}{body}</p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <Button variant="outline" onClick={() => setStep(3)} className="rounded-none gap-1.5">
                <ChevronLeft size={15} /> Back
              </Button>
              <Button
                onClick={() => setSendAlertOpen(true)}
                className="rounded-none px-6 gap-1.5"
                style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}
              >
                <Download size={15} />
                {sendNow ? "Send Campaign" : "Schedule Campaign"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Send confirm AlertDialog */}
      <AlertDialog open={sendAlertOpen} onOpenChange={(o) => !o && setSendAlertOpen(false)}>
        <AlertDialogContent className="!rounded-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif font-light">
              {sendNow ? "Send this campaign?" : "Schedule this campaign?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will {sendNow ? "send" : "schedule"} <strong className="text-foreground">"{campaignName}"</strong> to approximately{" "}
              <strong className="text-foreground">{(estReach ?? 0).toLocaleString()} customers</strong>.
              {!sendNow && scheduledDate && ` Scheduled for ${scheduledDate} at ${scheduledTime}.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none font-light" disabled={loading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSend}
              disabled={loading}
              className="rounded-none gap-1.5"
              style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}
            >
              {loading ? (
                <><span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" /> Processing…</>
              ) : (
                <>{sendNow ? "Send Now" : "Confirm Schedule"}</>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ─── Segments Tab ──────────────────────────────────────────────────────────────

function SegmentsTab({ segments, setSegments }: { segments: CustomerSegment[]; setSegments: React.Dispatch<React.SetStateAction<CustomerSegment[]>> }) {
  const [createOpen, setCreateOpen] = useState(false);
  const [segName, setSegName] = useState("");
  const [segDesc, setSegDesc] = useState("");
  const [segMinOrders, setSegMinOrders] = useState("");
  const [segMinSpent, setSegMinSpent] = useState("");
  const [segRegAfter, setSegRegAfter] = useState("");
  const [segLastOrder, setSegLastOrder] = useState("any");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!segName.trim()) return;
    setSaving(true);
    await new Promise((r) => setTimeout(r, 800));
    const newSeg: CustomerSegment = {
      id: `seg-${Date.now()}`,
      name: segName,
      description: segDesc,
      customerCount: Math.floor(Math.random() * 500) + 20,
      campaignCount: 0,
      filters: {
        minOrders: segMinOrders ? parseInt(segMinOrders) : undefined,
        minSpent: segMinSpent ? parseInt(segMinSpent) : undefined,
        registeredAfter: segRegAfter || undefined,
        lastOrderWithin: segLastOrder !== "any" ? parseInt(segLastOrder) : undefined,
      },
    };
    setSegments((prev) => [newSeg, ...prev]);
    toast.success("Segment created successfully");
    setSaving(false);
    setCreateOpen(false);
    setSegName(""); setSegDesc(""); setSegMinOrders(""); setSegMinSpent(""); setSegRegAfter(""); setSegLastOrder("any");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-foreground">Customer Segments</h3>
          <p className="text-sm text-muted-foreground">{segments.length} segment{segments.length !== 1 ? "s" : ""} defined</p>
        </div>
        <Button
          onClick={() => setCreateOpen(true)}
          className="h-9 rounded-none gap-1.5 font-light"
          style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}
        >
          <Plus size={15} /> Create Segment
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {segments.map((seg) => (
          <Card key={seg.id} className="rounded-2xl shadow-sm border border-border hover:shadow-md transition-shadow">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-semibold text-foreground text-sm">{seg.name}</h4>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{seg.description}</p>
                </div>
                <Badge variant="outline" className="text-xs shrink-0" style={{ borderColor: "hsl(var(--gold))", color: "hsl(var(--gold))" }}>
                  {seg.customerCount.toLocaleString()}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Used in {seg.campaignCount} campaign{seg.campaignCount !== 1 ? "s" : ""}
              </p>
              <Separator />
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" className="rounded-none h-7 text-xs gap-1.5 text-muted-foreground hover:text-foreground">
                  <Users size={12} /> View Customers
                </Button>
                <Button variant="outline" size="sm" className="rounded-none h-7 text-xs ml-auto">
                  Edit
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Create Segment Dialog */}
      <Dialog open={createOpen} onOpenChange={(o) => !o && setCreateOpen(false)}>
        <DialogContent className="max-w-md !rounded-none">
          <DialogHeader>
            <DialogTitle className="font-serif font-light">Create Segment</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[70vh]">
            <div className="space-y-4 px-1 py-2">
              <div className="space-y-1.5">
                <Label className="text-sm font-light">Segment Name <span className="text-destructive">*</span></Label>
                <Input value={segName} onChange={(e) => setSegName(e.target.value)} placeholder="e.g. High-Value Repeat Buyers" className="rounded-none" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-light">Description</Label>
                <Textarea value={segDesc} onChange={(e) => setSegDesc(e.target.value)} rows={2} placeholder="Describe who belongs in this segment..." className="rounded-none resize-none text-sm" />
              </div>
              <Separator />
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Filter Rules</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-sm font-light">Min Orders</Label>
                  <Input value={segMinOrders} onChange={(e) => setSegMinOrders(e.target.value)} type="number" placeholder="e.g. 2" className="rounded-none h-9 text-sm" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-light">Min Spent (₫)</Label>
                  <Input value={segMinSpent} onChange={(e) => setSegMinSpent(e.target.value)} type="number" placeholder="e.g. 1000000" className="rounded-none h-9 text-sm" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-light">Registered After</Label>
                <Input value={segRegAfter} onChange={(e) => setSegRegAfter(e.target.value)} type="date" className="rounded-none h-9 text-sm" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-light">Last Order Within</Label>
                <Select value={segLastOrder} onValueChange={setSegLastOrder}>
                  <SelectTrigger className="rounded-none h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Any time</SelectItem>
                    <SelectItem value="30">30 days</SelectItem>
                    <SelectItem value="60">60 days</SelectItem>
                    <SelectItem value="90">90 days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </ScrollArea>
          <DialogFooter className="pt-2">
            <Button variant="ghost" onClick={() => setCreateOpen(false)} className="rounded-none font-light" disabled={saving}>Cancel</Button>
            <Button
              onClick={handleSave}
              disabled={!segName.trim() || saving}
              className="rounded-none gap-1.5"
              style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}
            >
              {saving ? <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" /> : null}
              Save Segment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function AdminMarketing() {
  const [activeTab, setActiveTab] = useState("campaigns");
  const [campaigns, setCampaigns] = useState<Campaign[]>(MOCK_CAMPAIGNS);
  const [segments, setSegments] = useState<CustomerSegment[]>(MOCK_SEGMENTS);

  return (
    <div className="space-y-5">
      {/* Page heading */}
      <div className="flex items-center gap-2.5">
        <Megaphone size={22} className="shrink-0" style={{ color: "hsl(var(--gold))" }} />
        <h2 className="font-bold text-xl text-foreground">Marketing</h2>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-5">
        <TabsList className="rounded-none h-9 bg-transparent border-b border-border w-full justify-start gap-0 p-0">
          {[
            { value: "campaigns", label: "Campaigns", count: campaigns.length },
            { value: "create", label: "Create Campaign" },
            { value: "segments", label: "Segments", count: segments.length },
          ].map(({ value, label, count }) => (
            <TabsTrigger
              key={value}
              value={value}
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[hsl(var(--gold))] data-[state=active]:bg-transparent px-5 h-9 text-sm gap-2"
            >
              {label}
              {count !== undefined && (
                <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">
                  {count}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="campaigns">
          <CampaignsTab campaigns={campaigns} setCampaigns={setCampaigns} onCreateClick={() => setActiveTab("create")} />
        </TabsContent>

        <TabsContent value="create">
          <CreateCampaignTab onSuccess={() => setActiveTab("campaigns")} segments={segments} />
        </TabsContent>

        <TabsContent value="segments">
          <SegmentsTab segments={segments} setSegments={setSegments} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
