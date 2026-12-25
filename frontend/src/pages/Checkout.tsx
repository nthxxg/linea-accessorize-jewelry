import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useLocation } from "react-router-dom";
import Minus from "lucide-react/dist/esm/icons/minus";
import Plus from "lucide-react/dist/esm/icons/plus";
import CreditCard from "lucide-react/dist/esm/icons/credit-card";
import Check from "lucide-react/dist/esm/icons/check";
import LogIn from "lucide-react/dist/esm/icons/log-in";
import CheckoutHeader from "../components/header/CheckoutHeader";
import Footer from "../components/footer/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCartStore, selectCartSubtotal } from "@/stores/cartStore";
import { runCartSelfHeal } from "@/lib/cartSelfHeal";
import { runBuyNowSelfHeal, BUY_NOW_STORAGE_KEY, BUY_NOW_AUTH_PENDING_KEY } from "@/lib/buyNowSelfHeal";
import { useAuthStore } from "@/stores/authStore";
import { useAddresses } from "@/hooks/useAccountQueries";
import { useProvinces, useDistricts, useWards } from "@/hooks/useProvinces";
import { orderService } from "@/services/orderService";
import { paymentService } from "@/services/paymentService";
import { cartService } from "@/services/cartService";
import { getErrorMessage } from "@/services/apiClient";
import { toast } from "sonner";
import { formatVND } from "@/lib/utils";
import PriceDisplay from "@/components/product/PriceDisplay";
import type { PaymentMethod, Voucher } from "@/types/api.types";

const CHECKOUT_FORM_KEY = "checkoutFormState";

const Checkout = () => {
  const { t } = useTranslation('shop');
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  // Buy Now mode: single item passed via navigation state OR restored from sessionStorage after login redirect.
  // Uses useState with lazy initializer so it runs exactly once on mount.
  //
  // The sessionStorage fallback ONLY applies when an explicit auth-pending
  // flag is set (i.e. saveFormAndRedirect just kicked off a login round-trip).
  // Without that flag, a leftover buyNowItem from a previously abandoned
  // session would hijack cart-mode checkouts — so we wipe it instead.
  type BuyNowItem = { productId: string; variantId?: string | null; name: string; slug: string; sku?: string | null; price: number; discountPrice?: number | null; image: string; category: string; maxStock: number; variantAttributes?: Record<string, string> | null; quantity: number };
  const [buyNowItem, setBuyNowItem] = useState<BuyNowItem | null>(() => {
    const fromState = (location.state as { buyNowItem?: BuyNowItem })?.buyNowItem;
    if (fromState) {
      sessionStorage.setItem(BUY_NOW_STORAGE_KEY, JSON.stringify(fromState));
      return fromState;
    }
    const authPending = sessionStorage.getItem(BUY_NOW_AUTH_PENDING_KEY) === '1';
    if (authPending) {
      sessionStorage.removeItem(BUY_NOW_AUTH_PENDING_KEY);
      const saved = sessionStorage.getItem(BUY_NOW_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as BuyNowItem;
    }
    sessionStorage.removeItem(BUY_NOW_STORAGE_KEY);
    return null;
  });
  const isBuyNowMode = buyNowItem !== null;
  const [stockWarning, setStockWarning] = useState<string | null>(null);

  const [showAuthDialog, setShowAuthDialog] = useState(false);

  // Restore form state saved before auth redirect (if any)
  const savedForm = useState(() => {
    const raw = sessionStorage.getItem(CHECKOUT_FORM_KEY);
    if (raw) {
      sessionStorage.removeItem(CHECKOUT_FORM_KEY);
      try { return JSON.parse(raw); } catch { return null; }
    }
    return null;
  })[0] as { customerDetails?: Record<string, string>; shippingAddress?: Record<string, unknown>; paymentMethod?: string; orderNote?: string } | null;

  const [showDiscountInput, setShowDiscountInput] = useState(false);
  const [discountCode, setDiscountCode] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<Voucher | null>(null);
  const [voucherError, setVoucherError] = useState("");
  const [customerDetails, setCustomerDetails] = useState({
    email: savedForm?.customerDetails?.email ?? "",
    firstName: savedForm?.customerDetails?.firstName ?? "",
    lastName: savedForm?.customerDetails?.lastName ?? "",
    phone: savedForm?.customerDetails?.phone ?? "",
  });
  const [shippingAddress, setShippingAddress] = useState({
    address: (savedForm?.shippingAddress?.address as string) ?? "",
    city: (savedForm?.shippingAddress?.city as string) ?? "",
    cityCode: (savedForm?.shippingAddress?.cityCode as number) ?? null,
    postalCode: (savedForm?.shippingAddress?.postalCode as string) ?? "",
    wardCode: (savedForm?.shippingAddress?.wardCode as number) ?? null,
    country: (savedForm?.shippingAddress?.country as string) ?? "",
    countryCode: (savedForm?.shippingAddress?.countryCode as number) ?? null,
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>((savedForm?.paymentMethod as PaymentMethod) ?? "COD");
  const [orderNote, setOrderNote] = useState(savedForm?.orderNote ?? "");
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentComplete, setPaymentComplete] = useState(false);
  const [orderCode, setOrderCode] = useState("");
  const [orderError, setOrderError] = useState("");
  const [guestOrderEmail, setGuestOrderEmail] = useState<string | null>(null);

  const cartItems = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const clearCart = useCartStore((state) => state.clearCart);
  const cartSubtotal = useCartStore(selectCartSubtotal);

  // Buy Now: local quantity state for the single item
  const [buyNowQty, setBuyNowQty] = useState(buyNowItem?.quantity ?? 1);

  // Derive checkout items and subtotal based on mode
  const checkoutItems = isBuyNowMode
    ? [{ ...buyNowItem, quantity: buyNowQty }]
    : cartItems;
  const subtotal = isBuyNowMode
    ? (buyNowItem.discountPrice ?? buyNowItem.price) * buyNowQty
    : cartSubtotal;

  // Re-resolve any stale snapshot data before the user fills the form, so the
  // order summary matches what the backend will validate against.
  // - Cart mode: refresh product names/prices via runCartSelfHeal.
  // - Buy Now mode: refetch the single item's variant to catch stock changes
  //   (admin edits, sessionStorage stale after long pause, another concurrent
  //    order draining the variant) and warn the user inline.
  useEffect(() => {
    if (isBuyNowMode && buyNowItem) {
      runBuyNowSelfHeal({
        productId: buyNowItem.productId,
        variantId: buyNowItem.variantId,
        currentQty: buyNowItem.quantity,
      })
        .then((result) => {
          if (result.status === "unavailable") {
            setStockWarning(t('checkout.stockWarningUnavailable'));
            setBuyNowItem((prev) => prev ? {
              ...prev,
              maxStock: 0,
              price: result.newPrice,
              discountPrice: result.newDiscountPrice,
            } : prev);
            setBuyNowQty(1);
            sessionStorage.removeItem(BUY_NOW_STORAGE_KEY);
            return;
          }
          if (result.status === "clamped") {
            setStockWarning(t('checkout.stockWarningClamped', { qty: result.newQty }));
          }
          setBuyNowItem((prev) => {
            if (!prev) return prev;
            const updated = {
              ...prev,
              maxStock: result.newMaxStock,
              price: result.newPrice,
              discountPrice: result.newDiscountPrice,
              quantity: result.newQty,
            };
            // Keep sessionStorage in sync so a reload during this session
            // doesn't briefly resurrect the pre-clamp snapshot.
            sessionStorage.setItem(BUY_NOW_STORAGE_KEY, JSON.stringify(updated));
            return updated;
          });
          setBuyNowQty(result.newQty);
        })
        .catch(() => {
          // Network/API failed — keep snapshot as-is, backend will still validate.
        });
    } else {
      runCartSelfHeal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pre-populate customer details from user profile (async — hydrate may not be done at mount)
  const userSynced = useRef(false);
  useEffect(() => {
    if (user && !userSynced.current) {
      userSynced.current = true;
      setCustomerDetails((prev) => ({
        email: user.email || prev.email,
        firstName: user.firstName || prev.firstName,
        lastName: user.lastName || prev.lastName,
        phone: user.phone || prev.phone,
      }));
    }
  }, [user]);

  // Pre-populate default address for logged-in users
  const { data: addresses } = useAddresses();
  const defaultAddr = addresses?.find((a) => a.isDefault) ?? addresses?.[0];

  const addressSynced = useRef(false);
  useEffect(() => {
    if (defaultAddr && !addressSynced.current) {
      addressSynced.current = true;
      setShippingAddress((prev) => ({
        ...prev,
        address: defaultAddr.addressDetail,
        city: defaultAddr.district,
        cityCode: defaultAddr.districtCode ?? null,
        postalCode: defaultAddr.ward,
        wardCode: defaultAddr.wardCode ?? null,
        country: defaultAddr.province,
        countryCode: defaultAddr.provinceCode ?? null,
      }));
      setCustomerDetails((prev) => ({
        ...prev,
        phone: prev.phone || defaultAddr.phone,
      }));
    }
  }, [defaultAddr]);

  // Province/District/Ward cascading hooks
  const { data: provinces = [], isLoading: loadingProvinces } = useProvinces();
  const { data: districts = [], isLoading: loadingDistricts } = useDistricts(shippingAddress.countryCode);
  const { data: wards = [], isLoading: loadingWards } = useWards(shippingAddress.cityCode);

  const handleProvinceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const code = Number(e.target.value);
    const name = provinces.find((p) => p.code === code)?.name ?? "";
    setShippingAddress((prev) => ({
      ...prev,
      country: name,
      countryCode: code || null,
      city: "",
      cityCode: null,
      postalCode: "",
      wardCode: null,
    }));
  };

  const handleDistrictChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const code = Number(e.target.value);
    const name = districts.find((d) => d.code === code)?.name ?? "";
    setShippingAddress((prev) => ({
      ...prev,
      city: name,
      cityCode: code || null,
      postalCode: "",
      wardCode: null,
    }));
  };

  const handleWardChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const code = Number(e.target.value);
    const name = wards.find((w) => w.code === code)?.name ?? "";
    setShippingAddress((prev) => ({
      ...prev,
      postalCode: name,
      wardCode: code || null,
    }));
  };

  const SHIPPING_FEE: number = 30_000;
  const shipping = SHIPPING_FEE;
  // LQ-56: same rules as backend calculateVoucherDiscount (FIXED_AMOUNT never exceeds subtotal, so shipping is still paid).
  const discount = appliedVoucher
    ? appliedVoucher.type === "PERCENTAGE"
      ? Math.min(subtotal * (Number(appliedVoucher.value) / 100), Number(appliedVoucher.maxDiscount) || Infinity)
      : appliedVoucher.type === "FREE_SHIPPING"
        ? shipping
        : Math.min(Number(appliedVoucher.value), subtotal)
    : 0;
  const total = Math.max(0, subtotal + shipping - discount);

  // Re-validate voucher khi subtotal thay đổi (qty tăng/giảm). Nếu đơn hàng
  // tụt dưới minOrderValue, gỡ voucher để tránh áp giảm giá sai — đồng bộ
  // với validation backend tại orderService createOrder.
  useEffect(() => {
    if (!appliedVoucher) return;
    const minOrder = Number(appliedVoucher.minOrderValue ?? 0);
    if (minOrder > 0 && subtotal < minOrder) {
      setAppliedVoucher(null);
      setDiscountCode("");
      toast.warning(
        t('checkout.voucherRemovedMinOrder', { minOrder: formatVND(minOrder) })
      );
    }
  }, [subtotal, appliedVoucher, t]);

  const handleDiscountSubmit = async () => {
    if (!discountCode.trim()) return;
    setVoucherError("");
    try {
      const voucher = await orderService.validateVoucher(discountCode.trim(), subtotal);
      setAppliedVoucher(voucher);
      setShowDiscountInput(false);
      toast.success(t('checkout.voucherApplied'));
    } catch (err) {
      setVoucherError(getErrorMessage(err));
      setAppliedVoucher(null);
    }
  };

  const handleCustomerDetailsChange = (field: string, value: string) => {
    setCustomerDetails((prev) => ({ ...prev, [field]: value }));
  };

  const handleShippingAddressChange = (field: string, value: string) => {
    setShippingAddress((prev) => ({ ...prev, [field]: value }));
  };

  // Save checkout form to sessionStorage before redirecting to auth
  const saveFormAndRedirect = (path: string) => {
    sessionStorage.setItem(CHECKOUT_FORM_KEY, JSON.stringify({
      customerDetails,
      shippingAddress,
      paymentMethod,
      orderNote,
    }));
    // Cart mode persists via Zustand on its own, so only Buy Now needs an
    // explicit "I'm coming back from auth" beacon for the lazy init.
    if (isBuyNowMode) {
      sessionStorage.setItem(BUY_NOW_AUTH_PENDING_KEY, '1');
    }
    setShowAuthDialog(false);
    navigate(`${path}?redirect=${encodeURIComponent('/thanh-toan')}`);
  };

  const createOrderCall = async (forceGuest = false) => {
    if (checkoutItems.length === 0) {
      toast.error(t('checkout.emptyCart'));
      return;
    }

    setIsProcessing(true);
    setOrderError("");

    try {
      const recipientName = `${customerDetails.firstName} ${customerDetails.lastName}`.trim();
      const isGuest = forceGuest || !isAuthenticated;

      const order = await orderService.createOrder({
        items: checkoutItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          ...(item.variantId && { variantId: item.variantId }),
        })),
        recipientName,
        recipientPhone: customerDetails.phone,
        shippingAddress: shippingAddress.address,
        shippingDistrict: shippingAddress.city,
        shippingWard: shippingAddress.postalCode,
        shippingProvince: shippingAddress.country,
        shippingFee: shipping,
        paymentMethod,
        voucherCode: appliedVoucher?.code,
        notes: orderNote || undefined,
        guestEmail: isGuest ? customerDetails.email : undefined,
      });

      // Clear cart (both local + server) — only in cart mode, not buy-now
      if (!isBuyNowMode) {
        clearCart();
        if (isAuthenticated) {
          // LQ-65: clearCart() resets ownerId; keep it so later items aren't re-pushed as "guest" on F5
          if (user) useCartStore.getState().setOwner(user.id);
          cartService.clearCart().catch(() => {});
        }
      }

      // Clean up Buy Now data from sessionStorage after successful order
      sessionStorage.removeItem(BUY_NOW_STORAGE_KEY);
      sessionStorage.removeItem(BUY_NOW_AUTH_PENDING_KEY);

      // VNPay branch: ask backend for a signed payment URL and redirect.
      // Order is already persisted server-side, so cart-clear above is safe;
      // we never show the local success page — the customer lands on
      // /ket-qua-thanh-toan after completing (or cancelling) the gateway flow.
      if (paymentMethod === 'VNPAY') {
        try {
          const { paymentUrl } = await paymentService.createVNPayUrl({
            orderId: order.id,
            language: 'vn',
          });
          window.location.href = paymentUrl;
          return; // do NOT setPaymentComplete; user is leaving the SPA
        } catch (vnpErr) {
          // Order exists but URL generation failed — surface error and
          // direct user to the order detail page so they can retry.
          toast.error(getErrorMessage(vnpErr));
          setOrderError(getErrorMessage(vnpErr));
          if (isAuthenticated) {
            navigate(`/tai-khoan/don-hang/${order.id}`);
          }
          return;
        }
      }

      setGuestOrderEmail(isGuest ? customerDetails.email : null);
      setOrderCode(order.orderCode);
      setPaymentComplete(true);
      toast.success(t('checkout.successHeading'));
    } catch (err) {
      setOrderError(getErrorMessage(err));
      toast.error(getErrorMessage(err));
      // Backend toast may reference the *current* product name (after admin
      // edits) while the cart still shows the old snapshot. Run self-heal so
      // the cart row updates to match what the user just read in the toast.
      runCartSelfHeal();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCompleteOrder = async () => {
    if (!isAuthenticated) {
      setShowAuthDialog(true);
      return;
    }
    await createOrderCall(false);
  };

  const handleGuestCheckout = async () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!customerDetails.email || !emailRegex.test(customerDetails.email)) {
      toast.error('Vui lòng nhập email hợp lệ để nhận xác nhận đơn hàng');
      setShowAuthDialog(false);
      return;
    }
    setShowAuthDialog(false);
    await createOrderCall(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <CheckoutHeader />

      <main className="pt-6 pb-12">
        {paymentComplete ? (
          <div className="max-w-lg mx-auto px-6 py-20 text-center">
            <div className="mx-auto w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
              <Check className="h-10 w-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-light text-foreground mb-3">{t('checkout.successHeading')}</h2>
            {orderCode && (
              <p className="text-sm font-medium text-foreground mb-3">
                {t('checkout.orderCode', { code: orderCode })}
              </p>
            )}
            <p className="text-muted-foreground mb-4">
              {t('checkout.successMessage')}
            </p>
            {guestOrderEmail && (
              <p className="text-sm text-muted-foreground mb-6">
                Xác nhận đơn hàng đã gửi về: <strong>{guestOrderEmail}</strong>
              </p>
            )}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {isAuthenticated ? (
                <Button
                  variant="outline"
                  onClick={() => navigate("/tai-khoan/don-hang")}
                  className="rounded-none"
                >
                  {t('checkout.viewOrder')}
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => navigate("/dang-ky")}
                  className="rounded-none"
                >
                  Tạo tài khoản để theo dõi đơn hàng
                </Button>
              )}
              <Button
                onClick={() => navigate("/")}
                className="rounded-none"
              >
                {t('checkout.continueShopping', 'Tiếp tục mua sắm')}
              </Button>
            </div>
          </div>
        ) : (
        <div className="max-w-7xl mx-auto px-6">
          {stockWarning && (
            <div
              role="alert"
              className="mb-6 border-l-2 border-yellow-500 bg-yellow-50 text-yellow-900 px-4 py-3 text-sm"
            >
              {stockWarning}
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* Order Summary */}
            <div className="lg:col-span-1 lg:order-2">
              <div className="bg-muted/20 p-8 rounded-none sticky top-6">
                <h2 className="text-lg font-light text-foreground mb-6">{t('checkout.orderSummary')}</h2>

                <div className="space-y-6">
                  {checkoutItems.map((item) => (
                    <div key={`${item.productId}-${item.variantId ?? ''}`} className="flex gap-4">
                      <div className="w-20 h-20 bg-muted rounded-none overflow-hidden">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-light text-foreground">{item.name}</h3>
                        {item.sku && (
                          <p className="text-xs text-muted-foreground mt-0.5">Mã: {item.sku}</p>
                        )}
                        {item.variantAttributes && Object.keys(item.variantAttributes).length > 0 && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {Object.entries(item.variantAttributes).map(([key, value]) => (
                              <span key={key}>{key === "Material" ? "Chất liệu" : key === "Size" ? "Size" : key}: {value}</span>
                            )).reduce<React.ReactNode[]>((acc, el, i) => i === 0 ? [el] : [...acc, " · ", el], [])}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => isBuyNowMode
                              ? setBuyNowQty((q) => Math.max(1, q - 1))
                              : updateQuantity(item.productId, item.quantity - 1, item.variantId)
                            }
                            className="h-8 w-8 p-0 rounded-none border-muted-foreground/20"
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="text-sm font-medium text-foreground min-w-[2ch] text-center">
                            {item.quantity}
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={item.quantity >= item.maxStock}
                            onClick={() => isBuyNowMode
                              ? setBuyNowQty((q) => Math.min(q + 1, item.maxStock))
                              : updateQuantity(item.productId, item.quantity + 1, item.variantId)
                            }
                            className="h-8 w-8 p-0 rounded-none border-muted-foreground/20 disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <PriceDisplay
                          price={item.price}
                          discountPrice={item.discountPrice}
                          size="sm"
                          inline={false}
                        />
                        <div className="text-foreground font-medium">
                          {formatVND((item.discountPrice ?? item.price) * item.quantity)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Discount Code */}
                <div className="mt-8 pt-6 border-t border-muted-foreground/20">
                  {appliedVoucher ? (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-green-600">
                        {t('checkout.appliedVoucher', { code: appliedVoucher.code })}
                      </span>
                      <button
                        onClick={() => { setAppliedVoucher(null); setDiscountCode(""); }}
                        className="text-muted-foreground underline hover:no-underline text-xs"
                      >
                        {t('checkout.removeVoucher')}
                      </button>
                    </div>
                  ) : !showDiscountInput ? (
                    <button
                      onClick={() => setShowDiscountInput(true)}
                      className="text-sm text-foreground underline hover:no-underline transition-all"
                    >
                      {t('checkout.voucherButton')}
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <Input
                          type="text"
                          value={discountCode}
                          onChange={(e) => setDiscountCode(e.target.value)}
                          placeholder={t('checkout.voucherPlaceholder')}
                          className="flex-1 rounded-none"
                        />
                        <button
                          onClick={handleDiscountSubmit}
                          className="text-sm text-foreground underline hover:no-underline transition-all px-2"
                        >
                          {t('checkout.applyVoucher')}
                        </button>
                      </div>
                      {voucherError && (
                        <p className="text-xs text-red-500">{voucherError}</p>
                      )}
                    </div>
                  )}
                </div>

                <div className="border-t border-muted-foreground/20 mt-4 pt-6 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{t('checkout.subtotal')}</span>
                    <span className="text-foreground">{formatVND(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{t('checkout.shipping')}</span>
                    <span className="text-foreground">
                      {shipping === 0 ? t('checkout.free') : formatVND(shipping)}
                    </span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">{t('checkout.discount')}</span>
                      <span className="text-green-600">-{formatVND(discount)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Left Column - Forms */}
            <div className="lg:col-span-2 lg:order-1 space-y-8">

              {/* Customer Details Form */}
              <div className="bg-muted/20 p-8 rounded-none">
                <h2 className="text-lg font-light text-foreground mb-6">{t('checkout.customerInfo')}</h2>

                <div className="space-y-6">
                  <div>
                    <Label htmlFor="email" className="text-sm font-light text-foreground">
                      {t('checkout.emailRequired')}
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={customerDetails.email}
                      onChange={(e) => handleCustomerDetailsChange("email", e.target.value)}
                      className="mt-2 rounded-none"
                      placeholder={t('checkout.emailPlaceholder')}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="firstName" className="text-sm font-light text-foreground">
                        {t('checkout.firstNameRequired')}
                      </Label>
                      <Input
                        id="firstName"
                        type="text"
                        value={customerDetails.firstName}
                        onChange={(e) => handleCustomerDetailsChange("firstName", e.target.value)}
                        className="mt-2 rounded-none"
                        placeholder={t('checkout.firstNamePlaceholder')}
                      />
                    </div>
                    <div>
                      <Label htmlFor="lastName" className="text-sm font-light text-foreground">
                        {t('checkout.lastNameRequired')}
                      </Label>
                      <Input
                        id="lastName"
                        type="text"
                        value={customerDetails.lastName}
                        onChange={(e) => handleCustomerDetailsChange("lastName", e.target.value)}
                        className="mt-2 rounded-none"
                        placeholder={t('checkout.lastNamePlaceholder')}
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="phone" className="text-sm font-light text-foreground">
                      {t('checkout.phoneRequired')}
                    </Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={customerDetails.phone}
                      onChange={(e) => handleCustomerDetailsChange("phone", e.target.value)}
                      className="mt-2 rounded-none"
                      placeholder={t('checkout.phonePlaceholder')}
                    />
                  </div>

                  {/* Shipping Address */}
                  <div className="border-t border-muted-foreground/20 pt-6 mt-8">
                    <h3 className="text-base font-light text-foreground mb-4">{t('checkout.shippingAddress')}</h3>

                    <div className="space-y-4">
                      {/* Province */}
                      <div>
                        <Label htmlFor="shippingProvince" className="text-sm font-light text-foreground">
                          {t('checkout.provinceRequired')}
                        </Label>
                        {provinces.length > 0 ? (
                          <select
                            id="shippingProvince"
                            value={shippingAddress.countryCode ?? ""}
                            onChange={handleProvinceChange}
                            className="mt-2 flex h-10 w-full rounded-none border border-input bg-background px-3 py-2 text-sm font-light file:border-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <option value="">{loadingProvinces ? "Đang tải..." : t('checkout.provincePlaceholder')}</option>
                            {provinces.map((p) => (
                              <option key={p.code} value={p.code}>{p.name}</option>
                            ))}
                          </select>
                        ) : (
                          <Input
                            id="shippingProvince"
                            type="text"
                            value={shippingAddress.country}
                            onChange={(e) => handleShippingAddressChange("country", e.target.value)}
                            className="mt-2 rounded-none"
                            placeholder={t('checkout.provincePlaceholder')}
                          />
                        )}
                      </div>

                      {/* District + Ward */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="shippingDistrict" className="text-sm font-light text-foreground">
                            {t('checkout.districtRequired')}
                          </Label>
                          {shippingAddress.countryCode ? (
                            <select
                              id="shippingDistrict"
                              value={shippingAddress.cityCode ?? ""}
                              onChange={handleDistrictChange}
                              className="mt-2 flex h-10 w-full rounded-none border border-input bg-background px-3 py-2 text-sm font-light focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                              disabled={loadingDistricts}
                            >
                              <option value="">{loadingDistricts ? "Đang tải..." : t('checkout.districtPlaceholder')}</option>
                              {districts.map((d) => (
                                <option key={d.code} value={d.code}>{d.name}</option>
                              ))}
                            </select>
                          ) : (
                            <Input
                              id="shippingDistrict"
                              type="text"
                              value={shippingAddress.city}
                              onChange={(e) => handleShippingAddressChange("city", e.target.value)}
                              className="mt-2 rounded-none"
                              placeholder={t('checkout.districtPlaceholder')}
                            />
                          )}
                        </div>
                        <div>
                          <Label htmlFor="shippingWard" className="text-sm font-light text-foreground">
                            {t('checkout.wardRequired')}
                          </Label>
                          {shippingAddress.cityCode ? (
                            <select
                              id="shippingWard"
                              value={shippingAddress.wardCode ?? ""}
                              onChange={handleWardChange}
                              className="mt-2 flex h-10 w-full rounded-none border border-input bg-background px-3 py-2 text-sm font-light focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                              disabled={loadingWards}
                            >
                              <option value="">{loadingWards ? "Đang tải..." : t('checkout.wardPlaceholder')}</option>
                              {wards.map((w) => (
                                <option key={w.code} value={w.code}>{w.name}</option>
                              ))}
                            </select>
                          ) : (
                            <Input
                              id="shippingWard"
                              type="text"
                              value={shippingAddress.postalCode}
                              onChange={(e) => handleShippingAddressChange("postalCode", e.target.value)}
                              className="mt-2 rounded-none"
                              placeholder={t('checkout.wardPlaceholder')}
                            />
                          )}
                        </div>
                      </div>

                      {/* Address detail */}
                      <div>
                        <Label htmlFor="shippingAddress" className="text-sm font-light text-foreground">
                          {t('checkout.addressRequired')}
                        </Label>
                        <Input
                          id="shippingAddress"
                          type="text"
                          value={shippingAddress.address}
                          onChange={(e) => handleShippingAddressChange("address", e.target.value)}
                          className="mt-2 rounded-none"
                          placeholder={t('checkout.addressPlaceholder')}
                        />
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              {/* Payment Method */}
              <div className="bg-muted/20 p-8 rounded-none">
                <h2 className="text-lg font-light text-foreground mb-6">{t('checkout.paymentMethod')}</h2>

                <div className="space-y-6">
                    <RadioGroup
                      value={paymentMethod}
                      onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
                      className="space-y-4"
                    >
                      <div className="flex items-center space-x-3 p-4 border border-muted-foreground/20">
                        <RadioGroupItem value="COD" id="cod" />
                        <Label htmlFor="cod" className="font-light text-foreground">
                          {t('checkout.cod')}
                        </Label>
                      </div>
                      <div className="flex items-center space-x-3 p-4 border border-muted-foreground/20">
                        <RadioGroupItem value="VNPAY" id="vnpay" />
                        <Label htmlFor="vnpay" className="font-light text-foreground flex items-center gap-2">
                          <CreditCard className="h-4 w-4" />
                          {t('checkout.vnpay')}
                        </Label>
                      </div>
                    </RadioGroup>

                    {/* Order Total Summary */}
                    <div className="bg-muted/10 p-6 rounded-none border border-muted-foreground/20 space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{t('checkout.subtotal')}</span>
                        <span className="text-foreground">{formatVND(subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{t('checkout.shipping')}</span>
                        <span className="text-foreground">
                          {shipping === 0 ? t('checkout.free') : formatVND(shipping)}
                        </span>
                      </div>
                      {discount > 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">{t('checkout.discount')}</span>
                          <span className="text-green-600">-{formatVND(discount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-lg font-medium border-t border-muted-foreground/20 pt-3">
                        <span className="text-foreground">{t('checkout.total')}</span>
                        <span className="text-foreground">{formatVND(total)}</span>
                      </div>
                    </div>

                    {/* Order Notes */}
                    <div className="space-y-2">
                      <Label htmlFor="orderNote" className="text-sm font-light text-foreground">
                        {t('checkout.orderNoteLabel')}
                      </Label>
                      <Textarea
                        id="orderNote"
                        value={orderNote}
                        onChange={(e) => setOrderNote(e.target.value)}
                        placeholder={t('checkout.orderNotePlaceholder')}
                        className="rounded-none resize-none"
                        rows={3}
                      />
                    </div>

                    {orderError && (
                      <p className="text-sm text-red-500">{orderError}</p>
                    )}

                    <Button
                      onClick={handleCompleteOrder}
                      disabled={
                        isProcessing ||
                        checkoutItems.length === 0 ||
                        (isBuyNowMode && (buyNowItem?.maxStock ?? 0) <= 0) ||
                        !customerDetails.firstName ||
                        !customerDetails.lastName ||
                        !customerDetails.email ||
                        !customerDetails.phone ||
                        !shippingAddress.address ||
                        !shippingAddress.country ||
                        !shippingAddress.city ||
                        !shippingAddress.postalCode
                      }
                      className="w-full rounded-none h-12 text-base"
                    >
                      {isProcessing
                        ? t('checkout.processing')
                        : t('checkout.placeOrder', { amount: formatVND(total) })}
                    </Button>
                  </div>
              </div>
            </div>
          </div>
        </div>
        )}
      </main>

      <Footer />

      {/* Auth prompt dialog — shown when guest clicks "Đặt hàng" */}
      <Dialog open={showAuthDialog} onOpenChange={setShowAuthDialog}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-sans text-lg text-center">
              Đăng nhập để tiếp tục đặt hàng
            </DialogTitle>
          </DialogHeader>

          <p className="text-sm text-muted-foreground text-center">
            Đăng nhập để nhận ưu đãi thành viên và theo dõi đơn hàng dễ dàng hơn.
          </p>

          <div className="space-y-3 pt-2">
            <Button
              onClick={() => saveFormAndRedirect("/dang-nhap")}
              className="w-full h-12 rounded-xl text-base"
            >
              <LogIn className="mr-2 h-4 w-4" />
              Đăng nhập LINEA
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">hoặc</span>
              </div>
            </div>

            <Button
              variant="outline"
              onClick={handleGuestCheckout}
              className="w-full h-auto py-3 rounded-xl text-base flex flex-col gap-0.5"
            >
              <span>Tiếp tục đặt hàng không cần đăng nhập</span>
              <span className="text-xs font-normal text-muted-foreground">
                Xác nhận đơn hàng sẽ gửi về email của bạn
              </span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Checkout;
