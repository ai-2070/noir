/** Lettering and paper for the 2014 law office. OWNER: lane C6. */
import { C } from "../engine/palette";
import { cached, makeCanvas, rect, toTexture } from "../engine/textures";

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
