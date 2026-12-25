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

/**
 * A prefabricated front, `bays` wide and `floors` high above its ground floor.
 * Bays are 2.4u and storeys 2.2u unless said; the panel joints show as darker lines.
 */
export function panelTexture(
  key: string,
  bays: number,
  floors: number,
  wall: string,
  joint: string,
  seed: number,
  storey = 2.2,
) {
  return surface(`ur-panel-${key}-${bays}-${floors}-${seed}`, bays * 2.4, floors * storey, false, (ctx, W, H) => {
    const r = rng(seed);
    rect(ctx, 0, 0, W, H, wall);
    const bw = W / bays;
    const fh = H / floors;
    for (let f = 0; f < floors; f++) {
      const y = Math.round(f * fh);
      rect(ctx, 0, y, W, 1, joint);
      for (let b = 0; b < bays; b++) {
        const x = Math.round(b * bw);
        rect(ctx, x, y, 1, Math.ceil(fh), joint);
        flatWindow(ctx, x + 10, y + 9, Math.round(bw) - 20, Math.round(fh) - 17, r);
      }
      // damp streaks under the joints
      for (let i = 0; i < bays; i++) rect(ctx, Math.floor(r() * W), y + 1, 1, 2 + Math.floor(r() * 7), joint);
    }
  });
}

/** The ground floor: cellar windows, a plinth, garage-grey render. */
export function plinthTexture(w: number, h: number, seed: number) {
  return surface(`ur-plinth-${w}x${h}-${seed}`, w, h, false, (ctx, W, H) => {
    const r = rng(seed);
    rect(ctx, 0, 0, W, H, C.grey3);
    for (let i = 0; i < (W * H) / 40; i++)
      rect(ctx, Math.floor(r() * W), Math.floor(r() * H), 1, 1, r() < 0.5 ? C.grey2 : C.grey4);
    rect(ctx, 0, H - 8, W, 8, C.grey2);
    for (let x = 12; x < W - 14; x += 38) {
      rect(ctx, x, 14, 16, 12, C.grey6);
      rect(ctx, x + 1, 15, 14, 10, C.blue1);
      rect(ctx, x + 8, 15, 1, 10, C.grey6);
      rect(ctx, x + 2, H - 6, 10, 4, C.ink3);
    }
  });
}

/** A gable end laid with the estate's coloured tiling: hexagons in rows. */
export function gableTexture(w: number, h: number) {
  return surface(`ur-gable-${w}x${h}`, w, h, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey5);
    const r = rng(29);
    for (let row = 0; row * 9 < H; row++) {
      for (let col = 0; col * 12 < W + 12; col++) {
        const x = col * 12 - (row % 2) * 6;
        const y = row * 9;
        const band = (col + Math.floor(row / 2)) % 6;
        const tone = band < 2 ? (r() < 0.6 ? C.red4 : C.red5) : band === 2 ? C.dusk1 : r() < 0.5 ? C.grey5 : C.grey6;
        rect(ctx, x + 3, y, 5, 1, tone);
        rect(ctx, x + 1, y + 1, 9, 2, tone);
        rect(ctx, x, y + 3, 11, 3, tone);
        rect(ctx, x + 1, y + 6, 9, 1, tone);
        rect(ctx, x + 3, y + 7, 5, 1, tone);
      }
    }
    for (let y = 0; y < H; y += 35) rect(ctx, 0, y, W, 1, C.grey3);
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

/** A two-colour stencil on the transformer house: the old articulated bus. */
export function stencilTexture() {
  return surface("ur-stencil", 5.6, 2.8, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey5);
    const r = rng(2009);
    for (let i = 0; i < 160; i++) rect(ctx, Math.floor(r() * W), Math.floor(r() * H), 2, 1, C.grey4);
    const x = Math.floor(W / 2) - 33;
    const y = 4;
    rect(ctx, x, y, 40, 15, "#c4793f");
    rect(ctx, x + 45, y, 22, 15, "#c4793f");
    rect(ctx, x + 40, y + 2, 5, 12, C.ink1);
    for (const wx of [3, 12, 21, 30, 48, 57]) rect(ctx, x + wx, y + 3, 7, 6, C.ink1);
    rect(ctx, x, y + 11, 40, 1, C.ink1);
    rect(ctx, x + 45, y + 11, 22, 1, C.ink1);
    for (const wx of [5, 31, 53]) {
      rect(ctx, x + wx, y + 14, 8, 5, C.ink1);
      rect(ctx, x + wx + 3, y + 16, 2, 2, C.grey5);
    }
    // letters doubled, and trebled in height: the wall stands upright and the
    // camera looks down it, which all but halves what is painted there
    const label = "URÁNVÁROS";
    ctx.scale(2, 3);
    drawSignText(ctx, label, Math.floor((W / 2 - signTextWidth(label)) / 2), 10, C.ink1);
  });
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
        horizon - 72,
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

export const GROUND = { x0: -24, x1: 24, z0: -30, z1: 3 } as const;
/** The kerbs of the main road, and the back of the far pavement. */
const NEAR = 0.3;
const FAR = -4.55;
const YARD = -6.65;

/** Meltwater frozen again in the gutter and the hollows of the yard. */
const ICE: readonly (readonly [number, number, number, number])[] = [
  [7.4, -0.15, 1.9, 0.22],
  [-4.6, 0.02, 1.5, 0.2],
  [-10.6, -4.2, 1.8, 0.26],
  [6.9, -4.25, 1.4, 0.24],
  [1.7, -7.0, 0.9, 0.35],
  [10.9, 1.9, 1.2, 0.4],
  [-1.4, -8.8, 0.8, 0.4],
  [13.4, -7.6, 1.0, 0.5],
  [-0.2, 2.2, 0.9, 0.3],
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
    const road = [C.ink4, C.grey0, C.ink5, C.grey1, C.grey1, C.grey2];
    const yard = [C.grey0, C.grey1, C.grey2, C.grey2, C.grey3, C.grey3, C.grey4];
    // paths nobody planned: [x, z] to [x, z]
    const paths = [
      [1.8, YARD, 3.0, -11],
      [-4, YARD, 1.8, -10],
      [10.5, YARD, 6.6, -11.2],
      [14.5, -9, 6, -9.8],
    ] as const;
    // where the slabs were lifted for a pipe, and asphalt put back: [x, z, w, d]
    const patches = [
      [-0.6, 1.5, 2.2, 1.3],
      [12.4, 1.2, 3.1, 0.9],
      [-9.4, 2.2, 1.6, 1.1],
      [-1.9, -5.7, 1.6, 1.4],
      [8.6, -5.4, 2.7, 0.9],
    ] as const;
    paintTexels(ctx, W, H, (px, py) => {
      const x = x0 + (px + 0.5) / 16;
      const z = z0 + (py + 0.5) / 16;
      const damp = noise(x * 0.38, z * 0.7, 111);
      const grain = hash(px, py, 15);
      const speck = grain < 0.08 ? -0.15 : grain > 0.93 ? 0.13 : 0;
      const walk = z > NEAR || (z < FAR && z > YARD);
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
        if (x > 0.2 && x < 3.4 && z < 0.06 && (z + 4.6) % 0.75 < 0.42 && rubbed > 0.27)
          return rubbed < 0.36 ? C.grey2 : grain < 0.1 ? C.grey4 : C.grey5;
        if ((x < -0.8 || x > 4) && Math.abs(z + 2.1) < 0.06 && ((x % 2.4) + 2.4) % 2.4 < 1.2 && rubbed > 0.34)
          return C.grey4;
        const lane = Math.max(...[-3.9, -2.75, -1.45, -0.35].map((at) => Math.max(0, 1 - Math.abs(z - at) / 0.3)));
        const cut = noise(x * 0.24, z * 0.9 + 9, 151) > 0.66;
        if (damp > 0.5 && Math.abs(noise(x * 0.5, z * 0.8, 161) - 0.5) < 0.008) return C.ink4;
        return step(road, 0.42 + (damp - 0.5) * 0.7 - lane * 0.12 + (cut ? 0.2 : 0) + speck);
      }
      let trod = 0;
      for (const [ax, az, bx, bz] of paths) {
        const t = Math.max(
          0,
          Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)),
        );
        trod = Math.max(trod, 1 - Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) / 0.9);
      }
      const old = noise(x * 0.55, z * 0.8, 171);
      if (old > 0.74 - (z < -10 ? 0.08 : 0)) return grain < 0.25 ? C.grey4 : C.grey5;
      return step(yard, 0.36 + (damp - 0.5) * 0.85 + trod * 0.3 + speck * 1.2);
    });
    for (const [x, z] of [
      [-7.8, -0.05],
      [5.6, -4.3],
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
    rect(ctx, 0, 27, W, 9, C.blue2);
    rect(ctx, 0, 27, W, 1, C.blue3);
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
