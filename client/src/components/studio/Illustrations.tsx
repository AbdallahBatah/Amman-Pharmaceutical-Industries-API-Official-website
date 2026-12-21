import { useMemo } from "react";
import type { Condition } from "./studioData";

/**
 * Fine-line illustrations for the product studio (nose, hair, lashes & brows).
 * Each draws a "before" problem for the given condition and turns healthy when `healed`.
 * All share a 400×260 viewBox; TARGETS gives where a drop/spray/serum lands, in viewBox units.
 */

export const ART_VB = { w: 400, h: 260 };
export const TARGETS: Record<string, { x: number; y: number }> = {
  nose: { x: 207, y: 205 },
  hair: { x: 200, y: 96 },
  lashes: { x: 200, y: 200 },
  brows: { x: 205, y: 66 },
};

const INK = "hsl(var(--brand))";
const AQUA = "hsl(var(--aqua))";
const fade = (on: boolean, delay = 0) => ({ opacity: on ? 1 : 0, transition: `opacity 1.2s ease ${delay}s` });

/* ───────────────────────────── Nose (side profile with the airway) ───────────────────────────── */

const AIRWAY = "M206 200 C 198 184 178 162 152 142 C 130 126 106 118 72 118";

export function NoseArt({ condition, healed, className = "" }: { condition: Condition; healed: boolean; className?: string }) {
  const congested = condition === "congested" && !healed;
  const dusty = condition === "rinse" && !healed;
  const dry = condition === "nasal-dry" && !healed;
  return (
    <svg viewBox="0 0 400 260" className={className} role="img" aria-label="Nose illustration" data-testid="art-nose">
      {/* face profile */}
      <path d="M126 4 C 134 40 150 66 168 94 C 190 128 214 158 236 184 C 249 199 246 214 228 216 C 218 217 210 214 202 216 C 194 218 190 226 192 238 C 194 248 200 254 210 258" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M150 70 C 158 66 168 67 174 74" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" opacity=".6" />
      <path d="M128 50 C 140 40 158 40 172 48" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" opacity=".35" />

      {/* nasal tissue + airway */}
      <path d={AIRWAY} fill="none" stroke="hsl(345 50% 94%)" strokeWidth="38" strokeLinecap="round" />
      <path d={AIRWAY} fill="none" stroke={congested ? "hsl(355 60% 88%)" : "hsl(345 40% 90%)"} strokeWidth="38" strokeLinecap="round" opacity=".6" style={{ transition: "stroke 1.2s ease" }} />
      <path d={AIRWAY} fill="none" stroke="#fff" strokeWidth={congested ? 5 : 20} strokeLinecap="round" style={{ transition: "stroke-width 1.4s cubic-bezier(.2,.7,.2,1)" }} />
      {/* swelling */}
      <g fill="hsl(355 62% 84%)" style={fade(congested)}>
        <ellipse cx="168" cy="160" rx="14" ry="9" transform="rotate(38 168 160)" />
        <ellipse cx="128" cy="130" rx="15" ry="8" transform="rotate(20 128 130)" />
        <ellipse cx="96" cy="120" rx="13" ry="7" />
      </g>
      {/* dust & mucus that get rinsed out */}
      <g style={{ ...fade(dusty), transform: dusty ? "none" : "translate(30px, 26px)", transition: "opacity 1.1s ease, transform 1.4s ease" }}>
        {[[188, 180], [170, 164], [148, 142], [124, 128], [100, 121], [160, 152]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 2 ? 2.6 : 3.6} fill={i % 3 ? "hsl(80 18% 60%)" : "hsl(30 14% 58%)"} />
        ))}
      </g>
      {/* dryness & burning */}
      <g fill="none" strokeLinecap="round" style={fade(dry)}>
        <path d="M190 186 l6 -2 l-2 6 l6 -2 M160 150 l6 -2 l-2 6 l6 -2 M120 128 l6 -2 l-2 6 l6 -2" stroke="hsl(30 14% 55%)" strokeWidth="1.2" />
        <path d="M232 222 q4 -6 0 -12 q-4 -6 0 -12 M244 220 q4 -6 0 -12 q-4 -6 0 -12" stroke="hsl(18 80% 60%)" strokeWidth="1.6" />
      </g>
      {/* healthy: protective gel layer (dryness) */}
      <path d={AIRWAY} fill="none" stroke={AQUA} strokeWidth="24" strokeLinecap="round" style={{ opacity: healed && condition === "nasal-dry" ? 0.18 : 0, transition: "opacity 1.2s ease" }} />
      {/* healthy: free airflow */}
      <path d={AIRWAY} fill="none" stroke={AQUA} strokeWidth="2.2" strokeLinecap="round" strokeDasharray="6 10" className="animate-flow" style={{ opacity: healed ? 1 : 0, transition: "opacity 1s ease .3s" }} />
      <g fill="none" stroke={AQUA} strokeWidth="1.8" strokeLinecap="round" style={{ opacity: healed && condition !== "nasal-dry" ? 1 : 0, transition: "opacity 1s ease .6s" }}>
        <path d="M58 112 l-10 6 l10 6" />
      </g>

      {/* nostril (drawn over the airway) */}
      <path d="M188 202 C 176 192 182 174 202 178 C 214 181 222 192 214 204" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="207" cy="206" rx="8" ry="3.5" fill={INK} opacity=".55" />
    </svg>
  );
}

/* ───────────────────────────── Hair (scalp with strands) ───────────────────────────── */

function headPoint(t: number) {
  // head dome: cubic from (70,250) via (70,96) (330,96) to (330,250)
  const p0 = [70, 250], p1 = [70, 96], p2 = [330, 96], p3 = [330, 250];
  const u = 1 - t;
  const x = u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0];
  const y = u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1];
  const dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
  const dy = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
  const l = Math.hypot(dx, dy);
  return { x, y, nx: dy / l, ny: -dx / l, tx: dx / l, ty: dy / l };
}

export function HairArt({ healed, className = "" }: { condition: Condition; healed: boolean; className?: string }) {
  // combed strands: each follows the curve of the head from the parting, then falls past the sides
  const strands = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        const layer = Math.floor(i / 2);
        const r = 3 + (layer % 8) * 2.6;                     // distance off the scalp
        const tStart = 0.5 + side * (0.01 + (layer % 5) * 0.012);
        const tEnd = 0.5 + side * (0.43 + ((layer * 7) % 5) * 0.012);
        const pts: string[] = [];
        for (let k = 0; k <= 18; k++) {
          const t = tStart + (tEnd - tStart) * (k / 18);
          const p = headPoint(t);
          pts.push(`${(p.x + p.nx * r).toFixed(1)} ${(p.y + p.ny * r).toFixed(1)}`);
        }
        const last = headPoint(tEnd);
        const tail = `${(last.x + last.nx * r + side * 6).toFixed(1)} ${Math.min(258, last.y + 26 + (layer % 4) * 8).toFixed(1)}`;
        const root = headPoint(tStart);
        return { d: `M${pts.join(" L")} L${tail}`, x: root.x, y: root.y, sparse: i % 3 === 0 };
      }),
    [],
  );
  return (
    <svg viewBox="0 0 400 260" className={className} role="img" aria-label="Hair illustration" data-testid="art-hair">
      <path d="M70 250 C 70 96, 330 96, 330 250" fill="hsl(345 50% 97%)" stroke={INK} strokeWidth="2.2" />
      <path d="M200 96 L200 112" stroke={INK} strokeWidth="1.2" opacity=".3" />
      {strands.map((s, i) => {
        const visible = healed || s.sparse;
        const grown = healed ? 1 : 0.5;
        return (
          <path
            key={i}
            d={s.d}
            pathLength={1}
            fill="none"
            stroke={healed ? "hsl(var(--wine))" : "hsl(343 15% 58%)"}
            strokeWidth={healed ? 2.2 : 1.1}
            strokeLinecap="round"
            strokeDasharray="1 1"
            style={{
              strokeDashoffset: visible ? 1 - grown : 1,
              transition: `stroke-dashoffset 1.3s cubic-bezier(.2,.7,.2,1) ${healed ? (i % 7) * 0.06 : 0}s, stroke 1s ease, stroke-width 1s ease`,
            }}
          />
        );
      })}
      {/* healthy roots */}
      <g fill={AQUA} style={{ opacity: healed ? 1 : 0, transition: "opacity 1s ease .6s" }}>
        {strands.filter((_, i) => i % 2 === 0).map((s, i) => <circle key={i} cx={s.x} cy={s.y} r="2" />)}
      </g>
    </svg>
  );
}

/* ───────────────────────────── Lashes & brows (closed eye) ───────────────────────────── */

function along(p0: number[], p1: number[], p2: number[], p3: number[], t: number) {
  const u = 1 - t;
  const x = u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0];
  const y = u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1];
  const dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
  const dy = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
  const l = Math.hypot(dx, dy);
  return { x, y, tx: dx / l, ty: dy / l };
}

export function LashArt({ condition, healed, className = "" }: { condition: Condition; healed: boolean; className?: string }) {
  const lashFull = condition !== "lashes" || healed;
  const browFull = condition !== "brows" || healed;
  const lashes = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => {
        const t = 0.08 + (i / 33) * 0.84;
        const p = along([86, 170], [150, 214], [250, 214], [314, 170], t);
        const out = (t - 0.5) * 1.6;
        const nx = -p.ty, ny = p.tx; // points downward (outside of the closed lid)
        const len = 24 + Math.sin(t * Math.PI) * 8;
        const ex = p.x + (nx + out * 0.5) * len, ey = p.y + ny * len;
        const cx = p.x + nx * len * 0.6 + out * 10, cy = p.y + ny * len * 0.9;
        return { d: `M${p.x.toFixed(1)} ${p.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${(ex + out * 6).toFixed(1)} ${(ey - 6).toFixed(1)}`, sparse: i % 3 === 0 };
      }),
    [],
  );
  const brows = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => {
        const t = 0.04 + (i / 45) * 0.92;
        const p = along([92, 96], [160, 52], [250, 50], [318, 86], t);
        const len = 12 + Math.sin(t * Math.PI) * 8 - t * 4;
        const ang = -0.9 + t * 0.6;
        const ex = p.x + Math.cos(ang) * len, ey = p.y + Math.sin(ang) * len + (i % 2) * 3;
        return { d: `M${p.x.toFixed(1)} ${(p.y + 5).toFixed(1)} L${ex.toFixed(1)} ${ey.toFixed(1)}`, sparse: i % 3 === 0 };
      }),
    [],
  );
  const hairLine = (full: boolean, sparse: boolean, i: number, len: number) => ({
    strokeDashoffset: full || sparse ? 1 - (full ? 1 : len) : 1,
    transition: `stroke-dashoffset 1.2s cubic-bezier(.2,.7,.2,1) ${healed ? (i % 8) * 0.05 : 0}s, stroke 1s ease`,
  });
  return (
    <svg viewBox="0 0 400 260" className={className} role="img" aria-label="Lashes and brows illustration" data-testid="art-lash">
      {/* brow */}
      <g fill="none" strokeLinecap="round">
        {brows.map((b, i) => (
          <path key={i} d={b.d} pathLength={1} strokeDasharray="1 1" stroke={browFull ? "hsl(var(--wine))" : "hsl(343 12% 62%)"} strokeWidth={browFull ? 2 : 1.2} style={hairLine(browFull, b.sparse, i, 0.55)} />
        ))}
      </g>
      {/* closed eye */}
      <path d="M100 150 C 160 182, 240 182, 300 150" fill="none" stroke={INK} strokeWidth="1.2" opacity=".3" />
      <path d="M86 170 C 150 214, 250 214, 314 170" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <g fill="none" strokeLinecap="round">
        {lashes.map((l, i) => (
          <path key={i} d={l.d} pathLength={1} strokeDasharray="1 1" stroke={lashFull ? "hsl(var(--wine))" : "hsl(343 12% 58%)"} strokeWidth={lashFull ? 2 : 1.2} style={hairLine(lashFull, l.sparse, i, 0.45)} />
        ))}
      </g>
      {/* serum sheen once applied */}
      <path d={condition === "brows" ? "M100 92 C 165 52, 250 50, 312 84" : "M92 176 C 152 218, 248 218, 308 176"} fill="none" stroke={AQUA} strokeWidth="3" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" style={{ strokeDashoffset: healed ? 0 : 1, opacity: healed ? 0.5 : 0, transition: "stroke-dashoffset 1s ease, opacity 1s ease" }} />
    </svg>
  );
}
