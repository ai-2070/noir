/**
 * Models Széchenyi tér shares or scales up: roofs, a small house, gables, flags,
 * lamps, and Hunyadi on his plinth. The buildings and the Trinity column are in
 * pecs-centre-landmarks.ts.
 */
import * as THREE from "three";
import type { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { leafage } from "./pecs-centre-grounds";
import * as P from "./pecs-centre-parts";

const WHITE = "#ffffff";
const flat = (map: THREE.Texture, lit = false) => toon(WHITE, { map, emissive: lit ? C.wood2 : undefined });

/** A ridged roof along the kit's x axis: eaves at z0 and z1, the ends hipped by `hip`. */
export function hipped(
  k: Kit,
  w: number,
  z0: number,
  z1: number,
  y: number,
  rise: number,
  hip: number,
  m: THREE.Material,
  ridge = toon(C.red1),
  tile = 2,
) {
  const x = w / 2;
  const mid = (z0 + z1) / 2;
  const [a, b, c, d] = [
    [-x, y, z0],
    [x, y, z0],
    [x, y, z1],
    [-x, y, z1],
  ];
  const e = [-x + hip, y + rise, mid];
  const f = [x - hip, y + rise, mid];
  const g = new THREE.BufferGeometry();
  const tris = [a, b, f, a, f, e, b, c, f, c, d, e, c, e, f, d, a, e] as number[][];
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(tris.flat()), 3));
  g.computeVertexNormals();
  k.add(g, 0, 0, 0, m, { worldUV: [tile, tile] });
  const t = tile > 2 ? 2 : 1;
  k.box(w - hip * 2 + 0.1, 0.14 * t, 0.26 * t, 0, y + rise - 0.08 * t, mid, ridge);
}

export interface House {
  x: number;
  z: number;
  yaw: number;
  w: number;
  h: number;
  /** Ground level. */
  y?: number;
  depth?: number;
  rise?: number;
  hip?: number;
}

/**
 * A house in its own frame: front at z = 0 facing +z. The plan is blocked by
 * small squares along the front, since a turned rectangle would block far more.
 */
export function house(
  k: Kit,
  o: House,
  wall: string,
  face: THREE.Texture,
  roof: THREE.Material,
  snowy: boolean,
  build?: () => void,
  end?: THREE.Texture,
) {
  const { w, h, depth = 4, rise = 1.7, hip = 0 } = o;
  k.push(o.x, o.y ?? 0, o.z, o.yaw);
  k.box(w, h, depth, 0, 0, -depth / 2 - 0.02, toon(wall));
  k.panel(w, h, 0, h / 2, 0, flat(face, snowy));
  if (end)
    for (const s of [-1, 1])
      k.panel(depth, h, s * (w / 2 + 0.01), h / 2, -depth / 2, flat(end, snowy), { rot: [0, (s * Math.PI) / 2, 0] });
  k.box(w + 0.4, 0.2, 0.46, 0, h - 0.1, 0.1, toon(C.grey5));
  if (snowy) k.box(w + 0.42, 0.08, 0.5, 0, h + 0.1, 0.12, toon(C.grey6));
  hipped(k, w + 0.4, 0.34, -depth - 0.2, h + 0.08, rise, hip, roof, toon(snowy ? C.grey6 : C.red1));
  build?.();
  const along = Array.from({ length: Math.ceil(w / 1.2) + 1 }, (_, i) =>
    k.here(-w / 2 + (i * w) / Math.ceil(w / 1.2), 0, -0.6),
  );
  k.pop();
  for (const p of along) k.collide(p.x, p.z, 1.3, 1.3);
}

/** A segmental gable: flat foot, bowed head, standing on y. */
export function bow(k: Kit, w: number, rise: number, d: number, x: number, y: number, z: number, m: THREE.Material) {
  const pts = Array.from({ length: 13 }, (_, i) => {
    const t = (i / 12) * 2 - 1;
    return new THREE.Vector2((t * w) / 2, rise * Math.sqrt(1 - t * t * 0.86));
  });
  const shape = new THREE.Shape([new THREE.Vector2(-w / 2, 0), ...pts, new THREE.Vector2(w / 2, 0)]);
  k.add(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }), x, y, z, m);
}

/** A flag on a staff leaning out from a front. */
export function flag(k: Kit, x: number, y: number, hues: readonly string[]) {
  k.box(0.06, 0.06, 1.5, x, y + 0.45, 0.65, toon(C.ink3), { rot: [-0.55, 0, 0], cast: false });
  for (const [i, hue] of hues.entries())
    k.box(0.7, 0.3, 0.05, x + 0.38, y + 0.55 - i * 0.3, 1.2, toon(hue), { cast: false });
}

/** Tall iron post, three lamps hung from curled arms, geraniums half way up. */
export function lamp(k: Kit, x: number, y: number, z: number, advent: boolean) {
  const iron = toon(C.ink3);
  k.cyl(0.18, 0.28, 0.5, x, y, z, iron, 8);
  k.cyl(0.06, 0.1, 4.4, x, y + 0.4, z, iron, 7);
  for (const [dx, dz] of [
    [-0.62, 0.1],
    [0.62, 0.1],
    [0, -0.5],
  ] as const) {
    k.box(Math.abs(dx) + 0.1, 0.06, 0.06, x + dx / 2, y + 4.72, z + dz / 2, iron, { cast: false });
    k.cyl(0.05, 0.05, 0.18, x + dx, y + 4.52, z + dz, iron, 5);
    k.cyl(0.09, 0.15, 0.1, x + dx, y + 4.46, z + dz, iron, 8);
    k.sphere(0.24, x + dx, y + 4.3, z + dz, advent ? glow(C.skin1, 2.3) : toon(C.grey6));
  }
  k.cyl(0.02, 0.09, 0.4, x, y + 4.8, z, iron, 6);
  if (!advent) {
    // geraniums in two hanging tubs round the post
    k.cyl(0.32, 0.18, 0.22, x, y + 2.72, z, toon(C.wood3), 9);
    const leaf = toon("#ffffff", { map: leafage("bush") });
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      const d = 0.12 + (i % 5) * 0.06;
      const h = y + 2.86 + (i % 5) * 0.07;
      k.sphere(
        i % 3 ? 0.075 : 0.13,
        x + Math.cos(a) * d,
        h,
        z + Math.sin(a) * d,
        i % 3 ? toon(i % 2 ? C.red4 : C.red5) : leaf,
        {
          squash: [1, 0.75, 1],
          cast: false,
        },
      );
      if (i % 2)
        k.sphere(0.15, x + Math.cos(a + 1) * d * 0.9, h - 0.08, z + Math.sin(a + 1) * d * 0.9, leaf, {
          worldUV: [4, 4],
          cast: false,
        });
    }
  }
  k.collide(x, z, 0.4, 0.4);
}

/** A clipped or wild evergreen bush, in lumps. */
export function bush(k: Kit, x: number, y: number, z: number, r: number, hues: readonly string[], n = 7) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const d = i ? r * 0.55 : 0;
    k.sphere(
      r * (0.62 + ((i * 37) % 10) / 34),
      x + Math.cos(a) * d,
      y + r * (0.5 + (i % 3) * 0.16),
      z + Math.sin(a) * d,
      toon(hues[i % hues.length]!),
    );
  }
}

/** Hunyadi on his tall round plinth. */
export function hunyadi(k: Kit, x: number, z: number, advent: boolean) {
  k.push(x, 0, z);
  k.cyl(1.3, 1.4, 0.24, 0, 0, 0, toon(C.grey3), 16);
  k.cyl(1.0, 1.18, 2.0, 0, 0.24, 0, toon(C.grey5), 16);
  k.cyl(1.2, 1.06, 0.2, 0, 2.24, 0, toon(C.grey6), 16);
  k.cyl(1.08, 1.08, 0.2, 0, 2.44, 0, toon(C.grey5), 16);
  // the cut inscription, and the green the bronze has wept down the stone
  for (let i = 0; i < 4; i++)
    k.box(0.8 - (i % 2) * 0.2, 0.05, 0.03, -0.1, 1.72 - i * 0.2, 1.08, toon(C.brass1), { cast: false });
  k.box(0.12, 1.1, 0.03, 0.42, 1.1, 1.0, toon(C.green5), { cast: false, rot: [0, 0.35, 0] });
  if (advent) k.cyl(1.04, 1.04, 0.05, 0, 2.62, 0, toon(C.grey6), 16);
  k.push(0, 2.64, 0, 0.3);
  P.horseman(k, advent);
  k.pop();
  k.collide(0, 0, 2.7, 2.7);
  k.pop();
}
