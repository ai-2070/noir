/** Painted surfaces of the Uránváros set: panel fronts, the sky, small print. */
import { C } from "../engine/palette";
import { pick, rect, rng } from "../engine/textures";
import { hash, mecsek, noise, paintTexels, step, surface } from "./pecs-centre-parts";
import { drawSignText, signTextWidth } from "./signs";

type Ctx = CanvasRenderingContext2D;

/** One window of a flat: white frame, two casements, sometimes a curtain or blind. */
function flatWindow(ctx: Ctx, x: number, y: number, w: number, h: number, r: () => number) {
  rect(ctx, x - 1, y - 1, w + 2, h + 2, C.grey6);
  rect(ctx, x, y, w, h, r() < 0.3 ? C.blue2 : C.blue1);
  rect(ctx, x, y, w, 2, C.ink4);
  const kind = r();
  if (kind < 0.25) rect(ctx, x, y + 2, Math.floor(w / 2), h - 2, C.grey4);
  else if (kind < 0.35) rect(ctx, x, y, w, Math.floor(h / 2), C.wood6);
  else if (kind < 0.42) rect(ctx, x + 2, y + h - 5, 3, 4, C.green3);
  else rect(ctx, x + 2, y + 3, 2, h - 6, C.blue3);
  rect(ctx, x + Math.floor(w / 2), y, 1, h, C.grey6);
  rect(ctx, x - 1, y + h + 1, w + 2, 1, C.grey2);
}

const BAY = 38;

/**
 * The five-storey block over the shops: dull render, a white window band, and
 * every other bay a loggia behind a brown or orange panel. The panels stand
 * proud as boxes; here is what is behind them. `storey` is in units.
 */
export function khakiTexture(w: number, floors: number, storey: number) {
  return surface(`ur-khaki-${w}-${floors}`, w, floors * storey, false, (ctx, W, H) => {
    const r = rng(1964);
    rect(ctx, 0, 0, W, H, C.grey4);
    const fh = H / floors;
    // render washed out under the eaves, darker where the damp comes up
    for (let i = 0; i < W; i++) {
      const run = 2 + Math.floor(noise(i / 7, 2, 71) * 9);
      if (r() < 0.5) rect(ctx, i, 0, 1, run, C.grey3);
    }
    for (let f = 0; f < floors; f++) {
      const y = Math.round(f * fh);
      for (let b = 0; b * BAY < W - 20; b++) {
        const x = b * BAY + 6;
        if (b % 2) {
          // the loggia: a dark hole, glazed in by whoever could pay for it
          rect(ctx, x, y + 5, 28, Math.round(fh) - 7, C.ink3);
          const glazed = r() < 0.45;
          if (glazed) {
            rect(ctx, x, y + 5, 28, 12, C.blue1);
            for (let i = 0; i <= 28; i += 7) rect(ctx, x + Math.min(27, i), y + 5, 1, 13, C.grey6);
            rect(ctx, x, y + 5, 28, 1, C.grey6);
          } else {
            rect(ctx, x + 4, y + 8, 9, 20, C.blue0);
            rect(ctx, x + 16, y + 8, 9, 9, C.blue0);
            rect(ctx, x, y + 5, 28, 2, C.ink2);
          }
        } else flatWindow(ctx, x + 5, y + 9, 17, Math.round(fh) - 18, r);
      }
      rect(ctx, 0, y, W, 1, C.grey3);
    }
  });
}

/**
 * The tower: two stacks of long window bands between white slabs, and the
 * blind shaft of the lifts climbing between them.
 */
export function towerTexture(w: number, floors: number, storey: number) {
  return surface(`ur-tower-${w}-${floors}`, w, floors * storey, false, (ctx, W, H) => {
    const r = rng(17);
    rect(ctx, 0, 0, W, H, C.grey1);
    const fh = H / floors;
    const shaft = Math.round(W * 0.2);
    const mid = Math.round((W - shaft) / 2);
    for (let f = 0; f < floors; f++) {
      const y = Math.round(f * fh);
      for (const x of [2, mid + shaft + 1]) {
        const w2 = mid - 3;
        rect(ctx, x, y, w2, Math.round(fh), C.ink3);
        // the band of glass, one flat glazed, the next not
        for (let i = 0; i < w2 - 4; i += 7) {
          const lit = r();
          rect(
            ctx,
            x + i + 1,
            y + 3,
            6,
            9,
            lit < 0.1 ? C.brass2 : lit < 0.45 ? C.blue1 : lit < 0.6 ? C.grey5 : C.blue0,
          );
          rect(ctx, x + i, y + 3, 1, 9, C.grey4);
        }
        // the slab: white, or rust where the paint has gone
        rect(ctx, x - 1, y + 13, w2 + 2, Math.round(fh) - 15, r() < 0.5 ? C.grey6 : r() < 0.5 ? C.wood3 : C.grey5);
      }
      rect(ctx, mid, y, shaft, Math.round(fh) + 1, f % 2 ? C.grey3 : C.grey4);
      rect(ctx, mid + shaft / 2 - 3, y + 8, 7, 6, C.blue1);
      rect(ctx, mid + shaft / 2 - 3, y + 8, 7, 1, C.grey6);
    }
  });
}

/** The first houses: coloured render caught in a grid of white bands. */
export function gridTexture(w: number, floors: number, storey: number) {
  return surface(`ur-grid-${w}-${floors}`, w, floors * storey, false, (ctx, W, H) => {
    const r = rng(1957);
    rect(ctx, 0, 0, W, H, C.green5);
    for (let i = 0; i < (W * H) / 90; i++)
      rect(ctx, Math.floor(r() * W), Math.floor(r() * H), 2, 1, r() < 0.6 ? C.green4 : C.grey4);
    const fh = H / floors;
    // fifty winters: under every band the pastel has run grey
    for (let f = 0; f < floors; f++)
      for (let x = 0; x < W; x++) {
        const run = Math.floor(noise(x / 5, f * 3, 91) * 20) - 4;
        if (run > 0) rect(ctx, x, Math.round(f * fh), 1, run, C.grey3);
      }
    for (let f = 0; f <= floors; f++) rect(ctx, 0, Math.round(f * fh) - (f ? 2 : 0), W, 3, C.grey6);
    for (let x = 0; x < W; x += BAY) {
      rect(ctx, x, 0, 3, H, C.grey6);
      for (let f = 0; f < floors; f++) flatWindow(ctx, x + 12, Math.round(f * fh) + 9, 17, Math.round(fh) - 17, r);
    }
    rect(ctx, W - 3, 0, 3, H, C.grey6);
  });
}

/** The ground floor under the grid: rough stone, cellar gratings, flats behind small windows. */
export function plinthTexture(w: number, h: number, seed: number) {
  return surface(`ur-plinth-${w}x${h}-${seed}`, w, h, false, (ctx, W, H) => {
    const r = rng(seed);
    rect(ctx, 0, 0, W, H, C.green5);
    rect(ctx, 0, 0, W, 2, C.grey6);
    const foot = H - 16;
    for (let y = foot; y < H; y += 5)
      for (let x = -3; x < W;) {
        const len = 6 + Math.floor(r() * 7);
        rect(ctx, x, y, len - 1, 4, [C.grey3, C.grey4, C.grey2, C.wood6][Math.floor(r() * 4)]!);
        rect(ctx, x + len - 1, y, 1, 5, C.grey1);
        x += len;
      }
    for (let x = 0; x < W - 30; x += BAY) {
      rect(ctx, x, 0, 3, foot, C.grey6);
      flatWindow(ctx, x + 12, 7, 17, 11, r);
      rect(ctx, x + 14, foot + 6, 12, 5, C.ink3);
      for (let i = 1; i < 12; i += 3) rect(ctx, x + 14 + i, foot + 6, 1, 5, C.grey2);
    }
  });
}

/** Pantiles in courses, a few replaced and brighter, moss in the shade. Tiles 2 x 2 units. */
export function tileRoofTexture() {
  return surface("ur-tiles", 2, 2, true, (ctx, W, H) => {
    const r = rng(1956);
    rect(ctx, 0, 0, W, H, "#6e3a22");
    for (let y = 0; y < H; y += 4)
      for (let x = (y / 4) % 2 ? -2 : 0; x < W; x += 4) {
        const q = r();
        rect(ctx, x, y, 3, 3, q < 0.55 ? "#8c4b2a" : q < 0.8 ? "#a8603a" : q < 0.92 ? C.red3 : C.grey1);
        rect(ctx, x, y + 3, 4, 1, C.wood1);
      }
  });
}

/** The red-brown facing brick of the seven-storey houses. 2 x 2 units. */
export function brickTexture() {
  return surface("ur-brick", 2, 2, true, (ctx, W, H) => {
    const r = rng(1965);
    rect(ctx, 0, 0, W, H, C.wood3);
    for (let y = 0; y < H; y += 4)
      for (let x = (y / 4) % 2 ? -4 : 0; x < W; x += 8) {
        const q = r();
        const ink = q < 0.5 ? "#8c4b2a" : q < 0.75 ? "#6e3a22" : q < 0.92 ? "#a8603a" : C.grey2;
        rect(ctx, x, y, 7, 3, ink);
        if (x < 0) rect(ctx, x + W, y, 7, 3, ink);
      }
  });
}

/** The department store: pale stone slabs without a window, and one tall curtain of glass. */
export function storeTexture(w: number, h: number) {
  return surface(`ur-store-${w}x${h}`, w, h, false, (ctx, W, H) => {
    const r = rng(1969);
    for (let y = 0; y < H; y += 9)
      for (let x = (y / 9) % 2 ? -8 : 0; x < W; x += 16) {
        rect(ctx, x, y, 16, 9, r() < 0.25 ? C.grey4 : r() < 0.4 ? C.grey6 : C.grey5);
        rect(ctx, x, y + 8, 16, 1, C.grey4);
      }
    for (let x = 6; x < W - 6; x += 13) rect(ctx, x, 12 + ((x * 3) % 7), 4, 7, C.blue0);
    const gx = Math.round(W * 0.3);
    rect(ctx, gx, 28, W - gx, H - 74, C.grey2);
    for (let x = gx + 1; x < W; x += 9)
      rect(ctx, x, 29, 8, H - 76, r() < 0.4 ? C.blue1 : r() < 0.5 ? C.grey3 : C.blue2);
    rect(ctx, 0, H - 34, W, 34, C.ink3);
    for (let x = 2; x < W; x += 15) rect(ctx, x, H - 30, 12, 24, r() < 0.5 ? C.wood5 : C.blue1);
  });
}

/** Letters off the roof of the store: strokes only, for a cut-out material. */
export function roofLetters(text: string, ink: string) {
  const w = [...text].length * 7 - 1;
  return surface(`ur-roof-${text}`, w / 8, 8 / 8, false, (ctx) => {
    const GLYPH: Record<string, string[]> = {
      M: ["10001", "11011", "11011", "10101", "10101", "10001", "10001"],
      E: ["11111", "11000", "11000", "11110", "11000", "11000", "11111"],
      C: ["01111", "11000", "11000", "11000", "11000", "11000", "01111"],
      S: ["01111", "11000", "11000", "01110", "00011", "00011", "11110"],
      K: ["11001", "11011", "11110", "11100", "11110", "11011", "11001"],
    };
    ctx.scale(2, 2);
    for (const [i, c] of [...text].entries())
      for (const [y, row] of (GLYPH[c] ?? []).entries())
        for (const [x, on] of [...row].entries()) if (on === "1") rect(ctx, i * 7 + x, y, 1, 1, ink);
  });
}

/** A carved panel over a stairwell door: three birds, so that children found their way home. */
export function reliefTexture() {
  return surface("ur-relief", 1.75, 1, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey5);
    for (const [x, y] of [
      [4, 2],
      [12, 5],
      [20, 7],
    ] as const) {
      rect(ctx, x + 1, y, 2, 8, C.wood5);
      rect(ctx, x - 3, y + 4, 10, 2, C.wood4);
      rect(ctx, x, y + 7, 4, 1, C.wood4);
    }
  });
}

/** Words in the game's pixel capitals on their own plate, at their true size. */
export function words(text: string, fg: string, bg: string, scale = 1, pad = 3) {
  const w = (signTextWidth(text) + pad * 2) * scale;
  const h = 11 * scale;
  const map = surface(`ur-words-${text}-${fg}-${bg}-${scale}-${pad}`, w / 16, h / 16, false, (ctx) => {
    ctx.scale(scale, scale);
    rect(ctx, 0, 0, w / scale, h / scale, bg);
    drawSignText(ctx, text, pad, 4, fg);
  });
  return { map, w: w / 16, h: h / 16 };
}

/**
 * A card of several short lines, lettered at its own size and shown `scale`
 * times as large, so that it reads from the arrival view too.
 */
export function card(lines: string[], fg: string, bg: string, scale: number) {
  const widest = Math.max(...lines.map(signTextWidth));
  const w = widest + 4;
  const h = lines.length * 8 + 2;
  const map = surface(`ur-card-${lines.join("/")}-${fg}-${bg}`, w / 16, h / 16, false, (ctx) => {
    rect(ctx, 0, 0, w, h, bg);
    for (const [i, line] of lines.entries())
      drawSignText(ctx, line, 2 + Math.floor((widest - signTextWidth(line)) / 2), 3 + i * 8, fg);
  });
  return { map, w: (w / 16) * scale, h: (h / 16) * scale * 1.1 };
}

/** The timetable in its frame at a stop: a blue head over columns of minutes. */
export function timetableTexture(seed: number) {
  return surface(`ur-timetable-${seed}`, 1, 1.25, false, (ctx, W, H) => {
    const r = rng(seed);
    rect(ctx, 0, 0, W, H, C.grey6);
    rect(ctx, 0, 0, W, 4, C.blue2);
    rect(ctx, 0, H - 1, W, 1, C.grey3);
    for (let y = 6; y < H - 2; y += 2) {
      rect(ctx, 1, y, 2, 1, C.ink2);
      for (let x = 4; x < W - 1; x += 2) if (r() < 0.6) rect(ctx, x, y, 1, 1, C.grey2);
    }
  });
}

/** The panel of doorbells and names at a stairwell door. */
export function nameplatesTexture() {
  return surface("ur-names", 0.9, 1.25, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey4);
    rect(ctx, 0, 0, W, 1, C.grey6);
    for (let y = 2; y < H - 2; y += 3) {
      for (const x of [1, 8]) {
        rect(ctx, x, y, 4, 2, C.grey6);
        rect(ctx, x + 1, y + 1, 2, 1, C.ink3);
        rect(ctx, x + 5, y, 1, 2, C.ink2);
      }
    }
  });
}

/** A two-colour stencil on the transformer house: the name written over the old articulated bus. */
export function stencilTexture(w: number, h: number) {
  return surface(`ur-stencil-${w}x${h}`, w, h, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey5);
    const r = rng(2009);
    for (let i = 0; i < 120; i++) rect(ctx, Math.floor(r() * W), Math.floor(r() * H), 2, 1, C.grey4);
    const x = Math.floor(W / 2) - 25;
    const y = 23;
    const orange = "#c4793f";
    rect(ctx, x, y, 30, 15, orange);
    rect(ctx, x + 33, y, 18, 15, orange);
    rect(ctx, x + 30, y + 2, 3, 12, C.ink1);
    for (const wx of [2, 9, 16, 23, 35, 42]) rect(ctx, x + wx, y + 2, 6, 6, C.ink1);
    rect(ctx, x, y + 11, 30, 1, C.ink1);
    rect(ctx, x + 33, y + 11, 18, 1, C.ink1);
    for (const wx of [4, 22, 40]) {
      rect(ctx, x + wx, y + 14, 6, 5, C.ink1);
      rect(ctx, x + wx + 2, y + 16, 2, 2, C.grey5);
    }
    // strokes two texels wide, and stretched again in height: the wall stands
    // upright and the camera looks down it
    const label = "URÁNVÁROS";
    ctx.scale(2, 3);
    drawSignText(ctx, label, Math.floor((W / 2 - signTextWidth(label)) / 2), 2, C.ink1);
  });
}

/** A poster for a winter that is nearly over: a hill, a sun, a line nobody reads. */
export function posterTexture() {
  return surface("ur-poster", 1.25, 2.125, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.blue4);
    rect(ctx, 0, 0, W, 12, C.blue5);
    rect(ctx, 12, 4, 5, 5, C.brass3);
    for (let x = 0; x < W; x++) {
      const top = 14 + Math.round(Math.sin(x / 4) * 2);
      rect(ctx, x, top, 1, H, C.green4);
      rect(ctx, x, top + 6, 1, H, C.green3);
    }
    rect(ctx, 0, H - 10, W, 10, C.grey6);
    rect(ctx, 2, H - 8, 13, 2, C.red4);
    rect(ctx, 2, H - 4, 16, 1, C.grey2);
  });
}

/**
 * What the wet road gives back, unlit: the shop windows and the block's lit
 * rooms drawn out toward us, the sky between them. Lies over the asphalt.
 */
export function wetRoad(w: number, d: number) {
  // [x, half width, ink, how far across it reaches]
  const LIGHTS = [
    [-12.0, 1.8, C.wood5, 0.8],
    [-8.7, 0.8, C.brass1, 0.65],
    [-7.0, 0.4, C.wood6, 0.95],
    [-5.3, 0.8, C.brass1, 0.65],
    [-0.9, 0.9, C.blue2, 0.45],
    [8.6, 0.5, C.wood4, 0.6],
    [12.4, 0.4, C.wood4, 0.5],
    [-19, 2.0, C.blue1, 0.5],
  ] as const;
  return surface(`ur-wet-${w}`, w, d, false, (ctx, W, H) =>
    paintTexels(ctx, W, H, (px, py) => {
      const x = -w / 2 + (px + 0.5) / 16;
      const t = py / H;
      // wet lies in long shallow pools; only there is there anything to see
      const pool = noise(x * 0.42, t * 3.4, 191);
      if (pool < 0.42) return null;
      const ripple = Math.sin(py * 1.7 + noise(x, t * 8, 192) * 6) * 0.16;
      for (const [lx, half, ink, reach] of LIGHTS) {
        const off = Math.abs(x + ripple - lx) / half;
        if (off < 1 && t < reach + (hash(px >> 1, 3, 193) - 0.5) * 0.3) {
          const fade = (1 - off) * (1 - t / (reach + 0.1)) + (pool - 0.42) * 0.6;
          // broken into short level strokes, as light on moving water is
          if (hash(px >> 2, py, 194) < fade * 1.15) return ink;
        }
      }
      return pool > 0.6 && hash(px >> 2, py, 195) < 0.3 ? C.blue1 : null;
    }),
  );
}

export const SKY = { w: 84, h: 36 };

/** February, the sun low in the south-west: cold blue overhead, thin cloud lit from below, hills, far blocks. */
export function skyTexture() {
  return surface(
    "ur-sky",
    SKY.w,
    SKY.h,
    false,
    (ctx, W, H) => {
      const horizon = Math.floor(H * 0.66);
      const air = [C.blue1, C.blue2, C.blue2, C.blue3, C.blue4, C.grey5, C.skin1, C.skin0];
      paintTexels(ctx, W, horizon, (x, y) => {
        const t = y / (horizon - 34);
        const veil = noise(x / 58 + y / 40, y / 5, 51) * 0.7 + noise(x / 13, y / 3, 52) * 0.3;
        const stipple = ((x + y) % 2) * 0.05;
        if (veil > 0.66 + stipple - t * 0.1) return t > 0.55 ? C.grey4 : t > 0.3 ? C.grey3 : C.blue1;
        if (veil > 0.6 + stipple - t * 0.1) return t > 0.55 ? C.skin0 : t > 0.3 ? C.grey5 : C.blue3;
        return step(air, t * 0.96 + stipple * 1.4);
      });
      rect(ctx, 0, horizon, W, H - horizon, C.grey1);
      mecsek(
        ctx,
        W,
        H,
        horizon - 92,
        Math.floor(W * 0.64),
        { far: C.blue1, near: C.ink5, houses: [C.grey2, C.grey3, C.red2, C.wood5], lights: false },
        77,
      );
      // the rest of the estate, row behind row
      for (const [base, tone, tall, seed] of [
        [horizon + 14, C.grey2, 34, 3],
        [horizon + 30, C.grey1, 24, 4],
      ] as const) {
        const q = rng(seed);
        for (let x = -6; x < W; x += 22 + Math.floor(q() * 26)) {
          const tower = q() < 0.18;
          const w = tower ? 13 : 24 + Math.floor(q() * 20);
          const h = tower ? tall + 18 : 12 + Math.floor(q() * 12);
          rect(ctx, x, base - h, w, h + 30, tone);
          rect(ctx, x, base - h, w, 1, C.wood7);
          rect(ctx, x, base - h + 1, 2, h, C.wood6);
          for (let wy = base - h + 3; wy < base - 2; wy += 4)
            for (let wx = x + 2; wx < x + w - 2; wx += 3) rect(ctx, wx, wy, 1, 2, q() < 0.12 ? C.brass3 : C.ink3);
        }
      }
    },
    8,
  );
}

export const GROUND = { x0: -27, x1: 27, z0: -30, z1: 3 } as const;
/** The kerbs of the main road, and the back of the far pavement. */
const NEAR = 0.5;
const FAR = -4.2;
const YARD = -6.0;
/** East end of the shop row: beyond it the pavement gives way to grass. */
const ROW_END = -2.6;

/** Meltwater frozen again in the gutter and the hollows of the yard. */
const ICE: readonly (readonly [number, number, number, number])[] = [
  [7.4, 0.15, 1.9, 0.22],
  [-4.6, 0.25, 1.5, 0.2],
  [-10.6, -3.9, 1.8, 0.26],
  [7.6, -3.95, 1.4, 0.22],
  [1.9, -6.6, 0.7, 0.3],
  [10.9, 1.9, 1.2, 0.4],
  [11.4, -7.0, 0.8, 0.4],
  [13.0, -5.2, 0.9, 0.3],
  [-0.2, 2.3, 0.9, 0.3],
];

function iced(x: number, z: number) {
  const wx = x + (noise(x * 1.7, z * 2.6, 81) - 0.5) * 1.3;
  const wz = z + (noise(x * 2.1, z * 2.2, 82) - 0.5) * 0.4;
  let deep = 0;
  for (const [px, pz, rx, rz] of ICE) deep = Math.max(deep, 1 - Math.hypot((wx - px) / rx, (wz - pz) / rz));
  return deep;
}

/**
 * Road, pavements and courtyard in one piece: slabs sunk and stained with
 * salt, a road patched and rutted, the paths trodden across the yard, and the
 * last dirty snow along the kerbs, where the plough left it.
 */
export function estateGround() {
  const { x0, x1, z0, z1 } = GROUND;
  return surface("ur-ground", x1 - x0, z1 - z0, false, (ctx, W, H) => {
    const slab = [C.grey1, C.grey2, C.grey3, C.grey3, C.grey4, C.grey4, C.grey5];
    const road = [C.ink3, C.ink4, C.grey0, C.grey0, C.grey1, C.grey1, C.grey2];
    const lawn = [C.green1, C.green2, C.green2, C.green3, C.green3, C.wood5, C.green4];
    const tar = [C.grey0, C.grey1, C.grey1, C.grey2, C.grey2, C.grey3];
    // tarred paths between the lawns, and the one people made themselves
    const paths = [
      [1.9, YARD, 1.9, -12.5, 0.75],
      [8.2, YARD, 8.2, -10, 0.8],
      [1.9, -8.4, 8.2, -9.2, 0.3],
      [8.2, -9.4, 21, -9.4, 0.5],
    ] as const;
    // where the slabs were lifted for a pipe, and asphalt put back: [x, z, w, d]
    const patches = [
      [-0.6, 1.5, 2.2, 1.3],
      [12.4, 1.2, 3.1, 0.9],
      [-9.4, 2.2, 1.6, 1.1],
      [-1.9, -5.2, 1.6, 1.2],
      [10.6, -5.0, 2.7, 0.9],
    ] as const;
    paintTexels(ctx, W, H, (px, py) => {
      const x = x0 + (px + 0.5) / 16;
      const z = z0 + (py + 0.5) / 16;
      const damp = noise(x * 0.38, z * 0.7, 111);
      const grain = hash(px, py, 15);
      const speck = grain < 0.08 ? -0.15 : grain > 0.93 ? 0.13 : 0;
      const walk = z > NEAR || (z < FAR && (z > YARD || (x < ROW_END && z > -11)));
      // the ploughed ridge, broken where people step through it
      const kerb = Math.min(Math.abs(z - NEAR - 0.35), Math.abs(z - FAR + 0.4));
      const ridge = noise(x * 0.9, z * 1.6, 121) - kerb * 0.9 - (x > -1 && x < 4.6 ? 0.4 : 0);
      if (walk && ridge > 0.5)
        return ridge > 0.62 ? (grain < 0.2 ? C.grey4 : C.grey5) : grain < 0.4 ? C.grey3 : C.grey4;
      if (walk) {
        const row = Math.floor(z / 0.55 + 100);
        const u = x / 1.1 + (row % 2) * 0.5 + 100;
        const col = Math.floor(u);
        if (patches.some(([cx, cz, w, d]) => Math.abs(x - cx) < w / 2 && Math.abs(z - cz) < d / 2))
          return step([C.grey1, C.grey1, C.grey2, C.grey2], 0.5 + (damp - 0.5) * 0.8 + speck);
        if (z / 0.55 + 100 - row < 0.11 || u - col < 0.06) return C.ink5;
        return step(slab, 0.42 + (hash(col, row, 17) - 0.5) * 0.42 + (damp - 0.5) * 0.75 + speck);
      }
      if (z >= FAR) {
        // the crossing and the centre line, both worn by tyres
        const rubbed = noise(x * 2.2, z * 2.6, 141);
        if (x > 0.2 && x < 3.4 && z < NEAR - 0.2 && (z + 4.2) % 0.75 < 0.42 && rubbed > 0.27)
          return rubbed < 0.36 ? C.grey2 : grain < 0.1 ? C.grey4 : C.grey5;
        if ((x < -0.8 || x > 4) && Math.abs(z + 1.8) < 0.06 && ((x % 2.4) + 2.4) % 2.4 < 1.2 && rubbed > 0.34)
          return C.grey4;
        const lane = Math.max(...[-3.6, -2.35, -1.15, -0.05].map((at) => Math.max(0, 1 - Math.abs(z - at) / 0.3)));
        const cut = noise(x * 0.24, z * 0.9 + 9, 151) > 0.66;
        if (damp > 0.5 && Math.abs(noise(x * 0.5, z * 0.8, 161) - 0.5) < 0.008) return C.ink4;
        return step(road, 0.42 + (damp - 0.5) * 0.7 - lane * 0.12 + (cut ? 0.2 : 0) + speck);
      }
      let trod = 0;
      for (const [ax, az, bx, bz, half] of paths) {
        const t = Math.max(
          0,
          Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)),
        );
        trod = Math.max(trod, half - Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
      }
      const ragged = (hash(px, py, 173) - 0.5) * 0.16;
      if (trod + ragged > 0) return step(tar, 0.45 + (damp - 0.5) * 0.8 + speck);
      const old = noise(x * 0.55, z * 0.8, 171);
      if (old > 0.72 - (z < -10 ? 0.08 : 0)) return grain < 0.25 ? C.grey4 : C.grey5;
      // winter grass, last autumn's leaves in it
      if (grain > 0.985) return C.wood5;
      return step(lawn, 0.4 + (damp - 0.5) * 0.7 + speck * 1.3);
    });
    for (const [x, z] of [
      [-7.8, 0.15],
      [5.6, -3.95],
      [4.6, 1.5],
    ]) {
      const px = Math.round((x! - x0) * 16);
      const py = Math.round((z! - z0) * 16);
      rect(ctx, px - 6, py - 3, 12, 7, C.ink2);
      for (let i = 0; i < 5; i++) rect(ctx, px - 5 + i * 2, py - 2, 1, 5, C.grey2);
    }
  });
}

/** The ice lies in its own layer, unlit, so that it keeps the sky in the shade. */
export function iceTexture() {
  const { x0, x1, z0, z1 } = GROUND;
  return surface("ur-ice", x1 - x0, z1 - z0, false, (ctx, W, H) =>
    paintTexels(ctx, W, H, (px, py) => {
      const x = x0 + (px + 0.5) / 16;
      const z = z0 + (py + 0.5) / 16;
      const deep = iced(x, z);
      if (deep <= 0.14) return null;
      if (deep < 0.24) return hash(px, py, 83) < 0.5 ? C.grey3 : C.blue2;
      // cracks run white through it
      if (Math.abs(noise(x * 1.9, z * 2.4, 84) - 0.5) < 0.02) return C.blue4;
      const sky = noise(x * 0.8, z * 2.2, 85);
      return sky > 0.6 ? C.blue3 : sky > 0.4 ? C.blue2 : C.blue1;
    }),
  );
}

// ---------------------------------------------------------------------------
// The bus
// ---------------------------------------------------------------------------

/** One side of a section: cream over blue over cream, the seams and the winter's dirt. */
export function busSide(w: number, seed: number) {
  return surface(`ur-bus-side-${w}-${seed}`, w, 3.1, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey6);
    rect(ctx, 0, 0, W, 3, C.grey5);
    rect(ctx, 0, 27, W, 9, C.blue3);
    rect(ctx, 0, 34, W, 2, C.blue2);
    rect(ctx, 0, 36, W, 1, C.ink4);
    for (let x = 14; x < W - 4; x += 22) rect(ctx, x, 37, 1, 11, C.grey3);
    for (let x = 6; x < W; x += 22) rect(ctx, x, 41, 9, 5, C.grey4);
    const r = rng(seed);
    for (let x = 0; x < W; x++) {
      const h = 2 + Math.floor(noise(x / 9, 1, seed) * 11);
      for (let y = H - h; y < H; y++)
        if (r() < 0.55 + (y - H + h) / 14) rect(ctx, x, y, 1, 1, y > H - 4 ? C.wood2 : C.grey2);
    }
  });
}

/** The lit windows of a section, with whoever is on the bus. Unlit. */
export function busWindows(w: number, seed: number) {
  return surface(`ur-bus-glass-${w}-${seed}`, w, 1.25, false, (ctx, W, H) => {
    const r = rng(seed);
    rect(ctx, 0, 0, W, H, C.ink2);
    const n = Math.round(W / 22);
    const each = W / n;
    for (let i = 0; i < n; i++) {
      const x = Math.round(i * each) + 1;
      const pw = Math.round(each) - 2;
      rect(ctx, x, 1, pw, H - 2, C.wood4);
      rect(ctx, x, 1, pw, 5, C.brass1);
      rect(ctx, x + 2, 2, pw - 4, 1, C.brass3);
      rect(ctx, x, H - 6, pw, 5, C.wood2);
      // seat backs, and heads above some of them
      for (const sx of [x + 3, x + 12]) {
        rect(ctx, sx, H - 9, 6, 8, C.red1);
        if (r() < 0.55) {
          const coat = pick(r, [C.ink3, C.blue0, C.wood1, C.green1]);
          rect(ctx, sx + 1, H - 14, 4, 4, pick(r, [C.wood1, C.ink1, C.grey2]));
          rect(ctx, sx + 1, H - 12, 3, 3, C.wood6);
          rect(ctx, sx, H - 9, 6, 6, coat);
        }
      }
      // the sky slides across the glass
      for (let d = 0; d < 9; d++) rect(ctx, x + pw - 3 - d, 4 + d, 2, 1, C.blue2);
      rect(ctx, x, 6, pw, 1, C.ink3);
    }
  });
}

/** The roof from above: ribs, hatches, a season's soot. */
export function busRoof(w: number, seed: number) {
  return surface(`ur-bus-roof-${w}-${seed}`, w, 2.1, false, (ctx, W, H) => {
    paintTexels(ctx, W, H, (x, y) => {
      if (x % 23 === 0) return C.grey3;
      const soot = noise(x / 20, y / 8, seed) + (Math.abs(y - H / 2) / H) * 0.3;
      return soot > 0.74 ? C.grey4 : soot > 0.56 ? C.grey5 : C.grey6;
    });
    for (let x = 16; x < W - 16; x += 46) {
      rect(ctx, x, H / 2 - 7, 14, 13, C.grey2);
      rect(ctx, x + 1, H / 2 - 6, 12, 10, C.grey5);
      rect(ctx, x + 1, H / 2 + 4, 12, 1, C.ink4);
    }
  });
}

/** A room with the lamp already on behind the curtain. Unlit. */
export function litWindow(seed: number, w = 1.1, h = 1.1) {
  return surface(`ur-lit-${seed}-${w}-${h}`, w, h, false, (ctx, W, H) => {
    const r = rng(seed);
    rect(ctx, 0, 0, W, H, C.brass1);
    rect(ctx, 0, 0, W, Math.floor(H * 0.55), C.brass2);
    rect(ctx, Math.floor(W * 0.3), 3, Math.floor(W * 0.4), 4, C.brass3);
    const side = 3 + Math.floor(r() * 4);
    rect(ctx, 0, 0, side, H, C.wood5);
    rect(ctx, W - side, 0, side, H, C.wood5);
    if (seed % 3 === 0) {
      rect(ctx, W / 2 - 1, H - 9, 4, 4, C.wood1);
      rect(ctx, W / 2 - 3, H - 5, 8, 5, C.wood1);
    } else rect(ctx, side + 1, H - 5, 4, 5, C.green2);
    rect(ctx, Math.floor(W / 2), 0, 1, H, C.grey4);
  });
}
