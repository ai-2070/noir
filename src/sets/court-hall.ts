/**
 * The foyer outside the large courtroom, where a witness waits to be called.
 * Variants "hall" (2006) and "hall2014". OWNER: lane C2.
 *
 * After photographs and the floor plan of the 2005 extension
 * (docs/reference/pecs-court-office.md): a plain high wall pierced by narrow
 * slit windows, a ramp down to the entrance behind an oak parapet, oak benches
 * standing out from the parapet in a row, and the limestone block that holds the
 * courtrooms. The real walls face each other; here they stand side by side.
 *
 *   slit windows               |            the block (roof and skylights)
 *   steps | parapet            |  list   DOORS   the court's name
 *     o     [bench] [bench] [bench]
 *   cut front z = 3
 */
import * as THREE from "three";
import type { SetDef } from "../core/types";
import { buildEffect } from "../engine/effects";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { paperTexture, WALL_H } from "../engine/textures";
import { shade, sky, unlined } from "./court-air";
import { flat, foyerBench, oak, oakDoor, run } from "./court-parts";
import { extra } from "./court-people";
import * as X from "./court-textures";
import * as P from "./props";
import { shell, T } from "./shell";
import { plateTexture, signPlate } from "./signs";

/** Everything is authored this far back from where it stands, so the room is shallow. */
const FORWARD = 1.4;
const FRONT = 3 - FORWARD;
const SIDE = 11.5;
/** The slit-window wall, and how far the ramp behind the parapet lies below the floor. */
const WINDOWS = -6;
const LOW = -1.1;
/** The limestone block: its corner and its face. */
const BLOCK = { x: 3.0, z: -3.2 };
/** The parapet runs slightly askew, as it does in the plan. */
const PARAPET: [[number, number], [number, number]] = [
  [-8.6, -3.7],
  [BLOCK.x, -4.4],
];

export function buildHall(variant: string): SetDef {
  const later = variant === "hall2014";
  const k = new Kit();
  const { cap, floor, frontRail } = shell(k);
  const stone = flat(X.limestoneFloor());
  const lime = flat(X.limestoneWall());
  const plaster = flat(X.foyerPlaster());
  const pale = oak.pale();
  const ink = toon(C.ink2);
  const uv: [number, number] = [4, WALL_H];

  k.push(0, 0, FORWARD);

  // ------------------------------------------------------------------ shell
  floor(-SIDE - T, PARAPET[0][0], -3.6, FRONT, stone, 4);
  floor(PARAPET[0][0], BLOCK.x, -4.3, FRONT, stone, 4);
  floor(BLOCK.x, SIDE + T, BLOCK.z, FRONT, stone, 4);
  // the lower level behind the parapet, and the wall going down to it
  k.decal(BLOCK.x + SIDE, 2.6, (BLOCK.x - SIDE) / 2, LOW, WINDOWS + 1.3, stone, { worldUV: [4, 4] });
  k.box(BLOCK.x + SIDE + T, WALL_H - LOW, T, (BLOCK.x - SIDE - T) / 2, LOW, WINDOWS - T / 2, plaster, { worldUV: uv });
  cap(-SIDE - T, BLOCK.x, WINDOWS - T, WINDOWS);
  k.collide((BLOCK.x - SIDE) / 2, -5.2, BLOCK.x + SIDE, 1.6);
  // the block that holds the courtrooms; its cut top is solid
  k.box(SIDE + T - BLOCK.x, WALL_H, 0.3, (SIDE + T + BLOCK.x) / 2, 0, BLOCK.z - 0.15, lime, { worldUV: uv });
  k.box(0.3, WALL_H - LOW, BLOCK.z - WINDOWS, BLOCK.x + 0.15, LOW, (BLOCK.z + WINDOWS) / 2, lime, { worldUV: uv });
  // Seen from above it is a roof, and one people here know from the tower: rows of
  // rough stone in a sawn rim, with the skylights of the courtrooms let into it.
  const roof = { x: (BLOCK.x + SIDE + T) / 2, z: (WINDOWS - T + BLOCK.z) / 2 };
  const rw = SIDE + T - BLOCK.x;
  const rd = BLOCK.z - WINDOWS + T;
  k.box(rw, 0.05, rd, roof.x, WALL_H, roof.z, flat(X.roofStones()), { worldUV: [2, 2], cast: false });
  for (const [w, d, x, z] of [
    [rw, 0.34, roof.x, BLOCK.z - 0.17],
    [0.34, rd, BLOCK.x + 0.17, roof.z],
    [0.3, rd, 7.75, roof.z],
  ] as const)
    k.box(w, 0.12, d, x, WALL_H, z, toon(C.grey2), { cast: false });
  for (const [x, z, w, lit] of [
    [5.5, -5.55, 2.6, 1],
    [5.5, -4.2, 2.6, 0],
    [9.9, -4.9, 2.9, 1],
  ] as const) {
    k.box(w, 0.32, 0.8, x, WALL_H, z, toon(C.ink4), { cast: false });
    for (const s of [-1, 1])
      k.box(
        w / 2 - 0.12,
        0.03,
        0.6,
        x + (s * w) / 4,
        WALL_H + 0.32,
        z,
        lit ? glow(C.skin0, 0.75) : toon(C.blue2, { emissive: C.blue1 }),
        { cast: false },
      );
  }
  k.collide((SIDE + T + BLOCK.x) / 2, (BLOCK.z + WINDOWS) / 2, SIDE + T - BLOCK.x, BLOCK.z - WINDOWS);
  k.box(T, WALL_H, FRONT - BLOCK.z, SIDE + T / 2, 0, (FRONT + BLOCK.z) / 2, lime, { worldUV: uv });
  cap(SIDE, SIDE + T, BLOCK.z, FRONT);
  k.collide(SIDE + T / 2, 0, T, 7);
  frontRail(-SIDE, SIDE, FRONT);

  // the west end is glass from floor to ceiling
  const pane = toon(C.blue2, { emissive: C.blue1 });
  k.box(0.1, WALL_H - LOW, FRONT - WINDOWS, -SIDE - 0.1, LOW, (FRONT + WINDOWS) / 2, pane, { cast: false });
  for (let z = WINDOWS + 0.05; z <= FRONT; z += 2.24) k.box(0.16, WALL_H - LOW, 0.12, -SIDE, LOW, z, ink);
  for (const y of [LOW, 0.02, 1.15, 2.3, 3.45, WALL_H - 0.1])
    k.box(0.14, 0.1, FRONT - WINDOWS, -SIDE, y, (FRONT + WINDOWS) / 2, ink);
  cap(-SIDE - T, -SIDE + 0.1, WINDOWS, FRONT);
  k.collide(-SIDE - T / 2, -1.5, T, 9);

  // ---------------------------------------------- the slit windows, scattered
  for (const [i, [x, y, h]] of (
    [
      [-10.4, 2.0, 1.2],
      [-8.7, 3.0, 1.5],
      [-7.9, 0.9, 1.0],
      [-7.3, 0.9, 1.0],
      [-6.2, 2.3, 1.1],
      [-5.0, 3.1, 1.5],
      [-4.5, 3.1, 1.5],
      [-4.0, 3.1, 1.5],
      [-3.6, 1.3, 1.2],
      [-2.3, 2.2, 1.1],
      [-1.1, 1.0, 1.4],
      [-0.5, 1.0, 1.4],
      [0.9, 2.9, 1.5],
      [2.1, 1.5, 1.2],
    ] as const
  ).entries()) {
    k.box(0.4, h, 0.05, x, y, WINDOWS + 0.01, toon(C.wood2), { cast: false });
    k.panel(0.24, h - 0.08, x + 0.04, y + h / 2, WINDOWS + 0.045, X.daylight(X.slitView(i % 4)));
    k.box(0.4, 0.05, 0.1, x, y - 0.04, WINDOWS + 0.04, toon(C.grey5), { cast: false });
  }

  // -------------------------------------------- the parapet, the ramp, the steps
  run(k, PARAPET[0], PARAPET[1], {
    h: 1.5,
    t: 0.22,
    mat: flat(X.chamberWall("tower")),
    uv: [4, X.TOWER_H],
    collide: true,
  });
  run(k, PARAPET[0], PARAPET[1], { y: 1.5, h: 0.08, t: 0.36, mat: pale, over: 0.04 });
  run(k, PARAPET[0], PARAPET[1], { h: 0.14, t: 0.28, mat: stone, uv: [4, 4] });
  // the line of daylight along its foot
  run(k, [-8.3, -3.44], [2.6, -4.1], { y: 0.012, h: 0.006, t: 0.08, mat: glow(C.light, 1.1) });
  k.box(0.22, 1.5 - LOW, 1.9, -8.6, LOW, -4.75, flat(X.chamberWall("tower")), { worldUV: [4, X.TOWER_H] });
  k.box(0.34, 0.08, 2.0, -8.6, 1.5, -4.75, pale);
  for (let i = 0; i < 5; i++) {
    const y = -0.2 * (i + 1);
    k.box(2.8, y - LOW + 0.18, 0.48, -10.05, LOW, -3.84 - i * 0.44, stone, { worldUV: [4, 4] });
    k.box(2.8, 0.03, 0.06, -10.05, y + 0.18, -3.62 - i * 0.44, toon(C.grey6), { cast: false });
  }
  k.box(0.09, 0.09, 2.5, -8.86, 1.05, -4.8, toon(C.grey3), { rot: [-0.35, 0, 0] });
  k.collide(-10.05, -4.9, 2.9, 2.5);
  k.spot("exit", -10.0, 1.0, -3.5, { reach: 2.4 });

  // ------------------------------------------ the benches, out from the parapet
  const bench = [-6.7, -3.4, -0.1];
  for (const x of bench) {
    k.push(x, 0, -2.45, Math.PI / 2);
    foyerBench(k, 2.5, true);
    k.pop();
  }
  // the four volumes of the file, and the detective's hat on top of nothing
  const fx = bench[2]! + 0.68;
  for (let i = 0; i < 4; i++) {
    k.box(0.62, 0.13, 0.82, fx, 1.0 + i * 0.13, -2.2, toon(i % 2 ? C.wood7 : C.wood6), {
      rot: [0, 0.12 - i * 0.09, 0],
    });
    k.box(0.02, 0.09, 0.3, fx + 0.32, 1.02 + i * 0.13, -2.15, toon(C.grey6), {
      rot: [0, 0.12 - i * 0.09, 0],
      cast: false,
    });
  }
  k.decal(0.32, 0.44, fx, 1.54, -2.2, flat(paperTexture(41)), { rot: [0, 0, 0.3] });
  k.spot("hall_bench", fx, 1.5, -2.1, { reach: 2.6 });

  // ----------------------------------------------- the block: the doors, the list
  const door = 6.6;
  k.box(3.3, 3.75, 0.1, door, 0, BLOCK.z + 0.02, toon(C.wood2));
  for (const s of [-1, 1]) {
    k.push(door + s * 0.74, 0, BLOCK.z + 0.05);
    k.push(0, 0, 0, 0);
    oakDoor(k, 1.34, 3.35);
    k.pop();
    k.box(0.07, 1.1, 0.12, -s * 0.52, 1.1, 0.16, toon(C.grey4));
    k.pop();
  }
  k.push(door, 3.3, BLOCK.z + 0.16);
  signPlate(k, plateTexture("TÁRGYALÓ", C.ink2, C.grey5, C.grey3));
  k.pop();
  // the lamp that says a hearing is on
  k.box(0.34, 0.2, 0.14, door + 1.95, 3.2, BLOCK.z + 0.07, toon(C.ink3));
  k.box(0.26, 0.13, 0.05, door + 1.95, 3.24, BLOCK.z + 0.16, glow(C.red5, 1.7), { cast: false });
  k.light({
    kind: "point",
    pos: [door + 1.95, 3.1, BLOCK.z + 0.6],
    color: "#d9574a",
    intensity: 2,
    distance: 3,
    decay: 1.6,
  });
  k.spot("hall_door", door, 0, -2.4, { reach: 2.7 });

  // the day's list in an aluminium case, older notices beside it
  k.box(2.0, 2.0, 0.1, 4.25, 1.3, BLOCK.z + 0.04, toon(C.grey3));
  k.box(1.86, 1.86, 0.04, 4.25, 1.37, BLOCK.z + 0.09, toon(C.green2));
  k.add(new THREE.PlaneGeometry(30 / 28, 38 / 28), 3.92, 2.36, BLOCK.z + 0.125, flat(X.hearingList()), { cast: false });
  for (const [x, y, s] of [
    [4.82, 2.72, 1],
    [4.8, 2.0, 2],
  ] as const)
    k.add(new THREE.PlaneGeometry(0.5, 0.62), x, y, BLOCK.z + 0.125, flat(paperTexture(44 + s)), { cast: false });
  k.spot("hall_notice", 4.1, 2.2, -2.8, { reach: 2.6 });

  // the name, in dark letters on pale metal as over the entrance
  k.push(9.95, 3.0, BLOCK.z);
  signPlate(k, plateTexture(later ? ["PÉCSI", "TÖRVÉNYSZÉK"] : ["MEGYEI", "BÍRÓSÁG"], C.ink2, C.grey6, C.grey4));
  k.pop();

  // --------------------------------------------------------- other people's troubles
  const sitR = -6.7 + 0.72;
  if (!later) {
    extra(k, { who: "pensioner", x: sitR, z: -2.95, yaw: Math.PI / 2, head: -0.4 });
    extra(k, { who: "cleaner", x: sitR, z: -1.85, yaw: Math.PI / 2, recolor: [[C.blue2, C.ink4]], head: 0.3 });
    extra(k, { who: "caretaker", x: -3.4 - 0.72, z: -2.2, yaw: -Math.PI / 2, head: 0.2 });
    extra(k, { who: "townman", x: -3.4 + 0.72, z: -2.7, yaw: Math.PI / 2, head: -0.3 });
  } else {
    extra(k, { who: "neighbor", x: sitR, z: -2.4, yaw: Math.PI / 2, recolor: [[C.blue1, C.ink4]] });
  }
  k.spot("hall_prosecutor", 2.9, 0, -0.9, { face: -0.4, reach: 3.0 });
  k.spot("hall_lawyer", 9.6, 0, -2.55, { face: -0.3, reach: 3.0 });
  k.spot("hall_chief", 8.9, 0, -0.1, { face: -1.1, reach: 3.0 });

  // a tall plant by the glass, a steel bin, a wet umbrella against the wall
  k.push(-10.4, 0, 0.7, 0, 1.15);
  P.pottedPlant(k, 4);
  k.pop();
  k.cyl(0.3, 0.26, 0.95, 8.35, 0, -2.85, toon(C.grey3), 10);
  k.cyl(0.31, 0.31, 0.05, 8.35, 0.95, -2.85, ink, 10);
  k.collide(8.35, -2.85, 0.6, 0.6);
  k.cyl(0.07, 0.03, 1.5, 11.2, 0, -2.4, toon(C.ink3), 6, { rot: [-0.14, 0, 0.12] });
  // where the soles of thirty years of clients will go dull first
  k.decal(3.2, 1.3, door, 0.011, -2.3, toon(C.grey4));

  // -------------------------------------------------------------------- light
  // the ceiling is a sheet of yellow light; this early only a little of it is on
  for (const [x, z, i] of [
    [-7.2, 0.4, 10],
    [-0.6, 0.4, 10],
  ])
    k.light({ kind: "point", pos: [x!, 7.2, z!], color: "#ffe08a", intensity: i!, distance: 14, decay: 1.5 });
  k.light({
    kind: "point",
    pos: [5.4, 5.2, 0.4],
    color: "#ffe0a0",
    intensity: 9,
    distance: 9.5,
    decay: 1.5,
    shadow: true,
  });
  k.light({ kind: "point", pos: [door, 4.3, -2.4], color: "#c9dbe6", intensity: 6, distance: 6, decay: 1.4 });
  // the grey morning at the glass wall and in the slits
  k.light({ kind: "point", pos: [-10.2, 3.0, -1.0], color: "#95b3cf", intensity: 10, distance: 7, decay: 1.4 });

  k.pop();

  // The low sun through the slits. The wall is a plain box, so the slits that
  // matter to the light stand above it, in slabs only the shadow map sees.
  const dir = new THREE.Vector3(0.42, -0.72, 0.55).normalize();
  const plate = WINDOWS + FORWARD - T / 2;
  const occluders: SetDef["occluders"] = [
    { pos: new THREE.Vector3(-1, 15.4, plate), size: new THREE.Vector3(34, 10, 0.1) },
  ];
  // the upright pieces are the set's own, because they move: the sun goes on its way
  const slits = [-13.1, -12.5, -9.6, -8.9, -8.2, -5.2, -2.9, -2.3];
  const wide = 0.36;
  const screen = new THREE.Group();
  for (const [i, x] of [-20, ...slits].entries()) {
    const x0 = i ? x + wide : x;
    const x1 = slits[i] ?? 17;
    screen.add(shade(x1 - x0, 6.2, 0.1, (x0 + x1) / 2, 7.4, plate));
  }
  const open = (t: number) => 0.3 + 0.7 * sky(t + 20);
  const seen = (t: number) => THREE.MathUtils.smoothstep(open(t), 0.35, 1);
  const aim = new THREE.Vector3(-1.5, 0, 0.8);
  k.lights.push({
    kind: "spot",
    level: open,
    pos: aim.clone().addScaledVector(dir, -30),
    target: aim,
    color: "#ffe2b0",
    intensity: 4,
    distance: 0,
    decay: 0,
    angle: 0.32,
    shadow: true,
  });

  // The beams the bars are the feet of: every other slit, or it would be a fence. They
  // hang on the screen and move with it (the engine's `follow` leaves shafts where they are).
  const beams = [-12.5, -8.9, -5.2, -2.3].map((x) => {
    const [y0, y1] = [6.0, 8.6];
    const at = (dx: number, y: number) => new THREE.Vector3(x + dx, y, plate);
    return buildEffect(
      {
        kind: "shaft",
        level: seen,
        from: [at(0, y0), at(wide, y0), at(wide, y1), at(0, y1)],
        along: dir.clone().multiplyScalar(y0 / -dir.y),
        color: C.skin1,
        strength: 0.045,
      },
      () => {},
    );
  });
  screen.add(...beams.map((b) => b.object));
  const reflections = glassWall();
  const animate = (t: number, dt: number) => {
    screen.position.x = 0.55 * Math.sin(t * 0.045);
    for (const b of beams) b.update?.(t, dt);
    reflections.animate(t);
  };
  const group = k.build();
  group.add(screen, reflections.group);

  return {
    group,
    fx: [
      {
        kind: "drift",
        level: seen,
        colors: [C.skin1, C.grey6, C.skin0, C.grey5],
        box: { min: new THREE.Vector3(-9, 0.2, -2.2), max: new THREE.Vector3(6.5, 3.4, 2.7) },
        count: 34,
        size: 0.03,
        fall: 0.06,
        sway: 0.3,
        seed: 431,
      },
    ],
    animate,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    spawns: { default: { x: 1.2, z: 1.7, yaw: Math.PI } },
    cameraBounds: { minX: -1.6, maxX: 1.6, minZ: -2.4, maxZ: -1.8 },
    ambience: "court",
    fill: { sky: "#7f7da2", ground: "#4a3428", intensity: 2.7 },
    occluders,
  };
}

/**
 * What the glass at the west end gives back: pale bars of the tower opposite, which
 * never quite hold still, and now and then the lamps of something on Rákóczi út.
 */
function glassWall() {
  const group = new THREE.Group();
  const sheet = (w: number, h: number, color: string, opacity: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false }),
    );
    m.rotation.set(0, Math.PI / 2, 0.32);
    group.add(m);
    return m;
  };
  const bars = [-3.2, -1.7, -1.3, 0.6, 1.9].map((z, i) => ({ z, m: sheet(i % 2 ? 0.22 : 0.5, 2.6, C.blue4, 0.3) }));
  const lamps = sheet(0.7, 1.1, C.light, 0.75);
  const spill = new THREE.PointLight(C.skin1, 0, 6, 1.5);
  spill.position.set(-SIDE + 0.8, 1.6, 0);
  unlined(group);
  group.add(spill);
  const animate = (t: number) => {
    for (const [i, b] of bars.entries())
      b.m.position.set(-SIDE + 0.09, 2.5 + (i % 3) * 0.3, b.z + 0.25 * Math.sin(t * 0.13 + i * 1.7));
    const pass = (t % 23) / 3.2;
    lamps.visible = pass < 1;
    lamps.position.set(-SIDE + 0.1, 1.5, 2.6 - pass * 7);
    spill.position.z = lamps.position.z;
    spill.intensity = pass < 1 ? 5 * Math.sin(Math.PI * pass) : 0;
  };
  return { group, animate };
}
