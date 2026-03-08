import { useState, useMemo, useRef } from "react";
import {
  GripVertical, Plus, Pencil, Trash2, Search, X, ImageIcon,
  CalendarIcon, Loader2, MoreHorizontal, ChevronDown, ChevronUp, Eye
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

/* ─────────────────────────── Types ─────────────────────────── */

interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  desktopImageUrl: string;
  mobileImageUrl?: string;
  linkUrl?: string;
  buttonLabel?: string;
  displayOrder: number;
  isActive: boolean;
  startDate?: string;
  endDate?: string;
}

interface FeaturedSection {
  sectionId: "featured" | "new_arrivals" | "best_sellers";
  label: string;
  maxCount: number;
  productIds: string[];
}

interface MockProduct {
  id: string;
  name: string;
  sku: string;
  category: string;
  thumbnailUrl: string;
}

interface Announcement {
  message: string;
  bgColor: string;
  textColor: "white" | "black";
  isActive: boolean;
}

/* ─────────────────────────── Mock data ─────────────────────────── */

const MOCK_BANNERS: Banner[] = [
  {
    id: "b1", title: "Summer Collection 2025", subtitle: "Radiant pieces for the season",
    desktopImageUrl: "/hero-image.png", mobileImageUrl: "",
    linkUrl: "/category/rings", buttonLabel: "Shop Now",
    displayOrder: 1, isActive: true, startDate: "2025-06-01", endDate: "2025-08-31",
  },
  {
    id: "b2", title: "New Arrivals", subtitle: "Discover our latest designs",
    desktopImageUrl: "/earrings-collection.png", mobileImageUrl: "",
    linkUrl: "/category/earrings", buttonLabel: "Explore",
    displayOrder: 2, isActive: true,
  },
  {
    id: "b3", title: "Limited Edition Arcus", subtitle: "Handcrafted in 18k gold",
    desktopImageUrl: "/arcus-bracelet.png", mobileImageUrl: "",
    linkUrl: "/product/arcus-bracelet", buttonLabel: "View Collection",
    displayOrder: 3, isActive: false,
  },
  {
    id: "b4", title: "Free Shipping Promotion", subtitle: "On all orders over ₫500,000",
    desktopImageUrl: "/span-bracelet.png", mobileImageUrl: "",
    linkUrl: "/category/bracelets", buttonLabel: "Shop Bracelets",
    displayOrder: 4, isActive: true,
  },
];

const MOCK_PRODUCTS: MockProduct[] = [
  { id: "p1",  name: "Arcus Bracelet",         sku: "ARB-001", category: "Bracelets", thumbnailUrl: "/arcus-bracelet.png" },
  { id: "p2",  name: "Span Bracelet",           sku: "SPB-002", category: "Bracelets", thumbnailUrl: "/span-bracelet.png" },
  { id: "p3",  name: "Organic Drop Earrings",   sku: "ODE-003", category: "Earrings",  thumbnailUrl: "/earrings-collection.png" },
  { id: "p4",  name: "Eclipse Ring",            sku: "ECR-004", category: "Rings",     thumbnailUrl: "/rings-collection.png" },
  { id: "p5",  name: "Circular Pendant",        sku: "CIP-005", category: "Necklaces", thumbnailUrl: "/placeholder.svg" },
  { id: "p6",  name: "Halo Solitaire Ring",     sku: "HSR-006", category: "Rings",     thumbnailUrl: "/rings-collection.png" },
  { id: "p7",  name: "Link Bracelet",           sku: "LKB-007", category: "Bracelets", thumbnailUrl: "/placeholder.svg" },
  { id: "p8",  name: "Shadowline Earrings",     sku: "SHE-008", category: "Earrings",  thumbnailUrl: "/earrings-collection.png" },
  { id: "p9",  name: "Lintel Necklace",         sku: "LTN-009", category: "Necklaces", thumbnailUrl: "/placeholder.svg" },
  { id: "p10", name: "Pantheon Ring",           sku: "PTR-010", category: "Rings",     thumbnailUrl: "/rings-collection.png" },
  { id: "p11", name: "Oblique Pendant",         sku: "OBP-011", category: "Necklaces", thumbnailUrl: "/placeholder.svg" },
  { id: "p12", name: "Circular Statement Ring", sku: "CSR-012", category: "Rings",     thumbnailUrl: "/rings-collection.png" },
];

const INITIAL_SECTIONS: FeaturedSection[] = [
  { sectionId: "featured",     label: "Homepage Featured",  maxCount: 8,  productIds: ["p1","p3","p4","p6","p8"] },
  { sectionId: "new_arrivals", label: "New Arrivals",       maxCount: 12, productIds: ["p2","p5","p7"] },
  { sectionId: "best_sellers", label: "Best Sellers",       maxCount: 12, productIds: ["p4","p6","p10","p12"] },
];

const MOCK_ANNOUNCEMENT: Announcement = {
  message: "Free shipping on orders over ₫500,000 — Limited time offer",
  bgColor: "#C9A96E",
  textColor: "white",
  isActive: true,
};

const BG_PRESETS = [
  { label: "Gold",  value: "#C9A96E" },
  { label: "Black", value: "#1A1A1A" },
  { label: "Green", value: "#16a34a" },
  { label: "Red",   value: "#dc2626" },
  { label: "Blue",  value: "#2563eb" },
];

/* ─────────────────────────── Helpers ─────────────────────────── */

const emptyBannerForm = (): Omit<Banner, "id"> => ({
  title: "", subtitle: "", desktopImageUrl: "", mobileImageUrl: "",
  linkUrl: "", buttonLabel: "Shop Now", displayOrder: 1,
  isActive: true, startDate: "", endDate: "",
});

/* ─────────────────────────── ImageDropZone ─────────────────────────── */

interface ImageDropZoneProps {
  value: string;
  onChange: (val: string) => void;
  hint: string;
  previewHeight?: string;
}

function ImageDropZone({ value, onChange, hint, previewHeight = "h-32" }: ImageDropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-2">
      {value ? (
        <div className="relative group">
          <img src={value} alt="preview" className={cn("w-full object-cover rounded-md border", previewHeight)} />
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute top-1 right-1 w-6 h-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <X size={12} />
          </button>
        </div>
      ) : (
        <div
          onClick={() => inputRef.current?.focus()}
          className="border-2 border-dashed border-border rounded-md flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-[hsl(var(--gold))] transition-colors p-6"
        >
          <ImageIcon className="text-muted-foreground" size={24} />
          <span className="text-xs text-muted-foreground">{hint}</span>
        </div>
      )}
      <Input
        ref={inputRef}
        placeholder="Paste image URL..."
        value={value}
        onChange={e => onChange(e.target.value)}
        className="text-xs"
      />
    </div>
  );
}

/* ─────────────────────────── DatePickerButton ─────────────────────────── */

function DatePickerButton({ value, onChange, placeholder }: { value?: string; onChange: (v: string) => void; placeholder: string }) {
  const [open, setOpen] = useState(false);
  const selected = value ? new Date(value) : undefined;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="w-full justify-start text-left font-normal">
          <CalendarIcon size={14} className="mr-2 text-muted-foreground" />
          {selected ? format(selected, "dd MMM yyyy") : <span className="text-muted-foreground">{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={d => { onChange(d ? format(d, "yyyy-MM-dd") : ""); setOpen(false); }}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}

/* ══════════════════════════════════════════════════════════════ */
/*                       MAIN COMPONENT                          */
/* ══════════════════════════════════════════════════════════════ */

export default function AdminContent() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"banners" | "featured" | "announcements">("banners");

  /* ── Banners state ── */
  const [banners, setBanners] = useState<Banner[]>(MOCK_BANNERS);
  const [bannerDialog, setBannerDialog] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [deleteBannerTarget, setDeleteBannerTarget] = useState<Banner | null>(null);
  const [bannerSaving, setBannerSaving] = useState(false);

  const [fTitle, setFTitle]               = useState("");
  const [fSubtitle, setFSubtitle]         = useState("");
  const [fDesktopImg, setFDesktopImg]     = useState("");
  const [fMobileImg, setFMobileImg]       = useState("");
  const [fLink, setFLink]                 = useState("");
  const [fBtnLabel, setFBtnLabel]         = useState("Shop Now");
  const [fOrder, setFOrder]               = useState(1);
  const [fIsActive, setFIsActive]         = useState(true);
  const [fStartDate, setFStartDate]       = useState("");
  const [fEndDate, setFEndDate]           = useState("");

  /* ── Featured state ── */
  const [sections, setSections]             = useState<FeaturedSection[]>(INITIAL_SECTIONS);
  const [productSearch, setProductSearch]   = useState<Record<string, string>>({});
  const [featuredSaving, setFeaturedSaving] = useState<string | null>(null);

  /* ── Announcement state ── */
  const [announcement, setAnnouncement]       = useState<Announcement>(MOCK_ANNOUNCEMENT);
  const [announcementSaving, setAnnouncementSaving] = useState(false);

  /* ────────────── Banner helpers ────────────── */

  function openAddBanner() {
    const d = emptyBannerForm();
    setFTitle(d.title); setFSubtitle(d.subtitle ?? "");
    setFDesktopImg(d.desktopImageUrl); setFMobileImg(d.mobileImageUrl ?? "");
    setFLink(d.linkUrl ?? ""); setFBtnLabel(d.buttonLabel ?? "Shop Now");
    setFOrder(banners.length + 1); setFIsActive(d.isActive);
    setFStartDate(d.startDate ?? ""); setFEndDate(d.endDate ?? "");
    setEditingBanner(null);
    setBannerDialog(true);
  }

  function openEditBanner(b: Banner) {
    setFTitle(b.title); setFSubtitle(b.subtitle ?? "");
    setFDesktopImg(b.desktopImageUrl); setFMobileImg(b.mobileImageUrl ?? "");
    setFLink(b.linkUrl ?? ""); setFBtnLabel(b.buttonLabel ?? "Shop Now");
    setFOrder(b.displayOrder); setFIsActive(b.isActive);
    setFStartDate(b.startDate ?? ""); setFEndDate(b.endDate ?? "");
    setEditingBanner(b);
    setBannerDialog(true);
  }

  function saveBanner() {
    if (!fTitle.trim()) { toast({ title: "Title is required", variant: "destructive" }); return; }
    setBannerSaving(true);
    setTimeout(() => {
      const payload: Banner = {
        id: editingBanner?.id ?? `b${Date.now()}`,
        title: fTitle, subtitle: fSubtitle,
        desktopImageUrl: fDesktopImg, mobileImageUrl: fMobileImg,
        linkUrl: fLink, buttonLabel: fBtnLabel,
        displayOrder: fOrder, isActive: fIsActive,
        startDate: fStartDate, endDate: fEndDate,
      };
      setBanners(prev =>
        editingBanner
          ? prev.map(b => b.id === editingBanner.id ? payload : b)
          : [...prev, payload]
      );
      setBannerSaving(false);
      setBannerDialog(false);
      toast({ title: editingBanner ? "Banner updated" : "Banner added", description: payload.title });
    }, 500);
  }

  function deleteBanner() {
    if (!deleteBannerTarget) return;
    setBanners(prev => prev.filter(b => b.id !== deleteBannerTarget.id));
    setDeleteBannerTarget(null);
    toast({ title: "Banner deleted" });
  }

  function toggleBannerActive(id: string) {
    setBanners(prev => prev.map(b => b.id === id ? { ...b, isActive: !b.isActive } : b));
  }

  function updateBannerOrder(id: string, order: number) {
    setBanners(prev => prev.map(b => b.id === id ? { ...b, displayOrder: order } : b));
  }

  /* ────────────── Featured helpers ────────────── */

  function addProductToSection(sectionId: string, productId: string) {
    const sec = sections.find(s => s.sectionId === sectionId);
    if (!sec) return;
    if (sec.productIds.length >= sec.maxCount) {
      toast({ title: `Maximum ${sec.maxCount} products reached`, variant: "destructive" });
      return;
    }
    setSections(prev => prev.map(s =>
      s.sectionId === sectionId ? { ...s, productIds: [...s.productIds, productId] } : s
    ));
    setProductSearch(prev => ({ ...prev, [sectionId]: "" }));
  }

  function removeProductFromSection(sectionId: string, productId: string) {
    setSections(prev => prev.map(s =>
      s.sectionId === sectionId ? { ...s, productIds: s.productIds.filter(id => id !== productId) } : s
    ));
  }

  function saveFeaturedSection(sectionId: string) {
    setFeaturedSaving(sectionId);
    setTimeout(() => {
      setFeaturedSaving(null);
      toast({ title: "Featured products saved", description: sections.find(s => s.sectionId === sectionId)?.label });
    }, 500);
  }

  function saveAnnouncement() {
    setAnnouncementSaving(true);
    setTimeout(() => {
      setAnnouncementSaving(false);
      toast({ title: "Announcement saved" });
    }, 500);
  }

  /* ─────────────────────── TAB NAV ─────────────────────── */

  const tabs = [
    { id: "banners",       label: "Banners & Sliders" },
    { id: "featured",      label: "Featured Products" },
    { id: "announcements", label: "Announcements" },
  ] as const;

  /* ══════════════════════════════════════════════════════ */
  /*                         RENDER                        */
  /* ══════════════════════════════════════════════════════ */

  return (
    <div className="p-6 space-y-6">

      {/* Page header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Content Management</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage homepage banners, featured products, and announcement bars.
        </p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 border-b border-border">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px",
              activeTab === tab.id
                ? "border-[hsl(var(--gold))] text-[hsl(var(--gold))]"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ══════════ TAB 1: BANNERS ══════════ */}
      {activeTab === "banners" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">Homepage Banners</h2>
              <Badge variant="secondary">{banners.length}</Badge>
            </div>
            <Button
              onClick={openAddBanner}
              className="bg-[hsl(var(--gold))] hover:bg-[hsl(var(--gold))]/90 text-[hsl(var(--gold-foreground))]"
            >
              <Plus size={16} /> Add Banner
            </Button>
          </div>

          <div className="space-y-3">
            {banners
              .sort((a, b) => a.displayOrder - b.displayOrder)
              .map(banner => (
                <div key={banner.id} className="flex items-center gap-4 p-4 border border-border rounded-lg bg-card hover:bg-accent/30 transition-colors">
                  {/* Drag handle */}
                  <GripVertical size={18} className="text-muted-foreground cursor-grab shrink-0" />

                  {/* Thumbnail */}
                  <img
                    src={banner.desktopImageUrl || "/placeholder.svg"}
                    alt={banner.title}
                    className="w-[120px] h-[60px] object-cover rounded-md border shrink-0"
                  />

                  {/* Text info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{banner.title}</p>
                    {banner.subtitle && <p className="text-xs text-muted-foreground truncate">{banner.subtitle}</p>}
                    {banner.linkUrl && <p className="text-xs text-muted-foreground truncate mt-0.5">🔗 {banner.linkUrl}</p>}
                  </div>

                  {/* Display order */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-xs text-muted-foreground">Order</span>
                    <Input
                      type="number"
                      value={banner.displayOrder}
                      onChange={e => updateBannerOrder(banner.id, Number(e.target.value))}
                      className="w-16 h-8 text-xs text-center"
                      min={1}
                    />
                  </div>

                  {/* Active toggle */}
                  <Switch
                    checked={banner.isActive}
                    onCheckedChange={() => toggleBannerActive(banner.id)}
                    className="shrink-0"
                  />

                  {/* Actions */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                        <MoreHorizontal size={16} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEditBanner(banner)}>
                        <Pencil size={14} className="mr-2" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => setDeleteBannerTarget(banner)}
                      >
                        <Trash2 size={14} className="mr-2" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ══════════ TAB 2: FEATURED PRODUCTS ══════════ */}
      {activeTab === "featured" && (
        <div className="space-y-6">
          {sections.map(section => (
            <FeaturedSectionCard
              key={section.sectionId}
              section={section}
              allProducts={MOCK_PRODUCTS}
              search={productSearch[section.sectionId] ?? ""}
              onSearchChange={val => setProductSearch(prev => ({ ...prev, [section.sectionId]: val }))}
              onAdd={productId => addProductToSection(section.sectionId, productId)}
              onRemove={productId => removeProductFromSection(section.sectionId, productId)}
              onSave={() => saveFeaturedSection(section.sectionId)}
              saving={featuredSaving === section.sectionId}
            />
          ))}
        </div>
      )}

      {/* ══════════ TAB 3: ANNOUNCEMENTS ══════════ */}
      {activeTab === "announcements" && (
        <div className="max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Announcement Bar</CardTitle>
              <p className="text-sm text-muted-foreground">Controls the top strip displayed across the storefront.</p>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Live preview */}
              <div
                className="rounded-md px-4 py-2.5 text-sm font-medium text-center transition-all"
                style={{ backgroundColor: announcement.bgColor, color: announcement.textColor }}
              >
                {announcement.message || "Your announcement message will appear here"}
              </div>

              {/* Message */}
              <div className="space-y-1.5">
                <Label>Message</Label>
                <Input
                  placeholder="e.g. Free shipping on orders over ₫500,000"
                  value={announcement.message}
                  onChange={e => setAnnouncement(prev => ({ ...prev, message: e.target.value }))}
                />
              </div>

              {/* Background color */}
              <div className="space-y-2">
                <Label>Background Color</Label>
                <div className="flex gap-2">
                  {BG_PRESETS.map(preset => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setAnnouncement(prev => ({ ...prev, bgColor: preset.value }))}
                      className={cn(
                        "w-8 h-8 rounded-full border-2 transition-all",
                        announcement.bgColor === preset.value
                          ? "border-foreground scale-110 shadow-md"
                          : "border-transparent hover:scale-105"
                      )}
                      style={{ backgroundColor: preset.value }}
                      title={preset.label}
                    />
                  ))}
                </div>
              </div>

              {/* Text color */}
              <div className="space-y-2">
                <Label>Text Color</Label>
                <div className="flex gap-2">
                  {(["white", "black"] as const).map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAnnouncement(prev => ({ ...prev, textColor: c }))}
                      className={cn(
                        "flex items-center gap-2 px-3 py-1.5 rounded-md border text-sm font-medium transition-all",
                        announcement.textColor === c
                          ? "border-[hsl(var(--gold))] bg-[hsl(var(--gold))]/10 text-[hsl(var(--gold))]"
                          : "border-border text-muted-foreground hover:border-foreground"
                      )}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-border"
                        style={{ backgroundColor: c }}
                      />
                      {c.charAt(0).toUpperCase() + c.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Show/hide switch */}
              <div className="flex items-center gap-3 pt-1">
                <Switch
                  id="ann-active"
                  checked={announcement.isActive}
                  onCheckedChange={v => setAnnouncement(prev => ({ ...prev, isActive: v }))}
                />
                <Label htmlFor="ann-active" className="cursor-pointer">
                  Display announcement bar on storefront
                </Label>
              </div>

              {/* Save */}
              <Button
                onClick={saveAnnouncement}
                disabled={announcementSaving}
                className="bg-[hsl(var(--gold))] hover:bg-[hsl(var(--gold))]/90 text-[hsl(var(--gold-foreground))]"
              >
                {announcementSaving ? <><Loader2 size={14} className="animate-spin mr-1" /> Saving…</> : "Save Changes"}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ══════════ ADD/EDIT BANNER DIALOG ══════════ */}
      <Dialog open={bannerDialog} onOpenChange={open => { if (!bannerSaving) setBannerDialog(open); }}>
        <DialogContent className="max-w-[580px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingBanner ? "Edit Banner" : "Add Banner"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Title */}
            <div className="space-y-1.5">
              <Label>Banner Title <span className="text-destructive">*</span></Label>
              <Input value={fTitle} onChange={e => setFTitle(e.target.value)} placeholder="e.g. Summer Collection 2025" />
            </div>

            {/* Subtitle */}
            <div className="space-y-1.5">
              <Label>Subtitle <span className="text-muted-foreground text-xs">(optional)</span></Label>
              <Input value={fSubtitle} onChange={e => setFSubtitle(e.target.value)} placeholder="e.g. Radiant pieces for the season" />
            </div>

            {/* Desktop image */}
            <div className="space-y-1.5">
              <Label>Desktop Image <span className="text-xs text-muted-foreground">— 16:5 ratio recommended</span></Label>
              <ImageDropZone value={fDesktopImg} onChange={setFDesktopImg} hint="Click to add image or paste URL below" previewHeight="h-32" />
            </div>

            {/* Mobile image */}
            <div className="space-y-1.5">
              <Label>Mobile Image <span className="text-xs text-muted-foreground">— 4:3 ratio recommended (optional)</span></Label>
              <ImageDropZone value={fMobileImg} onChange={setFMobileImg} hint="Click to add image or paste URL below" previewHeight="h-24" />
            </div>

            {/* Link URL + Button label */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Link URL <span className="text-muted-foreground text-xs">(optional)</span></Label>
                <Input value={fLink} onChange={e => setFLink(e.target.value)} placeholder="/category/rings" />
              </div>
              <div className="space-y-1.5">
                <Label>Button Label</Label>
                <Input value={fBtnLabel} onChange={e => setFBtnLabel(e.target.value)} placeholder="Shop Now" />
              </div>
            </div>

            {/* Display order + Active */}
            <div className="grid grid-cols-2 gap-3 items-end">
              <div className="space-y-1.5">
                <Label>Display Order</Label>
                <Input type="number" min={1} value={fOrder} onChange={e => setFOrder(Number(e.target.value))} />
              </div>
              <div className="flex items-center gap-2 pb-0.5">
                <Switch id="f-active" checked={fIsActive} onCheckedChange={setFIsActive} />
                <Label htmlFor="f-active" className="cursor-pointer">Active</Label>
              </div>
            </div>

            {/* Date range */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Start Date <span className="text-muted-foreground text-xs">(optional)</span></Label>
                <DatePickerButton value={fStartDate} onChange={setFStartDate} placeholder="Pick a start date" />
              </div>
              <div className="space-y-1.5">
                <Label>End Date <span className="text-muted-foreground text-xs">(optional)</span></Label>
                <DatePickerButton value={fEndDate} onChange={setFEndDate} placeholder="Pick an end date" />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setBannerDialog(false)} disabled={bannerSaving}>Cancel</Button>
            <Button
              onClick={saveBanner}
              disabled={bannerSaving}
              className="bg-[hsl(var(--gold))] hover:bg-[hsl(var(--gold))]/90 text-[hsl(var(--gold-foreground))]"
            >
              {bannerSaving ? <><Loader2 size={14} className="animate-spin mr-1" /> Saving…</> : "Save Banner"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ══════════ DELETE BANNER ALERT ══════════ */}
      <AlertDialog open={!!deleteBannerTarget} onOpenChange={open => !open && setDeleteBannerTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Banner?</AlertDialogTitle>
            <AlertDialogDescription>
              This banner will be permanently removed from the homepage.
              <span className="block mt-1 font-medium text-foreground">"{deleteBannerTarget?.title}"</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteBanner}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════ */
/*              FEATURED SECTION CARD (extracted)                */
/* ══════════════════════════════════════════════════════════════ */

interface FeaturedSectionCardProps {
  section: FeaturedSection;
  allProducts: MockProduct[];
  search: string;
  onSearchChange: (v: string) => void;
  onAdd: (productId: string) => void;
  onRemove: (productId: string) => void;
  onSave: () => void;
  saving: boolean;
}

function FeaturedSectionCard({
  section, allProducts, search, onSearchChange, onAdd, onRemove, onSave, saving
}: FeaturedSectionCardProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return [];
    return allProducts.filter(
      p => !section.productIds.includes(p.id) &&
        (p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
    );
  }, [search, allProducts, section.productIds]);

  const selectedProducts = allProducts.filter(p => section.productIds.includes(p.id));

  // Empty placeholder slots to fill the grid
  const placeholderCount = Math.max(0, Math.min(4, section.maxCount) - selectedProducts.length);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">{section.label} Section</CardTitle>
          <Badge
            variant="secondary"
            className={cn(
              section.productIds.length >= section.maxCount && "bg-destructive/10 text-destructive"
            )}
          >
            {section.productIds.length} / {section.maxCount} products selected
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search row */}
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search product by name or SKU…"
            value={search}
            onChange={e => { onSearchChange(e.target.value); setDropdownOpen(!!e.target.value); }}
            onFocus={() => search && setDropdownOpen(true)}
            onBlur={() => setTimeout(() => setDropdownOpen(false), 150)}
          />
          {dropdownOpen && filteredProducts.length > 0 && (
            <div className="absolute z-20 mt-1 w-full bg-popover border border-border rounded-md shadow-lg max-h-48 overflow-y-auto">
              {filteredProducts.map(p => (
                <div key={p.id} className="flex items-center gap-3 px-3 py-2 hover:bg-accent cursor-pointer" onMouseDown={() => { onAdd(p.id); setDropdownOpen(false); }}>
                  <img src={p.thumbnailUrl} alt={p.name} className="w-8 h-8 rounded object-cover border shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.sku}</p>
                  </div>
                  <Button size="sm" variant="outline" className="h-7 text-xs shrink-0">Add</Button>
                </div>
              ))}
            </div>
          )}
          {dropdownOpen && search && filteredProducts.length === 0 && (
            <div className="absolute z-20 mt-1 w-full bg-popover border border-border rounded-md shadow-lg px-3 py-4 text-center text-sm text-muted-foreground">
              No products found
            </div>
          )}
        </div>

        {/* Selected grid */}
        {selectedProducts.length > 0 || placeholderCount > 0 ? (
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
            {selectedProducts.map(p => (
              <div key={p.id} className="relative group">
                <img src={p.thumbnailUrl} alt={p.name} className="w-full aspect-square object-cover rounded-lg border" />
                <button
                  onClick={() => onRemove(p.id)}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                >
                  <X size={10} />
                </button>
                <p className="text-xs text-muted-foreground mt-1 truncate leading-tight">{p.name}</p>
              </div>
            ))}
            {Array.from({ length: placeholderCount }).map((_, i) => (
              <div key={`ph-${i}`} className="aspect-square border-2 border-dashed border-border rounded-lg flex items-center justify-center">
                <Plus size={16} className="text-muted-foreground/40" />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground py-4 text-center">No products selected yet. Search above to add some.</p>
        )}

        {/* Save */}
        <div className="flex justify-end">
          <Button
            onClick={onSave}
            disabled={saving}
            className="bg-[hsl(var(--gold))] hover:bg-[hsl(var(--gold))]/90 text-[hsl(var(--gold-foreground))]"
          >
            {saving ? <><Loader2 size={14} className="animate-spin mr-1" /> Saving…</> : "Save Section"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
