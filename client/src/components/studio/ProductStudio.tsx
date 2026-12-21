import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import LiquidDrop from "@/components/liquid/LiquidDrop";
import EyeIllustration, { type EyeHandle } from "@/components/home/EyeIllustration";
import { HairArt, LashArt, NoseArt, TARGETS } from "./Illustrations";
import { CONDITION_STATES, STUDIO, type CategoryKey } from "./studioData";

type Fx = { id: number; kind: "drop" | "mist"; x0: number; y0: number; x1: number; y1: number; d: number; delay: number };
type Phase = "before" | "applying" | "after";

const BASE = import.meta.env.BASE_URL;
const img = (key: string) => `${BASE}studio/${key}.webp`;

/** small line icons for the category tabs */
function CatIcon({ k }: { k: CategoryKey }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      {k === "eye" && <><path {...p} d="M2 12c3-5 7-7 10-7s7 2 10 7c-3 5-7 7-10 7s-7-2-10-7z" /><circle {...p} cx="12" cy="12" r="3" /></>}
      {k === "nose" && <path {...p} d="M10 3c0 5 1 8 5 12c2 2 1 4-2 4c-2 0-3-1-4 0" />}
      {k === "hair" && <path {...p} d="M5 21c0-9 3-15 7-15s7 6 7 15M9 21c0-8 1-12 3-12s3 4 3 12" />}
      {k === "lash" && <path {...p} d="M3 11c3 4 6 5 9 5s6-1 9-5M6 14l-2 3M9 15.5l-1 3M12 16v3M15 15.5l1 3M18 14l2 3" />}
    </svg>
  );
}

interface ProductStudioProps {
  /** "hero" = compact stack for the home hero · "page" = wider two-column layout */
  variant?: "hero" | "page";
  /** called with viewport coordinates when a product lands (e.g. to ripple a background) */
  onSplash?: (x: number, y: number) => void;
  autoplay?: boolean;
}

/**
 * Product studio: the products of a category turn in a ring that the visitor can drag,
 * swipe or step through. The product at the front is "applied" to a drawn illustration
 * (eye, nose, hair, lashes) which shows the problem it treats and then the result.
 */
export default function ProductStudio({ variant = "hero", onSplash, autoplay = true }: ProductStudioProps) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const L = (o: { en: string; ar: string }) => (ar ? o.ar : o.en);
  const reduce = useReducedMotion();

  const [catKey, setCatKey] = useState<CategoryKey>("eye");
  const category = STUDIO.find((c) => c.key === catKey)!;
  const products = category.products;
  const n = products.length;
  const wrap = n >= 5;

  const rot = useMotionValue(0);
  const [r, setR] = useState(0);
  useMotionValueEvent(rot, "change", setR);
  const [active, setActive] = useState(0);
  const [phase, setPhase] = useState<Phase>("before");
  const [fx, setFx] = useState<Fx[]>([]);
  const [W, setW] = useState(480);

  const rootRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const artRef = useRef<HTMLDivElement>(null);
  const eyeRef = useRef<EyeHandle>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const lastUser = useRef(0);
  const fxId = useRef(1);
  const drag = useRef<{ x: number; r0: number; moved: number; t: number; v: number } | null>(null);
  const justDragged = useRef(false);

  const product = products[Math.min(active, n - 1)];

  useLayoutEffect(() => {
    const el = ringRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // ── ring geometry ──
  const spacing = (Math.PI * 2) / (wrap ? n : 5);
  const Rx = Math.min(W * 0.36, 230);
  const Ry = Rx * 0.2;
  const itemW = Math.max(78, Math.min(W * 0.25, variant === "hero" ? 116 : 138));
  const ringH = itemW * 1.25 + Ry * 2 + 26;
  const cy = ringH - Ry - 16;
  const norm = (d: number) => {
    if (!wrap) return d;
    let x = ((d % n) + n) % n;
    if (x > n / 2) x -= n;
    return x;
  };
  const place = (i: number) => {
    const a = norm(i - r) * spacing;
    const depth = (Math.cos(a) + 1) / 2;
    return {
      x: Math.sin(a) * Rx * (ar ? -1 : 1),
      y: Math.cos(a) * Ry,
      depth,
      scale: 0.52 + 0.48 * depth,
      opacity: Math.abs(a) > Math.PI * 0.62 ? Math.max(0, 0.35 - (Math.abs(a) - Math.PI * 0.62)) : 0.35 + 0.65 * depth,
    };
  };

  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  // ── apply the front product to the illustration ──
  const apply = useCallback((idx: number) => {
    clearTimers();
    setFx([]);
    setPhase("before");
    if (reduce) { timers.current.push(setTimeout(() => setPhase("after"), 900)); return; }
    timers.current.push(setTimeout(() => {
      const root = rootRef.current?.getBoundingClientRect();
      const item = itemRefs.current[idx]?.getBoundingClientRect();
      const art = artRef.current?.getBoundingClientRect();
      if (!root || !item || !art) return;
      let tx: number, ty: number;
      if (category.key === "eye" && eyeRef.current) {
        const p = eyeRef.current.pupil();
        tx = p.x; ty = p.y;
      } else {
        const t = category.key === "lash" ? TARGETS[products[idx].condition] : TARGETS[category.key];
        const s = art.width / 400;
        const offY = (art.height - 260 * s) / 2;
        tx = art.left + t.x * s; ty = art.top + offY + t.y * s;
      }
      const x0 = item.left + item.width / 2 - root.left, y0 = item.bottom - root.top - item.height * 0.12;
      const x1 = tx - root.left, y1 = ty - root.top;
      setPhase("applying");
      const list: Fx[] = [];
      if (category.applicator === "spray") {
        for (let k = 0; k < 16; k++) {
          const sx = (Math.random() - 0.5) * 34, sy = (Math.random() - 0.5) * 22;
          list.push({ id: fxId.current++, kind: "mist", x0: x0 + (Math.random() - 0.5) * 10, y0, x1: x1 + sx, y1: y1 + sy, d: 0.7 + Math.random() * 0.3, delay: k * 0.025 });
        }
      } else {
        list.push({ id: fxId.current++, kind: "drop", x0, y0, x1, y1, d: 0.95, delay: 0 });
      }
      setFx(list);
      timers.current.push(setTimeout(() => {
        setPhase("after");
        if (category.key === "eye") eyeRef.current?.land();
        onSplash?.(tx, ty);
      }, category.applicator === "spray" ? 820 : 950));
      timers.current.push(setTimeout(() => setFx([]), 1500));
    }, 550));
  }, [category, products, reduce, ar, onSplash]);

  const settle = useCallback((target: number) => {
    const t = wrap ? target : Math.max(0, Math.min(n - 1, target));
    const idx = ((Math.round(t) % n) + n) % n;
    if (reduce) { rot.set(t); setActive(idx); apply(idx); return; }
    animate(rot, t, { type: "spring", stiffness: 140, damping: 22 });
    if (idx !== active || phase === "before") { setActive(idx); apply(idx); }
  }, [wrap, n, reduce, rot, active, phase, apply]);

  const go = (delta: number) => { lastUser.current = performance.now(); settle(Math.round(rot.get()) + delta); };
  const pick = (i: number) => {
    lastUser.current = performance.now();
    if (i === active) { apply(i); return; }
    const cur = rot.get();
    const d = norm(i - cur);
    settle(Math.round(cur + d));
  };
  const switchCat = (k: CategoryKey) => {
    if (k === catKey) return;
    lastUser.current = performance.now();
    clearTimers(); setFx([]); setPhase("before");
    rot.set(0); setActive(0); setCatKey(k);
  };

  // apply the first product whenever the category changes
  useEffect(() => { apply(0); return clearTimers; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [catKey]);

  // slider autoplay: the ring turns on its own (next product, then the next category);
  // any drag, click or arrow pauses it for a few seconds
  useEffect(() => {
    if (!autoplay || reduce) return;
    let visible = true;
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0.3 });
    if (rootRef.current) io.observe(rootRef.current);
    const id = setInterval(() => {
      if (!visible || document.hidden || performance.now() - lastUser.current < 5000 || drag.current) return;
      if (wrap || active < n - 1) settle(Math.round(rot.get()) + 1);
      else {
        const i = STUDIO.findIndex((c) => c.key === catKey);
        const next = STUDIO[(i + 1) % STUDIO.length].key;
        clearTimers(); setFx([]); setPhase("before"); rot.set(0); setActive(0); setCatKey(next);
      }
    }, 4000);
    return () => { clearInterval(id); io.disconnect(); };
  }, [autoplay, reduce, wrap, active, n, catKey, rot, settle]);

  // ── drag / swipe ──
  const onDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, r0: rot.get(), moved: 0, t: performance.now(), v: 0 };
    lastUser.current = performance.now();
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    d.moved = Math.max(d.moved, Math.abs(dx));
    if (d.moved < 6) return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    const perIndex = Math.max(40, Rx * Math.sin(spacing) * 0.9);
    let next = d.r0 - (dx / perIndex) * (ar ? -1 : 1);
    if (!wrap) next = Math.max(-0.45, Math.min(n - 1 + 0.45, next));
    const now = performance.now();
    d.v = (next - rot.get()) / Math.max(8, now - d.t) * 1000;
    d.t = now;
    rot.set(next);
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved < 6) return;
    justDragged.current = true;
    setTimeout(() => { justDragged.current = false; }, 60);
    settle(Math.round(rot.get() + Math.max(-1.2, Math.min(1.2, d.v * 0.12))));
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(ar ? -1 : 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(ar ? 1 : -1); }
  };

  const states = CONDITION_STATES[product.condition];
  const healed = phase === "after";
  const page = variant === "page";
  const PrevIcon = ar ? ChevronRight : ChevronLeft;
  const NextIcon = ar ? ChevronLeft : ChevronRight;
  const BrowseIcon = ar ? ArrowLeft : ArrowRight;

  const ring = (
    <div
      ref={ringRef}
      className="relative w-full touch-pan-y select-none outline-none focus-visible:ring-2 focus-visible:ring-primary/30 rounded-md"
      style={{ height: ringH }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onKeyDown={onKey}
      tabIndex={0}
      role="listbox"
      aria-label={ar ? "منتجات الفئة — اسحب أو استخدم الأسهم" : "Products in this category — drag or use the arrow keys"}
      data-testid="studio-ring"
    >
      {products.map((p, i) => {
        const s = place(i);
        const front = i === active;
        return (
          <button
            key={p.key}
            ref={(el) => { itemRefs.current[i] = el; }}
            type="button"
            role="option"
            aria-selected={front}
            aria-label={`${ar ? p.nameAr : p.name} — ${L(p.effect)}`}
            onClick={() => { if (!justDragged.current) pick(i); }}
            className="absolute left-1/2 top-0 cursor-grab active:cursor-grabbing"
            style={{
              width: itemW,
              transform: `translate(-50%, 0) translate(${s.x}px, ${cy + s.y - itemW * 1.12}px) scale(${s.scale})`,
              transformOrigin: "50% 100%",
              zIndex: Math.round(s.depth * 100),
              opacity: s.opacity,
              filter: s.depth < 0.5 ? "saturate(.7)" : undefined,
            }}
            data-testid={`studio-product-${p.key}`}
          >
            <img src={img(p.key)} alt={ar ? p.nameAr : p.name} draggable={false} className="pointer-events-none mx-auto block w-full object-contain object-bottom drop-shadow-[0_14px_14px_hsl(330_12%_12%/0.16)]" style={{ height: itemW * 1.1 }} />
          </button>
        );
      })}
      <button type="button" onClick={() => go(-1)} className="absolute start-0 top-[42%] z-[200] flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border-[1.5px] border-ink/20 bg-white text-ink transition hover:border-primary hover:bg-primary hover:text-white" aria-label={ar ? "المنتج السابق" : "Previous product"} data-testid="studio-prev">
        <PrevIcon className="h-5 w-5" />
      </button>
      <button type="button" onClick={() => go(1)} className="absolute end-0 top-[42%] z-[200] flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border-[1.5px] border-ink/20 bg-white text-ink transition hover:border-primary hover:bg-primary hover:text-white" aria-label={ar ? "المنتج التالي" : "Next product"} data-testid="studio-next">
        <NextIcon className="h-5 w-5" />
      </button>
    </div>
  );

  const art = (
    <div ref={artRef} className={`relative mx-auto flex aspect-[400/260] items-center justify-center ${variant === "hero" ? "w-full lg:w-[84%]" : "w-full"}`} data-testid="studio-art">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={catKey}
          className="absolute inset-0 flex items-center justify-center"
          initial={reduce ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.35 }}
        >
          {catKey === "eye" && <EyeIllustration ref={eyeRef} className="w-[96%] overflow-visible" condition={product.condition as "dry" | "red" | "allergy"} healed={healed} />}
          {catKey === "nose" && <NoseArt className="h-full w-full" condition={product.condition} healed={healed} />}
          {catKey === "hair" && <HairArt className="h-full w-full" condition={product.condition} healed={healed} />}
          {catKey === "lash" && <LashArt className="h-full w-full" condition={product.condition} healed={healed} />}
        </motion.div>
      </AnimatePresence>
      {variant === "hero" && (
        <AnimatePresence>
          {healed && (
            <motion.span
              key={product.key}
              className="glass pointer-events-none absolute left-1/2 top-0 z-10 inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border-s-[3px] border-primary px-3.5 py-1.5 font-display text-sm font-bold text-ink shadow-sm"
              style={{ x: "-50%" }}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.4 }}
              data-testid="studio-effect-label"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              {L(product.effect)}
            </motion.span>
          )}
        </AnimatePresence>
      )}
      <span className="sr-only" aria-live="polite">{healed ? `${ar ? product.nameAr : product.name}: ${L(product.effect)}` : ""}</span>
    </div>
  );

  const caption = (
    <div className="glass rounded-md border-t-[3px] !border-t-primary p-4 sm:p-5" aria-live="polite" data-testid="studio-caption">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={product.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3 }}>
          <p className="text-xs font-semibold text-primary">{ar ? product.nameAr : product.name}</p>
          <h3 className="mt-1 text-lg font-bold leading-snug text-ink sm:text-xl">{L(product.effect)}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{L(product.detail)}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors duration-700 ${healed ? "bg-muted text-muted-foreground line-through decoration-1" : "bg-mist text-ink"}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-ink/50" />{L(states.before)}
            </span>
            <BrowseIcon className="h-3.5 w-3.5 text-muted-foreground" />
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors duration-700 ${healed ? "bg-primary text-white" : "bg-muted text-muted-foreground"}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-current" />{L(states.after)}
            </span>
            <button type="button" onClick={() => { lastUser.current = performance.now(); apply(active); }} className="ms-auto inline-flex h-9 items-center gap-1.5 rounded-md px-3 font-display text-sm font-bold text-primary transition hover:bg-mist" data-testid="studio-replay">
              <RotateCcw className="h-3.5 w-3.5" />{ar ? "شوف التأثير" : "See it again"}
            </button>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );

  return (
    <div ref={rootRef} className="relative isolate w-full" data-testid={`product-studio-${variant}`}>
      {/* category tabs */}
      <div className="-mx-1 mb-4 flex gap-1 overflow-x-auto border-b border-border px-1 sm:justify-center" role="tablist" aria-label={ar ? "فئات المنتجات" : "Product categories"}>
        {STUDIO.map((c) => {
          const on = c.key === catKey;
          return (
            <button
              key={c.key}
              role="tab"
              aria-selected={on}
              onClick={() => switchCat(c.key)}
              className={`relative inline-flex h-11 shrink-0 items-center gap-1.5 px-3.5 font-display text-sm font-bold transition-colors ${on ? "text-ink" : "text-ink/55 hover:text-ink"}`}
              data-testid={`studio-tab-${c.key}`}
            >
              {on && <motion.span layoutId={`studio-tab-pill-${variant}`} className="absolute inset-x-3 bottom-0 h-[3px] bg-primary" transition={{ type: "spring", stiffness: 380, damping: 34 }} />}
              <span className="relative"><CatIcon k={c.key} /></span>
              <span className="relative">{L(c.label)}</span>
            </button>
          );
        })}
      </div>

      {page ? (
        <div className="grid items-center gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
          <div>{ring}{art}</div>
          <div className="space-y-4">
            {caption}
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
              {products.map((p, i) => (
                <button key={p.key} onClick={() => pick(i)} className={`rounded-md border bg-white p-1.5 transition ${i === active ? "border-ink shadow-md" : "border-card-border hover:border-ink/40"}`} aria-label={ar ? p.nameAr : p.name}>
                  <img src={img(p.key)} alt="" className="mx-auto h-14 w-full object-contain" />
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          {ring}
          {art}
        </>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span>{ar ? "للتوضيح فقط. يُستخدم المنتج حسب النشرة الداخلية أو إرشاد الصيدلي." : "Illustrative only. Use as directed on the leaflet or by your pharmacist."}</span>
        <Link href={`${localePath("products", lang)}?category=${encodeURIComponent(category.catalogue)}`} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
          {ar ? `تصفّح ${L(category.label) === "العيون" ? "منتجات العيون" : L(category.label)}` : `Browse ${L(category.label).toLowerCase()}`}
          <BrowseIcon className="h-3 w-3" />
        </Link>
      </div>

      {/* applicators (drops / mist) */}
      <div className="pointer-events-none absolute inset-0 z-[300] overflow-visible" aria-hidden="true">
        {fx.map((f) =>
          f.kind === "drop" ? (
            <motion.div
              key={f.id}
              className="absolute left-0 top-0"
              initial={{ x: f.x0, y: f.y0, opacity: 0, scale: 0.3 }}
              animate={{ x: [f.x0, f.x0, f.x1], y: [f.y0, f.y0 + 8, f.y1], opacity: [0, 1, 1, 0], scale: [0.3, 1, 1, 1] }}
              transition={{ duration: f.d + 0.15, times: [0, 0.28, 0.9, 1], ease: ["easeOut", "easeIn", "linear"] }}
            >
              <LiquidDrop className="h-7 w-auto -translate-x-1/2 -translate-y-full sm:h-8" />
            </motion.div>
          ) : (
            <motion.span
              key={f.id}
              className="absolute left-0 top-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[hsl(var(--liquid))]"
              initial={{ x: f.x0, y: f.y0, opacity: 0, scale: 0.4 }}
              animate={{ x: f.x1, y: f.y1, opacity: [0, 1, 0.9, 0], scale: [0.4, 1, 1.3, 0.6] }}
              transition={{ duration: f.d, delay: f.delay, ease: "easeOut" }}
            />
          ),
        )}
      </div>
    </div>
  );
}
