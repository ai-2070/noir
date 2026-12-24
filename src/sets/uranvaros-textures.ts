/** Painted surfaces of the Uránváros set: panel fronts, the sky, small print. */
import { C } from "../engine/palette";
import { rect, rng } from "../engine/textures";
import { mecsek, skyBands, surface } from "./pecs-centre-parts";
import { drawSignText, signTextWidth } from "./signs";

type Ctx = CanvasRenderingContext2D;

/** One window of a flat: white frame, two casements, sometimes a curtain or blind. */
function flatWindow(ctx: Ctx, x: number, y: number, w: number, h: number, r: () => number) {
  rect(ctx, x - 1, y - 1, w + 2, h + 2, C.grey6);
  rect(ctx, x, y, w, h, r() < 0.3 ? C.blue2 : C.blue1);
  rect(ctx, x, y, w, 2, C.ink4);
  const kind = r();
  if (kind < 0.25) rect(ctx, x, y + 2, Math.floor(w / 2), h - 2, C.grey4);
  else if (kind < 0.35) rect(ctx, x, y, w, Math.floor(h / 2), C.wood6);
  else if (kind < 0.42) rect(ctx, x + 2, y + h - 5, 3, 4, C.green3);
  else rect(ctx, x + 2, y + 3, 2, h - 6, C.blue3);
  rect(ctx, x + Math.floor(w / 2), y, 1, h, C.grey6);
  rect(ctx, x - 1, y + h + 1, w + 2, 1, C.grey2);
}

/**
 * A prefabricated front, `bays` wide and `floors` high above its ground floor.
 * Bays are 2.4u and storeys 2.2u unless said; the panel joints show as darker lines.
 */
export function panelTexture(
  key: string,
  bays: number,
  floors: number,
  wall: string,
  joint: string,
  seed: number,
  storey = 2.2,
) {
  return surface(`ur-panel-${key}-${bays}-${floors}-${seed}`, bays * 2.4, floors * storey, false, (ctx, W, H) => {
    const r = rng(seed);
    rect(ctx, 0, 0, W, H, wall);
    const bw = W / bays;
    const fh = H / floors;
    for (let f = 0; f < floors; f++) {
      const y = Math.round(f * fh);
      rect(ctx, 0, y, W, 1, joint);
      for (let b = 0; b < bays; b++) {
        const x = Math.round(b * bw);
        rect(ctx, x, y, 1, Math.ceil(fh), joint);
        flatWindow(ctx, x + 10, y + 9, Math.round(bw) - 20, Math.round(fh) - 17, r);
      }
      // damp streaks under the joints
      for (let i = 0; i < bays; i++) rect(ctx, Math.floor(r() * W), y + 1, 1, 2 + Math.floor(r() * 7), joint);
    }
  });
}

/** The ground floor: cellar windows, a plinth, garage-grey render. */
export function plinthTexture(w: number, h: number, seed: number) {
  return surface(`ur-plinth-${w}x${h}-${seed}`, w, h, false, (ctx, W, H) => {
    const r = rng(seed);
    rect(ctx, 0, 0, W, H, C.grey3);
    for (let i = 0; i < (W * H) / 40; i++)
      rect(ctx, Math.floor(r() * W), Math.floor(r() * H), 1, 1, r() < 0.5 ? C.grey2 : C.grey4);
    rect(ctx, 0, H - 8, W, 8, C.grey2);
    for (let x = 12; x < W - 14; x += 38) {
      rect(ctx, x, 14, 16, 12, C.grey6);
      rect(ctx, x + 1, 15, 14, 10, C.blue1);
      rect(ctx, x + 8, 15, 1, 10, C.grey6);
      rect(ctx, x + 2, H - 6, 10, 4, C.ink3);
    }
  });
}

/** A gable end laid with the estate's coloured tiling: hexagons in rows. */
export function gableTexture(w: number, h: number) {
  return surface(`ur-gable-${w}x${h}`, w, h, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey5);
    const r = rng(29);
    for (let row = 0; row * 9 < H; row++) {
      for (let col = 0; col * 12 < W + 12; col++) {
        const x = col * 12 - (row % 2) * 6;
        const y = row * 9;
        const band = (col + Math.floor(row / 2)) % 6;
        const tone = band < 2 ? (r() < 0.6 ? C.red4 : C.red5) : band === 2 ? C.dusk1 : r() < 0.5 ? C.grey5 : C.grey6;
        rect(ctx, x + 3, y, 5, 1, tone);
        rect(ctx, x + 1, y + 1, 9, 2, tone);
        rect(ctx, x, y + 3, 11, 3, tone);
        rect(ctx, x + 1, y + 6, 9, 1, tone);
        rect(ctx, x + 3, y + 7, 5, 1, tone);
      }
    }
    for (let y = 0; y < H; y += 35) rect(ctx, 0, y, W, 1, C.grey3);
  });
}

/** Words in the game's pixel capitals on their own plate, at their true size. */
export function words(text: string, fg: string, bg: string, scale = 1, pad = 3) {
  const w = (signTextWidth(text) + pad * 2) * scale;
  const h = 11 * scale;
  const map = surface(`ur-words-${text}-${fg}-${bg}-${scale}-${pad}`, w / 16, h / 16, false, (ctx) => {
    ctx.scale(scale, scale);
    rect(ctx, 0, 0, w / scale, h / scale, bg);
    drawSignText(ctx, text, pad, 4, fg);
  });
  return { map, w: w / 16, h: h / 16 };
}

/**
 * A card of several short lines, lettered at its own size and shown `scale`
 * times as large, so that it reads from the arrival view too.
 */
export function card(lines: string[], fg: string, bg: string, scale: number) {
  const widest = Math.max(...lines.map(signTextWidth));
  const w = widest + 4;
  const h = lines.length * 8 + 2;
  const map = surface(`ur-card-${lines.join("/")}-${fg}-${bg}`, w / 16, h / 16, false, (ctx) => {
    rect(ctx, 0, 0, w, h, bg);
    for (const [i, line] of lines.entries())
      drawSignText(ctx, line, 2 + Math.floor((widest - signTextWidth(line)) / 2), 3 + i * 8, fg);
  });
  return { map, w: (w / 16) * scale, h: (h / 16) * scale * 1.1 };
}

/** The timetable in its frame at a stop: a blue head over columns of minutes. */
export function timetableTexture(seed: number) {
  return surface(`ur-timetable-${seed}`, 1, 1.25, false, (ctx, W, H) => {
    const r = rng(seed);
    rect(ctx, 0, 0, W, H, C.grey6);
    rect(ctx, 0, 0, W, 4, C.blue2);
    rect(ctx, 0, H - 1, W, 1, C.grey3);
    for (let y = 6; y < H - 2; y += 2) {
      rect(ctx, 1, y, 2, 1, C.ink2);
      for (let x = 4; x < W - 1; x += 2) if (r() < 0.6) rect(ctx, x, y, 1, 1, C.grey2);
    }
  });
}

/** The panel of doorbells and names at a stairwell door. */
export function nameplatesTexture() {
  return surface("ur-names", 0.9, 1.25, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey4);
    rect(ctx, 0, 0, W, 1, C.grey6);
    for (let y = 2; y < H - 2; y += 3) {
      for (const x of [1, 8]) {
        rect(ctx, x, y, 4, 2, C.grey6);
        rect(ctx, x + 1, y + 1, 2, 1, C.ink3);
        rect(ctx, x + 5, y, 1, 2, C.ink2);
      }
    }
  });
}

/** A two-colour stencil on the transformer house: the old articulated bus. */
export function stencilTexture() {
  return surface("ur-stencil", 5.6, 2.8, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey5);
    const r = rng(2009);
    for (let i = 0; i < 160; i++) rect(ctx, Math.floor(r() * W), Math.floor(r() * H), 2, 1, C.grey4);
    const x = Math.floor(W / 2) - 33;
    const y = 4;
    rect(ctx, x, y, 40, 15, "#c4793f");
    rect(ctx, x + 45, y, 22, 15, "#c4793f");
    rect(ctx, x + 40, y + 2, 5, 12, C.ink1);
    for (const wx of [3, 12, 21, 30, 48, 57]) rect(ctx, x + wx, y + 3, 7, 6, C.ink1);
    rect(ctx, x, y + 11, 40, 1, C.ink1);
    rect(ctx, x + 45, y + 11, 22, 1, C.ink1);
    for (const wx of [5, 31, 53]) {
      rect(ctx, x + wx, y + 14, 8, 5, C.ink1);
      rect(ctx, x + wx + 3, y + 16, 2, 2, C.grey5);
    }
    // letters doubled, and trebled in height: the wall stands upright and the
    // camera looks down it, which all but halves what is painted there
    const label = "URÁNVÁROS";
    ctx.scale(2, 3);
    drawSignText(ctx, label, Math.floor((W / 2 - signTextWidth(label)) / 2), 10, C.ink1);
  });
}

export const SKY = { w: 84, h: 36 };

/** A clear February morning over the estate: thin cloud, hills, far blocks. */
export function skyTexture() {
  return surface(
    "ur-sky",
    SKY.w,
    SKY.h,
    false,
    (ctx, W, H) => {
      const horizon = Math.floor(H * 0.66);
      skyBands(ctx, W, horizon, [C.blue3, C.blue3, C.blue4, C.blue4, C.blue5, C.grey6]);
      const r = rng(14);
      for (let i = 0; i < 16; i++) {
        const x = Math.floor(r() * W);
        const y = Math.floor(r() * horizon * 0.55);
        const w = 24 + Math.floor(r() * 46);
        rect(ctx, x, y, w, 1, C.blue5);
        rect(ctx, x + 6, y + 1, w - 14, 1, C.grey6);
      }
      rect(ctx, 0, horizon, W, H - horizon, C.grey3);
      mecsek(
        ctx,
        W,
        H,
        horizon - 72,
        Math.floor(W * 0.64),
        { far: C.blue2, near: C.grey2, houses: [C.grey5, C.grey6, C.red3, C.wood6], lights: false },
        77,
      );
      // the rest of the estate, row behind row
      for (const [base, tone, tall, seed] of [
        [horizon + 14, C.grey4, 34, 3],
        [horizon + 30, C.grey3, 24, 4],
      ] as const) {
        const q = rng(seed);
        for (let x = -6; x < W; x += 22 + Math.floor(q() * 26)) {
          const tower = q() < 0.18;
          const w = tower ? 13 : 24 + Math.floor(q() * 20);
          const h = tower ? tall + 18 : 12 + Math.floor(q() * 12);
          rect(ctx, x, base - h, w, h + 30, tone);
          rect(ctx, x, base - h, w, 1, C.grey6);
          for (let wy = base - h + 3; wy < base - 2; wy += 4)
            for (let wx = x + 2; wx < x + w - 2; wx += 3) rect(ctx, wx, wy, 1, 2, C.blue1);
        }
      }
    },
    8,
  );
}

/*
 * The ground here is kept apart from the square's: warm and light where one
 * walks, dark where one does not, so a man in a grey coat is seen on it.
 */
function speckle(ctx: Ctx, W: number, H: number, seed: number, n: number, inks: string[]) {
  const r = rng(seed);
  for (let i = 0; i < n; i++)
    rect(
      ctx,
      Math.floor(r() * W),
      Math.floor(r() * H),
      1 + Math.floor(r() * 2),
      1,
      inks[Math.floor(r() * inks.length)]!,
    );
}

/** Pavement slabs gone sandy with a winter's grit. */
export function paveTexture() {
  return surface("ur-pave", 4, 4, true, (ctx, W, H) => {
    const r = rng(2014);
    rect(ctx, 0, 0, W, H, C.grey3);
    for (let row = 0; row < 8; row++) {
      let x = -Math.floor(r() * 10);
      while (x < W) {
        const w = 12 + Math.floor(r() * 8);
        rect(ctx, x, row * 8, w - 1, 7, [C.grey5, C.grey5, C.grey4, C.grey5][Math.floor(r() * 4)]!);
        x += w;
      }
    }
    speckle(ctx, W, H, 5, 90, [C.wood7, C.grey6, C.grey4]);
  });
}

/** The courtyard: pale trodden gravel, with February's straw in it. */
export function yardTexture() {
  return surface("ur-yard", 4, 4, true, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey4);
    speckle(ctx, W, H, 11, 420, [C.grey5, C.grey3, C.wood7, C.grey5]);
  });
}

/** The main road: dark, a little blue with the morning's wet. */
export function roadTexture() {
  return surface("ur-road", 4, 4, true, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.ink4);
    speckle(ctx, W, H, 23, 260, [C.ink3, C.grey0, C.ink5]);
  });
}
