/**
 * Uránváros, Pécs, on a clear February afternoon in 2014, the sun already low.
 * The camera looks north across Esztergár Lajos utca, as from the pavement in
 * front of the seven-storey houses, which stand at our back. The real
 * things in it stand in their real order: the Mecsek department store to the
 * west, a khaki block with a row of shops under it, the green of Uránbányász tér
 * with the glass flat ("37 m²"), the tower with the red crown, the early houses
 * with the white grid, and the Mecsek behind (docs/reference/pecs.md,
 * "Reference pass"). Distances are squeezed; the beer hall, the grocery and the
 * transformer house are invented.
 *
 *   store | khaki block | glass flat, transformer | house No. 12
 *         | grocery, beer hall, tobacconist       | bench, sand, swings
 *   ------ far pavement ---- stop from town ---------------------------
 *                         road, crossing
 *   parked cars, a lit poster, shelter, stop to town, his car, parked cars
 */
import { OUTDOORS } from "./outdoors";
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rig } from "../engine/rig";
import { rng } from "../engine/textures";
import { extra } from "./court-people";
import * as P from "./pecs-centre-parts";
import { shell } from "./shell";
import * as T from "./uranvaros-textures";

const FRONT = 3;
const WHITE = "#ffffff";
/** The zebra crossing runs from here to here along x. */
const ZEBRA = [0.2, 3.4] as const;
/** The road's kerbs. */
const NEAR = 0.5;
const FAR = -4.2;
/** The shop row, the house with the white grid, and the tower behind the green. */
const ROW = { x0: -14.4, x1: -2.6, z: -6.6, shops: 3.0, storey: 2.2 };
const HOUSE = { x0: 8.0, x1: 27, z: -10, foot: 2.5, storey: 2.0 };
/** "A tizenhét emeletes": nearly twice the height of the blocks beside it. */
const TOWER = { x: 1.7, z: -13.4, w: 7.4, floors: 17, storey: 1.3 };

/** Toward the sun: south-west, a hand above the roofs. */
const SUN = new THREE.Vector3(-0.6, 0.56, 0.62);

/** The articulated Ikarus of the city's lines, nose toward +x, doors on +z. */
function bus() {
  const k = new Kit();
  const cream = toon(C.grey5);
  const dark = toon(C.ink2);
  const tyre = toon(C.ink1);
  const chrome = toon(C.grey3);
  const face = (map: THREE.Texture) => toon(WHITE, { map });
  const section = (x0: number, x1: number, seed: number) => {
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    k.box(w, 3.1, 2.4, cx, 0.45, 0, cream);
    // the roof curves in on both sides
    k.taper(w, 0.26, 2.42, [w - 0.16, 1.9], cx, 3.55, 0, toon(C.grey5));
    k.decal(w - 0.2, 1.88, cx, 3.82, 0, face(T.busRoof(w, seed)));
    k.box(w + 0.02, 0.07, 2.5, cx, 3.5, 0, toon(C.grey3));
    for (const s of [-1, 1]) {
      const turn = { rot: [0, s > 0 ? 0 : Math.PI, 0] as [number, number, number] };
      k.panel(w, 3.1, cx, 2.0, s * 1.215, face(T.busSide(w, seed)), turn);
      k.panel(w - 0.3, 1.25, cx, 2.62, s * 1.23, P.unlit(T.busWindows(w - 0.3, seed + s), 0.95), turn);
      k.box(w + 0.02, 0.05, 0.05, cx, 1.86, s * 1.23, chrome, { cast: false });
      k.box(w - 0.1, 0.16, 2.3, cx, 0.34, 0, dark, { cast: false });
    }
  };
  section(-7.4, -1.6, 21);
  section(-0.6, 7.0, 34);
  // the concertina between the two halves
  for (let i = 0; i < 5; i++) k.box(0.1, 3.0 - (i % 2) * 0.16, 2.3 - (i % 2) * 0.16, -1.5 + i * 0.2, 0.55, 0, dark);
  k.box(1.0, 2.7, 2.0, -1.1, 0.55, 0, toon(C.ink3));
  for (const x of [-5.6, 0.9, 5.0]) {
    for (const z of [-1.06, 1.06]) {
      // the arch, the tyre deep in it, the hub
      k.box(1.5, 0.78, 0.34, x, 0.32, z, dark, { cast: false });
      k.cyl(0.52, 0.52, 0.3, x, 0.37, z * 1.06, tyre, 14, { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0.24, 0.24, 0.34, x, 0.36, z * 1.08, chrome, 9, { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0.09, 0.09, 0.38, x, 0.34, z * 1.08, tyre, 6, { rot: [Math.PI / 2, 0, 0] });
    }
  }
  // four-leaved doors on the kerb side
  for (const x of [-4.2, 2.8, 6.1]) {
    k.box(1.4, 2.55, 0.06, x, 0.5, 1.24, dark);
    for (const dx of [-0.5, -0.17, 0.17, 0.5]) k.box(0.27, 2.2, 0.05, x + dx, 0.7, 1.27, glow(C.wood5, 0.8));
  }
  // the front: a great screen in two panes, the lit blind above, lamps below
  k.box(0.1, 1.45, 2.16, 7.0, 1.72, 0, toon(C.blue1));
  for (const z of [-0.55, 0.45])
    k.box(0.04, 1.1, 0.16, 7.05, 1.85, z, toon(C.blue3), { rot: [0.3, 0, 0], cast: false });
  k.box(0.13, 1.45, 0.07, 7.0, 1.72, 0, dark);
  k.box(0.12, 0.34, 1.5, 7.02, 3.2, 0, dark);
  k.box(0.05, 0.2, 1.2, 7.08, 3.27, 0, glow(C.brass3, 1.1), { cast: false });
  k.box(0.1, 0.3, 2.44, 7.04, 0.42, 0, toon(C.grey2));
  k.box(0.05, 0.14, 0.7, 7.05, 1.2, 0, dark);
  for (const z of [-0.85, 0.85]) {
    k.cyl(0.17, 0.17, 0.08, 7.05, 0.96, z, glow(C.light, 1.7), 10, { rot: [0, 0, Math.PI / 2] });
    k.box(0.05, 0.12, 0.2, 7.06, 0.72, z, toon(C.wood6));
    k.box(0.08, 0.42, 0.2, -7.43, 0.95, z, glow(C.red4, 1.1));
    // mirrors out on their arms
    k.box(0.4, 0.05, 0.05, 7.2, 2.95, z * 1.42, dark, { cast: false });
    k.box(0.1, 0.5, 0.26, 7.4, 2.5, z * 1.46, dark);
  }
  k.box(0.06, 1.0, 1.7, -7.42, 2.1, 0, toon(C.blue0));
  return k.build();
}

/**
 * "37 m²": a miner's flat at its true size, tipped on one corner and sunk into
 * the pavement, its walls coloured glass in a steel frame.
 */
function glassFlat(k: Kit, x: number, z: number) {
  const [L, H, D] = [3.7, 2.3, 2.7];
  const pose = new THREE.Matrix4().compose(
    new THREE.Vector3(x, 1.75, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, -0.42, 0.62, "YZX")),
    new THREE.Vector3(1, 1, 1),
  );
  const put = (geo: THREE.BufferGeometry, px: number, py: number, pz: number, mat: THREE.Material, cast = true) =>
    k.add(geo.applyMatrix4(pose.clone().multiply(new THREE.Matrix4().makeTranslation(px, py, pz))), 0, 0, 0, mat, {
      cast,
    });
  const steel = toon(C.grey3);
  const T_ = 0.11;
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      put(new THREE.BoxGeometry(L + T_, T_, T_), 0, (a * H) / 2, (b * D) / 2, steel);
      put(new THREE.BoxGeometry(T_, H + T_, T_), (a * L) / 2, 0, (b * D) / 2, steel);
      put(new THREE.BoxGeometry(T_, T_, D + T_), (a * L) / 2, (b * H) / 2, 0, steel);
    }
  // the partitions of the flat: kitchen, bath, passage, the room and a half
  const glass = (ink: string, lit: string) =>
    toon(ink, { transparent: true, opacity: 0.55, emissive: lit, emissiveIntensity: 0.4, side: THREE.DoubleSide });
  const inks = [
    glass(C.blue3, C.blue2),
    glass(C.brass2, C.brass1),
    glass(C.red4, C.red3),
    glass(C.green4, C.green3),
    glass("#c4793f", C.wood4),
    glass(C.blue2, C.blue1),
  ];
  const split = -0.45;
  for (const s of [-1, 1]) {
    // long walls: two panes over a tall one
    const pz = (s * D) / 2;
    const wa = split + L / 2;
    const wb = L / 2 - split;
    put(new THREE.BoxGeometry(wa, H, 0.03), -L / 2 + wa / 2, 0, pz, inks[s > 0 ? 0 : 3]!, false);
    put(new THREE.BoxGeometry(wb, H / 2, 0.03), split + wb / 2, H / 4, pz, inks[s > 0 ? 1 : 5]!, false);
    put(new THREE.BoxGeometry(wb, H / 2, 0.03), split + wb / 2, -H / 4, pz, inks[s > 0 ? 4 : 2]!, false);
    put(new THREE.BoxGeometry(T_, H, T_), split, 0, pz, steel);
    put(new THREE.BoxGeometry(wb, T_, T_), split + wb / 2, 0, pz, steel);
    const px = (s * L) / 2;
    put(new THREE.BoxGeometry(0.03, H, D / 2), px, 0, -D / 4, inks[s > 0 ? 3 : 1]!, false);
    put(new THREE.BoxGeometry(0.03, H, D / 2), px, 0, D / 4, inks[s > 0 ? 2 : 0]!, false);
    put(new THREE.BoxGeometry(T_, H, T_), px, 0, 0, steel);
    const py = (s * H) / 2;
    put(new THREE.BoxGeometry(L / 2, 0.03, D), -L / 4, py, 0, inks[s > 0 ? 5 : 4]!, false);
    put(new THREE.BoxGeometry(L / 2, 0.03, D), L / 4, py, 0, inks[s > 0 ? 0 : 3]!, false);
    put(new THREE.BoxGeometry(T_, T_, D), 0, py, 0, steel);
  }
  k.collide(x, z, 3.4, 2.8);
}

/** A clipped hedge along x, brown in winter, a little ragged on top. */
function hedge(k: Kit, x0: number, x1: number, z: number) {
  const r = rng(Math.round(x0 * 10 + 400));
  for (let x = x0; x < x1 - 0.05; x += 0.4)
    k.box(
      0.42,
      0.5 + r() * 0.14,
      0.55 + r() * 0.1,
      x + 0.2,
      0,
      z,
      toon(r() < 0.5 ? C.wood3 : r() < 0.7 ? C.wood2 : C.green2),
    );
  k.collide((x0 + x1) / 2, z, x1 - x0, 0.55);
}

export const buildUranvaros: SetBuilder = () => {
  const k = new Kit();
  const { floor, frontRail } = shell(k);
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const flat = (map: THREE.Texture) => toon(WHITE, { map });
  const concrete = toon(C.grey4);
  const concreteDk = toon(C.grey3);
  const iron = toon(C.ink3);
  const white = toon(C.grey6);
  const r = rng(1956);

  const board = (x: number, y: number, z: number, b: { map: THREE.Texture; w: number; h: number }, tilt = -0.6) =>
    k.panel(b.w, b.h, x, y, z, flat(b.map), { rot: [tilt, 0, 0] });

  // ======================================================================
  // Ground: the near pavement, the road, the far pavement, the green
  // ======================================================================
  floor(-27, 27, -30, FRONT, toon(C.ink4), 4);
  frontRail(-27, 27, FRONT);
  {
    const { x0, x1, z0, z1 } = T.GROUND;
    const at = [x1 - x0, z1 - z0, (x0 + x1) / 2] as const;
    k.decal(...at, 0.006, (z0 + z1) / 2, flat(T.estateGround()));
    k.decal(...at, 0.016, (z0 + z1) / 2, P.unlit(T.iceTexture(), 0.95));
  }
  k.decal(54, NEAR - FAR, 0, 0.022, (NEAR + FAR) / 2, P.unlit(T.wetRoad(54, NEAR - FAR), 0.9));
  for (const z of [NEAR, FAR]) k.box(54, 0.14, 0.16, 0, 0, z, concrete);
  // the road is crossed at the crossing and nowhere else
  const road = (NEAR + FAR) / 2;
  for (let x = -13.5; x < ZEBRA[0] - 0.5; x += 1) k.collide(x, road, 1.05, 4.1);
  for (let x = ZEBRA[1] + 0.9; x <= 13.6; x += 1) k.collide(x, road, 1.05, 4.1);
  k.collide(-14, -4, 0.8, 16);
  k.collide(14, -4, 0.8, 16);
  k.collide(1.8, -12.2, 10, 0.8);

  // the lawns are kerbed off from the pavement, and hedged where people cut corners
  for (const [a, b] of [
    [ROW.x1 + 0.2, 1.15],
    [2.65, 9.4],
    [11.0, 14],
  ] as const)
    k.box(b - a, 0.09, 0.1, (a + b) / 2, 0, -6.0, concreteDk);
  hedge(k, ROW.x1 + 0.3, 1.0, -6.3);
  hedge(k, 11.0, 13.6, -6.2);
  hedge(k, 5.6, 9.2, -6.3);
  for (const [x, z, n] of [
    [-13.4, 1.6, 2],
    [3.4, -7.2, 2],
  ] as const)
    for (let i = 0; i < n; i++)
      k.sphere(0.4 + r() * 0.4, x + (r() - 0.5) * 1.6, -0.12, z + r() * 0.5, toon(C.grey4), {
        squash: [1.6, 0.45, 1],
      });

  // ======================================================================
  // The stop toward town: a steel and glass shelter, its post and timetable
  // ======================================================================
  {
    const x = -6.3;
    const frame = toon(C.red2);
    // a clear roof and a low glazed back: whoever stands inside is seen from
    // both sides of the road
    for (const dx of [-1.9, 1.9]) for (const z of [1.25, 2.45]) k.box(0.1, 2.6, 0.1, x + dx, 0, z, frame);
    k.box(3.9, 0.02, 1.3, x, 2.62, 1.85, toon(C.blue4, { transparent: true, opacity: 0.12 }), { cast: false });
    k.box(3.9, 0.08, 0.08, x, 2.6, 1.25, frame);
    k.box(3.9, 0.06, 0.06, x, 2.6, 2.45, frame, { cast: false });
    for (const dx of [-1.9, 1.9]) k.box(0.08, 0.08, 1.2, x + dx, 2.6, 1.85, frame, { cast: false });
    for (let dx = -1.7; dx <= 1.75; dx += 0.44)
      k.box(0.03, 0.55, 0.03, x + dx, 0.55, 2.48, toon(C.blue3), { cast: false });
    k.box(3.8, 0.07, 0.07, x, 1.1, 2.48, frame);
    k.box(3.0, 0.1, 0.4, x - 0.2, 0.55, 2.2, toon(C.wood5));
    for (const dx of [-1.5, 1.1]) k.box(0.1, 0.55, 0.36, x + dx, 0, 2.2, iron);
    k.collide(x, 2.35, 4.1, 0.55);

    k.cyl(0.06, 0.08, 3.3, -2.4, 0, 0.95, concrete, 8);
    k.box(0.9, 0.9, 0.08, -2.4, 3.0, 0.95, toon(C.blue2), { rot: [-0.45, 0, 0] });
    k.box(0.56, 0.34, 0.05, -2.4, 3.42, 0.94, white, { rot: [-0.45, 0, 0], cast: false });
    for (const dx of [-0.17, 0.17]) k.box(0.1, 0.1, 0.05, -2.4 + dx, 3.33, 1.02, white, { cast: false });
    k.panel(1, 1.25, -2.4, 1.85, 1.06, flat(T.timetableTexture(1)), { rot: [-0.35, 0, 0] });
    k.collide(-2.4, 0.95, 0.35, 0.35);
    // the green litter bin that goes with every stop
    k.cyl(0.3, 0.22, 0.75, -9.1, 0, 1.4, toon(C.green2), 8);
    k.collide(-9.1, 1.4, 0.6, 0.6);
  }

  // ======================================================================
  // The stop from town, on the far pavement past the crossing
  // ======================================================================
  k.cyl(0.06, 0.08, 3.3, 5.0, 0, -4.6, concrete, 8);
  k.box(0.9, 0.9, 0.08, 5.0, 3.0, -4.6, toon(C.blue2), { rot: [-0.45, 0, 0] });
  k.box(0.56, 0.34, 0.05, 5.0, 3.42, -4.61, white, { rot: [-0.45, 0, 0], cast: false });
  k.panel(1, 1.25, 5.0, 1.85, -4.51, flat(T.timetableTexture(2)), { rot: [-0.35, 0, 0] });
  // a litter bin beside it, where it leaves the pavement free
  k.cyl(0.34, 0.28, 0.9, 5.95, 0, -4.65, toon(C.green2), 10);
  k.cyl(0.38, 0.38, 0.1, 5.95, 0.9, -4.65, toon(C.green1), 10);
  k.collide(5.5, -4.62, 1.5, 0.6);

  // ======================================================================
  // The khaki block: the shop row on its ground floor, four storeys over it
  // ======================================================================
  {
    const { x0, x1, z, shops, storey } = ROW;
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    const top = shops + 4 * storey;
    k.box(w, top, 4, cx, 0, z - 2.02, concrete);
    k.panel(w, 4 * storey, cx, shops + 2 * storey, z + 0.01, flat(T.khakiTexture(w, 4, storey)));
    k.box(w + 0.3, 0.26, 4.4, cx, top, z - 2.0, toon(C.grey2));
    // what stands on the roof: ducts, stacks, an aerial, a dish
    for (let x = x0 + 1; x < x1 - 0.6; x += 1.9) {
      k.box(0.5, 0.6 + ((x * 7) % 3) * 0.12, 0.5, x, top + 0.26, z - 1.3 - (Math.round(x) % 2), concreteDk);
      k.box(0.6, 0.08, 0.6, x, top + 1.0, z - 1.3 - (Math.round(x) % 2), toon(C.grey1));
    }
    k.box(0.06, 1.8, 0.06, x1 - 2.4, top + 0.26, z - 2, iron);
    for (const y of [1.5, 1.8]) k.box(0.9, 0.05, 0.05, x1 - 2.4, top + y, z - 2, iron, { cast: false });
    // the loggia panels, brown and orange, some with a dish or washing on them
    const bay = 38 / 16;
    for (let b = 1; b * bay < w - 1.2; b += 2)
      for (let f = 0; f < 4; f++) {
        const x = x0 + b * bay + 1.25;
        const y = shops + f * storey + 0.1;
        const ink = [C.wood5, C.wood3, "#a8603a", C.wood4][(b + f * 3) % 4]!;
        k.box(1.9, 0.78, 0.12, x, y, z + 0.1, toon(ink));
        k.box(1.96, 0.07, 0.18, x, y + 0.78, z + 0.1, white);
        if ((b + f) % 5 === 2) k.sphere(0.32, x + 0.5, y + 1.15, z + 0.3, white, { squash: [1, 1, 0.35] });
        if ((b * 2 + f) % 7 === 3)
          for (let i = 0; i < 3; i++)
            k.box(0.36, 0.5, 0.05, x - 0.6 + i * 0.5, y + 0.35, z + 0.22, toon([C.blue4, C.red4, C.grey6][i]!));
      }
    for (const [b, f] of [
      [0, 1],
      [2, 3],
      [2, 0],
      [4, 2],
    ] as const)
      k.panel(
        1.06,
        1.06,
        x0 + b * bay + (11 + 8.5) / 16,
        shops + (3 - f) * storey + storey - (9 + 8.5) / 16,
        z + 0.03,
        P.unlit(T.litWindow(b * 5 + f), 0.95),
      );

    // ---- the ground floor: a canopy the length of the house, glass under it
    k.box(w + 0.1, 0.16, 0.5, cx, shops - 0.08, z + 0.24, concrete);
    k.box(w + 0.1, 0.26, 0.06, cx, shops - 0.12, z + 0.49, toon(C.grey2));
    k.box(w, shops - 0.2, 0.06, cx, 0, z + 0.02, toon(C.wood3));
    for (let x = x0; x <= x1 + 0.01; x += w / 5) k.box(0.22, shops - 0.2, 0.14, x, 0, z + 0.06, concreteDk);

    // the beer hall: brown door, yellow curtained windows, a mug on a bracket
    k.box(1.3, 2.5, 0.14, -7.0, 0, z + 0.06, toon(C.wood1));
    k.box(1.1, 2.3, 0.1, -7.0, 0.02, z + 0.12, toon(C.wood4));
    k.box(0.5, 0.6, 0.06, -7.0, 1.5, z + 0.19, glow(C.brass3, 1.2));
    k.box(0.08, 0.2, 0.08, -6.6, 1.1, z + 0.22, toon(C.brass2));
    for (const x of [-8.7, -5.3]) {
      k.box(1.7, 1.3, 0.1, x, 1.0, z + 0.06, toon(C.wood1));
      k.box(1.5, 1.1, 0.08, x, 1.1, z + 0.1, glow(C.brass2, 0.95));
      k.box(1.5, 0.4, 0.04, x, 1.7, z + 0.15, glow(C.wood5, 0.9));
      k.box(0.08, 1.1, 0.05, x, 1.1, z + 0.16, toon(C.wood2));
    }
    // a bulb over the step and the mug, out beyond the canopy where they can be seen
    k.box(0.06, 0.06, 0.5, -7.0, 2.62, z + 0.7, iron, { cast: false });
    k.cyl(0.22, 0.08, 0.15, -7.0, 2.5, z + 0.9, iron, 8);
    k.sphere(0.11, -7.0, 2.44, z + 0.9, glow(C.skin1, 2.4));
    k.box(0.08, 0.08, 0.6, -5.9, 3.0, z + 0.8, iron);
    k.box(0.6, 0.66, 0.12, -5.9, 2.32, z + 1.05, toon(C.brass3));
    k.box(0.6, 0.2, 0.14, -5.9, 2.98, z + 1.05, white);
    k.box(0.16, 0.34, 0.1, -5.52, 2.46, z + 1.05, toon(C.brass1));
    k.box(1.6, 0.1, 0.6, -7.0, 0, z + 0.36, concrete);

    // the grocery: a lit window of tins and bottles, the card in the glass
    k.box(3.8, 2.1, 0.1, -12.0, 0.6, z + 0.06, white);
    k.box(3.6, 1.9, 0.08, -12.0, 0.7, z + 0.1, glow(C.wood7, 0.8));
    for (const y of [0.85, 1.45, 2.05]) {
      k.box(3.5, 0.06, 0.1, -12.0, y, z + 0.16, toon(C.wood5));
      for (let i = 0; i < 12; i++)
        k.box(
          0.14,
          0.2 + r() * 0.2,
          0.08,
          -13.65 + i * 0.3,
          y + 0.06,
          z + 0.17,
          toon([C.red4, C.green4, C.brass3, C.grey5][i % 4]!),
        );
    }
    board(-13.1, shops + 0.75, z + 0.42, T.words("ABC", C.grey6, C.green3, 2), -0.5);
    board(-11.5, 1.45, z + 0.66, T.card(["NINCS", "HITEL"], C.ink2, C.grey6, 1.5), -0.5);
    for (const [x, hue] of [
      [-13.6, C.red3],
      [-13.1, C.green3],
    ] as const) {
      k.box(0.46, 0.5, 0.4, x, 0, z + 0.5, toon(hue));
      k.box(0.36, 0.14, 0.3, x, 0.5, z + 0.5, toon(C.wood6));
    }

    // the state tobacconist, new last summer: blind brown film and a number
    k.box(1.35, 2.5, 0.08, -3.4, 0, z + 0.08, toon(C.wood2));
    k.box(1.15, 2.3, 0.06, -3.4, 0.06, z + 0.12, toon(C.wood1));
    k.cyl(0.3, 0.3, 0.05, -3.4, 1.55, z + 0.17, white, 14, { rot: [Math.PI / 2, 0, 0] });
    k.cyl(0.24, 0.24, 0.05, -3.4, 1.55, z + 0.19, toon(C.wood3), 14, { rot: [Math.PI / 2, 0, 0] });
    board(-4.15, shops + 1.4, z + 0.5, T.card(["DOHÁNY", "BOLT"], C.grey6, C.wood2, 1.75), -0.7);

    for (let x = x0 + 0.6; x <= x1; x += 1.1) k.collide(x, z - 1.0, 1.2, 2.3);
    k.collide(x1 - 0.5, z - 2.6, 1.2, 5.2);
  }

  // ======================================================================
  // The department store, at the west end
  // ======================================================================
  {
    const [x0, x1, z, h] = [-26, -15.6, -8.2, 9.2];
    const cx = (x0 + x1) / 2;
    k.box(x1 - x0, h, 6, cx, 0, z - 3.02, toon(C.grey5));
    k.panel(x1 - x0, h, cx, h / 2, z + 0.01, flat(T.storeTexture(x1 - x0, h)));
    k.box(x1 - x0 + 0.2, 0.2, 6.2, cx, h, z - 3, concreteDk);
    k.box(x1 - x0, 0.3, 1.6, cx - 0.8, 2.2, z + 0.8, toon(C.grey2));
    // the letters stand free on the roof, on a rack
    k.push(-18.0, h + 0.2, z - 0.4);
    k.panel(4.9, 1.5, 0, 1.1, 0.1, P.unlit(T.roofLetters("MECSEK", C.blue5), 1.1), { rot: [-0.45, 0, 0] });
    for (const x of [-2, 0, 2]) k.box(0.07, 1.4, 0.07, x, 0, -0.3, iron, { rot: [-0.45, 0, 0] });
    k.pop();
  }

  // ======================================================================
  // The green: the glass flat, the transformer house with the painted bus
  // ======================================================================
  {
    glassFlat(k, -0.75, -8.6);
    const [x, z, w, h] = [5.15, -10.3, 5.2, 2.75];
    k.box(w, h, 1.5, x, 0, z, concrete);
    k.box(w + 0.2, 0.16, 1.7, x, h, z, concreteDk);
    k.panel(w - 0.1, h, x, h / 2, z + 0.77, flat(T.stencilTexture(w - 0.1, h)));
    k.collide(x, z, w, 1.6);
    // the bins, in the pen they are never in
    for (const [i, ink] of [C.green3, C.blue1].entries()) {
      k.box(0.62, 0.95, 0.6, 3.0 + i * 0.75, 0, -8.7, toon(ink));
      k.box(0.68, 0.1, 0.66, 3.0 + i * 0.75, 0.95, -8.7, toon(C.ink4));
    }
    k.collide(3.38, -8.7, 1.5, 0.7);
  }

  // ======================================================================
  // House No. 12: ground floor and four, a white grid, tiles and chimneys
  // ======================================================================
  {
    const { x0, x1, z, foot, storey } = HOUSE;
    const w = x1 - x0;
    const x = (x0 + x1) / 2;
    const top = foot + 4 * storey;
    k.box(w, top, 4.4, x, 0, z - 2.22, toon(C.green4));
    k.panel(w, foot, x, foot / 2, z + 0.01, flat(T.plinthTexture(w, foot, 8)));
    k.panel(w, 4 * storey, x, foot + 2 * storey, z + 0.01, flat(T.gridTexture(w, 4, storey)));
    k.box(w + 0.1, 0.12, 0.12, x, foot - 0.06, z + 0.06, white);
    // the roof: steep tiles over a white cornice, chimneys along the ridge
    k.box(w + 0.5, 0.2, 5.0, x, top, z - 2.2, white);
    k.taper(w + 0.6, 1.9, 5.1, [w + 0.6, 0.2], x, top + 0.2, z - 2.2, flat(T.tileRoofTexture()), {
      worldUV: [2, 2],
    });
    for (let cx = x0 + 1.4; cx < x1; cx += 2.9) {
      k.box(0.7, 1.5, 0.6, cx, top + 1.2, z - 1.7, toon(C.wood6));
      k.box(0.84, 0.12, 0.74, cx, top + 2.7, z - 1.7, concreteDk);
    }
    for (const [b, f] of [
      [0, 2],
      [2, 1],
      [3, 3],
      [4, 0],
      [1, 0],
      [5, 2],
    ] as const)
      k.panel(
        1.06,
        1.06,
        x0 + (b * 38 + 12 + 8.5) / 16,
        top - f * storey - (9 + 7.5) / 16,
        z + 0.03,
        P.unlit(T.litWindow(b * 5 + f + 3), 0.95),
      );
    // small balconies on white rails, a column at every second bay
    for (const b of [1, 3, 5])
      for (let f = 0; f < 4; f++) {
        const bx = x0 + (b * 38 + 20.5) / 16;
        const y = foot + f * storey + 0.05;
        k.box(1.8, 0.1, 0.75, bx, y, z + 0.4, white);
        k.box(1.8, 0.06, 0.06, bx, y + 0.8, z + 0.74, white);
        for (let i = 0; i < 7; i++) k.box(0.04, 0.75, 0.04, bx - 0.86 + i * 0.287, y + 0.08, z + 0.74, white);
        for (const s of [-0.88, 0.88]) k.box(0.05, 0.05, 0.7, bx + s, y + 0.81, z + 0.4, white, { cast: false });
        if (f === 1) k.box(0.45, 0.4, 0.3, bx - 0.5, y + 0.1, z + 0.5, toon(C.green3));
        if (f === 2)
          for (let i = 0; i < 3; i++)
            k.box(0.4, 0.55, 0.06, bx - 0.55 + i * 0.5, y + 0.3, z + 0.82, toon(i % 2 ? C.blue4 : C.red4));
      }
    // the stairwell: canopy, glazed door, a carved panel, the bells and names
    const door = 10.2;
    k.box(2.2, 0.16, 1.1, door, 2.55, z + 0.55, white);
    k.box(1.6, 2.4, 0.12, door, 0, z + 0.06, toon(C.wood2));
    for (const dx of [-0.38, 0.38]) k.box(0.62, 1.95, 0.08, door + dx, 0.3, z + 0.12, toon(C.blue1));
    for (const dx of [-0.38, 0.38])
      for (const y of [0.85, 1.5]) k.box(0.62, 0.07, 0.09, door + dx, y, z + 0.14, toon(C.wood5));
    k.panel(1.75, 1.0, door, 3.25, z + 0.62, flat(T.reliefTexture()), { rot: [-0.35, 0, 0] });
    k.panel(0.9, 1.25, door + 1.35, 1.45, z + 0.08, flat(T.nameplatesTexture()));
    k.box(2.0, 0.1, 0.7, door, 0, z + 0.4, concrete);
    board(door - 1.75, 2.95, z + 0.75, T.words("12", C.blue1, C.grey6, 2), -0.6);
    for (let px = x0 + 0.5; px <= x1; px += 1.2) k.collide(px, z - 0.55, 1.3, 1.2);
  }

  // a bench across from the door, red slats on white concrete ends
  k.push(7.9, 0, -7.55, Math.PI / 2 - 0.35);
  P.parkBench(k, C.red3, C.grey6);
  k.pop();
  // swings, and what is left of the sandpit in its ring of rough stone
  {
    const [x, z] = [12.5, -8.55];
    for (const dx of [-1.5, 1.5])
      for (const dz of [-0.5, 0.5])
        k.box(0.09, 2.6, 0.09, x + dx, 0, z + dz * 0.8, toon(C.blue3), { rot: [dz * 0.3, 0, 0] });
    k.box(3.1, 0.1, 0.1, x, 2.55, z, toon(C.blue3));
    for (const dx of [-0.6, 0.6]) {
      for (const s of [-0.22, 0.22]) k.box(0.03, 1.8, 0.03, x + dx + s, 0.75, z, iron, { cast: false });
      k.box(0.55, 0.07, 0.26, x + dx, 0.7, z, toon(C.red4));
    }
    k.collide(x, z, 3.4, 0.9);
    const [sx, sz] = [12.4, -7.1];
    k.cyl(0.85, 0.85, 0.08, sx, 0, sz, toon(C.wood7), 14);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      k.box(0.5, 0.24 + (i % 3) * 0.05, 0.3, sx + Math.cos(a) * 0.95, 0, sz + Math.sin(a) * 0.95, concrete, {
        rot: [0, Math.PI / 2 - a, 0],
      });
    }
    k.collide(sx, sz, 2.0, 1.9);
  }
  // conical lamps on thin posts, big bare trees
  for (const [x, z] of [
    [1.3, -6.35],
    [-11.0, 1.0],
    [11.5, 1.0],
  ] as const) {
    k.cyl(0.06, 0.09, 3.4, x, 0, z, concreteDk, 7);
    k.cyl(0.45, 0.1, 0.35, x, 3.4, z, toon(C.grey5), 10);
    k.cyl(0.46, 0.46, 0.08, x, 3.75, z, toon(C.ink4), 10);
    k.cyl(0.4, 0.3, 0.1, x, 3.34, z, glow(C.skin1, 1.6), 10, { cast: false });
    k.collide(x, z, 0.35, 0.35);
  }
  for (const [x, z, seed, size] of [
    [-2.0, -11.2, 5, 1.5],
    [15.4, -7.4, 6, 1.4],
    [19.6, -7.6, 8, 1.6],
    [-16.6, -5.4, 7, 1.6],
    [-19.5, -5.0, 9, 1.5],
  ] as const) {
    k.push(x, 0, z, 0, size);
    P.tree(k, seed, false);
    k.pop();
  }

  // ======================================================================
  // The tower: white slabs, the blind shaft, the red band round the top
  // ======================================================================
  {
    const { x, z, w, floors, storey } = TOWER;
    const h = floors * storey;
    k.box(w, h, 5, x, 0, z - 2.52, toon(C.grey1));
    k.panel(w, h, x, h / 2, z, flat(T.towerTexture(w, floors, storey)));
    // the shaft stands forward of the flats and climbs above them
    k.box(w * 0.2, h + 1.9, 0.5, x, 0, z - 0.3, toon(C.grey4));
    k.panel(w * 0.2, h + 1.9, x, (h + 1.9) / 2, z - 0.04, toon(C.grey4));
    for (let f = 0; f < floors + 1; f++) k.box(0.44, 0.36, 0.04, x, 0.5 + f * storey, z - 0.02, toon(C.blue1));
    k.box(w + 0.2, 0.9, 5.2, x, h, z - 2.5, toon(C.red4));
    k.box(w * 0.34, 1.5, 2.4, x, h + 0.9, z - 2.4, concreteDk);
    k.box(0.07, 1.8, 0.07, x - 0.7, h + 2.3, z - 2.4, iron);
    // the balconies' edges, one white, one bare
    for (const s of [-1, 1])
      for (let f = 0; f < floors; f++)
        k.box(w * 0.38, 0.42, 0.35, x + s * w * 0.3, f * storey + 0.03, z + 0.17, (f + s) % 3 ? white : toon(C.wood3));
  }

  // ======================================================================
  // Parked cars
  // ======================================================================
  for (const [x, z, yaw, paint, hatch] of [
    [-19.4, -5.9, 0, C.red3, true],
    [16.4, -5.6, 0, C.blue2, true],
    [20.8, -5.6, 0, C.grey4, false],
    // two wheels on the pavement, as everybody does
    [13.6, 1.45, 0, C.grey4, true],
    [18.2, 1.35, 0, C.green3, false],
    [-13.4, 1.4, 0, C.brass1, false],
    [-18.0, 1.35, 0, C.red3, true],
  ] as const) {
    k.push(x, 0, z, yaw);
    P.car(k, paint, { hatch });
    k.pop();
  }

  // the lit poster that came with the new shelters
  k.push(-9.9, 0, 2.2);
  k.box(1.5, 2.5, 0.22, 0, 0.15, 0, toon(C.grey1));
  k.box(0.9, 0.16, 0.4, 0, 0, 0, iron);
  for (const s of [-1, 1])
    k.panel(1.25, 2.1, 0, 1.4, s * 0.12, P.unlit(T.posterTexture(), 1.15), { rot: [0, s > 0 ? 0 : Math.PI, 0] });
  k.collide(0, 0, 1.5, 0.4);
  k.pop();

  // people who only sit and wait
  extra(k, { who: "cleaner", x: -7.3, z: 2.12, yaw: Math.PI, y: -0.35, head: 0.4, pose: "sit" });
  extra(k, { who: "oldman", x: 7.92, z: -7.52, yaw: Math.PI / 2 - 0.35, y: -0.35, head: -0.3, pose: "sit" });
  extra(k, { who: "townwoman", x: -3.5, z: 1.6, yaw: Math.PI * 0.82, pose: "stand" });
  k.collide(-3.5, 1.6, 0.6, 0.6);
  extra(k, { who: "cabbie", x: -8.6, z: -5.35, yaw: 0.9, pose: "stand" });
  k.collide(-8.6, -5.35, 0.6, 0.6);

  k.panel(T.SKY.w, T.SKY.h, 0, 13, -29.6, P.unlit(T.skyTexture(), 1.15));

  // ======================================================================
  // Spots
  // ======================================================================
  k.spot("pub", -7.0, 2.4, -5.9, { reach: 2.8 });
  k.spot("shop", -12.0, 2.2, -5.9, { reach: 2.8 });
  k.spot("stop", -2.4, 2.6, 1.0, { reach: 2.8 });
  k.spot("woman", -3.5, 0, 1.6, { face: -2.4, reach: 2.6 });
  k.spot("poststop", 5.0, 2.6, -4.6, { reach: 2.8 });
  k.spot("oldman", 8.1, 2.2, -7.5, { reach: 2.8 });
  k.spot("bus_art", 5.6, 1.8, -9.5, { reach: 3 });
  k.spot("playground", 12.4, 2.4, -7.9, { reach: 3 });
  k.spot("bells", 11.5, 1.9, -9.8, { reach: 2.8 });
  k.spot("tower", 1.7, 3.4, -10.8, { reach: 3 });
  k.spot("car", 8.6, 2.0, 1.4, { reach: 3 });

  // the detective's car by the near kerb
  k.push(9.2, 0, 1.65);
  P.car(k, C.blue1);
  k.pop();
  k.collide(9.2, 1.65, 4.0, 1.9);

  // ======================================================================
  // Light: a low February sun from the south-west, let in between the houses
  // behind us, and the lamps that are on already
  // ======================================================================
  {
    const aim = v(0, 4, -8);
    k.lights.push({
      kind: "spot",
      pos: aim.clone().addScaledVector(SUN.clone().normalize(), 42),
      target: aim,
      color: "#ffd6a6",
      intensity: 3.4,
      distance: 0,
      decay: 0,
      angle: 0.72,
      shadow: true,
    });
    const lamplight = (x: number, y: number, z: number, intensity: number, distance: number, color = "#ffb765") =>
      k.lights.push({ kind: "point", pos: v(x, y, z), color, intensity, distance, decay: 1.5 });
    lamplight(-7.0, 2.3, -5.2, 9, 6);
    lamplight(-12.0, 1.9, -5.2, 8, 5.5);
    lamplight(10.2, 2.2, -8.9, 5, 4.5);
    lamplight(-0.6, 1.4, -6.9, 2, 3.5, "#c9dbe6");
    // the near pavement: two lamps come on early, and the poster
    lamplight(-11.0, 2.9, 1.2, 8, 6.5);
    lamplight(11.5, 2.9, 1.2, 8, 6.5);
    lamplight(-9.6, 1.6, 1.0, 5, 5, "#bfe0ff");
  }

  const group = k.build();

  // ----------------------------------------------------------------------
  // Alive: the bus that stops across the road, cars, walkers, pigeons
  // ----------------------------------------------------------------------
  const ikarus = bus();
  ikarus.rotation.y = Math.PI;
  const passing = P.movingCar(C.brass2, { hatch: true });
  group.add(ikarus, passing);
  // the seven-storey houses at our back, never seen whole: one gap lets the sun
  // on to the crossing and the green, the other on to the beer hall
  group.add(
    P.unseen((u) => {
      const m = toon(C.ink1);
      const block = (a: number, b: number, h: number) => u.box(b - a, h, 2, (a + b) / 2, 0, 8, m);
      block(-44, -18.9, 11);
      block(-15.6, -8.4, 10.5);
      block(-4.6, 44, 9.6);
    }),
  );

  /** The detective is on the crossing, or about to be. */
  const onFoot = () => {
    const { x, z } = rig.target;
    return x > ZEBRA[0] - 0.9 && x < ZEBRA[1] + 0.9 && z < NEAR + 0.4 && z > FAR - 0.45;
  };
  // the bus: comes from town, stands at its stop beyond the crossing, leaves west
  const BUS = { from: 34, stop: 12.2, gone: -34, z: FAR + 1.35 };
  let bx = 34;
  let wait = 0;
  let stopped = false;
  /**
   * A bus standing at its stop fills the lower half of the frame for anyone
   * across the road, or at the east end of the near side: then it drives on.
   */
  const inBusShadow = () => {
    const { x, z } = rig.target;
    return z < FAR + 0.1 || x > -1;
  };
  // the car eastbound on the near side gives way at the crossing
  let cx = -20;

  /**
   * A woman with nowhere to hurry to, over the crossing and back. She keeps her
   * own clock, which stops at the kerb while anything is coming.
   */
  const ped = P.walker("cleaner", [2.6, 2.3], [2.6, -5.3], { speed: 1.25, rest: 5, recolor: [[C.blue2, C.wood4]] });
  let pedClock = 2;
  const pedAcross = () => ped.object.position.z < NEAR + 0.5 && ped.object.position.z > FAR - 0.4;
  const crossing = () => onFoot() || pedAcross();
  const comeOn = (dt: number) => {
    const clear = (bx > 24 || bx < -10) && (cx > 5 || cx < -14);
    const z = ped.object.position.z;
    const atKerb = (z >= NEAR + 0.5 && z < NEAR + 0.9) || (z <= FAR - 0.4 && z > FAR - 0.75);
    if (clear || !atKerb) pedClock += dt;
    ped.update(pedClock);
  };

  const movers: P.Mover[] = [
    // her rest is past the shop, not in front of the card in its window
    P.walker("townwoman", [-10.0, -4.75], [-0.8, -4.9], { speed: 1.0, rest: 3, recolor: [[C.red2, C.blue3]] }),
    P.walker("youth", [13.0, -5.0], [3.8, -5.75], { speed: 1.5, offset: 5 }),
    P.walker("townman", [13.4, -5.6], [1.9, -5.6], { speed: 0.8, offset: 9, rest: 4 }),
  ];
  for (const [px, pz, seed] of [
    [3.3, -8.0, 11],
    [4.2, -7.6, 12],
    [-9.4, -5.0, 13],
  ] as const)
    movers.push(P.pigeonMover(px, pz, seed));
  // stoves, and the breath of those who stand about
  movers.push(
    P.plume(10.5, 13.5, -11.7, { height: 4, lean: 0.8, seed: 3, ink: C.grey5 }),
    P.plume(16.3, 13.5, -11.7, { height: 4.5, lean: 0.8, seed: 8, ink: C.grey5 }),
    P.plume(-3.62, 2.72, 1.4, { height: 0.7, lean: 0.5, count: 5, seed: 5, ink: C.blue5, size: 2, opacity: 0.35 }),
    P.plume(-8.4, 2.85, -5.1, { height: 0.9, lean: 0.5, count: 7, seed: 6, ink: C.blue5, size: 2, opacity: 0.4 }),
  );
  group.add(ped.object, ...movers.map((m) => m.object));

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: {
      default: { x: 5.9, z: 2.1, yaw: -Math.PI / 2 },
      car: { x: 6.0, z: 1.7, yaw: -Math.PI / 2 },
      pub: { x: -7.0, z: -5.1, yaw: 0 },
      stop: { x: -1.4, z: 1.6, yaw: -Math.PI / 2 },
    },
    camera: OUTDOORS,
    cameraBounds: { minX: -6.5, maxX: 6.5, minZ: -9, maxZ: -6.4 },
    views: { arrival: { pos: v(3, 12, 30), target: v(-0.1, 9.2, -13), fov: 40 } },
    ambience: "uranvaros",
    fill: { sky: "#8f97bc", ground: "#5c4852", intensity: 2.5 },
    dust: [],
    animate: (t, dt) => {
      for (const m of movers) m.update(t);
      comeOn(dt);
      // with the detective behind its stop it does not stand there: it drives on
      const shy = inBusShadow();
      if (shy && stopped && bx > BUS.gone) wait = 0;
      if (wait > 0) wait -= dt;
      else {
        // ease down into the stop, and hold short of anyone on the crossing
        const held = crossing() && bx > ZEBRA[1] + 6.8 && bx < ZEBRA[1] + 12;
        const toStop = !stopped && !shy && bx >= BUS.stop ? bx - BUS.stop : Number.POSITIVE_INFINITY;
        const speed = Math.min(7, 0.6 + toStop * 0.9);
        if (!held) bx -= speed * dt;
        if (!stopped && bx <= BUS.stop + 0.05) {
          stopped = true;
          if (!shy) wait = 3.5;
        }
        if (bx < BUS.gone) {
          bx = BUS.from;
          stopped = false;
          wait = 8;
        }
      }
      ikarus.position.set(bx, 0, BUS.z);
      const atLine = cx > ZEBRA[0] - 3.6 && cx < ZEBRA[0] - 2.2;
      if (!(atLine && crossing())) cx += 5.5 * dt;
      if (cx > 34) cx = -34;
      passing.position.set(cx, 0, NEAR - 1.15);
    },
  };
};
