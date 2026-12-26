/**
 * Textures of the antiquarian's shop: the herringbone floor, the plaster, what
 * can be seen of Jókai tér and the courtyard, and the small things painted flat.
 * The views follow docs/reference/pecs.md: from the door the yellow Elefántos
 * ház is straight across, the limestone fountain lies in the middle ground and
 * its channel runs right (south) to a basin. There is no statue on the square.
 */
import * as THREE from "three";
import { toonGradient } from "../engine/materials";
import { C } from "../engine/palette";
import { drawPixelText, textWidth } from "../engine/pixelFont";
import { cached, line, makeCanvas, rect, rng, speckle, toTexture, WALL_H } from "../engine/textures";
import { drawSignText, signTextWidth } from "./signs";

type Ctx = CanvasRenderingContext2D;

const WALL_TEX_H = Math.round(WALL_H * 16);

/** Oiled oak parquet laid in zigzags. 2u repeat. */
export function parquetTexture() {
  return cached("shop-parquet", () => {
    const S = 32;
    const { canvas, ctx } = makeCanvas(S, S);
    // close tones and a soft joint: the floor is the ground people read against
    const tones = [C.wood3, C.wood3, C.wood4, C.wood3, C.wood3];
    for (let x = 0; x < S; x++) {
      const col = Math.floor(x / 8);
      const lx = x % 8;
      for (let y = 0; y < S; y++) {
        const run = (y + (col % 2 ? 8 - lx : lx)) % S;
        const plank = Math.floor(run / 4);
        const tone = tones[(plank * 7 + col * 3) % tones.length];
        rect(ctx, x, y, 1, 1, run % 4 === 0 ? C.wood2 : tone);
      }
      if (lx === 0) rect(ctx, x, 0, 1, S, C.wood2);
    }
    speckle(ctx, S, S, rng(5), [C.wood2, C.wood4], 0.03);
    return toTexture(canvas);
  });
}

/** The back store's worn cement tiles. 2u repeat. */
export function tileTexture() {
  return cached("shop-tiles", () => {
    const S = 32;
    const { canvas, ctx } = makeCanvas(S, S);
    const r = rng(17);
    for (let ty = 0; ty < 4; ty++) {
      for (let tx = 0; tx < 4; tx++) {
        rect(ctx, tx * 8, ty * 8, 8, 8, (tx + ty) % 2 ? C.grey1 : C.grey0);
        rect(ctx, tx * 8, ty * 8, 8, 1, C.ink4);
        rect(ctx, tx * 8, ty * 8, 1, 8, C.ink4);
      }
    }
    speckle(ctx, S, S, r, [C.ink4, C.grey2, C.wood2], 0.08);
    return toTexture(canvas);
  });
}

/** Old ochre distemper over a dark panelled dado. */
export function shopWallTexture() {
  return cached("shop-wall", () => {
    const W = 32;
    const H = WALL_TEX_H;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(71);
    rect(ctx, 0, 0, W, H, C.wood5);
    speckle(ctx, W, H, r, [C.wood4, C.wood4, C.wood6], 0.09);
    // picture rail and crown
    rect(ctx, 0, 0, W, 3, C.wood2);
    rect(ctx, 0, 3, W, 1, C.wood6);
    rect(ctx, 0, 9, W, 1, C.wood3);
    // dado
    const top = H - 24;
    rect(ctx, 0, top, W, 24, C.wood2);
    rect(ctx, 0, top, W, 2, C.wood4);
    rect(ctx, 0, top + 2, W, 1, C.wood1);
    for (let x = 2; x < W; x += 16) {
      rect(ctx, x, top + 6, 12, 1, C.wood1);
      rect(ctx, x, top + 6, 1, 13, C.wood1);
      rect(ctx, x + 1, top + 19, 12, 1, C.wood3);
      rect(ctx, x + 12, top + 7, 1, 12, C.wood3);
    }
    rect(ctx, 0, H - 3, W, 3, C.wood1);
    return toTexture(canvas);
  });
}

/** Whitewash gone grey in the store behind the shelves, with a damp patch. */
export function storeWallTexture() {
  return cached("shop-store-wall", () => {
    const W = 48;
    const H = WALL_TEX_H;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(83);
    rect(ctx, 0, 0, W, H, C.grey2);
    speckle(ctx, W, H, r, [C.grey1, C.grey3, C.grey1], 0.12);
    for (let i = 0; i < 180; i++) {
      const x = 14 + Math.floor(r() * r() * 26);
      rect(ctx, x, H - 30 + Math.floor(r() * 24), 1, 1, C.grey1);
    }
    let cx = 30;
    for (let y = 8; y < 34; y += 3) {
      const nx = cx + Math.floor(r() * 5) - 2;
      line(ctx, cx, y, nx, y + 3, C.grey0);
      cx = nx;
    }
    rect(ctx, 0, H - 9, W, 9, C.ink4);
    rect(ctx, 0, H - 9, W, 1, C.grey1);
    return toTexture(canvas);
  });
}

// ---------------------------------------------------------------------------
// Unlit pictures: the world outside the glass
// ---------------------------------------------------------------------------

const viewCache = new Map<string, THREE.MeshBasicMaterial>();

/** A painted view that lights cannot touch; `boost` compensates for the tonemap. */
export function viewMaterial(key: string, texture: () => THREE.Texture, boost: number) {
  let m = viewCache.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({
      map: texture(),
      color: new THREE.Color(boost, boost, boost),
      toneMapped: false,
    });
    viewCache.set(key, m);
  }
  return m;
}

function sky(ctx: Ctx, w: number, h: number, night: boolean) {
  const bands = night ? [C.ink2, C.ink3, C.blue0, C.blue0] : [C.blue1, C.blue2, C.blue3, C.dusk1];
  bands.forEach((c, i) => rect(ctx, 0, Math.floor((h * i) / bands.length), w, Math.ceil(h / bands.length), c));
}

/** Split limestone slabs in a grid of small setts, still wet in 2006. */
function paving(ctx: Ctx, x: number, y: number, w: number, h: number, night: boolean) {
  rect(ctx, x, y, w, h, night ? C.blue1 : C.grey5);
  const r = rng(y * 7 + w);
  for (let gy = y; gy < y + h; gy += 4) rect(ctx, x, gy, w, 1, night ? C.blue0 : C.grey3);
  for (let gx = x + 3; gx < x + w; gx += 7) rect(ctx, gx, y, 1, h, night ? C.blue0 : C.grey3);
  for (let i = 0; i < (w * h) / 14; i++) {
    const px = x + Math.floor(r() * w);
    const py = y + Math.floor(r() * h);
    rect(ctx, px, py, 2, 1, night ? C.blue2 : r() < 0.5 ? C.grey6 : C.grey4);
  }
}

/** A dark louvred shutter pair round a narrow window. */
function shuttered(ctx: Ctx, x: number, y: number, night: boolean, lit = false) {
  rect(ctx, x, y, 2, 6, night ? C.ink1 : C.wood1);
  rect(ctx, x + 5, y, 2, 6, night ? C.ink1 : C.wood1);
  rect(ctx, x + 2, y, 3, 6, lit ? C.brass3 : night ? C.ink2 : C.blue0);
  rect(ctx, x + 2, y + 2, 3, 1, night ? C.ink3 : C.grey3);
}

/** The bronze-turned-grey elephant on its bracket, facing out from the corner. */
function elephant(ctx: Ctx, x: number, y: number, night: boolean) {
  const body = night ? C.blue2 : C.grey2;
  rect(ctx, x + 1, y, 4, 3, body);
  rect(ctx, x, y, 2, 2, body);
  rect(ctx, x, y + 2, 1, 2, body);
  rect(ctx, x + 1, y + 3, 1, 1, body);
  rect(ctx, x + 4, y + 3, 1, 1, body);
  rect(ctx, x + 1, y + 1, 1, 1, night ? C.ink1 : C.grey6);
  rect(ctx, x, y + 4, 7, 1, C.ink1);
}

/** Elefántos ház as it stands across from the door. 22 x 24. */
function paintDoorView(ctx: Ctx, night: boolean) {
  const W = 22;
  sky(ctx, W, 9, night);
  // the steep hipped tile roof
  for (let i = 0; i < 6; i++) rect(ctx, 6 - i, 2 + i, 10 + i * 2, 1, night ? C.ink3 : i % 2 ? C.red3 : C.red4);
  rect(ctx, 0, 8, W, 1, night ? C.ink1 : C.wood2);
  rect(ctx, 0, 9, W, 11, night ? C.ink4 : C.wood7);
  shuttered(ctx, 7, 10, night);
  shuttered(ctx, 15, 10, night, night);
  rect(ctx, 0, 17, W, 1, night ? C.ink2 : C.wood6);
  rect(ctx, 8, 18, 3, 3, night ? C.ink1 : C.wood2);
  rect(ctx, 14, 18, 5, 2, night ? C.ink2 : C.blue0);
  elephant(ctx, 0, 9, night);
  paving(ctx, 0, 20, W, 4, night);
}

export function doorViewTexture(night: boolean) {
  return cached(`shop-door-view-${night}`, () => {
    const { canvas, ctx } = makeCanvas(22, 24);
    paintDoorView(ctx, night);
    return toTexture(canvas, false);
  });
}

export const WINDOW_VIEW = { w: 42, h: 44, beacon: { x: 36, y: 27 } };

/**
 * Through the shop window: the white house at Ferencesek utcája 2 with its
 * arched gate, the corner of Elefántos ház, the fountain and the channel.
 * JÓKAI is gilded on the outside of the glass, so it reads backwards here.
 */
export function windowViewTexture(night: boolean) {
  return cached(`shop-window-view-${night}`, () => {
    const { w: W, h: H } = WINDOW_VIEW;
    const { canvas, ctx } = makeCanvas(W, H);
    sky(ctx, W, 20, night);
    // white house, brown-framed windows
    rect(ctx, 0, 9, 19, 23, night ? C.blue0 : C.grey5);
    rect(ctx, 0, 8, 19, 1, night ? C.ink1 : C.wood2);
    for (const x of [2, 8, 14]) {
      rect(ctx, x, 12, 4, 6, night ? C.ink1 : C.wood3);
      rect(ctx, x + 1, 13, 2, 4, night ? C.ink3 : C.blue1);
    }
    // the big arched gate of dark coffered wood
    rect(ctx, 5, 23, 9, 9, night ? C.ink1 : C.wood2);
    rect(ctx, 6, 22, 7, 1, night ? C.ink1 : C.wood2);
    rect(ctx, 8, 21, 3, 1, night ? C.ink1 : C.wood2);
    rect(ctx, 9, 23, 1, 9, night ? C.ink3 : C.wood4);
    for (const y of [25, 29]) rect(ctx, 6, y, 7, 1, night ? C.ink3 : C.wood1);
    // wall lantern and the red hydrant
    rect(ctx, 16, 21, 2, 3, night ? C.brass3 : C.ink2);
    rect(ctx, 1, 29, 2, 3, night ? C.red1 : C.red4);
    // corner of the yellow house
    for (let i = 0; i < 7; i++) rect(ctx, 31 - i, 8 + i, W, 1, night ? C.ink3 : i % 2 ? C.red3 : C.red4);
    rect(ctx, 25, 15, 17, 17, night ? C.ink4 : C.wood7);
    shuttered(ctx, 31, 18, night, night);
    rect(ctx, 25, 25, 17, 1, night ? C.ink2 : C.wood6);
    elephant(ctx, 22, 16, night);
    paving(ctx, 0, 32, W, H - 32, night);
    // the fountain: two heaved, flaking limestone forms and the channel south
    const stone = night ? C.blue3 : C.grey4;
    for (const [x, y, w] of [
      [12, 35, 7],
      [13, 34, 4],
      [20, 36, 5],
      [21, 35, 2],
    ]) {
      rect(ctx, x, y, w, 2, stone);
      rect(ctx, x, y + 1, w, 1, night ? C.blue1 : C.grey2);
    }
    line(ctx, 19, 37, 36, 41, night ? C.blue4 : C.blue3);
    rect(ctx, 35, 40, 6, 3, night ? C.blue1 : C.grey2);
    rect(ctx, 36, 41, 4, 1, night ? C.blue4 : C.blue3);
    if (night) {
      // the new cafe's folded umbrellas
      for (const x of [27, 32]) {
        rect(ctx, x, 27, 2, 6, C.ink3);
        rect(ctx, x, 33, 1, 3, C.ink1);
      }
    } else {
      // a patrol car let into the pedestrian square
      rect(ctx, 30, 30, 12, 4, C.grey6);
      rect(ctx, 33, 28, 8, 2, C.blue0);
      rect(ctx, 30, 32, 12, 1, C.blue2);
      rect(ctx, 31, 34, 2, 2, C.ink1);
      rect(ctx, 39, 34, 2, 2, C.ink1);
      rect(ctx, 35, 27, 3, 1, C.blue1);
    }
    // gilt lettering seen from behind
    ctx.save();
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
    const text = "JÓKAI";
    drawPixelText(ctx, text, Math.floor((W - textWidth(text)) / 2), 3, night ? C.brass1 : C.brass3);
    ctx.restore();
    return toTexture(canvas, false);
  });
}

/** The courtyard through the little barred window: galleries, drainpipe, a lit pension window. */
export function yardViewTexture(night: boolean) {
  return cached(`shop-yard-view-${night}`, () => {
    const W = 20;
    const H = 24;
    const { canvas, ctx } = makeCanvas(W, H);
    sky(ctx, W, 7, night);
    rect(ctx, 0, 6, W, 18, night ? C.ink3 : C.grey2);
    for (const y of [11, 18]) {
      rect(ctx, 0, y, W, 1, night ? C.ink1 : C.ink2);
      rect(ctx, 0, y + 3, W, 1, night ? C.blue0 : C.grey4);
      for (let x = 1; x < W; x += 2) rect(ctx, x, y, 1, 3, night ? C.ink1 : C.ink2);
    }
    rect(ctx, 3, 7, 3, 4, night ? C.ink1 : C.blue0);
    rect(ctx, 12, 7, 3, 4, night ? C.ink1 : C.brass2);
    rect(ctx, 17, 6, 1, 18, night ? C.ink1 : C.grey1);
    rect(ctx, 8, 19, 4, 5, night ? C.ink1 : C.wood2);
    return toTexture(canvas, false);
  });
}

// ---------------------------------------------------------------------------
// Flat details
// ---------------------------------------------------------------------------

export const CHALK = { w: 2.75, h: 3.75 };

/** The outline drawn round the body; the top of the canvas is the head end. */
export function chalkTexture() {
  return cached("shop-chalk", () => {
    const W = 44;
    const H = 60;
    const { canvas, ctx } = makeCanvas(W, H);
    const pts: [number, number][] = [
      [19, 2],
      [25, 2],
      [28, 6],
      [28, 11],
      [25, 14],
      [31, 16],
      [39, 14],
      [43, 8],
      [43, 14],
      [36, 21],
      [31, 23],
      [30, 33],
      [31, 45],
      [32, 57],
      [26, 58],
      [24, 46],
      [22, 37],
      [20, 45],
      [15, 50],
      [19, 56],
      [13, 58],
      [8, 50],
      [13, 41],
      [13, 30],
      [12, 22],
      [6, 30],
      [1, 33],
      [2, 27],
      [9, 17],
      [18, 14],
      [15, 11],
      [15, 6],
    ];
    pts.forEach(([x, y], i) => {
      const [nx, ny] = pts[(i + 1) % pts.length];
      line(ctx, x, y, nx, ny, C.grey5);
    });
    return toTexture(canvas, false);
  });
}

export function chalkMaterial() {
  let m = viewCache.get("chalk");
  if (!m) {
    // lit like the floor it lies on would be too dim to read; a touch of its own light
    m = new THREE.MeshBasicMaterial({
      map: chalkTexture(),
      color: new THREE.Color(0.42, 0.44, 0.5),
      alphaTest: 0.5,
      transparent: false,
      toneMapped: false,
    });
    viewCache.set("chalk", m);
  }
  return m;
}

/** A framed county map, the sort an antiquarian hangs on a shelf end. */
export function mapTexture() {
  return cached("shop-map", () => {
    const W = 26;
    const H = 20;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(19);
    rect(ctx, 0, 0, W, H, C.wood1);
    rect(ctx, 2, 2, W - 4, H - 4, C.wood7);
    speckle(ctx, W - 2, H - 2, r, [C.wood6, C.skin0], 0.2);
    for (const [x0, y0] of [
      [4, 5],
      [9, 14],
      [16, 4],
    ]) {
      let x = x0;
      let y = y0;
      for (let i = 0; i < 5; i++) {
        const nx = Math.min(22, x + 1 + Math.floor(r() * 3));
        const ny = Math.max(4, Math.min(15, y + Math.floor(r() * 5) - 2));
        line(ctx, x, y, nx, ny, i % 2 ? C.wood3 : C.red3);
        x = nx;
        y = ny;
      }
    }
    for (let i = 0; i < 6; i++) rect(ctx, 4 + Math.floor(r() * 17), 5 + Math.floor(r() * 10), 1, 1, C.ink2);
    rect(ctx, 0, 0, W, 1, C.brass1);
    return toTexture(canvas, false);
  });
}

/** A steel engraving in its pale mount: a church, a castle on its hill, or a botanical plate. */
export function engravingTexture(w: number, h: number, seed: number) {
  return cached(`shop-engraving-${w}x${h}-${seed}`, () => {
    const W = Math.max(6, Math.round(w * 16));
    const H = Math.max(6, Math.round(h * 16));
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(seed * 97 + 3);
    rect(ctx, 0, 0, W, H, C.grey5);
    rect(ctx, 1, 1, W - 2, H - 2, C.skin1);
    const ground = Math.round(H * 0.68);
    if (seed % 3 === 0) {
      // a stem and its leaves
      line(ctx, W / 2, 2, W / 2, H - 3, C.green2);
      for (let y = 3; y < H - 4; y += 2) {
        const reach = 1 + Math.floor(r() * (W / 2 - 2));
        rect(ctx, y % 4 ? W / 2 - reach : W / 2 + 1, y, reach, 1, y % 3 ? C.green3 : C.green4);
      }
      rect(ctx, W / 2 - 1, 2, 3, 2, C.red4);
    } else {
      rect(ctx, 2, 2, W - 4, H - 4, C.grey4);
      for (let x = 2; x < W - 2; x++) {
        const top = Math.round(ground - 2 - Math.sin((x / W) * Math.PI) * H * 0.16);
        rect(ctx, x, top, 1, H - 2 - top, C.grey2);
      }
      const tx = Math.floor(W * 0.4);
      rect(ctx, tx, Math.round(H * 0.28), 3, ground - Math.round(H * 0.28), C.grey0);
      rect(ctx, tx + 1, Math.round(H * 0.16), 1, 3, C.grey0);
      if (seed % 3 === 1) rect(ctx, tx + 3, Math.round(H * 0.45), Math.round(W * 0.25), 4, C.grey1);
      speckle(ctx, W - 2, H - 2, r, [C.grey3, C.grey1], 0.08);
    }
    rect(ctx, 0, 0, W, 1, C.grey6);
    return toTexture(canvas, false);
  });
}

const wornCache = new Map<string, THREE.MeshToonMaterial>();

/**
 * Where thirty years of customers walked: whole staves of the parquet trodden
 * pale, thickest in the middle of the lane. Drawn in step with parquetTexture(),
 * so it has to be told where on the floor (its middle, in units) it will lie.
 */
export function wornMaterial(w: number, d: number, cx: number, cz: number) {
  const key = `worn-${w}x${d}@${cx},${cz}`;
  let m = wornCache.get(key);
  if (!m) {
    const W = Math.round(w * 16);
    const H = Math.round(d * 16);
    const { canvas, ctx } = makeCanvas(W, H);
    const x0 = Math.round((cx - w / 2) * 16) + 3200;
    const y0 = Math.round((cz - d / 2) * 16) + 3200;
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const x = x0 + i;
        const y = y0 + j;
        const col = Math.floor(x / 8);
        const lx = x % 8;
        const run = y + (col % 2 ? 8 - lx : lx);
        if (lx === 0 || run % 4 === 0) continue;
        // one answer for the whole stave, taken at its own middle
        const stave = Math.floor(run / 4);
        const mx = (col * 8 + 4 - x0) / W - 0.5;
        const my = (stave * 4 - 2 - y0) / H - 0.5;
        const wear = 1.05 - Math.max((Math.abs(mx) * 2) ** 2, (Math.abs(my) * 2) ** 5);
        const luck = rng(col * 977 + stave * 13)();
        if (luck < wear * 0.8) rect(ctx, i, j, 1, 1, luck < wear * 0.18 ? C.wood5 : C.wood4);
      }
    }
    m = new THREE.MeshToonMaterial({ map: toTexture(canvas, false), gradientMap: toonGradient(), alphaTest: 0.5 });
    wornCache.set(key, m);
  }
  return m;
}

/** White enamel plate with the word for the courtyard and an arrow. */
export function yardSignTexture() {
  return cached("shop-yard-sign", () => {
    const W = signTextWidth("UDVAR") + 14;
    const H = 11;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.blue0);
    rect(ctx, 1, 1, W - 2, H - 2, C.grey6);
    drawSignText(ctx, "UDVAR", 3, 3, C.blue0);
    const x = W - 9;
    rect(ctx, x, 5, 6, 1, C.red3);
    rect(ctx, x + 3, 3, 1, 5, C.red3);
    rect(ctx, x + 4, 4, 1, 3, C.red3);
    return toTexture(canvas, false);
  });
}

/** Eight years of dust: sparse pale flecks to lay over floor and furniture. */
export function dustMaterial() {
  let m = viewCache.get("dust");
  if (!m) {
    const S = 64;
    const { canvas, ctx } = makeCanvas(S, S);
    const r = rng(29);
    for (let i = 0; i < 90; i++) rect(ctx, Math.floor(r() * S), Math.floor(r() * S), 1, 1, C.grey4);
    for (let i = 0; i < 5; i++) rect(ctx, Math.floor(r() * S), Math.floor(r() * S), 2, 1, C.grey5);
    m = new THREE.MeshBasicMaterial({
      map: toTexture(canvas),
      color: new THREE.Color(0.11, 0.13, 0.2),
      alphaTest: 0.5,
      toneMapped: false,
    });
    viewCache.set("dust", m);
  }
  return m;
}

/** A cobweb strung across a corner, drawn in the top-left of its square. */
export function webMaterial() {
  let m = viewCache.get("web");
  if (!m) {
    const S = 24;
    const { canvas, ctx } = makeCanvas(S, S);
    for (const [x, y] of [
      [23, 1],
      [20, 11],
      [11, 20],
      [1, 23],
    ])
      line(ctx, 0, 0, x, y, C.grey4);
    for (const d of [7, 13, 19]) {
      line(ctx, d, 0, Math.round(d * 0.75), Math.round(d * 0.5), C.grey3);
      line(ctx, Math.round(d * 0.75), Math.round(d * 0.5), Math.round(d * 0.5), Math.round(d * 0.75), C.grey3);
      line(ctx, Math.round(d * 0.5), Math.round(d * 0.75), 0, d, C.grey3);
    }
    m = new THREE.MeshBasicMaterial({
      map: toTexture(canvas, false),
      color: new THREE.Color(0.13, 0.16, 0.24),
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    viewCache.set("web", m);
  }
  return m;
}
