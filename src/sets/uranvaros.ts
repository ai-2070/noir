/**
 * Uránváros, Pécs, on a clear February afternoon in 2014, the sun already low: the estate built for
 * the uranium miners, seen across its main road, looking north to the Mecsek.
 * The stop toward town is on the near pavement; opposite it the unnamed beer
 * hall on the ground floor of a block, the stop from town beside the crossing,
 * and behind them the courtyard where Baráth lived. City is to the east (+x),
 * so town-bound traffic runs that way on the near side. See
 * docs/reference/pecs.md.
 */
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rig } from "../engine/rig";
import { rng } from "../engine/textures";
import { extra } from "./court-people";
import * as P from "./pecs-centre-parts";
import { lawnTexture } from "./pecs-centre-textures";
import { shell } from "./shell";
import * as T from "./uranvaros-textures";

const FRONT = 3;
const WHITE = "#ffffff";
/** The zebra crossing runs from here to here along x. */
const ZEBRA = [0.2, 3.4] as const;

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

export const buildUranvaros: SetBuilder = () => {
  const k = new Kit();
  const { floor, frontRail } = shell(k);
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const flat = (map: THREE.Texture) => toon(WHITE, { map });
  const concrete = toon(C.grey4);
  const concreteDk = toon(C.grey3);
  const iron = toon(C.ink3);

  const board = (x: number, y: number, z: number, b: { map: THREE.Texture; w: number; h: number }, tilt = -0.6) =>
    k.panel(b.w, b.h, x, y, z, flat(b.map), { rot: [tilt, 0, 0] });

  // ======================================================================
  // Ground: the near pavement, the road, the far pavement, the courtyard
  // ======================================================================
  floor(-24, 24, -30, FRONT, toon(C.ink4), 4);
  frontRail(-24, 24, FRONT);
  {
    const { x0, x1, z0, z1 } = T.GROUND;
    const at = [x1 - x0, z1 - z0, (x0 + x1) / 2] as const;
    k.decal(...at, 0.006, (z0 + z1) / 2, flat(T.estateGround()));
    k.decal(...at, 0.016, (z0 + z1) / 2, P.unlit(T.iceTexture(), 0.95));
  }
  for (const z of [0.3, -4.55]) k.box(48, 0.14, 0.16, 0, 0, z, concrete);
  // the road is crossed at the crossing and nowhere else
  for (let x = -13.5; x < ZEBRA[0] - 0.5; x += 1) k.collide(x, -2.1, 1.05, 4.2);
  for (let x = ZEBRA[1] + 0.9; x <= 13.6; x += 1) k.collide(x, -2.1, 1.05, 4.2);
  k.collide(-14, -4, 0.8, 15);
  k.collide(14, -4, 0.8, 15);

  // grass, trodden paths and the last of the snow in the shade
  const r = rng(1956);
  for (const [x, z, w, d] of [
    [-10, -12, 7, 3.4],
    [1.2, -8.2, 3.4, 2.2],
    [8.4, -8.4, 5, 2.4],
    [-20, -8, 9, 6],
    [20, -6, 8, 4],
  ] as const) {
    k.decal(w, d, x, 0.024, z, flat(lawnTexture(true)), { worldUV: [8, 4] });
    k.box(w, 0.08, 0.1, x, 0, z + d / 2, concreteDk);
  }
  for (const [x, z, n] of [
    [-12.6, -10.4, 4],
    [11.6, -9.6, 3],
    [-13.6, 1.0, 2],
    [2.8, -10.8, 2],
  ])
    for (let i = 0; i < n!; i++)
      k.sphere(0.4 + r() * 0.4, x! + (r() - 0.5) * 1.6, -0.12, z! + r() * 0.5, toon(C.grey4), {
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
    for (const dx of [-1.9, 1.9]) for (const z of [1.15, 2.45]) k.box(0.1, 2.6, 0.1, x + dx, 0, z, frame);
    k.box(3.9, 0.02, 1.4, x, 2.62, 1.8, toon(C.blue4, { transparent: true, opacity: 0.12 }), { cast: false });
    k.box(3.9, 0.08, 0.08, x, 2.6, 1.15, frame);
    k.box(3.9, 0.06, 0.06, x, 2.6, 2.45, frame, { cast: false });
    for (const dx of [-1.9, 1.9]) k.box(0.08, 0.08, 1.3, x + dx, 2.6, 1.8, frame, { cast: false });
    for (let dx = -1.7; dx <= 1.75; dx += 0.44)
      k.box(0.03, 0.55, 0.03, x + dx, 0.55, 2.48, toon(C.blue3), { cast: false });
    k.box(3.8, 0.07, 0.07, x, 1.1, 2.48, frame);
    k.box(3.0, 0.1, 0.4, x - 0.2, 0.55, 2.2, toon(C.wood5));
    for (const dx of [-1.5, 1.1]) k.box(0.1, 0.55, 0.36, x + dx, 0, 2.2, iron);
    k.collide(x, 2.35, 4.1, 0.55);

    k.cyl(0.06, 0.08, 3.3, -2.4, 0, 0.75, concrete, 8);
    k.box(0.9, 0.9, 0.08, -2.4, 3.0, 0.75, toon(C.blue2), { rot: [-0.45, 0, 0] });
    k.box(0.56, 0.34, 0.05, -2.4, 3.42, 0.74, toon(C.grey6), { rot: [-0.45, 0, 0], cast: false });
    for (const dx of [-0.17, 0.17]) k.box(0.1, 0.1, 0.05, -2.4 + dx, 3.33, 0.82, toon(C.grey6), { cast: false });
    k.panel(1, 1.25, -2.4, 1.85, 0.86, flat(T.timetableTexture(1)), { rot: [-0.35, 0, 0] });
    k.collide(-2.4, 0.75, 0.35, 0.35);
    // the green litter bin that goes with every stop
    k.cyl(0.3, 0.22, 0.75, -9.1, 0, 1.2, toon(C.green2), 8);
    k.collide(-9.1, 1.2, 0.6, 0.6);
  }

  // ======================================================================
  // The stop from town, on the far pavement past the crossing
  // ======================================================================
  k.cyl(0.06, 0.08, 3.3, 5.0, 0, -4.95, concrete, 8);
  k.box(0.9, 0.9, 0.08, 5.0, 3.0, -4.95, toon(C.blue2), { rot: [-0.45, 0, 0] });
  k.box(0.56, 0.34, 0.05, 5.0, 3.42, -4.96, toon(C.grey6), { rot: [-0.45, 0, 0], cast: false });
  k.panel(1, 1.25, 5.0, 1.85, -4.86, flat(T.timetableTexture(2)), { rot: [-0.35, 0, 0] });
  k.collide(5.0, -4.95, 0.35, 0.35);
  // a litter bin just behind the stop, where the plate would hide a man
  k.cyl(0.34, 0.28, 0.9, 5.0, 0, -5.7, toon(C.green2), 10);
  k.cyl(0.38, 0.38, 0.1, 5.0, 0.9, -5.7, toon(C.green1), 10);
  k.collide(5.0, -5.6, 0.6, 0.9);

  // ======================================================================
  // The low block across the road: the beer hall with no name, the little shop
  // ======================================================================
  {
    const z = -6.9;
    const wall = toon(C.wood6);
    k.box(10.4, 3.6, 3.2, -8.8, 0, -8.5, wall);
    // a tarred flat roof, seen from above: parapet, seams, chimneys, a
    // skylight, a dish, and snow where the sun does not reach
    k.box(10.8, 0.14, 3.6, -8.8, 3.6, -8.5, toon(C.ink4));
    const coping = toon(C.grey5);
    for (const rz of [-10.22, -6.78]) k.box(10.9, 0.34, 0.2, -8.8, 3.6, rz, coping);
    for (const rx of [-14.15, -3.45]) k.box(0.2, 0.34, 3.6, rx, 3.6, -8.5, coping);
    for (let sx = -13; sx < -4; sx += 1.5) k.box(0.07, 0.02, 3.2, sx, 3.74, -8.5, toon(C.grey0), { cast: false });
    for (const [cx, cz] of [
      [-12.7, -9.4],
      [-6.1, -9.2],
    ]) {
      k.box(0.55, 0.8, 0.55, cx!, 3.74, cz!, toon(C.red2));
      k.box(0.72, 0.12, 0.72, cx!, 4.54, cz!, coping);
      k.box(0.3, 0.04, 0.3, cx!, 4.66, cz!, toon(C.ink1));
    }
    k.box(1.7, 0.26, 1.1, -9.6, 3.74, -8.4, toon(C.grey3));
    k.box(1.45, 0.06, 0.85, -9.6, 4.0, -8.4, toon(C.blue2, { emissive: C.blue0 }));
    k.box(0.06, 0.02, 0.85, -9.6, 4.06, -8.4, coping, { cast: false });
    k.box(0.08, 0.7, 0.08, -4.6, 3.74, -8.0, iron);
    k.sphere(0.46, -4.6, 4.6, -8.0, toon(C.grey6), { squash: [1, 1, 0.35] });
    k.box(0.06, 1.6, 0.06, -11.4, 3.74, -9.9, iron);
    for (const [ay, aw] of [
      [5.2, 0.9],
      [4.95, 0.7],
    ])
      k.box(aw!, 0.05, 0.05, -11.4, ay!, -9.9, iron, { cast: false });
    for (const [sx, sz, sr] of [
      [-13.3, -9.8, 0.6],
      [-12.1, -10.0, 0.4],
      [-7.6, -9.95, 0.5],
      [-4.3, -9.7, 0.45],
    ])
      k.sphere(sr!, sx!, 3.72, sz!, toon(C.grey6), { squash: [1.7, 0.2, 0.8] });
    for (let x = -13.6; x < -4; x += 2.4) k.box(0.08, 3.6, 0.04, x, 0, z + 0.01, toon(C.wood5));
    // the beer hall: brown door, yellow curtained windows, a mug on a bracket
    k.box(1.3, 2.5, 0.14, -7.0, 0, z + 0.04, toon(C.wood2));
    k.box(1.1, 2.3, 0.1, -7.0, 0.02, z + 0.1, toon(C.wood3));
    k.box(0.5, 0.6, 0.06, -7.0, 1.5, z + 0.17, glow(C.brass3, 1.2));
    // a bare bulb over the step, lit early
    k.box(0.06, 0.06, 0.4, -7.0, 2.78, z + 0.24, iron, { cast: false });
    k.cyl(0.2, 0.07, 0.14, -7.0, 2.68, z + 0.42, iron, 8);
    k.sphere(0.1, -7.0, 2.62, z + 0.42, glow(C.skin1, 2.4));
    k.box(0.08, 0.2, 0.08, -6.6, 1.1, z + 0.2, toon(C.brass2));
    for (const x of [-9.3, -5.2]) {
      k.box(1.7, 1.3, 0.1, x, 1.0, z + 0.04, toon(C.wood2));
      k.box(1.5, 1.1, 0.08, x, 1.1, z + 0.08, glow(C.brass2, 0.95));
      k.box(1.5, 0.4, 0.04, x, 1.7, z + 0.13, glow(C.wood5, 0.9));
      k.box(0.08, 1.1, 0.05, x, 1.1, z + 0.14, toon(C.wood2));
    }
    k.box(0.08, 0.08, 0.7, -6.0, 3.0, z + 0.36, iron);
    k.box(0.55, 0.6, 0.1, -6.0, 2.36, z + 0.72, toon(C.brass2));
    k.box(0.55, 0.18, 0.12, -6.0, 2.96, z + 0.72, toon(C.grey6));
    k.box(0.16, 0.3, 0.1, -5.66, 2.5, z + 0.72, toon(C.brass1));
    k.box(1.6, 0.1, 0.6, -7.0, 0, z + 0.34, concrete);

    // the shop: lit window of tins and bottles, an awning, the card in the glass
    k.box(3.8, 2.1, 0.1, -12.0, 0.7, z + 0.04, toon(C.grey6));
    k.box(3.6, 1.9, 0.08, -12.0, 0.8, z + 0.08, glow(C.wood7, 0.8));
    for (const y of [0.95, 1.55, 2.15]) {
      k.box(3.5, 0.06, 0.1, -12.0, y, z + 0.14, toon(C.wood5));
      for (let i = 0; i < 12; i++)
        k.box(
          0.14,
          0.2 + r() * 0.2,
          0.08,
          -13.65 + i * 0.3,
          y + 0.06,
          z + 0.15,
          toon([C.red4, C.green4, C.brass3, C.grey5][i % 4]!),
        );
    }
    for (let i = 0; i < 8; i++)
      k.box(0.5, 0.08, 0.6, -13.75 + i * 0.5, 2.95, z + 0.3, toon(i % 2 ? C.grey6 : C.green4), {
        rot: [0.35, 0, 0],
      });
    board(-12.0, 4.35, z + 0.3, T.words("ABC", C.grey6, C.green2, 3), -0.55);
    board(-11.4, 1.6, z + 0.6, T.card(["NINCS", "HITEL"], C.ink2, C.grey6, 1.7), -0.5);
    for (const [x, hue] of [
      [-9.6, C.red3],
      [-10.1, C.green3],
    ] as const) {
      k.box(0.46, 0.5, 0.4, x, 0, z + 0.5, toon(hue));
      k.box(0.36, 0.14, 0.3, x, 0.5, z + 0.5, toon(C.wood6));
    }
    for (let x = -13.4; x <= -4.2; x += 1.2) k.collide(x, -8.2, 1.3, 2.8);
    k.collide(-3.95, -8.4, 1.1, 3.2);
  }

  // ======================================================================
  // The courtyard: swings, sand, benches, lamps, the transformer house
  // ======================================================================
  {
    // the swing frame
    for (const x of [7.0, 10.0])
      for (const dz of [-0.5, 0.5])
        k.box(0.09, 2.6, 0.09, x, 0, -8.5 + dz * 0.8, toon(C.blue3), { rot: [dz * 0.3, 0, 0] });
    k.box(3.1, 0.1, 0.1, 8.5, 2.55, -8.5, toon(C.blue3));
    for (const x of [7.9, 9.1]) {
      for (const dx of [-0.22, 0.22]) k.box(0.03, 1.8, 0.03, x + dx, 0.75, -8.5, iron, { cast: false });
      k.box(0.55, 0.07, 0.26, x, 0.7, -8.5, toon(C.red4));
    }
    k.collide(8.5, -8.5, 3.4, 1.0);
    // the sandpit ring
    k.add(new THREE.TorusGeometry(1.1, 0.14, 5, 18), 11.8, 0.14, -8.3, concrete, { rot: [Math.PI / 2, 0, 0] });
    k.cyl(1.05, 1.05, 0.08, 11.8, 0, -8.3, toon(C.wood7), 18);
    k.collide(11.8, -8.3, 2.4, 2.2);
    // red slats on white concrete ends, as they have stood since the sixties
    k.push(4.8, 0, -9.2);
    P.parkBench(k, C.red3, C.grey6);
    k.pop();
    // conical lamps on thin posts
    for (const [x, z] of [
      [-4.2, -7.0],
      [6.2, -10.6],
      [-12.8, 0.9],
    ]) {
      k.cyl(0.06, 0.09, 3.4, x!, 0, z!, concreteDk, 7);
      k.cyl(0.45, 0.1, 0.35, x!, 3.4, z!, toon(C.grey5), 10);
      k.cyl(0.46, 0.46, 0.08, x!, 3.75, z!, toon(C.ink4), 10);
      k.collide(x!, z!, 0.35, 0.35);
    }
    // the transformer house with the painted bus
    k.box(5.8, 2.9, 1.4, -0.7, 0, -10.6, concrete);
    k.box(6.0, 0.16, 1.6, -0.7, 2.9, -10.6, concreteDk);
    k.panel(5.6, 2.8, -0.7, 1.45, -9.88, flat(T.stencilTexture()));
    k.collide(-0.7, -10.6, 5.9, 1.5);
    for (const [x, z, seed] of [
      [-12.4, -12.4, 3],
      [-9.6, -11.4, 4],
      [3.7, -7.9, 5],
      [13.2, -10.6, 6],
      [-17, -5.6, 7],
      [17.5, -5.8, 8],
    ]) {
      k.push(x!, 0, z!);
      P.tree(k, seed!, false);
      k.pop();
    }
    // a carpet rail, the one fixture every courtyard has
    for (const x of [-8.3, -6.1]) k.box(0.09, 1.7, 0.09, x, 0, -10.6, iron);
    k.box(2.4, 0.09, 0.09, -7.2, 1.7, -10.6, iron);
    k.box(1.3, 1.0, 0.07, -7.2, 0.78, -10.55, toon(C.red2));
    k.box(1.0, 0.7, 0.03, -7.2, 0.93, -10.5, toon(C.wood6));
    k.collide(-7.2, -10.6, 2.6, 0.5);
  }

  // ======================================================================
  // Parked cars
  // ======================================================================
  for (const [x, z, yaw, paint, hatch] of [
    [-17.5, -5.6, 0, C.red3, true],
    [-18.2, 1.6, 0, C.grey4, false],
    [15.8, -8.6, Math.PI / 2, C.blue2, true],
    [18.6, -8.6, Math.PI / 2, C.green3, true],
    [-11, -13.6, 0.1, C.grey5, false],
  ] as const) {
    k.push(x, 0, z, yaw);
    P.car(k, paint, { hatch });
    k.pop();
  }

  // ======================================================================
  // Baráth's block: ground floor and four, balconies, the stairwell door
  // ======================================================================
  {
    const x = 3.6;
    const z = -11.6;
    const w = 19.2;
    k.box(w, 11.8, 4, x, 0, z - 2.02, toon(C.grey5));
    k.panel(w, 3.0, x, 1.5, z + 0.01, flat(T.plinthTexture(w, 3.0, 8)));
    k.panel(w, 8.8, x, 7.4, z + 0.01, flat(T.panelTexture("slab", 8, 4, C.grey5, C.grey3, 61)));
    k.box(w + 0.3, 0.3, 4.4, x, 11.8, z - 2.02, toon(C.grey2));
    k.box(w, 0.18, 0.16, x, 3.0, z + 0.08, concrete);
    // somebody home, here and there: [bay, storey from the top]
    for (const [bay, f] of [
      [0, 3],
      [2, 1],
      [4, 2],
      [5, 0],
      [7, 3],
      [3, 3],
    ] as const)
      k.panel(
        1.1,
        1.1,
        x - w / 2 + (bay * 38.4 + 19.2) / 16,
        11.8 - (f * 35.2 + 18) / 16,
        z + 0.03,
        P.unlit(T.litWindow(bay * 5 + f), 0.95),
      );
    // balconies in two columns, with what people keep on them
    for (const bx of [x - 6, x + 6]) {
      for (let f = 0; f < 4; f++) {
        const y = 3.1 + f * 2.2;
        k.box(2.5, 0.12, 0.8, bx, y, z + 0.4, concreteDk);
        k.box(2.5, 0.85, 0.1, bx, y + 0.12, z + 0.78, toon(f % 2 ? C.dusk1 : C.wood6));
        k.box(2.5, 0.08, 0.14, bx, y + 0.97, z + 0.78, toon(C.grey6));
        if (f === 1) k.box(0.5, 0.45, 0.3, bx - 0.7, y + 1.0, z + 0.6, toon(C.green3));
        if (f === 2)
          for (let i = 0; i < 3; i++)
            k.box(0.4, 0.55, 0.06, bx - 0.6 + i * 0.6, y + 0.5, z + 0.88, toon(i % 2 ? C.blue4 : C.red4));
        if (f === 3) k.sphere(0.34, bx + 0.6, y + 1.3, z + 0.55, toon(C.grey6), { squash: [1, 1, 0.3] });
      }
    }
    // the stairwell: canopy, glazed door, the bells and names beside it
    const door = x - 0.6;
    k.box(2.6, 0.18, 1.2, door, 2.75, z + 0.6, concrete);
    k.box(1.7, 2.6, 0.12, door, 0, z + 0.06, toon(C.wood2));
    for (const dx of [-0.4, 0.4]) k.box(0.68, 2.1, 0.08, door + dx, 0.34, z + 0.12, toon(C.blue1));
    for (const dx of [-0.4, 0.4]) for (const y of [0.9, 1.6]) k.box(0.68, 0.07, 0.09, door + dx, y, z + 0.14, iron);
    k.panel(0.9, 1.25, door + 1.4, 1.5, z + 0.07, flat(T.nameplatesTexture()));
    k.box(2.0, 0.1, 0.7, door, 0, z + 0.4, concrete);
    // the number painted large, as on every block of the estate
    board(door + 1.7, 3.55, z + 0.3, T.words("12.", C.grey6, C.blue2, 2), -0.4);
    for (let px = x - w / 2; px <= x + w / 2; px += 1.2) k.collide(px, z - 0.55, 1.3, 1.2);
  }

  // ======================================================================
  // The ten-storey tower behind, and the tiled gable at the east end
  // ======================================================================
  {
    const x = -11.4;
    const z = -18;
    k.box(7.4, 17.4, 5, x, 0, z - 2.52, toon(C.grey2));
    k.panel(7.2, 17.1, x, 8.7, z, flat(T.panelTexture("tower", 3, 9, C.grey2, C.grey1, 17, 1.9)));
    for (let f = 0; f < 9; f++) {
      k.box(2.6, 0.8, 0.5, x, 0.45 + f * 1.9, z + 0.24, toon(C.grey6));
      k.box(2.7, 0.1, 0.6, x, 0.35 + f * 1.9, z + 0.24, concreteDk);
    }
    for (const [bay, f] of [
      [0, 1],
      [2, 3],
      [0, 6],
      [2, 7],
      [2, 0],
      [0, 8],
    ] as const)
      k.panel(
        1.1,
        0.8,
        x - 3.6 + (bay * 38.4 + 19.2) / 16,
        17.25 - (f * 30.4 + 15.7) / 16,
        z + 0.02,
        P.unlit(T.litWindow(bay * 7 + f + 40, 1.1, 0.8), 0.95),
      );
    // the rounded housing on the roof
    k.cyl(0.9, 0.9, 4.0, x, 16.3, z - 2.5, toon(C.grey5), 12, { rot: [0, 0, Math.PI / 2] });

    k.push(18.2, 0, -12.2, -0.55);
    k.box(6.4, 11, 7, 0, 0, -3.52, toon(C.grey5));
    k.panel(6.4, 11, 0, 5.5, 0, flat(T.gableTexture(6.4, 11)));
    k.box(6.7, 0.3, 7.3, 0, 11, -3.52, toon(C.grey2));
    k.pop();
    k.push(-20.6, 0, -9.6, 0.55);
    k.box(7.2, 9, 4, 0, 0, -2.02, toon(C.wood6));
    k.panel(7.2, 6.6, 0, 5.4, 0, flat(T.panelTexture("west", 3, 3, C.wood6, C.wood4, 23)));
    k.panel(7.2, 2.1, 0, 1.05, 0, flat(T.plinthTexture(7.2, 2.1, 9)));
    k.box(7.5, 0.3, 4.3, 0, 9, -2.02, toon(C.grey2));
    k.pop();
  }

  // people who only sit and wait
  extra(k, { who: "oldman", x: 5.2, z: -9.15, yaw: 0.15, y: -0.35, head: -0.2, pose: "sit" });
  extra(k, { who: "townwoman", x: -3.5, z: 1.5, yaw: Math.PI * 0.82, pose: "stand" });
  k.collide(-3.5, 1.5, 0.6, 0.6);
  extra(k, { who: "cabbie", x: -8.5, z: -6.0, yaw: 0.9, pose: "stand" });
  k.collide(-8.5, -6.0, 0.6, 0.6);

  k.panel(T.SKY.w, T.SKY.h, 0, 10.5, -29.6, P.unlit(T.skyTexture(), 1.15));

  // ======================================================================
  // Spots
  // ======================================================================
  k.spot("pub", -7.0, 2.7, -6.7, { reach: 3 });
  k.spot("shop", -12.0, 2.2, -6.5, { reach: 2.8 });
  k.spot("stop", -2.4, 2.6, 0.8, { reach: 2.8 });
  k.spot("woman", -3.5, 0, 1.5, { face: -2.4, reach: 2.6 });
  k.spot("poststop", 5.0, 2.6, -4.9, { reach: 2.8 });
  k.spot("oldman", 5.1, 2.2, -9.0, { reach: 3 });
  k.spot("bus_art", -0.7, 1.8, -9.8, { reach: 3 });
  k.spot("playground", 8.5, 2.4, -8.4, { reach: 3 });
  k.spot("bells", 4.4, 1.9, -11.4, { reach: 2.8 });
  k.spot("tower", -3.0, 3.2, -8.0, { reach: 3 });
  k.spot("car", 8.6, 2.0, 1.2, { reach: 3 });

  // the detective's car by the near kerb
  k.push(9.2, 0, 1.45);
  P.car(k, C.blue1);
  k.pop();
  k.collide(9.2, 1.45, 4.0, 1.9);

  // ======================================================================
  // Light: a low February sun from the south-west, let in between the blocks
  // across the road, and the lamps that are on already
  // ======================================================================
  {
    const aim = v(0, 0, -6);
    k.lights.push({
      kind: "spot",
      pos: aim.clone().addScaledVector(SUN.clone().normalize(), 42),
      target: aim,
      color: "#ffd6a6",
      intensity: 3.4,
      distance: 0,
      decay: 0,
      angle: 0.56,
      shadow: true,
    });
    const lamplight = (x: number, y: number, z: number, intensity: number, distance: number) =>
      k.lights.push({ kind: "point", pos: v(x, y, z), color: "#ffb765", intensity, distance, decay: 1.5 });
    lamplight(-7.0, 2.4, -5.7, 9, 6.5);
    lamplight(-12.0, 1.9, -5.6, 7, 5.5);
    lamplight(3.0, 2.3, -10.4, 5, 4.5);
  }

  const group = k.build();

  // ----------------------------------------------------------------------
  // Alive: the bus that stops across the road, cars, walkers, pigeons
  // ----------------------------------------------------------------------
  const ikarus = bus();
  ikarus.rotation.y = Math.PI;
  const passing = P.movingCar(C.brass2, { hatch: true });
  group.add(ikarus, passing);
  // the blocks on the south side of the road, never seen: one gap lets the sun
  // on to the crossing and the playground, the other on to the beer hall
  group.add(
    P.unseen((u) => {
      const m = toon(C.ink1);
      const block = (a: number, b: number, h: number) => u.box(b - a, h, 2, (a + b) / 2, 0, 8, m);
      block(-44, -18.9, 15);
      block(-15.5, -13.3, 13.2);
      block(-14.9, -14.3, 14.6);
      block(-8.6, 1.5, 15.6);
      block(-6.5, -4.5, 16.8);
      block(1.4, 44, 12.4);
    }),
  );

  /** The detective is on the crossing, or about to be. */
  const crossing = () => {
    const { x, z } = rig.target;
    return x > ZEBRA[0] - 0.9 && x < ZEBRA[1] + 0.9 && z < 0.7 && z > -5;
  };
  // the bus: comes from town, stands at its stop beyond the crossing, leaves west
  const BUS = { from: 34, stop: 12.2, gone: -34, z: -3.3 };
  let bx = 34;
  let wait = 0;
  let stopped = false;
  /**
   * A bus standing at its stop fills the lower half of the frame for anyone
   * across the road, or at the east end of the near side: then it drives on.
   */
  const inBusShadow = () => {
    const { x, z } = rig.target;
    return z < -4.4 || x > -1;
  };
  // the car eastbound on the near side gives way at the crossing
  let cx = -20;

  const movers: P.Mover[] = [
    // her rest is past the shop, not in front of the card in its window
    P.walker("townwoman", [-9.2, -5.6], [-0.8, -5.6], { speed: 1.0, rest: 3, recolor: [[C.red2, C.blue3]] }),
    P.walker("youth", [13.0, -6.0], [3.8, -6.6], { speed: 1.5, offset: 5 }),
    P.walker("townman", [13.2, -6.8], [2.4, -7.5], { speed: 0.8, offset: 9, rest: 4 }),
  ];
  for (const [px, pz, seed] of [
    [2.8, -9.2, 11],
    [3.6, -8.6, 12],
    [-9, -5.6, 13],
  ])
    movers.push(P.pigeonMover(px!, pz!, seed!));
  // stoves, and the breath of those who stand about
  movers.push(
    P.plume(-12.7, 4.8, -9.4, { height: 5, lean: 0.8, seed: 3, ink: C.grey5 }),
    P.plume(-6.1, 4.8, -9.2, { height: 5.5, lean: 0.8, seed: 8, ink: C.grey5 }),
    P.plume(-3.62, 2.72, 1.3, { height: 0.7, lean: 0.5, count: 5, seed: 5, ink: C.blue5, size: 2, opacity: 0.35 }),
    P.plume(-8.3, 2.85, -5.75, { height: 0.9, lean: 0.5, count: 7, seed: 6, ink: C.blue5, size: 2, opacity: 0.4 }),
  );
  group.add(...movers.map((m) => m.object));

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: {
      default: { x: 5.9, z: 2.0, yaw: -Math.PI / 2 },
      car: { x: 6.0, z: 1.5, yaw: -Math.PI / 2 },
      pub: { x: -7.0, z: -5.6, yaw: 0 },
      stop: { x: -1.4, z: 1.4, yaw: -Math.PI / 2 },
    },
    cameraBounds: { minX: -6.5, maxX: 6.5, minZ: -10, maxZ: -4.9 },
    views: { arrival: { pos: v(3, 11, 24.4), target: v(-1, 5.9, -13), fov: 37 } },
    ambience: "uranvaros",
    fill: { sky: "#8f97bc", ground: "#5c4852", intensity: 2.5 },
    dust: [],
    animate: (t, dt) => {
      for (const m of movers) m.update(t);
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
      passing.position.set(cx, 0, -0.9);
    },
  };
};
