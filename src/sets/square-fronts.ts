/**
 * Houses for Jókai tér, about four fifths of life size: a painter for whole street
 * fronts, storey by storey, and a builder that stands them up with their
 * flanks, cornices, sills and tiled roofs.
 */
import * as THREE from "three";
import type { Kit } from "../engine/kit";
import { toon } from "../engine/materials";
import { C } from "../engine/palette";
import { cached, line, makeCanvas, rect, rng, toTexture } from "../engine/textures";
import { hash, noise, paintTexels } from "./pecs-centre-parts";

type Ctx = CanvasRenderingContext2D;

/**
 * What a front has when nothing is said about it. For houses of another size
 * change these and the sizes at the top of square.ts; every moulding follows DETAIL.
 */
const DETAIL = 0.78;
const GROUND = 5.4;
const PANE: [w: number, h: number] = [1.6, 2.7];
const OPENING = 4.1;
const RISE = 4.5;
/** Between the top windows and the eaves. */
const ATTIC = 0.7;

/** Wall, its lighter mouldings and its shadow. */
export const TONES = {
  cream: [C.skin1, C.grey6, C.skin0],
  white: [C.grey6, C.light, C.grey5],
  chalk: [C.grey5, C.grey6, C.grey4],
  mint: [C.green5, C.grey5, C.green4],
  ochre: [C.wood7, C.skin1, C.wood6],
  yellow: [C.brass3, C.grey6, C.brass2],
  rose: [C.skin0, C.grey6, C.wood7],
  grey: [C.grey4, C.grey5, C.grey3],
  brown: [C.wood6, C.wood7, C.wood5],
} as const satisfies Record<string, readonly [string, string, string]>;
export type Tone = keyof typeof TONES;

/** What stands in a ground floor, by the middle of its opening. */
export interface Opening {
  x: number;
  w: number;
  h?: number;
  kind: "shop" | "door" | "gate" | "window" | "roller" | "arch";
  /** Colour of its joinery. */
  frame?: string;
}

export interface Front {
  w: number;
  h: number;
  tone: Tone;
  /** Height of the ground floor. */
  ground?: number;
  /** Upper floors above it. */
  floors?: number;
  bays: number;
  /** Window dressing: a bare opening, moulded with a hood, or shuttered. */
  dress?: "plain" | "hood" | "shutters";
  joinery?: string;
  /** Bands of rustication over the ground floor. */
  rustic?: boolean;
  openings?: Opening[];
  /** Panels with a rosette under the windows, as on No. 1. */
  aprons?: boolean;
  /** Width and height of the upper windows. */
  pane?: [w: number, h: number];
  /** Nobody is up behind it at night. */
  dark?: boolean;
  seed: number;
}

const GLASS = [C.blue0, C.ink4] as const;

/** Paints one opening with its frame, glass and a glint; sizes in texels. */
function glazing(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  frame: string,
  lit: boolean,
  bar: number,
  net: boolean,
) {
  rect(ctx, x, y, w, h, frame);
  const b = Math.max(1, bar);
  rect(ctx, x + b, y + b, w - b * 2, h - b * 2, lit ? C.brass2 : GLASS[0]);
  if (lit) rect(ctx, x + b, y + b, w - b * 2, Math.round(h * 0.4), C.brass3);
  else {
    rect(ctx, x + b, y + Math.round(h * 0.55), w - b * 2, Math.round(h * 0.45) - b, GLASS[1]);
    if (net) {
      rect(ctx, x + b, y + b, Math.round(w * 0.22), h - b * 2, C.grey3);
      rect(ctx, x + w - b - Math.round(w * 0.22), y + b, Math.round(w * 0.22), h - b * 2, C.grey3);
    }
    for (let i = 0; i < Math.min(w - b * 4, h * 0.4); i += 2)
      rect(ctx, x + b + 1 + i, y + Math.round(h * 0.46) - i, 2, Math.max(2, b * 2), C.blue2);
  }
  rect(ctx, x + Math.round(w / 2 - b / 2), y, b, h, frame);
  rect(ctx, x, y + Math.round(h * 0.34), w, b, frame);
}

/** The painted front of a house, `per` texels to the unit. */
export function frontTexture(f: Front, night: boolean, per = 16) {
  const key = `sq-front-${JSON.stringify(f)}-${night}-${per}`;
  return cached(key, () => {
    const W = Math.round(f.w * per);
    const H = Math.round(f.h * per);
    const { canvas, ctx } = makeCanvas(W, H);
    const u = (n: number) => Math.round(n * per);
    /** Mouldings and joinery. */
    const d = (n: number) => Math.round(n * DETAIL * per);
    const [base, light, dark] = TONES[f.tone];
    const r = rng(f.seed);
    const ground = f.ground ?? GROUND;
    const floors = f.floors ?? 1;
    const joinery = f.joinery ?? C.grey6;
    // plaster: broad soft stains, no specks, or it swims when it is far off
    paintTexels(ctx, W, H, (px, py) => {
      const n = noise((px / per) * 0.35, (py / per) * 0.22, f.seed);
      const low = Math.max(0, 1 - (H - py) / (per * 1.6));
      return n + (((px >> 1) + (py >> 1)) % 2) * 0.03 + low * 0.35 > 0.76 ? dark : base;
    });
    // eaves
    rect(ctx, 0, 0, W, d(0.35), light);
    rect(ctx, 0, d(0.35), W, d(0.25), dark);
    if (per >= 12) for (let x = 0; x < W; x += d(0.75)) rect(ctx, x, d(0.6), d(0.35), d(0.25), light);
    const top = H - u(ground);
    if (f.rustic) {
      rect(ctx, 0, top, W, u(ground), light);
      for (let y = top + d(0.9); y < H - d(1); y += d(0.9)) rect(ctx, 0, y, W, 2, dark);
    }
    // string course between shops and dwellings
    rect(ctx, 0, top - d(0.4), W, d(0.4), light);
    rect(ctx, 0, top, W, Math.max(1, d(0.15)), dark);

    const [ww, wh] = f.pane ?? PANE;
    const storey = (f.h - ground - ATTIC) / floors;
    const bay = f.w / f.bays;
    for (let fl = 0; fl < floors; fl++) {
      const sill = H - u(ground + fl * storey + (storey - wh) * 0.52);
      for (let i = 0; i < f.bays; i++) {
        const x = u((i + 0.5) * bay - ww / 2);
        const y = sill - u(wh);
        const w = u(ww);
        const h = u(wh);
        const m = Math.max(1, d(0.22));
        if (f.dress === "shutters") {
          rect(ctx, x - m, y - m, w + m * 2, h + m * 2, light);
          // closed louvres, or one leaf standing open
          const shut = r() < 0.72 || night;
          if (!shut) glazing(ctx, x, y, w, h, light, false, 2, false);
          const leaf = Math.round(w / 2);
          for (const s of shut ? [0, 1] : [0]) {
            rect(ctx, x + s * leaf, y, leaf, h, C.wood1);
            for (let ly = y + 3; ly < y + h - 2; ly += per >= 12 ? 4 : 3)
              rect(ctx, x + s * leaf + 2, ly, leaf - 4, 1, C.wood3);
          }
          rect(ctx, x + leaf - 1, y, 2, h, C.wood0);
        } else {
          rect(ctx, x - m, y - m, w + m * 2, h + m * 2, light);
          rect(ctx, x + w + m - 1, y - m, 1, h + m * 2, dark);
          glazing(
            ctx,
            x,
            y,
            w,
            h,
            joinery,
            night && !f.dark && hash(i, fl, f.seed) > 0.9,
            per >= 12 ? 2 : 1,
            r() < 0.5,
          );
          if (f.dress === "hood") {
            rect(ctx, x - m * 2, y - d(0.75), w + m * 4, d(0.28), light);
            rect(ctx, x - m * 2, y - d(0.47), w + m * 4, Math.max(1, d(0.12)), dark);
          }
        }
        rect(ctx, x - m * 2, sill + m - 1, w + m * 4, d(0.25), light);
        rect(ctx, x - m * 2, sill + m - 1 + d(0.25), w + m * 4, Math.max(1, d(0.1)), dark);
        if (f.aprons) {
          const ay = sill + d(0.75);
          rect(ctx, x, ay, w, d(0.8), light);
          rect(ctx, x + 2, ay + 2, w - 4, d(0.8) - 4, dark);
          rect(ctx, x + 2, ay + d(0.4) - 1, w - 4, 2, light);
          rect(ctx, x + w / 2 - 4, ay - 1, 8, d(0.8) + 2, light);
          rect(ctx, x + w / 2 - 2, ay + d(0.4) - 2, 4, 4, dark);
        }
      }
    }

    for (const o of f.openings ?? []) {
      const oh = o.h ?? OPENING;
      const x = u(o.x - o.w / 2);
      const y = H - u(oh);
      const w = u(o.w);
      const h = u(oh);
      const m = Math.max(1, d(0.25));
      const frame = o.frame ?? C.wood2;
      const bar = per >= 12 ? 2 : 1;
      if (o.kind === "gate" || o.kind === "arch") {
        // a stone arch, coffered leaves in it
        const rise = o.w * 0.26;
        const bow = (px: number, ww2: number) =>
          Math.sqrt(Math.max(0, 1 - ((px - ww2 / 2) / (ww2 / 2)) ** 2)) * u(rise);
        for (let i = 0; i < w + m * 4; i++) {
          const b = Math.round(bow(i, w + m * 4) + m);
          rect(ctx, x - m * 2 + i, y + u(rise) - b, 1, H - y - u(rise) + b, dark);
        }
        for (let i = 0; i < w; i++) {
          const b = Math.round(bow(i, w));
          rect(ctx, x + i, y + u(rise) - b, 1, H - y - u(rise) + b, o.kind === "arch" ? C.ink2 : frame);
        }
        if (o.kind === "gate" && per >= 12) {
          const c = d(0.8);
          for (let cy = y + u(rise); cy < H - c * 0.7; cy += c)
            for (let cx = x + 4; cx < x + w - c * 0.7; cx += c) {
              rect(ctx, cx, cy, c - 3, c - 3, C.wood0);
              rect(ctx, cx + 2, cy + 2, c - 7, c - 7, C.wood3);
              rect(ctx, cx + 2, cy + 2, c - 7, 2, C.wood4);
            }
          rect(ctx, x + w / 2 - 2, y, 4, h, C.wood0);
          rect(ctx, x + w / 2 + 6, H - d(1.9), 3, 5, C.brass2);
        }
      } else if (o.kind === "window") {
        const foot = H - d(2);
        rect(ctx, x - m, y - m, w + m * 2, foot - y + m * 2, light);
        glazing(ctx, x, y, w, foot - y, joinery, false, bar, true);
        rect(ctx, x - m * 2, foot + m - 1, w + m * 4, d(0.22), dark);
      } else if (o.kind === "door") {
        rect(ctx, x - m, y - m, w + m * 2, h + m, light);
        rect(ctx, x, y, w, h, frame);
        rect(ctx, x + bar, y + bar, w - bar * 2, d(0.9), GLASS[0]);
        const half = Math.round(w / 2);
        for (const s of [0, 1]) {
          rect(ctx, x + s * half + bar * 2, y + d(1.4), half - bar * 4, d(1.5), C.wood0);
          rect(ctx, x + s * half + bar * 2, y + d(3.2), half - bar * 4, h - d(3.6), C.wood0);
        }
        rect(ctx, x + half - 1, y + d(1), 2, h - d(1), C.wood0);
      } else if (o.kind === "roller") {
        rect(ctx, x - m, y - m, w + m * 2, h + m, light);
        rect(ctx, x, y, w, h, C.grey2);
        for (let ly = y + 2; ly < H; ly += per >= 12 ? 5 : 3) rect(ctx, x, ly, w, per >= 12 ? 2 : 1, C.grey3);
        rect(ctx, x, y, w, d(0.4), C.grey1);
        rect(ctx, x, H - d(0.3), w, d(0.3), C.grey1);
      } else {
        // a shop: door at one side, the rest of it window over a stall riser
        rect(ctx, x - m, y - m, w + m * 2, h + m, dark);
        rect(ctx, x, y, w, h, frame);
        const door = Math.min(w * 0.5, d(2.1));
        const wide = w - door - bar * 3;
        const foot = H - d(1.1);
        const inside = night ? C.ink2 : C.ink4;
        if (wide > d(0.8)) {
          rect(ctx, x + bar, y + bar, wide, foot - y - bar, inside);
          for (let i = 0; i * d(0.55) < wide - d(0.6); i++) {
            const c = [C.grey5, C.red3, C.wood6, C.blue2, C.green4, C.grey4][Math.floor(r() * 6)]!;
            const gh = d(0.6 + r() * 1.3);
            rect(ctx, x + bar * 2 + i * d(0.55), foot - gh, d(0.4), gh, night ? C.ink4 : c);
          }
          for (let i = 0; i < Math.min(wide - 6, d(1.6)); i += 2)
            rect(ctx, x + bar * 2 + i, y + d(1.9) - i, 2, 4, C.blue2);
        }
        const dx = x + w - door;
        rect(ctx, dx, y + bar, door - bar, d(0.8), night ? C.ink2 : C.blue0);
        rect(ctx, dx + bar, y + d(1.1), door - bar * 3, h - d(2.3), night ? C.ink2 : C.blue0);
        rect(ctx, dx + bar, y + d(1.1), Math.round(door * 0.3), d(1.4), night ? C.ink3 : C.blue2);
      }
    }
    rect(ctx, 0, H - d(0.55), W, d(0.55), dark);
    for (const o of f.openings ?? []) {
      if (o.kind === "window") continue;
      rect(ctx, u(o.x - o.w / 2), H - d(0.55), u(o.w), d(0.55), o.kind === "arch" ? C.ink2 : (o.frame ?? C.wood2));
    }
    return toTexture(canvas, false);
  });
}

/** Plaster of a flank or a rear wall, in broad stains. 8u. */
export function flankTexture(tone: Tone, seed = 1) {
  return cached(`sq-flank-${tone}-${seed}`, () => {
    const S = 128;
    const { canvas, ctx } = makeCanvas(S, S);
    const [base, , dark] = TONES[tone];
    paintTexels(ctx, S, S, (x, y) => {
      const a = (x / S) * Math.PI * 2;
      const n = noise(Math.cos(a) * 1.6 + 4, Math.sin(a) * 1.6 + y * 0.03, seed + 40);
      return n + (((x >> 1) + (y >> 1)) % 2) * 0.03 > 0.62 ? dark : base;
    });
    const r = rng(seed);
    for (let i = 0; i < 2; i++) {
      const x = Math.floor(r() * 90);
      const y = Math.floor(r() * 90);
      line(ctx, x, y, x + 6 + r() * 14, y + 10 + r() * 16, dark);
    }
    return toTexture(canvas);
  });
}

/** Plain clay tiles in courses, a tile per texel pair and few odd ones. 4u. */
export function tilesTexture(tone: "red" | "brown" | "old") {
  return cached(`sq-tiles-${tone}`, () => {
    const S = 64;
    const { canvas, ctx } = makeCanvas(S, S);
    const [a, b, edge] = {
      red: [C.red3, C.wood4, C.red2],
      brown: [C.wood4, C.wood3, C.wood2],
      old: [C.wood4, C.red3, C.red1],
    }[tone];
    const r = rng(tone.length * 57);
    rect(ctx, 0, 0, S, S, a!);
    for (let y = 0; y < S; y += 8) {
      for (let x = (y / 8) % 2 ? 4 : 0; x < S; x += 8) if (r() < 0.24) rect(ctx, x, y, 8, 6, b!);
      rect(ctx, 0, y + 6, S, 2, edge!);
    }
    return toTexture(canvas);
  });
}

const flat = (map: THREE.Texture) => toon("#ffffff", { map });

/** The four slopes of a roof over a plan `w` by `d` whose front eave is at z = 0; uv in units along and up the slope. */
function slopes(w: number, d: number, rise: number, hip: number) {
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const A = v(-w / 2, 0, 0);
  const B = v(w / 2, 0, 0);
  const D = v(w / 2, 0, -d);
  const E = v(-w / 2, 0, -d);
  const L = v(-w / 2 + hip, rise, -d / 2);
  const R = v(w / 2 - hip, rise, -d / 2);
  const face = (eaveA: THREE.Vector3, eaveB: THREE.Vector3, rest: THREE.Vector3[]) => {
    const along = eaveB.clone().sub(eaveA).normalize();
    const poly = [eaveA, eaveB, ...rest];
    const pos: number[] = [];
    const uv: number[] = [];
    for (let i = 1; i + 1 < poly.length; i++)
      for (const p of [poly[0]!, poly[i]!, poly[i + 1]!]) {
        const q = p.clone().sub(eaveA);
        const s = q.dot(along);
        pos.push(p.x, p.y, p.z);
        uv.push(s / 4, q.addScaledVector(along, -s).length() / 4);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  };
  return { tiles: [face(A, B, [R, L]), face(D, E, [L, R])], ends: [face(B, D, [R]), face(E, A, [L])] };
}

export interface Ground {
  x: number;
  z: number;
}

/** A front between two points of the plan, `a` at the left hand of whoever looks at it. */
export function between(a: Ground, b: Ground) {
  return {
    x: (a.x + b.x) / 2,
    z: (a.z + b.z) / 2,
    yaw: Math.atan2(a.z - b.z, b.x - a.x),
    w: Math.hypot(b.x - a.x, b.z - a.z),
  };
}

/** Blocks a slanting strip with small square boxes, so that one can slide along it. */
export function strip(k: Kit, a: Ground, b: Ground, thick: number) {
  const { x, z, yaw, w } = between(a, b);
  k.push(x, 0, z, yaw);
  const n = Math.max(1, Math.round(w / 0.7));
  const rows = Math.max(1, Math.round(thick / 0.9));
  // the box round a turned square is larger than the square: let the first row in by that much
  const lean = Math.abs(Math.sin(2 * yaw)) * 0.2;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < rows; j++) {
      // behind the first row nobody comes: larger boxes, fewer of them
      if (j > 0 && i % 2) continue;
      const wide = (w / n) * (j > 0 ? 2 : 1);
      k.collide(-w / 2 + ((i + (j > 0 ? 1 : 0.5)) * w) / n, -lean - (j + 0.5) * (thick / rows), wide, thick / rows);
    }
  k.pop();
}

/**
 * A house whose front bends with the street, left to right through `pts`: one
 * roof over all of it, one painted front to each length. `extra` gets the index
 * of a length and works in that front's own frame. Returns the tops of the chimneys.
 */
export function bentHouse(
  k: Kit,
  pts: readonly Ground[],
  fronts: readonly Omit<Front, "w">[],
  o: {
    depth: number;
    rise?: number;
    hip?: [number, number];
    /** The side walls at the first and last point run straight back (-z), not square to the front. */
    straight?: [boolean, boolean];
    roof?: HouseOpts["roof"];
    chimneys?: number;
    relief?: boolean;
  },
  night: boolean,
  extra?: (i: number, w: number) => void,
) {
  const h = fronts[0]!.h;
  const rise = o.rise ?? RISE;
  const segs = pts.slice(1).map((p, i) => between(pts[i]!, p));
  const cut = (i: number) => (i === 0 && o.straight?.[0]) || (i === segs.length - 1 && o.straight?.[1]);
  for (const [i, s] of segs.entries())
    house(
      k,
      { ...fronts[i]!, w: s.w },
      { ...s, depth: cut(i) ? 0.5 : o.depth * 0.8, relief: o.relief, roofless: true, open: true },
      night,
      extra && (() => extra(i, s.w)),
    );
  for (let i = 0; i + 1 < pts.length; i++) strip(k, pts[i]!, pts[i + 1]!, cut(i) ? 1 : 3);
  // at each corner the outward direction halfway between its two fronts, longer the sharper it is
  const out = pts.map((_, i) => {
    const n = [segs[i - 1], segs[i]]
      .filter((s) => s !== undefined)
      .map((s) => new THREE.Vector2(Math.sin(s.yaw), Math.cos(s.yaw)));
    const m = n[0]!.clone();
    if (n[1]) m.add(n[1]).normalize();
    else if (o.straight?.[i === 0 ? 0 : 1]) m.set(0, 1);
    return m.multiplyScalar(1 / Math.max(0.5, m.dot(n[0]!)));
  });
  const along = (i: number, by: number) => {
    const s = segs[Math.min(i, segs.length - 1)]!;
    return new THREE.Vector3(Math.cos(s.yaw) * by, 0, -Math.sin(s.yaw) * by);
  };
  const line = (off: number, y: number, hip = false) =>
    pts.map((p, i) => {
      const v = new THREE.Vector3(p.x + out[i]!.x * off, y, p.z + out[i]!.y * off);
      if (hip && i === 0) v.add(along(0, o.hip?.[0] ?? 0));
      if (hip && i === pts.length - 1) v.add(along(i, -(o.hip?.[1] ?? 0)));
      return v;
    });
  const over = 0.7 * DETAIL;
  const eave = line(over, h + 0.1);
  const ridge = line(-o.depth / 2, h + rise, true);
  const back = line(-o.depth, h + 0.1);
  const pos: number[] = [];
  const uv: number[] = [];
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    const dir = b.clone().sub(a).normalize();
    for (const p of [a, b, c, a, c, d]) {
      const q = p.clone().sub(a);
      const t = q.dot(dir);
      pos.push(p.x, p.y, p.z);
      uv.push(t / 4, q.addScaledVector(dir, -t).length() / 4);
    }
  };
  for (let i = 0; i + 1 < pts.length; i++) {
    quad(eave[i]!, eave[i + 1]!, ridge[i + 1]!, ridge[i]!);
    quad(back[i + 1]!, back[i]!, ridge[i]!, ridge[i + 1]!);
  }
  const last = pts.length - 1;
  quad(back[0]!, eave[0]!, ridge[0]!, ridge[0]!);
  quad(eave[last]!, back[last]!, ridge[last]!, ridge[last]!);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  k.add(g, 0, 0, 0, flat(tilesTexture(o.roof ?? "red")));
  // the side walls under it
  pos.length = uv.length = 0;
  const foot = line(0, 0);
  const top = line(0, h + 0.1);
  const footBack = line(-o.depth, 0);
  if (o.straight?.[0]) quad(footBack[0]!, foot[0]!, top[0]!, back[0]!);
  if (o.straight?.[1]) quad(foot[last]!, footBack[last]!, back[last]!, top[last]!);
  if (pos.length) {
    const side = new THREE.BufferGeometry();
    side.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    side.setAttribute(
      "uv",
      new THREE.Float32BufferAttribute(uv, 2).applyMatrix3(new THREE.Matrix3().makeScale(0.5, 0.5)),
    );
    side.computeVertexNormals();
    k.add(side, 0, 0, 0, flat(flankTexture(fronts[0]!.tone, fronts[0]!.seed)));
  }
  const pots: THREE.Vector3[] = [];
  const r = rng(fronts[0]!.seed + 9);
  const n = o.chimneys ?? 0;
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.3 + r() * 0.4) / n) * last;
    const at = ridge[Math.floor(t)]!.clone().lerp(ridge[Math.min(last, Math.floor(t) + 1)]!, t % 1);
    k.push(at.x, 0, at.z, segs[Math.min(Math.floor(t), last - 1)]!.yaw);
    k.box(1, 2.6, 0.9, 0, h + rise - 0.9, 0.6, toon(C.wood4));
    k.box(1.25, 0.24, 1.1, 0, h + rise + 1.7, 0.6, toon(C.grey3));
    pots.push(k.here(0, h + rise + 2, 0.6));
    k.pop();
  }
  return pots;
}

export interface HouseOpts {
  /** Middle of the front, at the ground; yaw 0 faces the camera. */
  x: number;
  z: number;
  yaw?: number;
  depth: number;
  rise?: number;
  /** Length of a hipped end; 0 is a gable. */
  hip?: number;
  roof?: "red" | "brown" | "old";
  chimneys?: number;
  per?: number;
  /** Mouldings that stand out of the wall. Only worth it close by. */
  relief?: boolean;
  /** Plaster of the sides, when it is not the front's. */
  flank?: Tone;
  /** No blocker of its own. */
  open?: boolean;
  /** Its roof is somebody else's business. */
  roofless?: boolean;
}

/** Stands a house up. `extra` adds things to its front, in the front's own frame. */
export function house(k: Kit, front: Front, o: HouseOpts, night: boolean, extra?: () => void) {
  // yellow under the moon would snap to green
  const f: Front = night && front.tone === "yellow" ? { ...front, tone: "ochre" } : front;
  const { w, h } = f;
  const [, light] = TONES[f.tone];
  const rise = o.rise ?? RISE;
  const over = 0.7 * DETAIL;
  /** A box of moulding: its size and place given for DETAIL 1. */
  const trim = (w: number, h: number, d: number, x: number, y: number, z: number, ink: string) =>
    k.box(w, h * DETAIL, d * DETAIL, x, y, z * DETAIL, toon(ink));
  k.push(o.x, 0, o.z, o.yaw ?? 0);
  k.box(w, h, o.depth, 0, 0, -o.depth / 2, flat(flankTexture(o.flank ?? f.tone, f.seed)), { worldUV: [8, 8] });
  const face = flat(frontTexture(f, night, o.per));
  // so that from far off the wall behind never shows through its own front
  face.polygonOffset = true;
  face.polygonOffsetFactor = -1;
  face.polygonOffsetUnits = -4;
  k.panel(w, h, 0, h / 2, 0.02, face);
  trim(w + 0.5, 0.45, 0.7, 0, h - 0.3 * DETAIL, 0.2, light);
  // roof, eaves gutter, chimneys
  if (!o.roofless) {
    k.push(0, h + 0.1 * DETAIL, over);
    const { tiles, ends } = slopes(w + 0.6, o.depth + over * 2, rise, o.hip ?? 0);
    const clay = flat(tilesTexture(o.roof ?? "red"));
    for (const g of tiles) k.add(g, 0, 0, 0, clay);
    for (const g of ends) k.add(g, 0, 0, 0, o.hip ? clay : flat(flankTexture(f.tone, f.seed)));
    trim(w + 0.6, 0.18, 0.2, 0, -0.1 * DETAIL, 0.05, C.grey2);
    k.box(w - (o.hip ?? 0) * 2, 0.25 * DETAIL, 0.4 * DETAIL, 0, rise - 0.12, -o.depth / 2 - over, toon(C.red1));
    k.pop();
  }
  const pots: THREE.Vector3[] = [];
  const r = rng(f.seed + 9);
  for (let i = 0; i < (o.chimneys ?? 0); i++) {
    const cx = ((i + 0.5) / o.chimneys! - 0.5) * (w - (o.hip ?? 1) * 1.4) + (r() - 0.5) * 3 * DETAIL;
    const cz = -o.depth * (0.36 + r() * 0.1);
    const foot = h + rise * 0.5;
    const stack = rise * 0.5 + 2.2 * DETAIL;
    k.box(1.3 * DETAIL, stack, 1.1 * DETAIL, cx, foot, cz, toon(C.wood4));
    k.box(1.6 * DETAIL, 0.3 * DETAIL, 1.4 * DETAIL, cx, foot + stack, cz, toon(C.grey3));
    pots.push(k.here(cx, foot + stack + 0.3, cz));
  }
  if (o.relief) {
    const ground = f.ground ?? GROUND;
    const [ww, wh] = f.pane ?? PANE;
    const storey = (h - ground - ATTIC) / (f.floors ?? 1);
    trim(w + 0.1, 0.4, 0.3, 0, ground, 0.15, light);
    for (let fl = 0; fl < (f.floors ?? 1); fl++)
      for (let i = 0; i < f.bays; i++) {
        const x = (i + 0.5 - f.bays / 2) * (w / f.bays);
        const sill = ground + fl * storey + (storey - wh) * 0.52;
        trim(ww + 0.9 * DETAIL, 0.24, 0.5, x, sill - 0.45 * DETAIL, 0.25, light);
        if (f.dress === "hood") trim(ww + 0.9 * DETAIL, 0.26, 0.45, x, sill + wh + 0.48 * DETAIL, 0.22, light);
      }
  }
  // a chain of small blockers, so that a slanting front is not a stair of big ones
  if (!o.open) {
    const straight = Math.abs(Math.sin(2 * (o.yaw ?? 0))) < 0.01;
    if (straight) k.collide(0, -o.depth / 2, w, o.depth);
    else {
      const c = Math.cos(o.yaw ?? 0) * (w / 2);
      const e = Math.sin(o.yaw ?? 0) * (w / 2);
      k.pop();
      strip(k, { x: o.x - c, z: o.z + e }, { x: o.x + c, z: o.z - e }, 3);
      k.push(o.x, 0, o.z, o.yaw ?? 0);
    }
  }
  extra?.();
  k.pop();
  return pots;
}
