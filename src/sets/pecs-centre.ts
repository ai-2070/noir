/**
 * Széchenyi tér, Pécs, looking north up the square: the mosque of pasha
 * Qasim (the Inner City parish church) on its terrace, the Trinity column, the
 * county hall on the left, the town hall with its clock tower on the right and
 * the Nádor beyond the mouth of Király utca. See docs/reference/pecs.md.
 *
 * Two states. The default is April 2006, before the square was rebuilt: a
 * raised garden in the middle, roadway and parked cars round it. "advent" is
 * December 2014: paved from wall to wall, snow, the tree and the wreath.
 */
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rng } from "../engine/textures";
import { extra } from "./court-people";
import * as P from "./pecs-centre-parts";
import * as T from "./pecs-centre-textures";
import { shell } from "./shell";
import { bigPlateTexture } from "./signs";

const FRONT = 3;
const WHITE = "#ffffff";
/** Toward the April sun. */
const SUN = new THREE.Vector3(-0.5, 0.54, 0.7);

export const buildPecsCentre: SetBuilder = (variant) => {
  const advent = variant.includes("advent");
  const k = new Kit();
  const { floor, frontRail } = shell(k);
  const flat = (map: THREE.Texture, lit = false) => toon(WHITE, { map, emissive: lit ? C.wood2 : undefined });
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const snow = toon(C.grey6);
  const iron = toon(C.ink3);
  const stone = toon(C.grey5);
  const stoneDk = toon(C.grey3);

  const tiles = flat(T.tilesTexture(advent));
  const zsolnayTiles = flat(T.tilesTexture(advent, true));

  /** A tiled roof sloping up and back from the eaves at z0 to the ridge at z1. */
  const roof = (w: number, z0: number, z1: number, y: number, rise: number, m: THREE.Material) => {
    const run = z0 - z1;
    const len = Math.hypot(run, rise);
    k.box(w, 0.22, len + 0.3, 0, y + rise / 2 - 0.11, (z0 + z1) / 2, m, {
      worldUV: [2, 2],
      rot: [Math.atan2(rise, run), 0, 0],
    });
    k.box(w, 0.14, 0.3, 0, y + rise - 0.02, z1, toon(C.red1));
  };

  /**
   * A plate that faces the camera although it hangs on a turned front: its
   * place is taken in the front's frame, the plate itself added in the world's.
   */
  const signs: { at: THREE.Vector3; w: number; h: number; map: THREE.Texture; legs: boolean }[] = [];
  const sign = (x: number, y: number, z: number, board: { map: THREE.Texture; w: number; h: number }, legs = true) =>
    signs.push({ at: k.here(x, y, z), legs, ...board });
  /** Lettering enlarged: from the arrival view a plate at its own size loses rows. */
  const big = (b: { map: THREE.Texture; w: number; h: number }, s: number) => ({ map: b.map, w: b.w * s, h: b.h * s });

  /**
   * A house front in its own frame: facade at z = 0 facing +z. Its footprint is
   * blocked by small squares along the facade, since a turned rectangle would
   * block far more than the house.
   */
  const house = (
    x: number,
    z: number,
    yaw: number,
    w: number,
    h: number,
    wall: string,
    face: THREE.Texture,
    build?: () => void,
    roofTiles: THREE.Material = tiles,
  ) => {
    k.push(x, 0, z, yaw);
    k.box(w, h, 3.6, 0, 0, -1.82, toon(wall));
    k.panel(w, h, 0, h / 2, 0, flat(face, advent));
    k.box(w + 0.4, 0.22, 0.5, 0, h - 0.12, 0.1, stone);
    if (advent) k.box(w + 0.42, 0.08, 0.52, 0, h + 0.1, 0.1, snow);
    roof(w + 0.3, 0.2, -3.8, h + 0.1, 1.7, roofTiles);
    build?.();
    const along = Array.from({ length: Math.ceil(w / 1.2) + 1 }, (_, i) => k.here(-w / 2 + i * 1.2, 0, -0.6));
    k.pop();
    for (const p of along) k.collide(p.x, p.z, 1.3, 1.3);
    for (const s of signs.splice(0)) {
      // tilted far enough back for the play camera, not so far the arrival view loses rows
      k.panel(s.w, s.h, s.at.x, s.at.y, s.at.z, P.unlit(s.map, advent ? 0.9 : 1), { rot: [-0.7, 0, 0] });
      // a dark frame behind, and two legs down to the pavement
      k.box(s.w + 0.16, s.h + 0.16, 0.06, s.at.x, s.at.y - s.h / 2 - 0.08, s.at.z - 0.08, iron, {
        rot: [-0.7, 0, 0],
      });
      if (s.legs)
        for (const dx of [-s.w / 2 + 0.65, s.w / 2 - 0.65])
          k.box(0.1, s.at.y - s.h / 2, 0.1, s.at.x + dx, 0, s.at.z - 0.15, iron);
    }
  };

  /** A flag on a staff leaning out from a front. */
  const flag = (x: number, y: number, hues: string[]) => {
    k.box(0.06, 0.06, 1.5, x, y + 0.45, 0.65, iron, { rot: [-0.55, 0, 0], cast: false });
    for (const [i, hue] of hues.entries())
      k.box(0.7, 0.3, 0.05, x + 0.38, y + 0.55 - i * 0.3, 1.2, toon(hue), { cast: false });
  };

  /** The square's black lamp posts, three white globes and a flower basket. */
  const lamp = (x: number, z: number) => {
    k.cyl(0.18, 0.26, 0.4, x, 0, z, iron, 8);
    k.cyl(0.07, 0.1, 3.9, x, 0.4, z, iron, 7);
    k.box(1.1, 0.07, 0.07, x, 3.95, z, iron);
    for (const dx of [-0.55, 0, 0.55])
      k.sphere(0.19, x + dx, dx ? 4.18 : 4.55, z, advent ? glow(C.skin1, 2.3) : toon(C.grey6));
    if (!advent) {
      // two hanging baskets of geraniums, one to each side of the post
      k.box(1.3, 0.06, 0.06, x, 3.05, z, iron);
      for (const s of [-1, 1]) {
        const bx = x + s * 0.62;
        k.cyl(0.34, 0.16, 0.3, bx, 2.42, z, toon(C.wood4), 8);
        k.sphere(0.36, bx, 2.76, z, toon(C.green3), { squash: [1, 0.55, 1] });
        for (const [dx, dy, dz] of [
          [-0.18, 0.18, 0.06],
          [0.1, 0.22, -0.08],
          [0.2, 0.12, 0.16],
          [-0.04, 0.16, 0.24],
        ] as const)
          k.sphere(0.1, bx + dx, 2.76 + dy, z + dz, toon(dx > 0.15 ? C.red5 : C.red4), { cast: false });
        for (const dx of [-0.26, 0.05, 0.27])
          k.box(0.09, 0.34, 0.06, bx + dx, 2.3 - Math.abs(dx) * 0.4, z + 0.3, toon(C.green4), { cast: false });
      }
    }
    k.collide(x, z, 0.4, 0.4);
  };

  // ======================================================================
  // Ground
  // ======================================================================
  floor(-24, 24, -30, FRONT, advent ? flat(T.slabsTexture(true)) : toon(C.ink4), 4);
  frontRail(-24, 24, FRONT);
  k.collide(-14, -4.5, 0.8, 16);
  k.collide(14, -4.5, 0.8, 16);
  k.collide(0, -10.75, 28.8, 0.8);
  if (!advent) {
    // the ground in one piece, and over it the standing water, which keeps its own light
    const { x0, x1, z0, z1 } = T.GROUND;
    const at = [x1 - x0, z1 - z0, (x0 + x1) / 2] as const;
    k.decal(...at, 0.006, (z0 + z1) / 2, flat(T.wetSquareTexture()));
    k.decal(...at, 0.02, (z0 + z1) / 2, P.unlit(T.mirrorTexture(), 0.95));
  }

  // ======================================================================
  // The garden in the middle (2006) or the open paving (2014)
  // ======================================================================
  if (!advent) {
    // the low wall of white blocks that holds the garden, open in the middle and at the back
    const r = rng(58);
    const run = (xa: number, za: number, xb: number, zb: number) => {
      const len = Math.hypot(xb - xa, zb - za);
      const n = Math.max(1, Math.round(len / 0.62));
      const yaw = Math.atan2(-(zb - za), xb - xa);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const tone = r() < 0.5 ? C.grey5 : r() < 0.5 ? C.grey6 : C.grey4;
        k.box(len / n - 0.05, 0.42, 0.46, xa + (xb - xa) * t, 0, za + (zb - za) * t, toon(tone), { rot: [0, yaw, 0] });
      }
      k.box(len + 0.1, 0.12, 0.56, (xa + xb) / 2, 0.42, (za + zb) / 2, stoneDk, { rot: [0, yaw, 0] });
      for (let i = 0; i <= n; i++) k.collide(xa + ((xb - xa) * i) / n, za + ((zb - za) * i) / n, 0.5, 0.5);
    };
    run(-7.4, 0.95, -3.4, 1.05);
    run(3.4, 1.05, 7.4, 0.95);
    run(-7.4, 0.95, -8.7, -0.2);
    run(7.4, 0.95, 8.7, -0.2);
    run(-8.7, -0.2, -8.7, -2.4);
    run(8.7, -0.2, 8.7, -2.4);
    // lawns with the spring planting: tulips and pansies
    for (const [x, z, w, d] of [
      [-6.0, -6.2, 4.4, 1.9],
      [6.2, -6.3, 3.6, 1.7],
      [-5.3, 0.0, 3.2, 1.0],
      [5.3, 0.0, 3.2, 1.0],
    ] as const) {
      k.decal(w, d, x, 0.03, z, flat(T.lawnTexture()), { worldUV: [8, 4] });
      k.box(w + 0.16, 0.1, 0.1, x, 0, z + d / 2, stoneDk);
      k.box(w + 0.16, 0.1, 0.1, x, 0, z - d / 2, stoneDk);
      for (let i = 0; i < w * 9; i++) {
        const px = x - w / 2 + 0.2 + r() * (w - 0.4);
        const pz = z - d / 2 + 0.2 + r() * (d - 0.4);
        const hue = i % 7 < 3 ? C.red4 : i % 7 < 5 ? C.brass3 : C.dusk1;
        k.box(0.04, 0.2, 0.04, px, 0, pz, toon(C.green4), { cast: false });
        k.box(0.13, 0.13, 0.13, px, 0.18, pz, toon(hue), { cast: false });
      }
    }
    // one tree only: a second on the east would stand between the camera and Hunyadi
    k.push(-7.6, 0, -7.0);
    P.tree(k, 1, true);
    k.pop();
    // parked along the terrace road, noses to the mosque, as they were then
    for (const [x, paint, hatch] of [
      [-7.9, C.red4, true],
      [-5.4, C.grey4, false],
      [4.6, C.blue2, true],
    ] as const) {
      k.push(x, 0, -8.85, Math.PI / 2);
      P.car(k, paint, { hatch });
      k.pop();
      k.collide(x, -8.85, 1.9, 3.3);
    }
  } else {
    // the broad shallow steps of the new paving
    for (const z of [-7.6, -8.2, -8.8]) {
      k.box(17, 0.06, 0.34, 0, 0, z, toon(C.grey4));
      k.box(17, 0.02, 0.12, 0, 0.06, z + 0.11, snow, { cast: false });
    }
  }

  // ======================================================================
  // The terrace and the mosque
  // ======================================================================
  {
    const Y = 1.1;
    // retaining wall, the stair in its middle, the iron railing
    for (const [x, w] of [
      [-5.85, 7.3],
      [5.85, 7.3],
    ] as const) {
      k.box(w, Y, 1.0, x, 0, -11.6, stone);
      k.box(w + 0.05, 0.14, 1.1, x, Y, -11.6, toon(C.grey6));
    }
    for (let i = 0; i < 4; i++) {
      k.box(4.4, 0.275 * (4 - i), 0.34, 0, 0, -11.25 + i * 0.31, stone);
      k.box(4.4, 0.04, 0.1, 0, 0.275 * (4 - i), -11.12 + i * 0.31, advent ? snow : toon(C.grey6), { cast: false });
    }
    k.box(19, Y, 12, 0, 0, -18.1, toon(C.grey4));
    for (let x = -9.3; x <= 9.3; x += 0.3) {
      if (Math.abs(x) < 2.3) continue;
      k.box(0.05, 0.7, 0.05, x, Y + 0.12, -11.2, iron, { cast: false });
      if (Math.round(x / 0.3) % 4 === 0) k.sphere(0.09, x, Y + 0.5, -11.2, iron);
    }
    for (const x of [-5.85, 5.85]) k.box(7.1, 0.07, 0.07, x, Y + 0.82, -11.2, iron);
    // the bronze relief and the marble tablets of the memorial on the wall
    k.box(2.6, 0.55, 0.08, -5.6, 0.28, -11.06, toon(C.green2));
    for (let i = 0; i < 7; i++) k.box(0.14, 0.34, 0.05, -6.6 + i * 0.34, 0.36, -11.0, toon(C.green4));
    for (const x of [-7.4, -3.8]) k.box(0.7, 0.55, 0.08, x, 0.28, -11.06, toon(C.grey6));

    // the square hall with its cut corners, extruded and faced in ashlar
    const plan = new THREE.Shape(
      [
        [-4.7, 0],
        [4.7, 0],
        [5.7, -1],
        [5.7, -8],
        [4.7, -9],
        [-4.7, -9],
        [-5.7, -8],
        [-5.7, -1],
      ].map(([x, z]) => new THREE.Vector2(x!, -z! * 0.75)),
    );
    // kept low and near: the cross on the dome has to fit the view from the stair
    const hh = 4;
    const hall = new THREE.ExtrudeGeometry(plan, { depth: hh, bevelEnabled: false });
    hall.rotateX(-Math.PI / 2);
    const ash = flat(T.ashlarTexture(), advent);
    // plan y becomes world -z after the turn, so the front sits at the origin
    const front = -12.3;
    k.add(hall, 0, Y, front, ash, { worldUV: [4, 4], rot: [0, 0, 0] });
    k.panel(9.4, hh, 0, Y + hh / 2, front + 0.02, flat(T.mosqueFrontTexture(advent), advent));
    k.box(9.6, 0.16, 0.2, 0, Y + hh - 0.08, front + 0.08, stone);
    if (advent) k.box(9.5, 0.08, 0.3, 0, Y + hh + 0.08, front + 0.02, snow);
    // the green copper downpipe on the left corner
    k.cyl(0.08, 0.08, hh, -4.75, Y, front + 0.06, toon(C.green4), 6);

    // drum, dome, finial
    const mid = front - 3.3;
    const drum = new THREE.CylinderGeometry(3.7, 3.7, 0.9, 8, 1, false, -Math.PI / 8);
    k.add(drum, 0, Y + hh + 0.45, mid, flat(T.drumTexture(advent), advent));
    k.cyl(3.9, 3.9, 0.14, 0, Y + hh + 0.9, mid, toon(C.grey5), 8, { rot: [0, Math.PI / 8, 0] });
    const dome = new THREE.SphereGeometry(3.5, 24, 9, 0, Math.PI * 2, 0, Math.PI / 2);
    dome.scale(1, 0.7, 1);
    const eaves = Y + hh + 1.02;
    k.add(dome, 0, eaves, mid, toon(WHITE, { map: T.domeTexture(advent), emissive: advent ? C.green1 : undefined }));
    const top = eaves + 3.5 * 0.7;
    const gilt = advent ? glow(C.brass3, 1.5) : toon(C.brass3, { emissive: C.brass1 });
    k.cyl(0.08, 0.16, 0.35, 0, top - 0.06, mid, gilt, 6);
    k.sphere(0.17, 0, top + 0.36, mid, gilt);
    // the crescent, horns up, and the cross that stands in it
    k.add(new THREE.TorusGeometry(0.44, 0.11, 4, 12, Math.PI * 1.3), 0, top + 0.94, mid, gilt, {
      rot: [0, 0, Math.PI * 0.85],
    });
    k.box(0.14, 1.0, 0.12, 0, top + 0.62, mid, gilt);
    k.box(0.6, 0.14, 0.12, 0, top + 1.24, mid, gilt);

    // the curved twentieth-century wing behind, round windows under its rim
    const pale = flat(T.paleStoneTexture(), advent);
    const wing = new THREE.CylinderGeometry(5.6, 5.6, 3.8, 24, 1, false, -Math.PI, Math.PI);
    k.add(wing, -3.8, Y + 1.9, -20.2, pale, { worldUV: [4, 4] });
    k.cyl(5.75, 5.75, 0.2, -3.8, Y + 3.8, -20.2, advent ? snow : toon(C.grey1), 24);
    for (let i = 0; i < 6; i++) {
      const a = -0.35 - i * 0.44;
      k.cyl(
        0.24,
        0.24,
        0.1,
        -3.8 + Math.sin(a) * 5.6,
        Y + 2.7,
        -20.2 + Math.cos(a) * 5.6,
        toon(advent ? C.brass2 : C.ink2),
        9,
        {
          rot: [Math.PI / 2, 0, -a],
        },
      );
    }
    for (const [x, z, h] of [
      [-6.5, -12.3, 4.4],
      [-7.4, -12.6, 3.4],
    ] as const) {
      k.push(x, Y, z);
      P.cypress(k, h, advent);
      k.pop();
    }
    // the east pair stand back from the corner, clear of the Nádor's name
    for (const [x, z, s] of [
      [7.2, -13.6, 5],
      [8.3, -16.4, 6],
    ] as const) {
      k.push(x, Y, z);
      P.tree(k, s, !advent, advent);
      k.pop();
    }
  }

  // ======================================================================
  // The Trinity column (1908): stepped foot, pedestal with a dark relief,
  // saints, the obelisk with its garlands, the gilded glory on top
  // ======================================================================
  {
    const x = 3.6;
    const z = -4.3;
    const white = toon(C.grey5);
    const pale = toon(C.grey6);
    const gold = toon(C.brass3);
    for (const [i, s] of [3.2, 2.7, 2.2].entries()) {
      k.box(s, 0.2, s, x, i * 0.2, z, i % 2 ? white : pale);
      if (advent) k.box(s - 0.1, 0.03, 0.2, x, i * 0.2 + 0.2, z + s / 2 - 0.12, snow, { cast: false });
    }
    k.box(1.5, 1.5, 1.5, x, 0.6, z, white);
    k.box(1.74, 0.18, 1.74, x, 2.1, z, pale);
    k.box(0.9, 0.9, 0.06, x, 0.9, z + 0.76, toon(C.green1));
    for (const [dx, dy] of [
      [-0.2, 0.2],
      [0.12, 0.34],
      [0.22, 0.12],
    ]) {
      k.box(0.14, 0.34, 0.04, x + dx!, 0.9 + dy!, z + 0.8, toon(C.green3));
    }
    // the saints at the corners and the Trinity above
    const figure = (fx: number, fy: number, fz: number) => {
      k.cyl(0.1, 0.19, 0.62, fx, fy, fz, pale, 7);
      k.sphere(0.11, fx, fy + 0.74, fz, pale);
      k.box(0.46, 0.09, 0.1, fx, fy + 0.4, fz + 0.06, pale);
    };
    figure(x - 0.75, 2.28, z + 0.4);
    figure(x + 0.75, 2.28, z + 0.4);
    figure(x, 2.28, z + 0.72);
    k.box(1.0, 0.9, 1.0, x, 2.28, z, white);
    k.box(1.16, 0.12, 1.16, x, 3.18, z, pale);
    figure(x - 0.34, 3.3, z + 0.28);
    figure(x + 0.34, 3.3, z + 0.28);
    k.box(0.09, 1.0, 0.09, x - 0.66, 3.55, z + 0.44, gold, { rot: [0, 0, 0.5] });
    k.box(0.44, 0.09, 0.09, x - 0.78, 4.15, z + 0.44, gold, { rot: [0, 0, 0.5] });
    k.cyl(0.19, 0.36, 3.1, x, 3.3, z, white, 4, { rot: [0, Math.PI / 4, 0] });
    // cloud banked round the foot of the shaft, one winged head in it half way
    // up, and two collars: a zigzag of single balls read as a twisted pipe
    for (const [dx, dy, r] of [
      [-0.24, 3.5, 0.2],
      [0.22, 3.56, 0.22],
      [0, 3.72, 0.2],
      [-0.1, 3.98, 0.13],
    ])
      k.sphere(r!, x + dx!, dy!, z + 0.3, pale);
    k.sphere(0.13, x, 4.95, z + 0.27, pale);
    for (const s of [-1, 1]) k.box(0.3, 0.1, 0.06, x + s * 0.22, 4.95, z + 0.27, white, { rot: [0, 0, s * 0.45] });
    k.box(0.52, 0.08, 0.52, x, 4.4, z, pale);
    k.box(0.42, 0.08, 0.42, x, 5.6, z, pale);
    k.box(0.6, 0.2, 0.6, x, 6.4, z, pale);
    for (let i = 0; i < 6; i++)
      k.box(1.15, 0.07, 0.06, x, 6.95, z, glow(C.brass3, advent ? 1.5 : 1), {
        rot: [0, 0, (i * Math.PI) / 6],
        cast: false,
      });
    k.sphere(0.2, x, 6.98, z + 0.05, gold);
    k.box(0.44, 0.1, 0.06, x, 6.98, z + 0.24, pale);
    k.collide(x, z, 3.0, 3.0);
  }

  // ======================================================================
  // Hunyadi on horseback (1956), on a round stone drum
  // ======================================================================
  {
    const x = 8.7;
    const z = -6.0;
    k.cyl(1.0, 1.15, 1.5, x, 0, z, toon(C.grey4), 14);
    k.cyl(1.12, 1.12, 0.16, x, 1.5, z, stone, 14);
    k.push(x, 1.66, z, 0);
    P.horseman(k, advent);
    k.pop();
    k.collide(x, z, 2.2, 2.2);
    // a chained-off strip behind the plinth
    for (const dx of [-1.1, 0, 1.1]) k.box(0.14, 0.7, 0.14, x + dx, 0, z - 2.2, iron);
    k.box(2.2, 0.05, 0.05, x, 0.55, z - 2.2, iron, { cast: false });
    k.collide(x, z - 1.6, 2.4, 1.4);
  }

  // ======================================================================
  // The county hall on the west side: white, the café, the domed corner
  // ======================================================================
  house(
    -15.6,
    -4.6,
    0.92,
    11,
    8.4,
    C.grey5,
    T.countyTexture(advent),
    () => {
      // the round corner turret with its red dome, at the near end
      k.cyl(1.15, 1.15, 9.6, -5.5, 0, -0.5, toon(C.grey5), 12);
      for (const y of [3.0, 5.3, 7.6]) {
        k.cyl(1.22, 1.22, 0.14, -5.5, y, -0.5, stone, 12);
        for (const a of [-0.5, 0.25, 1.0])
          k.box(
            0.4,
            0.9,
            0.1,
            -5.5 + Math.sin(a) * 1.15,
            y + 0.6,
            -0.5 + Math.cos(a) * 1.15,
            toon(advent ? C.brass2 : C.blue1),
            {
              rot: [0, a, 0],
            },
          );
      }
      k.cyl(1.3, 1.3, 0.2, -5.5, 9.6, -0.5, stone, 12);
      k.add(new THREE.SphereGeometry(1.2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), -5.5, 9.8, -0.5, toon(C.red3));
      k.cyl(0.06, 0.2, 0.9, -5.5, 10.9, -0.5, toon(C.brass2), 6);
      if (advent) k.sphere(0.5, -5.5, 10.85, -0.5, snow, { squash: [1.4, 0.4, 1.4] });
      for (const [x, hues] of [
        [3.4, [C.red4, C.grey6, C.green4]],
        [0.4, [C.blue2, C.brass2, C.blue2]],
        [1.8, [C.red3, C.brass3, C.blue1]],
      ] as const)
        flag(x, 3.7, [...hues]);
      // the café under its white awning
      k.box(4.6, 0.1, 1.2, -2.4, 2.45, 0.55, toon(C.grey6), { rot: [0.3, 0, 0] });
      k.box(4.6, 0.22, 0.06, -2.4, 2.04, 1.12, toon(C.grey5));
      // at the end of the café's terrace on its own legs, just past where anyone walks
      sign(-0.66, 2.9, 1.82, T.lettering("KÁVÉHÁZ", C.wood1, C.grey6, 2));
      // the coffee house has its lamps on against the grey of the day
      if (!advent)
        for (const i of [1, 2, 3]) k.panel(0.5, 0.86, (10.5 + i * 19) / 16 - 5.5, 0.74, 0.03, glow(C.brass2, 0.95));
      if (!advent)
        for (const x of [-3.6, -1.6]) {
          k.cyl(0.38, 0.38, 0.06, x, 0.9, 1.35, stone, 10);
          k.cyl(0.05, 0.12, 0.9, x, 0, 1.35, iron, 6);
        }
    },
    zsolnayTiles,
  );

  // ======================================================================
  // The town hall on the east side, its clock tower at the Király utca corner
  // ======================================================================
  house(16.3, -2.8, -0.92, 10, 8, C.wood7, T.townHallTexture(advent), () => {
    const ochre = toon(C.wood7);
    k.box(2.6, 9.2, 2.6, -4.1, 0, -1.1, ochre);
    k.panel(2.6, 2.8, -4.1, 7.6, 0.22, ochre);
    for (const y of [5.9, 9.0]) k.box(2.95, 0.24, 2.95, -4.1, y, -1.1, stone);
    k.panel(
      1.5,
      1.5,
      -4.1,
      7.6,
      0.25,
      P.unlit(T.clockTexture(advent, advent ? 5 : 3, advent ? 10 : 35), advent ? 1.6 : 0.95),
    );
    k.cyl(0.55, 1.35, 1.4, -4.1, 9.24, -1.1, toon(C.ink4), 8);
    k.cyl(0.4, 0.55, 0.9, -4.1, 10.6, -1.1, ochre, 8);
    k.cyl(0.02, 0.5, 1.2, -4.1, 11.5, -1.1, toon(C.ink4), 8);
    if (advent) k.sphere(0.9, -4.1, 10.3, -1.1, snow, { squash: [1.2, 0.3, 1.2] });
    // the central dome on the roof
    k.cyl(1.2, 1.2, 0.9, 0.3, 8.1, -0.8, ochre, 10);
    k.add(new THREE.SphereGeometry(1.25, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0.3, 9, -0.8, toon(C.ink4));
    k.cyl(0.05, 0.14, 1.1, 0.3, 10.1, -0.8, toon(C.brass1), 6);
    // the balcony over the door, and the flags
    k.box(4.6, 0.16, 0.6, 0, 2.85, 0.3, stone);
    for (let x = -2.2; x <= 2.2; x += 0.3) k.box(0.05, 0.6, 0.05, x, 3.0, 0.56, iron, { cast: false });
    k.box(4.6, 0.07, 0.07, 0, 3.6, 0.56, iron);
    for (const [x, hues] of [
      [-0.9, [C.red4, C.grey6, C.green4]],
      [0.6, [C.blue2, C.brass2, C.blue2]],
      [2.1, [C.brass3, C.blue1, C.brass3]],
    ] as const)
      flag(x, 3.5, [...hues]);
  });

  // ======================================================================
  // The Nádor, and the houses that close the upper corners
  // ======================================================================
  house(12.2, -12.9, -0.55, 7, 7, "#c4793f", T.nadorTexture(advent), () => {
    k.box(7.2, 1.7, 0.3, 0, 7.1, -0.1, toon("#c4793f"));
    k.box(7.4, 0.14, 0.45, 0, 8.8, -0.1, toon(C.wood7));
    // on two iron arms over the ground floor: the plate faces the camera, the house does not
    for (const dx of [-1.4, 0.6]) k.box(0.09, 0.09, 1.2, dx, 5.3, 0.55, iron, { cast: false });
    // high enough to clear Hunyadi's helmet from across the square. It hangs
    // nearer the lens than the paving, so it is cut small to land a texel on a pixel.
    const map = bigPlateTexture("NÁDOR", C.wood1, C.skin0);
    const img = map.image as { width: number; height: number };
    sign(-0.4, 5.4, 1.2, { map, w: (img.width / 16) * 0.94, h: (img.height / 16) * 0.98 }, false);
  });
  house(-15.6, -15.4, 0.55, 8, 6, C.grey6, T.houseTexture(C.grey6, advent, 12));
  house(20.6, -9.6, -0.9, 6, 6.6, C.skin0, T.houseTexture(C.skin0, advent, 13));
  house(-21.4, 1.2, 1.3, 5, 6, C.grey5, T.houseTexture(C.grey5, advent, 14));
  // the street behind the mosque, so that looking north does not end in bare ground
  house(-12.4, -22.4, 0.2, 8, 5.4, C.skin0, T.houseTexture(C.skin0, advent, 15));
  house(11.2, -22.8, -0.12, 9, 6.2, C.grey5, T.houseTexture(C.grey5, advent, 16));
  house(20.4, -19.6, -0.5, 7, 5.4, C.grey6, T.houseTexture(C.grey6, advent, 17));

  // ======================================================================
  // Street furniture
  // ======================================================================
  // a clipped bay in a tub at the café's door, where the sign would hide a man
  k.cyl(0.3, 0.22, 0.6, -13.2, 0, -4.4, toon(C.wood4), 8);
  k.sphere(0.45, -13.2, 1.0, -4.4, toon(advent ? C.green1 : C.green2));
  if (advent) k.sphere(0.3, -13.2, 1.35, -4.4, snow, { squash: [1.2, 0.5, 1.2] });
  k.collide(-13.2, -4.2, 0.6, 1.5);
  lamp(-8.9, 1.55);
  lamp(8.9, 1.55);
  lamp(-9.2, -7.6);
  lamp(10.6, -7.9);
  // the Zsolnay fountain: a basin, four ox heads, the stem with its green-gold glaze
  {
    const x = -10.9;
    const z = -4.2;
    P.oxFountain(k, x, z, advent);
    k.collide(x, z, 3.0, 3.0);
  }
  for (const [x, z] of [
    [-3.9, -3.5],
    [-3.9, -5.9],
  ]) {
    k.push(x!, 0, z!);
    P.parkBench(k, advent ? C.wood4 : C.grey6, advent ? C.ink3 : C.grey4);
    if (advent) k.box(2.1, 0.06, 0.4, 0, 0.7, 0.04, snow);
    k.pop();
  }

  // ======================================================================
  // 2006: the flower seller, the newspaper stand, the taxis, the car
  // ======================================================================
  if (!advent) {
    // buckets of tulips and daffodils on a trestle, more on the ground
    const r = rng(16);
    k.box(2.3, 0.1, 0.8, -6.3, 0.82, -1.0, toon(C.wood5));
    for (const x of [-7.3, -5.3]) k.box(0.1, 0.82, 0.7, x, 0, -1.0, toon(C.wood3));
    const bucket = (x: number, y: number, z: number, hue: string) => {
      k.cyl(0.2, 0.15, 0.4, x, y, z, toon(C.blue3), 8);
      for (let i = 0; i < 6; i++)
        k.box(0.11, 0.14, 0.11, x + (r() - 0.5) * 0.3, y + 0.5 + r() * 0.24, z + (r() - 0.5) * 0.3, toon(hue));
      k.box(0.16, 0.3, 0.16, x, y + 0.3, z, toon(C.green4));
    };
    for (const [i, hue] of [C.red4, C.brass3, C.grey6, C.dusk1].entries()) bucket(-7.1 + i * 0.55, 0.92, -0.95, hue);
    bucket(-7.6, 0, -0.5, C.brass3);
    bucket(-5.0, 0, -0.5, C.red5);
    k.collide(-6.3, -1.0, 2.5, 0.9);

    // the newspaper stand: open to the front, so the man selling is in it
    const green = toon(C.green2);
    k.box(2.0, 2.8, 0.16, 6.5, 0, -2.6, green);
    for (const x of [5.55, 7.45]) {
      k.box(0.14, 2.8, 0.7, x, 0, -2.3, green);
      k.box(0.12, 2.8, 0.12, x, 0, -1.3, toon(C.green1));
    }
    k.box(2.3, 0.14, 0.6, 6.5, 2.8, -2.5, toon(C.green1));
    k.box(2.04, 1.05, 0.4, 6.5, 0, -1.35, green);
    k.box(2.14, 0.1, 0.56, 6.5, 1.05, -1.32, toon(C.wood4));
    for (let i = 0; i < 5; i++) {
      const px = 5.9 + i * 0.3;
      // magazines hung on the back wall, papers on the counter, more clipped in front
      k.box(0.24, 0.34, 0.04, px, 1.9 + (i % 2) * 0.12, -2.5, toon([C.red4, C.grey6, C.blue3][i % 3]!));
      k.box(0.26, 0.05, 0.34, px, 1.15, -1.3, toon(i % 2 ? C.grey6 : C.grey5));
      k.box(0.26, 0.4, 0.04, px, 0.45, -1.13, toon(i % 2 ? C.grey6 : C.grey5));
      k.box(0.2, 0.07, 0.03, px, 0.74, -1.1, toon(i % 3 ? C.ink3 : C.red4));
    }
    extra(k, { who: "oldman", x: 6.5, z: -1.95, yaw: 0, pose: "stand", bend: { upperArmR: -0.5, foreArmR: -0.9 } });
    const paper = big(T.lettering("HÍRLAP", C.grey6, C.red2), 1.35);
    k.panel(paper.w, paper.h, 6.5, 3.35, -2.3, P.unlit(paper.map, 1), { rot: [-0.7, 0, 0] });
    // bundles and the stand's own back fill what would otherwise hide a man
    for (let i = 0; i < 6; i++)
      k.box(0.55, 0.22, 0.4, 5.9 + (i % 3) * 0.6, Math.floor(i / 3) * 0.23, -3.1 - (i % 2) * 0.1, toon(C.wood6));
    k.collide(6.5, -2.35, 2.1, 2.4);

    // the taxi rank by the town hall
    for (const [z, paint] of [
      [-4.6, C.grey6],
      [-0.6, C.brass2],
    ] as const) {
      k.push(11.6, 0, z, Math.PI / 2);
      P.car(k, paint, { taxi: true });
      k.pop();
      k.collide(11.6, z, 1.9, 3.8);
    }
    k.box(0.09, 2.3, 0.09, 10.9, 0, -1.4, toon(C.grey4));
    const taxi = big(T.lettering("TAXI", C.grey6, C.blue1), 1.5);
    k.panel(taxi.w, taxi.h, 10.9, 2.7, -1.25, P.unlit(taxi.map, 1), { rot: [-0.7, 0, 0] });
    k.collide(10.9, -1.4, 0.3, 0.3);
    // a no-entry disc at the corner of the garden
    k.box(0.08, 2.2, 0.08, -8.9, 0, -0.9, toon(C.grey4));
    k.cyl(0.42, 0.42, 0.07, -8.9, 2.2, -0.85, toon(C.red4), 12, { rot: [Math.PI / 2 - 0.5, 0, 0] });
    k.box(0.52, 0.13, 0.05, -8.9, 2.59, -0.66, toon(C.grey6), { rot: [-0.5, 0, 0] });

    // the detective's car, left at the kerb
    k.push(-11.2, 0, 0.9);
    P.car(k, C.blue1, { hatch: false });
    k.pop();
    k.collide(-11.2, 0.9, 4.0, 1.9);

    // people who only sit
    extra(k, { who: "oldman", x: -3.5, z: -5.85, yaw: 0.2, y: -0.35, head: -0.3 });
  }

  // ======================================================================
  // Advent: the tree, the wreath with its four candles, stalls, strings of light
  // ======================================================================
  if (advent) {
    const r = rng(1224);
    // the tree
    const tx = -6.4;
    const tz = -3.9;
    k.cyl(0.25, 0.3, 0.6, tx, 0, tz, toon(C.wood2), 8);
    for (let i = 0; i < 6; i++) {
      const rad = 1.85 - i * 0.27;
      const y = 0.55 + i * 0.95;
      k.cyl(rad * 0.25, rad, 1.25, tx, y, tz, toon(i % 2 ? C.green2 : C.green1), 11);
      k.cyl(rad * 0.3, rad * 0.45, 0.1, tx, y + 0.9, tz, snow, 11);
      for (let j = 0; j < 11; j++) {
        const a = (j / 11) * Math.PI * 2 + i * 0.4;
        const hue = [C.brass3, C.red5, C.skin1, C.neonTealLt][Math.floor(r() * 4)]!;
        k.sphere(0.08, tx + Math.cos(a) * rad * 0.86, y + 0.22, tz + Math.sin(a) * rad * 0.86, glow(hue, 1.8));
      }
    }
    for (let i = 0; i < 3; i++)
      k.box(0.62, 0.11, 0.08, tx, 6.55, tz, glow(C.brass3, 2), { rot: [0, 0, (i * Math.PI) / 3], cast: false });
    k.collide(tx, tz - 0.5, 3.2, 4.2);

    // the wreath: fir round a stone table, four candles, all lit
    const wx = -0.9;
    const wz = -1.5;
    k.cyl(0.9, 1.0, 0.55, wx, 0, wz, stoneDk, 12);
    k.add(new THREE.TorusGeometry(1.05, 0.26, 6, 18), wx, 0.82, wz, toon(C.green2), { rot: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      k.sphere(0.1, wx + Math.cos(a) * 1.05, 1.08, wz + Math.sin(a) * 1.05, toon(i % 3 ? C.green3 : C.red4));
    }
    for (const [i, a] of [0.8, 2.35, 3.9, 5.5].entries()) {
      const cx = wx + Math.cos(a) * 0.62;
      const cz = wz + Math.sin(a) * 0.62;
      k.cyl(0.11, 0.11, 0.8, cx, 0.55, cz, toon(i === 2 ? C.dusk1 : C.dusk0), 8);
      k.cyl(0.02, 0.08, 0.22, cx, 1.35, cz, glow(C.brass3, 2.6), 6);
    }
    k.collide(wx, wz, 2.2, 2.2);

    // wooden stalls with snow on their roofs
    /** A stall; `back` sets the back wall and roof off the counter to leave room for a seller. */
    const stall = (x: number, z: number, seed: number, goods: string[], back = 0.5) => {
      const q = rng(seed);
      const wood = toon(C.wood4);
      const tall = back > 0.5 ? 3.4 : 2.4;
      k.box(2.4, 1.0, 0.9, x, 0, z, wood);
      k.box(2.5, 0.1, 1.05, x, 1.0, z, toon(C.wood5));
      for (const dx of [-1.15, 1.15])
        for (const dz of [-back, 0.45]) k.box(0.1, dz < 0 ? tall : 2.4, 0.1, x + dx, 0, z + dz, toon(C.wood3));
      k.box(2.4, 1.6, 0.1, x, 0.9, z - back, toon(C.wood2));
      const eaves = z - back + 0.15 - (back > 0.5 ? 0.25 : 0);
      k.box(2.8, 0.1, 1.0, x, tall + 0.05, eaves, toon(C.wood3), { rot: [-0.35, 0, 0] });
      k.box(2.9, 0.12, 0.95, x, tall + 0.16, eaves, snow, { rot: [-0.35, 0, 0] });
      for (let i = 0; i < 12; i++) {
        const gx = x - 1 + q() * 2;
        const h = 0.14 + q() * 0.2;
        const gz = z - 0.3 + q() * 0.6;
        // the left of the seller's counter is the chestnut pan
        if (back > 0.5 && gx < x - 0.2) continue;
        k.box(0.14, h, 0.14, gx, 1.1, gz, toon(goods[i % goods.length]!));
      }
      k.sphere(0.13, x - 1.0, 2.05, z + 0.45, glow(C.skin1, 2.4));
      k.collide(x, z + (0.5 - back) / 2, 2.5, back + 0.5);
      if (back > 0.5) {
        for (const [dx, h] of [
          [-0.8, 0.7],
          [0, 0.55],
          [0.8, 0.75],
        ] as const)
          k.cyl(0.26, 0.36, h, x + dx, 0, z - back - 0.55, toon(C.wood5), 8);
        k.collide(x, z - back - 0.7, 2.5, 1.2);
      }
    };
    stall(-8.4, -0.4, 3, [C.red4, C.brass2, C.grey6]);
    stall(6.6, -1.6, 4, [C.green4, C.wood6, C.red3], 1.3);
    stall(-3.0, -8.4, 5, [C.brass3, C.wood7, C.red2]);
    // the woman weighing roast chestnuts into a paper bag
    extra(k, {
      who: "townwoman",
      x: 6.6,
      z: -2.4,
      yaw: 0,
      pose: "stand",
      bend: { upperArmR: -0.75, foreArmR: -0.85, upperArmL: -0.6, foreArmL: -0.9 },
    });
    k.box(0.3, 0.42, 0.22, 6.75, 1.45, -1.75, toon(C.wood7), { rot: [0, 0.3, 0.1] });
    k.cyl(0.42, 0.34, 0.3, 5.95, 1.1, -1.55, toon(C.ink2), 10);
    k.cyl(0.36, 0.36, 0.05, 5.95, 1.38, -1.55, glow(C.red5, 1.6), 10);
    for (let i = 0; i < 9; i++)
      k.sphere(
        0.09,
        5.95 + Math.cos(i * 2.4) * 0.23 * (i / 8),
        1.48,
        -1.55 + Math.sin(i * 2.4) * 0.23 * (i / 8),
        toon(C.wood3),
      );
    for (const [who, x, z, yaw] of [
      ["townman", -9.4, 0.9, 2.6],
      ["townwoman", -7.9, 0.9, -2.7],
      ["youth", 8.0, 0.1, -2.7],
      ["florist", -3.0, -7.3, 3.0],
    ] as const) {
      extra(k, { who, x, z, yaw, pose: "stand" });
      k.collide(x, z, 0.6, 0.6);
    }
    // the little boy under the tree, counting the bulbs with a finger
    extra(k, { who: "child", x: -4.2, z: -2.2, yaw: -2.0, pose: "stand", bend: { upperArmR: -2.3 } });
    k.collide(-4.2, -2.2, 0.5, 0.5);

    // the way home: the street leaving the square at its south-west corner
    k.box(0.14, 3.0, 0.14, -12.0, 0, 1.0, iron);
    const street = big(T.lettering("FERENCESEK U.", C.grey6, C.blue1), 1.2);
    k.panel(street.w, street.h, -12.0, 3.2, 1.1, P.unlit(street.map, 0.95), { rot: [-0.85, 0, 0] });
    k.box(1.0, 0.24, 0.08, -12.2, 2.35, 1.1, toon(C.grey6), { cast: false });
    k.box(0.4, 0.4, 0.06, -12.7, 2.27, 1.1, toon(C.grey6), { rot: [0, 0, Math.PI / 4], cast: false });
    k.collide(-12.0, 1.0, 0.3, 0.3);
    for (const z of [0.35, 2.7]) k.box(9, 0.12, 0.24, -17.3, 0, z, toon(C.grey3));
    // footprints already leading off down it
    for (let i = 0; i < 14; i++)
      k.decal(0.34, 0.18, -11.2 - i * 0.55, 0.02, 1.75 + (i % 2 ? 0.28 : -0.02), toon(C.blue2));

    // bulbs strung from lamp to lamp
    const string = (a: [number, number], b: [number, number]) => {
      const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.55);
      for (let i = 1; i < n; i++) {
        const t = i / n;
        k.sphere(
          0.07,
          a[0] + (b[0] - a[0]) * t,
          4.1 - Math.sin(t * Math.PI) * 0.7,
          a[1] + (b[1] - a[1]) * t,
          glow(C.brass3, 1.9),
          {
            cast: false,
          },
        );
      }
    };
    string([-8.9, 1.55], [-9.2, -7.6]);
    string([8.9, 1.55], [10.6, -7.9]);
    string([-9.2, -7.6], [10.6, -7.9]);
    // drifts at the foot of things
    for (const [x, z, s] of [
      [-10.6, -8.6, 1],
      [9.8, 2.2, 0.8],
      [-3, 2.4, 0.6],
      [11.8, -3.4, 1.1],
      [-12.6, -0.6, 1],
    ])
      k.sphere(s!, x!, -0.2, z!, snow, { squash: [1.5, 0.4, 1] });
  }

  // ======================================================================
  // The sky, far behind everything
  // ======================================================================
  k.panel(T.SKY.w, T.SKY.h, 0, 9.5, -29.6, P.unlit(T.skyTexture(advent), 1.15));

  // ======================================================================
  // Spots
  // ======================================================================
  k.spot("car", -11.2, 2.2, 0.9, { reach: 3.2 });
  k.spot("fountain", -10.9, 2.4, -4.2, { reach: 3.2 });
  k.spot("county", -13.4, 3.2, -7.2, { reach: 3.6 });
  k.spot("townhall", 13.4, 6.0, -6.2, { reach: 3.6 });
  k.spot("column", 3.6, 2.8, -4.3, { reach: 3.2 });
  k.spot("statue", 8.7, 5.8, -6.0, { reach: 2.9 });
  k.spot("mosque", 0, 2.6, -11, { reach: 2.4 });
  k.spot("florist", -6.3, 0, -1.9, { face: 0.25, reach: 3 });
  k.spot("news", 6.5, 1.8, -1.3, { reach: 2.8 });
  k.spot("taxi", 9.6, 0, -3.4, { face: -0.55, reach: 3 });
  k.spot("bench", -3.9, 1.3, -3.4, { reach: 2.8 });
  k.spot("tree", -6.4, 2.4, -3.9, { reach: 3.2 });
  k.spot("wreath", -0.9, 1.4, -1.5, { reach: 2.8 });
  k.spot("home", -11.8, 4.4, 1.2, { reach: 2.8 });
  k.spot("stall", 6.6, 1.8, -1.6, { reach: 2.8 });

  // ======================================================================
  // Light
  // ======================================================================
  {
    const aim = v(0, 0, -6);
    // April: the sun out under the last of the cloud, low in the south-west; December: a high cold moon
    const from = (advent ? v(-0.45, 0.72, 0.52) : SUN.clone()).normalize();
    k.lights.push({
      kind: "spot",
      pos: aim.clone().addScaledVector(from, 42),
      target: aim,
      color: advent ? "#7f9fe0" : "#ffd29c",
      intensity: advent ? 0.9 : 3.8,
      distance: 0,
      decay: 0,
      angle: 0.56,
      shadow: true,
    });
  }
  if (advent) {
    const warm = (x: number, y: number, z: number, intensity: number, distance: number, shadow = false) =>
      k.lights.push({ kind: "point", pos: v(x, y, z), color: "#ffc27a", intensity, distance, decay: 1.5, shadow });
    warm(-5.6, 3.4, -2.0, 14, 9, true);
    warm(-0.9, 2.0, -1.5, 7, 6);
    warm(-8.4, 2.0, 0.5, 7, 6);
    warm(6.6, 2.0, -0.6, 8, 7);
    warm(5.6, 2.0, -7.4, 7, 6);
    // floodlights on the mosque and the town hall
    warm(-4.6, 0.8, -9.6, 16, 11);
    warm(4.6, 0.8, -9.6, 16, 11);
    warm(12.4, 1.2, -1.5, 9, 9);
    warm(-12.2, 1.2, -4.0, 9, 9);
  } else {
    const lamplight = (x: number, y: number, z: number, intensity: number, distance: number) =>
      k.lights.push({ kind: "point", pos: v(x, y, z), color: "#ffb765", intensity, distance, decay: 1.5 });
    // the coffee house, the newspaper stand, the Nádor's ground floor
    lamplight(-14.6, 2.0, -1.6, 9, 7);
    lamplight(6.5, 2.5, -1.5, 5, 4.5);
    lamplight(10.4, 2.2, -10.6, 8, 6);
  }

  const group = k.build();
  const movers: P.Mover[] = [];
  if (!advent) {
    movers.push(
      P.walker("townman", [-12.7, -8.8], [-12.7, -1.6], { speed: 1.2 }),
      P.walker("youth", [-3.4, -7.7], [2.8, -7.7], { speed: 1.4, offset: 6 }),
      P.walker("townwoman", [10.2, 2.4], [10.2, -8.0], { speed: 1.1, offset: 11 }),
    );
    for (const [x, z, seed] of [
      [0.4, -2.2, 1],
      [1.6, -1.6, 2],
      [-0.6, -1.2, 3],
      [5.0, -3.6, 4],
      [-1.8, -6.6, 5],
      [3.8, 0.0, 6],
    ])
      movers.push(P.pigeonMover(x!, z!, seed!));
    movers.push(
      P.plume(-13.4, 8.6, -16.6, { height: 6, lean: 0.7, seed: 4, ink: C.grey4 }),
      P.plume(15.2, 9.4, -14.4, { height: 6, lean: 0.7, seed: 9, ink: C.grey4 }),
    );
  } else {
    movers.push(
      P.walker("oldman", [-12.9, -8.8], [-13.0, -0.8], { speed: 0.8 }),
      // north of the column and short of the statue's drum
      P.walker("townwoman", [-7.0, -6.9], [6.6, -6.9], { speed: 1.0, offset: 7 }),
      P.walker("townman", [11.6, 1.6], [11.0, -8.0], { speed: 0.8, offset: 3 }),
      P.snowfall(v(-18, 0, -16), v(18, 12, 3), 520, 25),
    );
  }
  // a car climbing away up Király utca
  const passing = P.movingCar(advent ? C.red3 : C.green4, { hatch: true, snow: advent });
  passing.position.set(15, 0, -9.4);
  group.add(passing, ...movers.map((m) => m.object));

  // The south side of the square, behind the camera: roofs with two streets
  // between them. One lets the sun in over the car, the flower seller and the
  // bench to the mosque's stair; the other over the newsstand to the taxis.
  const crown = new THREE.Group();
  if (!advent) {
    const Z = 8;
    group.add(
      P.unseen((u) => {
        const m = toon(C.ink1);
        const block = (a: number, b: number, h: number, gable = 0) => {
          u.box(b - a, h, 2, (a + b) / 2, 0, Z, m);
          if (gable) {
            const half = (b - a) / 2;
            for (const s of [-1, 1])
              u.box(Math.hypot(half, gable), 0.4, 2, (a + b) / 2 + (s * half) / 2, h + gable / 2 - 0.3, Z, m, {
                rot: [0, 0, -s * Math.atan2(gable, half)],
              });
            u.box(half, gable * 0.5, 2, (a + b) / 2, h, Z, m);
          }
        };
        block(-40, -15.6, 11);
        block(-9.8, -6.4, 12.2, 1.8);
        block(-6.6, -4.6, 10.8);
        block(-5.9, -5.2, 12.4);
        block(-0.6, 6, 11.2, 2);
        block(5.8, 40, 10.4);
      }),
      crown,
    );
    // a chestnut in the first gap, its new leaves stirring on the paving
    crown.add(
      P.unseen((u) => {
        const m = toon(C.ink1);
        const r = rng(77);
        for (let i = 0; i < 22; i++)
          u.sphere(0.16 + r() * 0.24, -1.7 + r() * r() * 3.4, 4.5 + r() * 7, (r() - 0.5) * 1.4, m);
        for (let i = 0; i < 4; i++) u.box(0.1, 5, 0.1, -1.5 + i * 0.4, 3 + i, 0, m, { rot: [0, 0, (i - 1) * -0.28] });
      }),
    );
    crown.position.set(-14.6, 0, Z);
  }

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: {
      default: { x: -8.0, z: 2.2, yaw: Math.PI * 0.75 },
      car: { x: -7.9, z: 2.2, yaw: Math.PI / 2 },
      home: { x: -3.0, z: 1.8, yaw: Math.PI },
    },
    cameraBounds: { minX: -6.5, maxX: 6.5, minZ: -14.4, maxZ: -4.9 },
    views: { arrival: { pos: v(0, 10, 25), target: v(0, 6, -14), fov: 38 } },
    ambience: advent ? "pecs_advent" : "pecs_centre",
    fill: advent
      ? { sky: "#4a5a98", ground: "#453868", intensity: 2.6 }
      : { sky: "#8c96c0", ground: "#5a4658", intensity: 2.45 },
    dust: [],
    animate: (t) => {
      movers.forEach((m) => m.update(t));
      passing.position.x = 15 + ((t * 2.4) % 17);
      crown.rotation.z = Math.sin(t * 0.7) * 0.012 + Math.sin(t * 1.9) * 0.006;
    },
  };
};
