import { PATH_DROP } from "@/components/brand/logoPaths";

/** The drop from the API logo, drawn as a clear liquid drop (fine outline, light tint, highlight). */
export const DROP_VIEWBOX = "246 -2 53 78";

interface LiquidDropProps {
  className?: string;
  /** "clear" = drawn eye-drop (default) · "light" = white line drawing for dark backgrounds */
  variant?: "clear" | "light";
  style?: React.CSSProperties;
}

export default function LiquidDrop({ className, variant = "clear", style }: LiquidDropProps) {
  const light = variant === "light";
  const line = light ? "#fff" : "hsl(var(--brand))";
  return (
    <svg viewBox={DROP_VIEWBOX} className={className} style={style} aria-hidden="true" overflow="visible">
      <path d={PATH_DROP} fill={light ? "rgba(255,255,255,.08)" : "hsl(var(--aqua-soft))"} stroke={line} strokeWidth={1.6} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      {/* inner liquid line + highlight, drawn by hand */}
      <path d="M257 52 q4 9 16 9" fill="none" stroke={light ? "#fff" : "hsl(var(--aqua))"} strokeWidth={1.4} strokeLinecap="round" opacity={0.8} vectorEffect="non-scaling-stroke" />
      <path d="M263 31 q-5 7 -5 14" fill="none" stroke={line} strokeWidth={1.4} strokeLinecap="round" opacity={0.55} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
