/** Lettering and paper for the 2014 law office. OWNER: lane C6. */
import { C } from "../engine/palette";
import { drawPixelText, textWidth } from "../engine/pixelFont";
import { cached, makeCanvas, rect, toTexture } from "../engine/textures";

type Ctx = CanvasRenderingContext2D;

/**
 * Lettering twice as tall as the font: an upright sign loses half its height to
 * the camera's pitch, so the glyphs are stretched to survive it. `y` is the top
 * of the capitals; accents need four free rows above.
 */
function centred(ctx: Ctx, text: string, w: number, y: number, color: string) {
  const { canvas, ctx: g } = makeCanvas(textWidth(text) + 2, 8);
  drawPixelText(g, text, 0, 2, color);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas, Math.floor((w - textWidth(text)) / 2), y - 4, canvas.width, 16);
}

/** M, N and K in three texels read as H, Π and H on a nameplate: here they get room. */
const WIDE: Record<string, string[]> = {
  K: ["1001", "1010", "1100", "1010", "1001"],
  M: ["10001", "11011", "10101", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001"],
};

/** Brass lettering for a desk. Two rows above the capitals are kept for accents, clear of the edge. */
export function deskPlateTexture(text: string) {
  return cached(`office-plate-${text}`, () => {
    const letters = [...text];
    const wide = letters.map((c) => WIDE[c]?.[0]!.length ?? 3);
    const W = wide.reduce((sum, w) => sum + w + 1, 3);
    const H = 11;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.ink1);
    rect(ctx, 1, 1, W - 2, H - 2, C.ink2);
    let x = 2;
    for (const [i, c] of letters.entries()) {
      const rows = WIDE[c];
      if (!rows) drawPixelText(ctx, c, x, 4, C.brass3);
      else
        for (const [y, row] of rows.entries()) {
          for (const [dx, on] of [...row].entries()) if (on === "1") rect(ctx, x + dx, 4 + y, 1, 1, C.brass3);
        }
      x += wide[i]! + 1;
    }
    return toTexture(canvas, false);
  });
}

/** The new board on the wall: the draft's words, on brass. 66 × 48 texels. */
export function plaqueTexture() {
  return cached("office-plaque", () => {
    const W = 66;
    const H = 48;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.brass0);
    rect(ctx, 1, 1, W - 2, H - 2, C.ink1);
    centred(ctx, "ÜGYVÉDI IRODA", W, 6, C.brass3);
    centred(ctx, "VÉDELEM", W, 20, C.grey6);
    centred(ctx, "BÜNTETŐÜGYEKBEN", W, 36, C.grey6);
    return toTexture(canvas, false);
  });
}

/** Frosted pane of the front door. 30 × 30 texels. */
export function doorSignTexture() {
  return cached("office-door", () => {
    const W = 30;
    const H = 30;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.grey4);
    for (let i = 0; i < 90; i++) rect(ctx, (i * 17) % W, (i * 11) % H, 1, 1, i % 2 ? C.grey3 : C.grey5);
    centred(ctx, "ÜGYVÉD", W, 5, C.ink1);
    centred(ctx, "IRODA", W, 19, C.ink1);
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
    centred(ctx, month, W, 4, C.grey6);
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

/** The label of an eight-year-old archive box. */
export function caseLabelTexture() {
  return cached("office-case-label", () => {
    const W = 33;
    const H = 9;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.grey5);
    centred(ctx, "2006/114", W, 2, C.red2);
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
