interface PageHeroProps {
  title: string;
  subtitle?: string;
}

export default function PageHero({ title, subtitle }: PageHeroProps) {
  return (
    <section className="relative bg-gradient-to-br from-[hsl(348,70%,15%)] via-[hsl(348,70%,22%)] to-[hsl(348,50%,28%)] py-20 sm:py-28 overflow-hidden">
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl" />
        <div className="absolute bottom-0 right-0 w-72 h-72 bg-white rounded-full translate-x-1/3 translate-y-1/3 blur-3xl" />
      </div>
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 text-center">
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4" data-testid="text-page-title">
          {title}
        </h1>
        {subtitle && (
          <p className="text-base sm:text-lg text-white/70 max-w-3xl mx-auto leading-relaxed" data-testid="text-page-subtitle">
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
}
