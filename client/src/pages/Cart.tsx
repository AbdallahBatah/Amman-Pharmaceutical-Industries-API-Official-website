import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import { useCart } from "@/lib/cart";
import { Link } from "wouter";
import PageHero from "@/components/ui/PageHero";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ShoppingCart, Trash2, Plus, Minus, ArrowRight, Package } from "lucide-react";

export default function Cart() {
  const { lang } = useI18n();
  const { items, removeFromCart, updateQuantity, getSubtotal, clearCart } = useCart();
  const subtotal = getSubtotal();
  const isAr = lang === "ar";

  if (items.length === 0) {
    return (
      <div>
        <SEOHead title={isAr ? "سلة التسوق" : "Shopping Cart"} description="Review your cart items." noIndex />
        <PageHero
          title={isAr ? "سلة التسوق" : "Shopping Cart"}
          subtitle={isAr ? "سلتك فارغة" : "Your cart is empty"}
        />
        <section className="py-20">
          <div className="max-w-3xl mx-auto px-4 text-center">
            <Package className="h-16 w-16 text-muted-foreground/30 mx-auto mb-6" />
            <p className="text-muted-foreground mb-6">
              {isAr ? "لا توجد منتجات في سلة التسوق. تصفح منتجاتنا وأضف ما يناسبك." : "No items in your cart yet. Browse our products and add what you need."}
            </p>
            <Link href="/products">
              <Button data-testid="button-browse-products">
                <ShoppingCart className="h-4 w-4 me-2" />
                {isAr ? "تصفح المنتجات" : "Browse Products"}
              </Button>
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div>
      <SEOHead title={isAr ? "سلة التسوق" : "Shopping Cart"} description="Review your cart items." noIndex />
      <PageHero
        title={isAr ? "سلة التسوق" : "Shopping Cart"}
        subtitle={isAr ? `${items.length} منتج في سلتك` : `${items.length} item${items.length !== 1 ? "s" : ""} in your cart`}
      />

      <section className="py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="space-y-4 mb-8">
            {items.map((item) => (
              <Card key={item.productId} className="p-4" data-testid={`cart-item-${item.productId}`}>
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-md bg-gradient-to-br from-primary/5 to-primary/10 flex items-center justify-center flex-shrink-0">
                    <Package className="h-6 w-6 text-primary/30" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm line-clamp-1" data-testid={`text-cart-item-name-${item.productId}`}>
                      {isAr ? item.nameAr : item.nameEn}
                    </h3>
                    <p className="text-xs text-muted-foreground">{item.category}</p>
                    <p className="text-sm font-medium text-primary mt-1">
                      {(item.price / 100).toFixed(2)} JOD
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      data-testid={`button-decrease-${item.productId}`}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="text-sm font-medium w-8 text-center" data-testid={`text-quantity-${item.productId}`}>
                      {item.quantity}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      data-testid={`button-increase-${item.productId}`}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                  <div className="text-end w-20">
                    <p className="text-sm font-bold" data-testid={`text-line-total-${item.productId}`}>
                      {((item.price * item.quantity) / 100).toFixed(2)} JOD
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive"
                    onClick={() => removeFromCart(item.productId)}
                    data-testid={`button-remove-${item.productId}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-lg font-semibold">{isAr ? "المجموع الفرعي" : "Subtotal"}</span>
              <span className="text-xl font-bold text-primary" data-testid="text-cart-subtotal">
                {(subtotal / 100).toFixed(2)} JOD
              </span>
            </div>
            <p className="text-xs text-muted-foreground mb-6">
              {isAr ? "الشحن والضريبة سيتم احتسابها عند الدفع" : "Shipping and tax calculated at checkout"}
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                variant="outline"
                onClick={clearCart}
                data-testid="button-clear-cart"
              >
                <Trash2 className="h-4 w-4 me-2" />
                {isAr ? "تفريغ السلة" : "Clear Cart"}
              </Button>
              <Link href="/checkout" className="flex-1">
                <Button className="w-full" size="lg" data-testid="button-proceed-checkout">
                  {isAr ? "المتابعة للدفع" : "Proceed to Checkout"}
                  <ArrowRight className="h-4 w-4 ms-2" />
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
