import { useState } from "react";
import {
  CheckCircle,
  XCircle,
  Eye,
  Loader2,
  Package,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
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
import { toast } from "sonner";

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface PendingProduct {
  id: string;
  name: string;
  sku: string;
  category: string;
  brand: string;
  price: number;
  discountPrice?: number;
  material?: string;
  weight?: number;
  stockQuantity: number;
  description: string;
  images: string[];
  variants?: { size: string; material: string; price: number; stock: number }[];
  status: "PENDING_APPROVAL";
  submittedBy: { name: string; avatarUrl?: string };
  submittedAt: string;
}

// ─── Mock Data ─────────────────────────────────────────────────────────────────

const MOCK_PENDING: PendingProduct[] = [
  {
    id: "p1",
    name: "Aurora Drop Earrings",
    sku: "LJE-P001",
    category: "Earrings",
    brand: "Linea",
    price: 2_650_000,
    discountPrice: 2_350_000,
    material: "18K Gold Vermeil",
    weight: 4.2,
    stockQuantity: 24,
    description:
      "Inspired by the aurora borealis, these drop earrings capture light beautifully with their cascading 18K gold vermeil chain links. Handcrafted in our Hanoi atelier, each pair features a subtle oxidized finish that adds depth and character. Perfect for both formal occasions and everyday elegance.",
    images: [
      "/earrings-collection.png",
      "/organic-earring.png",
      "/earrings-collection.png",
      "/placeholder.svg",
    ],
    variants: [
      { size: "Short (3cm)", material: "18K Gold Vermeil", price: 2_650_000, stock: 12 },
      { size: "Long (5cm)", material: "18K Gold Vermeil", price: 2_950_000, stock: 12 },
    ],
    status: "PENDING_APPROVAL",
    submittedBy: { name: "Minh Nguyen" },
    submittedAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
  },
  {
    id: "p2",
    name: "Celestial Band Ring",
    sku: "LJR-P002",
    category: "Rings",
    brand: "Arcos",
    price: 3_200_000,
    material: "Sterling Silver",
    weight: 5.8,
    stockQuantity: 18,
    description:
      "A minimalist band ring adorned with a constellation of tiny pavé-set cubic zirconia stones. The open-work design creates an elegant, airy silhouette that catches the light from every angle. Available in three widths.",
    images: [
      "/rings-collection.png",
      "/placeholder.svg",
      "/rings-collection.png",
      "/placeholder.svg",
    ],
    variants: [
      { size: "US 5", material: "Sterling Silver", price: 3_200_000, stock: 6 },
      { size: "US 6", material: "Sterling Silver", price: 3_200_000, stock: 7 },
      { size: "US 7", material: "Sterling Silver", price: 3_200_000, stock: 5 },
    ],
    status: "PENDING_APPROVAL",
    submittedBy: { name: "Thu Tran" },
    submittedAt: new Date(Date.now() - 5 * 3600_000).toISOString(),
  },
  {
    id: "p3",
    name: "Cascade Layered Necklace",
    sku: "LJN-P003",
    category: "Necklaces",
    brand: "Linea",
    price: 4_800_000,
    discountPrice: 4_320_000,
    material: "14K Gold Fill",
    weight: 8.1,
    stockQuantity: 10,
    description:
      "Three delicate chains of varying lengths, pre-layered for effortless styling. The longest chain features a hand-hammered disc pendant while the shortest showcases a cluster of freshwater pearls. A statement piece for the modern woman.",
    images: [
      "/rings-collection.png",
      "/earrings-collection.png",
      "/placeholder.svg",
      "/arcus-bracelet.png",
    ],
    status: "PENDING_APPROVAL",
    submittedBy: { name: "An Pham" },
    submittedAt: new Date(Date.now() - 26 * 3600_000).toISOString(),
  },
  {
    id: "p4",
    name: "Lattice Cuff Bracelet",
    sku: "LJB-P004",
    category: "Bracelets",
    brand: "Arcos",
    price: 2_100_000,
    material: "Rose Gold Plated Brass",
    weight: 22.5,
    stockQuantity: 15,
    description:
      "A bold architectural cuff featuring an open lattice design that references the geometry of Brutalist architecture. The rose gold plating adds warmth to the cool structural lines. One size fits most.",
    images: [
      "/arcus-bracelet.png",
      "/span-bracelet.png",
      "/placeholder.svg",
      "/arcus-bracelet.png",
    ],
    status: "PENDING_APPROVAL",
    submittedBy: { name: "Linh Do" },
    submittedAt: new Date(Date.now() - 2 * 24 * 3600_000).toISOString(),
  },
  {
    id: "p5",
    name: "Solstice Stud Earrings",
    sku: "LJE-P005",
    category: "Earrings",
    brand: "Linea",
    price: 1_450_000,
    material: "Gold Vermeil",
    weight: 2.1,
    stockQuantity: 40,
    description:
      "Simple yet striking geometric studs inspired by the summer solstice sun. The elongated hexagonal silhouette creates a modern edge to a classic silhouette. Butterfly backings for secure all-day wear.",
    images: [
      "/earrings-collection.png",
      "/organic-earring.png",
      "/placeholder.svg",
      "/placeholder.svg",
    ],
    status: "PENDING_APPROVAL",
    submittedBy: { name: "Minh Nguyen" },
    submittedAt: new Date(Date.now() - 3 * 24 * 3600_000).toISOString(),
  },
];

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatVND(n: number) {
  return "₫ " + n.toLocaleString("en-US");
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffH = Math.floor(diffMs / 3_600_000);
  if (diffH < 1) return "just now";
  if (diffH < 24) return `${diffH} hour${diffH > 1 ? "s" : ""} ago`;
  const diffD = Math.floor(diffH / 24);
  return `${diffD} day${diffD > 1 ? "s" : ""} ago`;
}

function AvatarInitial({ name, size = 24 }: { name: string; size?: number }) {
  return (
    <div
      className="rounded-full flex items-center justify-center text-[10px] font-medium shrink-0"
      style={{
        width: size,
        height: size,
        background: "hsl(var(--gold) / 0.15)",
        color: "hsl(var(--gold))",
      }}
    >
      {name[0].toUpperCase()}
    </div>
  );
}

// ─── Props ─────────────────────────────────────────────────────────────────────

interface ProductApprovalWorkflowProps {
  initialProducts?: PendingProduct[];
}

// ─── Component ─────────────────────────────────────────────────────────────────

export default function ProductApprovalWorkflow({
  initialProducts = MOCK_PENDING,
}: ProductApprovalWorkflowProps) {
  const [products, setProducts] = useState<PendingProduct[]>(initialProducts);
  const [reviewTarget, setReviewTarget] = useState<PendingProduct | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [approveAlertOpen, setApproveAlertOpen] = useState(false);

  const openReview = (p: PendingProduct) => {
    setReviewTarget(p);
    setActiveImageIdx(0);
    setRejectMode(false);
    setRejectReason("");
    setReviewOpen(true);
  };

  const closeReview = () => {
    setReviewOpen(false);
    setRejectMode(false);
    setRejectReason("");
    setReviewTarget(null);
  };

  const handleApproveConfirm = async () => {
    if (!reviewTarget) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1000));
    setProducts((prev) => prev.filter((p) => p.id !== reviewTarget.id));
    toast.success("Product approved and published", {
      description: `"${reviewTarget.name}" is now visible to customers.`,
    });
    setLoading(false);
    setApproveAlertOpen(false);
    closeReview();
  };

  const handleRejectConfirm = async () => {
    if (!reviewTarget || rejectReason.trim().length < 10) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1000));
    setProducts((prev) => prev.filter((p) => p.id !== reviewTarget.id));
    toast.error("Product rejected", {
      description: `"${reviewTarget.name}" has been moved to Draft.`,
    });
    setLoading(false);
    closeReview();
  };

  const rejectValid = rejectReason.trim().length >= 10;

  // ── Empty State ──
  if (products.length === 0) {
    return (
      <div className="bg-background rounded-2xl shadow-sm border border-border flex flex-col items-center justify-center py-20 gap-3">
        <CheckCircle size={48} className="text-green-500" strokeWidth={1.5} />
        <p className="text-base font-medium text-foreground">All products have been reviewed</p>
        <p className="text-sm text-muted-foreground">No products are awaiting approval</p>
      </div>
    );
  }

  return (
    <>
      {/* ── Pending Table ── */}
      <div className="bg-background rounded-2xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border">
              <tr className="text-left">
                <th className="pl-5 py-3 pr-3 w-14 text-xs font-medium text-muted-foreground">Image</th>
                <th className="py-3 pr-4 text-xs font-medium text-muted-foreground">Product</th>
                <th className="py-3 pr-4 text-xs font-medium text-muted-foreground hidden md:table-cell">Category</th>
                <th className="py-3 pr-4 text-xs font-medium text-muted-foreground text-right">Price</th>
                <th className="py-3 pr-4 text-xs font-medium text-muted-foreground hidden lg:table-cell">Submitted By</th>
                <th className="py-3 pr-4 text-xs font-medium text-muted-foreground hidden lg:table-cell">Submitted</th>
                <th className="py-3 pr-5 text-xs font-medium text-muted-foreground text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-muted/20 transition-colors">
                  <td className="pl-5 py-3 pr-3">
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="w-12 h-12 rounded-lg object-cover bg-muted"
                    />
                  </td>
                  <td className="py-3 pr-4">
                    <p className="font-medium text-foreground text-sm">{product.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{product.sku}</p>
                  </td>
                  <td className="py-3 pr-4 hidden md:table-cell">
                    <Badge variant="outline" className="text-xs font-normal">{product.category}</Badge>
                  </td>
                  <td className="py-3 pr-4 text-right whitespace-nowrap">
                    <span className="text-sm font-medium">{formatVND(product.price)}</span>
                  </td>
                  <td className="py-3 pr-4 hidden lg:table-cell">
                    <div className="flex items-center gap-2">
                      <AvatarInitial name={product.submittedBy.name} />
                      <span className="text-sm text-foreground">{product.submittedBy.name}</span>
                    </div>
                  </td>
                  <td className="py-3 pr-4 hidden lg:table-cell">
                    <span className="text-xs text-muted-foreground">{formatRelativeTime(product.submittedAt)}</span>
                  </td>
                  <td className="py-3 pr-5 text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openReview(product)}
                      className="h-8 text-xs rounded-none gap-1.5"
                      style={{ borderColor: "hsl(var(--gold))", color: "hsl(var(--gold))" }}
                    >
                      <Eye size={13} /> Review
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Review Dialog ── */}
      <Dialog open={reviewOpen} onOpenChange={(o) => !o && closeReview()}>
        <DialogContent className="max-w-[720px] !rounded-none p-0 max-h-[92vh] flex flex-col">
          <DialogHeader className="px-6 pt-5 pb-0 shrink-0">
            <DialogTitle className="font-serif font-light text-lg">
              Review Product —{" "}
              <span className="text-foreground font-medium">{reviewTarget?.name}</span>
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="flex-1 px-6 py-4">
            {reviewTarget && (
              <div className="space-y-5">
                {/* ── Two-column top ── */}
                <div className="grid grid-cols-2 gap-6">
                  {/* Left: Image gallery */}
                  <div className="space-y-2">
                    <div className="aspect-square rounded-xl overflow-hidden bg-muted border border-border">
                      <img
                        src={reviewTarget.images[activeImageIdx] ?? "/placeholder.svg"}
                        alt={reviewTarget.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex gap-2">
                      {reviewTarget.images.slice(0, 4).map((img, i) => (
                        <button
                          key={i}
                          onClick={() => setActiveImageIdx(i)}
                          className={cn(
                            "w-14 h-14 rounded-md overflow-hidden border-2 transition-colors shrink-0",
                            activeImageIdx === i
                              ? "border-[hsl(var(--gold))]"
                              : "border-border hover:border-muted-foreground"
                          )}
                        >
                          <img src={img} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Right: Product details */}
                  <div className="space-y-3">
                    <h3 className="font-semibold text-lg text-foreground leading-tight">
                      {reviewTarget.name}
                    </h3>
                    <div className="flex gap-2 flex-wrap">
                      <Badge variant="outline" className="text-xs">{reviewTarget.brand}</Badge>
                      <Badge variant="outline" className="text-xs">{reviewTarget.category}</Badge>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-700 border border-amber-200">
                        Pending Approval
                      </span>
                    </div>

                    {/* Price */}
                    <div className="flex items-baseline gap-2">
                      <span
                        className="text-xl font-semibold"
                        style={{ color: "hsl(var(--gold))" }}
                      >
                        {formatVND(reviewTarget.discountPrice ?? reviewTarget.price)}
                      </span>
                      {reviewTarget.discountPrice && (
                        <span className="text-sm text-muted-foreground line-through">
                          {formatVND(reviewTarget.price)}
                        </span>
                      )}
                    </div>

                    {/* Key-value grid */}
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                      <div>
                        <span className="text-muted-foreground text-xs">SKU</span>
                        <p className="font-medium text-foreground">{reviewTarget.sku}</p>
                      </div>
                      {reviewTarget.material && (
                        <div>
                          <span className="text-muted-foreground text-xs">Material</span>
                          <p className="font-medium text-foreground">{reviewTarget.material}</p>
                        </div>
                      )}
                      {reviewTarget.weight && (
                        <div>
                          <span className="text-muted-foreground text-xs">Weight</span>
                          <p className="font-medium text-foreground">{reviewTarget.weight}g</p>
                        </div>
                      )}
                      <div>
                        <span className="text-muted-foreground text-xs">Stock</span>
                        <p className="font-medium text-foreground">{reviewTarget.stockQuantity} units</p>
                      </div>
                    </div>

                    {/* Submitted by */}
                    <div className="pt-2">
                      <p className="text-xs text-muted-foreground mb-1.5">Submitted by</p>
                      <div className="flex items-center gap-2">
                        <AvatarInitial name={reviewTarget.submittedBy.name} size={32} />
                        <div>
                          <p className="text-sm font-medium text-foreground">{reviewTarget.submittedBy.name}</p>
                          <p className="text-xs text-muted-foreground">{formatRelativeTime(reviewTarget.submittedAt)}</p>
                        </div>
                        <span className="ml-auto inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 text-blue-600 border border-blue-200">
                          Awaiting review
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Description */}
                <div>
                  <p className="text-xs text-muted-foreground mb-1.5 uppercase tracking-wide">Description</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">{reviewTarget.description}</p>
                </div>

                {/* Variants table */}
                {reviewTarget.variants && reviewTarget.variants.length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wide">Variants</p>
                    <div className="rounded-lg border border-border overflow-hidden">
                      <table className="w-full text-sm">
                        <thead className="bg-muted/40 border-b border-border">
                          <tr>
                            {["Size", "Material", "Price", "Stock"].map((h) => (
                              <th key={h} className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {reviewTarget.variants.map((v, i) => (
                            <tr key={i} className="hover:bg-muted/20">
                              <td className="px-3 py-2 text-sm">{v.size}</td>
                              <td className="px-3 py-2 text-sm">{v.material}</td>
                              <td className="px-3 py-2 text-sm">{formatVND(v.price)}</td>
                              <td className="px-3 py-2 text-sm">{v.stock}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Reject reason textarea (shown in reject mode) */}
                {rejectMode && (
                  <div className="space-y-2 pt-1">
                    <Separator />
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium text-destructive">Reason for Rejection</label>
                      <Textarea
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Explain why this product is being rejected (min 10 characters)..."
                        rows={3}
                        className="rounded-none resize-none text-sm"
                      />
                      {rejectReason.trim().length > 0 && rejectReason.trim().length < 10 && (
                        <p className="text-xs text-destructive">Reason must be at least 10 characters</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </ScrollArea>

          {/* ── Footer ── */}
          <DialogFooter className="px-6 py-4 border-t border-border shrink-0 flex items-center justify-between gap-3">
            {!rejectMode ? (
              <>
                <Button
                  variant="outline"
                  onClick={() => setRejectMode(true)}
                  className="rounded-none gap-1.5 border-destructive text-destructive hover:bg-destructive/5"
                >
                  <XCircle size={15} /> Reject
                </Button>
                <div className="flex gap-2 ml-auto">
                  <Button variant="ghost" onClick={closeReview} className="rounded-none font-light">
                    Cancel
                  </Button>
                  <Button
                    onClick={() => setApproveAlertOpen(true)}
                    className="rounded-none gap-1.5 bg-green-600 hover:bg-green-700 text-white"
                  >
                    <CheckCircle size={15} /> Approve
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  onClick={() => { setRejectMode(false); setRejectReason(""); }}
                  className="rounded-none font-light"
                  disabled={loading}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleRejectConfirm}
                  disabled={!rejectValid || loading}
                  className="rounded-none gap-1.5 ml-auto"
                >
                  {loading ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
                  Confirm Rejection
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Approve AlertDialog ── */}
      <AlertDialog open={approveAlertOpen} onOpenChange={(o) => !o && setApproveAlertOpen(false)}>
        <AlertDialogContent className="!rounded-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif font-light">Approve this product?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong className="font-medium text-foreground">{reviewTarget?.name}</strong> will be published and
              immediately visible to customers on the storefront.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none font-light" disabled={loading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleApproveConfirm}
              disabled={loading}
              className="rounded-none gap-1.5 bg-green-600 hover:bg-green-700"
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
              Approve & Publish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Fallback for empty icon usage */}
      <span className="hidden"><Package /></span>
    </>
  );
}
