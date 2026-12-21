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
 * Shared inner-page hero: a quiet mist band with a left-aligned editorial title. A CMS page image
 * (Admin → Page Images) is shown as a black-and-white photo that turns to colour on hover.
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
    <section className="relative overflow-hidden border-b border-border bg-mist" data-testid={`hero-section-${pageKey ?? "default"}`}>
      <div className={`relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 pt-12 sm:px-6 sm:pb-20 sm:pt-16 ${hasAside ? "lg:grid-cols-[1.2fr_1fr]" : ""}`}>
        <div className="max-w-3xl text-start">
          {eyebrow && <motion.p {...rise(0)} className="eyebrow mb-4">{eyebrow}</motion.p>}
          <motion.h1 {...rise(0.05)} className="text-balance text-4xl font-extrabold leading-[1.1] text-ink sm:text-5xl lg:text-[3.4rem]" data-testid="text-page-title">
            {title}
          </motion.h1>
          {subtitle && (
            <motion.p {...rise(0.15)} className="mt-5 max-w-2xl text-lg leading-relaxed text-slate sm:text-xl" data-testid="text-page-subtitle">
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
              <div className="photo-bw relative aspect-[4/3] w-full overflow-hidden rounded-md shadow-[0_28px_54px_-30px_hsl(330_12%_12%/0.6)]">
                <img src={image!} alt="" className="h-full w-full object-cover" />
              </div>
            )}
          </motion.div>
        )}
      </div>
    </section>
  );
}
