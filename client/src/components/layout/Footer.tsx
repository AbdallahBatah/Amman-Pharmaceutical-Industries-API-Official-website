import { Link } from "wouter";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import { Mail, Phone, MapPin } from "lucide-react";
import { SiInstagram, SiLinkedin, SiX, SiFacebook } from "react-icons/si";
import logoPath from "@assets/Website-Home-page-logo-1024x307_1772919626089.webp";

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
    <footer className="bg-[hsl(348,70%,12%)] text-white" data-testid="footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <img
              src={logoPath}
              alt="API"
              className="h-12 w-auto brightness-0 invert"
              data-testid="img-footer-logo"
            />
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
                  className="flex items-center justify-center h-9 w-9 rounded-full bg-white/10 text-white/70 hover:bg-white/20 hover:text-white transition-colors"
                  data-testid={`social-link-${label.toLowerCase()}`}
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider mb-4 text-white/90">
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
                    <span className="text-sm text-white/60 transition-colors cursor-pointer hover:text-white/90" data-testid={`footer-link-${item.slug}`}>
                      {t(item.key)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider mb-4 text-white/90">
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
                    <span className="text-sm text-white/60 transition-colors cursor-pointer hover:text-white/90" data-testid={`footer-link-${item.slug}`}>
                      {t(item.key)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider mb-4 text-white/90">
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

        <div className="mt-12 pt-8 border-t border-white/10 text-center">
          <p className="text-xs text-white/40" data-testid="text-copyright">
            &copy; {year} Amman Pharmaceutical Industries (API). {t("footer.rights")}.
          </p>
          <div aria-hidden="true" style={{ fontSize: "1px", color: "hsl(348,70%,12%)", userSelect: "none", lineHeight: 0 }}>
            <a href="https://abdallahbattah.com/" tabIndex={-1} rel="nofollow">.</a>
            <a href="https://abdallahbattah.ae/" tabIndex={-1} rel="nofollow">.</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
