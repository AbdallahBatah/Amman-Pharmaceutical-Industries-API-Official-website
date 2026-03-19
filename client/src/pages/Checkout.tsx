import { useState, useMemo, useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import SEOHead from "@/components/SEOHead";
import { useCart } from "@/lib/cart";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, getQueryFn } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { governorates } from "@/lib/jordan-locations";
import PageHero from "@/components/ui/PageHero";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ShieldCheck,
  Truck,
  Banknote,
  CreditCard,
  Wallet,
  Package,
  Tag,
  ChevronDown,
  ChevronUp,
  Loader2,
  MessageCircle,
  Clock,
  Zap,
  Store,
  MapPin,
  Gift,
  AlertCircle,
} from "lucide-react";
import type { ShippingConfig, DeliveryMethod, DeliverySpeed, ShippingZone } from "@shared/shipping";
import {
  getZoneForGovernorate,
  getAvailableSpeeds,
  getShippingFee,
  formatDeliveryEstimate,
} from "@shared/shipping";

const TAX_RATE = 0.16;

function formatPrice(cents: number) {
  return (cents / 100).toFixed(2);
}

export default function Checkout() {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const { items, getSubtotal, clearCart } = useCart();
  const [, setLocation] = useLocation();
  const productsHref = localePath("products", lang);
  const { toast } = useToast();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [phone, setPhone] = useState("");
  const [governorate, setGovernorate] = useState("");
  const [city, setCity] = useState("");
  const [street, setStreet] = useState("");
  const [building, setBuilding] = useState("");
  const [apartment, setApartment] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("delivery");
  const [deliverySpeed, setDeliverySpeed] = useState<DeliverySpeed>("standard");
  const [shippingNotes, setShippingNotes] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [couponDiscount, setCouponDiscount] = useState<{ type: string; value: number; code: string } | null>(null);
  const [couponError, setCouponError] = useState("");
  const [mobileOrderOpen, setMobileOrderOpen] = useState(false);
  const [govSearch, setGovSearch] = useState("");
  const [citySearch, setCitySearch] = useState("");
  const [hyperpayCheckoutId, setHyperpayCheckoutId] = useState<string | null>(null);
  const [hyperpayOrderId, setHyperpayOrderId] = useState<string | null>(null);
  const hyperpayWidgetRef = useRef<HTMLDivElement>(null);

  const { data: shippingConfig } = useQuery<ShippingConfig>({
    queryKey: ["/api/shipping/config"],
    queryFn: getQueryFn({ on401: "returnNull" }),
  });

  const subtotal = getSubtotal();
  const selectedGov = governorates.find((g) => g.name === governorate);

  const zone: ShippingZone = governorate ? getZoneForGovernorate(governorate) : "zone1";

  const availableSpeeds = shippingConfig ? getAvailableSpeeds(shippingConfig, zone) : [];

  const shippingFee = shippingConfig
    ? getShippingFee(shippingConfig, deliveryMethod, deliverySpeed, zone, subtotal)
    : 0;

  const isFreeShipping = shippingConfig?.freeShipping.enabled && subtotal >= shippingConfig.freeShipping.threshold && deliveryMethod === "delivery";

  const tax = Math.round(subtotal * TAX_RATE);

  const discountAmount = useMemo(() => {
    if (!couponDiscount) return 0;
    if (couponDiscount.type === "percentage") {
      return Math.round(subtotal * couponDiscount.value / 100);
    }
    return couponDiscount.value;
  }, [couponDiscount, subtotal]);

  const total = Math.max(0, subtotal + shippingFee + tax - discountAmount);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const filteredGovs = governorates.filter((g) =>
    !govSearch || g.name.toLowerCase().includes(govSearch.toLowerCase()) || g.nameAr.includes(govSearch)
  );

  const cities = selectedGov?.cities || [];
  const filteredCities = cities.filter((c) =>
    !citySearch || c.name.toLowerCase().includes(citySearch.toLowerCase()) || c.nameAr.includes(citySearch)
  );

  const validateCouponMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/coupons/validate", { code: couponCode }),
    onSuccess: async (res) => {
      const data = await res.json();
      setCouponDiscount({ type: data.discountType, value: data.discountValue, code: data.code });
      setCouponError("");
      toast({ title: isAr ? "تم تطبيق القسيمة" : "Coupon applied!" });
    },
    onError: (err: Error) => {
      setCouponError(err.message);
      setCouponDiscount(null);
    },
  });

  const orderPayload = () => ({
    firstName,
    lastName,
    email,
    phone: `+962${phone}`,
    governorate: deliveryMethod === "delivery" ? governorate : "",
    city: deliveryMethod === "delivery" ? city : "",
    street: deliveryMethod === "delivery" ? street : "",
    building,
    apartment,
    deliveryMethod,
    deliverySpeed: deliveryMethod === "delivery" ? deliverySpeed : "standard",
    shippingNotes,
    couponCode: couponDiscount?.code || "",
    items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
  });

  const checkoutMutation = useMutation({
    mutationFn: () =>
      apiRequest("POST", "/api/checkout", { ...orderPayload(), paymentMethod: "cod" }),
    onSuccess: async (res) => {
      const data = await res.json();
      clearCart();
      setLocation(localePath("thank-you", lang, data.orderId));
    },
    onError: (err: Error) => {
      toast({ title: isAr ? "خطأ" : "Error", description: err.message, variant: "destructive" });
    },
  });

  const hyperpayInitMutation = useMutation({
    mutationFn: () =>
      apiRequest("POST", "/api/payment/hyperpay/init", {
        ...orderPayload(),
        shopperResultUrl: `${window.location.origin}${localePath("payment-result", lang)}`,
      }),
    onSuccess: async (res) => {
      const data = await res.json() as { checkoutId: string; orderId: string };
      setHyperpayCheckoutId(data.checkoutId);
      setHyperpayOrderId(data.orderId);
    },
    onError: (err: Error) => {
      toast({ title: isAr ? "خطأ في الدفع" : "Payment Error", description: err.message, variant: "destructive" });
    },
  });

  useEffect(() => {
    if (!hyperpayCheckoutId || !hyperpayOrderId || !hyperpayWidgetRef.current) return;

    const container = hyperpayWidgetRef.current;
    container.innerHTML = "";

    const form = document.createElement("form");
    form.action = `${window.location.origin}${localePath("payment-result", lang)}?orderId=${hyperpayOrderId}`;
    form.className = "paymentWidgets";
    form.setAttribute("data-brands", "VISA MASTER");
    container.appendChild(form);

    const script = document.createElement("script");
    const HYPERPAY_BASE_URL = import.meta.env.VITE_HYPERPAY_BASE_URL || "https://eu-prod.oppwa.com";
    script.src = `${HYPERPAY_BASE_URL}/v1/paymentWidgets.js?checkoutId=${hyperpayCheckoutId}`;
    script.async = true;
    container.appendChild(script);

    container.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hyperpayCheckoutId, hyperpayOrderId]);

  const addressComplete = deliveryMethod === "pickup" || (governorate && city && street);
  const speedValid = deliveryMethod === "pickup" || availableSpeeds.find(s => s.speed === deliverySpeed)?.available;
  const canSubmit =
    firstName && lastName && emailValid && phone.length >= 7 && addressComplete && speedValid && !checkoutMutation.isPending;

  if (items.length === 0) {
    return (
      <div>
        <SEOHead title={isAr ? "الدفع" : "Checkout"} description="Complete your order." noIndex />
        <PageHero title={isAr ? "الدفع" : "Checkout"} subtitle={isAr ? "سلتك فارغة" : "Your cart is empty"} />
        <section className="py-20 text-center">
          <Button onClick={() => setLocation(productsHref)} data-testid="button-back-products">
            {isAr ? "تصفح المنتجات" : "Browse Products"}
          </Button>
        </section>
      </div>
    );
  }

  const speedIcons = { standard: Truck, fast: Zap, express: Clock };

  const orderSummary = (
    <div className="space-y-4">
      <h3 className="font-bold text-lg">{isAr ? "ملخص الطلب" : "Order Summary"}</h3>
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.productId} className="flex items-center gap-3" data-testid={`summary-item-${item.productId}`}>
            <div className="h-10 w-10 rounded bg-primary/5 flex items-center justify-center flex-shrink-0">
              <Package className="h-4 w-4 text-primary/40" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium line-clamp-1">{isAr ? item.nameAr : item.nameEn}</p>
              <p className="text-xs text-muted-foreground">x{item.quantity}</p>
            </div>
            <span className="text-sm font-medium">{formatPrice(item.price * item.quantity)} JOD</span>
          </div>
        ))}
      </div>

      <div className="border-t pt-4 space-y-2">
        <div className="flex justify-between text-sm">
          <span>{isAr ? "المجموع الفرعي" : "Subtotal"}</span>
          <span data-testid="text-checkout-subtotal">{formatPrice(subtotal)} JOD</span>
        </div>
        <div className="flex justify-between text-sm">
          <span>{isAr ? "الشحن" : "Shipping"}</span>
          <span data-testid="text-checkout-shipping">
            {deliveryMethod === "pickup" ? (
              <span className="text-green-600 font-medium">{isAr ? "مجاناً" : "FREE"}</span>
            ) : isFreeShipping ? (
              <span className="text-green-600 font-medium">
                <span className="line-through text-muted-foreground me-1">{formatPrice(shippingConfig ? shippingConfig.zonePricing[zone][deliverySpeed] : 0)} JOD</span>
                {isAr ? "مجاناً" : "FREE"}
              </span>
            ) : shippingFee > 0 ? (
              `${formatPrice(shippingFee)} JOD`
            ) : (
              isAr ? "اختر المنطقة" : "Select area"
            )}
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span>{isAr ? "الضريبة (16%)" : "Tax (16%)"}</span>
          <span data-testid="text-checkout-tax">{formatPrice(tax)} JOD</span>
        </div>
        {discountAmount > 0 && (
          <div className="flex justify-between text-sm text-green-600">
            <span>{isAr ? "الخصم" : "Discount"}</span>
            <span data-testid="text-checkout-discount">-{formatPrice(discountAmount)} JOD</span>
          </div>
        )}
        <div className="flex justify-between text-base font-bold border-t pt-2">
          <span>{isAr ? "الإجمالي" : "Total"}</span>
          <span className="text-primary" data-testid="text-checkout-total">{formatPrice(total)} JOD</span>
        </div>
      </div>

      <div className="pt-2">
        <Label className="text-sm font-medium mb-2 block">{isAr ? "رمز القسيمة" : "Coupon Code"}</Label>
        <div className="flex gap-2">
          <Input
            placeholder={isAr ? "أدخل رمز القسيمة" : "Enter coupon code"}
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
            data-testid="input-coupon-code"
          />
          <Button
            variant="outline"
            onClick={() => validateCouponMutation.mutate()}
            disabled={!couponCode || validateCouponMutation.isPending}
            data-testid="button-apply-coupon"
          >
            <Tag className="h-4 w-4 me-1" />
            {isAr ? "تطبيق" : "Apply"}
          </Button>
        </div>
        {couponError && <p className="text-xs text-destructive mt-1" data-testid="text-coupon-error">{couponError}</p>}
        {couponDiscount && (
          <p className="text-xs text-green-600 mt-1" data-testid="text-coupon-success">
            {couponDiscount.type === "percentage"
              ? `${couponDiscount.value}% ${isAr ? "خصم" : "off"}`
              : `${formatPrice(couponDiscount.value)} JOD ${isAr ? "خصم" : "off"}`}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2">
        <ShieldCheck className="h-4 w-4 text-green-600" />
        <span>{isAr ? "دفع آمن ومشفر" : "Secure & Encrypted Checkout"}</span>
      </div>
    </div>
  );

  return (
    <div>
      <SEOHead title={isAr ? "الدفع" : "Checkout"} description="Complete your order." noIndex />
      <PageHero
        title={isAr ? "الدفع" : "Checkout"}
        subtitle={isAr ? "أكمل طلبك" : "Complete your order"}
      />

      <section className="py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="lg:hidden mb-6">
            <Card className="p-4">
              <button
                className="flex items-center justify-between w-full"
                onClick={() => setMobileOrderOpen(!mobileOrderOpen)}
                data-testid="button-toggle-mobile-summary"
              >
                <span className="font-semibold">{isAr ? "ملخص الطلب" : "Order Summary"} ({items.length})</span>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-primary">{formatPrice(total)} JOD</span>
                  {mobileOrderOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </div>
              </button>
              {mobileOrderOpen && <div className="mt-4">{orderSummary}</div>}
            </Card>
          </div>

          <div className="grid lg:grid-cols-5 gap-8">
            <div className="lg:col-span-3 space-y-6">
              <Card className="p-6">
                <h2 className="font-bold text-lg mb-4">{isAr ? "معلومات العميل" : "Customer Information"}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="firstName">{isAr ? "الاسم الأول" : "First Name"} *</Label>
                    <Input
                      id="firstName"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder={isAr ? "الاسم الأول" : "First name"}
                      data-testid="input-first-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="lastName">{isAr ? "اسم العائلة" : "Last Name"} *</Label>
                    <Input
                      id="lastName"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder={isAr ? "اسم العائلة" : "Last name"}
                      data-testid="input-last-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">{isAr ? "البريد الإلكتروني" : "Email"} *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onBlur={() => setEmailTouched(true)}
                      placeholder="email@example.com"
                      className={emailTouched && !emailValid && email ? "border-destructive" : ""}
                      data-testid="input-email"
                    />
                    {emailTouched && !emailValid && email && (
                      <p className="text-xs text-destructive mt-1" data-testid="text-email-error">
                        {isAr ? "بريد إلكتروني غير صالح" : "Please enter a valid email"}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="phone">{isAr ? "رقم الهاتف" : "Mobile Number"} *</Label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 text-sm bg-muted border border-e-0 rounded-s-md text-muted-foreground">
                        +962
                      </span>
                      <Input
                        id="phone"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                        placeholder="7XXXXXXXX"
                        className="rounded-s-none"
                        data-testid="input-phone"
                      />
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-6" data-testid="card-delivery-method">
                <h2 className="font-bold text-lg mb-4">{isAr ? "طريقة التوصيل" : "Delivery Method"}</h2>
                <div className="space-y-3">
                  <label
                    className={`flex items-center gap-3 p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                      deliveryMethod === "delivery" ? "border-primary bg-primary/5" : "border-muted hover:border-muted-foreground/30"
                    }`}
                    data-testid="radio-delivery-method"
                  >
                    <input
                      type="radio"
                      name="deliveryMethod"
                      value="delivery"
                      checked={deliveryMethod === "delivery"}
                      onChange={() => setDeliveryMethod("delivery")}
                      className="sr-only"
                    />
                    <Truck className="h-5 w-5 text-primary flex-shrink-0" />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{isAr ? "توصيل للعنوان" : "Home Delivery"}</p>
                      <p className="text-xs text-muted-foreground">{isAr ? "يصلك لباب بيتك" : "Delivered to your doorstep"}</p>
                    </div>
                  </label>

                  {shippingConfig?.methods.pickup.enabled && (
                    <label
                      className={`flex items-center gap-3 p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                        deliveryMethod === "pickup" ? "border-primary bg-primary/5" : "border-muted hover:border-muted-foreground/30"
                      }`}
                      data-testid="radio-pickup-method"
                    >
                      <input
                        type="radio"
                        name="deliveryMethod"
                        value="pickup"
                        checked={deliveryMethod === "pickup"}
                        onChange={() => setDeliveryMethod("pickup")}
                        className="sr-only"
                      />
                      <Store className="h-5 w-5 text-green-600 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="font-medium text-sm">{isAr ? "استلام من الصيدلية" : "Store Pickup"}</p>
                        <p className="text-xs text-muted-foreground">
                          {isAr ? shippingConfig.pickupLocation.nameAr : shippingConfig.pickupLocation.nameEn}
                          {" — "}
                          <span className="text-green-600 font-medium">{isAr ? "مجاناً" : "FREE"}</span>
                        </p>
                      </div>
                    </label>
                  )}
                </div>
              </Card>

              {deliveryMethod === "delivery" && (
                <>
                  <Card className="p-6">
                    <h2 className="font-bold text-lg mb-4">{isAr ? "عنوان التوصيل" : "Delivery Address"}</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <Label>{isAr ? "المحافظة" : "Area (Governorate)"} *</Label>
                        <Select
                          value={governorate}
                          onValueChange={(v) => {
                            setGovernorate(v);
                            setCity("");
                            setCitySearch("");
                            const newZone = getZoneForGovernorate(v);
                            if (newZone === "zone2" && (deliverySpeed === "fast" || deliverySpeed === "express")) {
                              setDeliverySpeed("standard");
                            }
                          }}
                        >
                          <SelectTrigger data-testid="select-governorate">
                            <SelectValue placeholder={isAr ? "اختر المحافظة" : "Select governorate"} />
                          </SelectTrigger>
                          <SelectContent>
                            <div className="p-2">
                              <Input
                                placeholder={isAr ? "بحث..." : "Search..."}
                                value={govSearch}
                                onChange={(e) => setGovSearch(e.target.value)}
                                className="h-8 text-sm"
                                data-testid="input-gov-search"
                              />
                            </div>
                            {filteredGovs.map((g) => (
                              <SelectItem key={g.name} value={g.name} data-testid={`option-gov-${g.name}`}>
                                {isAr ? g.nameAr : g.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>{isAr ? "المدينة / الحي" : "City / Neighborhood"} *</Label>
                        <Select value={city} onValueChange={setCity} disabled={!governorate}>
                          <SelectTrigger data-testid="select-city">
                            <SelectValue placeholder={isAr ? "اختر المدينة" : "Select city"} />
                          </SelectTrigger>
                          <SelectContent>
                            <div className="p-2">
                              <Input
                                placeholder={isAr ? "بحث..." : "Search..."}
                                value={citySearch}
                                onChange={(e) => setCitySearch(e.target.value)}
                                className="h-8 text-sm"
                                data-testid="input-city-search"
                              />
                            </div>
                            {filteredCities.map((c) => (
                              <SelectItem key={c.name} value={c.name} data-testid={`option-city-${c.name}`}>
                                {isAr ? c.nameAr : c.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="sm:col-span-2">
                        <Label htmlFor="street">{isAr ? "اسم/رقم الشارع" : "Street Name/Number"} *</Label>
                        <Input
                          id="street"
                          value={street}
                          onChange={(e) => setStreet(e.target.value)}
                          placeholder={isAr ? "اسم أو رقم الشارع" : "Street name or number"}
                          data-testid="input-street"
                        />
                      </div>
                      <div>
                        <Label htmlFor="building">{isAr ? "اسم/رقم المبنى" : "Building Name/Number"}</Label>
                        <Input
                          id="building"
                          value={building}
                          onChange={(e) => setBuilding(e.target.value)}
                          placeholder={isAr ? "اسم أو رقم المبنى" : "Building name or number"}
                          data-testid="input-building"
                        />
                      </div>
                      <div>
                        <Label htmlFor="apartment">{isAr ? "شقة / طابق" : "Apartment / Floor"}</Label>
                        <Input
                          id="apartment"
                          value={apartment}
                          onChange={(e) => setApartment(e.target.value)}
                          placeholder={isAr ? "اختياري" : "Optional"}
                          data-testid="input-apartment"
                        />
                      </div>
                    </div>
                  </Card>

                  {governorate && shippingConfig && (
                    <Card className="p-6" data-testid="card-delivery-speed">
                      <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
                        <Zap className="h-5 w-5" />
                        {isAr ? "سرعة التوصيل" : "Delivery Speed"}
                      </h2>

                      {isFreeShipping && (
                        <div className="mb-4 p-3 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg flex items-center gap-2" data-testid="text-free-shipping-applied">
                          <Gift className="h-5 w-5 text-green-600 flex-shrink-0" />
                          <p className="text-sm text-green-700 dark:text-green-400 font-medium">
                            {isAr ? "🎉 شحن مجاني! طلبك يتجاوز الحد الأدنى" : "🎉 Free shipping! Your order qualifies"}
                          </p>
                        </div>
                      )}

                      <div className="space-y-3">
                        {availableSpeeds.map(({ speed, available, reason, reasonAr }) => {
                          const Icon = speedIcons[speed];
                          const price = shippingConfig.zonePricing[zone][speed];
                          const methodConfig = shippingConfig.methods[speed];
                          const isSelected = deliverySpeed === speed;

                          return (
                            <label
                              key={speed}
                              className={`flex items-start gap-3 p-4 rounded-lg border-2 transition-colors ${
                                !available
                                  ? "border-muted opacity-60 cursor-not-allowed"
                                  : isSelected
                                  ? "border-primary bg-primary/5 cursor-pointer"
                                  : "border-muted hover:border-muted-foreground/30 cursor-pointer"
                              }`}
                              data-testid={`radio-speed-${speed}`}
                            >
                              <input
                                type="radio"
                                name="deliverySpeed"
                                value={speed}
                                checked={isSelected}
                                onChange={() => available && setDeliverySpeed(speed)}
                                disabled={!available}
                                className="sr-only"
                              />
                              <Icon className={`h-5 w-5 mt-0.5 flex-shrink-0 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <p className="font-medium text-sm">{isAr ? methodConfig.labelAr : methodConfig.label}</p>
                                  {speed === "express" && <Badge className="bg-orange-500 text-xs">{isAr ? "أسرع" : "Fastest"}</Badge>}
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  {isAr ? methodConfig.descriptionAr : methodConfig.description}
                                </p>
                                {available && (
                                  <p className="text-xs text-primary/80 mt-1 flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {formatDeliveryEstimate(speed, zone, lang)}
                                  </p>
                                )}
                                {!available && (
                                  <p className="text-xs text-destructive mt-1 flex items-center gap-1">
                                    <AlertCircle className="h-3 w-3" />
                                    {isAr ? reasonAr : reason}
                                  </p>
                                )}
                              </div>
                              <div className="text-end flex-shrink-0">
                                {available ? (
                                  isFreeShipping ? (
                                    <div>
                                      <span className="text-xs line-through text-muted-foreground">{formatPrice(price)} JOD</span>
                                      <p className="text-sm font-bold text-green-600">{isAr ? "مجاناً" : "FREE"}</p>
                                    </div>
                                  ) : (
                                    <span className="text-sm font-bold">{formatPrice(price)} JOD</span>
                                  )
                                ) : (
                                  <Badge variant="secondary" className="text-xs">{isAr ? "غير متوفر" : "N/A"}</Badge>
                                )}
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </Card>
                  )}
                </>
              )}

              {deliveryMethod === "pickup" && shippingConfig && (
                <Card className="p-6" data-testid="card-pickup-info">
                  <h2 className="font-bold text-lg mb-3 flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    {isAr ? "موقع الاستلام" : "Pickup Location"}
                  </h2>
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <p className="font-medium text-sm">{isAr ? shippingConfig.pickupLocation.nameAr : shippingConfig.pickupLocation.nameEn}</p>
                    <p className="text-sm text-muted-foreground mt-1">{isAr ? shippingConfig.pickupLocation.addressAr : shippingConfig.pickupLocation.addressEn}</p>
                  </div>
                </Card>
              )}

              <Card className="p-6" data-testid="card-shipping-notes">
                <h2 className="font-bold text-lg mb-4">{isAr ? "ملاحظات التوصيل" : "Delivery Notes"}</h2>
                <Textarea
                  placeholder={isAr ? "أي ملاحظات إضافية للمندوب (اختياري)" : "Any special instructions for the delivery driver (optional)"}
                  value={shippingNotes}
                  onChange={(e) => setShippingNotes(e.target.value)}
                  rows={3}
                  data-testid="textarea-shipping-notes"
                />
              </Card>

              <Card className="p-6">
                <h2 className="font-bold text-lg mb-4">{isAr ? "طريقة الدفع" : "Payment Method"}</h2>
                <div className="space-y-3">
                  <label
                    className={`flex items-center gap-3 p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                      paymentMethod === "cod" ? "border-primary bg-primary/5" : "border-muted hover:border-muted-foreground/30"
                    }`}
                    data-testid="radio-payment-cod"
                  >
                    <input
                      type="radio"
                      name="payment"
                      value="cod"
                      checked={paymentMethod === "cod"}
                      onChange={() => setPaymentMethod("cod")}
                      className="sr-only"
                    />
                    <Banknote className="h-5 w-5 text-green-600 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{isAr ? "الدفع عند الاستلام" : "Cash on Delivery"}</p>
                      <p className="text-xs text-muted-foreground">{isAr ? "ادفع عند استلام طلبك" : "Pay when you receive your order"}</p>
                    </div>
                    {paymentMethod === "cod" && <Badge className="bg-primary">{isAr ? "افتراضي" : "Default"}</Badge>}
                  </label>

                  <label
                    className={`flex items-center gap-3 p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                      paymentMethod === "card" ? "border-primary bg-primary/5" : "border-muted hover:border-muted-foreground/30"
                    }`}
                    data-testid="radio-payment-card"
                    onClick={() => { setPaymentMethod("card"); setHyperpayCheckoutId(null); setHyperpayOrderId(null); }}
                  >
                    <input type="radio" name="payment" value="card" checked={paymentMethod === "card"} onChange={() => {}} className="sr-only" />
                    <CreditCard className="h-5 w-5 text-blue-600 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{isAr ? "بطاقة فيزا / ماستركارد" : "Visa / Mastercard"}</p>
                      <p className="text-xs text-muted-foreground">{isAr ? "دفع آمن عبر HyperPay" : "Secure payment via HyperPay"}</p>
                    </div>
                    <div className="flex gap-1">
                      <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Visa_Inc._logo.svg/800px-Visa_Inc._logo.svg.png" alt="Visa" className="h-5 object-contain" />
                      <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Mastercard-logo.svg/800px-Mastercard-logo.svg.png" alt="Mastercard" className="h-5 object-contain" />
                    </div>
                  </label>

                  <div
                    className="flex items-center gap-3 p-4 rounded-lg border-2 border-muted opacity-60 cursor-not-allowed"
                    data-testid="radio-payment-wallet"
                  >
                    <Wallet className="h-5 w-5 text-orange-600 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{isAr ? "محفظة إلكترونية" : "CliQ / Zain Cash"}</p>
                      <p className="text-xs text-muted-foreground">{isAr ? "قريباً" : "Coming soon"}</p>
                    </div>
                    <Badge variant="secondary">{isAr ? "قريباً" : "Soon"}</Badge>
                  </div>
                </div>
              </Card>

              {hyperpayCheckoutId && (
                <Card className="p-6" data-testid="card-hyperpay-widget">
                  <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-blue-600" />
                    {isAr ? "أدخل بيانات البطاقة" : "Enter Card Details"}
                  </h2>
                  <div className="flex items-center gap-2 mb-4 p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg">
                    <ShieldCheck className="h-4 w-4 text-blue-600 flex-shrink-0" />
                    <p className="text-xs text-blue-700 dark:text-blue-300">
                      {isAr ? "مدفوعاتك مشفرة وآمنة عبر HyperPay" : "Your payment is encrypted and secured by HyperPay"}
                    </p>
                  </div>
                  <div ref={hyperpayWidgetRef} data-testid="div-hyperpay-widget" />
                </Card>
              )}

              {!hyperpayCheckoutId && (
                <Button
                  size="lg"
                  className="w-full text-base"
                  disabled={!canSubmit || checkoutMutation.isPending || hyperpayInitMutation.isPending}
                  onClick={() => paymentMethod === "card" ? hyperpayInitMutation.mutate() : checkoutMutation.mutate()}
                  data-testid="button-place-order"
                >
                  {(checkoutMutation.isPending || hyperpayInitMutation.isPending) ? (
                    <>
                      <Loader2 className="h-4 w-4 me-2 animate-spin" />
                      {isAr ? "جاري المعالجة..." : "Processing..."}
                    </>
                  ) : paymentMethod === "card" ? (
                    <>
                      <CreditCard className="h-4 w-4 me-2" />
                      {isAr ? "المتابعة للدفع" : "Proceed to Payment"} — {formatPrice(total)} JOD
                    </>
                  ) : (
                    <>
                      <Truck className="h-4 w-4 me-2" />
                      {isAr ? "تأكيد الطلب" : "Place Order"} — {formatPrice(total)} JOD
                    </>
                  )}
                </Button>
              )}
            </div>

            <div className="hidden lg:block lg:col-span-2">
              <div className="sticky top-24">
                <Card className="p-6">{orderSummary}</Card>
              </div>
            </div>
          </div>
        </div>
      </section>

      <a
        href="https://wa.me/962790000000"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 end-6 z-50 bg-green-500 hover:bg-green-600 text-white rounded-full p-4 shadow-lg transition-colors flex items-center gap-2"
        data-testid="button-whatsapp-help"
      >
        <MessageCircle className="h-5 w-5" />
        <span className="text-sm font-medium hidden sm:inline">
          {isAr ? "تحتاج مساعدة؟" : "Need Help?"}
        </span>
      </a>
    </div>
  );
}
