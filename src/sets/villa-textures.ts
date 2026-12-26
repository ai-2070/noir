/** Procedural textures of the Buenos Aires villa. OWNER: lane C4. */
import { C } from "../engine/palette";
import { drawPixelText, textWidth } from "../engine/pixelFont";
import { cached, line, makeCanvas, rect, rng, speckle, toTexture, WALL_H, TPU } from "../engine/textures";

const WH = Math.round(WALL_H * TPU);

/** Library: walnut boiserie below, worn ochre silk above, as in the Palacio Paz. 2u wide. */
export function libraryWall() {
  return cached("villa-library-wall", () => {
    const { canvas, ctx } = makeCanvas(32, WH);
    const r = rng(41);
    rect(ctx, 0, 0, 32, WH, C.brass0);
    speckle(ctx, 32, WH, r, [C.wood3], 0.1);
    // the damask: a pomegranate every unit, set half a drop apart
    for (const [x, y] of [
      [8, 10],
      [24, 18],
      [8, 26],
    ]) {
      for (const [dx, dy, w] of [
        [0, -3, 1],
        [-1, -2, 3],
        [-2, -1, 5],
        [-2, 0, 5],
        [-1, 1, 3],
        [0, 2, 1],
      ])
        rect(ctx, x + dx, y + dy, w, 1, C.brass1);
      rect(ctx, x, y - 1, 1, 2, C.wood3);
    }
    // cornice
    rect(ctx, 0, 0, 32, 5, C.wood2);
    rect(ctx, 0, 1, 32, 1, C.brass1);
    rect(ctx, 0, 5, 32, 1, C.wood0);
    // boiserie
    const top = 34;
    rect(ctx, 0, top, 32, WH - top, C.wood2);
    rect(ctx, 0, top, 32, 3, C.wood3);
    rect(ctx, 0, top, 32, 1, C.wood5);
    for (const px of [2, 18]) {
      rect(ctx, px, top + 7, 12, WH - top - 16, C.wood1);
      rect(ctx, px + 1, top + 8, 10, WH - top - 18, C.wood2);
      rect(ctx, px + 1, WH - 10, 11, 1, C.wood4);
      rect(ctx, px + 12, top + 8, 1, WH - top - 17, C.wood4);
      for (let i = 0; i < 9; i++)
        rect(ctx, px + 2 + Math.floor(r() * 7), top + 9 + Math.floor(r() * 24), 2, 1, C.wood3);
    }
    rect(ctx, 0, WH - 5, 32, 5, C.wood1);
    rect(ctx, 0, WH - 5, 32, 1, C.wood3);
    return toTexture(canvas);
  });
}

/** Vestibule: "símil piedra", stucco scored and tinted like Paris stone. 4u wide. */
export function hallWall() {
  return cached("villa-hall-wall", () => {
    const { canvas, ctx } = makeCanvas(32, WH);
    const r = rng(47);
    rect(ctx, 0, 0, 32, WH, C.grey3);
    speckle(ctx, 32, WH, r, [C.grey2, C.grey4], 0.09);
    for (let y = 8, row = 0; y < WH - 12; y += 10, row++) {
      rect(ctx, 0, y, 32, 1, C.grey2);
      rect(ctx, 0, y + 1, 32, 1, C.grey4);
      rect(ctx, row % 2 ? 8 : 24, y + 1, 1, 9, C.grey2);
    }
    rect(ctx, 0, 0, 32, 4, C.grey5);
    rect(ctx, 0, 4, 32, 2, C.grey2);
    rect(ctx, 0, WH - 12, 32, 12, C.grey2);
    rect(ctx, 0, WH - 12, 32, 1, C.grey5);
    rect(ctx, 0, WH - 4, 32, 4, C.ink5);
    return toTexture(canvas);
  });
}

/** White marble slabs with small black insets at the corners. 2u repeat. */
export function hallFloor() {
  return cached("villa-hall-floor", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(48);
    rect(ctx, 0, 0, 32, 32, C.grey4);
    speckle(ctx, 32, 32, r, [C.grey3, C.grey5], 0.08);
    for (const s of [0, 16]) {
      rect(ctx, s, 0, 1, 32, C.grey2);
      rect(ctx, 0, s, 32, 1, C.grey2);
    }
    line(ctx, 3, 12, 11, 5, C.grey3);
    line(ctx, 20, 29, 28, 24, C.grey3);
    for (const cx of [0, 16])
      for (const cy of [0, 16])
        for (let y = -3; y <= 3; y++)
          for (let x = -3; x <= 3; x++)
            if (Math.abs(x) + Math.abs(y) <= 3) rect(ctx, (cx + x + 32) % 32, (cy + y + 32) % 32, 1, 1, C.ink4);
    return toTexture(canvas);
  });
}

/** Bar room: smoky ochre-rose plaster over a waist of dark panels. */
export function barWall() {
  return cached("villa-bar-wall", () => {
    const { canvas, ctx } = makeCanvas(32, WH);
    const r = rng(42);
    rect(ctx, 0, 0, 32, WH, C.red1);
    speckle(ctx, 32, WH, r, [C.red0, C.wood2], 0.08);
    for (let x = 4; x < 32; x += 16) {
      for (let y = 8; y < 34; y += 9) {
        rect(ctx, x, y, 1, 3, C.dusk0);
        rect(ctx, x - 1, y + 1, 3, 1, C.dusk0);
      }
    }
    rect(ctx, 0, 0, 32, 4, C.wood2);
    rect(ctx, 0, 1, 32, 1, C.brass1);
    const top = 40;
    rect(ctx, 0, top, 32, WH - top, C.wood1);
    rect(ctx, 0, top, 32, 2, C.wood4);
    for (let x = 0; x < 32; x += 8) {
      rect(ctx, x + 1, top + 4, 6, WH - top - 10, C.wood2);
      rect(ctx, x + 1, top + 4, 1, WH - top - 10, C.wood3);
      rect(ctx, x + 7, top + 2, 1, WH - top - 2, C.wood0);
    }
    rect(ctx, 0, WH - 4, 32, 4, C.wood0);
    return toTexture(canvas);
  });
}

/** Waxed chevron parquet, the boards a hand wide and no two quite one colour. 2 × 3u. */
export function parquet() {
  return cached("villa-parquet", () => {
    const { canvas, ctx } = makeCanvas(32, 48);
    const r = rng(43);
    const tones = [C.wood3, C.wood3, C.wood3, C.wood4, C.wood3, C.wood3, C.wood3, C.wood3];
    for (let y = 0; y < 48; y++) {
      for (let x = 0; x < 32; x++) {
        const right = x >= 16;
        const t = (right ? y + (x - 16) : y - x + 48) % 48;
        const board = Math.floor(t / 6);
        rect(ctx, x, y, 1, 1, t % 6 === 0 ? C.wood2 : tones[(board * (right ? 3 : 5) + (right ? 1 : 0)) % 8]);
      }
    }
    for (const x of [0, 16]) rect(ctx, x, 0, 1, 48, C.wood2);
    speckle(ctx, 32, 48, r, [C.wood3], 0.04);
    return toTexture(canvas);
  });
}

/** Diagonal chequered bar floor, worn low in contrast. 2u repeat. */
export function damero() {
  return cached("villa-damero", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(44);
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const a = Math.floor((x + y) / 16);
        const b = Math.floor((x - y + 32) / 16);
        rect(ctx, x, y, 1, 1, (a + b) % 2 ? C.ink3 : C.grey3);
        if ((x + y) % 16 === 0 || (x - y + 32) % 16 === 0) rect(ctx, x, y, 1, 1, C.ink4);
      }
    }
    speckle(ctx, 32, 32, r, [C.grey1, C.ink5], 0.05);
    return toTexture(canvas);
  });
}

/** Fogg's route on the wall: a chart, a red thread, brass pins. 40 x 26. */
export function routeMap() {
  return cached("villa-route-map", () => {
    const { canvas, ctx } = makeCanvas(44, 26);
    rect(ctx, 0, 0, 44, 26, C.brass0);
    rect(ctx, 1, 1, 42, 24, C.grey5);
    const land = (x: number, y: number, w: number, h: number) => rect(ctx, x, y, w, h, C.wood6);
    land(3, 6, 6, 5); // Europe edge and Britain
    land(2, 4, 2, 2);
    land(9, 11, 6, 8); // Africa
    land(13, 5, 12, 6);
    land(18, 11, 3, 5); // India
    land(24, 9, 4, 6);
    land(29, 6, 2, 4); // Japan
    land(34, 5, 7, 8); // Americas
    land(37, 13, 3, 3);
    land(38, 16, 4, 6);
    const route: [number, number][] = [
      [3, 5],
      [12, 11],
      [19, 14],
      [22, 13],
      [26, 14],
      [30, 9],
      [35, 9],
      [40, 8],
      [43, 7],
    ];
    for (let i = 1; i < route.length; i++) line(ctx, ...route[i - 1], ...route[i], C.red4);
    for (const [x, y] of route) {
      rect(ctx, x, y, 2, 2, C.brass3);
      rect(ctx, x, y + 1, 1, 1, C.wood2);
    }
    return toTexture(canvas, false);
  });
}

/** The back-bar mirror: cold glass, lamp ghosts and the far wall's clock. */
export function barMirror() {
  return cached("villa-mirror", () => {
    const W = 96;
    const H = 36;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(45);
    rect(ctx, 0, 0, W, H, C.blue0);
    rect(ctx, 0, H - 14, W, 14, C.ink4);
    speckle(ctx, W, H, r, [C.blue1, C.ink3], 0.08);
    for (const x of [12, 40, 80]) {
      line(ctx, x, H, x + 16, 0, C.blue2);
      line(ctx, x + 3, H, x + 19, 0, C.blue2);
      line(ctx, x + 9, H, x + 25, 0, C.blue1);
    }
    for (const x of [20, 72]) {
      rect(ctx, x, 7, 4, 3, C.brass2);
      rect(ctx, x + 1, 8, 2, 1, C.light);
      rect(ctx, x + 1, 10, 2, 5, C.brass0);
    }
    // reflected clock
    for (let y = -6; y <= 6; y++)
      for (let x = -6; x <= 6; x++)
        if (x * x + y * y <= 36) rect(ctx, 53 + x, 10 + y, 1, 1, x * x + y * y > 24 ? C.brass1 : C.grey4);
    line(ctx, 53, 10, 56, 8, C.ink1);
    line(ctx, 53, 10, 53, 14, C.ink1);
    return toTexture(canvas, false);
  });
}

/** A fileteado-style bar sign: scrolls, a flourish and the house name. */
export function filete() {
  return cached("villa-filete", () => {
    const W = 88;
    const H = 16;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.ink1);
    rect(ctx, 1, 1, W - 2, H - 2, C.brass2);
    rect(ctx, 2, 2, W - 4, H - 4, C.red1);
    const curl = (x: number, y: number, dx: number, dy: number, c: string) => {
      const pts = [
        [0, 0],
        [1, -1],
        [2, -2],
        [3, -2],
        [4, -1],
        [4, 0],
        [3, 1],
        [2, 0],
        [5, 2],
        [6, 2],
        [7, 1],
      ];
      for (const [px, py] of pts) rect(ctx, x + px * dx, y + py * dy, 1, 1, c);
    };
    curl(4, 7, 1, 1, C.brass3);
    curl(4, 9, 1, -1, C.green5);
    curl(W - 5, 7, -1, 1, C.brass3);
    curl(W - 5, 9, -1, -1, C.green5);
    // at sign size the 3x5 N reads as an M, so this one is drawn wider
    const N = ["10001", "11001", "10101", "10011", "10001"];
    const head = textWidth("ALDA", 2);
    const width = head + 2 + 5 + 2 + textWidth("A");
    const x = Math.floor((W / 2 - width) / 2);
    ctx.save();
    ctx.scale(2, 2);
    for (const [dy, color] of [
      [2, C.ink1],
      [1.5, C.light],
    ] as const) {
      drawPixelText(ctx, "ALDA", x, dy, color, 2);
      const nx = x + head + 2;
      ctx.fillStyle = color;
      N.forEach((row, j) =>
        [...row].forEach((bit, i) => bit === "1" && ctx.fillRect(nx + i, Math.round(dy) + j, 1, 1)),
      );
      drawPixelText(ctx, "A", nx + 7, dy, color);
    }
    ctx.restore();
    return toTexture(canvas, false);
  });
}

/** Framed photograph of a June evening, standing on the counter. */
export function barPhoto() {
  return cached("villa-bar-photo", () => {
    const { canvas, ctx } = makeCanvas(14, 10);
    rect(ctx, 0, 0, 14, 10, C.grey4);
    rect(ctx, 1, 1, 12, 8, C.grey1);
    rect(ctx, 1, 6, 12, 3, C.wood4);
    for (const x of [2, 5, 9]) {
      rect(ctx, x, 3, 2, 2, C.grey5);
      rect(ctx, x, 5, 3, 3, C.ink3);
    }
    rect(ctx, 11, 2, 2, 4, C.ink2);
    return toTexture(canvas, false);
  });
}

export function velvet() {
  return cached("villa-velvet", () => {
    const { canvas, ctx } = makeCanvas(16, 16);
    rect(ctx, 0, 0, 16, 16, C.red2);
    for (let x = 0; x < 16; x += 4) {
      rect(ctx, x, 0, 1, 16, C.red0);
      rect(ctx, x + 1, 0, 1, 16, C.red1);
      rect(ctx, x + 3, 0, 1, 16, C.red3);
    }
    return toTexture(canvas);
  });
}

/** A worn Persian carpet: border, corners, small all-over field, no medallion. */
export function carpet(w: number, h: number, field: "red" | "sand" = "red") {
  return cached(`villa-carpet-${w}-${h}-${field}`, () => {
    const W = Math.round(w * TPU);
    const H = Math.round(h * TPU);
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(W + H * 3);
    const [base, fleck, edge, flower] =
      field === "red" ? [C.red1, C.red2, C.ink4, C.wood6] : [C.wood4, C.wood5, C.red1, C.wood6];
    rect(ctx, 0, 0, W, H, edge);
    for (let i = 0; i < Math.max(W, H); i += 5) {
      for (const [x, y] of [
        [i, 2],
        [i, H - 4],
        [2, i],
        [W - 4, i],
      ])
        rect(ctx, x, y, 2, 2, i % 10 ? C.red3 : flower);
    }
    rect(ctx, 6, 6, W - 12, H - 12, flower);
    rect(ctx, 7, 7, W - 14, H - 14, base);
    for (let y = 10; y < H - 9; y += 6)
      for (let x = 10 + (((y / 6) % 2) | 0) * 4; x < W - 9; x += 8) {
        rect(ctx, x, y, 2, 1, fleck);
        rect(ctx, x, y - 1, 1, 3, (x + y) % 3 ? fleck : flower);
      }
    speckle(ctx, W, H, r, [C.ink3, base], 0.05);
    return toTexture(canvas, false);
  });
}

/** Veined marble: the chimneypiece in red-brown, the counters in grey-white. 2u. */
export function marble(kind: "red" | "white") {
  return cached(`villa-marble-${kind}`, () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(kind === "red" ? 71 : 72);
    const [base, dark, vein] = kind === "red" ? [C.red2, C.red1, C.wood7] : [C.grey5, C.grey4, C.grey3];
    rect(ctx, 0, 0, 32, 32, base);
    speckle(ctx, 32, 32, r, [dark], 0.16);
    for (let i = 0; i < 7; i++) {
      const x = Math.floor(r() * 32);
      const y = Math.floor(r() * 32);
      line(ctx, x, y, x + 5 + Math.floor(r() * 6), y + Math.floor(r() * 7) - 3, vein);
    }
    return toTexture(canvas);
  });
}

/**
 * What the library looks out on by night: the cemetery wall, the domes and the
 * angels of the family vaults, a cypress, the moon behind cloud. 2.4 × 3.2u.
 */
export function nightGarden() {
  return cached("villa-night-garden", () => {
    const W = 38;
    const H = 51;
    const { canvas, ctx } = makeCanvas(W, H);
    const sky = [C.ink3, C.blue0, C.blue0, C.blue1, C.blue1, C.blue2];
    for (let y = 0; y < H; y++) rect(ctx, 0, y, W, 1, sky[Math.min(5, Math.floor((y / 38) * 6))]);
    for (const [x, y, w] of [
      [2, 9, 13],
      [20, 13, 16],
      [8, 18, 10],
    ])
      rect(ctx, x, y, w, 1, C.blue2);
    const disc = (cx: number, cy: number, rad: number, c: string, half = false) => {
      for (let y = -rad; y <= (half ? 0 : rad); y++)
        for (let x = -rad; x <= rad; x++) if (x * x + y * y <= rad * rad + 1) rect(ctx, cx + x, cy + y, 1, 1, c);
    };
    disc(29, 7, 3, C.blue5);
    // a dome with its lantern and cross, a gabled vault, an angel on a column
    rect(ctx, 4, 32, 15, 14, C.ink4);
    disc(11, 31, 6, C.ink5, true);
    rect(ctx, 10, 21, 3, 4, C.ink5);
    rect(ctx, 11, 16, 1, 5, C.ink4);
    rect(ctx, 10, 18, 3, 1, C.ink4);
    rect(ctx, 5, 32, 13, 1, C.blue2);
    rect(ctx, 26, 27, 2, 17, C.grey3);
    rect(ctx, 25, 20, 4, 7, C.grey4);
    disc(27, 18, 1, C.grey5);
    rect(ctx, 23, 19, 2, 5, C.grey3);
    rect(ctx, 29, 19, 2, 5, C.grey3);
    for (let y = 0; y < 26; y++) rect(ctx, 34 - Math.floor(y / 8), 18 + y, 2 + Math.floor(y / 4), 1, C.ink2);
    // the wall
    rect(ctx, 0, 40, W, 11, C.grey1);
    rect(ctx, 0, 39, W, 1, C.grey3);
    for (let y = 43; y < H; y += 4) rect(ctx, 0, y, W, 1, C.grey0);
    return toTexture(canvas, false);
  });
}

/** Through the street door: the front garden, a lit lantern, wet flags. 1.9 × 3.4u. */
export function nightGate() {
  return cached("villa-night-gate", () => {
    const { canvas, ctx } = makeCanvas(30, 54);
    rect(ctx, 0, 0, 30, 54, C.ink3);
    rect(ctx, 0, 0, 30, 14, C.blue0);
    rect(ctx, 4, 20, 1, 24, C.ink1);
    for (let x = 0; x < 30; x += 3) rect(ctx, x, 27, 1, 15, C.ink1);
    rect(ctx, 0, 29, 30, 1, C.ink1);
    rect(ctx, 20, 18, 5, 26, C.grey1);
    rect(ctx, 20, 18, 1, 26, C.wood5);
    rect(ctx, 20, 12, 5, 6, C.brass2);
    rect(ctx, 21, 13, 3, 4, C.light);
    rect(ctx, 19, 11, 7, 1, C.ink1);
    rect(ctx, 0, 42, 30, 12, C.ink4);
    for (let y = 43; y < 54; y += 2) rect(ctx, 17 + (y % 4), y, 9 - (y % 3), 1, C.brass1);
    return toTexture(canvas, false);
  });
}

/** One of Aldana's framed steamer tickets. */
export function ticket(seed: number) {
  return cached(`villa-ticket-${seed}`, () => {
    const { canvas, ctx } = makeCanvas(8, 11);
    const r = rng(90 + seed);
    rect(ctx, 0, 0, 8, 11, C.grey5);
    rect(ctx, 1, 1, 6, 2, [C.red3, C.blue2, C.green3, C.wood5][seed % 4]);
    rect(ctx, 2, 4, 4, 1, C.ink4);
    rect(ctx, 1, 6, 3 + Math.floor(r() * 3), 1, C.grey2);
    rect(ctx, 1, 8, 5, 1, C.grey3);
    return toTexture(canvas, false);
  });
}

/**
 * Books as an old collection has them: long runs of one binding, calf, black and
 * parchment, two raised bands of gilt, a colour only here and there.
 */
export function oldBooks(w: number, h: number, seed: number) {
  return cached(`villa-books-${w.toFixed(2)}-${h.toFixed(2)}-${seed}`, () => {
    const W = Math.max(4, Math.round(w * TPU));
    const H = Math.round(h * TPU);
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(seed * 17 + 5);
    rect(ctx, 0, 0, W, H, C.ink1);
    const hides = [C.wood3, C.wood4, C.wood2, C.wood3, C.ink4, C.grey3, C.wood4, C.red2, C.green2];
    for (let x = 0; x < W;) {
      const run = 3 + Math.floor(r() * 6);
      const c = hides[Math.floor(r() * hides.length)];
      const tall = H - 1 - Math.floor(r() * 3);
      const bw = r() < 0.5 ? 2 : 3;
      for (let i = 0; i < run && x < W; i++, x += bw) {
        rect(ctx, x, H - tall, bw - 1, tall, c);
        rect(ctx, x, H - tall + 2, bw - 1, 1, C.brass1);
        if (tall > 6) rect(ctx, x, H - 3, bw - 1, 1, c === C.grey3 ? C.wood4 : C.brass0);
      }
      if (r() < 0.25) x += 2;
    }
    return toTexture(canvas, false);
  });
}

/** Hetzel's uniform red and gold, one title after another. */
export function verneRow(w: number, h: number, seed: number) {
  return cached(`villa-verne-${w}-${h}-${seed}`, () => {
    const W = Math.round(w * TPU);
    const H = Math.round(h * TPU);
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(1875 + seed);
    rect(ctx, 0, 0, W, H, C.ink1);
    for (let x = 0; x < W; x += 3) {
      const c = r() < 0.7 ? C.red3 : r() < 0.5 ? C.red4 : C.wood5;
      rect(ctx, x, 1, 2, H - 1, c);
      rect(ctx, x + 2, 1, 1, H - 1, C.red1);
      rect(ctx, x, 3, 2, 1, C.brass3);
      rect(ctx, x, H - 3, 2, 1, C.brass2);
    }
    return toTexture(canvas, false);
  });
}
