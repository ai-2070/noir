/**
 * Small painted surfaces of Széchenyi tér used at 16 texels per unit: grass,
 * tiles, slates, the town hall's clock, lettering, a plain house front. The
 * fronts at their true size are in pecs-centre-fronts.ts, the ground and the
 * sky in pecs-centre-grounds.ts.
 */
import { C } from "../engine/palette";
import { line, pick, rect, rng } from "../engine/textures";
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

/** The clock face on the town hall tower: twenty-five to four. */
export function clockTexture(lit: boolean, hour: number, minute: number) {
  return surface(`pc-clock-${lit}-${hour}-${minute}`, 1.5, 1.5, false, (ctx, W, H) => {
    const cx = W / 2;
    const cy = H / 2;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d < 11.5) rect(ctx, x, y, 1, 1, d > 9.6 ? C.ink3 : lit ? C.light : C.grey6);
      }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      rect(ctx, Math.floor(cx + Math.sin(a) * 8), Math.floor(cy - Math.cos(a) * 8), 1, 1, C.ink3);
    }
    const hand = (turn: number, len: number) => {
      const a = turn * Math.PI * 2;
      line(ctx, cx, cy, cx + Math.sin(a) * len, cy - Math.cos(a) * len, C.ink1);
    };
    hand((hour % 12) / 12 + minute / 720, 5);
    hand(minute / 60, 8);
  });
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
