import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, ShoppingCart, Package, ExternalLink, Bot } from "lucide-react";
import { useCart } from "@/lib/cart";
import { useToast } from "@/hooks/use-toast";
import type { Product } from "@shared/schema";
import DOMPurify from "dompurify";
import ProductAIChat from "@/components/ProductAIChat";

type ProductDetail = Product & { categoryIds?: string[] };

export default function ProductDetail() {
  const params = useParams<{ slug: string }>();
  const [, navigate] = useLocation();
  const { lang, t } = useI18n();
  const { addToCart } = useCart();
  const { toast } = useToast();
  const [showAI, setShowAI] = useState(false);

  const { data: product, isLoading, isError } = useQuery<ProductDetail>({
    queryKey: ["/api/products/slug", params.slug],
    queryFn: () => fetch(`/api/products/slug/${params.slug}`).then(r => {
      if (!r.ok) throw new Error("Not found");
      return r.json();
    }),
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid md:grid-cols-2 gap-8">
          <Skeleton className="aspect-square rounded-xl" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center space-y-4">
        <Package className="h-12 w-12 mx-auto text-muted-foreground" />
        <h1 className="text-2xl font-bold">
          {lang === "ar" ? "المنتج غير موجود" : "Product not found"}
        </h1>
        <Button onClick={() => navigate(localePath("products", lang))}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          {lang === "ar" ? "العودة إلى المنتجات" : "Back to Products"}
        </Button>
      </div>
    );
  }

  const name = lang === "ar" ? product.nameAr : product.nameEn;
  const description = lang === "ar" ? product.descriptionAr : product.descriptionEn;
  const details = lang === "ar" ? product.detailsAr : product.detailsEn;
  const canonicalBase = "https://ammanpharma.com";
  const canonicalEn = `${canonicalBase}/en/product/${product.slug}`;
  const canonicalAr = `${canonicalBase}/ar/منتج/${product.slug}`;
  const canonical = lang === "ar" ? canonicalAr : canonicalEn;
  const ogImage = product.image?.startsWith("http") ? product.image : product.image ? `${canonicalBase}${product.image}` : undefined;

  const discountedPrice = product.price && (product.discountPercent ?? 0) > 0
    ? Math.round(product.price * (100 - (product.discountPercent ?? 0)) / 100)
    : product.price;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": product.nameEn,
    "description": product.seoDescription || product.descriptionEn || "",
    "brand": {
      "@type": "Brand",
      "name": "Amman Pharmaceutical Industries",
    },
    "manufacturer": {
      "@type": "Organization",
      "name": "Amman Pharmaceutical Industries (API)",
      "url": canonicalBase,
    },
    "image": ogImage || "",
    "url": canonicalEn,
    ...(product.isForSale && discountedPrice ? {
      "offers": {
        "@type": "Offer",
        "price": (discountedPrice / 100).toFixed(2),
        "priceCurrency": "JOD",
        "availability": product.status === "active" && (product.stock ?? 0) > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
        "seller": {
          "@type": "Organization",
          "name": "Amman Pharmaceutical Industries",
        },
      },
    } : {}),
    "category": product.category,
  };

  function handleAddToCart() {
    if (!product) return;
    addToCart(product as any, 1);
    toast({
      title: lang === "ar" ? "تمت الإضافة إلى السلة" : "Added to cart",
      description: name,
    });
  }

  return (
    <>
      <SEOHead
        title={product.seoTitle || `${product.nameEn} | ${product.category} | Amman Pharma`}
        description={product.seoDescription || description?.replace(/<[^>]*>/g, "").slice(0, 160) || undefined}
        canonical={canonical}
        alternates={[
          { hreflang: "en", href: canonicalEn },
          { hreflang: "ar", href: canonicalAr },
        ]}
        ogImage={ogImage}
        ogType="product"
        jsonLd={jsonLd}
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8" dir={lang === "ar" ? "rtl" : "ltr"}>
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-8" data-testid="breadcrumb-product">
          <button
            onClick={() => navigate(localePath("products", lang))}
            className="hover:text-foreground transition-colors"
            data-testid="link-breadcrumb-products"
          >
            {lang === "ar" ? "المنتجات" : "Products"}
          </button>
          <span>/</span>
          <span className="text-foreground font-medium truncate">{name}</span>
        </nav>

        <div className="grid md:grid-cols-2 gap-10">
          {/* Image */}
          <div className="flex items-start justify-center">
            {product.image ? (
              <div className="relative w-full max-w-sm aspect-square rounded-2xl overflow-hidden border bg-muted/30">
                <img
                  src={product.image}
                  alt={product.imageAlt || `${product.nameEn} - ${product.category} by Amman Pharmaceutical Industries`}
                  className="w-full h-full object-contain p-4"
                  data-testid="img-product-detail"
                />
                {(product.discountPercent ?? 0) > 0 && (
                  <div className="absolute top-3 left-3 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full" data-testid="badge-discount">
                    -{product.discountPercent}%
                  </div>
                )}
              </div>
            ) : (
              <div className="w-full max-w-sm aspect-square rounded-2xl border bg-muted/30 flex items-center justify-center">
                <Package className="h-20 w-20 text-muted-foreground/40" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="space-y-5">
            <div>
              <Badge variant="secondary" className="mb-3 text-xs" data-testid="badge-category">
                {product.category}
              </Badge>
              <h1 className="text-3xl font-bold leading-tight mb-1" data-testid="text-product-name">
                {name}
              </h1>
              {lang === "en" && product.nameAr && (
                <p className="text-muted-foreground text-sm" dir="rtl" data-testid="text-product-name-ar">
                  {product.nameAr}
                </p>
              )}
            </div>

            {/* Price */}
            {product.isForSale && product.price ? (
              <div className="flex items-baseline gap-3" data-testid="section-pricing">
                {(product.discountPercent ?? 0) > 0 ? (
                  <>
                    <span className="text-2xl font-bold text-primary" data-testid="text-discounted-price">
                      {((discountedPrice ?? 0) / 100).toFixed(2)} JOD
                    </span>
                    <span className="text-muted-foreground line-through text-base" data-testid="text-original-price">
                      {(product.price / 100).toFixed(2)} JOD
                    </span>
                  </>
                ) : (
                  <span className="text-2xl font-bold text-primary" data-testid="text-price">
                    {(product.price / 100).toFixed(2)} JOD
                  </span>
                )}
              </div>
            ) : null}

            {/* Description */}
            {description && (
              <div
                className="text-muted-foreground leading-relaxed prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(description) }}
                data-testid="text-product-description"
              />
            )}

            {/* CTA */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              {product.isForSale && product.status === "active" ? (
                <Button
                  size="lg"
                  className="flex-1"
                  onClick={handleAddToCart}
                  disabled={(product.stock ?? 0) === 0}
                  data-testid="button-add-to-cart"
                >
                  <ShoppingCart className="mr-2 h-5 w-5" />
                  {(product.stock ?? 0) === 0
                    ? (lang === "ar" ? "نفذ المخزون" : "Out of Stock")
                    : (lang === "ar" ? "أضف إلى السلة" : "Add to Cart")}
                </Button>
              ) : (
                <Button
                  size="lg"
                  variant="outline"
                  className="flex-1"
                  onClick={() => navigate(localePath("contact", lang))}
                  data-testid="button-inquire"
                >
                  <ExternalLink className="mr-2 h-5 w-5" />
                  {product.buttonTextOverride || (lang === "ar" ? "تواصل معنا" : "Inquire Now")}
                </Button>
              )}
              <Button
                size="lg"
                variant={showAI ? "default" : "outline"}
                onClick={() => setShowAI(!showAI)}
                data-testid="button-ask-ai"
              >
                <Bot className="mr-2 h-5 w-5" />
                {lang === "ar" ? "اسأل الذكاء" : "Ask AI"}
              </Button>
              <Button
                size="lg"
                variant="ghost"
                onClick={() => navigate(localePath("products", lang))}
                data-testid="button-back"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                {lang === "ar" ? "العودة" : "Back"}
              </Button>
            </div>

            {/* AI Chat panel */}
            {showAI && (
              <div className="mt-4 border rounded-lg overflow-hidden" data-testid="section-ai-chat">
                <ProductAIChat product={product} lang={lang} />
              </div>
            )}
          </div>
        </div>

        {/* Details */}
        {details && (
          <div className="mt-12 border-t pt-8">
            <h2 className="text-xl font-semibold mb-4" data-testid="heading-details">
              {lang === "ar" ? "تفاصيل المنتج" : "Product Details"}
            </h2>
            <div
              className="prose prose-sm max-w-none text-muted-foreground"
              dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(details) }}
              data-testid="text-product-details"
            />
          </div>
        )}
      </div>
    </>
  );
}
