import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import Minus from "lucide-react/dist/esm/icons/minus";
import Plus from "lucide-react/dist/esm/icons/plus";
import CreditCard from "lucide-react/dist/esm/icons/credit-card";
import Check from "lucide-react/dist/esm/icons/check";
import CheckoutHeader from "../components/header/CheckoutHeader";
import Footer from "../components/footer/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { useCartStore, selectCartSubtotal } from "@/stores/cartStore";
import { useAuthStore } from "@/stores/authStore";
import { useAddresses } from "@/hooks/useAccountQueries";
import { orderService } from "@/services/orderService";
import { cartService } from "@/services/cartService";
import { getErrorMessage } from "@/services/apiClient";
import { toast } from "sonner";
import { formatVND } from "@/lib/utils";
import type { PaymentMethod, Voucher } from "@/types/api.types";

const Checkout = () => {
  const { t } = useTranslation('shop');
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  const [showDiscountInput, setShowDiscountInput] = useState(false);
  const [discountCode, setDiscountCode] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<Voucher | null>(null);
  const [voucherError, setVoucherError] = useState("");
  const [customerDetails, setCustomerDetails] = useState({
    email: user?.email ?? "",
    firstName: user?.firstName ?? "",
    lastName: user?.lastName ?? "",
    phone: user?.phone ?? "",
  });
  const [shippingAddress, setShippingAddress] = useState({
    address: "",
    city: "",
    postalCode: "",
    country: "",
  });
  const [hasSeparateBilling, setHasSeparateBilling] = useState(false);
  const [billingDetails, setBillingDetails] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    postalCode: "",
    country: "",
  });
  const [shippingOption, setShippingOption] = useState("standard");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentComplete, setPaymentComplete] = useState(false);
  const [orderCode, setOrderCode] = useState("");
  const [orderError, setOrderError] = useState("");

  const cartItems = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const clearCart = useCartStore((state) => state.clearCart);
  const subtotal = useCartStore(selectCartSubtotal);

  // Pre-populate default address for logged-in users
  const { data: addresses } = useAddresses();
  const defaultAddr = addresses?.find((a) => a.isDefault) ?? addresses?.[0];

  if (defaultAddr && !shippingAddress.address) {
    // Only set once when data arrives
    setShippingAddress({
      address: defaultAddr.addressDetail,
      city: defaultAddr.district,
      postalCode: defaultAddr.ward,
      country: defaultAddr.province,
    });
    if (!customerDetails.phone && defaultAddr.phone) {
      setCustomerDetails((prev) => ({ ...prev, phone: defaultAddr.phone }));
    }
  }

  const getShippingCost = () => {
    switch (shippingOption) {
      case "express": return 30_000;
      case "overnight": return 50_000;
      default: return 0;
    }
  };

  const shipping = getShippingCost();
  const discount = appliedVoucher
    ? appliedVoucher.type === "PERCENTAGE"
      ? Math.min(subtotal * (Number(appliedVoucher.value) / 100), Number(appliedVoucher.maxDiscount) || Infinity)
      : appliedVoucher.type === "FREE_SHIPPING"
        ? shipping
        : Number(appliedVoucher.value)
    : 0;
  const total = Math.max(0, subtotal + shipping - discount);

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

  const handleBillingDetailsChange = (field: string, value: string) => {
    setBillingDetails((prev) => ({ ...prev, [field]: value }));
  };

  const handleCompleteOrder = async () => {
    if (!isAuthenticated) {
      navigate(`/dang-nhap?redirect=${encodeURIComponent('/thanh-toan')}`);
      return;
    }

    if (cartItems.length === 0) {
      toast.error(t('checkout.emptyCart'));
      return;
    }

    setIsProcessing(true);
    setOrderError("");

    try {
      const recipientName = `${customerDetails.firstName} ${customerDetails.lastName}`.trim();

      const order = await orderService.createOrder({
        items: cartItems.map((item) => ({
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
      });

      // Clear cart (both local + server)
      clearCart();
      if (isAuthenticated) {
        cartService.clearCart().catch(() => {});
      }

      setOrderCode(order.orderCode);
      setPaymentComplete(true);
      toast.success(t('checkout.successHeading'));
    } catch (err) {
      setOrderError(getErrorMessage(err));
      toast.error(getErrorMessage(err));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <CheckoutHeader />

      <main className="pt-6 pb-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* Order Summary */}
            <div className="lg:col-span-1 lg:order-2">
              <div className="bg-muted/20 p-8 rounded-none sticky top-6">
                <h2 className="text-lg font-light text-foreground mb-6">{t('checkout.orderSummary')}</h2>

                <div className="space-y-6">
                  {cartItems.map((item) => (
                    <div key={item.productId} className="flex gap-4">
                      <div className="w-20 h-20 bg-muted rounded-none overflow-hidden">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-light text-foreground">{item.name}</h3>
                        <div className="flex items-center gap-2 mt-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateQuantity(item.productId, item.quantity - 1)}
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
                            onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                            className="h-8 w-8 p-0 rounded-none border-muted-foreground/20"
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      <div className="text-foreground font-medium">
                        {formatVND((item.discountPrice ?? item.price) * item.quantity)}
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
                  {shipping > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">{t('checkout.shipping')}</span>
                      <span className="text-foreground">{formatVND(shipping)}</span>
                    </div>
                  )}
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

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="shippingCity" className="text-sm font-light text-foreground">
                            {t('checkout.districtRequired')}
                          </Label>
                          <Input
                            id="shippingCity"
                            type="text"
                            value={shippingAddress.city}
                            onChange={(e) => handleShippingAddressChange("city", e.target.value)}
                            className="mt-2 rounded-none"
                            placeholder={t('checkout.districtPlaceholder')}
                          />
                        </div>
                        <div>
                          <Label htmlFor="shippingPostalCode" className="text-sm font-light text-foreground">
                            {t('checkout.wardRequired')}
                          </Label>
                          <Input
                            id="shippingPostalCode"
                            type="text"
                            value={shippingAddress.postalCode}
                            onChange={(e) => handleShippingAddressChange("postalCode", e.target.value)}
                            className="mt-2 rounded-none"
                            placeholder={t('checkout.wardPlaceholder')}
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="shippingCountry" className="text-sm font-light text-foreground">
                          {t('checkout.provinceRequired')}
                        </Label>
                        <Input
                          id="shippingCountry"
                          type="text"
                          value={shippingAddress.country}
                          onChange={(e) => handleShippingAddressChange("country", e.target.value)}
                          className="mt-2 rounded-none"
                          placeholder={t('checkout.provincePlaceholder')}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Billing Address Checkbox */}
                  <div className="border-t border-muted-foreground/20 pt-6 mt-8">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="separateBilling"
                        checked={hasSeparateBilling}
                        onCheckedChange={(checked) => setHasSeparateBilling(checked === true)}
                      />
                      <Label
                        htmlFor="separateBilling"
                        className="text-sm font-light text-foreground cursor-pointer"
                      >
                        {t('checkout.differentBillingAddress')}
                      </Label>
                    </div>
                  </div>

                  {hasSeparateBilling && (
                    <div className="space-y-6 pt-4">
                      <h3 className="text-base font-light text-foreground">{t('checkout.billingInfo')}</h3>

                      <div>
                        <Label htmlFor="billingEmail" className="text-sm font-light text-foreground">
                          {t('checkout.billingEmailRequired')}
                        </Label>
                        <Input
                          id="billingEmail"
                          type="email"
                          value={billingDetails.email}
                          onChange={(e) => handleBillingDetailsChange("email", e.target.value)}
                          className="mt-2 rounded-none"
                          placeholder={t('checkout.billingEmailPlaceholder')}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="billingFirstName" className="text-sm font-light text-foreground">
                            {t('checkout.firstNameRequired')}
                          </Label>
                          <Input
                            id="billingFirstName"
                            type="text"
                            value={billingDetails.firstName}
                            onChange={(e) => handleBillingDetailsChange("firstName", e.target.value)}
                            className="mt-2 rounded-none"
                            placeholder={t('checkout.firstNamePlaceholder')}
                          />
                        </div>
                        <div>
                          <Label htmlFor="billingLastName" className="text-sm font-light text-foreground">
                            {t('checkout.lastNameRequired')}
                          </Label>
                          <Input
                            id="billingLastName"
                            type="text"
                            value={billingDetails.lastName}
                            onChange={(e) => handleBillingDetailsChange("lastName", e.target.value)}
                            className="mt-2 rounded-none"
                            placeholder={t('checkout.lastNamePlaceholder')}
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="billingPhone" className="text-sm font-light text-foreground">
                          {t('checkout.billingPhoneLabel')}
                        </Label>
                        <Input
                          id="billingPhone"
                          type="tel"
                          value={billingDetails.phone}
                          onChange={(e) => handleBillingDetailsChange("phone", e.target.value)}
                          className="mt-2 rounded-none"
                          placeholder={t('checkout.billingPhonePlaceholder')}
                        />
                      </div>

                      <div>
                        <Label htmlFor="billingAddress" className="text-sm font-light text-foreground">
                          {t('checkout.billingAddressRequired')}
                        </Label>
                        <Input
                          id="billingAddress"
                          type="text"
                          value={billingDetails.address}
                          onChange={(e) => handleBillingDetailsChange("address", e.target.value)}
                          className="mt-2 rounded-none"
                          placeholder={t('checkout.addressPlaceholder')}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="billingCity" className="text-sm font-light text-foreground">
                            {t('checkout.billingCityRequired')}
                          </Label>
                          <Input
                            id="billingCity"
                            type="text"
                            value={billingDetails.city}
                            onChange={(e) => handleBillingDetailsChange("city", e.target.value)}
                            className="mt-2 rounded-none"
                            placeholder={t('checkout.billingCityPlaceholder')}
                          />
                        </div>
                        <div>
                          <Label htmlFor="billingPostalCode" className="text-sm font-light text-foreground">
                            {t('checkout.billingPostcodeRequired')}
                          </Label>
                          <Input
                            id="billingPostalCode"
                            type="text"
                            value={billingDetails.postalCode}
                            onChange={(e) => handleBillingDetailsChange("postalCode", e.target.value)}
                            className="mt-2 rounded-none"
                            placeholder={t('checkout.billingPostcodePlaceholder')}
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="billingCountry" className="text-sm font-light text-foreground">
                          {t('checkout.billingCountryRequired')}
                        </Label>
                        <Input
                          id="billingCountry"
                          type="text"
                          value={billingDetails.country}
                          onChange={(e) => handleBillingDetailsChange("country", e.target.value)}
                          className="mt-2 rounded-none"
                          placeholder={t('checkout.billingCountryPlaceholder')}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Shipping Options */}
              <div className="bg-muted/20 p-8 rounded-none">
                <h2 className="text-lg font-light text-foreground mb-6">{t('checkout.shippingMethod')}</h2>

                <RadioGroup
                  value={shippingOption}
                  onValueChange={setShippingOption}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-between p-4 border border-muted-foreground/20 rounded-none">
                    <div className="flex items-center space-x-3">
                      <RadioGroupItem value="standard" id="standard" />
                      <Label htmlFor="standard" className="font-light text-foreground">
                        {t('checkout.standardDelivery')}
                      </Label>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {t('checkout.standardDeliveryDesc')}
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 border border-muted-foreground/20 rounded-none">
                    <div className="flex items-center space-x-3">
                      <RadioGroupItem value="express" id="express" />
                      <Label htmlFor="express" className="font-light text-foreground">
                        {t('checkout.expressDelivery')}
                      </Label>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {formatVND(30_000)} - {t('checkout.expressDays')}
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 border border-muted-foreground/20 rounded-none">
                    <div className="flex items-center space-x-3">
                      <RadioGroupItem value="overnight" id="overnight" />
                      <Label htmlFor="overnight" className="font-light text-foreground">
                        {t('checkout.sameDayDelivery')}
                      </Label>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {formatVND(50_000)} - {t('checkout.sameDayDesc')}
                    </div>
                  </div>
                </RadioGroup>
              </div>

              {/* Payment Method */}
              <div className="bg-muted/20 p-8 rounded-none">
                <h2 className="text-lg font-light text-foreground mb-6">{t('checkout.paymentMethod')}</h2>

                {!paymentComplete ? (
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
                        <RadioGroupItem value="BANK_TRANSFER" id="bank" />
                        <Label htmlFor="bank" className="font-light text-foreground">
                          {t('checkout.bankTransfer')}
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

                    {orderError && (
                      <p className="text-sm text-red-500">{orderError}</p>
                    )}

                    {!isAuthenticated && (
                      <p className="text-sm text-muted-foreground">
                        {t('checkout.loginPromptPrefix')}{" "}
                        <button
                          onClick={() => navigate(`/dang-nhap?redirect=${encodeURIComponent('/thanh-toan')}`)}
                          className="underline text-foreground hover:no-underline"
                        >
                          {t('checkout.loginLink')}
                        </button>{" "}
                        {t('checkout.loginPromptSuffix')}
                      </p>
                    )}

                    <Button
                      onClick={handleCompleteOrder}
                      disabled={
                        isProcessing ||
                        cartItems.length === 0 ||
                        !customerDetails.firstName ||
                        !customerDetails.phone ||
                        !shippingAddress.address
                      }
                      className="w-full rounded-none h-12 text-base"
                    >
                      {isProcessing
                        ? t('checkout.processing')
                        : !isAuthenticated
                          ? t('checkout.loginToComplete')
                          : t('checkout.placeOrder', { amount: formatVND(total) })}
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                      <Check className="h-8 w-8 text-green-600" />
                    </div>
                    <h3 className="text-xl font-light text-foreground mb-2">{t('checkout.successHeading')}</h3>
                    {orderCode && (
                      <p className="text-sm font-medium text-foreground mb-2">
                        {t('checkout.orderCode', { code: orderCode })}
                      </p>
                    )}
                    <p className="text-muted-foreground mb-6">
                      {t('checkout.successMessage')}
                    </p>
                    <Button
                      variant="outline"
                      onClick={() => navigate("/tai-khoan/don-hang")}
                      className="rounded-none"
                    >
                      {t('checkout.viewOrder')}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Checkout;
