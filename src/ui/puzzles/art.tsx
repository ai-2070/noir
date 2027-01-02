/** Procedural pixel art for the puzzle screens. Palette inks only, whole texels. */
import { useEffect, useRef, type CSSProperties } from "react";
import type { CharacterId } from "../../core/types";
import { C } from "../../engine/palette";
import { paintCel } from "../anime/cel";
import { useAnime } from "../anime/look";
import { mug } from "../anime/mug";
import { random, seedOf } from "./logic";

type Ctx = CanvasRenderingContext2D;

export function PixelCanvas({
  w,
  h,
  paint,
  className = "",
  style,
}: {
  w: number;
  h: number;
  paint: (ctx: Ctx) => void;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  // canvas pixels to a texel: one, and the browser enlarges them; as a cel it is drawn fine
  const k = useAnime() ? Math.min(6, Math.max(3, Math.round(1300 / w))) : 1;
  useEffect(() => {
    if (k > 1 && ref.current) return paintCel(ref.current, w, h, k, paint);
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);
    paint(ctx);
  }, [paint, w, h, k]);
  return (
    <canvas
      ref={ref}
      width={w * k}
      height={h * k}
      aria-hidden="true"
      className={`pz-pix ${className}`}
      style={{ width: `calc(var(--u) * ${w})`, height: `calc(var(--u) * ${h})`, ...style }}
    />
  );
}

export function box(ctx: Ctx, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function oval(ctx: Ctx, color: string, cx: number, cy: number, rx: number, ry: number) {
  for (let dy = -ry; dy <= ry; dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + ry))));
    box(ctx, color, cx - half, cy + dy, half * 2 + 1, 1);
  }
}

/** Bresenham, `size` texels thick. */
export function line(ctx: Ctx, color: string, x0: number, y0: number, x1: number, y1: number, size = 1) {
  let x = Math.round(x0);
  let y = Math.round(y0);
  const ex = Math.round(x1);
  const ey = Math.round(y1);
  const dx = Math.abs(ex - x);
  const dy = -Math.abs(ey - y);
  const sx = x < ex ? 1 : -1;
  const sy = y < ey ? 1 : -1;
  let err = dx + dy;
  for (let i = 0; i < 4000; i++) {
    box(ctx, color, x, y, size, size);
    if (x === ex && y === ey) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

// ---------------------------------------------------------------------------
// Portraits (44 × 52)
// ---------------------------------------------------------------------------

interface Look {
  hair: string;
  coat: string;
  shade: string;
  hat?: string;
  band?: string;
  long?: boolean;
  bald?: boolean;
  glasses?: boolean;
  moustache?: string;
  beard?: string;
  tie?: string;
  old?: boolean;
}

const DEFAULT: Look = { hair: C.wood2, coat: C.grey1, shade: C.grey0 };
const LOOKS: Partial<Record<CharacterId, Look>> = {
  detective: { hair: C.wood1, coat: C.wood6, shade: C.wood4, hat: C.wood2, band: C.ink1, tie: C.red2 },
  defender: { hair: C.grey3, coat: C.ink4, shade: C.ink3, tie: C.blue2, old: true },
  chief: { hair: C.grey5, coat: C.wood3, shade: C.wood2, moustache: C.grey6, bald: true, old: true, tie: C.green3 },
  barath: { hair: C.wood2, coat: C.green3, shade: C.green2, moustache: C.wood2, bald: true },
  weisz: { hair: C.grey4, coat: C.wood4, shade: C.wood3, glasses: true, old: true },
  marta: { hair: C.wood2, coat: C.blue1, shade: C.blue0, long: true },
  cleaner: { hair: C.grey3, coat: C.blue2, shade: C.blue1, long: true, old: true },
  neighbor: { hair: C.red2, coat: C.dusk0, shade: C.ink5, long: true, glasses: true },
  policeman: { hair: C.wood2, coat: C.blue1, shade: C.blue0, hat: C.blue0, band: C.brass2, tie: C.ink1 },
  coroner: { hair: C.grey2, coat: C.grey5, shade: C.grey4, glasses: true },
  osman: { hair: C.grey4, coat: C.wood5, shade: C.wood4, hat: C.red2, moustache: C.grey5, beard: C.grey4, old: true },
  binder: { hair: C.grey2, coat: C.green3, shade: C.green2, glasses: true, bald: true },
  officer: { hair: C.ink2, coat: C.green2, shade: C.green1, hat: C.green1, band: C.red3, moustache: C.ink2 },
  receptionist: { hair: C.ink2, coat: C.red2, shade: C.red1, tie: C.brass2 },
  oldclerk: { hair: C.grey5, coat: C.brass0, shade: C.wood2, bald: true, moustache: C.grey5, old: true },
  aldana: { hair: C.grey4, coat: C.red1, shade: C.red0, moustache: C.grey2, tie: C.brass3, old: true },
  bartender: { hair: C.ink2, coat: C.grey6, shade: C.grey4, moustache: C.ink2, tie: C.ink1 },
  ito: { hair: C.ink1, coat: C.ink4, shade: C.ink3, glasses: true, tie: C.grey6 },
  liaison: { hair: C.wood3, coat: C.blue2, shade: C.blue1, tie: C.grey5 },
  sato: { hair: C.ink1, coat: C.blue2, shade: C.blue1, tie: C.ink2 },
  cabbie: { hair: C.ink2, coat: C.wood3, shade: C.wood2, hat: C.grey2, band: C.grey1, moustache: C.ink2 },
  florist: { hair: C.wood3, coat: C.green2, shade: C.green1, hat: C.brass2, band: C.brass1, long: true },
  oldman: { hair: C.grey5, coat: C.wood3, shade: C.wood2, moustache: C.grey6, bald: true, old: true },
  townman: { hair: C.wood2, coat: C.blue1, shade: C.blue0, tie: C.grey3 },
  townwoman: { hair: C.ink2, coat: C.red2, shade: C.red1, long: true },
  youth: { hair: C.wood2, coat: C.green3, shade: C.green2 },
  prosecutor: { hair: C.ink3, coat: C.ink4, shade: C.ink3, glasses: true, tie: C.red3 },
  judge: { hair: C.grey4, coat: C.ink3, shade: C.ink2, glasses: true, old: true, tie: C.grey6 },
  juror: { hair: C.wood4, coat: C.grey2, shade: C.grey1 },
  guard: { hair: C.wood2, coat: C.blue0, shade: C.ink3, hat: C.blue0, band: C.grey4 },
  caretaker: { hair: C.grey3, coat: C.wood4, shade: C.wood3, moustache: C.grey3, bald: true },
  pensioner: { hair: C.grey5, coat: C.green3, shade: C.green2, long: true, glasses: true, old: true },
  barkeep: { hair: C.wood2, coat: C.wood5, shade: C.wood4, moustache: C.wood1, bald: true },
  keller: { hair: C.brass1, coat: C.ink3, shade: C.ink2, hat: C.ink2, band: C.green3, tie: C.green3 },
};

export function paintPortrait(ctx: Ctx, who: CharacterId, shaken = false) {
  const l = LOOKS[who] ?? DEFAULT;
  const skin = C.skin0;
  const skinShade = C.wood6;
  // backdrop: a plaster wall with a height chart
  box(ctx, C.ink3, 0, 0, 44, 52);
  for (let y = 6; y < 52; y += 8) box(ctx, C.ink4, 0, y, 44, 1);
  for (let y = 2; y < 52; y += 4) box(ctx, C.ink5, 1, y, 3, 1);
  if (l.long) {
    oval(ctx, l.hair, 22, 20, 12, 13);
    box(ctx, l.hair, 10, 20, 25, 16);
  }
  // shoulders and collar
  oval(ctx, l.coat, 22, 50, 19, 14);
  box(ctx, l.coat, 3, 50, 39, 2);
  box(ctx, l.shade, 27, 40, 11, 12);
  box(ctx, l.shade, 38, 45, 4, 7);
  box(ctx, skinShade, 18, 28, 9, 9);
  for (let i = 0; i < 7; i++) box(ctx, C.grey6, 18 + Math.floor(i / 2), 36 + i, 9 - 2 * Math.floor(i / 2), 1);
  if (l.tie) {
    box(ctx, l.tie, 21, 37, 3, 3);
    box(ctx, l.tie, 20, 40, 5, 12);
  }
  line(ctx, l.shade, 17, 36, 21, 48);
  line(ctx, l.shade, 27, 36, 23, 48);
  // head
  oval(ctx, skin, 22, 21, 9, 11);
  oval(ctx, skin, 12, 21, 1, 3);
  oval(ctx, skinShade, 32, 21, 1, 3);
  for (let y = 12; y <= 31; y++) box(ctx, skinShade, 28, y, y > 27 || y < 15 ? 2 : 4, 1);
  if (!l.bald) {
    oval(ctx, l.hair, 22, 13, 10, 4);
    box(ctx, l.hair, 12, 13, 3, 7);
    box(ctx, l.hair, 30, 13, 3, 7);
  } else {
    box(ctx, l.hair, 12, 17, 3, 6);
    box(ctx, l.hair, 30, 17, 3, 6);
    box(ctx, C.skin1, 17, 11, 5, 2);
  }
  // eyes, brows, nose, mouth
  const open = shaken ? 2 : 1;
  box(ctx, C.ink2, 17, 20, 2, open);
  box(ctx, C.ink2, 26, 20, 2, open);
  box(ctx, l.bald ? C.wood3 : l.hair, 16, shaken ? 17 : 18, 4, 1);
  box(ctx, l.bald ? C.wood3 : l.hair, 25, shaken ? 17 : 18, 4, 1);
  box(ctx, skinShade, 22, 21, 2, 4);
  box(ctx, skinShade, 20, 25, 4, 1);
  if (shaken) box(ctx, C.red1, 20, 28, 4, 2);
  else box(ctx, C.red1, 19, 28, 6, 1);
  if (l.old) {
    box(ctx, skinShade, 16, 23, 3, 1);
    box(ctx, skinShade, 26, 23, 3, 1);
    box(ctx, skinShade, 19, 15, 7, 1);
  }
  if (l.beard) {
    oval(ctx, l.beard, 22, 30, 7, 4);
    box(ctx, C.red1, 20, 28, 4, 1);
  }
  if (l.moustache) {
    box(ctx, l.moustache, 18, 26, 9, 1);
    box(ctx, l.moustache, 17, 27, 2, 1);
    box(ctx, l.moustache, 26, 27, 2, 1);
  }
  if (l.glasses) {
    for (const x of [15, 24]) {
      box(ctx, C.ink1, x, 18, 7, 1);
      box(ctx, C.ink1, x, 23, 7, 1);
      box(ctx, C.ink1, x, 19, 1, 4);
      box(ctx, C.ink1, x + 6, 19, 1, 4);
      box(ctx, C.blue4, x + 1, 19, 2, 1);
    }
    box(ctx, C.ink1, 22, 20, 2, 1);
  }
  if (l.hat) {
    oval(ctx, l.hat, 22, 10, 10, 5);
    box(ctx, l.hat, 12, 9, 21, 5);
    box(ctx, l.band ?? C.ink1, 12, 12, 21, 2);
    box(ctx, l.hat, 8, 14, 29, 2);
    box(ctx, C.ink1, 12, 16, 21, 1);
  }
  if (shaken) {
    box(ctx, C.blue4, 34, 15, 1, 2);
    box(ctx, C.blue5, 33, 17, 3, 2);
  }
  // cool rim on the shadow side
  line(ctx, C.blue2, 41, 46, 33, 38);
}

export function Portrait({ who, shaken = false }: { who: CharacterId; shaken?: boolean }) {
  return <PixelCanvas w={44} h={52} paint={(ctx) => paintPortrait(ctx, who, shaken)} className="pz-portrait" />;
}

/** The old chief's head, for the hint strip. */
export function ChiefHead() {
  const face = useAnime() ? mug("chief") : null;
  if (face) return <img className="pz-chiefhead" src={face} alt="" />;
  return (
    <PixelCanvas
      w={24}
      h={20}
      className="pz-chiefhead"
      paint={(ctx) => {
        ctx.save();
        ctx.translate(-10, -10);
        paintPortrait(ctx, "chief");
        ctx.restore();
      }}
    />
  );
}

// ---------------------------------------------------------------------------
// A small black-and-white print for documents of style "photo" (90 × 40)
// ---------------------------------------------------------------------------

export function PhotoPrint({ seed }: { seed: string }) {
  return (
    <PixelCanvas
      w={90}
      h={40}
      className="pz-photo-print"
      paint={(ctx) => {
        const r = random(seedOf(seed));
        box(ctx, C.grey4, 0, 0, 90, 40);
        box(ctx, C.grey5, 0, 0, 90, 9);
        for (let x = 0; x < 90;) {
          const w = 10 + Math.floor(r() * 14);
          const top = 6 + Math.floor(r() * 12);
          box(ctx, r() < 0.5 ? C.grey2 : C.grey1, x, top, w, 32 - top);
          box(ctx, C.grey0, x, top, w, 2);
          for (let wy = top + 4; wy < 26; wy += 6) {
            for (let wx = x + 2; wx + 3 < x + w; wx += 5) box(ctx, r() < 0.3 ? C.grey5 : C.grey0, wx, wy, 3, 4);
          }
          x += w;
        }
        box(ctx, C.grey3, 0, 31, 90, 9);
        for (let i = 0; i < 90; i++) box(ctx, r() < 0.5 ? C.grey4 : C.grey2, r() * 90, 31 + r() * 9, 2, 1);
        // two figures, one of them with its back half turned
        for (const x of [20 + r() * 20, 55 + r() * 20]) {
          oval(ctx, C.ink2, x, 24, 2, 2);
          box(ctx, C.ink2, x - 4, 23, 9, 1);
          box(ctx, C.ink2, x - 3, 27, 7, 8);
          box(ctx, C.ink2, x - 2, 35, 2, 3);
          box(ctx, C.ink2, x + 1, 35, 2, 3);
        }
      }}
    />
  );
}
