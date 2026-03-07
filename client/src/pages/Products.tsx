import { useState, useMemo, useEffect } from "react";
import { useI18n } from "@/lib/i18n";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import PageHero from "@/components/ui/PageHero";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Package, Eye, Wind, Droplets, Ear, Shield, FlaskConical, Heart, Sparkles, Pill, ShoppingCart, Check } from "lucide-react";
import { useCart } from "@/lib/cart";
import { useToast } from "@/hooks/use-toast";
import type { Product } from "@shared/schema";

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

export default function Products() {
  const { t, lang } = useI18n();
  const [search, setSearch] = useState("");
  const searchParams = useSearch();
  const [, setLocation] = useLocation();
  const { addToCart, items } = useCart();
  const { toast } = useToast();
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [selectedCategory, setSelectedCategory] = useState<string | null>(() => {
    const params = new URLSearchParams(searchParams);
    return params.get("category");
  });

  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    const cat = params.get("category");
    if (cat !== selectedCategory) {
      setSelectedCategory(cat);
    }
  }, [searchParams]);

  const { data: products, isLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const filtered = useMemo(() => {
    if (!products) return [];
    return products.filter((p) => {
      const matchesCategory = !selectedCategory || p.category === selectedCategory;
      const matchesSearch = !search || 
        p.nameEn.toLowerCase().includes(search.toLowerCase()) ||
        p.nameAr.includes(search);
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, search]);

  return (
    <div>
      <PageHero
        title={t("products.title")}
        subtitle={t("products.subtitle")}
      />

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row gap-4 mb-8">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={lang === "en" ? "Search products..." : "البحث عن المنتجات..."}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="ps-9"
                data-testid="input-product-search"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-10">
            <Button
              variant={selectedCategory === null ? "default" : "outline"}
              size="sm"
              onClick={() => { setSelectedCategory(null); setLocation("/products"); }}
              data-testid="button-filter-all"
            >
              {t("products.all")} ({products?.length || 0})
            </Button>
            {allCategories.map((cat) => {
              const count = products?.filter((p) => p.category === cat).length || 0;
              const catLabel = lang === "ar" ? categoryMeta[cat]?.ar || cat : cat;
              return (
                <Button
                  key={cat}
                  variant={selectedCategory === cat ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    const newCat = cat === selectedCategory ? null : cat;
                    setSelectedCategory(newCat);
                    setLocation(newCat ? `/products?category=${encodeURIComponent(newCat)}` : "/products");
                  }}
                  data-testid={`button-filter-${cat.toLowerCase().replace(/\s/g, "-")}`}
                  className="gap-1.5"
                >
                  {catLabel} ({count})
                </Button>
              );
            })}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {Array.from({ length: 12 }).map((_, i) => (
                <Card key={i} className="p-4">
                  <Skeleton className="aspect-square mb-3 rounded-md" />
                  <Skeleton className="h-4 w-3/4 mb-2" />
                  <Skeleton className="h-3 w-1/2" />
                </Card>
              ))}
            </div>
          ) : filtered.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filtered.map((product) => {
                const Icon = categoryMeta[product.category]?.icon || Package;
                return (
                  <Card key={product.id} className="p-4 group flex flex-col" data-testid={`card-product-${product.id}`}>
                    <div className="aspect-square rounded-md bg-gradient-to-br from-primary/5 to-primary/10 flex items-center justify-center mb-3">
                      <Icon className="h-8 w-8 text-primary/30 group-hover:text-primary/50 transition-colors" />
                    </div>
                    <h3 className="font-semibold text-sm mb-1 line-clamp-1" data-testid={`text-product-name-${product.id}`}>
                      {lang === "ar" ? product.nameAr : product.nameEn}
                    </h3>
                    <Badge variant="secondary" className="text-xs">
                      {lang === "ar" ? categoryMeta[product.category]?.ar || product.category : product.category}
                    </Badge>
                    {product.descriptionEn && (
                      <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                        {lang === "ar" ? product.descriptionAr : product.descriptionEn}
                      </p>
                    )}
                    <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                      {product.forSale && product.price ? (
                        <span className="text-sm font-bold text-primary" data-testid={`text-price-${product.id}`}>
                          {(product.price / 100).toFixed(2)} JOD
                        </span>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">
                          {lang === "en" ? "Info Only" : "للاطلاع فقط"}
                        </Badge>
                      )}
                      {product.forSale && product.price ? (
                        <Button
                          size="sm"
                          variant={addedIds.has(product.id) ? "secondary" : "default"}
                          className="h-8 text-xs gap-1"
                          data-testid={`button-add-cart-${product.id}`}
                          onClick={() => {
                            addToCart({
                              productId: product.id,
                              nameEn: product.nameEn,
                              nameAr: product.nameAr,
                              price: product.price!,
                              image: product.image,
                              category: product.category,
                            });
                            setAddedIds((prev) => new Set(prev).add(product.id));
                            setTimeout(() => setAddedIds((prev) => { const next = new Set(prev); next.delete(product.id); return next; }), 1500);
                            toast({
                              title: lang === "en" ? "Added to cart" : "تمت الإضافة للسلة",
                              description: lang === "ar" ? product.nameAr : product.nameEn,
                            });
                          }}
                        >
                          {addedIds.has(product.id) ? <Check className="h-3 w-3" /> : <ShoppingCart className="h-3 w-3" />}
                          {addedIds.has(product.id) 
                            ? (lang === "en" ? "Added" : "تمت") 
                            : (lang === "en" ? "Add" : "أضف")}
                        </Button>
                      ) : null}
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-20">
              <Package className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground">
                {lang === "en" ? "No products found." : "لم يتم العثور على منتجات."}
              </p>
            </div>
          )}

          {filtered.length > 0 && (
            <p className="text-sm text-muted-foreground mt-6 text-center" data-testid="text-product-count">
              {lang === "en" 
                ? `Showing ${filtered.length} of ${products?.length || 0} products`
                : `عرض ${filtered.length} من ${products?.length || 0} منتج`}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
