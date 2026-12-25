/**
 * Small painted surfaces of Széchenyi tér used at 16 texels per unit: grass,
 * tiles, slates, the town hall's clock, lettering, a plain house front. The
 * fronts at their true size are in pecs-centre-fronts.ts, the ground and the
 * sky in pecs-centre-grounds.ts.
 */
import { C } from "../engine/palette";
import { pick, rect, rng } from "../engine/textures";
import { hash, noise, paintTexels, step, surface } from "./pecs-centre-parts";
import { drawSignText, signTextWidth } from "./signs";

type Ctx = CanvasRenderingContext2D;

/** Grass in tufts, thin where people cut the corner; `winter` leaves it straw and mud. */
export function lawnTexture(winter = false) {
  return surface(`pc-lawn-${winter}`, 8, 4, true, (ctx, W, H) => {
    const ramp = winter
      ? [C.grey1, C.green2, C.grey1, C.green3, C.grey2, C.brass1, C.grey3]
      : [C.green0, C.green1, C.green2, C.green2, C.green3, C.green3, C.green4];
    paintTexels(ctx, W, H, (x, y) => {
      const blade = hash(x, y >> 1, 3);
      return step(ramp, 0.12 + noise(x / 15, y / 9, 13) * 0.62 + blade * (winter ? 0.2 : 0.3));
    });
  });
}
function sash(ctx: Ctx, x: number, y: number, w: number, h: number, frame: string, glass: string) {
  rect(ctx, x - 1, y - 1, w + 2, h + 2, frame);
  rect(ctx, x, y, w, h, glass);
  rect(ctx, x + Math.floor(w / 2), y, 1, h, frame);
  rect(ctx, x, y + Math.floor(h / 3), w, 1, frame);
}

/** The clock's side in units, and its texels: twelve to the unit, which is what the `clock` view shows. */
export const DIAL = { size: 4.8, per: 12 } as const;

/** The clock face on the town hall tower: Roman hours in black on white, spade hands. */
export function clockTexture(lit: boolean, hour: number, minute: number) {
  return surface(
    `pc-clock-${lit}-${hour}-${minute}`,
    DIAL.size,
    DIAL.size,
    false,
    (ctx, W, H) => {
      const c = W / 2;
      const face = lit ? C.light : C.grey6;
      paintTexels(ctx, W, H, (x, y) => {
        const d = Math.hypot(x + 0.5 - c, y + 0.5 - c);
        if (d > c) return null;
        if (d > c - 2) return C.ink3;
        if (d > c - 3.6) return C.brass2;
        return d > c - 4.8 ? C.ink3 : d < 10.5 ? (lit ? C.skin1 : C.grey5) : face;
      });
      // the hours as bars, two texels thick, the quarters double
      const bar = (turn: number, from: number, to: number, w: number, ink: string) => {
        const a = turn * Math.PI * 2;
        const [ux, uy] = [Math.sin(a), -Math.cos(a)];
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            const [px, py] = [x + 0.5 - c, y + 0.5 - c];
            const along = px * ux + py * uy;
            if (along >= from && along <= to && Math.abs(px * uy - py * ux) <= w / 2) rect(ctx, x, y, 1, 1, ink);
          }
      };
      for (let i = 0; i < 12; i++) bar(i / 12, c - (i % 3 ? 9 : 11), c - 5.2, i % 3 ? 2 : 4, C.ink2);
      const h = (hour % 12) / 12 + minute / 720;
      bar(h, -4, 11.6, 4, C.ink1);
      bar(h, 11, 14, 2, C.ink1);
      bar(minute / 60, -5, 20.5, 2.6, C.ink1);
      for (let y = -2; y < 2; y++) for (let x = -2; x < 2; x++) rect(ctx, c + x, c + y, 1, 1, C.brass2);
    },
    DIAL.per,
  );
}
/** A quiet white or cream house of the north and west sides. */
export function houseTexture(wall: string, night: boolean, seed: number) {
  return surface(`pc-house-${wall}-${night}-${seed}`, 8, 6, false, (ctx, W, H) => {
    const r = rng(seed);
    rect(ctx, 0, 0, W, H, wall);
    rect(ctx, 0, 0, W, 3, C.grey6);
    for (let y = 10; y < H - 20; y += 26) {
      for (let x = 8; x < W - 8; x += 18) {
        sash(ctx, x, y, 8, 15, C.grey6, night && r() < 0.35 ? C.brass2 : C.blue1);
        rect(ctx, x - 2, y + 17, 12, 1, C.grey4);
      }
    }
    rect(ctx, 0, H - 22, W, 22, C.grey3);
    for (let x = 8; x < W - 14; x += 30) rect(ctx, x, H - 17, 16, 17, night && r() < 0.5 ? C.brass1 : C.ink3);
  });
}

/** Red tiles in staggered courses, optionally with the Zsolnay diamond pattern. */
export function tilesTexture(snow: boolean, patterned = false) {
  return surface(`pc-tiles-${snow}-${patterned}`, 2, 2, true, (ctx, W, H) => {
    const r = rng(44);
    rect(ctx, 0, 0, W, H, C.red3);
    for (let y = 0; y < H; y += 4) {
      for (let x = (y / 4) % 2 ? -2 : 0; x < W; x += 4) {
        const base = pick(r, [C.red3, C.red4, C.red3, C.wood5]);
        const diamond = patterned && Math.abs(((x + 2) % 16) - 8) + Math.abs(((y + 2) % 16) - 8) < 6;
        rect(ctx, x, y, 3, 3, snow && r() < 0.8 ? pick(r, [C.grey6, C.grey6, C.blue5]) : diamond ? C.brass2 : base);
        rect(ctx, x, y + 3, 4, 1, snow ? C.blue4 : C.red2);
      }
    }
  });
}

/**
 * Capitals cut into a front, without a plate behind them. The panel that wears
 * one must be exactly the canvas's size in units, or rows of letters drop out;
 * `scale` 2 keeps them legible from the lower arrival view too.
 */
export function lettering(text: string, fg: string, bg: string, scale = 1) {
  const w = (signTextWidth(text) + 6) * scale;
  const h = 11 * scale;
  const map = surface(`pc-letters-${text}-${fg}-${bg}-${scale}`, w / 16, h / 16, false, (ctx) => {
    ctx.scale(scale, scale);
    rect(ctx, 0, 0, w / scale, h / scale, bg);
    drawSignText(ctx, text, 3, 4, fg);
  });
  return { map, w: w / 16, h: h / 16 };
}

// ---------------------------------------------------------------------------
// The sky, and behind the square the Mecsek
/** Grey slates in small courses, a few tiles in another tone; snow slid from most of them. */
export function slateTexture(snow: boolean) {
  return surface(`pc-slates-${snow}`, 2, 2, true, (ctx, W, H) => {
    const r = rng(1907);
    for (let y = 0; y < H; y += 3)
      for (let x = (y / 3) % 2 ? -1 : 0; x < W; x += 3) {
        const white = snow && r() < 0.7;
        rect(ctx, x, y, 3, 3, white ? C.blue4 : C.grey1);
        rect(ctx, x, y, 2, 2, white ? pick(r, [C.grey6, C.blue5]) : pick(r, [C.grey3, C.grey2, C.grey3, C.green5]));
      }
  });
}
