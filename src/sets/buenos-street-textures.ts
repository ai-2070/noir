/**
 * Painted surfaces for ch05's square in Recoleta: granite setts and pale
 * sidewalk tiles, the cemetery's white rustication, the town houses, the flag
 * and the winter sky with the roofs of Buenos Aires. 16 texels per unit (the
 * sky, seen only from far off, 8), palette inks only.
 */
import { C } from "../engine/palette";
import { cached, line, makeCanvas, pick, rect, rng, speckle, toTexture } from "../engine/textures";

type Ctx = CanvasRenderingContext2D;

function surface(
  key: string,
  w: number,
  h: number,
  repeat: boolean,
  paint: (ctx: Ctx, W: number, H: number) => void,
  u = 16,
) {
  return cached(`ba-${key}`, () => {
    const W = Math.round(w * u);
    const H = Math.round(h * u);
    const { canvas, ctx } = makeCanvas(W, H);
    paint(ctx, W, H);
    return toTexture(canvas, repeat);
  });
}

// ---------------------------------------------------------------------------
// Ground
// ---------------------------------------------------------------------------

/** Adoquines: small granite setts in staggered rows. 4u. */
export function settsTexture() {
  return surface("setts", 4, 4, true, (ctx, W, H) => {
    const r = rng(1732);
    rect(ctx, 0, 0, W, H, C.grey0);
    for (let row = 0; row < H / 4; row++) {
      let x = row % 2 ? -3 : 0;
      while (x < W) {
        const w = 4 + Math.floor(r() * 3);
        const tone = pick(r, [C.grey2, C.grey2, C.grey1, C.grey3, C.ink5]);
        for (let i = 0; i < w - 1; i++) rect(ctx, (x + i + W) % W, row * 4, 1, 3, tone);
        rect(ctx, (x + W) % W, row * 4, 1, 1, C.grey3);
        x += w;
      }
    }
  });
}

/** The ribbed pale tiles of a porteño pavement. 2u. */
export function tileTexture() {
  return surface("tiles", 4, 4, true, (ctx, W, H) => {
    const r = rng(1904);
    rect(ctx, 0, 0, W, H, C.grey4);
    for (let ty = 0; ty < H / 16; ty++)
      for (let tx = 0; tx < W / 16; tx++) {
        const x = tx * 16;
        const y = ty * 16;
        const tone = pick(r, [C.grey4, C.grey4, C.grey4, C.grey3]);
        rect(ctx, x, y, 16, 16, tone);
        rect(ctx, x, y, 16, 1, C.grey5);
        rect(ctx, x, y + 15, 16, 1, C.grey2);
        rect(ctx, x + 15, y, 1, 16, C.grey2);
        for (let gx = 3; gx < 14; gx += 4) rect(ctx, x + gx, y + 2, 1, 12, C.grey3);
      }
    speckle(ctx, W, H, r, [C.grey3, C.grey5, C.wood6], 0.035);
  });
}

/** The pink pavement of the café corner, square tiles gone grey at the joints. */
export function pinkTiles() {
  return surface("pink", 4, 4, true, (ctx, W, H) => {
    const r = rng(1930);
    for (let ty = 0; ty < H / 8; ty++)
      for (let tx = 0; tx < W / 8; tx++) {
        rect(ctx, tx * 8, ty * 8, 8, 8, pick(r, [C.grey3, C.grey4, C.dusk1, C.grey3, C.grey4, C.grey3]));
        rect(ctx, tx * 8, ty * 8 + 7, 8, 1, C.grey2);
        rect(ctx, tx * 8 + 7, ty * 8, 1, 8, C.grey2);
      }
    speckle(ctx, W, H, r, [C.grey3, C.wood6, C.grey2], 0.1);
  });
}

/**
 * The street, 16 × 16u, of which only the top 3u show: a gutter of granite setts
 * along the kerb, asphalt laid over the old cobbles and worn through to them, one
 * tram rail nobody took up, a tarred trench and what is left of the lane paint.
 */
export function roadTexture() {
  return surface("road", 16, 16, true, (ctx, W, H) => {
    const r = rng(60);
    const D = 64;
    const sett = (x: number, y: number) => {
      const tone = pick(r, [C.grey1, C.grey2, C.ink5, C.grey1, C.grey0]);
      rect(ctx, x, y, 4, 3, tone);
      rect(ctx, x, y, 4, 1, tone === C.grey2 ? C.grey3 : C.grey2);
    };
    rect(ctx, 0, 0, W, H, C.grey0);
    for (let row = 0; row < D / 4; row++) for (let x = row % 2 ? -2 : 0; x < W; x += 5) sett(x, row * 4);
    // the asphalt, with a ragged edge at the gutter and holes in it
    const holes = Array.from({ length: 9 }, () => [r() * W, 18 + r() * 34, 9 + r() * 17, 3 + r() * 6]);
    for (let y = 0; y < D; y++)
      for (let x = 0; x < W; x++) {
        const edge = 9 + 2.5 * Math.sin(x * 0.11) + 1.5 * Math.sin(x * 0.37);
        if (y < edge) continue;
        const open = holes.some(([hx, hy, w, h]) => {
          const dx = Math.min(Math.abs(x - hx), W - Math.abs(x - hx));
          return (dx / w) ** 2 + ((y - hy) / h) ** 2 < 1 + 0.35 * Math.sin(x * 0.9 + y * 1.7);
        });
        if (open) continue;
        const c = r();
        rect(ctx, x, y, 1, 1, c < 0.1 ? C.ink3 : c < 0.2 ? C.grey0 : c < 0.25 ? C.ink5 : C.ink4);
      }
    rect(ctx, 150, 11, 58, 7, C.ink3);
    rect(ctx, 150, 11, 58, 1, C.ink2);
    for (let x = 0; x < W; x++) {
      if (Math.sin(x * 0.045 + 1) > -0.35) {
        rect(ctx, x, 40, 1, 1, C.grey3);
        rect(ctx, x, 41, 1, 1, C.ink2);
      }
      if (x % 64 < 30 && r() < 0.62) rect(ctx, x, 26 + (r() < 0.5 ? 0 : 1), 1, 1, C.grey3);
    }
  });
}

/** Shade on the ground: black that lets the paving through. */
const SHADE = "rgba(19, 16, 25, 0.58)";

/** What the sun leaves of the rubber tree's crown on the paving: shade full of holes. 17 × 7u. */
export function dappleTexture() {
  return surface("dapple", 17, 7, false, (ctx, W, H) => {
    const r = rng(1878);
    const lumps = Array.from({ length: 34 }, () => {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * 0.86;
      return [W / 2 + (Math.cos(a) * d * W) / 2, H / 2 + (Math.sin(a) * d * H) / 2, 13 + r() * 20, 7 + r() * 9];
    });
    ctx.fillStyle = SHADE;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (
          lumps.some(([lx, ly, w, h]) => ((x - lx) / w) ** 2 + ((y - ly) / h) ** 2 < 1 + 0.25 * Math.sin(x * 1.3 + y))
        )
          ctx.fillRect(x, y, 1, 1);
    // suns: small slanting patches, in families
    for (let i = 0; i < 78; i++) {
      const [x, y] = [Math.floor(r() * W), Math.floor(r() * H)];
      for (let j = 0; j < 4; j++) {
        const w = 2 + Math.floor(r() * 5);
        ctx.clearRect(x + Math.floor(r() * 16) - 8, y + Math.floor(r() * 8) - 4, w, 1 + Math.floor(r() * 2));
      }
    }
  });
}

/** Ground mist seen from the side: long low streaks with frayed edges. 20 × 2u. */
export function mistTexture() {
  return surface("mist", 20, 2, false, (ctx, W, H) => {
    const r = rng(1822);
    const banks = Array.from({ length: 13 }, () => [
      W * (0.14 + r() * 0.72),
      H * (0.45 + r() * 0.42),
      W * (0.05 + r() * 0.12),
      1.6 + r() * 3.4,
    ]);
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    ctx.fillStyle = "#ffffff";
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let thick = 0;
        for (const [cx, cy, w, h] of banks) thick = Math.max(thick, 1 - ((x - cx!) / w!) ** 2 - ((y - cy!) / h!) ** 2);
        if (thick * 1.1 > (bayer[(y % 4) * 4 + (x % 4)]! + 0.5) / 16) ctx.fillRect(x, y, 1, 1);
      }
  });
}

/** Shadows of the bare planes on the near side of the street, falling up and to the left. 56 × 7u. */
export function planeShadows() {
  return surface("planes", 56, 7, false, (ctx, W, H) => {
    const r = rng(1910);
    ctx.fillStyle = SHADE;
    const seen = new Set<number>();
    const dot = (x: number, y: number) => {
      const key = Math.round(y) * W + Math.round(x);
      if (seen.has(key) || x < 0 || x >= W || y < 0 || y >= H) return;
      seen.add(key);
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    };
    const grow = (x: number, y: number, a: number, len: number, w: number) => {
      for (let i = 0; i < len; i++) {
        const [px, py] = [x + Math.cos(a) * i, y - Math.sin(a) * i];
        const half = (w * (1 - (i / len) * 0.4)) / 2;
        for (let d = -half; d <= half; d += 0.7) dot(px + Math.sin(a) * d, py + Math.cos(a) * d);
      }
      if (w < 1.1) return;
      const [ex, ey] = [x + Math.cos(a) * len, y - Math.sin(a) * len];
      for (const s of [-1, 1]) grow(ex, ey, a + s * (0.25 + r() * 0.4), len * (0.62 + r() * 0.2), w * 0.6);
      if (r() < 0.6) grow(ex, ey, a + (r() - 0.5) * 0.3, len * 0.7, w * 0.55);
    };
    for (const x of [130, 330, 560, 770]) grow(x, H + 4, Math.PI - 0.72 + r() * 0.12, 44, 7);
  });
}

/** The rubber tree's bark: brown gone violet, corded with roots that run along the stem. */
export function barkTexture(tone: 0 | 1) {
  return surface(`bark-${tone}`, 2, 2, true, (ctx, W, H) => {
    const r = rng(1790 + tone);
    const [base, ridge, groove] = tone ? [C.wood3, C.wood4, C.wood1] : [C.grey1, C.wood5, C.ink4];
    rect(ctx, 0, 0, W, H, base);
    speckle(ctx, W, H, r, [tone ? C.grey1 : C.grey2, tone ? C.wood2 : C.ink5], 0.12);
    for (let x = 0; x < W; x += 5 + Math.floor(r() * 3)) {
      let at = x;
      for (let y = 0; y < H; y++) {
        if (r() < 0.16) at += r() < 0.5 ? 1 : -1;
        const px = (at + W) % W;
        rect(ctx, px, y, 1, 1, groove);
        rect(ctx, (px + 1) % W, y, 1, 1, ridge);
        if (r() < 0.6) rect(ctx, (px + 2) % W, y, 1, 1, ridge);
      }
    }
  });
}

/** Winter grass, 16u: mown, trodden thin in places, a little yellow in others. */
export function lawnTexture() {
  return surface("lawn", 16, 16, true, (ctx, W, H) => {
    const r = rng(7);
    const wave = (x: number, y: number) => {
      const [a, b] = [(x / W) * Math.PI * 2, (y / H) * Math.PI * 2];
      return (
        Math.sin(a * 2 + Math.sin(b * 3) * 1.4) +
        Math.sin(b * 2 + Math.cos(a * 2) * 1.7) +
        0.6 * Math.sin(a * 5 + b * 4)
      );
    };
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const n = wave(x, y) + (r() - 0.5) * 1.9;
        rect(ctx, x, y, 1, 1, n > 2.5 ? C.green5 : n > 1.2 ? C.green4 : n > -1.3 ? C.green3 : C.green2);
        if (n < -1.9 && r() < 0.35) rect(ctx, x, y, 1, 1, r() < 0.5 ? C.wood5 : C.brass1);
      }
    // blades that stand up out of it
    for (let i = 0; i < 900; i++) {
      const [x, y] = [Math.floor(r() * W), Math.floor(r() * H)];
      rect(ctx, x, y, 1, 2, r() < 0.6 ? C.green5 : C.green4);
      rect(ctx, x, (y + 2) % H, 1, 1, C.green2);
    }
  });
}

/** Through the cemetery gate: the avenue of vaults running back to a cross. 23.4 × 12u, eight texels to the unit. */
export function avenueTexture(night: boolean) {
  return surface(
    `avenue-${night}`,
    23.4,
    12,
    false,
    (ctx, W, H) => {
      const r = rng(1822);
      const day = [C.blue5, C.grey4, C.grey3, C.grey2, C.grey1, C.grey5];
      const [sky, pale, mid, low, deep, floor] = night ? [C.blue0, C.ink5, C.ink4, C.ink3, C.ink2, C.ink4] : day;
      const [vx, vy] = [Math.round(W * 0.5), Math.round(H * 0.6)];
      rect(ctx, 0, 0, W, H, sky);
      for (let y = 0; y < vy; y++) if (y % 9 < 2) rect(ctx, 0, y, W, 1, night ? C.ink5 : C.grey6);
      // paving, in courses that close up toward the end
      rect(ctx, 0, vy, W, H - vy, floor);
      for (let i = 1; i < 12; i++) rect(ctx, 0, vy + Math.round((H - vy) * (i / 12) ** 2), W, 1, mid);
      // vaults on either hand, nearest last
      for (let i = 9; i >= 0; i--) {
        const f = 0.8 ** (9 - i);
        for (const s of [-1, 1]) {
          const near = 1 / (1 + i * 0.55);
          const x = vx + s * Math.round(W * 0.5 * near * 1.05);
          const w = Math.max(3, Math.round(W * 0.24 * near));
          const h = Math.round(H * (0.62 + r() * 0.3) * near);
          const foot = vy + Math.round((H - vy) * near * 0.92);
          const tone = [pale, mid, low, pale][(i + (s > 0 ? 1 : 0)) % 4]!;
          const x0 = s > 0 ? x : x - w;
          rect(ctx, x0, foot - h, w, h, tone);
          rect(ctx, x0 - 1, foot - h, w + 2, Math.max(1, Math.round(3 * f)), pale);
          // the side toward the avenue, in shade
          const side = Math.max(1, Math.round(w * 0.3));
          rect(ctx, s > 0 ? x0 : x0 + w - side, foot - h, side, h, deep);
          rect(
            ctx,
            x0 + Math.round(w * 0.42),
            foot - Math.round(h * 0.55),
            Math.max(1, Math.round(w * 0.26)),
            Math.round(h * 0.55),
            deep,
          );
          const cx = x0 + Math.round(w * 0.55);
          if (i % 2) {
            for (let d = 0; d < w * 0.36; d++)
              rect(ctx, cx - Math.round(w * 0.36) + d, foot - h - d, Math.round((w * 0.36 - d) * 2), 1, tone);
          }
          rect(ctx, cx, foot - h - Math.round(12 * near + 3), 1, Math.round(12 * near + 3), low);
          rect(ctx, cx - 1, foot - h - Math.round(9 * near + 2), 3, 1, low);
        }
      }
      for (const [x, h] of [
        [vx - 9, 26],
        [vx + 10, 22],
      ])
        for (let y = 0; y < h!; y++)
          rect(ctx, x! - Math.floor(y / 9), vy - h! + y, 1 + Math.floor(y / 5), 1, night ? C.ink1 : C.green2);
      rect(ctx, vx, vy - 18, 1, 18, low);
      rect(ctx, vx - 2, vy - 13, 5, 1, low);
    },
    8,
  );
}

/** Leathery evergreen leaves, from the shade inside a crown (0) to its lit top (3). 2u. */
export function leavesTexture(light: 0 | 1 | 2 | 3) {
  return surface(`leaves-${light}`, 2, 2, true, (ctx, W, H) => {
    const r = rng(1791 + light);
    const [base, dark, lit] = [
      [C.green1, C.green0, C.green2],
      [C.green2, C.green1, C.green3],
      [C.green3, C.green2, C.green4],
      [C.green4, C.green3, C.green5],
    ][light];
    rect(ctx, 0, 0, W, H, base);
    for (let i = 0; i < 130; i++) {
      const x = Math.floor(r() * W);
      const y = Math.floor(r() * H);
      const c = r() < 0.5 ? dark : lit;
      const lean = r() < 0.5 ? 1 : -1;
      // a leaf is three texels on the slant
      for (let j = 0; j < 3; j++) rect(ctx, (x + j * lean + W) % W, (y + j) % H, 1, 1, c);
      if (c === lit) rect(ctx, (x + 1) % W, y, 1, 1, dark);
    }
  });
}

/** Dark gravel between the vaults, behind the wall. */
export function gravelTexture() {
  return surface("gravel", 4, 4, true, (ctx, W, H) => {
    const r = rng(1822);
    rect(ctx, 0, 0, W, H, C.ink4);
    speckle(ctx, W, H, r, [C.grey0, C.ink3, C.grey1], 0.2);
  });
}

// ---------------------------------------------------------------------------
// White masonry
// ---------------------------------------------------------------------------

/** The cemetery wall: white render scored into long courses. */
export function rusticTexture() {
  return surface("rustic", 4, 4, true, (ctx, W, H) => {
    const r = rng(1881);
    rect(ctx, 0, 0, W, H, C.grey5);
    speckle(ctx, W, H, r, [C.grey6, C.grey4, C.grey6], 0.1);
    for (let y = 7, row = 0; y < H; y += 11, row++) {
      rect(ctx, 0, y, W, 1, C.grey3);
      rect(ctx, 0, y + 1, W, 1, C.grey6);
      for (let x = row % 2 ? 12 : 36; x < W; x += 48) rect(ctx, x, y - 9, 1, 9, C.grey4);
    }
    // the damp of winter creeping up
    for (let i = 0; i < 26; i++) rect(ctx, Math.floor(r() * W), H - 1 - Math.floor(r() * r() * 14), 1, 2, C.grey3);
  });
}

/** Whitewash, a shade cleaner than the wall. */
export function limeTexture() {
  return surface("lime", 4, 4, true, (ctx, W, H) => {
    const r = rng(1733);
    rect(ctx, 0, 0, W, H, C.grey6);
    speckle(ctx, W, H, r, [C.grey5, C.grey5, C.light], 0.08);
  });
}

// ---------------------------------------------------------------------------
// Facades
// ---------------------------------------------------------------------------

export interface Front {
  /** Units: width, height, then the ground floor and each storey above it. */
  w: number;
  h: number;
  ground: number;
  storey: number;
  bays: number;
  /** Wall, its lighter trim, its shade. */
  inks: [string, string, string];
  /** Every storey a long balcony (modern flats), or a French window with its own rail. */
  long?: boolean;
  shutters?: boolean;
  /** Texels per unit: 8 for what is always far off. */
  u?: number;
  night: boolean;
  seed: number;
  /** Shops or plain dark openings along the ground floor; left out, windows. */
  shops?: boolean;
  /** Where a street door stands, as a share of the width. */
  door?: number;
  /** Widths of a window and of the door, and the door's height: small houses need larger ones. */
  fit?: { pane: number; door: [number, number] };
}

/** A Recoleta front at true height: tall French windows floor over floor. */
export function front(o: Front) {
  const u = o.u ?? 8;
  const key = `front-${o.w}-${o.h}-${o.bays}-${o.seed}-${o.night}-${o.storey}`;
  return surface(
    key,
    o.w,
    o.h,
    false,
    (ctx, W, H) => {
      const r = rng(o.seed);
      const [wall, trim, shade] = o.inks;
      const px = (n: number) => Math.max(1, Math.round(n * u));
      rect(ctx, 0, 0, W, H, wall);
      speckle(ctx, W, H, r, [trim, shade], 0.03);
      const top = H - px(o.ground);
      const bay = W / o.bays;
      const fit = o.fit ?? { pane: 1.5, door: [3.2, 5.4] };
      /** Glass between stone, a transom, curtains; `foot` is the bottom row. */
      const opening = (cx: number, foot: number, w: number, h: number, lit: boolean, shut: boolean) => {
        const x = Math.round(cx - w / 2);
        const y = foot - h;
        rect(ctx, x - px(0.18), y - px(0.25), w + px(0.36), h + px(0.25), trim);
        rect(ctx, x - px(0.3), y - px(0.4), w + px(0.6), px(0.18), trim);
        rect(ctx, x - px(0.3), y - px(0.24), w + px(0.6), 1, shade);
        rect(ctx, x, y, w, h, lit ? C.brass2 : C.ink4);
        if (lit) rect(ctx, x, y, w, Math.round(h * 0.4), C.brass3);
        else {
          rect(ctx, x, y, w, Math.round(h * 0.2), C.ink3);
          line(ctx, x, y + Math.round(h * 0.8), x + w - 1, y + Math.round(h * 0.45), C.blue1);
        }
        const c = px(0.2);
        rect(ctx, x, y, c, h, lit ? C.skin1 : C.grey3);
        rect(ctx, x + w - c, y, c, h, lit ? C.skin1 : C.grey3);
        rect(ctx, x + Math.floor(w / 2), y, 1, h, trim);
        rect(ctx, x, y + Math.round(h * 0.24), w, 1, trim);
        if (shut)
          for (const sx of [x - px(0.85), x + w + px(0.15)]) {
            rect(ctx, sx, y, px(0.7), h, C.green2);
            for (let sy = y + 1; sy < y + h - 1; sy += 2) rect(ctx, sx + 1, sy, px(0.7) - 2, 1, C.green4);
          }
      };
      const floors = Math.floor((o.h - o.ground) / o.storey + 0.05);
      for (let f = 0; f < floors; f++) {
        const foot = top - px(f * o.storey) - px(0.35);
        const attic = f === floors - 1 && !o.long;
        const wh = px(o.storey * (attic ? 0.5 : 0.68));
        for (let b = 0; b < o.bays; b++) {
          const lit = o.night && r() < 0.26;
          opening(
            bay * (b + 0.5),
            foot - (attic ? px(0.7) : 0),
            px(o.long ? fit.pane * 1.5 : fit.pane),
            wh,
            lit,
            !!o.shutters && !o.long,
          );
          if (!o.long && !attic && !o.shutters) {
            // each window its own little rail
            const x = Math.round(bay * (b + 0.5) - px(1.1));
            rect(ctx, x, foot - px(1.5), px(2.2), 1, C.ink3);
            for (let i = 0; i <= px(2.2); i += 2) rect(ctx, x + i, foot - px(1.5), 1, px(1.5), C.ink3);
            rect(ctx, x - 1, foot, px(2.2) + 3, px(0.25), trim);
          }
        }
        if (o.long) {
          rect(ctx, 0, foot - px(1.4), W, px(1.2), r() < 0.5 ? trim : shade);
          rect(ctx, 0, foot - px(1.4), W, 1, trim);
          rect(ctx, 0, foot, W, px(0.5), shade);
          for (let x = 0; x < W; x += Math.round(bay)) rect(ctx, x, foot - px(1.4) - wh, 1, wh, shade);
        } else {
          rect(ctx, 0, foot + px(0.15), W, px(0.2), trim);
          rect(ctx, 0, foot + px(0.35), W, 1, shade);
        }
      }
      // the cornice
      rect(ctx, 0, 0, W, px(0.5), trim);
      rect(ctx, 0, px(0.5), W, px(0.2), shade);
      // the ground floor in heavy courses
      rect(ctx, 0, top, W, H - top, trim);
      for (let y = top + px(0.9); y < H; y += px(0.9)) rect(ctx, 0, y, W, 1, shade);
      rect(ctx, 0, top - px(0.2), W, px(0.35), trim);
      rect(ctx, 0, top + px(0.15), W, 1, shade);
      for (let b = 0; b < o.bays; b++) {
        const cx = bay * (b + 0.5);
        if (o.door !== undefined && Math.abs(cx / W - o.door) < 0.6 / o.bays) continue;
        const lit = o.night && r() < (o.shops ? 0.7 : 0.3);
        if (o.shops) {
          const w = Math.round(bay * 0.78);
          rect(ctx, Math.round(cx - w / 2), top + px(1.2), w, px(o.ground - 1.6), lit ? C.brass2 : C.ink4);
          rect(ctx, Math.round(cx - w / 2), top + px(0.7), w, px(0.9), pick(r, [C.green2, C.red2, C.ink3, C.blue0]));
          rect(ctx, Math.round(cx), top + px(1.6), 1, px(o.ground - 2), C.grey3);
        } else {
          opening(cx, H - px(1.4), px(fit.pane), px(o.ground * 0.55), lit, false);
          for (let i = 0; i < px(fit.pane); i += Math.max(2, px(0.24)))
            rect(
              ctx,
              Math.round(cx - px(fit.pane / 2)) + i,
              H - px(1.4) - px(o.ground * 0.55),
              1,
              px(o.ground * 0.55),
              C.ink1,
            );
        }
      }
      if (o.door !== undefined) {
        // two leaves of dark wood under a glazed arch
        const cx = Math.round(o.door * W);
        const w = px(fit.door[0]);
        const h = px(Math.min(fit.door[1], o.ground - 0.8));
        rect(ctx, cx - w / 2 - px(0.4), H - h - px(0.4), w + px(0.8), h + px(0.4), C.grey6);
        rect(ctx, cx - w / 2 - px(0.4), H - h - px(0.4), w + px(0.8), 1, shade);
        rect(ctx, cx - w / 2, H - h, w, h, C.wood2);
        rect(ctx, cx - w / 2, H - h, w, px(1), o.night ? C.brass3 : C.ink3);
        for (let x = cx - w / 2; x < cx + w / 2; x += px(0.4)) rect(ctx, x, H - h, 1, px(1), C.ink2);
        for (const lx of [cx - w / 2 + px(0.25), cx + px(0.2)]) {
          rect(ctx, lx, H - h + px(1.3), w / 2 - px(0.45), px(1.6), C.wood3);
          rect(ctx, lx, H - px(1.5), w / 2 - px(0.45), px(1.2), C.wood3);
        }
        rect(ctx, cx, H - h + px(1), 1, h, C.wood0);
        for (const kx of [cx - px(0.2), cx + px(0.15)]) rect(ctx, kx, H - px(1.7), 2, 2, C.brass3);
      }
      rect(ctx, 0, H - px(0.6), W, px(0.6), shade);
    },
    u,
  );
}

/** The low white house beside the church, trimmed in ochre. 5 × 4u. */
export function cloisterTexture(night: boolean) {
  return surface(`cloister-${night}`, 5, 4, false, (ctx, W, H) => {
    const r = rng(29);
    rect(ctx, 0, 0, W, H, C.grey6);
    speckle(ctx, W, H, r, [C.grey5], 0.08);
    for (const x of [2, 26, 48, W - 8]) {
      rect(ctx, x, 8, 5, H - 8, C.brass2);
      rect(ctx, x + 4, 8, 1, H - 8, C.brass1);
    }
    rect(ctx, 0, 6, W, 3, C.brass2);
    // an arched door and a barred window
    rect(ctx, 33, 30, 12, H - 30, C.wood1);
    rect(ctx, 35, 27, 8, 3, C.wood1);
    rect(ctx, 39, 30, 1, H - 30, C.wood3);
    for (const x of [11, 57]) {
      rect(ctx, x, 30, 11, 16, night ? C.brass2 : C.ink4);
      for (let bx = x + 1; bx < x + 11; bx += 3) rect(ctx, bx, 30, 1, 16, C.ink1);
      rect(ctx, x - 1, 28, 13, 2, C.brass2);
    }
    rect(ctx, 0, H - 4, W, 4, C.grey3);
  });
}

/** The café's front: tall timber windows with looped curtains, and the door. 8 × 5.2u. */
export function cafeFront(night: boolean) {
  return surface(`cafe-${night}`, 8, 5.2, false, (ctx, W, H) => {
    const r = rng(1850);
    rect(ctx, 0, 0, W, H, C.grey1);
    speckle(ctx, W, H, r, [C.grey0, C.grey2], 0.06);
    for (let y = 4; y < 20; y += 5) rect(ctx, 0, y, W, 1, C.grey0);
    const pane = (x: number, w: number) => {
      rect(ctx, x - 2, 32, w + 4, 42, C.wood4);
      rect(ctx, x, 34, w, 38, night ? C.brass2 : C.ink4);
      if (night) rect(ctx, x, 34, w, 12, C.brass3);
      // curtains drawn to the sides, heads at the tables
      for (let i = 0; i < 6; i++) {
        rect(ctx, x + i, 34, 1, 22 - i * 3, C.grey5);
        rect(ctx, x + w - 1 - i, 34, 1, 22 - i * 3, C.grey5);
      }
      for (let hx = x + 6; hx < x + w - 5; hx += 9) {
        rect(ctx, hx, 60, 3, 3, night ? C.wood3 : C.skin0);
        rect(ctx, hx - 1, 63, 5, 9, pick(r, [C.ink3, C.wood3, C.blue1]));
      }
      rect(ctx, x + Math.floor(w / 2), 34, 1, 38, C.wood5);
    };
    pane(7, 34);
    pane(92, 28);
    rect(ctx, 56, 32, 28, H - 32, C.wood3);
    for (const x of [59, 71]) {
      rect(ctx, x, 35, 10, 32, night ? C.brass2 : C.ink4);
      rect(ctx, x, 35, 3, 32, C.grey5);
      rect(ctx, x + 1, 70, 8, 8, C.wood4);
    }
    rect(ctx, 0, H - 8, W, 8, C.ink3);
  });
}

/** The blue and white Calais tiles on the Pilar's cupola. 1u. */
export function azulejoTexture() {
  return surface("azulejo", 1, 1, true, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey6);
    for (let y = 0; y < H; y += 4)
      for (let x = 0; x < W; x += 4) {
        const odd = (x + y) % 8 === 0;
        rect(ctx, x, y, 3, 3, odd ? C.blue2 : C.blue5);
        rect(ctx, x + 1, y + 1, 1, 1, odd ? C.blue4 : C.blue2);
      }
  });
}

// ---------------------------------------------------------------------------
// Cloth and paper
// ---------------------------------------------------------------------------

/** Celeste, white, celeste, with the sun in the middle. */
export function flagTexture() {
  return surface("flag", 2, 1.25, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.blue3);
    rect(ctx, 0, 7, W, 6, C.grey6);
    rect(ctx, 15, 8, 3, 4, C.brass3);
    rect(ctx, 14, 9, 5, 2, C.brass3);
    rect(ctx, 0, H - 1, W, 1, C.blue2);
    rect(ctx, 23, 0, 1, H, C.blue2);
  });
}

/** The newsstand's wall of front pages. */
export function magazinesTexture() {
  return surface("magazines", 2.5, 1.5, false, (ctx, W, H) => {
    const r = rng(2006);
    rect(ctx, 0, 0, W, H, C.ink3);
    for (let y = 1; y < H - 8; y += 11)
      for (let x = 1; x < W - 7; x += 9) {
        const bg = pick(r, [C.grey6, C.grey5, C.blue4, C.brass3, C.grey6, C.red4]);
        rect(ctx, x, y, 7, 9, bg);
        rect(ctx, x + 1, y + 1, 5, 2, pick(r, [C.ink2, C.red3, C.blue1]));
        rect(ctx, x + 1, y + 4, 2 + Math.floor(r() * 3), 3, pick(r, [C.grey2, C.green3, C.wood5]));
        rect(ctx, x + 1, y + 8, 5, 1, C.grey3);
      }
  });
}

// ---------------------------------------------------------------------------
// The sky behind everything, and the city under it
// ---------------------------------------------------------------------------

/** The sheet the sky is painted on: [width, height, height of its foot] in units. */
export const SKY = [300, 84, -4] as const;

/**
 * The winter sky all round the back of the square, four texels to the unit, and
 * the town against it a quarter of a mile off: slabs gone blue, a palace roof,
 * the tower that steps down floor by floor, tree tops between. Over the church
 * it is left clear.
 */
export function skyTexture(night: boolean) {
  const [SW, SH, FOOT] = SKY;
  return surface(
    `sky-${night}`,
    SW,
    SH,
    false,
    (ctx, W, H) => {
      const r = rng(1580);
      const X = (x: number) => Math.round((x + SW / 2) * 4);
      const Y = (y: number) => Math.round((FOOT + SH - y) * 4);
      const bands = night
        ? [C.ink2, C.ink3, C.ink3, C.blue0, C.blue0, C.blue1, C.ink5, C.dusk0, C.dusk0, C.dusk1, C.dusk1]
        : [C.blue2, C.blue3, C.blue3, C.blue3, C.blue4, C.blue4, C.blue4, C.blue5, C.blue5, C.grey6, C.skin1];
      const horizon = Y(10);
      for (let y = 0; y < H; y++) {
        const t = Math.min(0.999, y / horizon) * bands.length;
        const i = Math.floor(t);
        rect(ctx, 0, y, W, 1, bands[i]);
        if (t - i > 0.6 && i < bands.length - 1) for (let x = y % 2; x < W; x += 2) rect(ctx, x, y, 1, 1, bands[i + 1]);
      }
      // a broken bank of cloud: long flat bellies, small lit heads; low ones too, over the roofs
      for (let i = 0; i < 30; i++) {
        const cx = Math.floor(r() * W);
        const cy = Math.round(Y(24 + r() * 50));
        const len = 24 + Math.floor(r() * 80);
        for (let j = 0; j < 5; j++) {
          const w = Math.floor(len * (1 - j * 0.17));
          const c = night ? (j < 2 ? C.ink4 : C.blue0) : j < 2 ? C.blue5 : j === 2 ? C.grey6 : C.grey5;
          const x = cx - Math.floor(w / 2) + Math.floor(r() * 12);
          rect(ctx, x, cy + j - 5, w, 1, c);
          if (j < 2) rect(ctx, x + Math.floor(w * r()), cy + j - 6, Math.floor(w * 0.3), 1, c);
        }
      }
      if (night)
        for (let i = 0; i < 160; i++)
          rect(ctx, Math.floor(r() * W), Math.floor(r() * horizon * 0.62), 1, 1, r() < 0.2 ? C.blue5 : C.blue3);
      const lamp = () => (r() < 0.75 ? C.brass2 : C.brass1);

      /** A block of flats: every floor a dark band of glass under a pale balcony. */
      const slab = (x0: number, x1: number, top: number, face: string, shade: string, glass: string) => {
        const [a, b, t] = [X(x0), X(x1), Y(top)];
        rect(ctx, a, t, b - a, H - t, face);
        const side = Math.max(3, Math.round((b - a) * 0.16));
        for (let y = t + 3; y < H; y += 7) {
          rect(ctx, a + 1, y, b - a - side - 1, 3, glass);
          for (let x = a + 6; x < b - side; x += 8) rect(ctx, x, y, 1, 3, face);
          if (night) for (let x = a + 2; x < b - side - 2; x += 4) if (r() < 0.2) rect(ctx, x, y, 2, 2, lamp());
        }
        rect(ctx, b - side, t, side, H - t, shade);
        rect(ctx, a + 4, t - 5, 9, 5, shade);
      };
      const far = night ? [C.blue0, C.ink4, C.ink3] : [C.blue4, C.blue3, C.blue3];
      const haze = night ? [C.ink5, C.blue0, C.ink4] : [C.blue5, C.blue4, C.blue4];
      for (const [x0, w, top, ink] of [
        [-150, 12, 27, far],
        [-136, 9, 21, haze],
        [-124, 14, 30, far],
        [-107, 8, 22, haze],
        [-97, 11, 26, far],
        [-76, 8, 21, haze],
        [-50, 7, 24, haze],
        [-31, 9, 23, far],
        [-20, 6, 17.5, haze],
        [-13, 7, 20.5, far],
        [-2, 5, 16, haze],
        [36, 8, 20, haze],
        [58, 10, 25, far],
        [71, 7, 19, haze],
        [82, 13, 28, far],
        [99, 8, 21, haze],
        [110, 12, 26, far],
        [127, 8, 20, haze],
        [137, 13, 29, far],
      ] as [number, number, number, string[]][])
        slab(x0, x0 + w, top, ink[0]!, ink[1]!, ink[2]!);
      // the stepped white tower, over the roofs on the left
      const white = night ? [C.ink5, C.ink4, C.ink2] : [C.grey6, C.grey4, C.blue2];
      for (let i = 0; i < 6; i++) slab(-91, -74 + i * 2, 31 - i * 2.6, white[0]!, white[1]!, white[2]!);
      // a palace with its mansard
      {
        const [a, b, t] = [X(-66), X(-54), Y(17)];
        const [face, dark, slate] = night ? [C.ink4, C.ink2, C.ink3] : [C.skin0, C.wood5, C.ink5];
        rect(ctx, a, t, b - a, H - t, face);
        for (let y = t + 5; y < H; y += 10)
          for (let x = a + 3; x < b - 3; x += 6) rect(ctx, x, y, 3, 6, night && r() < 0.3 ? lamp() : dark);
        rect(ctx, a - 1, t, b - a + 2, 2, night ? C.ink5 : C.grey6);
        for (let j = 0; j < 9; j++)
          rect(ctx, a + 1 + Math.floor(j / 2), t - 1 - j, b - a - 2 - Math.floor(j / 2) * 2, 1, slate);
      }
      // tree tops and low roofs, one soft dark edge along the bottom
      for (let i = 0; i < 1500; i++) {
        const x = Math.floor(r() * W);
        const swell = 6 * Math.sin(x * 0.017) + 5 * Math.sin(x * 0.049 + 2);
        const y = Y(9.5) - Math.floor(r() * r() * 14 + swell) + 8;
        const c = night ? (r() < 0.5 ? C.ink1 : C.ink2) : pick(r, [C.green1, C.green2, C.green2, C.wood2, C.green3]);
        for (let j = 0; j < 7; j++) rect(ctx, x + Math.floor(r() * 10) - 5, y + Math.floor(r() * 8), 3, 2, c);
      }
      rect(ctx, 0, Y(8), W, H, night ? C.ink1 : C.green1);
    },
    4,
  );
}
