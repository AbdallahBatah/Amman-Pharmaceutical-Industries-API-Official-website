import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle, Printer, ShoppingCart, Package, Copy, MapPin, Truck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Order } from "@shared/schema";

function formatPrice(cents: number) {
  return (cents / 100).toFixed(2);
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export default function ThankYou() {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const productsHref = localePath("products", lang);
  const [, paramsEn] = useRoute("/en/thank-you/:orderId");
  const [, paramsAr] = useRoute("/ar/شكراً/:orderId");
  const params = paramsEn || paramsAr;
  const orderId = params?.orderId;
  const { toast } = useToast();

  const { data: order, isLoading } = useQuery<Order>({
    queryKey: ["/api/orders", orderId],
    queryFn: async () => {
      const res = await fetch(`/api/orders/${orderId}`);
      if (!res.ok) throw new Error("Order not found");
      return res.json();
    },
    enabled: !!orderId,
  });

  const handlePrint = () => {
    if (!order) return;
    const w = window.open("", "_blank");
    if (!w) return;

    const items = (order.items as Array<{ nameEn: string; nameAr: string; price: number; quantity: number }>) || [];
    const itemRows = items.map(
      (i) =>
        `<tr><td>${escapeHtml(isAr ? i.nameAr : i.nameEn)}</td><td>${i.quantity}</td><td>${formatPrice(i.price * i.quantity)} JOD</td></tr>`
    ).join("");

    const html = `<!DOCTYPE html>
<html><head><title>Receipt - ${order.trackingNumber || order.id.slice(0, 8)}</title>
<style>
  body{font-family:Arial,sans-serif;margin:40px;color:#333;}
  .header{display:flex;justify-content:space-between;margin-bottom:30px;}
  h1{font-size:24px;margin:0;color:#8b1a2b;}
  table{width:100%;border-collapse:collapse;margin:20px 0;}
  th,td{border:1px solid #ddd;padding:10px;text-align:left;}
  th{background:#f9f9f9;}
  .totals{margin-top:20px;}
  .totals div{display:flex;justify-content:space-between;padding:4px 0;}
  .total-final{font-size:18px;font-weight:bold;border-top:2px solid #333;padding-top:8px;margin-top:8px;}
  .footer{margin-top:40px;text-align:center;color:#888;font-size:12px;}
  @media print{body{margin:20px;}}
</style></head><body>
  <div class="header">
    <div><h1>Amman Pharmaceutical Industries</h1><p>Order Receipt</p></div>
    <div style="text-align:right;">
      <p><strong>Tracking:</strong> ${escapeHtml(order.trackingNumber || "N/A")}</p>
      <p><strong>Date:</strong> ${order.date ? new Date(order.date).toLocaleDateString() : new Date().toLocaleDateString()}</p>
    </div>
  </div>
  <div style="margin-bottom:20px;">
    <p><strong>Customer:</strong> ${escapeHtml(order.customerName)}</p>
    ${order.customerEmail ? `<p><strong>Email:</strong> ${escapeHtml(order.customerEmail)}</p>` : ""}
    ${order.customerPhone ? `<p><strong>Phone:</strong> ${escapeHtml(order.customerPhone)}</p>` : ""}
    ${order.governorate ? `<p><strong>Address:</strong> ${escapeHtml([order.street, order.building, order.city, order.governorate].filter(Boolean).join(", "))}</p>` : ""}
  </div>
  <table><thead><tr><th>Product</th><th>Qty</th><th>Total</th></tr></thead><tbody>${itemRows}</tbody></table>
  <div class="totals">
    <div><span>Subtotal:</span><span>${formatPrice(order.subtotal || 0)} JOD</span></div>
    <div><span>Shipping:</span><span>${formatPrice(order.shippingFee || 0)} JOD</span></div>
    <div><span>Tax:</span><span>${formatPrice(order.tax || 0)} JOD</span></div>
    ${(order.discount || 0) > 0 ? `<div style="color:green;"><span>Discount:</span><span>-${formatPrice(order.discount || 0)} JOD</span></div>` : ""}
    <div class="total-final"><span>Total:</span><span>${formatPrice(order.total)} JOD</span></div>
  </div>
  <div class="footer"><p>Thank you for your order!</p><p>Amman Pharmaceutical Industries - Jordan</p></div>
  <script>window.onload=function(){window.print();}</script>
</body></html>`;
    w.document.write(html);
    w.document.close();
  };

  if (isLoading) {
    return (
      <div className="py-20 max-w-3xl mx-auto px-4">
        <Skeleton className="h-8 w-64 mx-auto mb-4" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="py-20 text-center">
        <p className="text-muted-foreground mb-4">{isAr ? "لم يتم العثور على الطلب" : "Order not found"}</p>
        <Link href={productsHref}>
          <Button>{isAr ? "تصفح المنتجات" : "Browse Products"}</Button>
        </Link>
      </div>
    );
  }

  const items = (order.items as Array<{ nameEn: string; nameAr: string; price: number; quantity: number; category: string }>) || [];

  return (
    <div className="py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-100 mb-6">
            <CheckCircle className="h-10 w-10 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold mb-2" data-testid="text-thank-you-title">
            {isAr ? "شكراً لطلبك!" : "Thank You for Your Order!"}
          </h1>
          <p className="text-muted-foreground">
            {isAr ? "تم استلام طلبك بنجاح وسيتم معالجته قريباً" : "Your order has been received and will be processed shortly"}
          </p>
        </div>

        <Card className="p-6 mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <p className="text-sm text-muted-foreground">{isAr ? "رقم التتبع" : "Tracking Number"}</p>
              <div className="flex items-center gap-2">
                <p className="text-lg font-mono font-bold text-primary" data-testid="text-tracking-number">
                  {order.trackingNumber || order.id.slice(0, 8)}
                </p>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => {
                    navigator.clipboard.writeText(order.trackingNumber || order.id);
                    toast({ title: isAr ? "تم النسخ" : "Copied!" });
                  }}
                  data-testid="button-copy-tracking"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <Badge variant="secondary" className="text-sm">
              {order.status === "pending" ? (isAr ? "قيد المعالجة" : "Pending") : order.status}
            </Badge>
          </div>

          {order.governorate && (
            <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-md mb-6">
              <MapPin className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium">{isAr ? "عنوان التوصيل" : "Delivery Address"}</p>
                <p className="text-sm text-muted-foreground">
                  {[order.street, order.building, order.apartment, order.city, order.governorate].filter(Boolean).join(", ")}
                </p>
              </div>
              <div className="ms-auto flex items-center gap-2 text-sm">
                <Truck className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">{order.paymentMethod === "cod" ? (isAr ? "دفع عند الاستلام" : "COD") : order.paymentMethod}</span>
              </div>
            </div>
          )}

          <h3 className="font-semibold mb-3">{isAr ? "تفاصيل الطلب" : "Order Details"}</h3>
          <div className="space-y-3 mb-6">
            {items.map((item, idx) => (
              <div key={idx} className="flex items-center gap-3" data-testid={`thankyou-item-${idx}`}>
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
              <span>{formatPrice(order.subtotal || 0)} JOD</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>{isAr ? "الشحن" : "Shipping"}</span>
              <span>{formatPrice(order.shippingFee || 0)} JOD</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>{isAr ? "الضريبة" : "Tax"}</span>
              <span>{formatPrice(order.tax || 0)} JOD</span>
            </div>
            {(order.discount || 0) > 0 && (
              <div className="flex justify-between text-sm text-green-600">
                <span>{isAr ? "الخصم" : "Discount"} {order.couponCode ? `(${order.couponCode})` : ""}</span>
                <span>-{formatPrice(order.discount || 0)} JOD</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold border-t pt-2">
              <span>{isAr ? "الإجمالي" : "Total"}</span>
              <span className="text-primary" data-testid="text-order-total">{formatPrice(order.total)} JOD</span>
            </div>
          </div>
        </Card>

        <div className="flex flex-col sm:flex-row gap-3">
          <Button variant="outline" className="flex-1" onClick={handlePrint} data-testid="button-print-receipt">
            <Printer className="h-4 w-4 me-2" />
            {isAr ? "طباعة الإيصال" : "Print Receipt"}
          </Button>
          <Link href={productsHref} className="flex-1">
            <Button variant="default" className="w-full" data-testid="button-continue-shopping">
              <ShoppingCart className="h-4 w-4 me-2" />
              {isAr ? "متابعة التسوق" : "Continue Shopping"}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
