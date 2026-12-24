/** Procedural textures of the county police headquarters. OWNER: lane C2. */
import { C } from "../engine/palette";
import { drawPixelText, textWidth } from "../engine/pixelFont";
import { cached, line, makeCanvas, rect, rng, speckle, toTexture, WALL_H, TPU } from "../engine/textures";

const WH = Math.round(WALL_H * TPU);

/** Institutional wall: olive oil paint to head height, yellowed plaster above. 2u wide. */
export function stationWall(tone: "office" | "room") {
  return cached("st-wall-" + tone, () => {
    const { canvas, ctx } = makeCanvas(32, WH);
    const r = rng(tone === "office" ? 201 : 207);
    const upper = tone === "office" ? C.grey3 : C.grey2;
    const lower = tone === "office" ? C.green3 : C.green2;
    const edge = tone === "office" ? C.green4 : C.green3;
    rect(ctx, 0, 0, 32, WH, upper);
    speckle(ctx, 32, WH, r, [tone === "office" ? C.grey2 : C.grey1, C.wood6], 0.05);
    // a brown water stain under the cornice
    for (let i = 0; i < 50; i++) rect(ctx, 6 + Math.floor(r() * 12), 4 + Math.floor(r() * r() * 12), 1, 1, C.wood5);
    rect(ctx, 0, 0, 32, 3, C.grey4);
    rect(ctx, 0, 3, 32, 1, C.grey1);
    const top = WH - 36;
    rect(ctx, 0, top, 32, 36, lower);
    rect(ctx, 0, top, 32, 1, C.ink2);
    rect(ctx, 0, top + 1, 32, 1, edge);
    speckle(ctx, 32, WH, r, [C.green1], 0.01);
    // chips in the paint where chair backs have hit it
    for (let i = 0; i < 9; i++) rect(ctx, Math.floor(r() * 30), top + 14 + Math.floor(r() * 8), 2, 1, C.grey2);
    rect(ctx, 0, WH - 5, 32, 5, C.wood1);
    rect(ctx, 0, WH - 5, 32, 1, C.wood3);
    return toTexture(canvas);
  });
}

/** Worn linoleum squares. 2u repeat. */
export function linoleum(tone: "office" | "room") {
  return cached("st-lino-" + tone, () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(tone === "office" ? 211 : 213);
    const a = tone === "office" ? C.wood3 : C.grey0;
    const b = tone === "office" ? C.wood2 : C.ink4;
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        rect(ctx, x * 16, y * 16, 16, 16, (x + y) % 2 ? a : b);
        rect(ctx, x * 16, y * 16, 16, 1, C.ink3);
        rect(ctx, x * 16, y * 16, 1, 16, C.ink3);
      }
    speckle(ctx, 32, 32, r, tone === "office" ? [C.wood4, C.wood1, C.grey1] : [C.grey1, C.ink3], 0.09);
    return toTexture(canvas);
  });
}

/** The pinboard with the morning's case: photos, a red thread, typed slips. */
export function caseBoard() {
  return cached("st-board", () => {
    const W = 56;
    const H = 34;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(221);
    rect(ctx, 0, 0, W, H, C.wood4);
    rect(ctx, 1, 1, W - 2, H - 2, C.wood5);
    speckle(ctx, W, H, r, [C.wood4, C.wood6], 0.3);
    const photo = (x: number, y: number, kind: number) => {
      rect(ctx, x + 1, y + 1, 11, 13, C.wood2);
      rect(ctx, x, y, 11, 13, C.grey6);
      rect(ctx, x + 1, y + 1, 9, 9, C.ink4);
      if (kind === 0) {
        // the victim: round glasses, grey beard
        rect(ctx, x + 3, y + 3, 5, 5, C.skin0);
        rect(ctx, x + 3, y + 6, 5, 2, C.grey4);
        rect(ctx, x + 3, y + 4, 2, 1, C.ink1);
        rect(ctx, x + 6, y + 4, 2, 1, C.ink1);
      } else if (kind === 1) {
        // the partner: bald, thick moustache
        rect(ctx, x + 3, y + 3, 5, 6, C.skin0);
        rect(ctx, x + 3, y + 6, 5, 1, C.wood2);
        rect(ctx, x + 2, y + 9, 7, 1, C.green3);
      } else {
        // the shop: a ladder against shelves
        for (let i = 2; i < 9; i += 2) rect(ctx, x + 1, y + i, 9, 1, C.wood4);
        line(ctx, x + 3, y + 9, x + 5, y + 2, C.wood7);
        line(ctx, x + 7, y + 9, x + 6, y + 2, C.wood7);
      }
      rect(ctx, x + 5, y - 1, 1, 2, C.red4);
    };
    photo(4, 4, 0);
    photo(23, 3, 2);
    photo(42, 5, 1);
    for (const [x, y, w] of [
      [4, 22, 13],
      [22, 23, 11],
      [39, 22, 12],
    ]) {
      rect(ctx, x, y, w, 8, C.grey5);
      for (let l = 0; l < 3; l++) rect(ctx, x + 1, y + 1 + l * 2, w - 3 - Math.floor(r() * 4), 1, C.grey2);
    }
    line(ctx, 9, 4, 28, 3, C.red4);
    line(ctx, 28, 3, 47, 5, C.red4);
    drawPixelText(ctx, "?", 36, 16, C.red2);
    drawPixelText(ctx, "M.", 17, 17, C.ink2);
    return toTexture(canvas, false);
  });
}

/** A street map of the city centre: blocks, a ring road, one red pin. */
export function cityMap() {
  return cached("st-map", () => {
    const W = 48;
    const H = 34;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(231);
    rect(ctx, 0, 0, W, H, C.wood2);
    rect(ctx, 1, 1, W - 2, H - 2, C.grey5);
    rect(ctx, 1, 1, W - 2, 7, C.green5);
    speckle(ctx, W, 8, r, [C.green4], 0.25);
    for (let y = 9; y < H - 3; y += 5)
      for (let x = 3; x < W - 5; x += 7) rect(ctx, x, y, 4 + Math.floor(r() * 2), 3, C.grey4);
    line(ctx, 2, 20, 45, 17, C.brass2);
    line(ctx, 2, 21, 45, 18, C.brass2);
    line(ctx, 25, 8, 27, 32, C.grey6);
    line(ctx, 3, 30, 44, 27, C.blue3);
    rect(ctx, 24, 15, 3, 3, C.red4);
    rect(ctx, 25, 14, 1, 1, C.red5);
    drawPixelText(ctx, "PÉCS", 30, 27, C.ink3);
    return toTexture(canvas, false);
  });
}

/** April 2006 on a free calendar from a petrol station. */
export function calendar(month: string, mark: number) {
  return cached(`st-cal-${month}-${mark}`, () => {
    const W = 26;
    const H = 32;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.grey5);
    rect(ctx, 0, 0, W, 11, C.blue1);
    drawPixelText(ctx, month, Math.floor((W - textWidth(month)) / 2), 4, C.grey6);
    for (let d = 1; d <= 30; d++) {
      const col = (d + 4) % 7;
      const row = Math.floor((d + 4) / 7);
      const x = 2 + col * 3 + 1;
      const y = 14 + row * 4;
      rect(ctx, x, y, 2, 2, col >= 5 ? C.red3 : C.grey2);
      if (d === mark) {
        rect(ctx, x - 1, y - 1, 4, 1, C.red4);
        rect(ctx, x - 1, y + 2, 4, 1, C.red4);
        rect(ctx, x - 1, y, 1, 2, C.red4);
        rect(ctx, x + 2, y, 1, 2, C.red4);
      }
    }
    return toTexture(canvas, false);
  });
}

/** The one-way mirror: black glass with a faint sheen. */
export function mirrorGlass() {
  return cached("st-mirror", () => {
    const W = 56;
    const H = 24;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.blue0);
    rect(ctx, 0, H - 7, W, 7, C.ink2);
    for (let i = 0; i < H; i++) {
      rect(ctx, 8 + H - i, i, 5, 1, C.blue1);
      rect(ctx, 17 + H - i, i, 2, 1, C.blue1);
    }
    // a lamp and a bald head, mirrored
    rect(ctx, 40, 6, 6, 2, C.brass1);
    rect(ctx, 42, 8, 2, 8, C.ink4);
    rect(ctx, 22, 13, 7, 6, C.ink3);
    rect(ctx, 19, 19, 13, 5, C.ink3);
    return toTexture(canvas, false);
  });
}

/** Cardboard with a typed label and tape. */
export function boxLabel(text: string) {
  return cached("st-box-" + text, () => {
    const W = textWidth(text) + 6;
    const H = 11;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.wood6);
    rect(ctx, 1, 2, W - 2, H - 4, C.grey5);
    drawPixelText(ctx, text, 3, 3, C.ink2);
    return toTexture(canvas, false);
  });
}
