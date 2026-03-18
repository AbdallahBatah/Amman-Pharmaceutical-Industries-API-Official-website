import { useQuery } from "@tanstack/react-query";

interface PageHeroProps {
  title: string;
  subtitle?: string;
  pageKey?: string;
}

export default function PageHero({ title, subtitle, pageKey }: PageHeroProps) {
  const { data: pageImages } = useQuery<Record<string, string | null>>({
    queryKey: ["/api/page-images"],
    staleTime: 5 * 60 * 1000,
  });

  const backgroundImage = pageKey && pageImages ? pageImages[pageKey] : null;

  return (
    <section
      className="relative py-20 sm:py-28 overflow-hidden"
      style={backgroundImage ? { backgroundImage: `url(${backgroundImage})`, backgroundSize: "cover", backgroundPosition: "center" } : {}}
      data-testid={`hero-section-${pageKey ?? "default"}`}
    >
      {backgroundImage ? (
        <div className="absolute inset-0 bg-black/55" />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(348,70%,15%)] via-[hsl(348,70%,22%)] to-[hsl(348,50%,28%)]">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl" />
            <div className="absolute bottom-0 right-0 w-72 h-72 bg-white rounded-full translate-x-1/3 translate-y-1/3 blur-3xl" />
          </div>
        </div>
      )}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 text-center">
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4" data-testid="text-page-title">
          {title}
        </h1>
        {subtitle && (
          <p className="text-base sm:text-lg text-white/80 max-w-3xl mx-auto leading-relaxed" data-testid="text-page-subtitle">
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
}
