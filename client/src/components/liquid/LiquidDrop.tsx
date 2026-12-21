import { useId } from "react";
import { PATH_DROP } from "@/components/brand/logoPaths";

/** The drop from the API logo as a glossy, standalone shape. viewBox is cropped to the drop. */
export const DROP_VIEWBOX = "249 0 47 74";

interface LiquidDropProps {
  className?: string;
  /** "solid" = brand maroon glossy drop, "glass" = translucent, "light" = white drop */
  variant?: "solid" | "glass" | "light";
  style?: React.CSSProperties;
}

export default function LiquidDrop({ className, variant = "solid", style }: LiquidDropProps) {
  const id = useId().replace(/:/g, "");
  const stops =
    variant === "light"
      ? ["#ffffff", "#f6e6ea"]
      : variant === "glass"
        ? ["hsl(343 69% 45% / .55)", "hsl(343 69% 28% / .8)"]
        : ["hsl(345 72% 48%)", "hsl(343 72% 24%)"];
  return (
    <svg viewBox={DROP_VIEWBOX} className={className} style={style} aria-hidden="true">
      <defs>
        <linearGradient id={`dg-${id}`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor={stops[0]} />
          <stop offset="1" stopColor={stops[1]} />
        </linearGradient>
        <radialGradient id={`dh-${id}`} cx="0.35" cy="0.3" r="0.6">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={PATH_DROP} fill={`url(#dg-${id})`} />
      {variant !== "light" && (
        <ellipse cx="262" cy="45" rx="5" ry="10" fill={`url(#dh-${id})`} transform="rotate(18 262 45)" />
      )}
    </svg>
  );
}
