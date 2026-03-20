import { useCart } from "@/lib/cart";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { getQueryFn } from "@/lib/queryClient";
import { Link } from "wouter";
import { X, Plus, Minus, Trash2, ShoppingCart, Package, Gift, Truck, ArrowRight } from "lucide-react";
import type { ShippingConfig } from "@shared/shipping";

function formatPrice(cents: number) {
  return (cents / 100).toFixed(2);
}

export default function CartDrawer() {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const { items, removeFromCart, updateQuantity, getSubtotal, isDrawerOpen, closeDrawer } = useCart();
  const subtotal = getSubtotal();
  const checkoutHref = localePath("checkout", lang);

  const { data: shippingConfig } = useQuery<ShippingConfig>({
    queryKey: ["/api/shipping/config"],
    queryFn: getQueryFn({ on401: "returnNull" }),
  });

  const freeEnabled = shippingConfig?.freeShipping.enabled;
  const threshold = shippingConfig?.freeShipping.threshold || 0;
  const remaining = Math.max(0, threshold - subtotal);
  const progress = freeEnabled && threshold > 0 ? Math.min(100, (subtotal / threshold) * 100) : 0;
  const qualifies = freeEnabled && subtotal >= threshold;

  if (!isDrawerOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm transition-opacity"
        onClick={closeDrawer}
        data-testid="cart-drawer-overlay"
      />

      {/* Drawer */}
      <div
        className={`fixed top-0 bottom-0 z-50 flex flex-col w-full max-w-[420px] bg-background shadow-2xl transition-transform duration-300
          ${isAr ? "left-0 border-r" : "right-0 border-l"}`}
        dir={isAr ? "rtl" : "ltr"}
        data-testid="cart-drawer"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <div className="flex items-center gap-2.5">
            <ShoppingCart className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold">
              {isAr ? "سلة التسوق" : "Your Cart"}
            </h2>
            {items.length > 0 && (
              <span className="bg-primary text-primary-foreground text-xs font-bold px-2 py-0.5 rounded-full">
                {items.reduce((s, i) => s + i.quantity, 0)}
              </span>
            )}
          </div>
          <button
            onClick={closeDrawer}
            className="rounded-full p-1.5 hover:bg-muted transition-colors"
            data-testid="button-close-cart-drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        {freeEnabled && items.length > 0 && (
          <div className="px-5 py-3 bg-muted/30 border-b">
            <div className="flex items-center gap-2 mb-2">
              {qualifies
                ? <Gift className="h-4 w-4 text-green-600 shrink-0" />
                : <Truck className="h-4 w-4 text-primary shrink-0" />
              }
              <p className="text-xs font-medium">
                {qualifies ? (
                  <span className="text-green-600">{isAr ? "🎉 طلبك مؤهل للشحن المجاني!" : "🎉 You qualify for FREE shipping!"}</span>
                ) : (
                  <span>{isAr ? `أضف ${formatPrice(remaining)} د.أ للشحن المجاني` : `Add ${formatPrice(remaining)} JOD for free shipping`}</span>
                )}
              </p>
            </div>
            <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${qualifies ? "bg-green-500" : "bg-primary"}`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-center py-16">
              <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center">
                <ShoppingCart className="h-9 w-9 text-muted-foreground/40" />
              </div>
              <div>
                <p className="font-semibold text-foreground mb-1">
                  {isAr ? "سلتك فارغة" : "Your cart is empty"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {isAr ? "أضف منتجات من المتجر" : "Add items from our shop to get started"}
                </p>
              </div>
              <Button size="sm" onClick={closeDrawer} data-testid="button-continue-shopping">
                {isAr ? "تصفح المنتجات" : "Browse Products"}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.productId}
                  className="flex gap-3 p-3 rounded-xl border bg-card hover:border-primary/20 transition-colors"
                  data-testid={`drawer-item-${item.productId}`}
                >
                  {/* Image */}
                  <div className="h-16 w-16 rounded-lg bg-muted/50 flex items-center justify-center shrink-0 overflow-hidden">
                    {item.image ? (
                      <img src={item.image} alt={item.nameEn} className="h-full w-full object-contain p-1" />
                    ) : (
                      <Package className="h-6 w-6 text-muted-foreground/40" />
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold leading-tight line-clamp-2" data-testid={`drawer-item-name-${item.productId}`}>
                      {isAr ? item.nameAr : item.nameEn}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.category}</p>
                    <p className="text-sm font-bold text-primary mt-1">
                      {formatPrice(item.price * item.quantity)} JOD
                    </p>
                  </div>

                  {/* Qty + Remove */}
                  <div className="flex flex-col items-end justify-between gap-2 shrink-0">
                    <button
                      onClick={() => removeFromCart(item.productId)}
                      className="text-muted-foreground hover:text-destructive transition-colors p-0.5"
                      data-testid={`drawer-remove-${item.productId}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <div className="flex items-center gap-1.5 border rounded-lg px-1 py-0.5">
                      <button
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        className="h-6 w-6 flex items-center justify-center rounded hover:bg-muted transition-colors"
                        data-testid={`drawer-decrease-${item.productId}`}
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="text-sm font-semibold w-5 text-center" data-testid={`drawer-qty-${item.productId}`}>
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        className="h-6 w-6 flex items-center justify-center rounded hover:bg-muted transition-colors"
                        disabled={item.stock !== undefined && item.stock > 0 && item.quantity >= item.stock}
                        data-testid={`drawer-increase-${item.productId}`}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="px-5 py-4 border-t bg-muted/20 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{isAr ? "المجموع الفرعي" : "Subtotal"}</span>
              <span className="text-xl font-bold text-primary" data-testid="drawer-subtotal">
                {formatPrice(subtotal)} JOD
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {isAr ? "الشحن والضريبة تُحتسب عند الدفع" : "Shipping & taxes calculated at checkout"}
            </p>
            <Link href={checkoutHref} onClick={closeDrawer}>
              <Button
                className="w-full h-12 text-base font-bold bg-[#8B1E2B] hover:bg-[#7a1a25] text-white"
                data-testid="drawer-checkout-button"
              >
                {isAr ? "إتمام الشراء" : "Proceed to Checkout"}
                <ArrowRight className="h-4 w-4 ms-2" />
              </Button>
            </Link>
            <button
              onClick={closeDrawer}
              className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors py-1"
              data-testid="button-continue-shopping-2"
            >
              {isAr ? "← متابعة التسوق" : "← Continue Shopping"}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
