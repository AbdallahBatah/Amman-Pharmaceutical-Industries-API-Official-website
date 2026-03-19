import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import { useCart } from "@/lib/cart";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";

export default function PaymentResult() {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const { clearCart } = useCart();
  const [, setLocation] = useLocation();
  const [status, setStatus] = useState<"loading" | "success" | "failed">("loading");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const resourcePath = params.get("resourcePath");
    const orderId = params.get("orderId");

    if (!resourcePath || !orderId) {
      setStatus("failed");
      setErrorMessage(isAr ? "معاملة غير صالحة" : "Invalid transaction");
      return;
    }

    fetch(`/api/payment/hyperpay/status?orderId=${encodeURIComponent(orderId)}&resourcePath=${encodeURIComponent(resourcePath)}`)
      .then(res => res.json())
      .then((data: { success: boolean; orderId?: string; message?: string }) => {
        if (data.success && data.orderId) {
          clearCart();
          setStatus("success");
          setTimeout(() => {
            setLocation(localePath("thank-you", lang, data.orderId));
          }, 1500);
        } else {
          setStatus("failed");
          setErrorMessage(data.message || (isAr ? "فشلت عملية الدفع" : "Payment was not successful"));
        }
      })
      .catch(() => {
        setStatus("failed");
        setErrorMessage(isAr ? "تعذر التحقق من الدفع" : "Could not verify payment");
      });
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <SEOHead title={isAr ? "نتيجة الدفع" : "Payment Result"} description="" noIndex />
      <div className="text-center max-w-md">
        {status === "loading" && (
          <>
            <Loader2 className="h-16 w-16 animate-spin text-primary mx-auto mb-4" />
            <h1 className="text-xl font-bold mb-2">
              {isAr ? "جارٍ التحقق من الدفع..." : "Verifying your payment..."}
            </h1>
            <p className="text-muted-foreground text-sm">
              {isAr ? "الرجاء الانتظار" : "Please wait"}
            </p>
          </>
        )}
        {status === "success" && (
          <>
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h1 className="text-xl font-bold mb-2">
              {isAr ? "تم الدفع بنجاح!" : "Payment Successful!"}
            </h1>
            <p className="text-muted-foreground text-sm">
              {isAr ? "جارٍ تحويلك..." : "Redirecting you..."}
            </p>
          </>
        )}
        {status === "failed" && (
          <>
            <XCircle className="h-16 w-16 text-destructive mx-auto mb-4" />
            <h1 className="text-xl font-bold mb-2">
              {isAr ? "فشل الدفع" : "Payment Failed"}
            </h1>
            <p className="text-muted-foreground text-sm mb-6">{errorMessage}</p>
            <div className="flex gap-3 justify-center">
              <Button onClick={() => window.history.back()} variant="outline">
                {isAr ? "المحاولة مجدداً" : "Try Again"}
              </Button>
              <Button onClick={() => setLocation(localePath("checkout", lang))}>
                {isAr ? "العودة إلى الدفع" : "Back to Checkout"}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
