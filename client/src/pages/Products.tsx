import { useState, useMemo, useEffect, useRef } from "react";
import DOMPurify from "dompurify";
import { useI18n } from "@/lib/i18n";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { localePath } from "@/lib/routes";
import PageHero from "@/components/ui/PageHero";
import SEOHead from "@/components/SEOHead";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Search,
  Package,
  Eye,
  Wind,
  Droplets,
  Ear,
  Shield,
  FlaskConical,
  Heart,
  Sparkles,
  Pill,
  ShoppingCart,
  Check,
  Percent,
  BellRing,
  X,
  Bot,
  Send,
  Loader2,
  Clock,
  Info,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useCart } from "@/lib/cart";
import { useToast } from "@/hooks/use-toast";
import type { Product } from "@shared/schema";

type ProductWithDetails = Product & {
  categoryIds?: string[];
  detailsEn?: string | null;
  detailsAr?: string | null;
};

const categoryMeta: Record<string, { icon: typeof Eye; ar: string }> = {
  "Eye Care": { icon: Eye, ar: "العناية بالعيون" },
  "Skin Care": { icon: Sparkles, ar: "العناية بالبشرة" },
  "Respiratory Care": { icon: Wind, ar: "العناية التنفسية" },
  "Nasal Care": { icon: Droplets, ar: "العناية بالأنف" },
  "Medical Device": { icon: Shield, ar: "الأجهزة الطبية" },
  "Ear Care": { icon: Ear, ar: "العناية بالأذن" },
  "Personal Care": { icon: Heart, ar: "العناية الشخصية" },
  "BeLine": { icon: FlaskConical, ar: "بيلاين" },
  "Apisal Line": { icon: Pill, ar: "خط أبيسال" },
};

const allCategories = Object.keys(categoryMeta);

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

function ProductAIChat({ product, lang }: { product: ProductWithDetails; lang: string }) {
  const isAr = lang === "ar";
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [autoAsked, setAutoAsked] = useState(false);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!autoAsked && messages.length === 0) {
      setAutoAsked(true);
      const autoMessage = isAr
        ? `أخبرني عن منتج ${product.nameAr}`
        : `Tell me about ${product.nameEn}`;
      sendMessage(autoMessage);
    }
  }, []);

  async function sendMessage(text: string) {
    if (!text.trim() || isStreaming) return;

    const userMsg: ChatMessage = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsStreaming(true);

    const history = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history,
          lang,
          productContext: {
            nameEn: product.nameEn,
            nameAr: product.nameAr,
            category: product.category,
            descriptionEn: product.descriptionEn || "",
            descriptionAr: product.descriptionAr || "",
            detailsEn: product.detailsEn || "",
            detailsAr: product.detailsAr || "",
          },
        }),
      });

      if (!res.ok || !res.body) {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: isAr ? "عذراً، حدث خطأ. حاول مرة أخرى." : "Sorry, an error occurred. Please try again." },
        ]);
        setIsStreaming(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = "";
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") break;
            try {
              const parsed = JSON.parse(data);
              if (parsed.content) {
                assistantText += parsed.content;
                setMessages((prev) => {
                  const updated = [...prev];
                  updated[updated.length - 1] = { role: "assistant", content: assistantText };
                  return updated;
                });
              }
            } catch {}
          }
        }
      }
    } catch {
      setMessages((prev) => [
        ...prev.slice(0, -1),
        { role: "assistant", content: isAr ? "عذراً، حدث خطأ." : "Sorry, an error occurred." },
      ]);
    }
    setIsStreaming(false);
  }

  return (
    <div className="flex flex-col h-full" data-testid="product-ai-chat">
      <div className="flex items-center gap-2 p-3 border-b bg-primary/5 rounded-t-lg">
        <Bot className="h-4 w-4 text-primary" />
        <span className="text-sm font-semibold">{isAr ? "مساعد المنتج الذكي" : "AI Product Assistant"}</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-[200px] max-h-[300px]">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted"
              }`}
              data-testid={`chat-message-${msg.role}-${i}`}
            >
              {msg.content || (
                <div className="flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span className="text-xs">{isAr ? "جاري الكتابة..." : "Typing..."}</span>
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>

      <div className="p-3 border-t">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isAr ? "اسأل عن هذا المنتج..." : "Ask about this product..."}
            disabled={isStreaming}
            className="flex-1 h-9 text-sm"
            data-testid="input-ai-chat"
          />
          <Button
            type="submit"
            size="sm"
            disabled={!input.trim() || isStreaming}
            className="h-9 px-3"
            data-testid="button-ai-send"
          >
            {isStreaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
      </div>
    </div>
  );
}

function ProductDetailModal({
  product,
  open,
  onClose,
  lang,
  onAddToCart,
  isAdded,
  isShopMode,
}: {
  product: ProductWithDetails;
  open: boolean;
  onClose: () => void;
  lang: string;
  onAddToCart: () => void;
  isAdded: boolean;
  isShopMode: boolean;
}) {
  const isAr = lang === "ar";
  const [showAI, setShowAI] = useState(false);
  const Icon = categoryMeta[product.category]?.icon || Package;
  const isActive = product.status === "active";
  const isOutOfStock = product.status === "out_of_stock";
  const hasDiscount = (product.discountPercent ?? 0) > 0 && product.price;
  const discountedPrice = hasDiscount
    ? Math.round(product.price! * (100 - product.discountPercent!) / 100)
    : null;
  const details = isAr ? product.detailsAr : product.detailsEn;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0" data-testid="dialog-product-detail">
        <DialogTitle className="sr-only">{isAr ? product.nameAr : product.nameEn}</DialogTitle>
        <div className="p-6">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="md:w-2/5 flex-shrink-0">
              <div className="aspect-square rounded-xl bg-gradient-to-br from-primary/5 to-primary/15 flex items-center justify-center relative overflow-hidden">
                {product.image ? (
                  <img
                    src={product.image}
                    alt={isAr ? product.nameAr : product.nameEn}
                    className="w-full h-full object-contain p-4"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                ) : (
                  <Icon className="h-16 w-16 text-primary/30" />
                )}
                {hasDiscount && isActive && (
                  <Badge className="absolute top-3 end-3 bg-green-600 text-white gap-0.5">
                    <Percent className="h-3 w-3" />{product.discountPercent}% {isAr ? "خصم" : "OFF"}
                  </Badge>
                )}
                {isOutOfStock && (
                  <Badge variant="destructive" className="absolute top-3 end-3">
                    {isAr ? "نفذت الكمية" : "Out of Stock"}
                  </Badge>
                )}
              </div>
            </div>

            <div className="md:w-3/5 flex flex-col">
              <h2 className="text-xl font-bold mb-1" data-testid="text-detail-product-name">
                {isAr ? product.nameAr : product.nameEn}
              </h2>
              <Badge variant="secondary" className="w-fit mb-3">
                {isAr ? categoryMeta[product.category]?.ar || product.category : product.category}
              </Badge>

              {(product.descriptionEn || product.descriptionAr) && (
                <p className="text-sm text-muted-foreground mb-4">
                  {isAr ? product.descriptionAr : product.descriptionEn}
                </p>
              )}

              <div className="mt-auto space-y-3">
                {isShopMode ? (
                  <>
                    {isActive && product.price ? (
                      <div className="flex items-baseline gap-2" data-testid="text-detail-price">
                        {hasDiscount ? (
                          <>
                            <span className="text-2xl font-bold text-green-600">{(discountedPrice! / 100).toFixed(2)} JOD</span>
                            <span className="text-base text-muted-foreground line-through">{(product.price / 100).toFixed(2)} JOD</span>
                          </>
                        ) : (
                          <span className="text-2xl font-bold text-primary">{(product.price / 100).toFixed(2)} JOD</span>
                        )}
                      </div>
                    ) : isOutOfStock && product.price ? (
                      <span className="text-lg text-muted-foreground line-through">{(product.price / 100).toFixed(2)} JOD</span>
                    ) : null}
                    <div className="flex gap-2">
                      {isActive && product.price ? (
                        <Button
                          className="flex-1 bg-[hsl(348,70%,35%)] hover:bg-[hsl(348,70%,30%)] text-white"
                          onClick={onAddToCart}
                          variant={isAdded ? "secondary" : "default"}
                          data-testid="button-detail-add-cart"
                        >
                          {isAdded ? (
                            <><Check className="h-4 w-4 me-2" />{isAr ? "تمت الإضافة" : "Added"}</>
                          ) : (
                            <><ShoppingCart className="h-4 w-4 me-2" />{isAr ? "أضف للسلة" : "Add to Cart"}</>
                          )}
                        </Button>
                      ) : isOutOfStock ? (
                        <Button variant="outline" disabled className="flex-1">
                          <BellRing className="h-4 w-4 me-2" />{isAr ? "أبلغني" : "Notify Me"}
                        </Button>
                      ) : null}
                      <Button
                        variant={showAI ? "default" : "outline"}
                        onClick={() => setShowAI(!showAI)}
                        data-testid="button-ask-ai"
                      >
                        <Bot className="h-4 w-4 me-2" />
                        {isAr ? "اسأل الذكاء" : "Ask AI"}
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="flex gap-2">
                    <Button
                      variant={showAI ? "default" : "outline"}
                      onClick={() => setShowAI(!showAI)}
                      data-testid="button-ask-ai"
                    >
                      <Bot className="h-4 w-4 me-2" />
                      {isAr ? "اسأل الذكاء" : "Ask AI"}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {details && (
            <>
              <Separator className="my-6" />
              <div>
                <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                  <Info className="h-4 w-4 text-primary" />
                  {isAr ? "تفاصيل المنتج" : "Product Details"}
                </h3>
                <div
                  className="product-details-html text-sm text-muted-foreground leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(details) }}
                  data-testid="text-product-details-html"
                />
              </div>
            </>
          )}

          {showAI && (
            <>
              <Separator className="my-6" />
              <div className="border rounded-lg overflow-hidden">
                <ProductAIChat product={product} lang={lang} />
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface SmartSearchResult {
  translatedQuery: string;
  keywords: string[];
  categories: string[];
  matchedProductNames: string[];
}

export default function Products({ mode = "catalog" }: { mode?: "catalog" | "shop" }) {
  const { t, lang } = useI18n();
  const [search, setSearch] = useState("");
  const searchParams = useSearch();
  const [, setLocation] = useLocation();
  const { addToCart } = useCart();
  const { toast } = useToast();
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [selectedProduct, setSelectedProduct] = useState<ProductWithDetails | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(() => {
    const params = new URLSearchParams(searchParams);
    return params.get("category");
  });
  const [smartResult, setSmartResult] = useState<SmartSearchResult | null>(null);
  const [isSmartSearching, setIsSmartSearching] = useState(false);
  const [smartSearchUsed, setSmartSearchUsed] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const ITEMS_PER_PAGE = 60;

  const isAr = lang === "ar";

  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    const cat = params.get("category");
    if (cat !== selectedCategory) setSelectedCategory(cat);
  }, [searchParams]);

  const { data: products, isLoading } = useQuery<ProductWithDetails[]>({
    queryKey: ["/api/products"],
  });

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (abortRef.current) { abortRef.current.abort(); abortRef.current = null; }

    if (!search || search.trim().length < 2) {
      setSmartResult(null);
      setSmartSearchUsed(false);
      setIsSmartSearching(false);
      return;
    }

    const basicResults = products?.filter((p) => {
      const matchesCategory = !selectedCategory || p.category === selectedCategory;
      if (!matchesCategory) return false;
      const q = search.toLowerCase();
      return p.nameEn.toLowerCase().includes(q) || p.nameAr.includes(search) ||
        (p.descriptionEn || "").toLowerCase().includes(q) || (p.descriptionAr || "").includes(search) ||
        p.category.toLowerCase().includes(q);
    }) || [];

    if (basicResults.length > 0) {
      setSmartResult(null);
      setSmartSearchUsed(false);
      setIsSmartSearching(false);
      return;
    }

    setIsSmartSearching(true);
    const currentQuery = search;
    debounceRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const res = await fetch("/api/search/smart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: currentQuery, lang }),
          signal: controller.signal,
        });
        if (res.ok && !controller.signal.aborted) {
          const data: SmartSearchResult = await res.json();
          setSmartResult(data);
          setSmartSearchUsed(true);
        }
      } catch (e: any) {
        if (e?.name !== "AbortError") {
          setSmartResult(null);
          setSmartSearchUsed(false);
        }
      }
      if (!controller.signal.aborted) setIsSmartSearching(false);
    }, 600);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (abortRef.current) { abortRef.current.abort(); abortRef.current = null; }
    };
  }, [search, products, lang, selectedCategory]);

  const isShopMode = mode === "shop";

  const filtered = useMemo(() => {
    if (!products) return [];
    return products.filter((p) => {
      if (isShopMode && !p.isForSale) return false;
      if (!isShopMode && p.isForSale) return false;
      const matchesCategory = !selectedCategory || p.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!search) return true;

      const q = search.toLowerCase();
      const basicMatch =
        p.nameEn.toLowerCase().includes(q) || p.nameAr.includes(search) ||
        (p.descriptionEn || "").toLowerCase().includes(q) || (p.descriptionAr || "").includes(search) ||
        p.category.toLowerCase().includes(q);

      if (basicMatch) return true;

      if (smartResult) {
        const pNameLower = p.nameEn.toLowerCase();
        const pCatLower = p.category.toLowerCase();
        const pDescLower = (p.descriptionEn || "").toLowerCase();
        if (smartResult.matchedProductNames.some(name => name.toLowerCase() === pNameLower)) return true;
        if (smartResult.categories.some(cat => cat.toLowerCase() === pCatLower)) return true;
        if (smartResult.keywords.some(kw => {
          const kwLower = kw.toLowerCase();
          return pNameLower.includes(kwLower) || pDescLower.includes(kwLower) || pCatLower.includes(kwLower);
        })) return true;
      }
      return false;
    });
  }, [products, selectedCategory, search, smartResult]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedCategory, smartResult]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(start, start + ITEMS_PER_PAGE);
  }, [filtered, currentPage]);

  function handlePageChange(page: number) {
    const clamped = Math.min(Math.max(page, 1), totalPages || 1);
    setCurrentPage(clamped);
    gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function getDiscountedPrice(price: number, discountPercent: number): number {
    return Math.round(price * (100 - discountPercent) / 100);
  }

  function handleAddToCart(product: ProductWithDetails) {
    const finalPrice = (product.discountPercent ?? 0) > 0
      ? getDiscountedPrice(product.price!, product.discountPercent!)
      : product.price!;
    addToCart({
      productId: product.id,
      nameEn: product.nameEn,
      nameAr: product.nameAr,
      price: finalPrice,
      image: product.image,
      category: product.category,
    });
    setAddedIds((prev) => new Set(prev).add(product.id));
    setTimeout(() => setAddedIds((prev) => { const next = new Set(prev); next.delete(product.id); return next; }), 1500);
    toast({ title: isAr ? "تمت الإضافة للسلة" : "Added to cart", description: isAr ? product.nameAr : product.nameEn });
  }

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "Amman Pharmaceutical Industries Products",
    "numberOfItems": filtered.length,
    "itemListElement": filtered.slice(0, 20).map((p, i) => ({
      "@type": "ListItem",
      "position": i + 1,
      "item": {
        "@type": "Product",
        "name": p.nameEn,
        "description": p.descriptionEn || "",
        ...(p.price && p.status === "active" ? {
          "offers": {
            "@type": "Offer",
            "price": ((p.discountPercent ?? 0) > 0 ? getDiscountedPrice(p.price, p.discountPercent!) : p.price) / 100,
            "priceCurrency": "JOD",
            "availability": "https://schema.org/InStock",
          },
        } : p.status === "out_of_stock" ? {
          "offers": { "@type": "Offer", "availability": "https://schema.org/OutOfStock" },
        } : {}),
      },
    })),
  };

  const pageTitle = isShopMode
    ? (isAr ? "المتجر" : "Shop")
    : (isAr ? "منتجاتنا" : "Our Products");
  const pageSubtitle = isShopMode
    ? (isAr ? "تسوق منتجاتنا الصيدلانية عالية الجودة" : "Shop our high-quality pharmaceutical products")
    : t("products.subtitle");

  return (
    <div>
      <SEOHead
        title={pageTitle}
        description={isShopMode
          ? "Shop pharmaceutical products from Amman Pharmaceutical Industries (API) — order ophthalmic, dermatological, respiratory, and personal care products online."
          : "Explore the complete pharmaceutical product range from Amman Pharmaceutical Industries (API) — ophthalmic, dermatological, respiratory, and personal care products."}
        keywords="pharmaceutical products, eye care, skin care, respiratory, API Jordan"
        jsonLd={productJsonLd}
      />
      <PageHero title={pageTitle} subtitle={pageSubtitle} pageKey="products" />

      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row gap-4 mb-4 items-center">
            <div className="relative flex-1 max-w-lg w-full">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={isAr ? "ابحث بالعربية أو الإنجليزية..." : "Search in Arabic or English..."}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="ps-9 pe-10 h-11"
                data-testid="input-product-search"
              />
              {isSmartSearching && (
                <div className="absolute end-3 top-1/2 -translate-y-1/2">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                </div>
              )}
            </div>
            <p className="text-sm text-muted-foreground" data-testid="text-product-count">
              {filtered.length > 0
                ? (totalPages > 1
                    ? (isAr
                        ? `${(currentPage - 1) * ITEMS_PER_PAGE + 1}–${Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} من ${filtered.length} منتج`
                        : `${(currentPage - 1) * ITEMS_PER_PAGE + 1}–${Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} of ${filtered.length} products`)
                    : (isAr ? `${filtered.length} منتج` : `${filtered.length} product${filtered.length !== 1 ? "s" : ""}`))
                : (search && !isSmartSearching ? (isAr ? "لا توجد نتائج" : "No results") : "\u00A0")}
            </p>
          </div>

          {smartSearchUsed && smartResult && filtered.length > 0 && (
            <div className="flex items-center gap-2 mb-4 text-xs text-muted-foreground bg-primary/5 rounded-lg px-3 py-2" data-testid="text-smart-search-info">
              <Sparkles className="h-3.5 w-3.5 text-primary flex-shrink-0" />
              <span>
                {isAr ? (
                  <>بحث ذكي: ترجمة "<strong className="text-foreground">{search}</strong>" إلى "<strong className="text-foreground">{smartResult.translatedQuery}</strong>" — {smartResult.categories.length > 0 ? `الفئات: ${smartResult.categories.join("، ")}` : ""}</>
                ) : (
                  <>AI search: translated "<strong className="text-foreground">{search}</strong>" to "<strong className="text-foreground">{smartResult.translatedQuery}</strong>"{smartResult.categories.length > 0 ? ` — Categories: ${smartResult.categories.join(", ")}` : ""}</>
                )}
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-2 mb-10">
            <Button
              variant={selectedCategory === null ? "default" : "outline"}
              size="sm"
              className="rounded-full"
              onClick={() => { setSelectedCategory(null); setLocation(localePath(isShopMode ? "shop" : "products", lang)); }}
              data-testid="button-filter-all"
            >
              {t("products.all")} ({products?.length || 0})
            </Button>
            {allCategories.map((cat) => {
              const count = products?.filter((p) => p.category === cat).length || 0;
              if (count === 0) return null;
              const catLabel = isAr ? categoryMeta[cat]?.ar || cat : cat;
              const CatIcon = categoryMeta[cat]?.icon;
              return (
                <Button
                  key={cat}
                  variant={selectedCategory === cat ? "default" : "outline"}
                  size="sm"
                  className="rounded-full gap-1.5"
                  onClick={() => {
                    const newCat = cat === selectedCategory ? null : cat;
                    setSelectedCategory(newCat);
                    const basePath = localePath(isShopMode ? "shop" : "products", lang);
                    setLocation(newCat ? `${basePath}?category=${encodeURIComponent(newCat)}` : basePath);
                  }}
                  data-testid={`button-filter-${cat.toLowerCase().replace(/\s/g, "-")}`}
                >
                  {CatIcon && <CatIcon className="h-3.5 w-3.5" />}
                  {catLabel} ({count})
                </Button>
              );
            })}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <Card key={i} className="overflow-hidden">
                  <Skeleton className="aspect-[4/3]" />
                  <div className="p-4 space-y-3">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-8 w-full" />
                  </div>
                </Card>
              ))}
            </div>
          ) : filtered.length > 0 ? (
            <div ref={gridRef} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {paginatedProducts.map((product) => {
                const Icon = categoryMeta[product.category]?.icon || Package;
                const isActive = product.status === "active";
                const isOutOfStock = product.status === "out_of_stock";
                const hasDiscount = (product.discountPercent ?? 0) > 0 && product.price;
                const discountedPrice = hasDiscount ? getDiscountedPrice(product.price!, product.discountPercent!) : null;

                const productDetailPath = product.slug
                  ? (isAr ? `/ar/منتج/${product.slug}` : `/en/product/${product.slug}`)
                  : null;

                return (
                  <Card
                    key={product.id}
                    className="group overflow-hidden flex flex-col cursor-pointer transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5"
                    data-testid={`card-product-${product.id}`}
                    onClick={() => productDetailPath ? setLocation(productDetailPath) : setSelectedProduct(product)}
                  >
                    <div className={`aspect-[4/3] bg-gradient-to-br from-primary/5 via-primary/8 to-primary/15 flex items-center justify-center relative overflow-hidden ${isOutOfStock ? "opacity-60" : ""}`}>
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={isAr ? product.nameAr : product.nameEn}
                          className="w-full h-full object-contain p-3 group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                          data-testid={`img-product-${product.id}`}
                        />
                      ) : (
                        <Icon className="h-12 w-12 text-primary/25 group-hover:text-primary/40 transition-colors duration-300" />
                      )}
                      {hasDiscount && isActive && (
                        <Badge className="absolute top-3 end-3 bg-green-600 text-white gap-0.5 text-xs shadow-sm" data-testid={`badge-discount-${product.id}`}>
                          <Percent className="h-3 w-3" />{product.discountPercent}% {isAr ? "خصم" : "OFF"}
                        </Badge>
                      )}
                      {isOutOfStock && (
                        <Badge variant="destructive" className="absolute top-3 end-3 text-xs shadow-sm" data-testid={`badge-out-of-stock-${product.id}`}>
                          {isAr ? "نفذت الكمية" : "Out of Stock"}
                        </Badge>
                      )}
                    </div>

                    <div className="p-4 flex flex-col flex-1">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="font-semibold text-sm line-clamp-1 flex-1" data-testid={`text-product-name-${product.id}`}>
                          {isAr ? product.nameAr : product.nameEn}
                        </h3>
                      </div>
                      <Badge variant="secondary" className="text-[10px] w-fit mb-2">
                        {isAr ? categoryMeta[product.category]?.ar || product.category : product.category}
                      </Badge>
                      {product.descriptionEn && (
                        <p className="text-xs text-muted-foreground line-clamp-2 mb-3 flex-1">
                          {isAr ? product.descriptionAr : product.descriptionEn}
                        </p>
                      )}

                      <div className="mt-auto flex items-center justify-between gap-2 pt-2 border-t">
                        {isShopMode ? (
                          <>
                            {isActive && product.price ? (
                              <div data-testid={`text-price-${product.id}`}>
                                {hasDiscount ? (
                                  <div className="flex flex-col">
                                    <span className="text-[10px] text-muted-foreground line-through">{(product.price / 100).toFixed(2)} JOD</span>
                                    <span className="text-sm font-bold text-green-600">{(discountedPrice! / 100).toFixed(2)} JOD</span>
                                  </div>
                                ) : (
                                  <span className="text-sm font-bold text-primary">{(product.price / 100).toFixed(2)} JOD</span>
                                )}
                              </div>
                            ) : isOutOfStock && product.price ? (
                              <span className="text-sm text-muted-foreground line-through" data-testid={`text-price-${product.id}`}>{(product.price / 100).toFixed(2)} JOD</span>
                            ) : (
                              <span className="text-sm text-muted-foreground">{isAr ? "السعر غير متوفر" : "Price TBD"}</span>
                            )}
                            <div className="flex gap-1.5">
                              {isActive && product.price && (
                                <Button
                                  size="sm"
                                  variant={addedIds.has(product.id) ? "secondary" : "default"}
                                  className="h-8 text-xs gap-1 bg-[hsl(348,70%,35%)] hover:bg-[hsl(348,70%,30%)] text-white"
                                  data-testid={`button-add-cart-${product.id}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleAddToCart(product);
                                  }}
                                >
                                  {addedIds.has(product.id) ? <><Check className="h-3 w-3" />{isAr ? "تمت" : "Added"}</> : <><ShoppingCart className="h-3 w-3" />{isAr ? "أضف للسلة" : "Add to Cart"}</>}
                                </Button>
                              )}
                              {isOutOfStock && (
                                <Button size="sm" variant="outline" className="h-8 text-xs gap-1 opacity-70" disabled data-testid={`button-notify-${product.id}`}>
                                  <BellRing className="h-3 w-3" />{isAr ? "أبلغني" : "Notify"}
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0"
                                onClick={(e) => { e.stopPropagation(); setSelectedProduct(product); }}
                                data-testid={`button-view-${product.id}`}
                              >
                                <Bot className="h-3.5 w-3.5 text-primary" />
                              </Button>
                            </div>
                          </>
                        ) : (
                          <>
                            <Badge variant="outline" className="text-[10px]">
                              {isAr ? categoryMeta[product.category]?.ar || product.category : product.category}
                            </Badge>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs gap-1"
                              data-testid={`button-read-more-${product.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (productDetailPath) {
                                  setLocation(productDetailPath);
                                } else {
                                  setSelectedProduct(product);
                                }
                              }}
                            >
                              <Eye className="h-3 w-3" />
                              {product.buttonTextOverride || (isAr ? "عرض التفاصيل" : "Read More")}
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-20">
              <Package className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground">{isAr ? "لم يتم العثور على منتجات." : "No products found."}</p>
            </div>
          )}

          {totalPages > 1 && (
            <nav className="flex items-center justify-center gap-1 mt-10 pt-8 border-t" data-testid="pagination-bar">
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-3 gap-1"
                disabled={currentPage === 1}
                onClick={() => handlePageChange(currentPage - 1)}
                data-testid="button-page-prev"
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden sm:inline">{isAr ? "السابق" : "Prev"}</span>
              </Button>

              {(() => {
                const pages: (number | "...")[] = [];
                if (totalPages <= 7) {
                  for (let i = 1; i <= totalPages; i++) pages.push(i);
                } else {
                  pages.push(1);
                  if (currentPage > 3) pages.push("...");
                  const start = Math.max(2, currentPage - 1);
                  const end = Math.min(totalPages - 1, currentPage + 1);
                  for (let i = start; i <= end; i++) pages.push(i);
                  if (currentPage < totalPages - 2) pages.push("...");
                  pages.push(totalPages);
                }
                return pages.map((page, idx) =>
                  page === "..." ? (
                    <span key={`ellipsis-${idx}`} className="px-2 text-muted-foreground text-sm">…</span>
                  ) : (
                    <Button
                      key={page}
                      variant={page === currentPage ? "default" : "outline"}
                      size="sm"
                      className="h-9 w-9 p-0"
                      onClick={() => handlePageChange(page)}
                      data-testid={`button-page-${page}`}
                    >
                      {page}
                    </Button>
                  )
                );
              })()}

              <Button
                variant="outline"
                size="sm"
                className="h-9 px-3 gap-1"
                disabled={currentPage === totalPages}
                onClick={() => handlePageChange(currentPage + 1)}
                data-testid="button-page-next"
              >
                <span className="hidden sm:inline">{isAr ? "التالي" : "Next"}</span>
                <ChevronRight className="h-4 w-4" />
              </Button>

              <span className="text-xs text-muted-foreground ms-3" data-testid="text-page-info">
                {isAr
                  ? `صفحة ${currentPage} من ${totalPages}`
                  : `Page ${currentPage} of ${totalPages}`}
              </span>
            </nav>
          )}
        </div>
      </section>

      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          open={!!selectedProduct}
          onClose={() => setSelectedProduct(null)}
          lang={lang}
          onAddToCart={() => handleAddToCart(selectedProduct)}
          isAdded={addedIds.has(selectedProduct.id)}
          isShopMode={isShopMode}
        />
      )}
    </div>
  );
}
