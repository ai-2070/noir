/**
 * What lies flat on Széchenyi tér, and what stands behind it: asphalt, flags,
 * the paving of 2010 under snow, puddles, trodden ways; the Mecsek and the sky.
 * The tiles are large (12 to 24 units), so that no stain is met twice on a walk.
 */
import { C } from "../engine/palette";
import { rect, rng } from "../engine/textures";
import { hash, noise, paintTexels, step, surface } from "./pecs-centre-parts";

/** Smooth noise that closes on itself after `n` lattice cells. */
function ring(x: number, y: number, n: number, seed: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const u = (x - ix) ** 2 * (3 - 2 * (x - ix));
  const v = (y - iy) ** 2 * (3 - 2 * (y - iy));
  const at = (i: number, j: number) => hash(((i % n) + n) % n, ((j % n) + n) % n, seed);
  return (
    (at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - v) + (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * v
  );
}

/** Old asphalt after a wet night: damp in clouds, cracked, dug up and filled again. */
export function asphalt() {
  return surface("pg-asphalt", 24, 24, true, (ctx, W, H) => {
    const ramp = [C.ink4, C.grey0, C.grey0, C.grey1, C.grey1, C.grey2];
    const r = rng(6);
    const patches = Array.from(
      { length: 7 },
      () => [r() * W * 0.8, r() * H * 0.85, 40 + r() * 70, 14 + r() * 40] as const,
    );
    paintTexels(ctx, W, H, (x, y) => {
      const damp = ring(x / 48, y / 24, 8, 1) * 0.65 + ring(x / 12, y / 8, 32, 2) * 0.35;
      const grain = hash(x, y, 3);
      for (const [px, py, w, h] of patches)
        if (x > px && x < px + w && y > py && y < py + h) {
          if (x < px + 2 || y < py + 2 || x > px + w - 2 || y > py + h - 2) return C.ink4;
          return grain < 0.12 ? C.ink4 : grain > 0.92 ? C.grey1 : C.grey0;
        }
      if (Math.abs(ring(x / 24, y / 24, 16, 4) - 0.5) < 0.012) return C.ink4;
      return step(ramp, 0.45 + (damp - 0.5) * 0.9 + (grain < 0.07 ? -0.17 : grain > 0.96 ? 0.17 : 0));
    });
  });
}

/** The garden's floor: rough split flags in courses, grass in the joints. */
export function flags() {
  return surface("pg-flags", 12, 12, true, (ctx, W, H) => {
    const r = rng(31);
    rect(ctx, 0, 0, W, H, C.ink5);
    const tones = [C.grey2, C.grey3, C.grey3, C.grey4, C.grey4, C.skin0, C.grey3];
    for (let y = 0; y < H;) {
      const h = Math.min(H - y, 12 + Math.floor(r() * 5));
      let x = 0;
      while (x < W) {
        const w = Math.min(W - x, 14 + Math.floor(r() * 18));
        const tone = tones[Math.floor(r() * tones.length)]!;
        rect(ctx, x, y, w - 1, h - 1, tone);
        rect(ctx, x, y, w - 1, 1, C.grey4);
        for (let i = 0; i < 6; i++)
          rect(ctx, x + Math.floor(r() * (w - 3)), y + 1 + Math.floor(r() * (h - 3)), 2, 1, C.grey2);
        if (r() < 0.2) rect(ctx, x + w - 2, y, 2, h, C.green2);
        x += w;
      }
      y += h;
    }
  });
}

/** Pavement slabs in brick bond, worn, wet in the joints. */
export function slabs() {
  return surface("pg-slabs", 12, 12, true, (ctx, W, H) => {
    const tones = [C.grey1, C.grey2, C.grey2, C.grey3, C.grey3];
    paintTexels(ctx, W, H, (x, y) => {
      const row = Math.floor(y / 16);
      const u = x + (row % 2) * 12;
      if (y % 16 === 0 || u % 24 === 0) return C.ink4;
      return step(
        tones,
        0.2 +
          hash(Math.floor((u % W) / 24), row, 7) * 0.5 +
          (ring(x / 24, y / 24, 8, 8) - 0.5) * 0.7 +
          (hash(x, y, 9) < 0.06 ? -0.2 : 0),
      );
    });
  });
}

/** Jókai tér's limestone, running out to the edge of this square. */
export function limestone() {
  return surface("pg-limestone", 10, 10, true, (ctx, W, H) => {
    const cream = [C.grey3, C.grey4, C.grey4, C.grey5, C.skin0, C.grey5];
    const sett = [C.grey1, C.grey2, C.grey3];
    paintTexels(ctx, W, H, (x, y) => {
      const [ix, iy] = [x % 80, y % 80];
      if (ix < 9 || iy < 9)
        return x % 3 === 2 || y % 3 === 2 ? C.ink5 : step(sett, hash(Math.floor(x / 3), Math.floor(y / 3), 9));
      const row = Math.floor((iy - 9) / 12);
      const u = ix + row * 9;
      if ((iy - 9) % 12 === 0 || u % 24 === 0) return C.grey2;
      return step(
        cream,
        0.2 +
          hash(Math.floor(u / 24) + Math.floor(x / 80) * 5, row + Math.floor(y / 80) * 7, 10) * 0.6 +
          (hash(x, y, 11) < 0.05 ? -0.2 : 0),
      );
    });
  });
}

/** The paving of 2010: long slabs of pinkish and grey stone. */
export function newPaving() {
  return surface("pg-new", 12, 12, true, (ctx, W, H) => {
    const r = rng(2010);
    const tones = [C.grey3, C.grey3, C.skin0, C.grey4, C.grey2, C.grey4, C.grey3];
    rect(ctx, 0, 0, W, H, C.grey1);
    for (let y = 0; y < H; y += 12)
      for (let x = -Math.floor(r() * 20); x < W;) {
        const w = 20 + Math.floor(r() * 18);
        rect(ctx, x, y, w - 1, 11, tones[Math.floor(r() * tones.length)]!);
        x += w;
      }
  });
}

/** Snow lying: drifted, blue in the hollows, a few prints across it. */
export function snowField() {
  return surface("pg-snow", 24, 24, true, (ctx, W, H) => {
    const ramp = [C.blue3, C.blue4, C.grey5, C.grey6, C.grey6, C.grey6, C.blue5];
    paintTexels(ctx, W, H, (x, y) => {
      const d = ring(x / 32, y / 16, 12, 21) * 0.7 + ring(x / 8, y / 8, 48, 22) * 0.3;
      // the joints of the paving show where it lies thin
      if (d < 0.36 && (y % 12 === 0 || (x + Math.floor(y / 12) * 17) % 29 === 0)) return C.grey3;
      return step(ramp, 0.12 + d * 0.86 + (hash(x, y, 23) > 0.97 ? 0.2 : 0));
    });
  });
}

/** A way trodden through the snow, ragged at the edges; runs along its own x. */
export function trodden() {
  return surface("pg-trodden", 16, 6, true, (ctx, W, H) => {
    const stone = [C.grey2, C.grey3, C.grey3, C.skin0, C.grey4];
    paintTexels(ctx, W, H, (x, y) => {
      const off = Math.abs(y - H / 2) / (H / 2);
      const wob = ring(x / 16, y / 16, 16, 31) * 0.5 + ring(x / 4, y / 4, 64, 32) * 0.3;
      const grain = hash(x, y, 33);
      const cover = off * 1.25 + wob * 0.7 - 0.42 + (grain - 0.5) * 0.3;
      if (cover > 0.86) return null;
      if (cover > 0.55) return grain < 0.5 ? C.grey4 : C.grey5;
      const row = Math.floor(y / 12);
      if (y % 12 === 0 || (x + row * 11) % 32 === 0) return C.grey1;
      return step(stone, 0.15 + hash(Math.floor((x + row * 11) / 32), row, 34) * 0.75);
    });
  });
}

/** White road paint, worn through where the wheels go. */
export function roadPaint() {
  return surface("pg-paint", 8, 1, true, (ctx, W, H) => {
    paintTexels(ctx, W, H, (x, y) =>
      noise(x / 9, y / 6, 41) > 0.7 || hash(x, y, 42) < 0.1 ? null : hash(x, y, 43) < 0.3 ? C.grey3 : C.grey5,
    );
  });
}

/** Standing water holding a torn piece of the April sky; three to choose from. */
export function puddle(which: number) {
  return surface(`pg-puddle-${which}`, 9, 4, false, (ctx, W, H) => {
    const s = which * 17 + 3;
    paintTexels(ctx, W, H, (x, y) => {
      const wx = (x - W / 2) / (W / 2) + (noise(x / 26, y / 13, s) - 0.5) * 1.1;
      const wy = (y - H / 2) / (H / 2) + (noise(x / 30, y / 11, s + 1) - 0.5) * 1.1;
      const deep = 1 - Math.hypot(wx, wy);
      if (deep < 0.3) return null;
      if (deep < 0.34) return C.ink4;
      const cloud = noise(x / 22, y / 5, s + 2);
      if (hash(x >> 3, y, s + 3) < 0.03) return C.blue4;
      return cloud > 0.66 ? C.blue4 : cloud > 0.52 ? C.blue3 : cloud > 0.4 ? C.blue2 : C.blue1;
    });
  });
}

export const BACK = { w: 600, h: 190, z: -200, y: -14 } as const;

/**
 * Everything beyond the last house, at three texels to the unit: the town
 * climbing the slope, the wooded ridge of the Mecsek, the television tower on
 * the Misina, and the sky.
 */
export function panorama(night: boolean) {
  const S = 3;
  return surface(
    `pg-back-${night}`,
    BACK.w,
    BACK.h,
    false,
    (ctx, W, H) => {
      const r = rng(2006);
      // world height -> row
      const row = (y: number) => Math.round(H - (y - BACK.y) * S);
      const horizon = row(20);
      const lid = [C.ink4, C.ink5, C.blue1, C.blue2, C.grey2, C.grey3];
      const clear = [C.blue3, C.blue4, C.blue5, C.grey6, C.skin1, C.skin1];
      const dusk = [C.ink2, C.ink2, C.ink3, C.blue0, C.blue0, C.blue1, C.ink5, C.dusk0];
      paintTexels(ctx, W, horizon, (x, y) => {
        const t = y / horizon;
        if (night) {
          // low cloud full of snow, its underside lit by the town
          const body = noise(x / 110, y / 26, 41) * 0.7 + noise(x / 30, y / 9, 43) * 0.3;
          return step(dusk, Math.min(0.999, Math.max(0, t * 0.92 + (body - 0.5) * 0.42 + ((x + y) % 2) * 0.02)));
        }
        // the rain going off to the east under a torn lid, clean yellow sky below its edge
        const body = noise(x / 90, (y / 22) * (0.6 + t), 41) * 0.75 + noise(x / 24, y / 7, 43) * 0.25;
        const cover = body - 0.12 + (0.66 - t) * 0.85;
        const stipple = ((x + y) % 2) * 0.03;
        if (cover < 0.4) return step(clear, (t - 0.42) * 1.75 + stipple);
        if (cover < 0.46 + stipple) return t > 0.5 ? C.skin0 : C.grey5;
        if (cover < 0.52 + stipple) return t > 0.5 ? C.grey4 : C.grey3;
        return step(lid, 0.98 - (cover - 0.5) * 1.25 + (noise(x / 34, y / 9, 47) - 0.5) * 0.5 + stipple);
      });
      const tower = Math.round(W * 0.385);
      const crest = (x: number) =>
        row(
          46 -
            Math.abs(x - tower) * 0.012 +
            Math.sin(x / 90) * 2.6 +
            Math.sin(x / 37 + 1) * 1.2 +
            noise(x / 9, 0, 61) * 1.3,
        );
      const low = (x: number) =>
        row(30 + Math.sin(x / 110 + 2) * 3 + Math.sin(x / 41) * 1.2 + noise(x / 8, 3, 62) * 1.2);
      const wood = night ? [C.ink2, C.ink3, C.ink3] : [C.blue1, C.green2, C.blue1, C.green3];
      const slope = night ? [C.ink2, C.ink2, C.green0] : [C.green1, C.green2, C.green3, C.green2];
      for (let x = 0; x < W; x++) {
        const a = crest(x);
        const b = low(x);
        for (let y = a; y < b; y++)
          rect(ctx, x, y, 1, 1, step(wood, noise(x / 7, y / 4, 63) * 0.8 + hash(x >> 1, y, 64) * 0.25));
        for (let y = b; y < H; y++)
          rect(ctx, x, y, 1, 1, step(slope, noise(x / 6, y / 4, 65) * 0.8 + hash(x >> 1, y, 66) * 0.25));
      }
      // the tower, two hundred metres of it, its pod two thirds up
      const foot = crest(tower) + 2;
      const tall = 62;
      for (let y = 0; y < tall; y++) {
        const w = y < 38 ? 4 : y < 52 ? 2 : 1;
        rect(
          ctx,
          tower - (w >> 1),
          foot - y,
          w,
          1,
          y < 38 ? (night ? C.grey2 : C.grey5) : (y >> 2) % 2 ? C.red4 : C.grey6,
        );
      }
      rect(ctx, tower - 6, foot - 43, 13, 7, night ? C.grey3 : C.grey6);
      rect(ctx, tower - 6, foot - 41, 13, 2, night ? C.brass3 : C.ink4);
      rect(ctx, tower - 4, foot - 36, 9, 3, C.grey3);
      if (night) for (const y of [tall, 30]) rect(ctx, tower, foot - y, 2, 2, C.neonPink);
      // villas and vineyard houses among the trees, thicker toward the town
      const roofs = night ? [C.ink4, C.blue0] : [C.red3, C.red4, C.wood5, C.red2];
      const walls = night ? [C.ink4, C.ink5] : [C.grey5, C.skin0, C.grey4, C.grey6];
      for (let i = 0; i < 900; i++) {
        const x = Math.floor(r() * W);
        const y = low(x) + 4 + Math.floor(r() ** 0.6 * (row(-2) - low(x)));
        const near = (y - low(x)) / 80;
        const w = 4 + Math.floor(near * 10 + r() * 5);
        const h = 3 + Math.floor(near * 5 + r() * 3);
        rect(ctx, x, y, w, h, walls[Math.floor(r() * walls.length)]!);
        rect(ctx, x - 1, y - 2, w + 2, 2, night && r() < 0.8 ? C.blue3 : roofs[Math.floor(r() * roofs.length)]!);
        for (let wx = x + 1; wx < x + w - 1; wx += 3)
          rect(ctx, wx, y + 1, 1, 2, night ? (r() < 0.5 ? C.brass3 : C.ink1) : C.ink4);
      }
      // the chapel on its hill to the right of the mosque
      const cx = Math.round(W * 0.6);
      const cy = low(cx) + 2;
      rect(ctx, cx, cy - 6, 9, 9, night ? C.grey2 : C.grey6);
      rect(ctx, cx + 3, cy - 15, 4, 10, night ? C.grey2 : C.grey6);
      for (let y = 0; y < 6; y++) rect(ctx, cx + 4 - (y >> 2), cy - 21 + y, 1 + (y >> 1), 1, night ? C.ink4 : C.green4);
    },
    S,
  );
}

/** Leaves seen from across the street: opaque, light over dark, for crowns, shrubs and fir. */
export function leafage(kind: "spring" | "bush" | "fir") {
  return surface(`pg-leaf-${kind}`, 4, 4, true, (ctx, W, H) => {
    const r = rng(kind.length * 13);
    const tones =
      kind === "spring"
        ? [C.green3, C.green4, C.green4, C.green5, C.green5]
        : kind === "bush"
          ? [C.green1, C.green2, C.green3, C.green3, C.green4]
          : [C.green0, C.green1, C.green1, C.green2, C.green2];
    rect(ctx, 0, 0, W, H, tones[0]!);
    for (let i = 0; i < 900; i++) {
      const x = Math.floor(r() * W);
      const y = Math.floor(r() * H);
      const tone = tones[Math.floor((i / 900) * tones.length)]!;
      if (kind === "fir") rect(ctx, x, y, 1, 3, tone);
      else {
        rect(ctx, x, y, 2, 1, tone);
        if (r() < 0.5) rect(ctx, x + 1, y + 1, 1, 1, tone);
      }
    }
  });
}

/** Straight up over the roofs, for the look at the clock: broken cloud, or a December dusk. Four texels to the unit. */
export function overhead(night: boolean) {
  return surface(
    `pg-overhead-${night}`,
    150,
    88,
    false,
    (ctx, W, H) => {
      const lid = [C.blue1, C.blue2, C.grey2, C.grey3, C.grey4, C.grey5];
      const clear = [C.blue2, C.blue3, C.blue3, C.blue4];
      const dusk = [C.ink2, C.ink3, C.blue0, C.blue0, C.ink5];
      paintTexels(ctx, W, H, (x, y) => {
        const t = y / H;
        const stipple = ((x + y) % 2) * 0.04;
        if (night) {
          if (hash(x, y, 71) > 0.9985) return C.blue4;
          return step(dusk, Math.min(0.999, t * 0.95 + stipple + (noise(x / 80, y / 20, 72) - 0.5) * 0.12));
        }
        const body = noise(x / 74, y / 24, 73) * 0.72 + noise(x / 20, y / 9, 74) * 0.28;
        if (body < 0.34) return step(clear, t * 0.7 + stipple + (0.34 - body));
        if (body < 0.37 + stipple * 0.6) return C.grey5;
        return step(lid, 0.92 - (body - 0.37) * 1.7 + (noise(x / 26, y / 8, 75) - 0.5) * 0.35 + stipple);
      });
    },
    4,
  );
}
