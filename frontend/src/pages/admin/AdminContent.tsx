import { useState, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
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
import { Skeleton } from "@/components/ui/skeleton";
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
// Migrated from useToast to Sonner for consistent toast notifications
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import type { Banner } from "@/services/adminService";
import {
  useAdminBanners,
  useCreateBanner,
  useUpdateBanner,
  useDeleteBanner,
  useAdminProducts,
} from "@/hooks/useAdminQueries";

/* ─────────────────────────── Types ─────────────────────────── */

interface FeaturedSection {
  sectionId: "featured" | "new_arrivals" | "best_sellers";
  label: string;
  maxCount: number;
  productIds: string[];
}

interface Announcement {
  message: string;
  bgColor: string;
  textColor: "white" | "black";
  isActive: boolean;
}

/* ─────────────────────────── Client-side constants ─────────────────────────── */

const INITIAL_ANNOUNCEMENT: Announcement = {
  message: "",
  bgColor: "#C9A96E",
  textColor: "white",
  isActive: true,
};

const BG_PRESET_VALUES = [
  { key: "colorGold",  value: "#C9A96E" },
  { key: "colorBlack", value: "#1A1A1A" },
  { key: "colorGreen", value: "#16a34a" },
  { key: "colorRed",   value: "#dc2626" },
  { key: "colorBlue",  value: "#2563eb" },
];

/* ─────────────────────────── Helpers ─────────────────────────── */

const emptyBannerForm = (): Omit<Banner, "id"> => ({
  title: "", subtitle: "", imageUrl: "",
  linkUrl: "", displayOrder: 1,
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
  const { t } = useTranslation("admin");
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
          className="border-2 border-dashed border-border rounded-md flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-[hsl(var(--brand))] transition-colors p-6"
        >
          <ImageIcon className="text-muted-foreground" size={24} />
          <span className="text-xs text-muted-foreground">{hint}</span>
        </div>
      )}
      <Input
        ref={inputRef}
        placeholder={t("content.imageUrlPlaceholder")}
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

/* ─────────────────────────── BannerRowSkeleton ─────────────────────────── */

function BannerRowSkeleton() {
  return (
    <div className="flex items-center gap-4 p-4 border border-border rounded-lg bg-card">
      <Skeleton className="w-[18px] h-[18px] shrink-0" />
      <Skeleton className="w-[120px] h-[60px] rounded-md shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-3 w-32" />
      </div>
      <Skeleton className="w-16 h-8" />
      <Skeleton className="w-9 h-5 rounded-full" />
      <Skeleton className="w-8 h-8" />
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════ */
/*                       MAIN COMPONENT                          */
/* ══════════════════════════════════════════════════════════════ */

export default function AdminContent() {
  const { t } = useTranslation("admin");

  const INITIAL_SECTIONS: FeaturedSection[] = useMemo(() => [
    { sectionId: "featured",      label: t("content.homeFeatured"),  maxCount: 8,  productIds: [] },
    { sectionId: "new_arrivals",  label: t("content.newArrivals"),   maxCount: 8,  productIds: [] },
    { sectionId: "best_sellers",  label: t("content.bestSellers"),   maxCount: 8,  productIds: [] },
  ], [t]);

  const [activeTab, setActiveTab] = useState<"banners" | "featured" | "announcements">("banners");

  /* ── Banner API hooks ── */
  const { data: banners = [], isLoading: bannersLoading } = useAdminBanners();
  const createBannerMut = useCreateBanner();
  const updateBannerMut = useUpdateBanner();
  const deleteBannerMut = useDeleteBanner();

  /* ── Products API hook (for featured picker) ── */
  const { data: productsData, isLoading: productsLoading } = useAdminProducts({ limit: 50 });
  const allProducts = useMemo(() => {
    const items = productsData?.data ?? [];
    return items.map(p => ({
      id: p.id,
      name: p.name,
      sku: p.slug,
      category: p.category?.name ?? "",
      thumbnailUrl: p.images?.[0]?.url ?? "/placeholder.svg",
    }));
  }, [productsData]);

  /* ── Banner dialog state ── */
  const [bannerDialog, setBannerDialog] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);

  const [fTitle, setFTitle]               = useState("");
  const [fSubtitle, setFSubtitle]         = useState("");
  const [fImageUrl, setFImageUrl]         = useState("");
  const [fLink, setFLink]                 = useState("");
  const [fOrder, setFOrder]               = useState(1);
  const [fIsActive, setFIsActive]         = useState(true);
  const [fStartDate, setFStartDate]       = useState("");
  const [fEndDate, setFEndDate]           = useState("");

  /* ── Featured state ── */
  const [sections, setSections]             = useState<FeaturedSection[]>(INITIAL_SECTIONS);
  const [productSearch, setProductSearch]   = useState<Record<string, string>>({});
  const [featuredSaving, setFeaturedSaving] = useState<string | null>(null);

  /* ── Announcement state ── */
  const [announcement, setAnnouncement]       = useState<Announcement>({ ...INITIAL_ANNOUNCEMENT, message: t("content.defaultAnnouncement") });
  const [announcementSaving, setAnnouncementSaving] = useState(false);

  /* ── Delete confirm state ── */
  const [deleteBannerTarget, setDeleteBannerTarget] = useState<Banner | null>(null);

  const bannerSaving = createBannerMut.isPending || updateBannerMut.isPending;

  /* ────────────── Banner helpers ────────────── */

  function openAddBanner() {
    const d = emptyBannerForm();
    setFTitle(d.title); setFSubtitle(d.subtitle ?? "");
    setFImageUrl(d.imageUrl);
    setFLink(d.linkUrl ?? "");
    setFOrder(banners.length + 1); setFIsActive(d.isActive);
    setFStartDate(d.startDate ?? ""); setFEndDate(d.endDate ?? "");
    setEditingBanner(null);
    setBannerDialog(true);
  }

  function openEditBanner(b: Banner) {
    setFTitle(b.title); setFSubtitle(b.subtitle ?? "");
    setFImageUrl(b.imageUrl);
    setFLink(b.linkUrl ?? "");
    setFOrder(b.displayOrder); setFIsActive(b.isActive);
    setFStartDate(b.startDate ?? ""); setFEndDate(b.endDate ?? "");
    setEditingBanner(b);
    setBannerDialog(true);
  }

  function saveBanner() {
    if (!fTitle.trim()) { toast.error(t("content.titleRequired")); return; }
    const payload: Omit<Banner, "id"> = {
      title: fTitle, subtitle: fSubtitle,
      imageUrl: fImageUrl,
      linkUrl: fLink,
      displayOrder: fOrder, isActive: fIsActive,
      startDate: fStartDate || undefined, endDate: fEndDate || undefined,
    };

    if (editingBanner) {
      updateBannerMut.mutate(
        { id: editingBanner.id, payload },
        {
          onSuccess: () => {
            setBannerDialog(false);
            toast.success(t("content.toastBannerUpdated"), { description: payload.title });
          },
          onError: () => toast.error(t("content.toastBannerUpdateFailed")),
        }
      );
    } else {
      createBannerMut.mutate(payload, {
        onSuccess: () => {
          setBannerDialog(false);
          toast.success(t("content.toastBannerAdded"), { description: payload.title });
        },
        onError: () => toast.error(t("content.toastBannerAddFailed")),
      });
    }
  }

  function deleteBanner() {
    if (!deleteBannerTarget) return;
    deleteBannerMut.mutate(deleteBannerTarget.id, {
      onSuccess: () => {
        setDeleteBannerTarget(null);
        toast.success(t("content.toastBannerDeleted"));
      },
      onError: () => toast.error(t("content.toastBannerDeleteFailed")),
    });
  }

  function toggleBannerActive(id: string) {
    const banner = banners.find(b => b.id === id);
    if (!banner) return;
    updateBannerMut.mutate(
      { id, payload: { isActive: !banner.isActive } },
      { onError: () => toast.error(t("content.toastBannerStatusFailed")) }
    );
  }

  function updateBannerOrder(id: string, order: number) {
    updateBannerMut.mutate(
      { id, payload: { displayOrder: order } },
      { onError: () => toast.error(t("content.toastBannerStatusFailed")) }
    );
  }

  /* ────────────── Featured helpers ────────────── */

  function addProductToSection(sectionId: string, productId: string) {
    const sec = sections.find(s => s.sectionId === sectionId);
    if (!sec) return;
    if (sec.productIds.length >= sec.maxCount) {
      toast.error(t("content.featuredMaxReached", { max: sec.maxCount }));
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
      toast.success(t("content.toastFeaturedSaved"), { description: sections.find(s => s.sectionId === sectionId)?.label });
    }, 500);
  }

  function saveAnnouncement() {
    setAnnouncementSaving(true);
    setTimeout(() => {
      setAnnouncementSaving(false);
      toast.success(t("content.toastAnnouncementSaved"));
    }, 500);
  }

  /* ─────────────────────── TAB NAV ─────────────────────── */

  const tabs = [
    { id: "banners",       label: t("content.tabBanners") },
    { id: "featured",      label: t("content.tabFeatured") },
    { id: "announcements", label: t("content.tabAnnouncements") },
  ] as const;

  /* ══════════════════════════════════════════════════════ */
  /*                         RENDER                        */
  /* ══════════════════════════════════════════════════════ */

  return (
    <div className="p-6 space-y-6">

      {/* Page header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("content.heading")}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {t("content.description")}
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
                ? "border-[hsl(var(--brand))] text-[hsl(var(--brand))]"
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
              <h2 className="text-lg font-semibold">{t("content.bannerSectionTitle")}</h2>
              <Badge variant="secondary">{banners.length}</Badge>
            </div>
            <Button
              onClick={openAddBanner}
              className="bg-[hsl(var(--brand))] hover:bg-[hsl(var(--brand))]/90 text-[hsl(var(--brand-foreground))]"
            >
              <Plus size={16} /> {t("content.addBanner")}
            </Button>
          </div>

          <div className="space-y-3">
            {bannersLoading ? (
              <>
                <BannerRowSkeleton />
                <BannerRowSkeleton />
                <BannerRowSkeleton />
              </>
            ) : banners.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-sm">
                {t("content.noBanners")}
              </div>
            ) : (
              [...banners]
                .sort((a, b) => a.displayOrder - b.displayOrder)
                .map(banner => (
                  <div key={banner.id} className="flex items-center gap-4 p-4 border border-border rounded-lg bg-card hover:bg-accent/30 transition-colors">
                    {/* Drag handle */}
                    <GripVertical size={18} className="text-muted-foreground cursor-grab shrink-0" />

                    {/* Thumbnail */}
                    <img
                      src={banner.imageUrl || "/placeholder.svg"}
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
                      <span className="text-xs text-muted-foreground">{t("content.sortOrder")}</span>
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
                          <Pencil size={14} className="mr-2" /> {t("content.actionEdit")}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => setDeleteBannerTarget(banner)}
                        >
                          <Trash2 size={14} className="mr-2" /> {t("content.actionDelete")}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ))
            )}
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
              allProducts={allProducts}
              productsLoading={productsLoading}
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
              <CardTitle className="text-base">{t("content.announcementCardTitle")}</CardTitle>
              <p className="text-sm text-muted-foreground">{t("content.announcementCardDesc")}</p>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Live preview */}
              <div
                className="rounded-md px-4 py-2.5 text-sm font-medium text-center transition-all"
                style={{ backgroundColor: announcement.bgColor, color: announcement.textColor }}
              >
                {announcement.message || t("content.announcementPreviewEmpty")}
              </div>

              {/* Message */}
              <div className="space-y-1.5">
                <Label>{t("content.announcementMessageLabel")}</Label>
                <Input
                  placeholder={t("content.announcementMessagePlaceholder")}
                  value={announcement.message}
                  onChange={e => setAnnouncement(prev => ({ ...prev, message: e.target.value }))}
                />
              </div>

              {/* Background color */}
              <div className="space-y-2">
                <Label>{t("content.announcementBgColorLabel")}</Label>
                <div className="flex gap-2">
                  {BG_PRESET_VALUES.map(preset => (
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
                      title={t(`content.${preset.key}`)}
                    />
                  ))}
                </div>
              </div>

              {/* Text color */}
              <div className="space-y-2">
                <Label>{t("content.announcementTextColorLabel")}</Label>
                <div className="flex gap-2">
                  {(["white", "black"] as const).map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAnnouncement(prev => ({ ...prev, textColor: c }))}
                      className={cn(
                        "flex items-center gap-2 px-3 py-1.5 rounded-md border text-sm font-medium transition-all",
                        announcement.textColor === c
                          ? "border-[hsl(var(--brand))] bg-[hsl(var(--brand))]/10 text-[hsl(var(--brand))]"
                          : "border-border text-muted-foreground hover:border-foreground"
                      )}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-border"
                        style={{ backgroundColor: c }}
                      />
                      {c === "white" ? t("content.colorWhite") : t("content.colorBlack")}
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
                  {t("content.announcementActiveLabel")}
                </Label>
              </div>

              {/* Save */}
              <Button
                onClick={saveAnnouncement}
                disabled={announcementSaving}
                className="bg-[hsl(var(--brand))] hover:bg-[hsl(var(--brand))]/90 text-[hsl(var(--brand-foreground))]"
              >
                {announcementSaving ? <><Loader2 size={14} className="animate-spin mr-1" /> {t("content.saving")}</> : t("content.announcementSaveButton")}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ══════════ ADD/EDIT BANNER DIALOG ══════════ */}
      <Dialog open={bannerDialog} onOpenChange={open => { if (!bannerSaving) setBannerDialog(open); }}>
        <DialogContent className="max-w-[580px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingBanner ? t("content.bannerDialogEditTitle") : t("content.bannerDialogAddTitle")}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Title */}
            <div className="space-y-1.5">
              <Label>{t("content.bannerTitleLabel")} <span className="text-destructive">*</span></Label>
              <Input value={fTitle} onChange={e => setFTitle(e.target.value)} placeholder={t("content.bannerTitlePlaceholder")} />
            </div>

            {/* Subtitle */}
            <div className="space-y-1.5">
              <Label>{t("content.bannerSubtitleLabel")} <span className="text-muted-foreground text-xs">{t("content.optional")}</span></Label>
              <Input value={fSubtitle} onChange={e => setFSubtitle(e.target.value)} placeholder={t("content.bannerSubtitlePlaceholder")} />
            </div>

            {/* Image */}
            <div className="space-y-1.5">
              <Label>{t("content.bannerImageLabel")} <span className="text-xs text-muted-foreground">{t("content.bannerImageRatio")}</span></Label>
              <ImageDropZone value={fImageUrl} onChange={setFImageUrl} hint={t("content.bannerImageHint")} previewHeight="h-32" />
            </div>

            {/* Link URL */}
            <div className="space-y-1.5">
              <Label>{t("content.bannerLinkLabel")} <span className="text-muted-foreground text-xs">{t("content.optional")}</span></Label>
              <Input value={fLink} onChange={e => setFLink(e.target.value)} placeholder="/danh-muc/nhan" />
            </div>

            {/* Display order + Active */}
            <div className="grid grid-cols-2 gap-3 items-end">
              <div className="space-y-1.5">
                <Label>{t("content.bannerDisplayOrderLabel")}</Label>
                <Input type="number" min={1} value={fOrder} onChange={e => setFOrder(Number(e.target.value))} />
              </div>
              <div className="flex items-center gap-2 pb-0.5">
                <Switch id="f-active" checked={fIsActive} onCheckedChange={setFIsActive} />
                <Label htmlFor="f-active" className="cursor-pointer">{t("content.bannerActiveLabel")}</Label>
              </div>
            </div>

            {/* Date range */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t("content.bannerStartDateLabel")} <span className="text-muted-foreground text-xs">{t("content.optional")}</span></Label>
                <DatePickerButton value={fStartDate} onChange={setFStartDate} placeholder={t("content.bannerDatePlaceholderStart")} />
              </div>
              <div className="space-y-1.5">
                <Label>{t("content.bannerEndDateLabel")} <span className="text-muted-foreground text-xs">{t("content.optional")}</span></Label>
                <DatePickerButton value={fEndDate} onChange={setFEndDate} placeholder={t("content.bannerDatePlaceholderEnd")} />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setBannerDialog(false)} disabled={bannerSaving}>{t("content.bannerCancelButton")}</Button>
            <Button
              onClick={saveBanner}
              disabled={bannerSaving}
              className="bg-[hsl(var(--brand))] hover:bg-[hsl(var(--brand))]/90 text-[hsl(var(--brand-foreground))]"
            >
              {bannerSaving ? <><Loader2 size={14} className="animate-spin mr-1" /> {t("content.saving")}</> : t("content.bannerSaveButton")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ══════════ DELETE BANNER ALERT ══════════ */}
      <AlertDialog open={!!deleteBannerTarget} onOpenChange={open => !open && setDeleteBannerTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("content.deleteBannerTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("content.deleteBannerDesc")}
              <span className="block mt-1 font-medium text-foreground">"{deleteBannerTarget?.title}"</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("content.deleteBannerCancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteBanner}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              {t("content.deleteBannerConfirm")}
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

interface ProductItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  thumbnailUrl: string;
}

interface FeaturedSectionCardProps {
  section: FeaturedSection;
  allProducts: ProductItem[];
  productsLoading: boolean;
  search: string;
  onSearchChange: (v: string) => void;
  onAdd: (productId: string) => void;
  onRemove: (productId: string) => void;
  onSave: () => void;
  saving: boolean;
}

function FeaturedSectionCard({
  section, allProducts, productsLoading, search, onSearchChange, onAdd, onRemove, onSave, saving
}: FeaturedSectionCardProps) {
  const { t } = useTranslation("admin");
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
          <CardTitle className="text-base">{section.label}</CardTitle>
          <Badge
            variant="secondary"
            className={cn(
              section.productIds.length >= section.maxCount && "bg-destructive/10 text-destructive"
            )}
          >
            {t("content.featuredSelected", { count: section.productIds.length, max: section.maxCount })}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search row */}
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder={productsLoading ? t("content.featuredSearchLoading") : t("content.featuredSearchPlaceholder")}
            value={search}
            onChange={e => { onSearchChange(e.target.value); setDropdownOpen(!!e.target.value); }}
            onFocus={() => search && setDropdownOpen(true)}
            onBlur={() => setTimeout(() => setDropdownOpen(false), 150)}
            disabled={productsLoading}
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
                  <Button size="sm" variant="outline" className="h-7 text-xs shrink-0">{t("content.featuredAddButton")}</Button>
                </div>
              ))}
            </div>
          )}
          {dropdownOpen && search && filteredProducts.length === 0 && (
            <div className="absolute z-20 mt-1 w-full bg-popover border border-border rounded-md shadow-lg px-3 py-4 text-center text-sm text-muted-foreground">
              {t("content.featuredNotFound")}
            </div>
          )}
        </div>

        {/* Selected grid */}
        {productsLoading ? (
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={`skel-${i}`} className="space-y-1">
                <Skeleton className="w-full aspect-square rounded-lg" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            ))}
          </div>
        ) : selectedProducts.length > 0 || placeholderCount > 0 ? (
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
          <p className="text-sm text-muted-foreground py-4 text-center">{t("content.featuredEmpty")}</p>
        )}

        {/* Save */}
        <div className="flex justify-end">
          <Button
            onClick={onSave}
            disabled={saving}
            className="bg-[hsl(var(--brand))] hover:bg-[hsl(var(--brand))]/90 text-[hsl(var(--brand-foreground))]"
          >
            {saving ? <><Loader2 size={14} className="animate-spin mr-1" /> {t("content.saving")}</> : t("content.featuredSaveButton")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
