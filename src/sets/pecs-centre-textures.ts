/**
 * Painted surfaces of Széchenyi tér: paving, the mosque's stonework, the
 * fronts of the county and town halls and the Nádor, and the painted sky with
 * the Mecsek behind. 16 texels per unit (the sky 8), palette inks only.
 * References in docs/reference/pecs.md.
 */
import { C } from "../engine/palette";
import { line, pick, rect, rng } from "../engine/textures";
import { mecsek, skyBands, surface } from "./pecs-centre-parts";
import { drawSignText, signTextWidth } from "./signs";

type Ctx = CanvasRenderingContext2D;

// ---------------------------------------------------------------------------
// Ground
// ---------------------------------------------------------------------------

export function asphaltTexture(wet: boolean) {
  return surface(`pc-asphalt-${wet}`, 4, 4, true, (ctx, W, H) => {
    const r = rng(31);
    rect(ctx, 0, 0, W, H, C.grey1);
    for (let i = 0; i < 260; i++)
      rect(ctx, Math.floor(r() * W), Math.floor(r() * H), 1, 1, pick(r, [C.grey0, C.grey2, C.grey0, C.ink4]));
    if (wet)
      for (let i = 0; i < 7; i++)
        rect(ctx, Math.floor(r() * 50), Math.floor(r() * H), 6 + Math.floor(r() * 10), 1, C.blue1);
  });
}

/** The garden's irregular pinkish paving, as in the 2004 and 2005 photographs. */
export function crazyPavingTexture() {
  return surface("pc-crazy", 4, 4, true, (ctx, W, H) => {
    const r = rng(77);
    rect(ctx, 0, 0, W, H, C.grey2);
    for (let row = 0; row < 8; row++) {
      let x = row % 2 ? -5 : 0;
      while (x < W) {
        const w = 7 + Math.floor(r() * 9);
        const tone = pick(r, [C.grey3, C.grey4, C.grey3, "#a8603a", C.grey3]);
        rect(ctx, x, row * 8, w - 1, 7, tone === "#a8603a" ? C.grey2 : tone);
        if (tone === "#a8603a") rect(ctx, x + 1, row * 8 + 1, w - 3, 5, C.grey3);
        rect(ctx, x, row * 8, w - 1, 1, C.grey4);
        x += w;
      }
    }
  });
}

/** The pedestrian square after 2010: long pinkish-grey stone slabs. */
export function slabsTexture(snow: boolean) {
  return surface(`pc-slabs-${snow}`, 4, 4, true, (ctx, W, H) => {
    const r = rng(2010);
    rect(ctx, 0, 0, W, H, snow ? C.grey4 : C.grey3);
    for (let row = 0; row < 8; row++) {
      let x = -Math.floor(r() * 12);
      while (x < W) {
        const w = 14 + Math.floor(r() * 12);
        const tone = snow
          ? pick(r, [C.grey5, C.grey5, C.grey6, C.grey4])
          : pick(r, [C.grey4, C.grey4, C.grey5, C.grey3]);
        rect(ctx, x, row * 8, w - 1, 7, tone);
        x += w;
      }
    }
    if (snow) {
      for (let i = 0; i < 700; i++)
        rect(
          ctx,
          Math.floor(r() * W),
          Math.floor(r() * H),
          1 + Math.floor(r() * 2),
          1,
          pick(r, [C.grey6, C.grey6, C.blue5]),
        );
      // the day's footprints, two by two
      for (let i = 0; i < 8; i++) {
        const x = Math.floor(r() * 56) + 2;
        const y = Math.floor(r() * 56) + 2;
        rect(ctx, x, y, 2, 3, C.grey4);
        rect(ctx, x + 4, y + 2, 2, 3, C.grey4);
      }
    }
  });
}

export function grassTexture(snow: boolean) {
  return surface(`pc-grass-${snow}`, 2, 2, true, (ctx, W, H) => {
    const r = rng(9);
    rect(ctx, 0, 0, W, H, snow ? C.grey6 : C.green3);
    for (let i = 0; i < 90; i++)
      rect(
        ctx,
        Math.floor(r() * W),
        Math.floor(r() * H),
        1,
        1 + Math.floor(r() * 2),
        snow ? pick(r, [C.blue5, C.grey5, C.green4]) : pick(r, [C.green2, C.green4, C.green4]),
      );
  });
}

// ---------------------------------------------------------------------------
// The mosque: squared stone, two rows of pointed windows with striped arches
// ---------------------------------------------------------------------------

/** Rough ashlar in the warm sandstone of the walls. Repeats every 4u. */
export function ashlar(ctx: Ctx, x0: number, y0: number, w: number, h: number, seed: number) {
  const r = rng(seed);
  rect(ctx, x0, y0, w, h, C.grey3);
  for (let y = 0; y < h; y += 5) {
    let x = -Math.floor(r() * 6);
    while (x < w) {
      const bw = 5 + Math.floor(r() * 9);
      const tone = pick(r, [C.grey4, C.grey4, C.wood7, C.grey3, C.grey5, C.grey4]);
      rect(ctx, x0 + Math.max(0, x), y0 + y, Math.min(bw - 1, w - Math.max(0, x)), Math.min(4, h - y), tone);
      x += bw;
    }
  }
}

export function ashlarTexture() {
  return surface("pc-ashlar", 4, 4, true, (ctx, W, H) => ashlar(ctx, 0, 0, W, H, 1579));
}

/** A window under a pointed arch of red and white voussoirs, grille below. */
function ottomanWindow(ctx: Ctx, cx: number, top: number, door: boolean, lit: boolean) {
  // the tympanum: a fine lattice under the arch
  const arch = [1, 3, 5, 7, 8, 9, 10, 10];
  for (const [dy, half] of arch.entries()) {
    rect(ctx, cx - half, top + dy, half * 2, 1, dy % 2 ? C.wood6 : C.wood5);
    for (let x = cx - half + 1; x < cx + half; x += 3) rect(ctx, x, top + dy, 1, 1, C.wood3);
    // voussoirs, alternately red brick and white stone
    rect(ctx, cx - half - 2, top + dy, 2, 1, dy % 4 < 2 ? C.red4 : C.grey6);
    rect(ctx, cx + half, top + dy, 2, 1, dy % 4 < 2 ? C.red4 : C.grey6);
  }
  rect(ctx, cx - 2, top - 1, 4, 1, C.red4);
  const y = top + 9;
  const h = door ? 22 : 15;
  rect(ctx, cx - 8, y, 16, h + 1, C.grey6);
  rect(ctx, cx - 7, y + 1, 14, h - 1, lit ? C.brass2 : door ? C.wood1 : C.ink3);
  for (let x = cx - 6; x < cx + 7; x += 3) rect(ctx, x, y + 1, 1, h - 1, lit ? C.wood5 : C.grey2);
  for (let yy = y + 3; yy < y + h; yy += 4) rect(ctx, cx - 7, yy, 14, 1, lit ? C.wood5 : C.grey2);
}

/** The front that faces the square: 9.4u wide, 5.6u tall. */
export function mosqueFrontTexture(night: boolean) {
  return surface(`pc-mosque-${night}`, 9.4, 5.6, false, (ctx, W, H) => {
    ashlar(ctx, 0, 0, W, H, 1543);
    rect(ctx, 0, 0, W, 2, C.grey5);
    rect(ctx, 0, 2, W, 1, C.grey2);
    const mid = Math.floor(W / 2);
    // one window above two rows of four
    ottomanWindow(ctx, mid, 4, false, night);
    const xs = [mid - 52, mid - 19, mid + 19, mid + 52];
    for (const x of xs) ottomanWindow(ctx, x, 30, false, night);
    for (const [i, x] of xs.entries()) ottomanWindow(ctx, x, 57, i === 1 || i === 2, night);
    rect(ctx, 0, H - 2, W, 2, C.grey2);
  });
}

/** The octagonal drum: one face, with its small arched window; wraps eight times. */
export function drumTexture(night: boolean) {
  const tex = surface(`pc-drum-${night}`, 3.3, 1.5, true, (ctx, W, H) => {
    ashlar(ctx, 0, 0, W, H, 1590);
    rect(ctx, 0, 0, W, 2, C.grey5);
    rect(ctx, 0, 0, 1, H, C.grey2);
    const cx = Math.floor(W / 2);
    for (const [dy, half] of [1, 2, 3, 4].entries())
      rect(ctx, cx - half, 5 + dy, half * 2, 1, night ? C.brass1 : C.ink4);
    rect(ctx, cx - 4, 9, 8, 10, night ? C.brass2 : C.ink4);
    for (let y = 11; y < 19; y += 3) rect(ctx, cx - 4, y, 8, 1, C.grey5);
    for (let x = cx - 3; x < cx + 4; x += 3) rect(ctx, x, 9, 1, 10, C.grey5);
  });
  tex.repeat.set(8, 1);
  return tex;
}

/** Verdigris copper sheets in vertical ribs; wraps once round the dome. */
export function domeTexture(snow: boolean) {
  return surface(`pc-dome-${snow}`, 16, 4, true, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.green5);
    for (let x = 0; x < W; x += 8) {
      rect(ctx, x, 0, 1, H, C.green4);
      rect(ctx, x + 1, 0, 1, H, C.blue4);
    }
    for (let y = 6; y < H; y += 11) for (let x = (y % 2) * 4; x < W; x += 16) rect(ctx, x, y, 8, 1, C.green4);
    // the crown, where the sphere's texture pinches: snow lies there in winter
    if (snow) {
      const r = rng(12);
      rect(ctx, 0, 0, W, 20, C.grey6);
      for (let x = 0; x < W; x += 2) rect(ctx, x, 20, 2, Math.floor(r() * 9), C.grey6);
    }
  });
}

/** The 20th-century curved wing behind: pale stone squares. */
export function paleStoneTexture() {
  return surface("pc-pale", 4, 4, true, (ctx, W, H) => {
    const r = rng(1940);
    rect(ctx, 0, 0, W, H, C.grey3);
    for (let y = 0; y < H; y += 10)
      for (let x = 0; x < W; x += 9) rect(ctx, x, y, 8, 9, pick(r, [C.grey4, C.grey4, C.grey5, C.grey4, C.grey3]));
  });
}

// ---------------------------------------------------------------------------
// Façades
// ---------------------------------------------------------------------------

function sash(ctx: Ctx, x: number, y: number, w: number, h: number, frame: string, glass: string) {
  rect(ctx, x - 1, y - 1, w + 2, h + 2, frame);
  rect(ctx, x, y, w, h, glass);
  rect(ctx, x + Math.floor(w / 2), y, 1, h, frame);
  rect(ctx, x, y + Math.floor(h / 3), w, 1, frame);
}

/**
 * The county hall (1897): white, four storeys, red sandstone plinth, bands of
 * coloured Zsolnay ceramic under the eaves. 11u × 8.4u.
 */
export function countyTexture(night: boolean) {
  return surface(`pc-county-${night}`, 11, 8.4, false, (ctx, W, H) => {
    const r = rng(1897);
    rect(ctx, 0, 0, W, H, C.grey5);
    // the ceramic frieze of green, yellow and red tiles
    rect(ctx, 0, 0, W, 4, C.grey6);
    for (let x = 2; x < W; x += 3) rect(ctx, x, 4, 2, 6, pick(r, [C.green4, C.brass2, C.red4, C.blue3]));
    rect(ctx, 0, 10, W, 2, C.grey6);
    const glass = () => (night && r() < 0.35 ? C.brass2 : C.blue1);
    for (let i = 0; i < 9; i++) {
      const x = 6 + i * 19;
      // top storey: arched
      sash(ctx, x, 17, 9, 17, C.grey6, glass());
      rect(ctx, x + 1, 15, 7, 1, C.grey6);
      rect(ctx, x + 1, 36, 9, 2, C.grey4);
      // the piano nobile, with little pediments
      sash(ctx, x, 49, 9, 22, C.grey6, glass());
      for (let k = 0; k < 4; k++) rect(ctx, x + k - 1 + (k ? 1 : 0), 46 - k, 11 - k * 3, 1, C.grey4);
      rect(ctx, x - 2, 73, 13, 2, C.grey4);
      sash(ctx, x, 82, 9, 13, C.grey6, glass());
    }
    rect(ctx, 0, 41, W, 3, C.grey6);
    rect(ctx, 0, 99, W, 3, C.grey6);
    // the red sandstone ground floor, coursed, with arched openings
    rect(ctx, 0, 102, W, H - 102, C.red3);
    for (let y = 106; y < H; y += 6) rect(ctx, 0, y, W, 1, C.red2);
    for (let i = 0; i < 9; i++) {
      const x = 5 + i * 19;
      const gate = i === 4;
      rect(ctx, x, gate ? 110 : 113, 11, H - (gate ? 110 : 113), C.grey5);
      rect(ctx, x + 1, gate ? 112 : 115, 9, H - (gate ? 112 : 115) - (gate ? 0 : 5), gate ? C.wood1 : glass());
      rect(ctx, x + 2, gate ? 108 : 111, 7, 2, C.grey5);
    }
  });
}

/**
 * The town hall (1907): ochre and white neo-baroque, three tall arched windows
 * over the arched doorway. 10u × 8u.
 */
export function townHallTexture(night: boolean) {
  return surface(`pc-town-${night}`, 10, 8, false, (ctx, W, H) => {
    const r = rng(1907);
    rect(ctx, 0, 0, W, H, C.wood7);
    const white = C.grey6;
    const glass = () => (night && r() < 0.4 ? C.brass2 : C.blue1);
    rect(ctx, 0, 0, W, 5, white);
    rect(ctx, 0, 7, W, 1, C.wood5);
    for (const x of [2, 44, W - 48, W - 6]) {
      rect(ctx, x, 8, 4, 72, white);
      rect(ctx, x + 3, 8, 1, 72, C.grey4);
      rect(ctx, x - 1, 8, 6, 3, white);
    }
    // the middle bay: three great arched windows
    for (let i = 0; i < 3; i++) {
      const x = W / 2 - 34 + i * 24;
      for (const [dy, half] of [3, 5, 7, 8, 9].entries()) {
        rect(ctx, x + 10 - half - 2, 24 + dy, half * 2 + 4, 1, white);
        rect(ctx, x + 10 - half, 24 + dy, half * 2, 1, night ? C.brass2 : C.blue1);
      }
      rect(ctx, x - 1, 29, 22, 42, white);
      rect(ctx, x + 1, 29, 18, 40, night ? C.brass2 : C.blue1);
      rect(ctx, x + 10, 24, 1, 45, white);
      for (const y of [38, 52]) rect(ctx, x + 1, y, 18, 1, white);
    }
    // the wings: two storeys of hooded windows
    for (const x of [11, 27, W - 36, W - 20]) {
      for (const y of [18, 46]) {
        rect(ctx, x - 2, y - 4, 13, 2, white);
        sash(ctx, x, y, 9, 18, white, glass());
      }
    }
    rect(ctx, 0, 78, W, 4, white);
    rect(ctx, 0, 82, W, 1, C.wood5);
    // rusticated ground floor with the arched entrance
    rect(ctx, 0, 83, W, H - 83, C.grey5);
    for (let y = 88; y < H; y += 7) rect(ctx, 0, y, W, 1, C.grey4);
    for (const x of [9, 27, W - 38, W - 20]) {
      rect(ctx, x + 1, 91, 9, 2, white);
      rect(ctx, x, 93, 11, 24, white);
      rect(ctx, x + 1, 94, 9, 22, glass());
      rect(ctx, x + 5, 94, 1, 22, white);
    }
    const cx = W / 2;
    for (const [dy, half] of [5, 9, 11, 13, 14].entries()) {
      rect(ctx, cx - half - 3, 90 + dy, half * 2 + 6, 1, white);
      rect(ctx, cx - half, 90 + dy, half * 2, 1, C.wood2);
    }
    rect(ctx, cx - 17, 95, 34, H - 95, white);
    rect(ctx, cx - 14, 95, 28, H - 95, C.wood2);
    rect(ctx, cx, 95, 1, H - 95, C.wood0);
    for (const x of [cx - 8, cx + 7]) rect(ctx, x, 111, 2, 2, C.brass2);
  });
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

/** The Nádor's ochre-orange front with its arched top windows. 8u × 7u. */
export function nadorTexture(night: boolean) {
  return surface(`pc-nador-${night}`, 8, 7, false, (ctx, W, H) => {
    const r = rng(1846);
    rect(ctx, 0, 0, W, H, "#c4793f");
    const trim = C.wood7;
    const glass = () => (night && r() < 0.25 ? C.brass2 : C.ink4);
    rect(ctx, 0, 0, W, 4, trim);
    for (let i = 0; i < 6; i++) {
      const x = 7 + i * 20;
      for (const [dy, half] of [2, 4, 5].entries()) {
        rect(ctx, x + 5 - half - 1, 9 + dy, half * 2 + 2, 1, trim);
        rect(ctx, x + 5 - half, 9 + dy, half * 2, 1, C.ink4);
      }
      sash(ctx, x, 12, 10, 18, trim, glass());
      rect(ctx, x - 2, 33, 14, 2, trim);
      sash(ctx, x, 45, 10, 20, trim, glass());
      rect(ctx, x - 2, 68, 14, 2, trim);
    }
    rect(ctx, 0, 38, W, 2, trim);
    rect(ctx, 0, 74, W, 4, trim);
    // the old café front on the ground floor, dark
    rect(ctx, 0, 78, W, H - 78, C.wood2);
    for (let i = 0; i < 5; i++) {
      const x = 4 + i * 25;
      rect(ctx, x, 82, 20, H - 82, C.wood4);
      rect(ctx, x + 2, 84, 16, H - 88, night ? C.ink2 : C.blue0);
      rect(ctx, x + 10, 84, 1, H - 88, C.wood4);
    }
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
// ---------------------------------------------------------------------------

export const SKY = { w: 84, h: 32 };

/**
 * April after a wet night, or a December evening. The horizon sits a little
 * over half way down: below it the town climbs the foot of the hill.
 */
export function skyTexture(night: boolean) {
  return surface(
    `pc-sky-${night}`,
    SKY.w,
    SKY.h,
    false,
    (ctx, W, H) => {
      const r = rng(2006);
      const horizon = Math.floor(H * 0.62);
      skyBands(
        ctx,
        W,
        horizon,
        night
          ? [C.ink2, C.ink3, C.blue0, C.blue0, C.blue1, C.ink5, C.dusk0]
          : [C.blue2, C.blue3, C.blue3, C.blue4, C.blue4, C.blue5, C.grey6],
      );
      rect(ctx, 0, horizon, W, H - horizon, night ? C.ink2 : C.grey3);
      if (!night) {
        // broken rain cloud moving off
        for (let i = 0; i < 46; i++) {
          const x = Math.floor(r() * W);
          const y = 6 + Math.floor(r() * (horizon - 54));
          const w = 20 + Math.floor(r() * 46);
          rect(ctx, x, y, w, 3, C.grey5);
          rect(ctx, x + 5, y - 3, w - 14, 3, C.grey6);
          rect(ctx, x + 3, y + 3, w - 6, 2, C.blue4);
        }
      } else {
        for (let i = 0; i < 90; i++)
          rect(ctx, Math.floor(r() * W), Math.floor(r() * horizon * 0.5), 1, 1, r() < 0.2 ? C.blue5 : C.blue3);
      }
      mecsek(
        ctx,
        W,
        H,
        horizon - 42,
        Math.floor(W * 0.34),
        night
          ? { far: C.ink3, near: C.ink2, houses: [C.ink4, C.blue0], lights: true }
          : { far: C.blue2, near: C.green3, houses: [C.grey5, C.grey6, C.red4, C.wood6], lights: false },
        1,
      );
      // the roofs of the old town along the foot of the picture
      let x = -6;
      while (x < W) {
        const w = 12 + Math.floor(r() * 24);
        const top = horizon + 4 + Math.floor(r() * 16);
        rect(
          ctx,
          x,
          top,
          w,
          H - top,
          night ? pick(r, [C.ink3, C.ink4]) : pick(r, [C.grey5, C.wood7, C.grey4, C.grey6]),
        );
        rect(ctx, x - 1, top - 4, w + 2, 4, night ? C.ink4 : pick(r, [C.red3, C.red4, C.wood4]));
        if (night) rect(ctx, x - 1, top - 4, w + 2, 1, C.blue4);
        for (let wx = x + 2; wx < x + w - 3; wx += 5)
          for (let wy = top + 3; wy < top + 18; wy += 6)
            rect(ctx, wx, wy, 2, 3, night ? (r() < 0.3 ? C.brass3 : C.ink1) : C.blue2);
        x += w + 1;
      }
      // a church spire among them
      const sx = Math.floor(W * 0.72);
      rect(ctx, sx, horizon - 14, 9, 24, night ? C.ink4 : C.grey6);
      for (let y = 0; y < 14; y++)
        rect(ctx, sx + 4 - Math.floor(y / 4), horizon - 28 + y, 1 + Math.floor(y / 2), 1, night ? C.blue0 : C.green4);
    },
    8,
  );
}
