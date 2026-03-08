import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Menu, ChevronDown, Globe, ShoppingCart } from "lucide-react";
import { useCart } from "@/lib/cart";
import logoPath from "@assets/Website-Home-page-logo-1024x307_1772919626089.webp";

const navGroups = [
  {
    key: "nav.corporate",
    items: [
      { key: "nav.about", path: "/about" },
      { key: "nav.strategy", path: "/strategy" },
      { key: "nav.leadership", path: "/leadership" },
      { key: "nav.board", path: "/board-of-directors" },
      { key: "nav.csr", path: "/corporate-responsibility" },
      { key: "nav.safety", path: "/safety" },
      { key: "nav.journey", path: "/journey" },
    ],
  },
  {
    key: "nav.operations",
    items: [
      { key: "nav.facilities", path: "/facilities" },
      { key: "nav.quality", path: "/quality" },
      { key: "nav.markets", path: "/markets" },
      { key: "nav.cmo", path: "/cmo" },
    ],
  },
  {
    key: "nav.growth",
    items: [
      { key: "nav.bd", path: "/business-development" },
      { key: "nav.partnerships", path: "/partnerships" },
      { key: "nav.news", path: "/news" },
    ],
  },
];

const directLinks = [
  { key: "nav.products", path: "/products" },
  { key: "nav.shop", path: "/shop" },
  { key: "nav.contact", path: "/contact" },
  { key: "nav.careers", path: "/careers" },
];

export default function Header() {
  const { t, lang, setLang } = useI18n();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { getItemCount } = useCart();
  const cartCount = getItemCount();

  return (
    <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b" data-testid="header">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 h-16 sm:h-20">
          <Link href="/" data-testid="link-home">
            <img
              src={logoPath}
              alt="Amman Pharmaceutical Industries"
              className="h-10 sm:h-14 w-auto object-contain"
              data-testid="img-logo"
            />
          </Link>

          <nav className="hidden lg:flex items-center gap-1" data-testid="nav-desktop">
            <Link href="/">
              <span
                className={`px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                  location === "/" ? "text-primary" : "text-foreground/70"
                }`}
                data-testid="link-nav-home"
              >
                {t("nav.home")}
              </span>
            </Link>

            {navGroups.map((group) => (
              <DropdownMenu key={group.key}>
                <DropdownMenuTrigger asChild>
                  <button
                    className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-foreground/70 rounded-md transition-colors"
                    data-testid={`dropdown-${group.key}`}
                  >
                    {t(group.key)}
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-52">
                  {group.items.map((item) => (
                    <DropdownMenuItem key={item.path} asChild>
                      <Link href={item.path}>
                        <span
                          className={`w-full cursor-pointer ${
                            location === item.path ? "text-primary font-medium" : ""
                          }`}
                          data-testid={`link-nav-${item.path.slice(1)}`}
                        >
                          {t(item.key)}
                        </span>
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ))}

            {directLinks.map((item) => (
              <Link key={item.path} href={item.path}>
                <span
                  className={`px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                    location === item.path ? "text-primary" : "text-foreground/70"
                  }`}
                  data-testid={`link-nav-${item.path.slice(1)}`}
                >
                  {t(item.key)}
                </span>
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/cart">
              <Button variant="outline" size="icon" className="relative" data-testid="button-cart">
                <ShoppingCart className="h-4 w-4" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -end-1.5 bg-primary text-primary-foreground text-[10px] font-bold rounded-full h-5 w-5 flex items-center justify-center" data-testid="text-cart-count">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLang(lang === "en" ? "ar" : "en")}
              data-testid="button-lang-toggle"
              className="gap-1.5"
            >
              <Globe className="h-4 w-4" />
              <span className="text-xs font-semibold">{lang === "en" ? "العربية" : "English"}</span>
            </Button>

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="lg:hidden" data-testid="button-mobile-menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side={lang === "ar" ? "right" : "left"} className="w-72 overflow-y-auto">
                <div className="py-6 space-y-6">
                  <Link href="/" onClick={() => setMobileOpen(false)}>
                    <span className="block px-3 py-2 text-sm font-semibold" data-testid="mobile-link-home">
                      {t("nav.home")}
                    </span>
                  </Link>
                  {navGroups.map((group) => (
                    <div key={group.key}>
                      <p className="px-3 text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                        {t(group.key)}
                      </p>
                      {group.items.map((item) => (
                        <Link key={item.path} href={item.path} onClick={() => setMobileOpen(false)}>
                          <span
                            className={`block px-3 py-2 text-sm rounded-md ${
                              location === item.path ? "text-primary font-medium" : ""
                            }`}
                          >
                            {t(item.key)}
                          </span>
                        </Link>
                      ))}
                    </div>
                  ))}
                  <div className="border-t pt-4">
                    {directLinks.map((item) => (
                      <Link key={item.path} href={item.path} onClick={() => setMobileOpen(false)}>
                        <span className="block px-3 py-2 text-sm font-medium">
                          {t(item.key)}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
