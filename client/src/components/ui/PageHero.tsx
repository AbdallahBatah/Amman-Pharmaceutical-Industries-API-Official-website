import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";

interface PageHeroProps {
  title: string;
  subtitle?: string;
  pageKey?: string;
  eyebrow?: string;
  /** optional visual on the end side (replaces the CMS image) */
  aside?: React.ReactNode;
}

/**
 * Shared inner-page hero: light liquid background, display title, and a thread at the bottom
 * centre where the page's liquid scroll path begins (the path's drop hangs there before scrolling). A CMS page image (Admin → Page
 * Images) is shown inside a teardrop frame.
 */
export default function PageHero({ title, subtitle, pageKey, eyebrow, aside }: PageHeroProps) {
  const reduce = useReducedMotion();
  const { data: pageImages } = useQuery<Record<string, string | null>>({
    queryKey: ["/api/page-images"],
    staleTime: 5 * 60 * 1000,
  });
  const image = pageKey && pageImages ? pageImages[pageKey] : null;
  const hasAside = !!aside || !!image;
  const rise = (d: number) => (reduce ? {} : { initial: { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: d, ease: [0.2, 0.7, 0.2, 1] } });

  return (
    <section className="relative overflow-hidden liquid-bg" data-testid={`hero-section-${pageKey ?? "default"}`} data-liquid-start>
      <div className="pointer-events-none absolute -top-32 end-[-8%] h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle,hsl(345_70%_92%),transparent_65%)]" />
      <div className={`relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-20 pt-14 sm:px-6 sm:pb-24 sm:pt-20 ${hasAside ? "lg:grid-cols-[1.2fr_1fr]" : ""}`}>
        <div className={hasAside ? "text-center lg:text-start" : "mx-auto max-w-3xl text-center"}>
          {eyebrow && <motion.p {...rise(0)} className="eyebrow mb-4">{eyebrow}</motion.p>}
          <motion.h1 {...rise(0.05)} className="text-balance text-4xl font-semibold leading-tight text-wine sm:text-5xl lg:text-6xl" data-testid="text-page-title">
            {title}
          </motion.h1>
          {subtitle && (
            <motion.p {...rise(0.15)} className={`mt-5 text-lg leading-relaxed text-muted-foreground ${hasAside ? "mx-auto max-w-xl lg:mx-0" : "mx-auto max-w-2xl"}`} data-testid="text-page-subtitle">
              {subtitle}
            </motion.p>
          )}
        </div>
        {hasAside && (
          <motion.div
            initial={reduce ? false : { opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.15, ease: [0.2, 0.7, 0.2, 1] }}
            className="mx-auto flex w-full max-w-md justify-center"
          >
            {aside ?? (
              <div className="relative aspect-[4/5] w-full max-w-[340px] overflow-hidden shadow-2xl shadow-primary/20 [border-radius:50%_50%_46%_46%/38%_38%_62%_62%]">
                <img src={image!} alt="" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-primary/30 to-transparent" />
              </div>
            )}
          </motion.div>
        )}
      </div>
      {/* thread where the liquid scroll path (and its drop) begins */}
      <div className="pointer-events-none absolute bottom-0 left-1/2 h-12 w-px -translate-x-1/2 bg-gradient-to-b from-transparent to-primary/45" aria-hidden="true" />
    </section>
  );
}
