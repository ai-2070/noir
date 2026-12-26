/**
 * The two photographs of the ch05 search puzzle, side by side: Weisz's funeral
 * in Pécs and Aldana's June evening. The tall man has a white streak at his
 * left temple: on the viewer's right when he faces the camera, on the viewer's
 * left in the mirror. OWNER: lane C4.
 */
import { C } from "../engine/palette";
import { line, rect, rng, speckle } from "../engine/textures";

type Ctx = CanvasRenderingContext2D;

export const PHOTO_W = 200;
export const PHOTO_H = 112;

export const PHOTO_TARGETS = [
  {
    x: 68,
    y: 24,
    w: 14,
    h: 30,
    found: "A hátsó sorban, egy fejjel a többiek fölött. A bal halántékán fehér tincs, a nyakában világos sál.",
  },
  {
    x: 143,
    y: 13,
    w: 16,
    h: 24,
    found: "A tükörben ugyanaz az arc. A tinccsel a túloldalon látszik, mert a tükör megfordítja.",
  },
  { x: 170, y: 84, w: 13, h: 9, found: "A pulton egy lapos skatulya: három fehér galamb." },
];

interface Man {
  coat: string;
  hair: string;
  skin?: string;
  /** Side of the white streak as seen by the viewer. */
  streak?: "left" | "right";
  scarf?: string;
  hat?: boolean;
  back?: boolean;
  glasses?: boolean;
}

/** A bust-and-coat figure: `x` is its centre, `top` the top of the head. */
function man(ctx: Ctx, x: number, top: number, bottom: number, o: Man) {
  const skin = o.skin ?? C.grey5;
  // shoulders and coat
  rect(ctx, x - 6, top + 11, 12, 2, o.coat);
  rect(ctx, x - 7, top + 13, 14, bottom - top - 13, o.coat);
  rect(ctx, x, top + 14, 1, bottom - top - 15, C.ink1);
  // head
  rect(ctx, x - 4, top + 1, 8, 9, o.back ? o.hair : skin);
  rect(ctx, x - 3, top, 6, 1, o.hair);
  rect(ctx, x - 4, top + 1, 8, 2, o.hair);
  rect(ctx, x - 5, top + 2, 1, 4, o.hair);
  rect(ctx, x + 4, top + 2, 1, 4, o.hair);
  if (o.back) {
    rect(ctx, x - 2, top + 9, 4, 2, skin);
  } else {
    rect(ctx, x - 2, top + 5, 1, 1, C.ink1);
    rect(ctx, x + 1, top + 5, 1, 1, C.ink1);
    rect(ctx, x - 1, top + 8, 2, 1, C.grey1);
    rect(ctx, x, top + 6, 1, 1, C.grey3);
    if (o.glasses) {
      rect(ctx, x - 3, top + 5, 3, 1, C.ink1);
      rect(ctx, x + 1, top + 5, 3, 1, C.ink1);
    }
  }
  if (o.streak) {
    const sx = o.streak === "right" ? x + 2 : x - 4;
    rect(ctx, sx, top, 2, 4, C.grey6);
    rect(ctx, sx + (o.streak === "right" ? 1 : 0), top + 4, 1, 2, C.grey6);
  }
  if (o.scarf) {
    rect(ctx, x - 3, top + 10, 6, 2, o.scarf);
    rect(ctx, x + 1, top + 12, 2, 9, o.scarf);
  }
  if (o.hat) {
    rect(ctx, x - 6, top + 1, 12, 2, C.ink2);
    rect(ctx, x - 3, top - 3, 6, 4, C.ink2);
    rect(ctx, x - 3, top, 6, 1, C.grey1);
  }
}

function funeral(ctx: Ctx) {
  rect(ctx, 0, 0, 96, PHOTO_H, C.grey6);
  rect(ctx, 3, 3, 90, 96, C.grey4);
  const r = rng(61);
  // a winter-bare spring sky, poplars, the cemetery wall
  for (const x of [10, 22, 84]) {
    for (let y = 8; y < 44; y += 2) {
      const w = Math.min(7, Math.floor((y - 6) / 4) + 1);
      rect(ctx, x - Math.floor(w / 2), y, w, 2, C.grey2);
    }
  }
  rect(ctx, 3, 40, 90, 14, C.grey3);
  for (let x = 6; x < 90; x += 12) rect(ctx, x, 40, 1, 14, C.grey2);
  rect(ctx, 3, 54, 90, 45, C.grey2);
  speckle(ctx, 96, 40, r, [C.grey5], 0.03);
  for (const [x, y] of [
    [9, 44],
    [30, 47],
    [56, 45],
  ]) {
    rect(ctx, x + 2, y, 2, 10, C.grey5);
    rect(ctx, x, y + 2, 6, 2, C.grey5);
  }
  // back row
  man(ctx, 20, 38, 70, { coat: C.grey0, hair: C.ink3, hat: true });
  man(ctx, 40, 40, 70, { coat: C.ink4, hair: C.grey1, glasses: true });
  man(ctx, 75, 27, 72, { coat: C.ink2, hair: C.ink1, streak: "right", scarf: C.grey5 });
  man(ctx, 58, 39, 70, { coat: C.grey0, hair: C.wood2 });
  // front row
  man(ctx, 14, 52, 92, { coat: C.ink2, hair: C.grey3, back: true });
  man(ctx, 32, 55, 92, { coat: C.ink3, hair: C.ink1 });
  man(ctx, 50, 53, 92, { coat: C.grey0, hair: C.grey5, glasses: true });
  man(ctx, 66, 57, 92, { coat: C.ink2, hair: C.wood2, back: true });
  man(ctx, 85, 54, 92, { coat: C.ink3, hair: C.grey1, hat: true });
  // the grave: mound, wreaths, ribbon
  rect(ctx, 16, 86, 62, 8, C.grey1);
  rect(ctx, 20, 84, 54, 2, C.grey1);
  for (let i = 0; i < 9; i++) {
    const x = 20 + i * 6;
    rect(ctx, x, 84 + (i % 2) * 2, 5, 4, C.ink4);
    rect(ctx, x + 1, 85 + (i % 2) * 2, 1, 1, C.grey6);
    rect(ctx, x + 3, 86 + (i % 2) * 2, 1, 1, C.grey5);
  }
  line(ctx, 40, 90, 56, 97, C.grey6);
  rect(ctx, 3, 99, 90, 10, C.grey6);
  caption(ctx, 7, 101, 36);
}

/** Handwriting under a print. */
function caption(ctx: Ctx, x: number, y: number, w: number) {
  const r = rng(w * 3 + x);
  let cx = x;
  while (cx < x + w) {
    const len = 3 + Math.floor(r() * 7);
    for (let i = 0; i < len; i++) rect(ctx, cx + i, y + 2 + Math.floor(r() * 3), 1, 1 + Math.floor(r() * 2), C.blue1);
    cx += len + 3;
  }
}

function bar(ctx: Ctx) {
  const x0 = 104;
  rect(ctx, x0, 0, 96, PHOTO_H, C.grey6);
  rect(ctx, x0 + 3, 3, 90, 96, C.wood2);
  // gilt-framed mirror
  rect(ctx, x0 + 7, 7, 82, 46, C.brass1);
  rect(ctx, x0 + 9, 9, 78, 42, C.blue0);
  for (const x of [118, 152]) {
    line(ctx, x, 50, x + 18, 9, C.blue1);
    line(ctx, x + 4, 50, x + 22, 9, C.blue1);
  }
  // the far wall's clock, seen reversed: hands as at twenty to two
  const cx = 176;
  const cy = 21;
  for (let y = -9; y <= 9; y++)
    for (let x = -9; x <= 9; x++) {
      const d = Math.hypot(x, y);
      if (d < 9.4) rect(ctx, cx + x, cy + y, 1, 1, d > 7.8 ? C.brass2 : C.grey6);
    }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    rect(ctx, cx + Math.round(Math.sin(a) * 6), cy - Math.round(Math.cos(a) * 6), 1, 1, C.ink2);
  }
  line(ctx, cx, cy, cx + 3, cy - 3, C.ink1); // short hand, towards the one (and a half)
  line(ctx, cx, cy, cx - 6, cy + 4, C.ink1); // long hand, at the eight
  // reflections: a lamp, the piano lid, and his face
  rect(ctx, 120, 14, 5, 4, C.brass3);
  rect(ctx, 122, 18, 1, 8, C.brass1);
  man(ctx, 150, 15, 51, { coat: C.ink2, hair: C.ink1, streak: "left", scarf: C.grey5 });
  // counter
  rect(ctx, x0 + 3, 72, 90, 4, C.brass1);
  rect(ctx, x0 + 3, 76, 90, 20, C.wood4);
  rect(ctx, x0 + 3, 96, 90, 3, C.wood1);
  // guests before the counter
  man(ctx, 118, 44, 99, { coat: C.red2, hair: C.wood2 });
  man(ctx, 134, 47, 99, { coat: C.grey1, hair: C.grey4, glasses: true });
  man(ctx, 162, 34, 99, { coat: C.ink2, hair: C.ink1, back: true });
  man(ctx, 188, 49, 99, { coat: C.green2, hair: C.grey5, glasses: true });
  // glasses, a bottle, and the three pigeons on the counter top
  for (const x of [126, 144, 150]) {
    rect(ctx, x, 82, 4, 6, C.blue4);
    rect(ctx, x + 1, 85, 2, 3, C.brass2);
  }
  rect(ctx, 108, 74, 5, 14, C.green3);
  rect(ctx, 109, 69, 3, 5, C.green3);
  rect(ctx, 171, 85, 11, 7, C.blue2);
  for (const [dx, dy] of [
    [2, 2],
    [5, 1],
    [8, 2],
  ]) {
    rect(ctx, 171 + dx - 1, 85 + dy + 1, 3, 1, C.grey6);
    rect(ctx, 171 + dx, 85 + dy, 1, 1, C.grey6);
  }
  rect(ctx, 171, 90, 11, 1, C.grey5);
  rect(ctx, x0 + 3, 99, 90, 10, C.grey6);
  caption(ctx, x0 + 7, 101, 28);
}

export function paintPhotos(ctx: CanvasRenderingContext2D) {
  rect(ctx, 0, 0, PHOTO_W, PHOTO_H, C.ink2);
  funeral(ctx);
  bar(ctx);
}
