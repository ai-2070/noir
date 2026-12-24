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

export function asphaltTexture() {
  return surface("asphalt", 4, 4, true, (ctx, W, H) => {
    const r = rng(60);
    rect(ctx, 0, 0, W, H, C.ink4);
    speckle(ctx, W, H, r, [C.ink3, C.grey0, C.ink5], 0.22);
  });
}

export function lawnTexture() {
  return surface("lawn", 4, 4, true, (ctx, W, H) => {
    const r = rng(7);
    rect(ctx, 0, 0, W, H, C.green2);
    speckle(ctx, W, H, r, [C.green3, C.green1, C.green3], 0.3);
    for (let i = 0; i < 40; i++) rect(ctx, Math.floor(r() * W), Math.floor(r() * H), 1, 2, C.green4);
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
 * 80 × 30u of winter sky over the roofs of Recoleta: apartment blocks with
 * their water tanks, mansards, and the tops of the park's bare trees.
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
        : [C.blue2, C.blue2, C.blue3, C.blue3, C.blue4, C.blue4, C.blue5, C.skin1];
      // the horizon sits about two thirds of the way down
      const horizon = Math.floor(H * 0.78);
      for (let y = 0; y < H; y++) {
        const t = Math.min(0.999, y / horizon) * bands.length;
        const i = Math.floor(t);
        rect(ctx, 0, y, W, 1, bands[i]);
        if (t - i > 0.6 && i < bands.length - 1) for (let x = y % 2; x < W; x += 2) rect(ctx, x, y, 1, 1, bands[i + 1]);
      }
      // high winter cloud, drawn out thin
      for (let i = 0; i < 34; i++) {
        const x = Math.floor(r() * W);
        const y = 30 + Math.floor(r() * (horizon - 70));
        const c = night ? (r() < 0.5 ? C.ink4 : C.blue0) : r() < 0.5 ? C.blue5 : C.grey6;
        for (let j = 0; j < 3; j++) rect(ctx, x + j * 7 - 8, y + j, 10 + Math.floor(r() * 26), 1, c);
      }
      if (night) {
        for (let i = 0; i < 70; i++)
          rect(ctx, Math.floor(r() * W), Math.floor(r() * horizon * 0.5), 1, 1, r() < 0.2 ? C.blue5 : C.blue3);
      }
      // two rows of buildings, the farther one paler
      const row = (seed: number, base: number, lo: number, hi: number, tones: string[], near: boolean) => {
        const q = rng(seed);
        let x = -4;
        while (x < W) {
          const w = 16 + Math.floor(q() * 26);
          const h = lo + Math.floor(q() * (hi - lo));
          const top = base - h;
          const tone = pick(q, tones);
          rect(ctx, x, top, w, H - top, tone);
          rect(ctx, x, top, w, 1, night ? C.ink4 : C.grey6);
          rect(ctx, x + w - 3, top + 1, 3, H - top, night ? C.ink1 : C.grey3);
          if (q() < 0.35) {
            // a French roof
            rect(ctx, x + 2, top - 5, w - 4, 5, night ? C.ink2 : C.ink5);
            rect(ctx, x + 4, top - 7, w - 8, 2, night ? C.ink2 : C.ink5);
            for (let dx = x + 5; dx < x + w - 6; dx += 7) rect(ctx, dx, top - 4, 2, 3, night ? C.brass1 : C.grey5);
          } else if (near) {
            // the water tank on its legs, and an aerial
            const tx = x + 3 + Math.floor(q() * Math.max(1, w - 12));
            rect(ctx, tx, top - 7, 7, 4, night ? C.ink3 : C.grey2);
            rect(ctx, tx + 1, top - 3, 1, 3, C.ink4);
            rect(ctx, tx + 5, top - 3, 1, 3, C.ink4);
            rect(ctx, x + w - 5, top - 9, 1, 9, C.ink4);
          }
          for (let wy = top + 4; wy < base - 3; wy += 6) {
            for (let wx = x + 3; wx < x + w - 5; wx += 5) {
              const lit = night && q() < 0.2;
              rect(ctx, wx, wy, 2, 3, lit ? (q() < 0.8 ? C.brass2 : C.blue4) : night ? C.ink1 : C.blue2);
            }
            // long balconies every few floors
            if (near && wy % 12 < 6) rect(ctx, x + 1, wy + 4, w - 4, 1, night ? C.ink3 : C.grey2);
          }
          x += w + Math.floor(q() * 3);
        }
      };
      row(5, horizon - 6, 14, 52, night ? [C.ink3, C.blue0, C.ink4] : [C.blue3, C.blue4, C.grey3], false);
      row(11, horizon + 18, 20, 66, night ? [C.ink2, C.ink3, C.ink4] : [C.grey5, C.grey4, C.skin0, C.grey6], true);
      // park trees along the bottom
      for (let i = 0; i < 180; i++) {
        const x = Math.floor(r() * W);
        const y = horizon + 8 + Math.floor(r() * 16);
        const c = night ? C.ink1 : pick(r, [C.wood2, C.wood3, C.green1, C.green2]);
        for (let j = 0; j < 9; j++) rect(ctx, x + Math.floor(r() * 9) - 4, y + Math.floor(r() * 7), 2, 2, c);
      }
      rect(ctx, 0, horizon + 22, W, H - horizon - 22, night ? C.ink1 : C.ink3);
    },
    8,
  );
}
