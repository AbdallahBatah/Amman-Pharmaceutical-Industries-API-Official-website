import { useState, useRef, useCallback, useId } from "react";
import { ComposableMap, Geographies, Geography, Marker } from "react-simple-maps";
import { geoCentroid } from "d3-geo";
import { useReducedMotion } from "framer-motion";
import { PATH_DROP } from "@/components/brand/logoPaths";
import { DropDots } from "@/components/liquid/LiquidDrop";
import type { Market } from "@shared/schema";

const GEO_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

const ISO_NUMERIC_MAP: Record<number, string> = {
  400: "JO", 784: "AE", 634: "QA", 512: "OM", 422: "LB",
  368: "IQ", 682: "SA", 414: "KW", 818: "EG", 275: "PS",
  800: "UG", 728: "SS", 434: "LY",  12: "DZ", 834: "TZ",
  788: "TN", 729: "SD", 504: "MA",  24: "AO", 231: "ET",
  232: "ER", 706: "SO", 398: "KZ", 860: "UZ", 762: "TJ",
  268: "GE",  31: "AZ", 795: "TM", 660: "AI",
};

const RED      = "#C21F45";   // countries where API is present
const RED_H    = "#9E1838";
const SELECTED = "#5C1026";
const BASE     = "#EDE7E8";   // other countries (warm grey)
const BASE_H   = "#E2D9DB";
const BORDER   = "#FFFFFF";

// nudge drop positions where the geometric centre falls awkwardly
const CENTROID_FIX: Record<string, [number, number]> = { PS: [35.25, 31.9], LB: [35.9, 33.9], QA: [51.2, 25.3], KW: [47.7, 29.3], AE: [54.2, 24.0] };

/** a very small logo drop that fills with red dots when its country is hovered */
function MapDrop({ filled, reduce }: { filled: boolean; reduce: boolean | null }) {
  const id = useId().replace(/:/g, "");
  const s = 0.13;
  return (
    <g transform={`translate(${-272 * s} ${-74 * s}) scale(${s})`}>
      <defs>
        <clipPath id={`md-${id}`}>
          <rect x="240" y="2" width="70" height="90" style={{ transform: `translateY(${filled ? 0 : 74}px)`, transition: reduce ? "none" : "transform .45s cubic-bezier(.2,.7,.2,1)" }} />
        </clipPath>
      </defs>
      <path d={PATH_DROP} fill="#fff" />
      <g clipPath={`url(#md-${id})`}>
        <DropDots shine={false} />
      </g>
      <path d={PATH_DROP} fill="none" stroke={RED} strokeWidth="1" vectorEffect="non-scaling-stroke" />
    </g>
  );
}

/** the parts of a react-simple-maps geography feature used here */
type GeoFeature = { id: string | number; rsmKey: string; [k: string]: unknown };

interface TooltipState {
  x: number;
  y: number;
  market: Market;
}

interface WorldMapProps {
  markets: Market[];
  lang?: "en" | "ar";
  onCountryClick?: (market: Market) => void;
}

export default function WorldMap({ markets, lang = "en", onCountryClick }: WorldMapProps) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const mapRef = useRef<HTMLDivElement>(null);

  const marketMap = new Map<string, Market>();
  for (const m of markets) {
    marketMap.set(m.isoCode, m);
  }

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!mapRef.current) return;
    const rect = mapRef.current.getBoundingClientRect();
    setTooltip(prev => prev ? { ...prev, x: e.clientX - rect.left, y: e.clientY - rect.top } : null);
  }, []);

  const handleGeoEnter = useCallback((e: React.MouseEvent, market: Market) => {
    if (!mapRef.current) return;
    const rect = mapRef.current.getBoundingClientRect();
    setTooltip({ x: e.clientX - rect.left, y: e.clientY - rect.top, market });
    setHovered(market.isoCode);
  }, []);

  const handleGeoLeave = useCallback(() => {
    setTooltip(null);
    setHovered(null);
  }, []);

  const handleClick = useCallback((market: Market) => {
    setSelected(prev => prev === market.isoCode ? null : market.isoCode);
    setHovered(market.isoCode);
    onCountryClick?.(market);
  }, [onCountryClick]);

  const anguilla = markets.find(m => m.isoCode === "AI");

  return (
    <div ref={mapRef} className="relative w-full select-none" onMouseMove={handleMouseMove} data-testid="world-map">
      <ComposableMap
        projection="geoMercator"
        projectionConfig={{ scale: 130, center: [20, 15] }}
        style={{ width: "100%", height: "auto" }}
        height={420}
      >
        <Geographies geography={GEO_URL}>
          {({ geographies }) =>
            geographies.map((geo) => {
              const numId = Number(geo.id);
              const isoA2 = ISO_NUMERIC_MAP[numId];
              const market = isoA2 ? marketMap.get(isoA2) : undefined;
              const isActive = !!market;
              const isSelected = selected === isoA2;

              return (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  data-testid={isActive ? `map-country-${isoA2}` : undefined}
                  style={{
                    default: {
                      fill: isSelected ? SELECTED : isActive ? (hovered === isoA2 ? RED_H : RED) : BASE,
                      stroke: BORDER,
                      strokeWidth: 0.4,
                      outline: "none",
                      transition: "fill 0.15s ease",
                    },
                    hover: {
                      fill: isSelected ? SELECTED : isActive ? RED_H : BASE_H,
                      stroke: BORDER,
                      strokeWidth: 0.4,
                      outline: "none",
                      cursor: isActive ? "pointer" : "default",
                    },
                    pressed: {
                      fill: isActive ? SELECTED : BASE_H,
                      outline: "none",
                    },
                  }}
                  onMouseEnter={(e) => isActive && market && handleGeoEnter(e, market)}
                  onMouseLeave={handleGeoLeave}
                  onClick={() => isActive && market && handleClick(market)}
                />
              );
            })
          }
        </Geographies>

        {/* a tiny drop on every country where API is present */}
        <Geographies geography={GEO_URL}>
          {({ geographies }: { geographies: GeoFeature[] }) =>
            geographies
              .map((geo: GeoFeature) => ({ geo, iso: ISO_NUMERIC_MAP[Number(geo.id)] }))
              .filter(({ iso }: { iso?: string }) => !!iso && marketMap.has(iso))
              .map(({ geo, iso }: { geo: GeoFeature; iso: string }, i: number) => {
                const market = marketMap.get(iso)!;
                const at = CENTROID_FIX[iso] ?? (geoCentroid(geo) as [number, number]);
                return (
                  <Marker key={`drop-${geo.rsmKey}`} coordinates={at}>
                    <g
                      className={reduce ? undefined : "map-drop"}
                      style={{ cursor: "pointer", animationDelay: `${i * 70}ms` }}
                      onMouseEnter={(e: React.MouseEvent) => handleGeoEnter(e, market)}
                      onMouseLeave={handleGeoLeave}
                      onClick={() => handleClick(market)}
                      data-testid={`map-drop-${iso}`}
                    >
                      <circle r={7} fill="transparent" />
                      <MapDrop filled={hovered === iso || selected === iso} reduce={reduce} />
                    </g>
                  </Marker>
                );
              })
          }
        </Geographies>

        {anguilla && (
          <Marker coordinates={[-63.0686, 18.2206]}>
            <circle
              r={5}
              fill={selected === "AI" ? SELECTED : RED}
              stroke={BORDER}
              strokeWidth={1}
              style={{ cursor: "pointer" }}
              onMouseEnter={(e: any) => handleGeoEnter(e, anguilla)}
              onMouseLeave={handleGeoLeave}
              onClick={() => handleClick(anguilla)}
              data-testid="map-country-AI"
            />
            <title>Anguilla</title>
          </Marker>
        )}
      </ComposableMap>

      {tooltip && (
        <MapTooltip
          tooltip={tooltip}
          lang={lang}
          containerRef={mapRef}
        />
      )}
    </div>
  );
}

function MapTooltip({
  tooltip,
  lang,
  containerRef,
}: {
  tooltip: TooltipState;
  lang: "en" | "ar";
  containerRef: React.RefObject<HTMLDivElement>;
}) {
  const { market, x, y } = tooltip;
  const name = lang === "ar" ? market.nameAr : market.nameEn;
  const details = lang === "ar" ? market.officeDetailsAr : market.officeDetailsEn;
  const region = market.region;

  const containerWidth = containerRef.current?.clientWidth ?? 600;
  const containerHeight = containerRef.current?.clientHeight ?? 420;

  const TW = 240;
  const TH = 110;
  const pad = 12;

  let tx = x + pad;
  let ty = y - TH / 2;

  if (tx + TW > containerWidth - pad) tx = x - TW - pad;
  if (ty < pad) ty = pad;
  if (ty + TH > containerHeight - pad) ty = containerHeight - TH - pad;

  return (
    <div
      className="absolute z-50 pointer-events-none"
      style={{ left: tx, top: ty, width: TW }}
      data-testid="map-tooltip"
    >
      <div className="bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden">
        <div className="bg-[#8B1A3A] px-3 py-2 flex items-center gap-2">
          <span className="text-2xl leading-none">{market.flag}</span>
          <div>
            <p className="text-white font-semibold text-sm leading-tight">{name}</p>
            <p className="text-white/70 text-[11px]">{region}</p>
          </div>
        </div>
        {details && (
          <div className="px-3 py-2">
            <p className="text-gray-600 text-[11px] leading-relaxed line-clamp-3">{details}</p>
          </div>
        )}
        {market.contactInfo && (
          <div className="px-3 pb-2">
            <p className="text-[#8B1A3A] text-[10px] font-medium">{market.contactInfo}</p>
          </div>
        )}
        {!details && !market.contactInfo && (
          <div className="px-3 py-2">
            <p className="text-gray-400 text-[11px] italic">
              {lang === "ar" ? "موزع API المعتمد" : "Authorised API distributor"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
