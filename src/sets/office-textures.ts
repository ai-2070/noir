/** Lettering and paper for the 2014 law office. OWNER: lane C6. */
import { C } from "../engine/palette";
import { cached, makeCanvas, rect, rng, speckle, toTexture, TPU, WALL_H } from "../engine/textures";

/** Frosted pane of the front door; its lettering is on plates. 30 × 30 texels. */
export function doorSignTexture() {
  return cached("office-door", () => {
    const W = 30;
    const H = 30;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.grey4);
    for (let i = 0; i < 90; i++) rect(ctx, (i * 17) % W, (i * 11) % H, 1, 1, i % 2 ? C.grey3 : C.grey5);
    return toTexture(canvas, false);
  });
}

export function diplomaTexture() {
  return cached("office-diploma", () => {
    const W = 36;
    const H = 24;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.brass1);
    rect(ctx, 1, 1, W - 2, H - 2, C.grey5);
    // ruled lines, no word: at this size and angle a 3 x 5 title reads misspelt
    rect(ctx, 9, 4, W - 18, 3, C.ink2);
    for (const y of [10, 13]) rect(ctx, 5, y, W - 10, 1, C.grey3);
    for (const y of [17, 20]) rect(ctx, 4, y, W - 15, 1, C.grey3);
    rect(ctx, W - 9, H - 8, 5, 5, C.red3);
    rect(ctx, W - 8, H - 7, 3, 3, C.red4);
    return toTexture(canvas, false);
  });
}

export function calendarTexture2014(month: "FEBR" | "DEC") {
  return cached(`office-calendar-${month}`, () => {
    const W = 24;
    const H = 36;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.grey5);
    rect(ctx, 0, 0, W, 16, C.blue1);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        rect(ctx, 2 + col * 3, 19 + row * 4, 2, 2, col === 6 ? C.red3 : C.grey2);
      }
    }
    // one day, ringed: the visit in February, the week before Christmas
    const x = month === "DEC" ? 2 + 2 * 3 : 2 + 4 * 3;
    const y = month === "DEC" ? 19 + 2 * 4 : 19 + 4;
    rect(ctx, x - 1, y - 1, 4, 1, C.red4);
    rect(ctx, x - 1, y + 2, 4, 1, C.red4);
    rect(ctx, x - 1, y, 1, 2, C.red4);
    rect(ctx, x + 2, y, 1, 2, C.red4);
    return toTexture(canvas, false);
  });
}

/** A lit laptop screen with a page of text on it. */
export function screenTexture() {
  return cached("office-screen", () => {
    const W = 16;
    const H = 10;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.blue1);
    rect(ctx, 3, 1, 10, 8, C.blue5);
    for (let y = 2; y < 8; y += 2) rect(ctx, 4, y, 5 + ((y * 3) % 4), 1, C.blue2);
    return toTexture(canvas, false);
  });
}

/** Stamps on a parcel from Tokyo. */
export function parcelLabelTexture() {
  return cached("office-parcel", () => {
    const W = 14;
    const H = 8;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.grey6);
    for (let y = 2; y < 7; y += 2) rect(ctx, 1, y, 6 + (y % 3), 1, C.grey2);
    rect(ctx, 9, 1, 4, 5, C.neonPinkLt);
    rect(ctx, 10, 2, 2, 2, C.red4);
    return toTexture(canvas, false);
  });
}

// ---------------------------------------------------------------------------
// The old flat: painted walls, cement tiles, files
// ---------------------------------------------------------------------------

/**
 * Plaster painted with a patterned roller, as every provincial flat was: a base
 * coat, a paler repeat over it, a white cornice, a darker skirting. 2u wide.
 */
export function rollerWall(tone: "putty" | "ochre") {
  return cached("office-roller-" + tone, () => {
    const W = 32;
    const H = Math.round(WALL_H * TPU);
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(tone === "putty" ? 503 : 509);
    const [coat, print, dado] = tone === "putty" ? [C.grey4, C.grey5, C.green3] : [C.wood7, C.skin0, C.wood5];
    rect(ctx, 0, 0, W, H, coat);
    // a sprig every eight texels, rows staggered; here and there the roller ran dry
    for (let y = 12, row = 0; y < H - 24; y += 7, row++)
      for (let x = (row % 2) * 4; x < W; x += 8) {
        if (r() < 0.08) continue;
        rect(ctx, x + 1, y, 1, 3, print);
        rect(ctx, x, y + 1, 3, 1, print);
        rect(ctx, x + 3, y + 3, 1, 1, print);
      }
    // stucco cornice
    rect(ctx, 0, 0, W, 8, C.grey5);
    rect(ctx, 0, 3, W, 1, C.grey3);
    rect(ctx, 0, 7, W, 1, C.grey2);
    for (let x = 0; x < W; x += 4) rect(ctx, x, 4, 2, 2, C.grey3);
    // oil-painted dado with a stripe, scuffed at chair height
    rect(ctx, 0, H - 22, W, 22, dado);
    rect(ctx, 0, H - 23, W, 1, C.brass1);
    speckle(ctx, W, H, r, [dado], 0.02);
    for (let i = 0; i < 9; i++) rect(ctx, Math.floor(r() * W), H - 16 + Math.floor(r() * 6), 3, 1, coat);
    rect(ctx, 0, H - 4, W, 4, C.wood2);
    rect(ctx, 0, H - 4, W, 1, C.wood4);
    return toTexture(canvas);
  });
}

/** Pressed cement tiles with a star in each, worn pale along the middle. 2u. */
export function cementTiles() {
  return cached("office-cement", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(521);
    for (let ty = 0; ty < 32; ty += 16)
      for (let tx = 0; tx < 32; tx += 16) {
        rect(ctx, tx, ty, 16, 16, C.grey2);
        for (let y = 0; y < 16; y++)
          for (let x = 0; x < 16; x++) {
            const dx = Math.abs(x - 7.5);
            const dy = Math.abs(y - 7.5);
            const d = dx + dy;
            if (dx < 2 && dy < 2) rect(ctx, tx + x, ty + y, 1, 1, C.wood4);
            else if (d < 7.2 && (dx < 2.2 || dy < 2.2)) rect(ctx, tx + x, ty + y, 1, 1, C.grey0);
            else if (Math.abs(dx - dy) < 1.1 && d < 11) rect(ctx, tx + x, ty + y, 1, 1, C.wood3);
            else if (d > 13) rect(ctx, tx + x, ty + y, 1, 1, C.grey0);
          }
        rect(ctx, tx, ty, 16, 1, C.grey1);
        rect(ctx, tx, ty, 1, 16, C.grey1);
      }
    speckle(ctx, 32, 32, r, [C.grey1, C.grey3], 0.08);
    return toTexture(canvas);
  });
}

/** The old bathroom's floor: hexagons gone grey. 2u. */
export function terrazzoFloor() {
  return cached("office-hex", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(523);
    rect(ctx, 0, 0, 32, 32, C.grey1);
    for (let y = 0, row = 0; y < 32; y += 4, row++)
      for (let x = (row % 2) * 2; x < 34; x += 4) rect(ctx, x % 32, y, 3, 3, r() < 0.1 ? C.grey3 : C.grey2);
    return toTexture(canvas);
  });
}

/** Backs of lever files and tied bundles, or with `books` a few real spines, one red. */
export function dossierSpines(W: number, H: number, seed: number, books: boolean) {
  return cached(`office-spines-${W}x${H}-${seed}-${books}`, () => {
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(seed + 541);
    rect(ctx, 0, 0, W, H, C.ink2);
    let x = 0;
    let n = 0;
    while (x < W) {
      if (books) {
        const w = 2 + Math.floor(r() * 3);
        const h = H - Math.floor(r() * 3);
        const red = n === 4;
        rect(
          ctx,
          x,
          H - h,
          w - 1,
          h,
          red ? C.red4 : [C.wood2, C.green2, C.blue1, C.wood4, C.ink4][Math.floor(r() * 5)]!,
        );
        rect(ctx, x, H - h + 2, w - 1, 1, red ? C.brass3 : C.brass1);
        x += w;
      } else if (r() < 0.68) {
        // lever file: cloth back, label, finger hole
        const w = 5;
        rect(ctx, x, 0, w - 1, H, [C.grey5, C.grey5, C.grey2, C.ink4, C.green3, C.blue1][Math.floor(r() * 6)]!);
        rect(ctx, x + 1, 2, w - 3, Math.max(2, H - 7), C.grey6);
        rect(ctx, x + 1, 3, w - 3, 1, C.grey1);
        rect(ctx, x + 1, H - 3, 1, 1, C.ink1);
        x += w;
      } else {
        // a bundle in manila, tied with tape
        const w = 4 + Math.floor(r() * 4);
        const top = Math.floor(r() * 3);
        for (let i = 0; i < w - 1; i++) rect(ctx, x + i, top, 1, H - top, i % 2 ? C.wood7 : C.wood6);
        rect(ctx, x, Math.floor(H * 0.55), w - 1, 1, C.red3);
        x += w;
      }
      n++;
    }
    return toTexture(canvas, false);
  });
}

/** Roofs of the old town at half past four in February, the Mecsek and its tower. */
export function roofsDusk(seed: number) {
  return cached("office-roofs-" + seed, () => {
    const W = 38;
    const H = 50;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(557 + seed);
    rect(ctx, 0, 0, W, H, C.blue1);
    rect(ctx, 0, 14, W, 8, C.blue2);
    rect(ctx, 0, 21, W, 4, C.blue3);
    for (let x = 0; x < W; x++) rect(ctx, x, 24 - Math.round(3 * Math.sin((x + seed * 20) / 15)), 1, H, C.ink4);
    if (seed === 1) {
      rect(ctx, 24, 9, 1, 14, C.ink3);
      rect(ctx, 23, 13, 3, 2, C.ink3);
      rect(ctx, 24, 8, 1, 1, C.red5);
    }
    let x = -3;
    while (x < W) {
      const w = 13 + Math.floor(r() * 8);
      const y = 29 + Math.floor(r() * 6);
      rect(ctx, x, y, w, 9, C.wood2);
      for (let i = 0; i < w; i += 2) rect(ctx, x + i, y + 1, 1, 8, C.wood1);
      // what is left of the snow
      rect(ctx, x, y, w - 1, 1, C.blue4);
      rect(ctx, x + 2, y + 1, Math.floor(w * 0.4), 2, C.blue3);
      rect(ctx, x + w - 5, y - 4, 2, 4, C.wood3);
      rect(ctx, x, y + 9, w, H, C.ink3);
      for (let wx = x + 2; wx < x + w - 3; wx += 5) rect(ctx, wx, y + 12, 2, 4, r() < 0.5 ? C.brass2 : C.ink1);
      x += w;
    }
    return toTexture(canvas, false);
  });
}
