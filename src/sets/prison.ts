/**
 * The visiting room of the Pécs prison, February 2014, outside visiting hours.
 * Laid out after a monitoring report on this prison and photographs of other
 * Hungarian ones (docs/reference/pecs.md, "Reference pass"): one unbroken
 * counter bent into a U against the back wall, inmates inside it, visitors
 * round the outside, a low clear strip between them under a brass rail, and
 * the guard's desk on a step where it looks down the whole length.
 *
 *   visitors' gate | window   iron door   window | rules
 *                  |        inmates' side        | guard's desk
 *   lockers        +--------- counter ----------+
 *   bench                  visitors                drinks machine
 */
import * as THREE from "three";
import type { FxDef, SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { neonFlicker } from "../engine/rig";
import { grainTexture } from "../engine/textures";
import { machineTexture, prisonWallTexture, rulesTexture, terrazzoTexture } from "./prison-textures";
import * as P from "./props";
import { plateTexture, signPlate } from "./signs";
import { shell, T } from "./shell";

const X = 9; // half width
const BACK = -8;
const WINDOW = { x: 2.9, w: 2.3, y0: 2.5, y1: 4.35 };
/** The visitors' way in, a grille in the back wall left of the counter. */
const GATE = { x: -6.95, w: 2.1, h: 3.5 };
/** The counter: its long side toward the visitors, its two arms running back to the wall. */
const FRONT_Z = -3.2;
const DEEP = 1.5;
const ARM = 4.95;
const TOP = 1.42;

/** Where the low sun falls through the bars. */
const SUN = new THREE.Vector3(0.24, -0.34, 0.91).normalize();
/** The one tube that works, and the light it gives, stutter by the same seed. */
const TUBE = 4;

/** Thin cloud over the winter sun: 1 clear, less as one passes, about twice in a minute. */
const clear = (t: number) => {
  const s = 0.5 + 0.5 * Math.sin(t * 0.17 + 0.8) * Math.cos(t * 0.053);
  return 0.3 + 0.7 * s * s * (3 - 2 * s);
};

export const buildPrison: SetBuilder = () => {
  const k = new Kit();
  const { backWall, sideWall, floor, frontRail, wall: solid, cap } = shell(k);
  const flat = (map: THREE.Texture) => toon("#ffffff", { map });
  const wall = flat(prisonWallTexture());
  const steel = toon(C.blue1);
  const steelLt = toon(C.grey2);
  const iron = toon(C.ink3);
  const yellow = toon(C.brass3);
  const laminate = toon(C.grey6);
  const frame = toon(C.skin0);
  const sky = new THREE.MeshBasicMaterial({ toneMapped: false });
  const skyLow = new THREE.MeshBasicMaterial({ toneMapped: false });
  const tube = new THREE.MeshBasicMaterial({ toneMapped: false });

  floor(-X, X, BACK - T, 3, flat(terrazzoTexture()), 4);
  // left of the counter the wall is broken by the gate, the rest by two windows
  const gate = { a: GATE.x - GATE.w / 2, b: GATE.x + GATE.w / 2 };
  solid(-X, gate.a, BACK - T, BACK, wall);
  solid(gate.a, gate.b, BACK - T, BACK, wall, GATE.h, undefined, false);
  k.collide(GATE.x, BACK - T / 2, GATE.w, T);
  cap(-X, gate.b, BACK - T, BACK);
  for (const s of [-1, 1]) {
    const hole = { a: s * WINDOW.x - WINDOW.w / 2, b: s * WINDOW.x + WINDOW.w / 2, y0: WINDOW.y0, y1: WINDOW.y1 };
    backWall(s < 0 ? gate.b : 0, s < 0 ? 0 : X, BACK, wall, hole);
  }
  sideWall(-X - T / 2, BACK - T, 3, wall);
  sideWall(X + T / 2, BACK - T, 3, wall);
  frontRail(-X, X, 3);

  // ---- the two high windows: pale winter sky behind six bars each
  for (const x of [-WINDOW.x, WINDOW.x]) {
    const h = WINDOW.y1 - WINDOW.y0;
    // a sloping sill, as deep as the old wall
    k.box(2.5, 0.12, 0.5, x, WINDOW.y0 - 0.12, BACK + 0.16, toon(C.grey5));
    k.box(2.5, 0.12, 0.2, x, WINDOW.y1, BACK + 0.05, toon(C.grey5));
    k.panel(2.3, h, x, WINDOW.y0 + h / 2, BACK - 0.45, sky);
    k.panel(2.3, 0.5, x, WINDOW.y0 + 0.25, BACK - 0.44, skyLow);
    for (let i = 0; i < 6; i++) k.box(0.09, h, 0.09, x - 0.95 + i * 0.38, WINDOW.y0, BACK + 0.04, iron);
    k.box(2.3, 0.08, 0.08, x, WINDOW.y0 + h / 2, BACK + 0.06, iron);
    k.push(x, 0, BACK + 0.3);
    P.radiator(k, 2.2);
    k.pop();
  }
  // the low winter sun, through both sets of bars and across the counter
  // (a light of the set's own, because it has to move: the shadows of the bars creep)
  const through = new THREE.Vector3(0, 3.5, BACK);
  const sun = new THREE.SpotLight("#a8c4ff", 26, 0, 0.22, 0.05, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(1024);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 60;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.target.position.copy(through).addScaledVector(SUN, 8);
  // the same light in the air, one thin blade between bar and bar
  const blades: FxDef[] = [];
  for (const x of [-WINDOW.x, WINDOW.x])
    for (let i = 0; i < 5; i++) {
      const [a, b] = [x - 0.95 + i * 0.38 + 0.11, x - 0.95 + (i + 1) * 0.38 - 0.11];
      const corner = (cx: number, y: number) => new THREE.Vector3(cx, y, BACK + 0.1);
      const [low, high] = [WINDOW.y0 + 0.05, WINDOW.y1];
      blades.push({
        kind: "shaft",
        from: [corner(a, low), corner(b, low), corner(b, high), corner(a, high)],
        along: SUN.clone().multiplyScalar(5.7),
        color: C.blue4,
        strength: 0.13,
        level: clear,
      });
    }

  // ---- the iron door: it opens into the inmates' side and nowhere else
  k.box(2.3, 3.5, 0.1, 0, 0, BACK + 0.02, iron);
  k.box(2.0, 3.36, 0.1, 0, 0, BACK + 0.08, steel);
  k.box(1.7, 0.08, 0.05, 0, 1.55, BACK + 0.14, toon(C.blue2));
  k.box(0.7, 0.6, 0.06, 0, 2.2, BACK + 0.14, iron);
  k.panel(0.52, 0.42, 0, 2.5, BACK + 0.175, glow(C.brass2, 0.9));
  for (const x of [-0.13, 0.13]) k.box(0.05, 0.6, 0.04, x, 2.2, BACK + 0.19, iron);
  for (const y of [0.5, 1.3, 2.95]) for (const x of [-0.82, 0.82]) k.sphere(0.05, x, y, BACK + 0.15, steelLt);
  k.box(0.14, 0.4, 0.1, 0.72, 1.35, BACK + 0.16, toon(C.brass1));
  k.push(0, 3.6, BACK + 0.1);
  signPlate(k, plateTexture("BESZÉLŐ", C.ink1, C.grey5, C.ink2));
  k.pop();

  // ---- the visitors' gate: a yellow grille, and the lit passage behind it
  k.panel(GATE.w, GATE.h, GATE.x, GATE.h / 2, BACK - T - 0.5, glow(C.wood7, 0.62));
  k.panel(GATE.w, 1.5, GATE.x, 0.75, BACK - T - 0.49, glow(C.wood5, 0.6));
  k.decal(GATE.w, 1.3, GATE.x, 0.01, BACK - 0.6, glow(C.wood4, 0.7));
  for (const s of [-1, 1]) k.box(0.14, GATE.h, 0.3, GATE.x + (s * GATE.w) / 2, 0, BACK, toon(C.blue2));
  k.box(GATE.w + 0.14, 0.14, 0.3, GATE.x, GATE.h - 0.07, BACK, toon(C.blue2));
  for (let i = 0; i < 8; i++) k.box(0.07, GATE.h - 0.1, 0.07, GATE.x - 0.92 + i * 0.263, 0, BACK - 0.12, yellow);
  for (const y of [0.1, 0.85, 1.7, 2.55, 3.2]) k.box(GATE.w - 0.1, 0.07, 0.09, GATE.x, y, BACK - 0.12, yellow);
  k.box(0.34, 0.5, 0.16, GATE.x + 0.72, 1.5, BACK - 0.08, iron);
  k.light({
    kind: "point",
    pos: [GATE.x, 2.2, BACK + 0.9],
    color: "#ffc25a",
    intensity: 7,
    distance: 6,
    decay: 1.6,
  });

  // ---- the walls: rules, clock, camera, intercom, the tube over the door
  k.push(7.1, 1.75, BACK + 0.06);
  P.framed(k, rulesTexture(), 2.5, 2.5);
  k.pop();
  k.push(7.0, 3.45, BACK + 0.12);
  signPlate(k, plateTexture("HÁZIREND", C.red2, C.grey6, C.wood3));
  k.pop();
  k.push(-5.15, 3.6, BACK + 0.02);
  P.wallClock(k);
  k.pop();
  k.box(0.34, 0.24, 0.4, 5.15, 3.95, BACK + 0.24, iron, { rot: [0.35, 0.5, 0] });
  k.box(0.06, 0.06, 0.02, 5.25, 4.0, BACK + 0.48, glow(C.red5, 2.4), { cast: false });
  k.box(0.42, 0.6, 0.12, 1.45, 1.7, BACK + 0.08, steelLt);
  for (let i = 0; i < 4; i++) k.box(0.26, 0.04, 0.02, 1.45, 2.0 + i * 0.07, BACK + 0.15, iron, { cast: false });

  // ---- the strip lights hang over the counter on wires, out of the sight lines
  for (const [x, on] of [
    [-3.4, false],
    [2.6, true],
  ] as const) {
    k.box(2.6, 0.1, 0.24, x, 4.35, FRONT_Z - 0.9, toon(C.grey4), { cast: false });
    for (const s of [-0.09, 0.09])
      k.box(2.5, 0.07, 0.06, x, 4.29, FRONT_Z - 0.9 + s * 1.9, on ? tube : toon(C.grey6), {
        cast: false,
      });
  }

  // ---- the counter: one pale board bent into a U
  {
    const back = BACK + 0.1;
    const panel = flat(grainTexture("light"));
    const inner = FRONT_Z - DEEP / 2;
    const armLen = inner - back;
    k.box(ARM * 2 + DEEP, 0.1, DEEP, 0, TOP - 0.1, FRONT_Z, laminate);
    k.box(ARM * 2 + DEEP + 0.04, 0.07, DEEP + 0.04, 0, TOP - 0.16, FRONT_Z, toon(C.wood4));
    k.box(ARM * 2 + DEEP - 0.5, TOP - 0.16, 0.12, 0, 0, FRONT_Z, panel, { worldUV: [1.5, 1.5] });
    k.collide(0, FRONT_Z, ARM * 2 + DEEP, DEEP);
    for (const s of [-1, 1]) {
      k.box(DEEP, 0.1, armLen, s * ARM, TOP - 0.1, (inner + back) / 2, laminate);
      k.box(DEEP + 0.04, 0.07, armLen, s * ARM, TOP - 0.16, (inner + back) / 2, toon(C.wood4));
      k.box(0.12, TOP - 0.16, armLen, s * ARM, 0, (inner + back) / 2, panel, { worldUV: [1.5, 1.5] });
      k.collide(s * ARM, (inner + back) / 2, DEEP, armLen);
    }
    // the strip of clear plastic, knee-high to a coffee cup, and the brass rail on it
    const clear = toon(C.blue5, { transparent: true, opacity: 0.3 });
    const strip = (x: number, z: number, len: number, along: "x" | "z") => {
      const [w, d] = along === "x" ? [len, 0.03] : [0.03, len];
      k.box(w, 0.42, d, x, TOP, z, clear, { cast: false });
      const [rw, rd] = along === "x" ? [len + 0.1, 0.13] : [0.13, len + 0.1];
      k.box(rw, 0.08, rd, x, TOP + 0.42, z, toon(C.brass3, { emissive: C.brass0 }));
      const n = Math.round(len / 1.8);
      for (let i = 0; i <= n; i++) {
        const t = -len / 2 + (i * len) / n;
        k.box(0.08, 0.42, 0.08, along === "x" ? x + t : x, TOP, along === "x" ? z : z + t, frame);
      }
    };
    strip(0, FRONT_Z, ARM * 2, "x");
    for (const s of [-1, 1]) strip(s * ARM, (FRONT_Z + back) / 2, FRONT_Z - back, "z");
  }
  const SEATS = [-3.4, -1.7, 0, 1.7, 3.4];
  for (const [i, x] of SEATS.entries()) {
    // the number stands on the board like a name at a conference
    k.push(x + 0.62, TOP, FRONT_Z + 0.2);
    signPlate(k, plateTexture(String(i + 1), C.ink1, C.brass3), { scale: 0.9 });
    k.pop();
  }

  // ---- plywood chairs on green tube, the ones every school and office had
  const chair = (x: number, z: number, yaw: number, blocks = true) => {
    k.push(x, 0, z, yaw);
    const tube = toon(C.green3);
    for (const sx of [-0.36, 0.36]) {
      k.box(0.06, 0.9, 0.06, sx, 0, 0.32, tube);
      k.box(0.06, 1.75, 0.06, sx, 0, -0.36, tube, { rot: [-0.06, 0, 0] });
      k.box(0.05, 0.05, 0.7, sx, 0.82, -0.02, tube);
    }
    k.box(0.8, 0.06, 0.76, 0, 0.9, 0, toon(C.wood6));
    k.box(0.8, 0.42, 0.06, 0, 1.36, -0.42, toon(C.wood6), { rot: [-0.12, 0, 0] });
    if (blocks) k.collide(0, 0, 0.8, 0.8);
    k.pop();
  };
  for (const [i, x] of SEATS.entries()) chair(x, FRONT_Z - 1.45, ((i * 5) % 3) * 0.06 - 0.05, false);
  for (const z of [-5.75, -7.0]) {
    chair(-ARM + 1.45, z, -Math.PI / 2, false);
    chair(ARM - 1.45, z, Math.PI / 2, false);
  }
  // on the visitors' side; the middle place is pulled out for him
  for (const [x, z, yaw] of [
    [-3.35, -1.55, Math.PI + 0.1],
    [-1.75, -1.6, Math.PI - 0.05],
    [1.05, -0.95, Math.PI - 0.7],
    [3.4, -1.6, Math.PI],
  ] as const)
    chair(x, z, yaw);
  chair(-6.35, -5.2, Math.PI / 2 + 0.1);

  // the line one does not cross while waiting to be called
  k.decal(11.4, 0.14, 0, 0.012, 0.0, toon(C.brass2));
  // what people leave on the counter
  k.box(0.5, 0.04, 0.36, -3.2, TOP, -2.75, toon(C.grey4), { rot: [0, 0.3, 0] });
  k.box(0.04, 0.03, 0.34, -2.8, TOP, -2.75, toon(C.blue2), { rot: [0, -0.4, 0] });
  k.cyl(0.09, 0.07, 0.2, 3.2, TOP, -2.8, toon(C.wood5), 8);
  k.cyl(0.09, 0.07, 0.2, 3.5, TOP, -3.55, toon(C.wood5), 8);
  k.box(0.34, 0.03, 0.26, 0.55, TOP, -2.75, toon(C.grey4), { rot: [0, -0.15, 0] });

  // ---- the guard: a panelled desk on a step, looking down the counter
  k.box(3.1, 0.24, 2.7, 7.4, 0, -6.55, toon(C.wood3));
  k.box(3.14, 0.06, 2.74, 7.4, 0.2, -6.55, toon(C.wood5));
  k.push(7.4, 0.26, -5.85, -0.12);
  k.box(2.3, 0.1, 1.1, 0, 1.35, 0, flat(grainTexture("light")), { worldUV: [1.5, 1.5] });
  k.box(2.2, 1.35, 0.1, 0, 0, 0.42, flat(grainTexture("mid")), { worldUV: [1.5, 1.5] });
  for (let i = 0; i < 6; i++) k.box(0.05, 1.2, 0.04, -0.95 + i * 0.38, 0.06, 0.49, toon(C.wood3), { cast: false });
  for (const s of [-1.05, 1.05]) k.box(0.1, 1.35, 1.0, s, 0, 0, flat(grainTexture("mid")), { worldUV: [1.5, 1.5] });
  k.prop("ledger", -0.25, 1.45, 0.1, 0.1);
  k.box(0.04, 0.03, 0.4, 0.26, 1.46, 0.15, toon(C.red3), { rot: [0, 0.5, 0] });
  k.push(0.8, 1.45, -0.1);
  const bulb = P.deskLamp(k);
  k.light({ kind: "point", pos: [bulb.x, bulb.y, bulb.z], color: "#ffcf8a", intensity: 7, distance: 6, decay: 1.6 });
  k.pop();
  k.box(0.5, 0.14, 0.4, -0.85, 1.45, -0.1, toon(C.grey5));
  k.box(0.56, 0.08, 0.14, -0.85, 1.6, -0.1, toon(C.grey6));
  k.box(0.1, 0.04, 0.24, 0.42, 1.45, 0.32, toon(C.brass2), { rot: [0, 0.8, 0] });
  k.pop();
  k.collide(7.4, -6.55, 3.1, 2.7);
  chair(7.4, -6.95, 0.1, false);

  // ---- visitors' lockers on the left, a bench, a coat
  for (let i = 0; i < 4; i++) {
    const z = -2.6 + i * 0.86;
    k.box(0.8, 2.6, 0.82, -X + 0.42, 0, z, toon(C.grey3));
    k.box(0.05, 2.4, 0.74, -X + 0.84, 0.1, z, toon(C.blue3));
    k.box(0.06, 0.2, 0.08, -X + 0.88, 1.3, z + 0.24, toon(C.brass2));
    // the number stands on top, where the camera can read it
    k.push(-X + 0.55, 2.6, z - 0.2);
    signPlate(k, plateTexture(String(i + 4), C.ink1, C.grey4));
    k.pop();
  }
  k.collide(-X + 0.45, -1.3, 0.9, 3.6);
  k.push(-6.9, 0, 2.1);
  P.bench(k, 2.6);
  k.pop();
  k.box(0.9, 0.2, 0.7, -7.4, 1.0, 2.1, toon(C.blue1), { rot: [0, 0.3, 0] });
  k.box(0.5, 0.34, 0.4, -6.2, 0.98, 2.15, toon(C.red2), { rot: [0, -0.2, 0] });

  // ---- the drinks machine, the only cheerful thing in the building
  k.push(X - 1.05, 0, -0.9, -0.75);
  k.box(1.7, 3.2, 1.15, 0, 0, 0, toon(C.blue1));
  k.box(1.75, 0.08, 1.2, 0, 3.2, 0, toon(C.grey2));
  k.panel(1.625, 3.125, 0, 1.62, 0.59, new THREE.MeshBasicMaterial({ map: machineTexture() }));
  k.pop();
  k.collide(X - 1.0, -0.9, 1.9, 1.7);
  k.light({ kind: "point", pos: [X - 2.2, 1.9, 0.4], color: "#a9d4ff", intensity: 7, distance: 5.5, decay: 1.5 });
  k.cyl(0.32, 0.26, 0.8, 8.4, 0, 0.95, toon(C.grey1), 9);
  k.collide(8.4, 0.95, 0.6, 0.6);
  k.push(8.1, 0, 2.2);
  P.pottedPlant(k, 7);
  k.pop();

  // ---- light: the one tube that works, over the places in the middle
  k.light({
    kind: "point",
    pos: [0.7, 4.0, FRONT_Z - 0.3],
    color: "#ffe3b4",
    intensity: 20,
    distance: 10,
    decay: 1.6,
    shadow: true,
    flicker: "neon",
    seed: TUBE,
  });
  k.light({ kind: "point", pos: [0.6, 3.8, 0.8], color: "#8fa0d8", intensity: 4, distance: 8, decay: 1.5 });
  // a cold spill over the lockers, or they vanish into the wall
  k.light({ kind: "point", pos: [-7.0, 3.3, -1.0], color: "#9fbde0", intensity: 5, distance: 6, decay: 1.5 });

  k.spot("barath", 0, 0, FRONT_Z - 1.45, { reach: 3.3 });
  k.spot("lawyer", -3.35, 0, -1.55, { face: Math.PI });
  k.spot("guard", 6.7, 0, -3.6, { face: -1.1 });
  k.spot("table", 3.3, 1.8, -2.9);
  k.spot("logbook", 7.2, 2.2, -5.5);
  k.spot("lockers", -8.1, 2.2, -1.3);
  k.spot("bench", -6.9, 1.6, 1.9);
  k.spot("rules", 7.1, 3.0, BACK + 0.3, { reach: 7 });
  k.spot("window", -WINDOW.x, 3.3, BACK + 0.3, { reach: 6.5 });
  k.spot("door", 0, 2.6, BACK + 0.3, { reach: 6.5 });
  k.spot("clock", -5.15, 3.5, BACK + 0.3, { reach: 7 });
  k.spot("exit", GATE.x, 1.8, BACK + 0.5);

  const group = k.build();
  group.add(sun, sun.target);

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: { default: { x: -0.2, z: 0.6, yaw: Math.PI } },
    // a little to the left, so that the gate is clear of the case file on screen
    cameraBounds: { minX: -2.6, maxX: -1.2, minZ: -4.6, maxZ: -3.2 },
    occluders: [{ pos: new THREE.Vector3(0, 10, BACK - 0.35), size: new THREE.Vector3(2 * X + 1.5, 10.8, 0.7) }],
    ambience: "prison",
    fill: { sky: "#6a7fb4", ground: "#3a2a34", intensity: 3.0 },
    // almost nothing else moves in here
    fx: [
      ...blades,
      {
        kind: "drift",
        box: { min: new THREE.Vector3(-3.6, 0.9, -7.6), max: new THREE.Vector3(4.4, 3.6, -2.7) },
        colors: [C.blue5, C.blue4],
        count: 24,
        size: 0.03,
        fall: 0.03,
        sway: 0.3,
        opacity: 0.6,
      },
    ],
    animate: (t) => {
      const light = clear(t);
      sun.intensity = 26 * light;
      // the edge of a cloud pulls the light aside a little, and lets it back
      sun.position.copy(through).addScaledVector(SUN, -22);
      sun.position.x += 0.9 * (1 - light) + 0.12 * Math.sin(t * 0.21);
      sky.color.set(C.blue4).multiplyScalar(0.7 + 0.2 * light);
      skyLow.color.set(C.blue5).multiplyScalar(0.62 + 0.18 * light);
      tube.color.set(C.light).multiplyScalar(1.8 * neonFlicker(t, TUBE));
    },
  };
};
