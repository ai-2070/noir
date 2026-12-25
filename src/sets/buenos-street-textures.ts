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

export function lawnTexture() {
  return surface("lawn", 4, 4, true, (ctx, W, H) => {
    const r = rng(7);
    rect(ctx, 0, 0, W, H, C.green3);
    speckle(ctx, W, H, r, [C.green4, C.green2, C.green4], 0.3);
    for (let i = 0; i < 40; i++) rect(ctx, Math.floor(r() * W), Math.floor(r() * H), 1, 2, C.green4);
  });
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

/** A tall window: stone surround, dark or lit panes, and its shutters. */
function tallWindow(ctx: Ctx, x: number, y: number, w: number, h: number, lit: boolean, shutter: boolean) {
  rect(ctx, x - 2, y - 2, w + 4, h + 3, C.grey4);
  rect(ctx, x - 2, y - 3, w + 4, 1, C.grey6);
  rect(ctx, x, y, w, h, lit ? C.brass2 : C.ink4);
  if (lit) rect(ctx, x + 1, y + 1, w - 2, 3, C.brass3);
  else line(ctx, x + 1, y + h - 4, x + w - 2, y + 2, C.blue1);
  rect(ctx, x + Math.floor(w / 2), y, 1, h, C.grey5);
  rect(ctx, x, y + Math.floor(h / 3), w, 1, C.grey5);
  if (!shutter) return;
  for (const sx of [x - 7, x + w + 2]) {
    rect(ctx, sx, y, 5, h, C.green2);
    for (let sy = y + 1; sy < y + h - 1; sy += 2) rect(ctx, sx + 1, sy, 3, 1, C.green4);
  }
}

/** Aldana's house: French stone over a rusticated ground floor. 9 × 7.5u. */
export function houseTexture(night: boolean) {
  return surface(`house-${night}`, 9, 7.5, false, (ctx, W, H) => {
    const r = rng(19);
    rect(ctx, 0, 0, W, H, C.grey5);
    speckle(ctx, W, H, r, [C.skin1, C.grey4, C.grey5], 0.07);
    // ground floor: heavier stone
    rect(ctx, 0, 68, W, H - 68, C.grey4);
    for (let y = 73; y < H; y += 8) rect(ctx, 0, y, W, 1, C.grey3);
    rect(ctx, 0, 65, W, 3, C.grey6);
    rect(ctx, 0, 68, W, 1, C.grey2);
    rect(ctx, 0, H - 8, W, 8, C.grey2);
    // the door: two leaves of dark wood under a fanlight
    const cx = Math.floor(W / 2);
    rect(ctx, cx - 17, 72, 34, H - 72, C.grey2);
    rect(ctx, cx - 14, 75, 28, H - 75, C.wood2);
    rect(ctx, cx - 14, 75, 28, 9, night ? C.brass2 : C.ink3);
    for (let x = cx - 14; x < cx + 14; x += 4) rect(ctx, x, 75, 1, 9, C.ink2);
    rect(ctx, cx, 84, 1, H - 84, C.wood0);
    for (const px of [cx - 11, cx + 3]) {
      rect(ctx, px, 88, 8, 12, C.wood3);
      rect(ctx, px, 103, 8, 14, C.wood3);
    }
    rect(ctx, cx - 3, 102, 2, 2, C.brass3);
    rect(ctx, cx + 2, 102, 2, 2, C.brass3);
    // barred windows either side
    for (const x of [14, 40, W - 54, W - 28]) {
      tallWindow(ctx, x, 80, 13, 28, false, false);
      for (let bx = x + 2; bx < x + 13; bx += 3) rect(ctx, bx, 80, 1, 28, C.ink1);
    }
    // the floor of the long balcony, and the attic floor above it
    for (const [i, x] of [13, 43, cx - 7, W - 56, W - 26].entries()) {
      tallWindow(ctx, x, 32, 13, 30, night && (i === 1 || i === 2), true);
      tallWindow(ctx, x, 8, 13, 15, night && i === 4, false);
    }
    rect(ctx, 0, 26, W, 2, C.grey4);
    rect(ctx, 0, 0, W, 3, C.grey6);
    rect(ctx, 0, 3, W, 1, C.grey2);
  });
}

/** The narrow flats next door, taller and plainer. 3 × 8.5u. */
export function flatsTexture(night: boolean) {
  return surface(`flats-${night}`, 3, 8.5, false, (ctx, W, H) => {
    const r = rng(23);
    rect(ctx, 0, 0, W, H, C.wood7);
    speckle(ctx, W, H, r, [C.wood6, C.skin0], 0.1);
    for (let floor = 0; floor < 4; floor++) {
      const y = 10 + floor * 30;
      rect(ctx, 0, y + 24, W, 2, C.grey5);
      for (const x of [7, 29]) tallWindow(ctx, x, y, 10, 20, night && (floor + x) % 3 === 0, false);
    }
    rect(ctx, 0, 0, W, 3, C.grey5);
    rect(ctx, 0, H - 10, W, 10, C.wood4);
  });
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

/**
 * 80 × 30u of winter sky behind the square, eight texels to the unit, and what
 * stands against it: from the left a white tower that steps down floor by floor,
 * an ochre palace with a mansard, two slabs gone blue with distance; over the
 * gate only trees and the odd roof; behind the rubber tree a brick block. The
 * places of the buildings are arranged, their kinds are from the photographs.
 */
export function skyTexture(night: boolean) {
  return surface(
    `sky-${night}`,
    80,
    30,
    false,
    (ctx, W, H) => {
      const r = rng(1580);
      const bands = night
        ? [C.ink2, C.ink3, C.blue0, C.blue0, C.blue1, C.ink5, C.dusk0, C.dusk1]
        : [C.blue2, C.blue3, C.blue3, C.blue4, C.blue4, C.blue5, C.blue5, C.skin1];
      const horizon = Math.floor(H * 0.8);
      for (let y = 0; y < H; y++) {
        const t = Math.min(0.999, y / horizon) * bands.length;
        const i = Math.floor(t);
        rect(ctx, 0, y, W, 1, bands[i]);
        if (t - i > 0.6 && i < bands.length - 1) for (let x = y % 2; x < W; x += 2) rect(ctx, x, y, 1, 1, bands[i + 1]);
      }
      // a broken bank of cloud: long flat bellies, small lit heads
      for (let i = 0; i < 15; i++) {
        const cx = Math.floor(r() * W);
        const cy = 40 + Math.floor(r() * 90);
        const len = 30 + Math.floor(r() * 70);
        for (let j = 0; j < 5; j++) {
          const w = Math.floor(len * (1 - j * 0.17));
          const c = night ? (j < 2 ? C.ink4 : C.blue0) : j < 2 ? C.blue5 : j === 2 ? C.grey6 : C.grey5;
          const x = cx - Math.floor(w / 2) + Math.floor(r() * 12);
          rect(ctx, x, cy + j - 5, w, 1, c);
          if (j < 2) rect(ctx, x + Math.floor(w * r()), cy + j - 6, Math.floor(w * 0.3), 1, c);
        }
      }
      if (night) {
        for (let i = 0; i < 70; i++)
          rect(ctx, Math.floor(r() * W), Math.floor(r() * horizon * 0.5), 1, 1, r() < 0.2 ? C.blue5 : C.blue3);
      }
      /** World coordinates to texels: the sheet hangs from y = -2 to 28, x = -39.5 to 40.5. */
      const X = (x: number) => Math.round((x + 39.5) * 8);
      const Y = (y: number) => Math.round((28 - y) * 8);
      const lamp = () => (r() < 0.75 ? C.brass2 : C.brass1);

      /** A modern slab: every floor a long balcony, its glass in shadow under it. */
      const slab = (x0: number, x1: number, top: number, face: string, shade: string, glass: string, step = 5) => {
        const [a, b, t] = [X(x0), X(x1), Y(top)];
        rect(ctx, a, t, b - a, H - t, face);
        for (let y = t + 3; y < H; y += step) {
          rect(ctx, a + 1, y, b - a - 5, 2, glass);
          for (let x = a + 5; x < b - 5; x += 7) rect(ctx, x, y, 1, 2, face);
          if (night) for (let x = a + 2; x < b - 7; x += 4) if (r() < 0.2) rect(ctx, x, y, 2, 2, lamp());
        }
        rect(ctx, b - 4, t, 4, H - t, shade);
        // the lift house and the tank, set back
        rect(ctx, a + 4, t - 4, 9, 4, shade);
      };
      const far = night ? [C.blue0, C.ink4, C.ink3] : [C.blue4, C.blue3, C.blue3];
      slab(-13.5, -9.4, 10.4, far[0], far[1], far[2]);
      slab(-8.6, -5.6, 8.2, far[0], far[1], far[2]);
      slab(16.5, 20, 9.4, far[0], far[1], far[2]);
      slab(1.2, 3.4, 7.2, far[0], far[1], far[2]);

      // the stepped white tower
      const white = night ? [C.ink5, C.ink4, C.ink2] : [C.grey6, C.grey4, C.blue2];
      for (let i = 0; i < 6; i++) slab(-31, -22.5 + i * 1.15, 15.4 - i * 1.25, white[0], white[1], white[2], 6);
      // the palace: courses of tall windows, cornice, slate mansard with dormers
      {
        const [a, b, t] = [X(-21.5), X(-14.2), Y(7.6)];
        const [face, dark, slate] = night ? [C.ink4, C.ink2, C.ink3] : [C.skin0, C.wood5, C.ink5];
        rect(ctx, a, t, b - a, H - t, face);
        rect(ctx, a - 1, t, b - a + 2, 2, night ? C.ink5 : C.grey6);
        for (let y = t + 6; y < H; y += 10)
          for (let x = a + 4; x < b - 4; x += 7) {
            rect(ctx, x, y, 3, 6, night && r() < 0.3 ? lamp() : dark);
            rect(ctx, x - 1, y + 6, 5, 1, night ? C.ink5 : C.grey6);
          }
        for (let j = 0; j < 9; j++)
          rect(ctx, a + 1 + Math.floor(j / 2), t - 1 - j, b - a - 2 - Math.floor(j / 2) * 2, 1, slate);
        for (let x = a + 7; x < b - 8; x += 10) rect(ctx, x, t - 6, 4, 5, night && r() < 0.4 ? C.brass2 : C.grey4);
      }
      // the brick block with its concrete cap, behind the tree
      {
        const [a, b, t] = [X(24.5), X(36), Y(13.6)];
        const [brick, joint, capc] = night ? [C.red0, C.ink2, C.ink4] : [C.wood5, C.red3, C.grey5];
        rect(ctx, a, t, b - a, H - t, brick);
        rect(ctx, a, t, b - a, 6, capc);
        for (let y = t + 12; y < H; y += 9) {
          rect(ctx, a, y - 4, b - a, 1, joint);
          for (let x = a + 6; x < b - 6; x += 13) rect(ctx, x, y, 7, 2, night && r() < 0.25 ? lamp() : C.ink3);
        }
      }
      // the cemetery's trees and the square's, one soft dark edge along the bottom
      for (let i = 0; i < 520; i++) {
        const x = Math.floor(r() * W);
        const swell = 5 * Math.sin(x * 0.021) + 4 * Math.sin(x * 0.057 + 2);
        const y = Y(4.6) - Math.floor(r() * r() * 15 + swell) + 6;
        const c = night ? (r() < 0.5 ? C.ink1 : C.ink2) : pick(r, [C.green1, C.green2, C.green2, C.wood2, C.green3]);
        for (let j = 0; j < 7; j++) rect(ctx, x + Math.floor(r() * 10) - 5, y + Math.floor(r() * 8), 3, 2, c);
      }
      rect(ctx, 0, Y(4.0), W, H, night ? C.ink1 : C.green1);
    },
    8,
  );
}
