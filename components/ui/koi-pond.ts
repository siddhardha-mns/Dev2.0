/**
 * Koi pond easter egg: a small school of top-down koi made of glyph cells.
 *
 * - Tap the FAQ floor cat (or its yarn ball) three times: ripples open at the yarn ball and twelve koi swim out of it.
 *   They swirl around a slowly drifting pond centre, wander, rest and surge, keep their spacing,
 *   and give way to the whale shark (via the shared creature stage). Click a koi and it darts
 *   off; the rest startle and follow it out. Left alone, they leave on their own after a while.
 * - No React, no dependencies: one fixed, pointer-events:none canvas appended to <body> for the
 *   duration of the visit and removed afterwards. Clicks are only observed, never captured.
 * - Each koi is rasterised ONCE into a lattice of cells (patterns, shading, outline baked in).
 *   Every frame the lattice is bent along a travelling spine wave, the fins flutter about their
 *   roots, the tail veil lags, and the whole fish is placed with a sub-pixel rotation.
 *
 * Tune or disable everything in KOI_POND_OPTIONS below.
 */
import { forEachObstacle } from "@/components/ui/creature-stage";

export type KoiVariety =
  | "kohaku" | "tancho" | "sanke" | "showa" | "ogon" | "orenji" | "asagi" | "benigoi"
  | "yamabuki" | "hiutsuri" | "kujaku";

export type KoiPondOptions = {
  /** Master switch. */
  enabled: boolean;
  /** How many koi swim out (one per variety, cycling if there are fewer varieties). */
  count: number;
  /** Which varieties, in order. */
  varieties: readonly KoiVariety[];
  /** Size multiplier (1 ≈ 80–95 px long on desktop). */
  size: number;
  /** Swim speed multiplier. */
  speed: number;
  /** Seconds before the school leaves on its own. */
  duration: number;
  /** Overlay stacking: above page content, just below the whale shark (40) and the nav (50). */
  zIndex: number;
  /** What summons the koi. "cat" = three taps on the FAQ floor cat or its yarn ball; "manual" = only summonKoiPond(). */
  trigger: "cat" | "manual";
};

export const KOI_POND_OPTIONS: KoiPondOptions = {
  enabled: true,
  count: 12,
  varieties: ["kohaku", "ogon", "showa", "tancho", "orenji", "sanke", "asagi", "benigoi", "yamabuki", "hiutsuri", "kujaku", "kohaku"],
  size: 1,
  speed: 1,
  duration: 22,
  zIndex: 39,
  trigger: "cat",
};

/* ─────────────────────────── helpers ─────────────────────────── */

type Rgb = readonly [number, number, number];

const TAU = Math.PI * 2;
const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const hash2 = (a: number, b: number) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const wrapA = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const scale = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
/** Smooth value noise, for organic patch edges. */
const noise = (x: number, y: number, seed: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), o = (seed * 31) | 0;
  const a = hash2(xi + o, yi), b = hash2(xi + 1 + o, yi), c = hash2(xi + o, yi + 1), d = hash2(xi + 1 + o, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

/* ─────────────────────────── varieties ─────────────────────────── */
/* Bright, saturated colours chosen to read on the site's pale paper background. */

const WHITE: Rgb = [252, 252, 249];
const RED: Rgb = [236, 58, 34];
const SUMI: Rgb = [30, 30, 36];
const GOLD: Rgb = [250, 188, 30];
const ORANGE: Rgb = [255, 122, 20];
const BLUE: Rgb = [66, 112, 176];
const CRIMSON: Rgb = [224, 42, 32];
const YELLOW: Rgb = [255, 214, 40];
const SLATE: Rgb = [92, 112, 140];

/** A pattern patch in body space: s = 0..0.8 along the body, y = lateral in half-widths. */
type Patch = { s: number; y: number; rs: number; ry: number; col: Rgb };
type VarietyDef = { base: Rgb; metal?: boolean; patches: (r: (n: number) => number) => Patch[] };

const VARIETY: Record<KoiVariety, VarietyDef> = {
  kohaku: {
    base: WHITE,
    patches: (r) => [0, 1, 2].map((i) => ({ s: 0.1 + i * 0.21 + r(i) * 0.05, y: (r(i + 5) - 0.5) * 0.5, rs: 0.075 + r(i + 9) * 0.035, ry: 0.85 + r(i + 13) * 0.4, col: RED })),
  },
  tancho: { base: WHITE, patches: () => [{ s: 0.085, y: 0, rs: 0.042, ry: 0.5, col: RED }] },
  sanke: {
    base: WHITE,
    patches: (r) => [
      ...[0, 1, 2].map((i) => ({ s: 0.12 + i * 0.2 + r(i) * 0.05, y: (r(i + 5) - 0.5) * 0.5, rs: 0.07, ry: 0.85, col: RED })),
      ...[0, 1, 2, 3].map((i) => ({ s: 0.27 + i * 0.12 + r(i + 20) * 0.04, y: (r(i + 24) - 0.5) * 1.4, rs: 0.032, ry: 0.34, col: SUMI })),
    ],
  },
  showa: {
    base: SUMI,
    patches: (r) => [
      { s: 0.1, y: 0, rs: 0.08, ry: 1, col: RED },
      { s: 0.37, y: (r(1) - 0.5) * 0.6, rs: 0.1, ry: 0.9, col: RED },
      { s: 0.25, y: -0.5, rs: 0.06, ry: 0.5, col: WHITE },
      { s: 0.57, y: 0.4, rs: 0.07, ry: 0.6, col: WHITE },
      { s: 0.65, y: -0.3, rs: 0.06, ry: 0.7, col: RED },
    ],
  },
  ogon: { base: GOLD, metal: true, patches: () => [] },
  orenji: { base: ORANGE, metal: true, patches: () => [] },
  asagi: {
    base: BLUE,
    patches: () => [
      { s: 0.42, y: 1.05, rs: 0.4, ry: 0.4, col: ORANGE },
      { s: 0.42, y: -1.05, rs: 0.4, ry: 0.4, col: ORANGE },
      { s: 0.05, y: 0.8, rs: 0.06, ry: 0.45, col: ORANGE },
      { s: 0.05, y: -0.8, rs: 0.06, ry: 0.45, col: ORANGE },
    ],
  },
  benigoi: { base: CRIMSON, patches: () => [] },
  yamabuki: { base: YELLOW, metal: true, patches: () => [] },
  hiutsuri: {
    base: SUMI,
    patches: (r) => [0, 1, 2].map((i) => ({ s: 0.12 + i * 0.22 + r(i + 30) * 0.05, y: (r(i + 33) - 0.5) * 0.8, rs: 0.08 + r(i + 36) * 0.03, ry: 1.0 + r(i + 39) * 0.5, col: ORANGE })),
  },
  kujaku: {
    base: WHITE,
    metal: true,
    patches: (r) => [
      ...[0, 1, 2].map((i) => ({ s: 0.14 + i * 0.2 + r(i + 50) * 0.05, y: (r(i + 53) - 0.5) * 0.6, rs: 0.08, ry: 0.9, col: ORANGE })),
      ...[0, 1, 2].map((i) => ({ s: 0.24 + i * 0.18 + r(i + 56) * 0.04, y: (r(i + 59) - 0.5) * 1.3, rs: 0.04, ry: 0.4, col: SLATE })),
    ],
  },
};

/* ─────────────────────────── one koi, rasterised ─────────────────────────── */

const GLYPHS = " .:-=+*#%@o";

/** Body half-width (cells) at s = 0..0.8. */
const prof = (wm: number, s: number) => {
  const t = s / 0.8;
  if (t >= 1) return 0.3;
  return wm * (0.92 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.58)), 0.8) + 0.12 * (1 - t)) + 0.25;
};

/** Pectoral and pelvic fins: [s of root, length (× L), rest angle, flutter rate]. */
const FINS = [[0.21, 0.15, 0.5, 0.85], [0.54, 0.09, 0.62, 1.3]] as const;

type Part = 0 | 1 | 2; // body, fin, tail
type KoiCell = {
  /** Rest position: u = cells behind the nose, v = lateral. */
  u: number; v: number; s: number; part: Part;
  /** Fin root (rest) and side, for fin cells. */
  ru: number; rv: number; side: number; fin: number;
  /** Tail progress 0..1, for tail cells. */
  t2: number;
  a: number; sprite: HTMLCanvasElement; metal: boolean;
};

type Koi = {
  cells: KoiCell[];
  L: number; T: number; wm: number; metal: boolean;
  x: number; y: number; th: number; base: number;
  ph: number; fph: number; amp: number; bend: number; turn: number; wd: number; burst: number;
  re: number; restT: number; nextRest: number; seed: number;
  spin: number; orbitR: number; z: number;
  mode: "wait" | "enter" | "swim" | "leave" | "gone"; delay: number; age: number; leaveIn: number;
  /** Where the koi flees from when it leaves (NaN = the pond centre), and its exit direction. */
  fromX: number; fromY: number; ox: number; oy: number;
  vis: number; trailIn: number;
};

/* ─────────────────────────── the overlay ─────────────────────────── */

type Ripple = { x: number; y: number; age: number; life: number; r0: number; r1: number };
type Mote = { x: number; y: number; age: number; life: number };

const MIN_FRAME_MS = 12; // caps at ~60 fps on 120/144 Hz displays
const FONT = 'ui-monospace, "SFMono-Regular", "JetBrains Mono", Menlo, Consolas, monospace';
const WATER: Rgb = [46, 112, 150];

type Pond = { stop: () => void };
let active: Pond | null = null;

const reducedMotion = () =>
  typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Release the koi from `origin` (viewport CSS px; defaults to the screen centre).
 * Returns false when disabled, already swimming, or reduced motion is on.
 */
export function summonKoiPond(origin?: { x: number; y: number }, overrides: Partial<KoiPondOptions> = {}): boolean {
  const o = { ...KOI_POND_OPTIONS, ...overrides };
  if (!o.enabled || active || typeof document === "undefined" || reducedMotion()) return false;
  active = startPond(o, origin);
  return true;
}

/** Called by the trigger site: only swims when the configured trigger matches. */
export function triggerKoiPond(source: KoiPondOptions["trigger"], origin?: { x: number; y: number }): boolean {
  return KOI_POND_OPTIONS.trigger === source && summonKoiPond(origin);
}

export function stopKoiPond() {
  active?.stop();
}

function startPond(o: KoiPondOptions, origin?: { x: number; y: number }): Pond {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let vw = window.innerWidth, vh = window.innerHeight;

  // Small koi: cells of 3–5 CSS px, snapped to whole device pixels so the sprites stay sharp.
  const cellD = Math.max(3, Math.round(clamp(vw / 290, 3, 5) * o.size * dpr));
  const cs = cellD / dpr;
  const drawGlyphs = cellD >= 8;

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.koiPond = "";
  Object.assign(canvas.style, {
    position: "fixed", inset: "0", width: "100vw", height: "100vh",
    pointerEvents: "none", zIndex: String(o.zIndex), userSelect: "none",
  } satisfies Partial<CSSStyleDeclaration>);
  const ctx = canvas.getContext("2d");
  if (!ctx) return { stop: () => { active = null; } };

  const sizeCanvas = () => {
    vw = window.innerWidth;
    vh = window.innerHeight;
    canvas.width = Math.ceil(vw * dpr);
    canvas.height = Math.ceil(vh * dpr);
  };
  sizeCanvas();
  document.body.appendChild(canvas);

  /* Sprites: one per (colour, glyph), an inset rounded square with a faint glyph. */
  const sprites = new Map<string, HTMLCanvasElement>();
  // Tiny cells get no gap (it would read as speckle); larger ones get a thin seam like the whale.
  const gap = cellD < 7 ? 0 : Math.max(1, Math.round(cellD * 0.1));
  const sprite = (c: Rgb, g: number) => {
    const q = (n: number) => clamp(Math.round(n / 6) * 6, 0, 255);
    const r = q(c[0]), gr = q(c[1]), b = q(c[2]);
    const key = `${r},${gr},${b},${g}`;
    let s = sprites.get(key);
    if (s) return s;
    s = document.createElement("canvas");
    s.width = s.height = cellD;
    const x = s.getContext("2d")!;
    x.fillStyle = `rgb(${r},${gr},${b})`;
    x.beginPath();
    if (x.roundRect) x.roundRect(gap / 2, gap / 2, cellD - gap, cellD - gap, Math.max(0.5, cellD * 0.14));
    else x.rect(gap / 2, gap / 2, cellD - gap, cellD - gap);
    x.fill();
    if (drawGlyphs && g > 0) {
      const lum = (0.3 * r + 0.59 * gr + 0.11 * b) / 255;
      x.fillStyle = lum > 0.55 ? "rgba(20,20,34,0.34)" : "rgba(255,255,255,0.42)";
      x.font = `700 ${Math.round(cellD * 0.66)}px ${FONT}`;
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText(GLYPHS[g], cellD / 2, cellD / 2 + cellD * 0.04);
    }
    sprites.set(key, s);
    return s;
  };
  // Soft shadow on the "pond floor", and the sheen that sweeps over metallic koi.
  const shadow = document.createElement("canvas");
  shadow.width = shadow.height = 64;
  {
    const x = shadow.getContext("2d")!;
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(14,36,52,0.42)");
    gr.addColorStop(0.6, "rgba(14,36,52,0.16)");
    gr.addColorStop(1, "rgba(14,36,52,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
  }
  const sheen = sprite([255, 246, 214], 0);

  const glyphFor = (c: Rgb, u: number, v: number) => {
    const l = (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255, h = hash2(u + 50, v + 90);
    return l > 0.8 ? 1 + ((h * 2) | 0) : l > 0.5 ? 4 + ((h * 3) | 0) : 7 + ((h * 3) | 0);
  };

  /** Rasterise one koi at rest: body (with patterns and an outline), fins, tail veil. */
  const buildKoi = (kind: KoiVariety, idx: number, salt: number): Koi => {
    const R = (n: number) => hash2(idx + 1 + salt * 13, n);
    const def = VARIETY[kind];
    const L = 16 + Math.floor(R(1) * 4);
    const T = R(40) > 0.6 ? 1.12 : 1; // some have long, butterfly fins
    const wm = L * 0.16;
    const patches = def.patches(R);
    const seed = R(30) * 100;
    // Pale koi get faintly blue-grey fins and tail so the veil still reads on pale paper.
    const pale = def.base === WHITE;
    const finCol = pale ? ([214, 224, 234] as Rgb) : mix(def.base, [255, 255, 255], def.base === SUMI ? 0.42 : 0.32);

    type Raw = { u: number; v: number; s: number; part: Part; col: Rgb; a: number; ru: number; rv: number; side: number; fin: number; t2: number };
    const raw = new Map<string, Raw>();
    const key = (u: number, v: number) => `${u},${v}`;
    const span = Math.ceil(L * 0.45);
    for (let u = -1; u <= Math.ceil(L * T) + 1; u++) {
      for (let v = -span; v <= span; v++) {
        const s = u / L, av = Math.abs(v), side = v < 0 ? -1 : 1;
        // Body.
        if (s >= -0.02 && s < 0.8) {
          const hw = prof(wm, Math.max(0, s));
          if (av <= hw + 0.15 && u >= 0) {
            const lat = v / hw, al = Math.min(1, Math.abs(lat));
            let col: Rgb;
            if (s > 0.08 && s < 0.135 && av > hw * 0.6) col = [22, 22, 28]; // eyes
            else {
              col = def.base;
              for (const p of patches) {
                if (Math.abs(s - p.s) > p.rs * 2.4 || Math.abs(lat - p.y) > p.ry * 2.4) continue;
                const g = Math.exp(-(((s - p.s) / p.rs) ** 2 + ((lat - p.y) / p.ry) ** 2));
                if (g + 0.45 * (noise(u * 0.5 + seed, v * 0.7, seed) - 0.5) * (0.4 + g) > 0.5) { col = p.col; break; }
              }
              let sh = 0.8 + 0.24 * (1 - Math.pow(al, 1.6));
              sh *= 1 + 0.05 * Math.sin(u * 1.35 + v) * Math.sin(u * 1.35 - v); // scale lattice
              col = scale(col, sh);
            }
            raw.set(key(u, v), { u, v, s, part: 0, col, a: 1, ru: 0, rv: 0, side, fin: -1, t2: 0 });
            continue;
          }
        }
        // Pectoral and pelvic fins: leaf shapes from a root on each flank.
        let isFin = false;
        for (let f = 0; f < FINS.length && !isFin; f++) {
          const [s0, fl0, a0] = FINS[f];
          const fl = fl0 * L * (T > 1 ? 1.25 : 1);
          const ru = s0 * L + 0.6, rv = side * prof(wm, s0) * 0.85;
          const dx = u - ru, dy = (v - rv) * side;
          const w = dx * Math.cos(a0) + dy * Math.sin(a0), n = -dx * Math.sin(a0) + dy * Math.cos(a0);
          if (w < -0.4 || w > fl + 0.3) continue;
          if (Math.abs(n) <= 0.38 * fl * Math.sin(Math.PI * Math.pow(clamp(w / fl, 0, 1), 0.7)) + 0.3) {
            raw.set(key(u, v), { u, v, s, part: 1, col: finCol, a: 0.85 - 0.3 * clamp(w / fl, 0, 1), ru, rv, side, fin: f, t2: 0 });
            isFin = true;
          }
        }
        if (isFin) continue;
        // Tail veil: widens then forks, translucent with faint rays.
        if (s >= 0.74 && s <= T) {
          const t2 = clamp((s - 0.74) / (T - 0.74), 0, 1);
          const tw = wm * (0.3 + 1.9 * Math.pow(t2, 0.7)) * (T > 1 ? 1.15 : 1);
          const sf = 0.74 + (T - 0.74) * 0.7;
          let inside = av <= tw && (T - s) * L > 0.05 * (1 - av / tw) * L - 0.6;
          if (inside && s > sf) inside = av >= ((s - sf) / (T - sf)) * tw * 0.55;
          if (inside) {
            const col = pale ? mix([206, 218, 230], [236, 241, 246], 0.5 + 0.5 * Math.sin(v * 1.6)) : mix(def.base, [255, 255, 255], 0.24 + 0.08 * Math.sin(v * 1.6));
            raw.set(key(u, v), { u, v, s, part: 2, col, a: clamp(0.86 - 0.32 * t2 - 0.08 * Math.sin(v * 2.4), 0.45, 0.9), ru: 0, rv: 0, side, fin: -1, t2 });
          }
        }
      }
    }

    // Outline: darken body cells on the silhouette so pale koi read on pale paper.
    const cells: KoiCell[] = [];
    for (const c of raw.values()) {
      let col = c.col;
      if (c.part === 0) {
        const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([du, dv]) => raw.get(key(c.u + du, c.v + dv))?.part !== 0);
        if (edge) col = scale(col, 0.8);
      } else if (c.part === 2 && def.base !== SUMI) {
        const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([du, dv]) => !raw.has(key(c.u + du, c.v + dv)));
        if (edge) col = scale(col, 0.86);
      }
      cells.push({
        u: c.u, v: c.v, s: c.s, part: c.part, ru: c.ru, rv: c.rv, side: c.side, fin: c.fin, t2: c.t2, a: c.a,
        sprite: sprite(col, glyphFor(col, c.u, c.v)), metal: !!def.metal && c.part === 0,
      });
    }
    // Draw order: fins under the body, tail last but under nothing else.
    cells.sort((a, b) => (a.part === 1 ? 0 : a.part === 0 ? 1 : 2) - (b.part === 1 ? 0 : b.part === 0 ? 1 : 2));

    return {
      cells, L, T, wm, metal: !!def.metal,
      x: 0, y: 0, th: 0, base: 0, ph: R(3) * TAU, fph: R(4) * TAU, amp: 1, bend: 0, turn: 0, wd: 0, burst: 0,
      re: 0, restT: 0, nextRest: 6 + R(5) * 14, seed: R(6) * 100,
      spin: 1, orbitR: 0, z: R(7), mode: "wait", delay: 0, age: 0, leaveIn: Infinity,
      fromX: NaN, fromY: NaN, ox: 0, oy: 0, vis: 0, trailIn: 0,
    };
  };

  /* The school. */
  const start = origin ?? { x: vw / 2, y: vh / 2 };
  // A bigger school gets a bigger pond, so twelve koi have as much room as eight.
  const orbitBase = clamp(Math.min(vw, vh) * 0.2 * Math.sqrt(Math.max(1, o.count) / 8), 90, 240);
  const pond = { x: start.x, y: start.y };
  const pondHome = () => ({
    x: clamp(start.x + (vw / 2 - start.x) * 0.45, orbitBase + 30, Math.max(orbitBase + 30, vw - orbitBase - 30)),
    y: clamp(start.y + (vh / 2 - start.y) * 0.45, orbitBase + 30, Math.max(orbitBase + 30, vh - orbitBase - 30)),
  });
  const salt = Math.floor(Math.random() * 1000);
  const majority = Math.random() < 0.5 ? 1 : -1;
  const koi: Koi[] = [];
  for (let i = 0; i < Math.max(1, Math.round(o.count)); i++) {
    const k = buildKoi(o.varieties[i % o.varieties.length], i, salt);
    const a = Math.random() * TAU;
    k.x = start.x + Math.cos(a) * 10;
    k.y = start.y + Math.sin(a) * 10;
    k.th = a;
    k.base = cs * (7.5 + Math.random() * 2.5);
    k.spin = Math.random() < 0.78 ? majority : -majority;
    k.orbitR = orbitBase * (0.55 + Math.random() * 0.75);
    k.delay = i * 0.14 + Math.random() * 0.1;
    k.burst = 0.8;
    koi.push(k);
  }
  koi.sort((a, b) => a.z - b.z); // deeper koi draw first

  const ripples: Ripple[] = [];
  const motes: Mote[] = [];
  const addRipples = (x: number, y: number, n: number, big: number) => {
    for (let i = 0; i < n; i++) ripples.push({ x, y, age: -i * 0.28, life: 1.5, r0: 4, r1: big * (0.6 + i * 0.25) });
  };
  addRipples(start.x, start.y, 3, orbitBase * 0.7);

  let t = 0, elapsed = 0;

  /** World position of a point on the koi (u behind the nose, lateral w). */
  const toWorld = (k: Koi, u: number, w: number) => {
    const c = Math.cos(k.th), s = Math.sin(k.th), sc = cs * k.vis;
    return [k.x - c * u * sc - s * w * sc, k.y - s * u * sc + c * w * sc] as const;
  };
  const bodyCentre = (k: Koi) => toWorld(k, k.L * 0.45, 0);
  const spineAt = (k: Koi, s: number) =>
    k.L * (0.008 + 0.068 * Math.pow(s, 1.8)) * k.amp * Math.sin(5.2 * s - k.ph) + k.bend * s * s;

  /** Schedule a koi to leave after `delay` s, fleeing from (fromX, fromY) or the pond centre. */
  const leave = (k: Koi, delay: number, fromX = NaN, fromY = NaN) => {
    if (k.mode === "leave" || k.mode === "gone") return;
    if (delay < k.leaveIn) {
      k.leaveIn = delay;
      k.fromX = fromX;
      k.fromY = fromY;
    }
  };
  /** Pick the exit direction: toward the nearest screen edge, away from what scared it. */
  const aimExit = (k: Koi) => {
    const [bx, by] = bodyCentre(k);
    if (!Number.isNaN(k.fromX)) k.burst = Math.max(k.burst, 0.9); // startled: bolt
    let dx = bx - (Number.isNaN(k.fromX) ? pond.x : k.fromX), dy = by - (Number.isNaN(k.fromY) ? pond.y : k.fromY);
    const edges: [number, number, number][] = [[bx, -1, 0], [vw - bx, 1, 0], [by, 0, -1], [vh - by, 0, 1]];
    let best = edges[0];
    for (const e of edges) if (e[0] < best[0]) best = e;
    const m = Math.hypot(dx, dy) || 1;
    dx = dx / m + best[1] * 1.2;
    dy = dy / m + best[2] * 1.2;
    const n = Math.hypot(dx, dy) || 1;
    k.ox = dx / n;
    k.oy = dy / n;
  };

  /* Simulation: wander + swirl + spacing + give way, with rests and surges. */
  const sim = (dt: number) => {
    const home = pondHome();
    const drift = 40 * Math.sin(t * 0.07);
    pond.x += (home.x + drift - pond.x) * Math.min(1, dt * 0.5);
    pond.y += (home.y + drift * 0.5 * Math.cos(t * 0.05) - pond.y) * Math.min(1, dt * 0.5);

    for (const k of koi) {
      if (k.mode === "gone") continue;
      k.age += dt;
      if (k.mode === "wait") {
        if (k.age < k.delay) continue;
        k.mode = "enter";
      }
      if (k.mode === "enter") {
        k.vis = smooth(k.delay, k.delay + 1.2, k.age) * 0.65 + 0.35;
        if (k.age > k.delay + 1.2) { k.vis = 1; k.mode = "swim"; }
      }
      if (k.mode === "enter" || k.mode === "swim") {
        // Time's up: the school drifts off one by one.
        if (elapsed > o.duration && k.leaveIn === Infinity) leave(k, Math.random() * 3);
        if ((k.leaveIn -= dt) <= 0) {
          k.vis = 1;
          k.mode = "leave";
          aimExit(k);
        }
      }

      const [bx, by] = bodyCentre(k);
      let vx = Math.cos(k.th), vy = Math.sin(k.th);
      if (k.mode !== "leave") {
        // Swirl: orbit the pond centre at this koi's own radius and direction.
        const rx = bx - pond.x, ry = by - pond.y, r = Math.hypot(rx, ry) || 1;
        const radial = clamp((k.orbitR - r) / k.orbitR, -1, 1);
        vx += (-ry / r) * k.spin * 1.1 + (rx / r) * radial * 1.2;
        vy += (rx / r) * k.spin * 1.1 + (ry / r) * radial * 1.2;
        // Stay on screen.
        const m = 60;
        if (bx < m) vx += ((m - bx) / m) * 2.5;
        if (bx > vw - m) vx -= ((bx - (vw - m)) / m) * 2.5;
        if (by < m) vy += ((m - by) / m) * 2.5;
        if (by > vh - m) vy -= ((by - (vh - m)) / m) * 2.5;
        // Now and then a koi changes its mind about which way to circle.
        if (Math.random() < dt * 0.02) k.spin = -k.spin;
      } else {
        vx += k.ox * 2.2;
        vy += k.oy * 2.2;
      }
      // Keep spacing.
      const sep = k.L * cs * 0.85;
      for (const j of koi) {
        if (j === k || j.mode === "gone" || j.mode === "wait") continue;
        const [jx, jy] = bodyCentre(j);
        const dx = bx - jx, dy = by - jy, d = Math.hypot(dx, dy);
        if (d < sep && d > 0.01) {
          vx += (dx / d) * (1 - d / sep) * 1.6;
          vy += (dy / d) * (1 - d / sep) * 1.6;
        }
      }
      // Give way to the whale shark (and any future creature on the stage).
      forEachObstacle("koi-pond", (ob) => {
        const dx = bx - ob.x, dy = by - ob.y, d = Math.hypot(dx, dy) || 1;
        const gapPx = d - ob.r - k.L * cs * 0.5;
        if (gapPx < 90) {
          const w = 1 - Math.max(0, gapPx) / 90;
          vx += (dx / d) * w * 4;
          vy += (dy / d) * w * 4;
          k.burst = Math.max(k.burst, 0.55 * w);
        }
      });

      // Rest and surge.
      if ((k.nextRest -= dt) < 0 && k.mode === "swim") { k.restT = 2 + Math.random() * 2.5; k.nextRest = 10 + Math.random() * 16; }
      k.restT -= dt;
      k.re += ((k.restT > 0 ? 1 : 0) - k.re) * Math.min(1, 1.5 * dt);

      // Turn toward the desired heading, with a meandering random walk on top.
      k.wd += (Math.random() - 0.5) * 3.4 * dt - k.wd * 0.9 * dt;
      const turnMax = (1.3 + 3 * k.burst) * (1 - 0.4 * k.re);
      const dth = clamp(wrapA(Math.atan2(vy, vx) - k.th), -turnMax * dt, turnMax * dt) + (k.wd * 0.55 + Math.sin(t * 0.35 + k.seed) * 0.2) * dt;
      k.th = wrapA(k.th + dth);

      const glide = 0.8 + 0.3 * Math.sin(t * 0.55 + k.seed * 1.7);
      const sp = k.base * o.speed * glide * (1 - 0.6 * k.re) * (1 + 2.6 * k.burst) * (k.mode === "leave" ? (Number.isNaN(k.fromX) ? 2 : 2.4) : 1);
      k.amp = (0.8 + 0.5 * glide + 0.6 * k.burst) * (1 - 0.4 * k.re);
      // Body curls into the turn: lateral offset of an arc, ω·L²·s² / 2v (in cells).
      k.turn += (dth / dt - k.turn) * Math.min(1, 6 * dt);
      k.bend = clamp((k.turn * k.L * k.L) / (2 * Math.max(sp / cs, 3)), -0.26 * k.L, 0.26 * k.L);
      k.x += Math.cos(k.th) * sp * dt;
      k.y += Math.sin(k.th) * sp * dt;
      k.ph += (2.4 + 0.4 * (sp / cs)) * (1 - 0.3 * k.re) * dt;
      k.fph += (1.2 + 0.1 * (sp / cs)) * (1 - 0.5 * k.re) * dt;
      k.burst *= Math.exp(-1.7 * dt);

      // A few motes shed from the tail.
      if ((k.trailIn -= dt) < 0) {
        k.trailIn = 0.12 - 0.06 * k.burst;
        const [tx, ty] = toWorld(k, k.L * k.T, spineAt(k, k.T) * 1.15);
        motes.push({ x: tx + (Math.random() - 0.5) * cs * 2, y: ty + (Math.random() - 0.5) * cs * 2, age: 0, life: 0.6 + Math.random() * 0.6 });
      }

      if (k.mode === "leave") {
        const pad = k.L * k.T * cs * 1.2;
        if (k.x < -pad || k.x > vw + pad || k.y < -pad || k.y > vh + pad) k.mode = "gone";
      }
    }
    for (let i = ripples.length - 1; i >= 0; i--) if ((ripples[i].age += dt) > ripples[i].life) ripples.splice(i, 1);
    for (let i = motes.length - 1; i >= 0; i--) if ((motes[i].age += dt) > motes[i].life) motes.splice(i, 1);
    if (motes.length > 200) motes.splice(0, motes.length - 200);
  };

  /* Drawing. */
  let spineCache = new Float64Array(64);

  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);

    // Ripples: rings of small cells.
    ctx.fillStyle = `rgb(${WATER.join(",")})`;
    for (const r of ripples) {
      if (r.age < 0) continue;
      const k = r.age / r.life, rad = r.r0 + (r.r1 - r.r0) * (1 - (1 - k) * (1 - k));
      const n = Math.max(12, Math.round((rad * TAU) / (cs * 2.2)));
      ctx.globalAlpha = 0.45 * (1 - k);
      const sz = cs * 0.8;
      for (let q = 0; q < n; q++) {
        const a = (q / n) * TAU;
        ctx.fillRect(r.x + Math.cos(a) * rad - sz / 2, r.y + Math.sin(a) * rad * 0.82 - sz / 2, sz, sz);
      }
    }
    // Motes.
    for (const m of motes) {
      const k = m.age / m.life, sz = cs * (0.55 - 0.3 * k);
      ctx.globalAlpha = 0.4 * (1 - k);
      ctx.fillRect(m.x - sz / 2, m.y - sz / 2, sz, sz);
    }
    ctx.globalAlpha = 1;

    // Shadows on the pond floor first, so no koi's shadow falls across another koi.
    for (const k of koi) {
      if (k.mode === "wait" || k.mode === "gone") continue;
      ctx.globalAlpha = (0.55 + 0.35 * k.z) * k.vis;
      const ox = 3 + 2 * k.z, oy = 5 + 3 * k.z;
      for (const s of [0.15, 0.38, 0.6]) {
        const rad = prof(k.wm, s) * 1.7 * cs * k.vis;
        const [x, y] = toWorld(k, s * k.L, spineAt(k, s));
        ctx.drawImage(shadow, x + ox - rad, y + oy - rad, rad * 2, rad * 2);
      }
    }

    // Koi: every cell is placed at its bent, rotated position but blitted upright (cheap, and
    // the cells stay square to the page like the whale's).
    for (const k of koi) {
      if (k.mode === "wait" || k.mode === "gone") continue;
      const vis = k.mode === "enter" ? smooth(k.delay, k.delay + 0.6, k.age) : 1;
      const size = cs * k.vis, half = size / 2;
      const cos = Math.cos(k.th) * size, sin = Math.sin(k.th) * size;
      // Spine offset per lattice column, computed once per frame.
      const cols = Math.ceil(k.L * k.T) + 3;
      if (spineCache.length < cols) spineCache = new Float64Array(cols * 2);
      for (let u = -1; u < cols - 1; u++) spineCache[u + 1] = spineAt(k, u / k.L);
      const flutter0 = 0.24 * Math.sin(k.fph * FINS[0][3]), flutter1 = 0.24 * Math.sin(k.fph * FINS[1][3] + 1);
      for (const c of k.cells) {
        let lx: number, ly: number;
        if (c.part === 0) {
          lx = -c.u;
          ly = c.v + spineCache[c.u + 1];
        } else if (c.part === 1) {
          // Rotate about the fin root (mirrored per side), then ride the spine with the root.
          const d = (c.fin === 0 ? flutter0 : flutter1) * c.side + c.side * 0.12 * Math.sin(k.fph * 0.7 + c.side);
          const du = c.u - c.ru, dv = c.v - c.rv, fc = Math.cos(d), fs = Math.sin(d);
          lx = -(c.ru + du * fc - dv * fs);
          ly = c.rv + du * fs + dv * fc + spineAt(k, c.ru / k.L);
        } else {
          lx = -c.u;
          ly = c.v + spineCache[c.u + 1] * 1.15 + k.L * 0.035 * Math.sin(5.2 * c.s - k.ph - 0.9) * c.t2 * k.amp;
        }
        const x = k.x + cos * lx - sin * ly, y = k.y + sin * lx + cos * ly;
        ctx.globalAlpha = c.a * vis;
        ctx.drawImage(c.sprite, x - half, y - half, size, size);
        // Metallic koi: a sheen band sweeps slowly along the scales.
        if (c.metal) {
          const g = Math.pow(Math.max(0, Math.sin(c.u * 0.5 - t * 2.2 + k.seed)), 8);
          if (g > 0.05) {
            ctx.globalAlpha = g * 0.55 * vis;
            ctx.drawImage(sheen, x - half, y - half, size, size);
          }
        }
      }
    }
    ctx.globalAlpha = 1;
  };

  /* Click a koi: it darts away and leaves; the rest startle and follow it out. */
  const onPointerDown = (e: PointerEvent) => {
    let hit: Koi | null = null, best = Infinity;
    for (const k of koi) {
      if (k.mode === "wait" || k.mode === "gone") continue;
      const [bx, by] = bodyCentre(k);
      const d = Math.hypot(e.clientX - bx, e.clientY - by);
      if (d < k.L * cs * 0.6 + 14 && d < best) { best = d; hit = k; }
    }
    if (!hit) return;
    addRipples(e.clientX, e.clientY, 2, 60);
    for (const k of koi) {
      if (k.mode === "gone") continue;
      const [bx, by] = bodyCentre(k);
      const d = Math.hypot(bx - e.clientX, by - e.clientY);
      k.burst = Math.max(k.burst, k === hit ? 1 : 0.4 + 0.5 * clamp(1 - d / 300, 0, 1));
      k.th = k === hit ? Math.atan2(by - e.clientY, bx - e.clientX) : k.th;
      leave(k, k === hit ? 0 : 0.35 + Math.random() * 1.3, e.clientX, e.clientY);
    }
  };

  /* Loop: every display frame up to ~60 fps, paused while the tab is hidden. */
  let raf = 0, last = performance.now(), stopped = false;
  const frame = (now: number) => {
    raf = 0;
    const ms = now - last;
    if (ms >= MIN_FRAME_MS) {
      last = now;
      const dt = Math.min(0.05, ms / 1000);
      t += dt;
      elapsed += dt;
      sim(dt);
      draw();
      if (koi.every((k) => k.mode === "gone") && ripples.length === 0 && motes.length === 0) return stop();
    }
    raf = requestAnimationFrame(frame);
  };
  const onVisibility = () => {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    } else if (!stopped && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  const onResize = () => sizeCanvas();
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const onMotion = () => { if (mq.matches) stop(); };

  function stop() {
    if (stopped) return;
    stopped = true;
    if (raf) cancelAnimationFrame(raf);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("pointerdown", onPointerDown);
    mq.removeEventListener("change", onMotion);
    canvas.remove();
    sprites.clear();
    koi.length = ripples.length = motes.length = 0;
    active = null;
  }

  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("pointerdown", onPointerDown, { passive: true });
  mq.addEventListener("change", onMotion);
  if (!document.hidden) raf = requestAnimationFrame(frame);
  return { stop };
}
