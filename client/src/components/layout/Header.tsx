import { useState, useRef, useEffect, useCallback } from "react";
import { Link, useLocation } from "wouter";
import { useI18n } from "@/lib/i18n";
import { localePath, switchLangPath } from "@/lib/routes";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { Menu, ChevronDown, Globe, ShoppingCart, X,
  Building2, Target, Users, Briefcase, Heart, Shield, MapPin,
  Factory, Award, Globe2, FlaskConical,
  TrendingUp, Handshake, Newspaper,
  Package, Store, Phone, UserPlus,
} from "lucide-react";
import { useCart } from "@/lib/cart";
import { motion } from "framer-motion";
import BrandLogo from "@/components/brand/BrandLogo";

const navGroups = [
  {
    key: "nav.corporate",
    labelEn: "Corporate",
    labelAr: "الشركة",
    color: "from-primary/5 to-primary/10",
    accentColor: "border-primary",
    items: [
      { key: "nav.about",        slug: "about",                   icon: Building2, descEn: "Our story & mission",              descAr: "قصتنا ورسالتنا" },
      { key: "nav.strategy",     slug: "strategy",                icon: Target,    descEn: "Vision & strategic goals",          descAr: "الرؤية والأهداف" },
      { key: "nav.leadership",   slug: "leadership",              icon: Users,     descEn: "Executive leadership team",         descAr: "الفريق التنفيذي" },
      { key: "nav.board",        slug: "board-of-directors",      icon: Briefcase, descEn: "Board of directors",                descAr: "مجلس الإدارة" },
      { key: "nav.csr",          slug: "corporate-responsibility", icon: Heart,     descEn: "Community responsibility",          descAr: "المسؤولية المجتمعية" },
      { key: "nav.safety",       slug: "safety",                  icon: Shield,    descEn: "Pharmacovigilance & reporting",     descAr: "اليقظة الدوائية" },
      { key: "nav.journey",      slug: "journey",                 icon: MapPin,    descEn: "Our story since 1989",              descAr: "مسيرتنا منذ 1989" },
    ],
  },
  {
    key: "nav.operations",
    labelEn: "Operations",
    labelAr: "العمليات",
    color: "from-blue-50 to-blue-100/50",
    accentColor: "border-blue-500",
    items: [
      { key: "nav.facilities", slug: "facilities", icon: Factory,      descEn: "State-of-the-art production",    descAr: "إنتاج متطور" },
      { key: "nav.quality",    slug: "quality",    icon: Award,        descEn: "ISO, GMP & certifications",      descAr: "شهادات الجودة" },
      { key: "nav.markets",    slug: "markets",    icon: Globe2,       descEn: "MENA & global presence",         descAr: "الحضور الإقليمي" },
    ],
  },
  {
    key: "nav.growth",
    labelEn: "Partnerships",
    labelAr: "الشراكات",
    color: "from-emerald-50 to-emerald-100/50",
    accentColor: "border-emerald-500",
    items: [
      { key: "nav.bd",           slug: "business-development", icon: TrendingUp, descEn: "Licensing & registrations",   descAr: "التراخيص والتسجيل" },
      { key: "nav.partnerships", slug: "partnerships",         icon: Handshake,  descEn: "Strategic alliances",         descAr: "التحالفات الاستراتيجية" },
    ],
  },
];

const directLinks = [
  { key: "nav.products", slug: "products", icon: Package },
  { key: "nav.shop",     slug: "shop",     icon: Store },
  { key: "nav.news",     slug: "news",     icon: Newspaper },
  { key: "nav.contact",  slug: "contact",  icon: Phone },
  { key: "nav.careers",  slug: "careers",  icon: UserPlus },
];

export default function Header() {
  const { t, lang, setLang } = useI18n();
  const [location, navigate] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const { getItemCount, openDrawer } = useCart();
  const cartCount = getItemCount();
  const megaRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isRTL = lang === "ar";
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const isActive = (href: string) => location === href || location.startsWith(href + "/");
  const groupActive = (g: (typeof navGroups)[number]) => g.items.some((i) => isActive(p(i.slug)));
  const NavDrop = () => (
    <motion.span layoutId="nav-drop" className="absolute -bottom-1 left-1/2 -ms-[3px] h-[7px] w-[6px] bg-primary [border-radius:50%_50%_50%_50%/60%_60%_40%_40%]" transition={{ type: "spring", stiffness: 420, damping: 32 }} />
  );

  const homeHref = localePath("", lang);
  const cartHref = localePath("cart", lang);

  function p(slug: string) {
    return localePath(slug, lang);
  }

  function handleLangToggle() {
    const newLang = lang === "en" ? "ar" : "en";
    setLang(newLang);
    navigate(switchLangPath(location, newLang));
  }

  const openGroup = useCallback((key: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setActiveGroup(key);
  }, []);

  const closeGroup = useCallback(() => {
    closeTimer.current = setTimeout(() => setActiveGroup(null), 120);
  }, []);

  const cancelClose = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        megaRef.current && !megaRef.current.contains(e.target as Node) &&
        headerRef.current && !headerRef.current.contains(e.target as Node)
      ) {
        setActiveGroup(null);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => { setActiveGroup(null); setMobileOpen(false); }, [location]);

  const activeGroupData = navGroups.find(g => g.key === activeGroup);
  const cols = activeGroupData ? (activeGroupData.items.length > 4 ? "grid-cols-4" : activeGroupData.items.length > 3 ? "grid-cols-4" : "grid-cols-3") : "grid-cols-4";

  return (
    <>
      <header ref={headerRef} className={`sticky top-0 z-50 transition-all duration-300 ${scrolled ? "glass shadow-[0_8px_30px_hsl(343_40%_20%/0.08)] border-x-0 border-t-0" : "bg-background/70 backdrop-blur-md border-b border-transparent"}`} data-testid="header">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 xl:px-8">
          <div className={`flex items-center justify-between gap-4 transition-[height] duration-300 ${scrolled ? "h-16" : "h-16 sm:h-20"}`}>

            {/* Logo */}
            <Link href={homeHref} data-testid="link-home" className="shrink-0">
              <BrandLogo className={`w-auto transition-all duration-300 ${scrolled ? "h-9 sm:h-10" : "h-9 sm:h-12"}`} />
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-0.5" data-testid="nav-desktop">
              <Link href={homeHref}>
                <span
                  className={`relative px-3 py-2 text-sm font-medium rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                    location === "/en" || location === "/ar" ? "text-primary" : "text-foreground/70 hover:text-foreground hover:bg-accent"
                  }`}
                  data-testid="link-nav-home"
                >
                  {t("nav.home")}
                  {(location === "/en" || location === "/ar") && <NavDrop />}
                </span>
              </Link>

              {navGroups.map((group) => (
                <div
                  key={group.key}
                  className="relative"
                  onMouseEnter={() => openGroup(group.key)}
                  onMouseLeave={closeGroup}
                >
                  <button
                    className={`relative flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-full transition-all cursor-pointer whitespace-nowrap ${
                      activeGroup === group.key
                        ? "text-primary bg-accent"
                        : groupActive(group) ? "text-primary" : "text-foreground/70 hover:text-foreground hover:bg-accent"
                    }`}
                    data-testid={`dropdown-${group.key}`}
                    onClick={() => setActiveGroup(activeGroup === group.key ? null : group.key)}
                    aria-expanded={activeGroup === group.key}
                  >
                    {isRTL ? (group.labelAr) : (group.labelEn)}
                    {groupActive(group) && <NavDrop />}
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        activeGroup === group.key ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </div>
              ))}

              <div className="w-px h-5 bg-border mx-1.5" />

              {directLinks.map((item) => (
                <Link key={item.slug} href={p(item.slug)}>
                  <span
                    className={`relative px-3 py-2 text-sm font-medium rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                      item.slug === "shop"
                        ? isActive(p(item.slug))
                          ? "text-primary font-semibold"
                          : "text-primary/80 hover:text-primary hover:bg-accent"
                        : isActive(p(item.slug))
                          ? "text-primary"
                          : "text-foreground/70 hover:text-foreground hover:bg-accent"
                    }`}
                    data-testid={`link-nav-${item.slug}`}
                  >
                    {t(item.key)}
                    {isActive(p(item.slug)) && <NavDrop />}
                  </span>
                </Link>
              ))}
            </nav>

            {/* Right Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="icon"
                className="relative rounded-full border-primary/15 bg-white/70"
                onClick={openDrawer}
                data-testid="button-cart"
              >
                <ShoppingCart className="h-4 w-4" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -end-1.5 bg-primary text-primary-foreground text-[10px] font-bold rounded-full h-5 w-5 flex items-center justify-center" data-testid="text-cart-count">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleLangToggle}
                data-testid="button-lang-toggle"
                className="gap-1.5 hidden sm:flex rounded-full border-primary/15 bg-white/70 px-4"
              >
                <Globe className="h-4 w-4" />
                <span className="text-xs font-semibold">{lang === "en" ? "العربية" : "English"}</span>
              </Button>

              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="icon" className="lg:hidden rounded-full border-primary/15 bg-white/70" data-testid="button-mobile-menu">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side={isRTL ? "right" : "left"} className="w-[22rem] max-w-[90vw] p-0 overflow-y-auto liquid-bg">
                  <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
                  <div className="sticky top-0 glass border-x-0 border-t-0 px-4 py-4 flex items-center justify-between z-10">
                    <BrandLogo className="h-8 w-auto" />
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => { handleLangToggle(); setMobileOpen(false); }}
                        className="gap-1 text-xs"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        {lang === "en" ? "العربية" : "English"}
                      </Button>
                    </div>
                  </div>

                  <div className="py-3">
                    <Link href={homeHref} onClick={() => setMobileOpen(false)}>
                      <span className="flex items-center gap-3 px-5 py-3 text-sm font-semibold hover:bg-accent/50 transition-colors" data-testid="mobile-link-home">
                        {t("nav.home")}
                      </span>
                    </Link>

                    {navGroups.map((group) => (
                      <div key={group.key} className="border-t border-border/50 first:border-t-0">
                        <button
                          className="w-full flex items-center justify-between px-5 py-3.5 text-sm font-bold text-foreground/80 hover:bg-accent/50 transition-colors"
                          onClick={() => setMobileExpanded(mobileExpanded === group.key ? null : group.key)}
                        >
                          <span>{isRTL ? group.labelAr : group.labelEn}</span>
                          <ChevronDown
                            className={`h-4 w-4 transition-transform duration-200 ${
                              mobileExpanded === group.key ? "rotate-180" : ""
                            }`}
                          />
                        </button>

                        <div
                          className={`overflow-hidden transition-all duration-300 ${
                            mobileExpanded === group.key ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"
                          }`}
                        >
                          <div className="bg-accent/20 pb-2">
                            {group.items.map((item) => {
                              const Icon = item.icon;
                              const href = p(item.slug);
                              return (
                                <Link key={item.slug} href={href} onClick={() => setMobileOpen(false)}>
                                  <span
                                    className={`flex items-center gap-3 px-6 py-2.5 text-sm transition-colors hover:bg-accent/50 ${
                                      location === href ? "text-primary font-medium" : "text-foreground/70"
                                    }`}
                                    data-testid={`mobile-link-${item.slug}`}
                                  >
                                    <Icon className="h-4 w-4 shrink-0 text-primary/70" />
                                    {t(item.key)}
                                  </span>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ))}

                    <div className="border-t mt-1 pt-2">
                      {directLinks.map((item) => {
                        const Icon = item.icon;
                        const href = p(item.slug);
                        return (
                          <Link key={item.slug} href={href} onClick={() => setMobileOpen(false)}>
                            <span
                              className={`flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors hover:bg-accent/50 ${
                                item.slug === "shop" ? "text-primary" : ""
                              } ${location === href ? "text-primary font-semibold bg-primary/5" : ""}`}
                            >
                              <Icon className="h-4 w-4 text-primary/70" />
                              {t(item.key)}
                            </span>
                          </Link>
                        );
                      })}
                    </div>

                    <div className="border-t mt-2 px-5 py-4">
                      <Button
                        className="w-full gap-2"
                        variant="outline"
                        onClick={() => { setMobileOpen(false); openDrawer(); }}
                        data-testid="mobile-button-cart"
                      >
                        <ShoppingCart className="h-4 w-4" />
                        {isRTL ? "سلة التسوق" : "View Cart"}
                        {cartCount > 0 && (
                          <span className="bg-primary text-primary-foreground text-[10px] font-bold rounded-full h-5 w-5 flex items-center justify-center">
                            {cartCount}
                          </span>
                        )}
                      </Button>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>

      {/* Mega Menu Panel — outside header, full viewport width */}
      {activeGroup && activeGroupData && (
        <div
          ref={megaRef}
          className={`fixed ${scrolled ? "top-[64px]" : "top-[64px] sm:top-[80px]"} left-0 right-0 z-40 animate-in fade-in slide-in-from-top-2 duration-200`}
          onMouseEnter={cancelClose}
          onMouseLeave={closeGroup}
          role="dialog"
          aria-label={`${isRTL ? activeGroupData.labelAr : activeGroupData.labelEn} menu`}
        >
          <div className="w-full glass border-x-0 border-t-0 rounded-b-[2rem] shadow-[0_30px_60px_hsl(343_40%_20%/0.12)]">

            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 xl:px-8 py-6">
              <div className={`grid gap-3 ${cols}`}>
                {activeGroupData.items.map((item) => {
                  const Icon = item.icon;
                  const href = p(item.slug);
                  const isActive = location === href;
                  return (
                    <Link
                      key={item.slug}
                      href={href}
                      onClick={() => setActiveGroup(null)}
                      data-testid={`mega-link-${item.slug}`}
                    >
                      <div
                        className={`group flex items-start gap-3 p-4 rounded-2xl border transition-all duration-200 cursor-pointer ${
                          isActive
                            ? "border-primary/30 bg-primary/5 shadow-sm"
                            : "border-transparent hover:border-primary/15 hover:bg-white hover:shadow-md hover:-translate-y-0.5"
                        }`}
                      >
                        <div className={`shrink-0 p-2.5 transition-colors [border-radius:50%_50%_50%_50%/60%_60%_40%_40%] ${
                          isActive ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground"
                        }`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className={`text-sm font-semibold leading-tight ${
                            isActive ? "text-primary" : "text-foreground group-hover:text-primary"
                          }`}>
                            {t(item.key)}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                            {isRTL ? item.descAr : item.descEn}
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Footer strip */}
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-border/60">
                <p className="text-xs text-muted-foreground">
                  {isRTL
                    ? `رائدون في صناعة الأدوية في منطقة الشرق الأوسط وشمال أفريقيا`
                    : `Amman Pharmaceutical Industries — Leading MENA pharmaceutical manufacturer since 1989`}
                </p>
                <button
                  onClick={() => setActiveGroup(null)}
                  className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded"
                  aria-label="Close menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Backdrop */}
          <div
            className="fixed inset-0 -z-10 bg-foreground/10 backdrop-blur-[2px]"
            onClick={() => setActiveGroup(null)}
          />
        </div>
      )}
    </>
  );
}
