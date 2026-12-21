import { LOGO_VIEWBOX, MARK_VIEWBOX, PATH_A, PATH_P, PATH_I, PATH_WORD_EN, PATH_WORD_AR } from "./logoPaths";

type Tone = "brand" | "light" | "wine";

const fills: Record<Tone, string> = {
  brand: "hsl(var(--brand))",
  light: "#ffffff",
  wine: "hsl(var(--wine))",
};

interface BrandLogoProps {
  tone?: Tone;
  /** mark only (A P I + drop) without the company name */
  markOnly?: boolean;
  className?: string;
  title?: string;
}

/** Crisp vector version of the official API logo (traced from the brand file). */
export default function BrandLogo({ tone = "brand", markOnly = false, className, title = "Amman Pharmaceutical Industries — شركة عمان للصناعات الدوائية" }: BrandLogoProps) {
  const fill = fills[tone];
  return (
    <svg
      viewBox={markOnly ? MARK_VIEWBOX : LOGO_VIEWBOX}
      className={className}
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
      data-testid="img-logo"
    >
      <title>{title}</title>
      <g fill={fill} fillRule="evenodd">
        <path d={PATH_A} />
        <path d={PATH_P} />
        <path d={PATH_I} />
        {!markOnly && (
          <>
            <path d={PATH_WORD_EN} />
            <path d={PATH_WORD_AR} />
          </>
        )}
      </g>
    </svg>
  );
}
