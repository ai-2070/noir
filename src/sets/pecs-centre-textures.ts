/**
 * Painted surfaces of Széchenyi tér: paving, the mosque's stonework, the
 * fronts round the square, and the painted sky with the Mecsek behind.
 * 16 texels per unit (the sky 8), palette inks only. The plan the ground is
 * painted from is here too, since the set and its texture must agree on it.
 * References in docs/reference/pecs.md, "Reference pass: the squares".
 */
import { C } from "../engine/palette";
import { line, pick, rect, rng } from "../engine/textures";
import { hash, mecsek, noise, paintTexels, skyBands, step, surface } from "./pecs-centre-parts";
import { drawSignText, signTextWidth } from "./signs";

type Ctx = CanvasRenderingContext2D;

// ---------------------------------------------------------------------------
// Plan
// ---------------------------------------------------------------------------

/** The whole square is painted in one piece, so that no stain or crack repeats. */
export const GROUND = { x0: -24, x1: 24, z0: -38, z1: 3 } as const;

/** The square climbs to the north: the car park under the mosque lies one unit higher. */
export const RISE = { foot: -10.4, head: -13.4, h: 1 } as const;
export const climb = (z: number) => Math.min(1, Math.max(0, (RISE.foot - z) / (RISE.foot - RISE.head))) * RISE.h;

/** A front turned `yaw` about its middle: its frame, and how far a point stands before it. */
export interface Front {
  x: number;
  z: number;
  yaw: number;
  w: number;
}
export const COUNTY: Front = { x: -14.6, z: -11.4, yaw: 1.0, w: 10.5 };
export const TOWN: Front = { x: 16.2, z: -6.6, yaw: -1.0, w: 10.5 };
/** Along the front, and out from it. */
export function before(f: Front, x: number, z: number): [number, number] {
  const c = Math.cos(f.yaw);
  const s = Math.sin(f.yaw);
  return [(x - f.x) * c - (z - f.z) * s, (x - f.x) * s + (z - f.z) * c];
}

/** The garden's south wall follows a flat curve and turns north at both ends. */
export const GARDEN = { half: 6.6, south: -4.2, north: -10.3 } as const;
const inGarden = (x: number, z: number) => {
  const a = Math.abs(x);
  return a < GARDEN.half && z > GARDEN.north && z < GARDEN.south - Math.max(0, a - 5.4) * 0.9;
};

// ---------------------------------------------------------------------------
// Ground
// ---------------------------------------------------------------------------

/** Rough flags in courses: which stone a point lies on, and how near it is to a joint. */
function flagAt(x: number, z: number, seed: number) {
  const row = Math.floor(z / 0.62);
  const f = z / 0.62 - row;
  // three widths of stone, the joints staggered from course to course
  const u = x / (0.8 + hash(row, 3, seed) * 0.45) + hash(row, 1, seed) * 7;
  const col = Math.floor(u);
  const g = u - col;
  return { id: hash(col, row, seed + 2), joint: Math.min(f, 1 - f, (g < 0.5 ? g : 1 - g) * 1.4) };
}

/** Where the night's rain still stands: centre and half-axes, in units. */
const PUDDLES: readonly (readonly [number, number, number, number])[] = [
  [-9.6, -4.6, 1.2, 0.8],
  [-1.0, 2.5, 1.9, 0.45],
  [4.8, 1.0, 1.7, 0.5],
  [6.9, -3.1, 1.1, 0.42],
  [10.2, -7.0, 1.0, 1.0],
  [-9.7, -9.6, 1.0, 0.7],
  [-3.4, -7.0, 0.9, 0.4],
  [3.2, -9.4, 1.0, 0.4],
  [0.3, -15.0, 0.8, 0.6],
  [-9.4, -15.4, 1.2, 0.6],
  [9.2, -14.6, 0.9, 0.7],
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
 * wheel tracks drying, slabs under the houses, rough flags in the garden, and
 * at the left the cream limestone that leads off to Jókai tér.
 */
export function wetSquareTexture() {
  const { x0, x1, z0, z1 } = GROUND;
  return surface("pc-ground-2006", x1 - x0, z1 - z0, false, (ctx, W, H) => {
    const road = [C.grey0, C.grey1, C.grey1, C.grey2, C.grey2, C.grey3];
    const slab = [C.grey1, C.grey2, C.grey2, C.grey3, C.grey3, C.grey4];
    const flags = [C.grey1, C.grey2, C.grey3, C.grey3, C.grey4, C.grey4, C.skin0];
    const cream = [C.grey3, C.grey4, C.grey4, C.grey5, C.skin0, C.grey5, C.grey6];
    // [x, z, w, d]: trenches dug and filled again
    const patches = [
      [2.4, 1.9, 2.6, 0.9],
      [-9.6, -7.0, 1.1, 2.4],
      [9.9, -10.2, 1.3, 1.6],
      [-4.0, 0.2, 1.7, 0.8],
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
        const s = flagAt(x, z, 31);
        if (s.joint < 0.07) return grain < 0.16 ? C.green2 : C.ink5;
        return step(flags, 0.26 + s.id * 0.4 + (damp - 0.5) * 0.6 - wet + (grain < 0.07 ? -0.15 : 0));
      }
      // Jókai tér's limestone, a grid of setts round every bay
      if (x < -8.4 && z > -1.9) {
        const ix = Math.floor((x + 40) * 16) % 44;
        const iz = Math.floor((z + 40) * 16) % 44;
        if (ix < 5 || iz < 5)
          return px % 2 && py % 2 ? C.ink5 : step(slab, 0.3 + hash(px >> 1, py >> 1, 9) * 0.4 - wet);
        const row = Math.floor((iz - 5) / 10);
        const u = Math.floor((ix + row * 6) / 15);
        if ((iz - 5) % 10 === 0 || (ix + row * 6) % 15 === 0) return C.grey1;
        return step(
          cream,
          0.34 +
            hash(u + Math.floor(x / 2.75), row + py, 12) * 0.05 +
            hash(u, row, 14) * 0.3 +
            (damp - 0.5) * 0.7 -
            wet,
        );
      }
      // the church's forecourt, at the right in front
      if (x > 8.4 && z > -2.1) {
        const s = flagAt(z * 1.2, x, 57);
        return s.joint < 0.06 ? C.ink4 : step(slab, 0.36 + s.id * 0.34 + (damp - 0.5) * 0.6 - wet);
      }
      // pavements: under the county and town halls, and along the house on the left
      const [aw, ow] = before(COUNTY, x, z);
      const [ae, oe] = before(TOWN, x, z);
      const house = z < -1.9 && z > -6 && x < -7.9 ? Math.max(0, x + 9.6) : 99;
      const off = z > -13.4 ? Math.min(ow, oe, house) : 99;
      if (off < 2.0) {
        const along = off === ow ? aw : off === oe ? ae : z;
        if (off > 1.84) return grain < 0.2 ? C.grey2 : C.grey4;
        const row = Math.floor(off / 0.55);
        const u = along / 1.05 + (row % 2) * 0.5;
        if (off / 0.55 - row < 0.11 || u - Math.floor(u) < 0.06) return C.ink3;
        return step(slab, 0.34 + hash(Math.floor(u), row, 7) * 0.4 + (damp - 0.5) * 0.6 - wet);
      }
      for (const [cx, cz, w, d] of patches) {
        const dx = Math.abs(x - cx) - w / 2;
        const dz = Math.abs(z - cz) - d / 2;
        if (dx < 0 && dz < 0)
          return dx > -0.07 || dz > -0.07 ? C.ink4 : grain < 0.1 ? C.ink4 : grain > 0.93 ? C.grey1 : C.grey0;
      }
      // the crossing to the garden's steps, worn
      if (Math.abs(x) < 1.5 && z > -3.9 && z < 0.4 && ((z + 40) / 0.86) % 1 < 0.5 && noise(x * 3, z * 3, 21) > 0.36)
        return grain < 0.25 ? C.grey2 : C.grey4;
      // the bays of the car park under the mosque
      if (z < -13.5 && z > -17.4 && Math.abs(x) > 1.2 && Math.abs(x) < 8 && (x + 45.35) % 2.3 < 0.12)
        return grain < 0.3 ? C.grey2 : C.grey4;
      // wheel tracks, where the traffic has begun to dry the road
      const lane = (d: number) => Math.max(0, 1 - Math.abs(Math.abs(d) - 0.75) / 0.42);
      const track = Math.max(
        z > -3.8 ? lane(z + 1.4) : 0,
        Math.abs(x) > 6.8 && z < -2 ? lane(Math.abs(x) - 9) : 0,
        z > -4 ? lane(x - 4.6) * 0.8 : 0,
      );
      if (Math.abs(noise(x * 0.8, z * 0.8, 61) - 0.5) < 0.008) return C.ink4;
      return step(
        road,
        0.34 + (damp - 0.5) * 0.75 + track * 0.16 - wet + (grain < 0.08 ? -0.17 : grain > 0.95 ? 0.17 : 0),
      );
    });
    // iron covers and drains
    for (const [x, z, round] of [
      [1.6, -0.4, 1],
      [6.4, 2.2, 0],
      [-8.6, -6.2, 0],
      [9.0, -8.8, 1],
      [3.4, -3.9, 0],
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
  const climbs = 1.48;
  // [x0, x1, z, bottom, top, light ink, dark ink]
  const things: readonly (readonly [number, number, number, number, number, string, string])[] = [
    [0.1, 0.9, -8.2, 3.6, 7.8, C.grey5, C.grey3],
    [-0.7, 1.7, -8.2, 0, 3.6, C.grey4, C.grey2],
    [4.1, 5.7, -6.6, 2.2, 6.8, C.green2, C.green0],
    [3.9, 5.9, -6.6, 0, 2.2, C.grey4, C.grey3],
    [-19, -9.6, -2.0, 0, 4.6, C.skin0, C.wood6],
    [-4.5, 2.5, -25, 6.4, 9.8, C.green5, C.green4],
    [-7, 4, -18.4, 1.4, 6.4, C.grey3, C.wood4],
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
        const y = (z - tz) * climbs;
        if (tz < z && rx > a && rx < b && y >= low && y < top)
          return noise(rx * 2.2, y * 1.7, 72) > 0.42 ? light : dark;
      }
      const cloud = noise(rx * 0.5, z * 0.9, 73);
      if (deep > 0.45 && hash(px >> 3, py, 74) < 0.04) return C.blue4;
      return cloud > 0.66 ? C.blue3 : cloud > 0.46 ? C.blue2 : cloud > 0.36 ? C.blue1 : C.blue0;
    });
  });
}

/**
 * The pedestrian square after 2010, a December evening: slabs in long courses,
 * pinkish and grey, one dark drain running up the middle, and snow trodden thin
 * where people walk. In one piece, so the paths lead somewhere.
 */
export function snowSquareTexture() {
  const { x0, x1, z0, z1 } = GROUND;
  /** The ways people have taken over the snow: segments, and how wide. */
  const ways: readonly (readonly [number, number, number, number, number])[] = [
    [-15, 1.0, -3, 0.6, 1.0],
    [-3, 0.6, 5.5, -1.6, 0.9],
    [-3, 0.6, -4.2, -11, 0.8],
    [-4.2, -11, 0, -14.5, 1.1],
    [5.5, -1.6, 9.4, -10, 0.9],
    [9.4, -10, 14, -14.5, 0.9],
    [0.2, -1.2, -9.8, -8.5, 0.6],
  ];
  return surface("pc-ground-2014", x1 - x0, z1 - z0, false, (ctx, W, H) => {
    const stone = [C.grey2, C.grey3, C.grey3, C.skin0, C.grey4, C.grey4];
    const snow = [C.blue4, C.grey5, C.grey6, C.grey6, C.blue5];
    paintTexels(ctx, W, H, (px, py) => {
      const x = x0 + (px + 0.5) / 16;
      const z = z0 + (py + 0.5) / 16;
      let near = 9;
      for (const [ax, az, bx, bz, w] of ways) {
        const dx = bx - ax;
        const dz = bz - az;
        const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
        near = Math.min(near, Math.hypot(x - ax - dx * t, z - az - dz * t) - w);
      }
      const drift = noise(x * 0.7, z * 0.9, 15);
      const grain = hash(px, py, 16);
      // bare where they walk, a scatter of prints beside, whole snow beyond
      const cover = near * 0.55 + (drift - 0.5) * 1.5 + 0.28 + (grain - 0.5) * 0.35;
      const row = Math.floor(z / 0.5);
      const u = x / 1.15 + hash(row, 2, 17) * 5;
      const joint = z / 0.5 - row < 0.13 || u - Math.floor(u) < 0.055;
      if (Math.abs(x - 7.9) < 0.1 && z < -4 && cover < 0.5) return grain < 0.4 ? C.grey1 : C.grey2;
      if (cover < 0.35) return joint ? C.grey1 : step(stone, 0.2 + hash(Math.floor(u), row, 18) * 0.7);
      if (cover < 0.62) return joint ? C.grey3 : grain < 0.5 ? C.grey4 : C.grey5;
      if (joint && grain < 0.45) return C.grey4;
      return step(snow, 0.1 + drift * 0.75 + (grain > 0.96 ? 0.3 : 0));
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
// The mosque: brown rubble and brick, rows of pointed windows under brick arches
// ---------------------------------------------------------------------------

/** Rough coursed stone and brick, brown and grey. */
export function ashlar(ctx: Ctx, x0: number, y0: number, w: number, h: number, seed: number) {
  const r = rng(seed);
  rect(ctx, x0, y0, w, h, C.grey1);
  for (let y = 0; y < h; y += 3) {
    let x = -Math.floor(r() * 6);
    while (x < w) {
      const bw = 3 + Math.floor(r() * 7);
      const tone = pick(r, [C.grey2, C.grey3, C.grey2, C.grey2, C.grey3, C.wood4, C.grey2, C.grey3]);
      rect(ctx, x0 + Math.max(0, x), y0 + y, Math.min(bw - 1, w - Math.max(0, x)), Math.min(2, h - y), tone);
      x += bw;
    }
  }
}

export function ashlarTexture() {
  return surface("pc-ashlar", 4, 4, true, (ctx, W, H) => ashlar(ctx, 0, 0, W, H, 1579));
}

/** A window under a pointed brick arch: pierced tympanum, white stone frame, a dark lattice. */
function ottomanWindow(ctx: Ctx, cx: number, top: number, h: number, door: boolean, lit: boolean) {
  const arch = [1, 3, 5, 6, 7];
  for (const [dy, half] of arch.entries()) {
    rect(ctx, cx - half - 2, top + dy, half * 2 + 4, 1, C.red3);
    rect(ctx, cx - half, top + dy, half * 2, 1, dy % 2 ? C.wood6 : C.wood7);
    for (let x = cx - half + (dy % 2); x < cx + half; x += 2) rect(ctx, x, top + dy, 1, 1, C.wood3);
  }
  rect(ctx, cx - 1, top - 1, 2, 1, C.red3);
  const y = top + arch.length;
  rect(ctx, cx - 7, y, 14, h + 1, C.grey6);
  rect(ctx, cx - 5, y + 1, 10, h - (door ? 0 : 1), lit ? C.brass2 : door ? C.wood1 : C.ink2);
  if (door) {
    rect(ctx, cx, y + 1, 1, h, lit ? C.wood4 : C.ink2);
    for (let yy = y + 4; yy < y + h; yy += 4) rect(ctx, cx - 5, yy, 10, 1, C.wood3);
  } else
    for (let yy = y + 1; yy < y + h; yy++)
      for (let x = cx - 5 + ((yy >> 1) % 2 ? 1 : 0); x < cx + 5; x += 3)
        if (yy % 2) rect(ctx, x, yy, 1, 1, lit ? C.wood5 : C.grey3);
}

export const HALL = { side: 9.4, h: 4.6 } as const;

/** One wall of the hall: a window at the top, four under it, and four at the ground, two of them doors. */
export function mosqueFrontTexture(night: boolean, doors = true) {
  return surface(`pc-mosque-${night}-${doors}`, HALL.side, HALL.h, false, (ctx, W, H) => {
    ashlar(ctx, 0, 0, W, H, doors ? 1543 : 1566);
    rect(ctx, 0, 0, W, 1, C.green4);
    rect(ctx, 0, 1, W, 1, C.ink4);
    const mid = Math.floor(W / 2);
    ottomanWindow(ctx, mid + 3, 5, 9, false, night);
    const xs = [mid - 50, mid - 16, mid + 18, mid + 52];
    for (const x of xs) ottomanWindow(ctx, x, 23, 10, false, night);
    for (const [i, x] of xs.entries())
      ottomanWindow(ctx, x, 45, doors && (i === 1 || i === 2) ? 24 : 15, doors && (i === 1 || i === 2), night);
    rect(ctx, 0, H - 3, W, 1, C.grey4);
    rect(ctx, 0, H - 2, W, 2, C.grey3);
    if (doors) for (const x of [xs[1]!, xs[2]!]) rect(ctx, x - 5, H - 3, 10, 3, night ? C.brass2 : C.wood1);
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

/** An arched opening, `w` wide, its crown at `top`, down to `foot`. */
function arch(ctx: Ctx, x: number, top: number, w: number, foot: number, ink: string) {
  for (let i = 0; i < w; i++) {
    const t = (i + 0.5 - w / 2) / (w / 2);
    const drop = Math.round((1 - Math.sqrt(1 - t * t)) * (w / 2));
    rect(ctx, x + i, top + drop, 1, foot - top - drop, ink);
  }
}

/**
 * The county hall (1897): white, three storeys over a rusticated ground floor,
 * gilded Zsolnay panels between the top windows, a columned middle under a gable.
 */
export function countyTexture(night: boolean) {
  return surface(`pc-county-${night}`, COUNTY.w, 8, false, (ctx, W, H) => {
    const r = rng(1897);
    rect(ctx, 0, 0, W, H, C.grey5);
    const glass = () => (night && r() < 0.35 ? C.brass2 : C.blue0);
    rect(ctx, 0, 0, W, 3, C.grey6);
    rect(ctx, 0, 3, W, 1, C.grey3);
    const mid = [58, 110] as const;
    for (let i = 0; i < 11; i++) {
      const x = 7 + i * 15;
      const middle = x > mid[0] && x < mid[1];
      // top storey, with the ceramic panels in the wings
      sash(ctx, x, 9, 7, 14, C.grey6, glass());
      if (!middle && i !== 3 && i !== 10) {
        rect(ctx, x + 9, 9, 5, 14, C.brass2);
        rect(ctx, x + 10, 10, 3, 12, C.brass1);
        rect(ctx, x + 11, 12, 1, 7, C.green3);
      }
      rect(ctx, x - 1, 24, 9, 1, C.grey3);
      // round-headed windows, then the piano nobile with its rose panels
      arch(ctx, x - 1, 32, 9, 48, C.grey6);
      arch(ctx, x, 33, 7, 47, glass());
      sash(ctx, x, 55, 7, 17, C.grey6, glass());
      if (!middle) rect(ctx, x + 9, 56, 5, 16, C.grey4);
      rect(ctx, x - 1, 73, 9, 1, C.grey3);
    }
    rect(ctx, 0, 27, W, 2, C.grey6);
    rect(ctx, 0, 29, W, 1, C.grey3);
    // giant pilasters and the balcony of the middle bays
    for (let x = mid[0]; x <= mid[1]; x += 13) {
      rect(ctx, x, 30, 3, 47, C.grey6);
      rect(ctx, x + 3, 30, 1, 47, C.grey3);
      rect(ctx, x - 1, 30, 5, 3, C.grey6);
    }
    rect(ctx, mid[0] - 4, 78, mid[1] - mid[0] + 11, 5, C.grey6);
    for (let x = mid[0] - 2; x < mid[1] + 6; x += 3) rect(ctx, x, 79, 1, 3, C.grey3);
    rect(ctx, 0, 84, W, 2, C.grey6);
    // rusticated ground floor on a dark plinth: shop windows, the great door
    for (let y = 88; y < H; y += 5) rect(ctx, 0, y, W, 1, C.grey4);
    for (let i = 0; i < 7; i++) {
      const gate = i === 3;
      const x = 6 + i * 23;
      arch(ctx, x, 92, gate ? 18 : 17, H, C.grey6);
      arch(ctx, x + 1, 93, gate ? 16 : 15, H - (gate ? 0 : 5), gate ? C.wood1 : i < 2 && !night ? C.brass1 : glass());
      if (!gate) rect(ctx, x + 8, 100, 1, H - 105, C.wood2);
    }
    rect(ctx, 0, H - 5, 74, 5, C.red2);
    rect(ctx, 94, H - 5, W - 94, 5, C.red2);
  });
}

/**
 * The town hall (1907): mustard and white. Corner pavilions, a white wall
 * between them, three great arched windows in the middle, all standing on two
 * mustard storeys with shops and the arched door.
 */
export function townHallTexture(night: boolean) {
  return surface(`pc-town-${night}`, TOWN.w, 7.4, false, (ctx, W, H) => {
    const r = rng(1907);
    const gold = C.brass2;
    const white = C.grey6;
    const glass = () => (night && r() < 0.4 ? C.brass3 : C.blue0);
    rect(ctx, 0, 0, W, H, gold);
    rect(ctx, 0, 0, W, 3, white);
    rect(ctx, 0, 3, W, 1, C.brass1);
    const cx = W / 2;
    // the white walls between the pavilions and the middle
    for (const x of [27, cx + 31]) {
      rect(ctx, x, 4, 26, 52, C.grey5);
      for (const wx of [x + 3, x + 15]) {
        sash(ctx, wx, 10, 7, 14, white, glass());
        rect(ctx, wx - 1, 26, 9, 2, C.grey4);
        sash(ctx, wx, 33, 7, 16, white, glass());
        rect(ctx, wx - 1, 30, 9, 1, C.grey4);
      }
      rect(ctx, x, 52, 26, 4, white);
      for (let i = 0; i < 26; i += 3) rect(ctx, x + i, 53, 2, 2, night ? C.green2 : C.red4);
    }
    // pavilions: one tall pair of windows over the other, white at the head
    for (const x of [2, W - 24]) {
      for (const wx of [x + 3, x + 12]) {
        sash(ctx, wx, 11, 7, 14, white, glass());
        sash(ctx, wx, 33, 7, 16, white, glass());
      }
      arch(ctx, x + 3, 5, 16, 9, white);
      rect(ctx, x + 1, 28, 20, 2, white);
      for (const px of [x - 1, x + 21]) rect(ctx, px, 5, 2, 50, C.brass3);
    }
    // the hall's three windows, with tracery
    for (let i = 0; i < 3; i++) {
      const x = cx - 27 + i * 19;
      arch(ctx, x - 1, 9, 17, 50, white);
      arch(ctx, x + 1, 11, 13, 48, night ? C.brass3 : C.blue0);
      rect(ctx, x + 7, 14, 1, 34, white);
      for (const y of [22, 34]) rect(ctx, x + 1, y, 13, 1, white);
      rect(ctx, x + 4, 16, 1, 32, C.grey4);
      rect(ctx, x + 10, 16, 1, 32, C.grey4);
    }
    rect(ctx, 0, 56, W, 3, white);
    rect(ctx, 0, 59, W, 1, C.brass1);
    // first floor over the shops
    for (let i = 0; i < 9; i++) {
      const x = 7 + i * 18;
      sash(ctx, x, 63, 7, 13, white, glass());
      rect(ctx, x + 11, 64, 4, 11, C.brass3);
    }
    rect(ctx, 0, 80, W, 3, white);
    for (let y = 86; y < H; y += 6) rect(ctx, 0, y, W, 1, C.brass1);
    for (let i = 0; i < 8; i++) {
      if (i === 3 || i === 4) continue;
      const x = 5 + i * 21;
      arch(ctx, x, 88, 14, H, white);
      arch(ctx, x + 1, 89, 12, H - 3, night && r() < 0.6 ? C.brass2 : C.wood1);
      rect(ctx, x + 1, 97, 12, 1, white);
    }
    // the door
    arch(ctx, cx - 13, 80, 26, H, white);
    arch(ctx, cx - 10, 83, 20, H, C.wood1);
    rect(ctx, cx, 86, 1, H - 86, C.ink1);
    if (night) for (const x of [cx - 12, cx + 11]) rect(ctx, x, 94, 2, 3, C.light);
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

export const NADOR = { w: 8.4, h: 7.2 } as const;

/** The Nádor (closed for years): red-orange middle with two tiers of loggias, yellow wings. */
export function nadorTexture(night: boolean) {
  return surface(`pc-nador-${night}`, NADOR.w, NADOR.h, false, (ctx, W, H) => {
    const r = rng(1902);
    const trim = C.wood7;
    const body = "#a8603a";
    rect(ctx, 0, 0, W, H, trim);
    const a = 27;
    const b = W - 27;
    rect(ctx, a, 0, b - a, H, body);
    const glass = () => (night && r() < 0.2 ? C.brass2 : C.ink4);
    rect(ctx, 0, 0, W, 3, C.skin0);
    for (const x of [4, 15, W - 22, W - 11]) {
      for (const y of [12, 40]) {
        sash(ctx, x, y, 7, 17, C.skin0, glass());
        rect(ctx, x - 1, y + 20, 9, 1, C.wood5);
      }
      rect(ctx, x - 1, 80, 9, H - 80, C.wood3);
      rect(ctx, x, 82, 7, H - 84, C.ink3);
    }
    for (const y of [11, 39]) {
      for (let i = 0; i < 3; i++) {
        const x = W / 2 - 25 + i * 17;
        arch(ctx, x - 1, y - 1, 18, y + 21, "#dc9a5a");
        arch(ctx, x + 1, y + 1, 14, y + 21, "#6e3a22");
        rect(ctx, x + 5, y + 8, 6, 13, glass());
        rect(ctx, x - 1, y + 17, 18, 1, "#dc9a5a");
        for (let k = 0; k < 16; k += 2) rect(ctx, x + k, y + 18, 1, 3, "#dc9a5a");
      }
      for (const x of [a + 4, b - 11]) sash(ctx, x, y + 2, 7, 17, "#dc9a5a", glass());
    }
    rect(ctx, 0, 34, W, 2, C.skin0);
    rect(ctx, 0, 68, W, 3, C.skin0);
    for (let i = 0; i < 3; i++) arch(ctx, W / 2 - 25 + i * 17, 76, 16, H, i === 1 ? C.wood1 : C.wood2);
    for (const x of [a + 4, b - 12]) rect(ctx, x, 80, 9, H - 82, C.ink3);
  });
}

/** The gable over the Nádor's middle, with its lettering at two texels to the dot. */
export function nadorGableTexture() {
  return surface("pc-nador-gable", 5.2, 1.9, false, (ctx, W, H) => {
    for (let x = 0; x < W; x++) {
      const t = (x + 0.5 - W / 2) / (W / 2);
      const top = Math.round(t * t * 11);
      rect(ctx, x, top, 1, H - top, "#a8603a");
      rect(ctx, x, top, 1, 2, "#dc9a5a");
    }
    ctx.save();
    ctx.scale(3, 3);
    drawSignText(ctx, "NÁDOR", Math.floor((W / 3 - signTextWidth("NÁDOR")) / 2), 4, C.skin1);
    ctx.restore();
  });
}

/**
 * The House of Arts at the mouth of Jókai tér: yellow, two storeys, white
 * surrounds. The ground floor is banded, as on its south side.
 */
export function artsTexture(night: boolean, w: number) {
  return surface(`pc-arts-${night}-${w}`, w, 4.6, false, (ctx, W, H) => {
    const r = rng(1845);
    rect(ctx, 0, 0, W, H, C.skin0);
    rect(ctx, 0, 0, W, 3, C.grey6);
    rect(ctx, 0, 3, W, 1, C.wood6);
    for (let x = 9; x < W - 8; x += 20) {
      rect(ctx, x - 2, 9, 12, 2, C.grey6);
      sash(ctx, x, 12, 8, 17, C.grey6, night && r() < 0.35 ? C.brass2 : C.blue0);
      rect(ctx, x - 2, 31, 12, 1, C.wood6);
    }
    rect(ctx, 0, 35, W, 2, C.grey6);
    rect(ctx, 0, 37, W, H - 37, C.skin1);
    for (let y = 41; y < H; y += 6) rect(ctx, 0, y, W, 1, C.wood6);
    for (let x = 8, i = 0; x < W - 8; x += 20, i++) {
      const door = i % 4 === 2;
      rect(ctx, x - 1, 43, 12, H - 43 - (door ? 0 : 7), C.grey6);
      rect(ctx, x, 44, 10, H - 45 - (door ? 0 : 7), door ? C.wood2 : night && r() < 0.4 ? C.brass2 : C.ink4);
      rect(ctx, x + 5, 44, 1, H - 45 - (door ? 0 : 7), C.grey5);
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

/** Old brown tiles, for the school's long roof. */
export function darkTilesTexture() {
  return surface("pc-tiles-dark", 2, 2, true, (ctx, W, H) => {
    const r = rng(45);
    rect(ctx, 0, 0, W, H, C.red1);
    for (let y = 0; y < H; y += 4)
      for (let x = (y / 4) % 2 ? -2 : 0; x < W; x += 4) {
        rect(ctx, x, y, 3, 3, pick(r, [C.wood3, C.red2, C.wood3, C.wood4]));
        rect(ctx, x, y + 3, 4, 1, C.wood1);
      }
  });
}

/** The pink house on the corner of Király utca, an awning over its shops. */
export function pinkHouseTexture(night: boolean) {
  return surface(`pc-pink-${night}`, 4.4, 5.2, false, (ctx, W, H) => {
    const r = rng(18);
    rect(ctx, 0, 0, W, H, C.dusk1);

    rect(ctx, 0, 0, W, 3, C.grey6);
    for (const y of [11, 33])
      for (let x = 6; x < W - 8; x += 16) {
        sash(ctx, x, y, 8, 15, C.grey6, night && r() < 0.4 ? C.brass2 : C.ink4);
        rect(ctx, x - 2, y + 17, 12, 1, C.grey6);
      }
    rect(ctx, 0, 54, W, 2, C.grey6);
    for (let x = 3; x < W - 10; x += 22) arch(ctx, x, 62, 16, H, night ? C.brass1 : C.wood1);
    for (let x = 0; x < W; x++) rect(ctx, x, 58, 1, 6, x % 4 < 2 ? C.grey6 : C.grey4);
  });
}
