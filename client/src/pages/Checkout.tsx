import { useState, useMemo } from "react";
import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import { useCart } from "@/lib/cart";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { governorates } from "@/lib/jordan-locations";
import PageHero from "@/components/ui/PageHero";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
  CreditCard,
  Banknote,
  Wallet,
  Package,
  Tag,
  ChevronDown,
  ChevronUp,
  Loader2,
  MessageCircle,
  Clock,
} from "lucide-react";

const TAX_RATE = 0.16;

function formatPrice(cents: number) {
  return (cents / 100).toFixed(2);
}

export default function Checkout() {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const { items, getSubtotal, clearCart } = useCart();
  const [, setLocation] = useLocation();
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
  const [couponCode, setCouponCode] = useState("");
  const [couponDiscount, setCouponDiscount] = useState<{ type: string; value: number; code: string } | null>(null);
  const [couponError, setCouponError] = useState("");
  const [mobileOrderOpen, setMobileOrderOpen] = useState(false);
  const [govSearch, setGovSearch] = useState("");
  const [citySearch, setCitySearch] = useState("");

  const subtotal = getSubtotal();
  const selectedGov = governorates.find((g) => g.name === governorate);
  const shippingFee = selectedGov?.shippingFee || 0;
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

  const checkoutMutation = useMutation({
    mutationFn: () =>
      apiRequest("POST", "/api/checkout", {
        firstName,
        lastName,
        email,
        phone: `+962${phone}`,
        governorate,
        city,
        street,
        building,
        apartment,
        paymentMethod: "cod",
        couponCode: couponDiscount?.code || "",
        items: items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
        })),
      }),
    onSuccess: async (res) => {
      const data = await res.json();
      clearCart();
      setLocation(`/thank-you/${data.orderId}`);
    },
    onError: (err: Error) => {
      toast({ title: isAr ? "خطأ" : "Error", description: err.message, variant: "destructive" });
    },
  });

  const canSubmit =
    firstName && lastName && emailValid && phone.length >= 7 && governorate && city && street && !checkoutMutation.isPending;

  if (items.length === 0) {
    return (
      <div>
        <SEOHead title={isAr ? "الدفع" : "Checkout"} description="Complete your order." noIndex />
        <PageHero title={isAr ? "الدفع" : "Checkout"} subtitle={isAr ? "سلتك فارغة" : "Your cart is empty"} />
        <section className="py-20 text-center">
          <Button onClick={() => setLocation("/products")} data-testid="button-back-products">
            {isAr ? "تصفح المنتجات" : "Browse Products"}
          </Button>
        </section>
      </div>
    );
  }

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
          <span data-testid="text-checkout-shipping">{shippingFee ? `${formatPrice(shippingFee)} JOD` : (isAr ? "اختر المنطقة" : "Select area")}</span>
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

                {selectedGov && (
                  <div className="mt-4 p-3 bg-muted/50 rounded-md flex items-center gap-3" data-testid="text-delivery-estimate">
                    <Clock className="h-5 w-5 text-primary flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium">
                        {isAr ? "وقت التوصيل المقدر" : "Estimated Delivery"}
                      </p>
                      <p className="text-sm text-muted-foreground">{selectedGov.deliveryTime}</p>
                    </div>
                  </div>
                )}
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

                  <div
                    className="flex items-center gap-3 p-4 rounded-lg border-2 border-muted opacity-60 cursor-not-allowed"
                    data-testid="radio-payment-card"
                  >
                    <CreditCard className="h-5 w-5 text-blue-600 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{isAr ? "بطاقة ائتمان / خصم" : "Credit / Debit Card"}</p>
                      <p className="text-xs text-muted-foreground">{isAr ? "قريباً - Stripe / Checkout.com" : "Coming soon — Stripe / Checkout.com"}</p>
                    </div>
                    <Badge variant="secondary">{isAr ? "قريباً" : "Soon"}</Badge>
                  </div>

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

              <Button
                size="lg"
                className="w-full text-base"
                disabled={!canSubmit}
                onClick={() => checkoutMutation.mutate()}
                data-testid="button-place-order"
              >
                {checkoutMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 me-2 animate-spin" />
                    {isAr ? "جاري المعالجة..." : "Processing..."}
                  </>
                ) : (
                  <>
                    <Truck className="h-4 w-4 me-2" />
                    {isAr ? "تأكيد الطلب" : "Place Order"} — {formatPrice(total)} JOD
                  </>
                )}
              </Button>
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
