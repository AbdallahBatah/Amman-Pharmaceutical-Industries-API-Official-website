/** Animated liquid wave edge. Place at the top or bottom of a section; `color` fills the wave. */
export default function WaveDivider({ color = "hsl(var(--background))", flip = false, className = "", height = 70 }: { color?: string; flip?: boolean; className?: string; height?: number }) {
  // a periodic path two periods wide so translateX(-50%) loops seamlessly
  const wave = (amp: number, y: number) => {
    let d = `M0 ${y}`;
    for (let i = 0; i < 4; i++) {
      const x = i * 400;
      d += ` C${x + 100} ${y - amp} ${x + 100} ${y - amp} ${x + 200} ${y} S${x + 300} ${y + amp} ${x + 400} ${y}`;
    }
    return `${d} V120 H0 Z`;
  };
  return (
    <div className={`pointer-events-none absolute inset-x-0 overflow-hidden leading-none ${flip ? "top-0 rotate-180" : "bottom-0"} ${className}`} style={{ height }} aria-hidden="true">
      <svg className="absolute bottom-0 h-full w-[200%] animate-wave-slow opacity-50" viewBox="0 0 1600 120" preserveAspectRatio="none">
        <path d={wave(18, 60)} fill={color} />
      </svg>
      <svg className="absolute bottom-0 h-full w-[200%] animate-wave" viewBox="0 0 1600 120" preserveAspectRatio="none">
        <path d={wave(12, 74)} fill={color} />
      </svg>
    </div>
  );
}
