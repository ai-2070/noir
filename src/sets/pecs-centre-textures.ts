/**
 * Painted surfaces of Széchenyi tér: paving, the mosque's stonework, the
 * fronts of the county and town halls and the Nádor, and the painted sky with
 * the Mecsek behind. 16 texels per unit (the sky 8), palette inks only.
 * References in docs/reference/pecs.md.
 */
import { C } from "../engine/palette";
import { line, pick, rect, rng } from "../engine/textures";
import { hash, mecsek, noise, paintTexels, skyBands, step, surface } from "./pecs-centre-parts";
import { drawSignText, signTextWidth } from "./signs";

type Ctx = CanvasRenderingContext2D;

// ---------------------------------------------------------------------------
// Ground
// ---------------------------------------------------------------------------

/** The whole square is painted in one piece, so that no stain or crack repeats. */
export const GROUND = { x0: -24, x1: 24, z0: -30, z1: 3 } as const;

/** How far a point stands in front of the county hall (west) or the town hall (east). */
const offWest = (x: number, z: number) => (x + 15.6) * 0.795 + (z + 4.6) * 0.606;
const offEast = (x: number, z: number) => (16.3 - x) * 0.795 + (z + 2.8) * 0.606;
const inGarden = (x: number, z: number) => Math.abs(x) < 8.6 && z > -7.6 && z < 1.0 && Math.abs(x) - 7.4 < 1 - z;

/** Crazy paving: which stone a point lies on, and how near it is to a joint. */
function stoneAt(x: number, y: number, seed: number) {
  let a = 9;
  let b = 9;
  let id = 0;
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  for (let j = cy - 1; j <= cy + 1; j++)
    for (let i = cx - 1; i <= cx + 1; i++) {
      const d = Math.hypot(i + 0.15 + hash(i, j, seed) * 0.7 - x, j + 0.15 + hash(i, j, seed + 1) * 0.7 - y);
      if (d < a) {
        b = a;
        a = d;
        id = hash(i, j, seed + 2);
      } else if (d < b) b = d;
    }
  return { id, joint: b - a };
}

/** Where the night's rain still stands: centre and half-axes, in units. */
const PUDDLES: readonly (readonly [number, number, number, number])[] = [
  [-10.3, -7.6, 1.5, 0.7],
  [-9.6, 2.5, 1.2, 0.45],
  [-12.6, -2.2, 0.8, 0.9],
  [3.9, 2.1, 2.3, 0.55],
  [10.3, 1.2, 1.3, 0.8],
  [12.9, 2.2, 1.1, 0.5],
  [15.4, 0.7, 0.9, 0.6],
  [12.3, -7.4, 1.3, 0.6],
  [-1.6, -8.9, 1.7, 0.55],
  [6.6, -8.4, 1.0, 0.6],
  [-0.4, -5.4, 1.2, 0.5],
  [1.0, -2.6, 1.1, 0.6],
  [-17.5, 1.6, 1.4, 0.5],
];

/** Above 0 inside a puddle, growing to 1 at its middle. */
function pool(x: number, z: number) {
  const wx = x + (noise(x * 1.1, z * 1.6, 91) - 0.5) * 1.6 + (noise(x * 3.1, z * 5, 93) - 0.5) * 0.7;
  const wz = z + (noise(x * 1.3, z * 1.4, 92) - 0.5) * 0.9 + (noise(x * 3.3, z * 4, 94) - 0.5) * 0.4;
  let deep = 0;
  for (const [px, pz, rx, rz] of PUDDLES) deep = Math.max(deep, 1 - Math.hypot((wx - px) / rx, (wz - pz) / rz));
  return deep;
}

/**
 * April 2006, the morning's wet not yet off it: patched asphalt with its
 * wheel tracks drying, slabs under the houses, crazy paving in the garden.
 */
export function wetSquareTexture() {
  const { x0, x1, z0, z1 } = GROUND;
  return surface("pc-ground-2006", x1 - x0, z1 - z0, false, (ctx, W, H) => {
    const road = [C.grey0, C.grey1, C.grey1, C.grey2, C.grey2, C.grey3];
    const slab = [C.grey1, C.grey2, C.grey2, C.grey3, C.grey3, C.grey4];
    const crazy = [C.grey1, C.grey2, C.grey3, C.grey3, C.grey4, C.grey4];
    // [x, z, w, d]: trenches dug and filled again
    const patches = [
      [-3.6, 1.7, 2.6, 0.9],
      [6.8, 1.5, 1.7, 1.2],
      [-9.0, -5.6, 1.1, 2.4],
      [9.6, -9.3, 2.6, 1.0],
      [2.2, -9.6, 1.5, 0.8],
    ] as const;
    paintTexels(ctx, W, H, (px, py) => {
      const x = x0 + (px + 0.5) / 16;
      const z = z0 + (py + 0.5) / 16;
      const damp = noise(x * 0.42, z * 0.62, 11);
      const grain = hash(px, py, 5);
      const near = pool(x, z);
      const wet = near > -0.25 ? 0.24 : 0;
      // round the puddles a film of water that catches a thread of sky
      if (wet && near > -0.1 && hash(px >> 2, py, 6) < 0.04) return C.blue1;
      if (inGarden(x, z)) {
        const s = stoneAt(x * 1.15, z * 1.5, 31);
        if (s.joint < 0.09) return grain < 0.12 ? C.green2 : C.ink5;
        const edge = s.joint < 0.17 ? -0.12 : 0;
        return step(crazy, 0.24 + s.id * 0.44 + (damp - 0.5) * 0.62 - wet + edge + (grain < 0.07 ? -0.17 : 0));
      }
      const west = offWest(x, z);
      const east = offEast(x, z);
      if (Math.min(west, east) < 2.4) {
        const off = west < east ? west : east;
        const along = west < east ? (z + 4.6) * 0.795 - (x + 15.6) * 0.606 : (z + 2.8) * 0.795 - (16.3 - x) * 0.606;
        if (off > 2.2) return grain < 0.2 ? C.grey2 : C.grey3;
        const row = Math.floor(off / 0.55);
        const u = along / 1.05 + (row % 2) * 0.5;
        if (off / 0.55 - row < 0.11 || u - Math.floor(u) < 0.06) return C.ink3;
        return step(slab, 0.3 + hash(Math.floor(u), row, 7) * 0.4 + (damp - 0.5) * 0.6 - wet);
      }
      for (const [cx, cz, w, d] of patches) {
        const dx = Math.abs(x - cx) - w / 2;
        const dz = Math.abs(z - cz) - d / 2;
        if (dx < 0 && dz < 0)
          return dx > -0.07 || dz > -0.07 ? C.ink4 : grain < 0.1 ? C.ink4 : grain > 0.93 ? C.grey1 : C.grey0;
      }
      // two rows of setts along the garden, where the gutter runs
      if (inGarden(x * 0.93, (z + 3.3) * 0.93 - 3.3))
        return px % 4 === 0 || py % 4 === 0 ? C.ink5 : step(slab, 0.2 + hash(px >> 2, py >> 2, 8) * 0.45 - wet);
      // the worn crossing into the garden
      if (Math.abs(x) < 2.75 && z > 1.35 && ((x + 40) / 0.95) % 1 < 0.5 && noise(x * 3, z * 3, 21) > 0.4)
        return grain < 0.25 ? C.grey1 : C.grey3;
      // wheel tracks, where the traffic has begun to dry the road
      const lane = (d: number) => Math.max(0, 1 - Math.abs(Math.abs(d) - 0.75) / 0.42);
      const track = Math.max(
        z > 1 ? lane(z - 2) : 0,
        z < -7.6 ? lane(z + 9.6) : 0,
        Math.abs(x) > 8.8 && z < 1 ? lane(Math.abs(x) - 10.4) : 0,
      );
      const crack = Math.abs(noise(x * 0.8, z * 0.8, 61) - 0.5) < 0.008;
      if (crack) return C.ink4;
      return step(
        road,
        0.34 + (damp - 0.5) * 0.75 + track * 0.16 - wet + (grain < 0.08 ? -0.17 : grain > 0.95 ? 0.17 : 0),
      );
    });
    // iron covers and drains
    for (const [x, z, round] of [
      [-6.6, 1.9, 1],
      [8.0, 2.4, 0],
      [-0.6, -9.9, 1],
      [-9.0, -1.6, 0],
      [9.2, -4.4, 0],
    ] as const) {
      const px = Math.round((x - x0) * 16);
      const py = Math.round((z - z0) * 16);
      rect(ctx, px - 6, py - 5, 13, 11, C.ink2);
      if (round) for (const cx of [px - 6, px + 6]) for (const cy of [py - 5, py + 5]) rect(ctx, cx, cy, 1, 1, C.ink4);
      for (let i = 0; i < 4; i++) rect(ctx, px - 4, py - 3 + i * 2, 9, 1, i % 2 ? C.grey1 : C.grey0);
    }
  });
}

/**
 * What the standing water shows from the play camera: the sky, and upside down
 * the pale fronts, the dome and the column. A clear texture laid over the
 * ground, kept out of the light so that it shines in the shade.
 */
export function mirrorTexture() {
  const { x0, x1, z0, z1 } = GROUND;
  /** A ray off the water climbs this much for each unit it runs north. */
  const climb = 1.48;
  // [x0, x1, z, bottom, top, light ink, dark ink]
  const things: readonly (readonly [number, number, number, number, number, string, string])[] = [
    [-7.4, -6.4, -7.0, 2, 4, C.green2, C.green1],
    [3.3, 3.9, -4.3, 2.2, 6.8, C.grey5, C.grey3],
    [2.7, 4.5, -4.3, 0, 2.3, C.grey4, C.grey2],
    [5.4, 7.6, -2.0, 0, 2.9, C.green2, C.green0],
    [8.0, 9.4, -6.0, 1.6, 5.6, C.green2, C.green0],
    [-9.7, -8.7, -7.6, 3.9, 4.7, C.grey6, C.grey5],
    [-9.4, -9.0, -7.6, 0, 3.9, C.ink2, C.ink2],
    [8.4, 9.4, 1.55, 3.9, 4.7, C.grey6, C.grey5],
    [-3.7, 3.7, -15.6, 6.0, 8.6, C.green4, C.green3],
    [-5.7, 5.7, -12.3, 1.1, 5.1, C.grey4, C.wood5],
    [-9.5, 9.5, -11.6, 0, 1.1, C.grey5, C.grey4],
  ];
  return surface("pc-mirror-2006", x1 - x0, z1 - z0, false, (ctx, W, H) => {
    paintTexels(ctx, W, H, (px, py) => {
      const x = x0 + (px + 0.5) / 16;
      const z = z0 + (py + 0.5) / 16;
      const deep = pool(x, z);
      if (deep <= 0.12) return null;
      if (deep < 0.17) return C.ink4;
      // ripples shift whole rows of the picture by a texel or two
      const rx = x + (hash(0, py, 71) < 0.3 ? 0.12 : 0);
      for (const [a, b, tz, low, top, light, dark] of things) {
        const y = (z - tz) * climb;
        if (tz < z && rx > a && rx < b && y >= low && y < top)
          return noise(rx * 2.2, y * 1.7, 72) > 0.42 ? light : dark;
      }
      const cloud = noise(rx * 0.5, z * 0.9, 73);
      if (deep > 0.45 && hash(px >> 3, py, 74) < 0.04) return C.blue4;
      return cloud > 0.66 ? C.blue3 : cloud > 0.46 ? C.blue2 : cloud > 0.36 ? C.blue1 : C.blue0;
    });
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

/** The front that faces the square: 9.4u wide, 4u tall. */
export function mosqueFrontTexture(night: boolean) {
  return surface(`pc-mosque-${night}`, 9.4, 4, false, (ctx, W, H) => {
    ashlar(ctx, 0, 0, W, H, 1543);
    rect(ctx, 0, 0, W, 2, C.grey5);
    rect(ctx, 0, 2, W, 1, C.grey2);
    const mid = Math.floor(W / 2);
    // one window above a row of four, the middle two of them doors
    ottomanWindow(ctx, mid, 3, false, night);
    const xs = [mid - 52, mid - 19, mid + 19, mid + 52];
    for (const [i, x] of xs.entries()) ottomanWindow(ctx, x, 31, i === 1 || i === 2, night);
    rect(ctx, 0, H - 2, W, 2, C.grey2);
  });
}

/** The octagonal drum: one face, with its small arched window; wraps eight times. */
export function drumTexture(night: boolean) {
  const tex = surface(`pc-drum-${night}`, 3.3, 0.9, true, (ctx, W, H) => {
    ashlar(ctx, 0, 0, W, H, 1590);
    rect(ctx, 0, 0, W, 2, C.grey5);
    rect(ctx, 0, 0, 1, H, C.grey2);
    const cx = Math.floor(W / 2);
    for (const [dy, half] of [1, 2, 3, 4].entries())
      rect(ctx, cx - half, 2 + dy, half * 2, 1, night ? C.brass1 : C.ink4);
    rect(ctx, cx - 4, 6, 8, 7, night ? C.brass2 : C.ink4);
    for (let y = 8; y < 13; y += 3) rect(ctx, cx - 4, y, 8, 1, C.grey5);
    for (let x = cx - 3; x < cx + 4; x += 3) rect(ctx, x, 6, 1, 7, C.grey5);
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
 * The rain going off to the east: a heavy lid of cloud, its torn lower edge
 * lit from the side, and under it a strip of clean evening-yellow sky.
 */
function rainSky(ctx: Ctx, W: number, horizon: number) {
  const lid = [C.ink4, C.ink5, C.blue1, C.blue2, C.grey2, C.grey3];
  const clear = [C.blue3, C.blue4, C.blue5, C.grey6, C.skin1, C.skin1];
  paintTexels(ctx, W, horizon, (x, y) => {
    const t = y / horizon;
    // banks of cloud, stretched along the wind and flatter toward the horizon
    const body = noise(x / 62, (y / 15) * (0.6 + t), 41) * 0.75 + noise(x / 17, y / 5, 43) * 0.25;
    const cover = body - 0.12 + (0.62 - t) * 0.85;
    const stipple = ((x + y) % 2) * 0.03;
    if (cover < 0.4) return step(clear, (t - 0.42) * 1.75 + stipple);
    if (cover < 0.46 + stipple) return t > 0.5 ? C.skin0 : C.grey5;
    if (cover < 0.52 + stipple) return t > 0.5 ? C.grey4 : C.grey3;
    return step(lid, 0.98 - (cover - 0.5) * 1.25 + (noise(x / 23, y / 6, 47) - 0.5) * 0.5 + stipple);
  });
}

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
      if (night) skyBands(ctx, W, horizon, [C.ink2, C.ink3, C.blue0, C.blue0, C.blue1, C.ink5, C.dusk0]);
      else rainSky(ctx, W, horizon);
      rect(ctx, 0, horizon, W, H - horizon, night ? C.ink2 : C.grey3);
      if (night)
        for (let i = 0; i < 90; i++)
          rect(ctx, Math.floor(r() * W), Math.floor(r() * horizon * 0.5), 1, 1, r() < 0.2 ? C.blue5 : C.blue3);
      mecsek(
        ctx,
        W,
        H,
        horizon - 42,
        Math.floor(W * 0.34),
        night
          ? { far: C.ink3, near: C.ink2, houses: [C.ink4, C.blue0], lights: true }
          : { far: C.blue1, near: C.green2, houses: [C.grey3, C.grey4, C.red3, C.wood5], lights: false },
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
          night ? pick(r, [C.ink3, C.ink4]) : pick(r, [C.grey3, C.wood5, C.grey2, C.grey4]),
        );
        rect(ctx, x - 1, top - 4, w + 2, 4, night ? C.ink4 : pick(r, [C.red2, C.red3, C.wood3]));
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
