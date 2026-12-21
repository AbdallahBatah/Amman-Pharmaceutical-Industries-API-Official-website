import { useId } from "react";
import { PATH_DROP } from "@/components/brand/logoPaths";

/** The drop from the API logo, drawn as a pixel-like grid of red dots with a white shine. viewBox is cropped to the drop. */
export const DROP_VIEWBOX = "246 -2 53 78";

// dot grid inside the drop's bounding box (logo coordinates); dots grow toward the bottom like a halftone
const DOTS: { x: number; y: number; r: number }[] = [];
for (let y = 2; y <= 74; y += 4.6) {
  const row = Math.round((y - 2) / 4.6);
  for (let x = 249 + (row % 2) * 2.3; x <= 297; x += 4.6) {
    DOTS.push({ x, y, r: 1 + (y / 74) * 1.15 });
  }
}

const DOT_COLOR = "hsl(var(--liquid))";

/** white shine streak on the left side of the drop */
export const DROP_SHINE = "M263 30 C 257 38 254 47 255 57";

/** Dots clipped to the drop shape, with a white shine. Use inside any <svg> that shares the logo coordinate space. */
export function DropDots({ color = DOT_COLOR, shine = true }: { color?: string; shine?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <g>
      <defs>
        <clipPath id={`dd-${id}`}><path d={PATH_DROP} /></clipPath>
      </defs>
      <g clipPath={`url(#dd-${id})`} fill={color}>
        {DOTS.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} />)}
      </g>
      {shine && (
        <g fill="none" stroke="#fff" strokeLinecap="round">
          <path d={DROP_SHINE} strokeWidth={3.4} />
          <path d="M254.5 62 l0 0.1" strokeWidth={3} />
        </g>
      )}
    </g>
  );
}

interface LiquidDropProps {
  className?: string;
  /** "red" = brand red dots (default) · "light" = white dots for dark backgrounds */
  variant?: "red" | "light";
  style?: React.CSSProperties;
}

export default function LiquidDrop({ className, variant = "red", style }: LiquidDropProps) {
  return (
    <svg viewBox={DROP_VIEWBOX} className={className} style={style} aria-hidden="true">
      <DropDots color={variant === "light" ? "#fff" : DOT_COLOR} shine={variant !== "light"} />
    </svg>
  );
}
