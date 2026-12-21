import { motion, useReducedMotion } from "framer-motion";
import { PATH_DROP } from "@/components/brand/logoPaths";
import { DROP_VIEWBOX } from "./LiquidDrop";

/**
 * Lightweight 2D version of the hero liquid (mobile / low-power / no WebGL):
 * the logo drop with satellite droplets that drift in and merge with it through the #goo filter.
 */
export default function GooeyBlobs({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  // positions are in % of the container; the drop body spans roughly ±20% around the centre
  const sats = [
    { s: 15, x: [-30, -17, -30], y: [-6, 8, -6], d: 5.5 },
    { s: 10, x: [27, 15, 27], y: [20, 10, 20], d: 4.6 },
    { s: 8, x: [22, 29, 22], y: [-24, -12, -24], d: 6.2 },
    { s: 11, x: [-20, -26, -20], y: [30, 20, 30], d: 7 },
  ];
  const pct = (v: number, size: number) => `${(v / size) * 100}%`;
  const fill = "radial-gradient(circle at 35% 30%, hsl(345 75% 52%), hsl(343 72% 26%) 75%)";
  return (
    <div className={`relative ${className}`} aria-hidden="true" data-testid="hero-liquid-2d">
      <div className="absolute inset-0" style={{ filter: "url(#goo)" }}>
        <motion.svg
          viewBox={DROP_VIEWBOX}
          className="absolute left-1/2 top-1/2 h-[66%] w-auto -translate-x-1/2 -translate-y-1/2"
          animate={reduce ? undefined : { scaleX: [1, 1.04, 0.98, 1], scaleY: [1, 0.97, 1.03, 1] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          style={{ transformOrigin: "50% 80%" }}
        >
          <defs>
            <linearGradient id="gb-fill" x1="0" y1="0" x2="0.4" y2="1">
              <stop offset="0" stopColor="hsl(345 72% 50%)" />
              <stop offset="1" stopColor="hsl(343 72% 24%)" />
            </linearGradient>
          </defs>
          <path d={PATH_DROP} fill="url(#gb-fill)" />
        </motion.svg>
        {sats.map((b, i) => (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2 rounded-full"
            style={{ width: `${b.s}%`, aspectRatio: "1", marginLeft: `-${b.s / 2}%`, marginTop: `-${b.s / 2}%`, background: fill }}
            initial={{ x: pct(b.x[0], b.s), y: pct(b.y[0], b.s) }}
            animate={reduce ? undefined : { x: b.x.map((v) => pct(v, b.s)), y: b.y.map((v) => pct(v, b.s)) }}
            transition={{ duration: b.d, repeat: Infinity, ease: "easeInOut" }}
          />
        ))}
      </div>
      {/* glossy highlights (outside the filter so they stay crisp) */}
      <span className="absolute left-[41%] top-[44%] h-[16%] w-[5%] rotate-[18deg] rounded-full bg-white/55 blur-[1.5px]" />
      <span className="absolute left-[44%] top-[62%] h-[4%] w-[4%] rounded-full bg-white/40 blur-[1px]" />
    </div>
  );
}
