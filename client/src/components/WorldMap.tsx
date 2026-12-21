import { useState, useRef, useCallback, useId } from "react";
import { ComposableMap, Geographies, Geography, Marker } from "react-simple-maps";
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

const RED      = "#6B1430";   // countries where API is present
const RED_H    = "#231F21";
const SELECTED = "#3A0B19";
const BASE     = "#E8E4E2";   // other countries (warm grey)
const BASE_H   = "#DCD7D5";
const BORDER   = "#FFFFFF";

// nudge drop positions where the geometric centre falls awkwardly

/** a very small logo drop that fills with red dots when its country is hovered */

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
      <div className="bg-white rounded-md shadow-2xl border border-gray-200 overflow-hidden">
        <div className="bg-[#231F21] border-t-[3px] border-[#6B1430] px-3 py-2 flex items-center gap-2">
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
            <p className="text-[#6B1430] text-[10px] font-medium">{market.contactInfo}</p>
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
