import { useState, useRef } from "react";
import { useParams, useLocation, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  ArrowLeft, ShoppingCart, Package, ExternalLink, Bot,
  Plus, Minus, CheckCircle2, Truck, Award, ChevronLeft, ChevronRight,
  Home, Share2, Mail,
} from "lucide-react";
import { SiWhatsapp, SiLinkedin } from "react-icons/si";
import { useCart } from "@/lib/cart";
import { useToast } from "@/hooks/use-toast";
import type { Product } from "@shared/schema";
import DOMPurify from "dompurify";
import ProductAIChat from "@/components/ProductAIChat";

type ProductDetail = Product & { categoryIds?: string[] };

function TrustBadges({ isAr, isForSale }: { isAr: boolean; isForSale: boolean }) {
  const badges = [
    { icon: <Award className="h-4 w-4 text-green-600" />, en: "GMP Certified", ar: "معتمد GMP", shopOnly: false },
    { icon: <CheckCircle2 className="h-4 w-4 text-blue-600" />, en: "Quality Guaranteed", ar: "جودة مضمونة", shopOnly: false },
    { icon: <Truck className="h-4 w-4 text-primary" />, en: "Fast Delivery", ar: "توصيل سريع", shopOnly: true },
  ].filter(b => !b.shopOnly || isForSale);
  return (
    <div className="flex flex-wrap gap-2 mt-4" data-testid="trust-badges">
      {badges.map((b, i) => (
        <div key={i} className="flex items-center gap-1.5 bg-muted/50 border border-border/60 rounded-full px-3 py-1.5 text-xs font-medium">
          {b.icon}
          <span>{isAr ? b.ar : b.en}</span>
        </div>
      ))}
    </div>
  );
}

function SocialShare({ url, name, isAr }: { url: string; name: string; isAr: boolean }) {
  const encoded = encodeURIComponent(url);
  const text = encodeURIComponent(isAr ? `اكتشف ${name} من عمان فارما` : `Check out ${name} by Amman Pharma`);
  return (
    <div className="flex items-center gap-2 mt-3" data-testid="social-share">
      <span className="text-xs text-muted-foreground flex items-center gap-1">
        <Share2 className="h-3 w-3" />
        {isAr ? "شارك:" : "Share:"}
      </span>
      <a
        href={`https://wa.me/?text=${text}%20${encoded}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center h-7 w-7 rounded-full bg-green-500 hover:bg-green-600 text-white transition-colors"
        title="WhatsApp"
        data-testid="share-whatsapp"
      >
        <SiWhatsapp className="h-3.5 w-3.5" />
      </a>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center h-7 w-7 rounded-full bg-[#0077b5] hover:bg-[#006399] text-white transition-colors"
        title="LinkedIn"
        data-testid="share-linkedin"
      >
        <SiLinkedin className="h-3.5 w-3.5" />
      </a>
      <a
        href={`mailto:?subject=${encodeURIComponent(name)}&body=${text}%20${encoded}`}
        className="flex items-center justify-center h-7 w-7 rounded-full bg-muted hover:bg-muted/80 border transition-colors"
        title="Email"
        data-testid="share-email"
      >
        <Mail className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}

function ImageZoom({ src, alt }: { src: string; alt: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(false);
  const [pos, setPos] = useState({ x: 50, y: 50 });

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setPos({ x, y });
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-sm aspect-square rounded-2xl overflow-hidden border bg-muted/30 cursor-zoom-in select-none"
      onMouseEnter={() => setZoom(true)}
      onMouseLeave={() => setZoom(false)}
      onMouseMove={handleMove}
      data-testid="product-image-zoom"
    >
      <img
        src={src}
        alt={alt}
        className="w-full h-full object-contain p-4 transition-transform duration-100"
        style={zoom ? { transform: "scale(2.2)", transformOrigin: `${pos.x}% ${pos.y}%` } : undefined}
        draggable={false}
        data-testid="img-product-detail"
      />
      {!zoom && (
        <div className="absolute bottom-2 right-2 text-[10px] text-muted-foreground bg-background/80 px-1.5 py-0.5 rounded-full border">
          Hover to zoom
        </div>
      )}
    </div>
  );
}

function RelatedProducts({ category, excludeId, lang }: { category: string; excludeId: string; lang: string }) {
  const isAr = lang === "ar";
  const { addToCart, openDrawer } = useCart();
  const { data: all } = useQuery<ProductDetail[]>({
    queryKey: ["/api/products"],
  });
  const related = (all || [])
    .filter((p) => p.category === category && p.id !== excludeId && p.status === "active")
    .slice(0, 8);

  const scrollRef = useRef<HTMLDivElement>(null);
  function scroll(dir: "left" | "right") {
    if (!scrollRef.current) return;
    const amount = 280;
    scrollRef.current.scrollBy({ left: dir === "left" ? -amount : amount, behavior: "smooth" });
  }

  if (!related.length) return null;

  return (
    <div className="mt-16" data-testid="related-products">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold">
          {isAr ? "قد يعجبك أيضاً" : "You May Also Like"}
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => scroll("left")}
            className="h-8 w-8 rounded-full border flex items-center justify-center hover:bg-muted transition-colors"
            data-testid="related-scroll-left"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => scroll("right")}
            className="h-8 w-8 rounded-full border flex items-center justify-center hover:bg-muted transition-colors"
            data-testid="related-scroll-right"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto pb-4 scroll-smooth"
        style={{ scrollbarWidth: "none" }}
      >
        {related.map((p) => {
          const name = isAr ? p.nameAr : p.nameEn;
          const slug = localePath("", lang) + (isAr ? `منتج/${p.slug}` : `product/${p.slug}`);
          const discounted = p.price && (p.discountPercent ?? 0) > 0
            ? Math.round(p.price * (100 - (p.discountPercent ?? 0)) / 100)
            : p.price;
          return (
            <div
              key={p.id}
              className="shrink-0 w-52 border rounded-xl p-3 hover:border-primary/30 hover:shadow-sm transition-all bg-card"
              data-testid={`related-product-${p.id}`}
            >
              <Link href={slug}>
                <div className="aspect-square bg-muted/30 rounded-lg overflow-hidden mb-3 cursor-pointer">
                  {p.image ? (
                    <img src={p.image} alt={name} className="w-full h-full object-contain p-2" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package className="h-8 w-8 text-muted-foreground/30" />
                    </div>
                  )}
                </div>
              </Link>
              <Badge variant="secondary" className="text-[10px] mb-1.5">{p.category}</Badge>
              <Link href={slug}>
                <p className="text-sm font-semibold line-clamp-2 leading-tight hover:text-primary transition-colors cursor-pointer mb-2">
                  {name}
                </p>
              </Link>
              {p.isForSale && discounted ? (
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-primary">
                    {(discounted / 100).toFixed(2)} JOD
                  </span>
                  {p.isForSale && p.status === "active" && (p.stock ?? 0) > 0 && (
                    <button
                      onClick={() => {
                        addToCart({
                          productId: p.id,
                          nameEn: p.nameEn,
                          nameAr: p.nameAr,
                          price: discounted ?? p.price ?? 0,
                          image: p.image,
                          category: p.category,
                          stock: p.stock ?? 0,
                        });
                        openDrawer();
                      }}
                      className="h-7 w-7 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground flex items-center justify-center transition-colors"
                      data-testid={`related-add-cart-${p.id}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const [, navigate] = useLocation();
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const { addToCart, openDrawer } = useCart();
  const { toast } = useToast();
  const [showAI, setShowAI] = useState(false);
  const [qty, setQty] = useState(1);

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
      <div className="max-w-5xl mx-auto px-4 py-12 space-y-6">
        <Skeleton className="h-6 w-64" />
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
          {isAr ? "المنتج غير موجود" : "Product not found"}
        </h1>
        <Button onClick={() => navigate(localePath("products", lang))}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          {isAr ? "العودة إلى المنتجات" : "Back to Products"}
        </Button>
      </div>
    );
  }

  const name = isAr ? product.nameAr : product.nameEn;
  const description = isAr ? product.descriptionAr : product.descriptionEn;
  const details = isAr ? product.detailsAr : product.detailsEn;

  const canonicalBase = "https://ammanpharma.com";
  const canonicalEn = `${canonicalBase}/en/product/${product.slug}`;
  const canonicalAr = `${canonicalBase}/ar/منتج/${product.slug}`;
  const canonical = isAr ? canonicalAr : canonicalEn;
  const shareUrl = canonical;
  const ogImage = product.image?.startsWith("http") ? product.image : product.image ? `${canonicalBase}${product.image}` : undefined;

  const discountedPrice = product.price && (product.discountPercent ?? 0) > 0
    ? Math.round(product.price * (100 - (product.discountPercent ?? 0)) / 100)
    : product.price;

  const maxQty = product.stock && product.stock > 0 ? product.stock : 99;
  const inStock = product.status === "active" && (product.stock ?? 0) > 0;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": product.nameEn,
    "description": product.seoDescription || product.descriptionEn || "",
    "brand": { "@type": "Brand", "name": "Amman Pharmaceutical Industries" },
    "manufacturer": { "@type": "Organization", "name": "Amman Pharmaceutical Industries (API)", "url": canonicalBase },
    "image": ogImage || "",
    "url": canonicalEn,
    ...(product.isForSale && discountedPrice ? {
      "offers": {
        "@type": "Offer",
        "price": (discountedPrice / 100).toFixed(2),
        "priceCurrency": "JOD",
        "availability": inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        "seller": { "@type": "Organization", "name": "Amman Pharmaceutical Industries" },
      },
    } : {}),
    "category": product.category,
  };

  function handleAddToCart() {
    if (!product) return;
    addToCart({
      productId: product.id,
      nameEn: product.nameEn,
      nameAr: product.nameAr,
      price: discountedPrice ?? product.price ?? 0,
      image: product.image,
      category: product.category,
      stock: product.stock ?? 0,
    }, qty);
    openDrawer();
  }

  const detailsHtml = details ? DOMPurify.sanitize(details) : "";
  const descHtml = description ? DOMPurify.sanitize(description) : "";

  const hasUsageSection = detailsHtml.toLowerCase().includes("how to use") ||
    detailsHtml.toLowerCase().includes("direction") ||
    detailsHtml.toLowerCase().includes("dosage") ||
    detailsHtml.toLowerCase().includes("طريقة") ||
    detailsHtml.toLowerCase().includes("استعمال");

  const hasSpecsSection = detailsHtml.toLowerCase().includes("volume") ||
    detailsHtml.toLowerCase().includes("concentration") ||
    detailsHtml.toLowerCase().includes("storage") ||
    detailsHtml.toLowerCase().includes("ingredient") ||
    detailsHtml.toLowerCase().includes("مكون");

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

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8" dir={isAr ? "rtl" : "ltr"}>

        {/* Breadcrumb */}
        <nav className="flex items-center flex-wrap gap-1 text-sm text-muted-foreground mb-8" data-testid="breadcrumb-product">
          <Link href={localePath("", lang)}>
            <span className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer" data-testid="breadcrumb-home">
              <Home className="h-3.5 w-3.5" />
              {isAr ? "الرئيسية" : "Home"}
            </span>
          </Link>
          <span className="text-border">/</span>
          <Link href={localePath("products", lang)}>
            <span className="hover:text-foreground transition-colors cursor-pointer" data-testid="breadcrumb-products">
              {isAr ? "المنتجات" : "Products"}
            </span>
          </Link>
          <span className="text-border">/</span>
          <span
            className="hover:text-foreground transition-colors cursor-pointer"
            onClick={() => navigate(`${localePath("products", lang)}?category=${encodeURIComponent(product.category)}`)}
            data-testid="breadcrumb-category"
          >
            {product.category}
          </span>
          <span className="text-border">/</span>
          <span className="text-foreground font-medium truncate max-w-[180px]" data-testid="breadcrumb-current">
            {name}
          </span>
        </nav>

        {/* Main Grid */}
        <div className="grid md:grid-cols-2 gap-10">

          {/* Image */}
          <div className="flex items-start justify-center">
            {product.image ? (
              <div className="relative w-full max-w-sm">
                <ImageZoom
                  src={product.image}
                  alt={product.imageAlt || `${product.nameEn} - ${product.category} by Amman Pharmaceutical Industries`}
                />
                {(product.discountPercent ?? 0) > 0 && (
                  <div className="absolute top-3 start-3 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full z-10" data-testid="badge-discount">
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
          <div className="space-y-4">
            <div>
              <Badge variant="secondary" className="mb-3 text-xs" data-testid="badge-category">
                {product.category}
              </Badge>
              <h1 className="text-3xl font-bold leading-tight mb-1" data-testid="text-product-name">
                {name}
              </h1>
              {!isAr && product.nameAr && (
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
                    <span className="text-3xl font-bold text-primary" data-testid="text-discounted-price">
                      {((discountedPrice ?? 0) / 100).toFixed(2)} <span className="text-lg">JOD</span>
                    </span>
                    <span className="text-muted-foreground line-through text-base" data-testid="text-original-price">
                      {(product.price / 100).toFixed(2)} JOD
                    </span>
                    <Badge className="bg-red-500 hover:bg-red-500 text-white text-xs">
                      -{product.discountPercent}%
                    </Badge>
                  </>
                ) : (
                  <span className="text-3xl font-bold text-primary" data-testid="text-price">
                    {(product.price / 100).toFixed(2)} <span className="text-lg">JOD</span>
                  </span>
                )}
              </div>
            ) : null}

            {/* Description preview */}
            {description && (
              <div
                className="text-muted-foreground leading-relaxed prose prose-sm max-w-none line-clamp-4"
                dangerouslySetInnerHTML={{ __html: descHtml }}
                data-testid="text-product-description-preview"
              />
            )}

            {/* Quantity + Add to Cart */}
            {product.isForSale && product.status === "active" && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-3" data-testid="quantity-selector">
                  <span className="text-sm font-medium">{isAr ? "الكمية:" : "Quantity:"}</span>
                  <div className="flex items-center border rounded-lg overflow-hidden">
                    <button
                      className="h-9 w-9 flex items-center justify-center hover:bg-muted transition-colors disabled:opacity-40"
                      onClick={() => setQty(q => Math.max(1, q - 1))}
                      disabled={qty <= 1}
                      data-testid="button-qty-decrease"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="h-9 px-4 flex items-center justify-center text-sm font-bold border-x min-w-[3rem] text-center" data-testid="text-qty">
                      {qty}
                    </span>
                    <button
                      className="h-9 w-9 flex items-center justify-center hover:bg-muted transition-colors disabled:opacity-40"
                      onClick={() => setQty(q => Math.min(maxQty, q + 1))}
                      disabled={qty >= maxQty}
                      data-testid="button-qty-increase"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {product.stock !== null && product.stock !== undefined && product.stock <= 10 && product.stock > 0 && (
                    <span className="text-xs text-amber-600 font-medium">
                      {isAr ? `${product.stock} متبقي فقط` : `Only ${product.stock} left`}
                    </span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <Button
                    size="lg"
                    className="flex-1 h-12 text-base font-bold bg-[#8B1E2B] hover:bg-[#7a1a25] text-white"
                    onClick={handleAddToCart}
                    disabled={!inStock}
                    data-testid="button-add-to-cart"
                  >
                    <ShoppingCart className="me-2 h-5 w-5" />
                    {!inStock
                      ? (isAr ? "نفذ المخزون" : "Out of Stock")
                      : (isAr ? "أضف إلى السلة" : "Add to Cart")}
                  </Button>
                  <Button
                    size="lg"
                    variant={showAI ? "default" : "outline"}
                    className="h-12"
                    onClick={() => setShowAI(!showAI)}
                    data-testid="button-ask-ai"
                  >
                    <Bot className="me-2 h-5 w-5" />
                    {isAr ? "اسأل الذكاء" : "Ask AI"}
                  </Button>
                </div>
              </div>
            )}

            {/* Non-sale CTA */}
            {(!product.isForSale || product.status !== "active") && (
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <Button
                  size="lg"
                  variant="outline"
                  className="flex-1"
                  onClick={() => navigate(localePath("contact", lang))}
                  data-testid="button-inquire"
                >
                  <ExternalLink className="me-2 h-5 w-5" />
                  {product.buttonTextOverride || (isAr ? "تواصل معنا" : "Inquire Now")}
                </Button>
                <Button
                  size="lg"
                  variant={showAI ? "default" : "outline"}
                  onClick={() => setShowAI(!showAI)}
                  data-testid="button-ask-ai"
                >
                  <Bot className="me-2 h-5 w-5" />
                  {isAr ? "اسأل الذكاء" : "Ask AI"}
                </Button>
              </div>
            )}

            {/* Trust Badges */}
            <TrustBadges isAr={isAr} isForSale={!!product.isForSale} />

            {/* Social Share */}
            <SocialShare url={shareUrl} name={name || product.nameEn} isAr={isAr} />

            {/* AI Chat */}
            {showAI && (
              <div className="mt-2 border rounded-xl overflow-hidden shadow-sm" data-testid="section-ai-chat">
                <ProductAIChat product={product} lang={lang} />
              </div>
            )}
          </div>
        </div>

        {/* Tabs: Description / Specifications / Usage */}
        {(description || details) && (
          <div className="mt-12" data-testid="product-tabs">
            <Tabs defaultValue="description">
              <TabsList className="w-full justify-start border-b rounded-none bg-transparent h-auto p-0 gap-0">
                {description && (
                  <TabsTrigger
                    value="description"
                    className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:bg-transparent px-5 py-3 text-sm font-semibold"
                    data-testid="tab-description"
                  >
                    {isAr ? "الوصف" : "Description"}
                  </TabsTrigger>
                )}
                {details && (hasSpecsSection || (!hasUsageSection)) && (
                  <TabsTrigger
                    value="specifications"
                    className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:bg-transparent px-5 py-3 text-sm font-semibold"
                    data-testid="tab-specifications"
                  >
                    {isAr ? "المواصفات" : "Specifications"}
                  </TabsTrigger>
                )}
                {details && hasUsageSection && (
                  <TabsTrigger
                    value="usage"
                    className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:bg-transparent px-5 py-3 text-sm font-semibold"
                    data-testid="tab-usage"
                  >
                    {isAr ? "طريقة الاستخدام" : "Usage & Dosage"}
                  </TabsTrigger>
                )}
              </TabsList>

              {description && (
                <TabsContent value="description" className="pt-6">
                  <div
                    className="prose prose-sm max-w-none text-muted-foreground leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: descHtml }}
                    data-testid="tab-content-description"
                  />
                </TabsContent>
              )}

              {details && (hasSpecsSection || (!hasUsageSection)) && (
                <TabsContent value="specifications" className="pt-6">
                  <div
                    className="prose prose-sm max-w-none text-muted-foreground leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: detailsHtml }}
                    data-testid="tab-content-specifications"
                  />
                </TabsContent>
              )}

              {details && hasUsageSection && (
                <TabsContent value="usage" className="pt-6">
                  <div
                    className="prose prose-sm max-w-none text-muted-foreground leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: detailsHtml }}
                    data-testid="tab-content-usage"
                  />
                </TabsContent>
              )}
            </Tabs>
          </div>
        )}

        {/* Related Products */}
        <RelatedProducts category={product.category} excludeId={product.id} lang={lang} />
      </div>

      {/* Sticky mobile "Add to Cart" bar */}
      {product.isForSale && inStock && (
        <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-background border-t px-4 py-3 flex items-center gap-3 shadow-lg" data-testid="sticky-mobile-bar">
          {product.image && (
            <img src={product.image} alt={name} className="h-10 w-10 object-contain rounded-md border bg-muted/30" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{name}</p>
            {discountedPrice && (
              <p className="text-xs text-primary font-bold">{(discountedPrice / 100).toFixed(2)} JOD</p>
            )}
          </div>
          <Button
            size="sm"
            className="h-9 px-4 bg-[#8B1E2B] hover:bg-[#7a1a25] text-white font-bold shrink-0"
            onClick={handleAddToCart}
            data-testid="sticky-add-to-cart"
          >
            <ShoppingCart className="h-4 w-4 me-1.5" />
            {isAr ? "أضف" : "Add"}
          </Button>
        </div>
      )}
    </>
  );
}
