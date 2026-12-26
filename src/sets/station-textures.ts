/** Procedural textures of the county police headquarters. OWNER: lane C2. */
import { C } from "../engine/palette";
import { drawPixelText, textWidth } from "../engine/pixelFont";
import { cached, line, makeCanvas, rect, rng, speckle, toTexture, WALL_H, TPU } from "../engine/textures";

const WH = Math.round(WALL_H * TPU);

/**
 * The three finishes of the building: oil paint to shoulder height in the
 * corridor and the interview room, roller-patterned distemper in the offices.
 * 2u wide.
 */
export function stationWall(tone: "office" | "room" | "hall") {
  return cached("st-wall-" + tone, () => {
    const { canvas, ctx } = makeCanvas(32, WH);
    const r = rng({ office: 201, room: 207, hall: 209 }[tone]);
    if (tone === "office") {
      rect(ctx, 0, 0, 32, WH, C.grey4);
      // the roller's sprig, drifting a little where the painter overlapped
      for (let y = 6; y < WH - 6; y += 8)
        for (let x = 0; x < 32; x += 8) {
          const ox = x + ((y / 8) % 2 ? 4 : 0);
          rect(ctx, (ox + 1) % 32, y, 2, 1, C.skin0);
          rect(ctx, (ox + 2) % 32, y + 1, 1, 3, C.grey3);
          rect(ctx, (ox + 3) % 32, y + 2, 2, 1, C.grey5);
        }
      speckle(ctx, 32, WH, r, [C.grey3], 0.02);
      // hands and chair backs have rubbed it at one height
      for (let i = 0; i < 40; i++) rect(ctx, Math.floor(r() * 30), WH - 34 + Math.floor(r() * 9), 3, 1, C.grey3);
    } else {
      const upper = tone === "hall" ? C.grey4 : C.grey3;
      const lower = tone === "hall" ? C.green4 : C.grey1;
      rect(ctx, 0, 0, 32, WH, upper);
      speckle(ctx, 32, WH, r, [tone === "hall" ? C.grey3 : C.grey2], 0.04);
      const top = WH - 36;
      rect(ctx, 0, top, 32, 36, lower);
      rect(ctx, 0, top, 32, 1, C.ink4);
      rect(ctx, 0, top + 1, 32, 1, tone === "hall" ? C.green5 : C.grey2);
      speckle(ctx, 32, WH, r, [tone === "hall" ? C.green3 : C.grey0], 0.012);
      for (let i = 0; i < 9; i++) rect(ctx, Math.floor(r() * 30), top + 14 + Math.floor(r() * 8), 2, 1, C.grey2);
    }
    // a brown water stain under the cornice
    for (let i = 0; i < 14; i++) rect(ctx, 6 + Math.floor(r() * 12), 4 + Math.floor(r() * r() * 12), 1, 1, C.wood6);
    rect(ctx, 0, 0, 32, 3, C.grey5);
    rect(ctx, 0, 3, 32, 1, C.grey2);
    rect(ctx, 0, WH - 5, 32, 5, C.wood1);
    rect(ctx, 0, WH - 5, 32, 1, C.wood3);
    return toTexture(canvas);
  });
}

/** Institutional PVC: grey tiles in the interview room, one worn green sheet in the corridor. 2u repeat. */
export function linoleum(tone: "room" | "hall") {
  return cached("st-lino-" + tone, () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(tone === "hall" ? 211 : 213);
    if (tone === "hall") {
      rect(ctx, 0, 0, 32, 32, C.grey1);
      speckle(ctx, 32, 32, r, [C.grey2, C.ink5, C.grey0], 0.2);
      rect(ctx, 0, 0, 32, 1, C.grey0);
    } else {
      for (let y = 0; y < 2; y++)
        for (let x = 0; x < 2; x++) {
          rect(ctx, x * 16, y * 16, 16, 16, (x + y) % 2 ? C.grey0 : C.ink4);
          rect(ctx, x * 16, y * 16, 16, 1, C.ink3);
          rect(ctx, x * 16, y * 16, 1, 16, C.ink3);
        }
      speckle(ctx, 32, 32, r, [C.grey1, C.ink4], 0.09);
    }
    return toTexture(canvas);
  });
}

/** Oak blocks laid in herringbone, long past their last varnish. 2u repeat. */
export function herringbone() {
  return cached("st-parquet", () => {
    const S = 32;
    const { canvas, ctx } = makeCanvas(S, S);
    const r = rng(215);
    const tones = [C.wood3, C.wood4, C.wood4, C.wood3, "#6e3a22"];
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const col = Math.floor(x / 8);
        const t = (col % 2 ? x % 8 : 7 - (x % 8)) + y;
        const block = Math.floor((t % S) / 4);
        const q = rng(block * 7 + col * 31 + 3);
        const seam = t % 4 === 0 || x % 8 === 0;
        rect(ctx, x, y, 1, 1, seam ? C.wood2 : tones[Math.floor(q() * tones.length)]!);
      }
    speckle(ctx, S, S, r, [C.wood2, C.grey1], 0.05);
    return toTexture(canvas);
  });
}

/** The veneer front of an office cabinet: doors left and right, files behind glass between. */
export function cabinetFront(w: number, h: number) {
  return cached(`st-cabinet-${w}x${h}`, () => {
    const W = Math.round(w * TPU);
    const H = Math.round(h * TPU);
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(241);
    rect(ctx, 0, 0, W, H, C.wood4);
    for (let i = 0; i < W * 2; i++)
      rect(ctx, Math.floor(r() * W), Math.floor(r() * H), 1, 4 + Math.floor(r() * 12), r() < 0.5 ? C.wood5 : "#6e3a22");
    const a = Math.round(W * 0.34);
    const b = Math.round(W * 0.66);
    rect(ctx, a, 2, b - a, H - 6, C.ink2);
    for (let y = 4; y < H - 8; y += 12) {
      for (let x = a + 1; x < b - 2; x += 3) {
        const tall = 7 + Math.floor(r() * 3);
        rect(ctx, x, y + 10 - tall, 2, tall, [C.grey2, C.red2, C.green3, C.grey4, C.ink5][Math.floor(r() * 5)]!);
        rect(ctx, x, y + 12 - tall, 2, 2, C.grey5);
      }
      rect(ctx, a, y + 10, b - a, 1, C.wood5);
    }
    for (const x of [a - 1, b]) rect(ctx, x, 1, 1, H - 5, C.wood1);
    rect(ctx, a - 4, H / 2, 1, 5, C.brass2);
    rect(ctx, b + 3, H / 2, 1, 5, C.brass2);
    rect(ctx, 0, H - 4, W, 4, C.wood1);
    rect(ctx, 0, 0, W, 1, C.wood6);
    return toTexture(canvas, false);
  });
}

/** Lever-arch files shoulder to shoulder, the case numbers on their backs. */
export function binders(w: number, rows: number, seed: number) {
  return cached(`st-binders-${w}-${rows}-${seed}`, () => {
    const W = Math.round(w * TPU);
    const H = rows * 14;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(seed);
    rect(ctx, 0, 0, W, H, C.ink2);
    for (let row = 0; row < rows; row++) {
      for (let x = 1; x < W - 3; x += 4) {
        if (r() < 0.07) continue;
        const ink = [C.grey1, C.grey1, C.ink5, C.grey2, C.red2, C.green3, C.blue1][Math.floor(r() * 7)]!;
        rect(ctx, x, row * 14 + 1, 3, 12, ink);
        rect(ctx, x, row * 14 + 3, 3, 4, C.grey5);
        rect(ctx, x + 1, row * 14 + 4, 1, 2, C.grey2);
        rect(ctx, x + 1, row * 14 + 10, 1, 1, C.ink1);
      }
      rect(ctx, 0, row * 14 + 13, W, 1, C.wood5);
    }
    return toTexture(canvas, false);
  });
}

/** Buttoned leather, as the head of a department has on his door. */
export function quilted(w: number, h: number) {
  return cached(`st-quilt-${w}x${h}`, () => {
    const W = Math.round(w * TPU);
    const H = Math.round(h * TPU);
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, "#4e2619");
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const u = (x + y) % 8;
        const v = (x - y + H * 8) % 8;
        if (u === 0 || v === 0) rect(ctx, x, y, 1, 1, C.wood1);
        else if (u === 1 && v > 4) rect(ctx, x, y, 1, 1, "#8c4b2a");
        if (u === 0 && v === 0) rect(ctx, x, y, 1, 1, C.brass2);
      }
    for (const x of [0, W - 1]) rect(ctx, x, 0, 1, H, C.wood1);
    return toTexture(canvas, false);
  });
}

/** Thirty years of other people's pennants, pinned up solid. */
export function pennants(w: number, h: number) {
  return cached(`st-pennants-${w}x${h}`, () => {
    const W = Math.round(w * TPU);
    const H = Math.round(h * TPU);
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(251);
    rect(ctx, 0, 0, W, H, C.wood3);
    const inks = [C.red4, C.green4, C.blue2, C.grey6, C.brass2, C.red2, C.green3, C.blue3];
    for (let row = 0; row * 9 < H - 5; row++)
      for (let x = 1 - (row % 2) * 4; x < W - 6; x += 9) {
        const ink = inks[Math.floor(r() * inks.length)]!;
        const mark = inks[Math.floor(r() * inks.length)]!;
        const y = row * 9 + Math.floor(r() * 2);
        for (let i = 0; i < 9; i++) {
          const half = Math.max(0.5, 3.5 - i * 0.42);
          rect(ctx, Math.round(x + 3.5 - half), y + i, Math.round(half * 2), 1, i < 1 ? C.brass3 : ink);
        }
        rect(ctx, x + 2, y + 2, 3, 2, mark);
      }
    return toTexture(canvas, false);
  });
}

/** The corridor's board: faces with KÖRÖZÖTT over them, a duty roster, a fire plan. */
export function wantedBoard(w: number, h: number) {
  return cached(`st-wanted-${w}x${h}`, () => {
    const W = Math.round(w * TPU);
    const H = Math.round(h * TPU);
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(261);
    rect(ctx, 0, 0, W, H, C.green2);
    for (const [x, y] of [
      [1, 2],
      [10, 3],
      [1, 17],
    ] as const) {
      rect(ctx, x, y, 8, 12, C.grey6);
      rect(ctx, x, y, 8, 2, C.red4);
      rect(ctx, x + 2, y + 3, 4, 5, C.skin0);
      rect(ctx, x + 2, y + 3, 4, 1 + Math.floor(r() * 2), C.wood2);
      rect(ctx, x + 1, y + 8, 6, 1, C.ink4);
      rect(ctx, x + 1, y + 10, 5, 1, C.grey3);
    }
    rect(ctx, 11, 17, W - 13, H - 20, C.grey5);
    for (let y = 19; y < H - 5; y += 2) rect(ctx, 12, y, W - 16, 1, C.grey3);
    return toTexture(canvas, false);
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
    rect(ctx, 0, 0, W, H, C.ink2);
    rect(ctx, 0, 1, W, H - 2, C.grey5);
    rect(ctx, 0, 1, W, 7, C.green5);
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

/** April 2006 on a free calendar from a petrol station: a picture, a month, the days. */
export function calendar(month: string, mark: number) {
  return cached(`st-cal-${month}-${mark}`, () => {
    const W = 18;
    const H = 32;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.grey6);
    // the pumps under their canopy, at dusk
    rect(ctx, 1, 1, W - 2, 8, C.blue2);
    rect(ctx, 1, 6, W - 2, 3, C.ink4);
    rect(ctx, 3, 3, 12, 2, C.brass3);
    for (const x of [5, 9, 12]) rect(ctx, x, 5, 1, 3, C.red4);
    rect(ctx, 0, 10, W, 8, C.blue1);
    drawPixelText(ctx, month, Math.floor((W - textWidth(month)) / 2), 12, C.grey6);
    for (let d = 1; d <= 30; d++) {
      const col = (d + 4) % 7;
      const row = Math.floor((d + 4) / 7);
      const x = 2 + col * 2;
      const y = 19 + row * 2;
      rect(ctx, x, y, 1, 1, col >= 5 ? C.red3 : C.grey2);
      if (d === mark) rect(ctx, x - 1, y - 1, 3, 3, C.red4);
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
