import { Link } from "wouter";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import { Mail, Phone, MapPin } from "lucide-react";
import { SiInstagram, SiLinkedin, SiX, SiFacebook } from "react-icons/si";
import BrandLogo from "@/components/brand/BrandLogo";

const socialLinks = [
  { icon: SiInstagram, href: "https://www.instagram.com/amman_pharma/", label: "Instagram" },
  { icon: SiLinkedin, href: "https://www.linkedin.com/company/amman-pharmaceutical-industries", label: "LinkedIn" },
  { icon: SiX, href: "https://x.com/AmmanPharma", label: "X" },
  { icon: SiFacebook, href: "https://www.facebook.com/ammanpharma", label: "Facebook" },
];

export default function Footer() {
  const { t, lang } = useI18n();
  const year = new Date().getFullYear();

  function p(slug: string) {
    return localePath(slug, lang);
  }

  return (
    <footer className="relative z-[1] overflow-hidden border-t-4 border-primary bg-ink text-white" data-testid="footer">
      {/* watermark mark */}
      <BrandLogo markOnly tone="light" className="pointer-events-none absolute -bottom-16 end-[-4rem] h-80 w-auto opacity-[0.04]" title="" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <div data-testid="img-footer-logo">
              <BrandLogo tone="light" className="h-14 w-auto" />
            </div>
            <p className="text-sm text-white/70 leading-relaxed">
              {t("footer.tagline")}
            </p>
            <div className="flex items-center gap-3 pt-2">
              {socialLinks.map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex items-center justify-center h-10 w-10 rounded-md bg-white/5 text-white/80 ring-1 ring-white/15 hover:bg-primary hover:ring-primary hover:text-white transition-all"
                  data-testid={`social-link-${label.toLowerCase()}`}
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-display text-base font-bold mb-5 text-white after:mt-3 after:block after:h-[2px] after:w-8 after:bg-primary">
              {t("nav.corporate")}
            </h4>
            <ul className="space-y-2.5">
              {[
                { key: "nav.about",     slug: "about" },
                { key: "nav.strategy",  slug: "strategy" },
                { key: "nav.leadership", slug: "leadership" },
                { key: "nav.board",     slug: "board-of-directors" },
                { key: "nav.csr",       slug: "corporate-responsibility" },
                { key: "nav.journey",   slug: "journey" },
              ].map((item) => (
                <li key={item.slug}>
                  <Link href={p(item.slug)}>
                    <span className="text-sm text-white/65 transition-colors cursor-pointer hover:text-white hover:underline hover:decoration-primary hover:decoration-2 hover:underline-offset-4" data-testid={`footer-link-${item.slug}`}>
                      {t(item.key)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-display text-base font-bold mb-5 text-white after:mt-3 after:block after:h-[2px] after:w-8 after:bg-primary">
              {t("nav.operations")}
            </h4>
            <ul className="space-y-2.5">
              {[
                { key: "nav.facilities", slug: "facilities" },
                { key: "nav.quality",    slug: "quality" },
                { key: "nav.markets",    slug: "markets" },
                { key: "nav.products",   slug: "products" },
                { key: "nav.shop",       slug: "shop" },
                { key: "nav.safety",     slug: "safety" },
              ].map((item) => (
                <li key={item.slug}>
                  <Link href={p(item.slug)}>
                    <span className="text-sm text-white/65 transition-colors cursor-pointer hover:text-white hover:underline hover:decoration-primary hover:decoration-2 hover:underline-offset-4" data-testid={`footer-link-${item.slug}`}>
                      {t(item.key)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-display text-base font-bold mb-5 text-white after:mt-3 after:block after:h-[2px] after:w-8 after:bg-primary">
              {t("contact.title")}
            </h4>
            <ul className="space-y-3">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 mt-0.5 text-white/50 shrink-0" />
                <span className="text-sm text-white/60">{t("contact.factoryAddr")}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-white/50 shrink-0" />
                <span className="text-sm text-white/60" dir="ltr">+962 6 4023072</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-white/50 shrink-0" />
                <a href="mailto:BD@ammanpharma.com" className="text-sm text-white/60">
                  BD@ammanpharma.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-white/10 text-center">
          <p className="text-xs text-white/40" data-testid="text-copyright">
            &copy; {year} Amman Pharmaceutical Industries (API). {t("footer.rights")}.
          </p>
          <div aria-hidden="true" style={{ fontSize: "1px", color: "hsl(343,72%,15%)", userSelect: "none", lineHeight: 0 }}>
            <a href="https://abdallahbattah.com/" tabIndex={-1} rel="nofollow">.</a>
            <a href="https://abdallahbattah.ae/" tabIndex={-1} rel="nofollow">.</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
