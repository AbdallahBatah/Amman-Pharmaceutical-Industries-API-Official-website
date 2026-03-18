import { Link, useLocation } from "wouter";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import {
  Home, Search, Eye, Sparkles, Wind, Droplets, Shield, Heart, ArrowLeft, Package,
} from "lucide-react";
import logoPath from "@assets/Website-Home-page-logo-1024x307_1772919626089.webp";

const quickLinks = [
  { icon: Eye, labelEn: "Eye Care", labelAr: "العناية بالعيون", href: "/products?category=Eye+Care" },
  { icon: Sparkles, labelEn: "Skin Care", labelAr: "العناية بالبشرة", href: "/products?category=Skin+Care" },
  { icon: Wind, labelEn: "Respiratory Care", labelAr: "العناية التنفسية", href: "/products?category=Respiratory+Care" },
  { icon: Droplets, labelEn: "Nasal Care", labelAr: "العناية بالأنف", href: "/products?category=Nasal+Care" },
  { icon: Shield, labelEn: "Medical Devices", labelAr: "الأجهزة الطبية", href: "/products?category=Medical+Device" },
  { icon: Heart, labelEn: "Personal Care", labelAr: "العناية الشخصية", href: "/products?category=Personal+Care" },
];

export default function NotFound() {
  const { lang } = useI18n();
  const [location] = useLocation();
  const [search, setSearch] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (search.trim()) {
      const langPrefix = location.startsWith("/ar") ? "ar" : "en";
      window.location.href = `${localePath("products", langPrefix as "en" | "ar")}?search=${encodeURIComponent(search.trim())}`;
    }
  }

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center px-4 py-16" data-testid="page-not-found">
      <SEOHead
        title={lang === "ar" ? "الصفحة غير موجودة" : "Page Not Found"}
        description="The page you're looking for doesn't exist. Browse our pharmaceutical products or return to the homepage."
        noIndex
      />

      <img src={logoPath} alt="Amman Pharmaceutical Industries" className="h-12 mb-8 opacity-40" />

      <div className="text-center max-w-lg">
        <h1 className="text-7xl font-black text-primary/20 mb-2" data-testid="text-404">404</h1>
        <h2 className="text-2xl font-bold mb-3" data-testid="text-not-found-title">
          {lang === "ar" ? "الصفحة غير موجودة" : "Page Not Found"}
        </h2>
        <p className="text-muted-foreground mb-8">
          {lang === "ar"
            ? "عذراً، الصفحة التي تبحث عنها غير موجودة أو تم نقلها."
            : "Sorry, the page you're looking for doesn't exist or has been moved."}
        </p>

        <form onSubmit={handleSearch} className="flex gap-2 max-w-sm mx-auto mb-10">
          <div className="relative flex-1">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === "ar" ? "ابحث عن منتج..." : "Search products..."}
              className="ps-9"
              data-testid="input-404-search"
            />
          </div>
          <Button type="submit" data-testid="button-404-search">
            <Search className="h-4 w-4" />
          </Button>
        </form>

        <div className="mb-10">
          <p className="text-sm font-medium text-muted-foreground mb-4">
            {lang === "ar" ? "تصفح فئات منتجاتنا" : "Browse our product categories"}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {quickLinks.map((link) => {
              const Icon = link.icon;
              const langPrefix = location.startsWith("/ar") ? "ar" : "en";
              const href = `${localePath("products", langPrefix as "en" | "ar")}${link.href.replace("/products", "")}`;
              return (
                <Link key={link.href} href={href}>
                  <button className="flex items-center gap-2 w-full px-3 py-2.5 rounded-lg border hover:bg-primary/5 hover:border-primary/30 transition-colors text-sm" data-testid={`link-404-category-${link.labelEn.toLowerCase().replace(/\s/g, "-")}`}>
                    <Icon className="h-4 w-4 text-primary shrink-0" />
                    <span>{lang === "ar" ? link.labelAr : link.labelEn}</span>
                  </button>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href={localePath("", location.startsWith("/ar") ? "ar" : "en")}>
            <Button variant="default" className="gap-2" data-testid="button-404-home">
              <Home className="h-4 w-4" />
              {lang === "ar" ? "الصفحة الرئيسية" : "Go to Homepage"}
            </Button>
          </Link>
          <Link href={localePath("products", location.startsWith("/ar") ? "ar" : "en")}>
            <Button variant="outline" className="gap-2" data-testid="button-404-products">
              <Package className="h-4 w-4" />
              {lang === "ar" ? "تصفح المنتجات" : "Browse Products"}
            </Button>
          </Link>
          <Button variant="ghost" className="gap-2" onClick={() => window.history.back()} data-testid="button-404-back">
            <ArrowLeft className="h-4 w-4" />
            {lang === "ar" ? "رجوع" : "Go Back"}
          </Button>
        </div>
      </div>
    </div>
  );
}
