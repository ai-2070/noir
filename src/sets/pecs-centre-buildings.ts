/**
 * What stands round Széchenyi tér and in the middle of it, each in its own
 * function. Shapes and order from photographs of 2004-2015 and the street map:
 * docs/reference/pecs.md, "Reference pass: the squares".
 */
import * as THREE from "three";
import type { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import * as P from "./pecs-centre-parts";
import * as T from "./pecs-centre-textures";

const WHITE = "#ffffff";
const flat = (map: THREE.Texture, lit = false) => toon(WHITE, { map, emissive: lit ? C.wood2 : undefined });

const half = (r: number, seg: number, rows: number) =>
  new THREE.SphereGeometry(r, seg, rows, 0, Math.PI * 2, 0, Math.PI / 2);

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
  k.add(g, 0, 0, 0, m, { worldUV: [2, 2] });
  k.box(w - hip * 2 + 0.1, 0.14, 0.26, 0, y + rise - 0.08, mid, ridge);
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
function bow(k: Kit, w: number, rise: number, d: number, x: number, y: number, z: number, m: THREE.Material) {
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
const HU = [C.red4, C.grey6, C.green4];
const EU = [C.blue2, C.brass2, C.blue2];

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
    k.cyl(0.34, 0.16, 0.26, x, y + 2.7, z, toon(C.wood3), 8);
    k.sphere(0.4, x, y + 3.02, z, toon(C.green3), { squash: [1, 0.55, 1] });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      k.sphere(
        0.1,
        x + Math.cos(a) * 0.3,
        y + 2.98 + (i % 3) * 0.09,
        z + Math.sin(a) * 0.3,
        toon(i % 3 ? C.red4 : C.red5),
        {
          cast: false,
        },
      );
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

/**
 * Gazi Kasim's mosque. It stands corner-on to the square, since it was built
 * toward Mecca and not toward the town: the south-east wall with its two doors
 * to the right, the blank-doored south-west wall to the left, and the copper
 * downpipe on the corner between them.
 */
export const MOSQUE = { x: -1.5, z: -25.1, yaw: 0.72, y: 1.7 } as const;
export function mosque(k: Kit, advent: boolean) {
  const { x, z, yaw, y } = MOSQUE;
  const s = T.HALL.side / 2;
  const h = T.HALL.h;
  const cut = 1.3;
  const snow = toon(C.grey6);
  const copper = toon(C.green4);
  k.push(x, y, z, yaw);
  const plan = new THREE.Shape(
    (
      [
        [-s, s],
        [s - cut, s],
        [s, s - cut],
        [s, -s],
        [-s + cut, -s],
        [-s, -s + cut],
      ] as const
    ).map(([a, b]) => new THREE.Vector2(a, -b)),
  );
  const hall = new THREE.ExtrudeGeometry(plan, { depth: h, bevelEnabled: false });
  hall.rotateX(-Math.PI / 2);
  k.add(hall, 0, 0, 0, flat(T.ashlarTexture(), advent), { worldUV: [4, 4] });
  // the faces are painted whole; the chamfered ends are covered by plain stone
  k.panel(T.HALL.side, h, 0, h / 2, s + 0.02, flat(T.mosqueFrontTexture(advent), advent));
  k.panel(T.HALL.side, h, -s - 0.02, h / 2, 0, flat(T.mosqueFrontTexture(advent, false), advent), {
    rot: [0, -Math.PI / 2, 0],
  });
  for (const [a, b, turn] of [
    [0, s + 0.05, 0],
    [-s - 0.05, 0, Math.PI / 2],
  ] as const)
    k.box(T.HALL.side + 0.2, 0.14, 0.24, a, h - 0.06, b, advent ? snow : copper, { rot: [0, turn, 0] });
  k.cyl(0.1, 0.1, h, -s - 0.05, 0, s + 0.05, toon(C.green5), 6);
  // roof slab, eight-sided drum, the low copper dome
  k.box(s * 2 - 0.3, 0.12, s * 2 - 0.3, 0, h - 0.02, 0, advent ? snow : toon(WHITE, { map: T.slateTexture(false) }), {
    worldUV: [2, 2],
  });
  const R = 4.0;
  k.add(
    new THREE.CylinderGeometry(R, R, 1.0, 8, 1, false, Math.PI / 8),
    0,
    h + 0.5,
    0,
    flat(T.drumTexture(advent), advent),
  );
  k.cyl(R + 0.16, R + 0.16, 0.14, 0, h + 0.98, 0, advent ? snow : copper, 8, { rot: [0, Math.PI / 8, 0] });
  const dome = half(R - 0.12, 24, 9);
  dome.scale(1, 0.68, 1);
  const eaves = h + 1.1;
  k.add(dome, 0, eaves, 0, toon(WHITE, { map: T.domeTexture(advent), emissive: advent ? C.green1 : undefined }));
  const top = eaves + (R - 0.12) * 0.68;
  k.pop();
  // the crescent lies on its back and the cross stands in it, square to the town
  const gilt = advent ? glow(C.brass3, 1.5) : toon(C.brass3, { emissive: C.brass1 });
  k.push(x, y + top, z);
  k.cyl(0.07, 0.15, 0.32, 0, -0.06, 0, gilt, 6);
  k.sphere(0.15, 0, 0.32, 0, gilt);
  k.add(new THREE.TorusGeometry(0.36, 0.1, 4, 12, Math.PI * 1.2), 0, 0.82, 0, gilt, { rot: [0, 0, Math.PI * 0.9] });
  k.box(0.13, 0.95, 0.12, 0, 0.52, 0, gilt);
  k.box(0.56, 0.13, 0.12, 0, 1.06, 0, gilt);
  k.pop();

  // the curved church of 1942 behind its west side: tall slots of glass, a low cone of tiles
  k.push(-6.6, 1, -28.4);
  const pale = flat(T.paleStoneTexture(), advent);
  k.add(new THREE.CylinderGeometry(4.6, 4.6, 4.4, 24), 0, 2.2, 0, pale, { worldUV: [4, 4] });
  k.cyl(4.8, 4.8, 0.2, 0, 4.4, 0, advent ? snow : toon(C.grey5), 24);
  k.cyl(0.4, 4.5, 1.1, 0, 4.6, 0, advent ? snow : toon(C.red3), 24);
  for (let i = 0; i < 9; i++) {
    const a = -1.45 + i * 0.32;
    k.box(0.62, 2.5, 0.14, Math.sin(a) * 4.58, 1.1, Math.cos(a) * 4.58, toon(advent ? C.brass2 : C.ink3), {
      rot: [0, a, 0],
    });
  }
  k.pop();
}

/**
 * The Trinity column (Kiss György, 1908): four piers under low arches with a
 * bronze relief in each, saints at the corners, the Trinity seated above with a
 * gilded cross aslant, then the obelisk and its star. Steps on the south side.
 */
export function trinity(k: Kit, x: number, z: number, advent: boolean) {
  const stone = toon(C.grey5);
  const pale = toon(C.grey6);
  const dark = toon(C.grey3);
  const gold = advent ? glow(C.brass3, 1.4) : toon(C.brass3, { emissive: C.brass1 });
  const snow = toon(C.grey6);
  k.push(x, 0, z);
  k.cyl(2.15, 2.25, 0.24, 0, 0, 0, dark, 8, { rot: [0, Math.PI / 8, 0] });
  k.cyl(1.75, 1.8, 0.22, 0, 0.24, 0, stone, 8, { rot: [0, Math.PI / 8, 0] });
  if (advent) k.cyl(1.7, 1.7, 0.04, 0, 0.46, 0, snow, 8, { rot: [0, Math.PI / 8, 0] });
  for (let i = 0; i < 4; i++) {
    k.box(1.7, 0.12 * (4 - i), 0.26, 0, 0, 2.3 - i * 0.26, i % 2 ? stone : pale);
    if (advent) k.box(1.6, 0.03, 0.1, 0, 0.12 * (4 - i), 2.24 - i * 0.26, snow, { cast: false });
  }
  // the pedestal: battered piers, the arch, the dark relief behind it
  k.box(1.5, 2.1, 1.5, 0, 0.46, 0, toon(C.grey4));
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      k.taper(0.62, 2.0, 0.62, [0.48, 0.48], sx * 0.8, 0.46, sz * 0.8, stone, { rot: [0, Math.PI / 4, 0] });
      k.box(0.7, 0.14, 0.7, sx * 0.8, 2.46, sz * 0.8, pale, { rot: [0, Math.PI / 4, 0] });
    }
  for (const [turn, seen] of [
    [0, true],
    [Math.PI / 2, false],
    [-Math.PI / 2, false],
  ] as const) {
    k.push(0, 0, 0, turn);
    k.box(1.0, 0.5, 0.3, 0, 0.46, 0.78, pale);
    k.box(0.86, 0.9, 0.06, 0, 1.0, 0.78, toon(C.ink3));
    if (seen)
      for (const [dx, dy, h] of [
        [-0.24, 0.1, 0.4],
        [-0.04, 0.24, 0.34],
        [0.18, 0.08, 0.46],
      ] as const)
        k.box(0.14, h, 0.05, dx, 1.02 + dy, 0.82, toon(C.green3), { cast: false });
    // the segmental arch over it, in five blocks
    for (let i = -2; i <= 2; i++)
      k.box(0.32, 0.2, 0.36, i * 0.27, 2.2 - i * i * 0.075, 0.86, pale, { rot: [0, 0, -i * 0.22] });
    k.pop();
  }
  k.box(1.9, 0.14, 1.9, 0, 2.5, 0, pale);
  if (advent) k.box(1.8, 0.04, 1.8, 0, 2.64, 0, snow);
  /** A standing saint, a little over half the height of a man. */
  const figure = (fx: number, fy: number, fz: number, h = 0.95) => {
    k.cyl(0.1, 0.2, h * 0.76, fx, fy, fz, pale, 7);
    k.sphere(0.105, fx, fy + h * 0.88, fz, pale);
    k.box(0.4, 0.09, 0.12, fx, fy + h * 0.52, fz + 0.06, pale);
  };
  k.taper(1.24, 1.0, 1.24, [1.0, 1.0], 0, 2.64, 0, stone);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) figure(sx * 0.8, 2.6, sz * 0.8);
  figure(0, 2.64, 0.86, 1.05);
  k.box(1.24, 0.13, 1.24, 0, 3.64, 0, pale);
  // Father and Son, the cross leaning on the Son's shoulder, cloud under them
  figure(-0.3, 3.77, 0.4, 0.86);
  figure(0.32, 3.77, 0.4, 0.86);
  k.box(0.09, 1.15, 0.09, -0.62, 3.9, 0.52, gold, { rot: [0, 0, 0.62] });
  k.box(0.5, 0.09, 0.09, -0.82, 4.76, 0.52, gold, { rot: [0, 0, 0.62] });
  k.cyl(0.2, 0.5, 3.6, 0, 3.77, 0, stone, 4, { rot: [0, Math.PI / 4, 0] });
  for (const [dx, y, r] of [
    [-0.3, 4.62, 0.2],
    [0.26, 4.8, 0.19],
    [-0.16, 5.16, 0.16],
    [0.14, 5.5, 0.14],
    [-0.08, 6.0, 0.12],
  ] as const)
    k.sphere(r, dx, y, 0.32 - (y - 4.6) * 0.08, pale);
  k.cyl(0.34, 0.24, 0.2, 0, 7.36, 0, pale, 4, { rot: [0, Math.PI / 4, 0] });
  k.cyl(0.06, 0.2, 0.3, 0, 7.56, 0, gold, 6);
  for (let i = 0; i < 6; i++)
    k.box(i % 2 ? 0.86 : 1.12, 0.07, 0.06, 0, 8.14, 0, glow(C.brass3, advent ? 1.5 : 1), {
      rot: [0, 0, (i * Math.PI) / 6],
      cast: false,
    });
  k.sphere(0.18, 0, 8.18, 0.04, gold);
  // nobody can stand in the shadow behind it, where the pedestal would hide him
  k.collide(0, -0.7, 3.4, 4.7);
  k.collide(0, 2.0, 1.8, 1.0);
  k.pop();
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
  k.collide(0, -0.8, 2.3, 4.0);
  k.pop();
}

/** The county hall, its red-scaled turret at the near corner over the coffee house. */
export function countyHall(k: Kit, advent: boolean, sign: (x: number, y: number, z: number) => void) {
  const f = T.COUNTY;
  const white = toon(C.grey5);
  const pale = toon(C.grey6);
  const snow = toon(C.grey6);
  const roof = flat(T.tilesTexture(advent));
  house(k, { ...f, h: 8, depth: 5, rise: 1.5, hip: 1.2 }, C.grey5, T.countyTexture(advent), roof, advent, () => {
    const L = -f.w / 2;
    // the corner turret: bay under it, gallery, dome with gilded ribs, black finial
    k.cyl(1.2, 1.2, 8.4, L, 0, -0.7, white, 14);
    for (const y of [2.6, 5.0, 6.9, 8.2]) k.cyl(1.32, 1.32, 0.16, L, y, -0.7, pale, 14);
    for (const y of [3.3, 5.5, 7.1])
      for (const a of [-0.7, 0.05, 0.8])
        k.box(
          0.42,
          y > 7 ? 0.8 : 1.1,
          0.1,
          L + Math.sin(a) * 1.2,
          y,
          -0.7 + Math.cos(a) * 1.2,
          toon(advent ? C.brass2 : C.blue0),
          {
            rot: [0, a, 0],
          },
        );
    k.cyl(1.4, 1.3, 0.3, L, 8.36, -0.7, pale, 14);
    const dome = half(1.22, 12, 6);
    dome.scale(1, 1.3, 1);
    k.add(dome, L, 8.66, -0.7, toon(C.red3));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI;
      k.add(new THREE.TorusGeometry(1.24, 0.04, 3, 10, Math.PI), L, 8.66, -0.7, toon(C.brass2), { rot: [0, a, 0] });
    }
    if (advent) k.sphere(0.6, L, 10.0, -0.7, snow, { squash: [1.3, 0.4, 1.3] });
    k.cyl(0.1, 0.28, 0.5, L, 10.1, -0.7, toon(C.ink3), 8);
    k.cyl(0.18, 0.12, 0.3, L, 10.6, -0.7, toon(C.ink4), 8);
    k.cyl(0.02, 0.14, 0.7, L, 10.9, -0.7, toon(C.ink3), 6);
    // the gable over the middle, the patterned roof behind it, the iron cresting
    const g = new THREE.Shape([new THREE.Vector2(-1.9, 0), new THREE.Vector2(1.9, 0), new THREE.Vector2(0, 1.1)]);
    k.add(new THREE.ExtrudeGeometry(g, { depth: 0.4, bevelEnabled: false }), 0, 8.0, -0.2, pale);
    k.box(1.1, 0.24, 0.06, 0, 8.24, 0.24, toon(C.blue2));
    k.taper(4.6, 1.5, 3.4, [3.2, 1.6], 0, 8.1, -2.4, flat(T.tilesTexture(advent, true)), { worldUV: [2, 2] });
    for (let x = -1.5; x <= 1.5; x += 0.3) k.box(0.05, 0.3, 0.05, x, 9.6, -1.7, toon(C.ink3), { cast: false });
    k.box(3.2, 0.05, 0.05, 0, 9.74, -1.7, toon(C.ink3), { cast: false });
    k.box(3.7, 0.12, 0.5, 0, 2.72, 0.28, pale);
    for (const [x, hues] of [
      [-0.8, EU],
      [0.4, HU],
      [1.6, [C.green3, C.green3, C.brass2]],
    ] as const)
      flag(k, x, 2.9, hues);
    // the coffee house's white awning and its terrace
    k.box(3.7, 0.1, 1.7, -3.1, 2.14, 0.8, pale, { rot: [0.3, 0, 0] });
    k.box(3.7, 0.24, 0.06, -3.1, 1.66, 1.6, toon(C.grey5));
    for (const x of [-4.9, -1.35]) k.box(0.07, 1.8, 0.07, x, 0, 1.56, toon(C.ink3));
    sign(-1.0, 3.1, 1.55);
    if (advent) k.box(3.7, 0.08, 1.5, -3.1, 2.26, 0.76, snow, { rot: [0.3, 0, 0] });
    else
      for (const [i, x] of [-4.3, -2.9, -1.7].entries()) {
        k.cyl(0.38, 0.38, 0.06, x, 0.86, 1.2 + (i % 2) * 0.4, pale, 10);
        k.cyl(0.05, 0.12, 0.86, x, 0, 1.2 + (i % 2) * 0.4, toon(C.ink3), 6);
      }
  });
}

/** The town hall: tower on the Király utca side, onion dome over the middle. */
export function townHall(k: Kit, advent: boolean) {
  const f = T.TOWN;
  const gold = toon(C.brass2);
  const cream = toon(C.grey5);
  const white = toon(C.grey6);
  const lead = toon(C.ink4);
  const green = toon(C.green1);
  const snow = toon(C.grey6);
  const slates = toon(WHITE, { map: T.slateTexture(advent) });
  house(k, { ...f, h: 7.4, depth: 5, rise: 1.3, hip: 1 }, C.brass2, T.townHallTexture(advent), slates, advent, () => {
    // the end toward the camera, where Perczel utca goes off
    // corner pavilions with curved gables and flat green lids
    for (const x of [-4.4, 4.4]) {
      k.box(1.7, 0.9, 1.7, x, 7.3, -0.8, gold);
      bow(k, 1.8, 0.95, 0.3, x, 7.4, -0.05, white);
      bow(k, 1.45, 0.72, 0.1, x, 7.4, 0.24, gold);
      k.sphere(0.16, x, 7.75, 0.34, white);
      k.taper(1.9, 0.7, 1.9, [1.1, 1.1], x, 8.2, -0.8, advent ? snow : green);
    }
    // the great gable and, behind it, the dome swelling to an onion and a spike
    k.box(3.9, 0.7, 0.4, 0, 7.3, -0.1, gold);
    bow(k, 4.1, 1.75, 0.34, 0, 7.4, -0.1, white);
    bow(k, 3.6, 1.4, 0.1, 0, 7.4, 0.22, gold);
    // the town's arms in it, white, held up by figures
    k.box(0.5, 0.6, 0.12, 0, 7.7, 0.32, white);
    for (const s of [-1, 1]) k.box(0.7, 0.24, 0.1, s * 0.75, 7.62, 0.32, cream, { rot: [0, 0, s * -0.35] });
    k.sphere(0.2, 0, 9.2, 0.1, white);
    k.taper(3.6, 1.5, 3.4, [2.2, 2.0], 0, 7.7, -2.2, lead);
    k.sphere(0.8, 0, 9.5, -2.2, lead, { squash: [1, 0.8, 1] });
    k.cyl(0.05, 0.3, 0.9, 0, 10.0, -2.2, lead, 8);
    if (advent) k.box(2.4, 0.08, 1.4, 0, 9.18, -1.7, snow);
    // balcony over the door, and the flags
    k.box(2.6, 0.14, 0.6, 0, 2.3, 0.3, white);
    for (const [x, hues] of [
      [-0.9, EU],
      [0.3, HU],
      [1.5, [C.brass3, C.blue1, C.brass3]],
    ] as const)
      flag(k, x, 2.7, hues);

    // the clock tower
    const tx = -4.2;
    const tz = -2.6;
    k.box(2.7, 8.6, 2.7, tx, 0, tz, gold);
    bow(k, 2.6, 1.0, 0.16, tx, 7.9, tz + 1.3, white);
    k.box(2.3, 3.0, 2.3, tx, 8.6, tz, cream);
    for (const s of [-1, 1]) k.box(0.3, 3.0, 0.1, tx + s * 0.95, 8.6, tz + 1.17, white);
    for (const y of [8.9, 10.2]) k.box(0.44, 0.9, 0.06, tx, y, tz + 1.16, toon(advent ? C.brass2 : C.ink4));
    k.box(2.8, 0.24, 2.8, tx, 11.6, tz, white);
    k.box(2.0, 2.0, 2.0, tx, 11.84, tz, cream);
    for (const [turn, lit] of [
      [0, true],
      [-Math.PI / 2, true],
      [Math.PI / 2, false],
    ] as const) {
      k.push(tx, 0, tz, turn);
      k.cyl(1.0, 1.0, 0.2, 0, 13.0, 0.96, gold, 12, { rot: [Math.PI / 2, 0, 0] });
      if (lit)
        k.panel(
          1.5,
          1.5,
          0,
          12.96,
          1.1,
          P.unlit(T.clockTexture(advent, advent ? 5 : 3, advent ? 10 : 35), advent ? 1.6 : 0.95),
        );
      k.pop();
    }
    // bell roof, lantern, spike
    const bell = half(1.35, 10, 5);
    k.add(bell, tx, 13.8, tz, lead);
    k.cyl(0.42, 0.5, 0.8, tx, 14.9, tz, toon(C.ink3), 8);
    k.add(half(0.55, 8, 4), tx, 15.7, tz, lead);
    k.cyl(0.02, 0.09, 1.0, tx, 16.1, tz, lead, 5);
    if (advent) k.sphere(1.1, tx, 14.2, tz, snow, { squash: [1.1, 0.5, 1.1] });
  });
}

/** The Nádor: lettered gable, the empty glass box on its roof. */
export function nador(k: Kit, x: number, z: number, yaw: number, advent: boolean) {
  const { w, h } = T.NADOR;
  house(
    k,
    { x, z, yaw, w, h, y: 1, depth: 4, rise: 1.0, hip: 0.6 },
    C.wood7,
    T.nadorTexture(advent),
    flat(T.tilesTexture(advent)),
    advent,
    () => {
      const map = T.nadorGableTexture();
      k.box(5.2, 0.9, 0.5, 0, h, -0.2, toon("#a8603a"));
      k.panel(5.2, 1.9, 0, h + 1.0, 0.16, P.unlit(map, advent ? 0.7 : 0.95), { rot: [-0.32, 0, 0] });
      k.box(3.4, 0.9, 2.2, 0, h + 0.7, -2, toon(C.ink4));
      k.box(3.6, 0.1, 2.4, 0, h + 1.6, -2, toon(advent ? C.grey6 : C.grey3));
      k.cyl(0.02, 0.12, 1.3, 0, h + 1.7, -2, toon(C.ink4), 6);
      k.box(2.7, 0.12, 0.5, 0, 2.6, 0.26, toon("#dc9a5a"));
    },
  );
}
