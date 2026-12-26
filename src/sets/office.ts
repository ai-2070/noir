/**
 * The defence lawyer's chambers in an old town house, 2014: three rooms opening
 * into one another, as the flat they once were. Variant "koda" is the week before
 * Christmas, with a parcel from Tokyo on the desk. OWNER: lane C6. Spots are the
 * contract. Photographs: docs/reference/pecs-court-office.md.
 *
 *   darkroom and files | entrance door, calendar, board | stove  window  window  shelves
 *   (once a bathroom)  |        colleague's desk        |  cat     DESK
 *                      | <- door                 door ->|      meeting table    cupboards
 *                      | chairs for clients             | coat    in a T          safe
 *   cut front z = 3
 */
import * as THREE from "three";
import type { FxDef, SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { corkboardTexture, darkroomWallTexture, grainTexture, rugTexture, WALL_H } from "../engine/textures";
import { wind } from "../engine/weather";
import { flame, unlined } from "./court-air";
import { parquet } from "./court-textures";
import {
  adventWreath,
  archiveBoxes,
  casement,
  christmas,
  deskChair,
  desktopThings,
  doorLeaf,
  doorWreath,
  dossierShelf,
  festiveTray,
  firJug,
  fogBank,
  frontDoor,
  garland,
  justitia,
  meetingTable,
  officeCat,
  parcel,
  plainChair,
  printer,
  snowyWindow,
  tileStove,
} from "./office-parts";
import {
  calendarTexture2014,
  cementTiles,
  diplomaTexture,
  roofsDusk,
  rollerWall,
  terrazzoFloor,
} from "./office-textures";
import * as P from "./props";
import { shell, T } from "./shell";
import { plateTexture, signPlate } from "./signs";

const FRONT = 3;
/** The three rooms: partition lines and the inner faces of their back walls. */
const A = 3; // office | waiting room
const B = -7.6; // waiting room | darkroom
const EAST = 14.6;
const WEST = -12.6;
const OFFICE = -8;
const LOBBY = -6.4;
const DARK = -5.8;

/** The two windows of the office, [left, right]. */
const WINDOWS = [
  [5.55, 7.35],
  [9.85, 11.65],
] as const;
const SILL = 1.5;
const HEAD = 4.15;
const CANDLE = "#ffb45a";

export const buildOffice: SetBuilder = (variant) => {
  const koda = variant === "koda";
  const k = new Kit();
  const { mats: base, wall, cap, backWall, partition, floor } = shell(k);
  const { lights } = k;
  const cat = officeCat();
  const at = (id: string, x: number, y: number, z: number, reach?: number) => k.spot(id, x, y, z, { reach });
  const outside: THREE.Object3D[] = [];
  const fog: ReturnType<typeof fogBank>[] = [];
  const fx: FxDef[] = [];
  const flames: THREE.Vector3[] = [];
  const tray = new THREE.Vector3();
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const flat = (map: THREE.Texture) => toon("#ffffff", { map });

  const mats = {
    ...base,
    office: flat(rollerWall("ochre")),
    lobby: flat(rollerWall("putty")),
    dark: flat(darkroomWallTexture()),
    white: toon(C.grey5),
    whiteDk: toon(C.grey4),
    woodDk: flat(grainTexture("dark")),
  };

  // ======================================================================
  // Shell
  // ======================================================================
  floor(A, EAST + T, OFFICE - T, FRONT, flat(parquet()), 2);
  floor(B, A, LOBBY - T, FRONT, flat(cementTiles()), 2);
  floor(WEST - T, B, DARK - T, FRONT, flat(terrazzoFloor()), 2);

  // the street wall with its two windows
  const z0 = OFFICE - T;
  const edges = [A - T / 2, WINDOWS[0][0], WINDOWS[0][1], WINDOWS[1][0], WINDOWS[1][1], EAST + T];
  for (let i = 0; i < 5; i++) {
    if (i % 2 === 0) wall(edges[i]!, edges[i + 1]!, z0, OFFICE, mats.office);
    else {
      wall(edges[i]!, edges[i + 1]!, z0, OFFICE, mats.office, 0, SILL, false);
      wall(edges[i]!, edges[i + 1]!, z0, OFFICE, mats.office, HEAD, WALL_H, false);
    }
  }
  k.collide((A + EAST) / 2, OFFICE - T / 2, EAST - A + 2 * T, T);
  cap(A - T / 2, EAST + T, z0, OFFICE);
  backWall(B, A, LOBBY, mats.lobby);
  backWall(WEST - T, B, DARK, mats.dark);
  wall(EAST, EAST + T, z0, FRONT, mats.office);
  cap(EAST, EAST + T, OFFICE, FRONT);
  wall(WEST - T, WEST, DARK, FRONT, mats.dark);
  cap(WEST - T, WEST, DARK, FRONT);
  partition(A, z0, FRONT, mats.lobby, mats.office, { a: -3.4, b: -1.0, h: 3.6 });
  partition(B, LOBBY - T, FRONT, mats.dark, mats.lobby, { a: -2.6, b: -0.8, h: 3.3 });
  k.collide(0, FRONT + 0.4, 32, 0.8);

  // ======================================================================
  // Office
  // ======================================================================
  for (const [i, [x0, x1]] of WINDOWS.entries()) {
    const cx = (x0 + x1) / 2;
    const w = x1 - x0;
    const h = HEAD - SILL;
    casement(k, cx, OFFICE, T, w, SILL, HEAD);
    const center = new THREE.Vector3(cx, SILL + h / 2, OFFICE - T - 0.06);
    // everything out there lies behind the casement's bars and before the painted view
    const air = { min: V(x0, SILL, OFFICE - T - 0.045), max: V(x1, HEAD, OFFICE - T + 0.05) };
    if (koda) {
      outside.push(snowyWindow(w + 0.6, h + 0.5, center, i + 1));
      fx.push({
        kind: "drift",
        colors: [C.grey6, C.blue5, C.grey6, C.blue4],
        box: air,
        count: 26,
        size: 0.075,
        fall: 0.5,
        sway: 0.16,
        carry: 0.8,
        seed: 500 + i,
      });
    } else {
      k.panel(w + 0.6, h + 0.5, center.x, center.y, center.z, new THREE.MeshBasicMaterial({ map: roofsDusk(i) }), {
        cast: false,
      });
      fog.push(fogBank(w + 0.6, h + 0.5, center.clone().setZ(center.z + 0.01), i));
      // the thaw: drops off the gutter, a few places only
      fx.push({
        kind: "drift",
        colors: [C.blue5],
        box: air,
        count: 3,
        size: 0.07,
        fall: 4.2,
        sway: 0,
        carry: 0,
        boost: 1.2,
        seed: 520 + i,
      });
    }
    // blinds run up under the head, and the heavy curtains the last tenant left
    k.box(w - 0.1, 0.24, 0.14, cx, HEAD - 0.28, OFFICE + 0.1, toon(C.grey3));
    for (let j = 0; j < 4; j++)
      k.box(w - 0.08, 0.018, 0.15, cx, HEAD - 0.26 + j * 0.055, OFFICE + 0.1, toon(C.grey1), { cast: false });
    k.box(w + 1.0, 0.07, 0.07, cx, HEAD + 0.12, OFFICE + 0.2, toon(C.brass1));
    for (const s of [-1, 1])
      for (let j = 0; j < 3; j++)
        k.box(
          0.13,
          3.5,
          0.12 + (j % 2) * 0.08,
          cx + s * (w / 2 + 0.12 + j * 0.13),
          0.7,
          OFFICE + 0.2,
          toon(j % 2 ? C.red2 : C.red1),
        );
    k.push(cx, 0, OFFICE + 0.28);
    P.radiator(k, 1.6);
    k.pop();
    if (koda) {
      k.box(w - 0.1, 0.07, 0.3, cx, SILL + 0.02, OFFICE - T + 0.12, toon(C.grey6, { emissive: C.blue0 }), {
        cast: false,
      });
      k.push(cx, SILL + 0.12, OFFICE + 0.28);
      garland(k, w);
      k.pop();
    }
  }
  at("window", 10.75, 3.1, OFFICE + 0.5);
  // on the sills: law gazettes, a pelargonium
  if (!koda) {
    k.box(0.5, 0.3, 0.36, 6.95, SILL + 0.05, OFFICE + 0.02, toon(C.grey4));
    k.box(0.48, 0.12, 0.34, 6.97, SILL + 0.35, OFFICE + 0.02, toon(C.wood7), { rot: [0, 0.14, 0] });
    k.cyl(0.16, 0.12, 0.24, 11.2, SILL + 0.05, OFFICE + 0.04, toon(C.wood5), 8);
    k.sphere(0.24, 11.2, SILL + 0.46, OFFICE + 0.04, toon(C.green3), { squash: [1.1, 0.8, 1] });
    k.sphere(0.08, 11.1, SILL + 0.62, OFFICE + 0.16, toon(C.red4));
  }

  // the stove in the corner by the chimney, converted to gas like all of them
  k.push(4.35, 0, OFFICE + 0.75, 0.0);
  tileStove(k);
  k.pop();
  k.light({
    kind: "point",
    pos: [4.6, 1.0, OFFICE + 2.0],
    color: "#ff9148",
    intensity: 7,
    distance: 5.5,
    decay: 1.5,
    level: (t) => flame(t, 2) * (0.94 + 0.1 * Math.sin(t * 0.6)),
  });

  // the pier between the windows: the pinboard behind his chair
  const dx = 8.6;
  const dz = -4.7;
  k.push(dx, 2.75, OFFICE + 0.03);
  P.framed(k, corkboardTexture(), 2.0, 1.33);
  k.pop();
  at("pinboard", dx, 3.1, OFFICE + 0.4);

  // the desk
  k.push(dx, 0, dz);
  P.executiveDesk(k, 4.4, 1.9);
  k.pop();
  const top = 1.56;
  k.box(4.62, 0.05, 0.09, dx, top - 0.04, dz + 1.05, toon(C.wood5), { cast: false });
  k.box(1.9, 0.02, 1.0, dx, top, dz + 0.1, toon(C.green3), { cast: false });
  k.decal(0.46, 0.62, dx - 0.35, top + 0.03, dz + 0.15, toon(C.grey5), { rot: [0, 0, 0.14] });
  k.decal(0.46, 0.62, dx + 0.45, top + 0.032, dz + 0.2, toon(C.grey6), { rot: [0, 0, -0.22] });
  k.push(dx - 1.7, top, dz - 0.5, 0.15);
  const bulb = P.bankerLamp(k);
  lights.push({
    kind: "point",
    pos: k.here(bulb.x, bulb.y, bulb.z),
    color: "#ffd59a",
    intensity: 16,
    distance: 11,
    decay: 1.6,
    shadow: true,
    flicker: "bulb",
  });
  k.pop();
  at("lamp", dx - 1.7, 2.5, dz - 0.5);
  // everything desktopThings places is authored round a desk centred on (11, -6)
  k.push(dx - 11, 0, dz + 6);
  const steam = desktopThings(k, top, koda);
  if (koda) {
    parcel(k, 11.0, top, -5.35);
    christmas(k, top);
    flames.push(k.here(9.8, top + 0.5, -5.3));
  }
  k.pop();
  at("typewriter", dx + 0.3, 2.5, dz - 0.4);
  at("matchbook", dx + 1.75, 2.1, dz + 0.6);
  at("file", dx - 1.15, 2.1, dz + 0.6, 3.1);
  at("desk", dx + 0.4, 2.2, dz + 0.5, 3.3);
  at("parcel", dx, 2.2, dz + 0.6, 3.3);
  k.push(dx + 1.95, top, dz - 0.6);
  P.bottle(k);
  k.pop();
  k.push(dx + 1.6, top, dz - 0.4);
  P.tumbler(k);
  k.pop();
  at("whiskey", dx + 1.8, 2.5, dz - 0.55);
  k.prop("deskPhone", dx - 0.85, top, dz - 0.6, 0.3);
  at("phone", dx - 0.85, 2.5, dz - 0.6);
  at("phone_2014", dx - 0.85, 2.5, dz - 0.6);
  k.push(dx + 1.15, top, dz - 0.62);
  justitia(k);
  k.pop();
  k.push(dx, 0, dz - 1.95);
  deskChair(k);
  k.pop();

  // the table that makes a T of it, where clients and their relatives sit
  k.decal(4.6, 4.2, dx, 0.01, -1.6, flat(rugTexture(4.6, 4.2, "navy")));
  k.push(dx, 0, dz + 2.65);
  meetingTable(k, 1.6, 3.1);
  k.pop();
  const tt = 1.4;
  for (const [x, z, yaw] of [
    [dx - 1.35, -2.9, Math.PI / 2],
    [dx - 1.4, -1.5, Math.PI / 2 + 0.12],
    [dx + 1.35, -2.8, -Math.PI / 2 - 0.05],
    [dx + 1.45, -1.4, -Math.PI / 2 + 0.2],
  ] as const) {
    k.push(x, 0, z, yaw);
    plainChair(k, C.ink4);
    k.pop();
  }
  k.spot("guest_chair", dx + 1.4, 0, -1.4, { face: -Math.PI / 2 });
  k.spot("caller", 4.75, 0, -0.85, { face: 0.7 });
  if (koda) {
    k.push(dx, tt, -1.35);
    flames.push(...adventWreath(k));
    k.pop();
    k.push(dx, tt, -2.75, Math.PI / 2);
    festiveTray(k);
    k.pop();
    k.light({
      kind: "point",
      pos: [dx, 2.7, -1.3],
      color: CANDLE,
      intensity: 8,
      distance: 7,
      decay: 1.5,
      flicker: "bulb",
    });
  } else {
    // three years of post-verdict paper, and the water nobody pours
    for (const [x, z, c, n, a] of [
      [-0.4, -2.95, C.wood7, 5, 0.1],
      [0.35, -2.5, C.grey5, 3, -0.2],
      [-0.35, -1.55, C.wood6, 2, 0.35],
    ] as const)
      for (let i = 0; i < n; i++)
        k.box(0.55, 0.08, 0.75, dx + x, tt + i * 0.08, z, toon(i % 2 ? C.grey5 : c), { rot: [0, a + i * 0.11, 0] });
    k.prop("openBook", dx + 0.25, tt, -1.25, 0.3);
    k.cyl(0.13, 0.13, 0.5, dx + 0.45, tt, -1.9, toon(C.blue4), 8);
    k.cyl(0.07, 0.06, 0.18, dx + 0.15, tt, -1.95, toon(C.blue5), 8);
    k.light({ kind: "point", pos: [dx, 3.4, -1.0], color: "#ffcf8a", intensity: 6, distance: 6.5, decay: 1.5 });
  }

  // his armchair by the radiator, the cat's by right of possession
  k.push(5.45, 0, -5.15, Math.PI / 2 - 0.55);
  P.armchair(k);
  if (!koda) {
    cat.group.position.copy(k.here(0.05, 1.1, 0.12));
    cat.group.rotation.y = k.yaw(0.5);
  }
  k.pop();
  if (koda) {
    // Advent: on a cushion on the floor, against the ribs of the radiator
    k.box(1.2, 0.16, 0.75, 6.7, 0, OFFICE + 0.95, toon(C.dusk0));
    cat.group.position.set(6.65, 0.16, OFFICE + 0.92);
    cat.group.rotation.y = 0.25;
    at("cat", 6.4, 1.2, OFFICE + 1.4, 3.9);
  } else at("cat", 5.45, 1.9, -5.15);

  // the wall of dossiers, and the shelf that still has books in it
  k.push(13.1, 0, OFFICE + 0.42);
  dossierShelf(k, 2.8, 4.1, 0.75, 4, true);
  k.pop();
  at("bookshelf", 13.0, 3.0, OFFICE + 0.8);
  k.push(EAST - 0.4, 0, -4.55, -Math.PI / 2);
  dossierShelf(k, 3.9, 3.7, 0.7, 9, false);
  k.pop();
  // the low cupboards: printer, radio
  k.push(EAST - 0.42, 0, -1.05, -Math.PI / 2);
  k.box(2.7, 1.25, 0.78, 0, 0, 0, mats.woodDk, { worldUV: [1.5, 1.5] });
  k.box(2.8, 0.08, 0.86, 0, 1.25, 0, toon(C.wood4));
  for (let i = 0; i < 3; i++) k.box(0.8, 1.0, 0.04, -0.88 + i * 0.88, 0.14, 0.4, toon(C.wood4));
  k.push(-0.75, 1.33, 0);
  P.radio(k);
  k.pop();
  k.push(0.7, 1.33, 0);
  printer(k);
  k.pop();
  k.collide(0, 0, 2.8, 0.86);
  k.pop();
  at("radio", EAST - 0.5, 2.6, -1.8);

  k.push(13.45, 0, 1.75);
  P.safe(k);
  k.pop();
  at("safe", 13.45, 2.4, 1.75);
  // boxes that came out of storage with the case, and never went back
  if (koda) {
    k.push(11.6, 0, 2.1);
    firJug(k);
    k.pop();
  } else {
    k.push(11.35, 0, 1.75, -0.3);
    archiveBoxes(k);
    k.pop();
  }
  // steel cabinets and the coat inside the door
  for (const z of [1.15, 2.35]) {
    k.push(A + T / 2 + 0.62, 0, z, Math.PI / 2);
    P.filingCabinet(k);
    k.pop();
  }
  at("files", 4.2, 3.0, 1.7);
  k.box(0.8, 0.34, 0.6, 3.95, 2.76, 1.2, toon(C.wood7), { rot: [0, 0.1, 0] });
  k.push(4.15, 0, 0.0);
  P.coatRack(k, true);
  k.pop();
  at("coatrack", 4.15, 3.6, 0.0);

  // a brass chandelier's worth of light would be too much: one glass bowl on a chain
  k.light({ kind: "point", pos: [6.3, 4.6, 0.4], color: "#f2d5a8", intensity: 9, distance: 8, decay: 1.4 });
  k.light({ kind: "point", pos: [12.6, 3.8, -5.6], color: "#95b3cf", intensity: 7, distance: 7, decay: 1.4 });
  k.light({ kind: "point", pos: [12.4, 3.6, -0.6], color: "#c9a878", intensity: 7, distance: 6.5, decay: 1.5 });
  k.light({ kind: "point", pos: [6.45, 3.0, OFFICE + 1.4], color: "#6585ad", intensity: 6, distance: 5, decay: 1.4 });

  // the street lamp and the moon through the blinds
  const winC = new THREE.Vector3(10.75, (SILL + HEAD) / 2, OFFICE);
  const dir = new THREE.Vector3(-0.42, -Math.sin(0.44), Math.cos(0.44)).normalize();
  lights.push({
    kind: "spot",
    pos: winC.clone().addScaledVector(dir, -24),
    target: winC.clone().addScaledVector(dir, 8),
    color: "#9fbde0",
    intensity: 13,
    distance: 0,
    decay: 0,
    angle: 0.18,
    shadow: true,
    cookie: "blinds",
  });

  // ======================================================================
  // Waiting room: once the hall of the flat
  // ======================================================================
  {
    const zf = LOBBY;
    const doorX = -5.7;
    k.push(doorX, 0, zf + 0.1);
    frontDoor(k);
    k.pop();
    k.collide(doorX, zf + 0.2, 2.6, 0.4);
    for (const [line, y] of [
      ["ÜGYVÉDI", 2.55],
      ["IRODA", 1.55],
    ] as const) {
      k.push(doorX, y, zf + 0.2);
      signPlate(k, plateTexture(line, C.ink1, C.grey5, C.grey2));
      k.pop();
    }
    if (koda) {
      k.push(doorX, 1.05, zf + 0.34);
      doorWreath(k);
      k.pop();
    }
    at("door", doorX, 2.6, zf + 0.5);
    at("exit", doorX, 1.6, zf + 0.6);
    at("window2", doorX, 3.9, zf + 0.4);

    // the calendar, with one day ringed
    k.push(-3.3, 1.75, zf);
    P.framed(k, calendarTexture2014(koda ? "DEC" : "FEBR"), 1.5, 2.25);
    k.pop();
    k.push(-3.3, 3.25, zf + 0.06);
    signPlate(k, plateTexture(koda ? "DEC" : "FEBR", C.grey6, C.blue1));
    k.pop();
    at("calendar", -3.3, 3.2, zf + 0.4);
    // the board, a line to each rail
    const px = 0.3;
    k.box(4.3, 3.1, 0.06, px, 1.35, zf + 0.03, toon(C.brass0));
    k.box(4.1, 2.9, 0.04, px, 1.45, zf + 0.07, toon(C.ink2));
    for (const [line, y, ink] of [
      ["ÜGYVÉDI IRODA", 3.6, C.brass3],
      ["VÉDELEM", 2.55, C.grey6],
      ["BÜNTETŐÜGYEKBEN", 1.5, C.grey6],
    ] as const) {
      k.push(px - 0.1, y, zf + 0.09);
      signPlate(k, plateTexture(line, ink, C.ink2, C.brass1));
      k.pop();
    }
    at("plaque", px, 3.0, zf + 0.5);
    k.push(-4.25, 0, zf + 0.45);
    P.umbrellaStand(k);
    k.pop();
    at("umbrella", -4.25, 2.2, zf + 0.6);

    // the young colleague's desk, with its back to the board
    const vx = 0.0;
    const vz = -2.7;
    k.push(vx, 0, vz);
    P.executiveDesk(k, 3.4, 1.5);
    k.pop();
    const vt = 1.56;
    k.push(vx - 1.35, vt, vz - 0.2);
    const vb = P.deskLamp(k);
    lights.push({
      kind: "point",
      pos: k.here(vb.x, vb.y, vb.z),
      color: "#ffcf8a",
      intensity: 7,
      distance: 7,
      decay: 1.6,
      flicker: "bulb",
    });
    k.pop();
    k.push(vx + 0.35, vt, vz - 0.1, Math.PI + 0.7);
    k.box(0.8, 0.05, 0.56, 0, 0, 0, toon(C.grey2));
    k.box(0.8, 0.56, 0.04, 0, 0.04, 0.3, toon(C.grey1), { rot: [0.25, 0, 0] });
    k.pop();
    k.prop("deskPhone", vx + 1.35, vt, vz - 0.25, -0.3);
    k.push(vx - 0.7, vt, vz + 0.3, 0.1);
    P.inbox(k);
    k.pop();
    // her tea, in the mug with the stripe
    k.cyl(0.11, 0.1, 0.24, -1.15, vt, vz + 0.55, toon(C.grey6), 8);
    k.cyl(0.115, 0.115, 0.05, -1.15, vt + 0.1, vz + 0.55, toon(C.red3), 8);
    k.cyl(0.09, 0.09, 0.01, -1.15, vt + 0.24, vz + 0.55, toon(C.wood5), 8);
    k.push(vx + 1.35, vt, vz + 0.4);
    P.vase(k);
    k.pop();
    for (let i = 0; i < 5; i++)
      k.box(
        0.55,
        0.09,
        0.7,
        vx + 0.75,
        vt + i * 0.09,
        vz + 0.32,
        toon([C.wood7, C.grey5, C.green3, C.wood6, C.grey5][i]!),
        {
          rot: [0, 0.1 * i - 0.2, 0],
        },
      );
    k.push(vx, 0, vz - 1.75);
    plainChair(k, C.blue1);
    k.pop();
    at("vera", vx, 3.1, vz - 1.6, 4.9); // talked to across the desk
    k.spot("colleague", vx, 0, vz - 1.65, { reach: 4.9 });

    // the double doors to his room stand open, as ever
    k.push(A - T / 2 - 0.06, 0, -3.36, -0.12);
    doorLeaf(k, -1.16, 3.45);
    k.pop();
    k.collide(A - T / 2 - 0.65, -3.42, 1.1, 0.12);
    k.push(A - T / 2 - 0.12, 0, -0.95, Math.PI / 2);
    doorLeaf(k, -1.16, 3.45);
    k.pop();
    // chairs that came from four different kitchens
    for (const [z, ink] of [
      [0.35, C.green3],
      [1.45, C.wood5],
      [2.45, C.red2],
    ] as const) {
      k.push(B + T / 2 + 0.6, 0, z, Math.PI / 2 + (z - 1.4) * 0.08);
      plainChair(k, ink);
      k.pop();
    }
    at("bench", B + 1.2, 1.8, 1.4);
    k.push(-4.9, 0, 1.3, Math.PI / 2);
    P.magazineTable(k);
    k.pop();
    if (koda) {
      k.push(-4.9, 0.86, 1.3, 0, 0.8);
      flames.push(...adventWreath(k));
      k.pop();
      k.light({
        kind: "point",
        pos: [-4.9, 2.1, 1.3],
        color: CANDLE,
        intensity: 6,
        distance: 6,
        decay: 1.5,
        flicker: "bulb",
      });
    }
    k.push(-6.65, 0, -4.4, Math.PI / 2);
    P.waterCooler(k);
    k.pop();
    at("cooler", -6.65, 2.6, -4.4);
    k.push(1.9, 0, 2.0);
    P.pottedPlant(k, 1);
    k.pop();
    at("plant", 1.9, 2.4, 2.0);
    // his certificate, hung here so that he need not look at it, and a clock
    k.push(A - T / 2 - 0.03, 2.6, 0.9, -Math.PI / 2);
    P.framed(k, diplomaTexture(), 1.8, 1.2);
    k.pop();
    k.push(-1.95, 0, 1.55, 0.25);
    archiveBoxes(k, false);
    k.pop();
    k.decal(1.9, 1.1, doorX, 0.012, zf + 1.05, toon(C.wood3));
    for (let i = 0; i < 4; i++) k.decal(1.7, 0.06, doorX, 0.016, zf + 0.72 + i * 0.22, toon(C.wood1));

    // an opal globe on a chain
    k.box(0.03, 0.9, 0.03, -2.6, 4.1, -0.9, toon(C.brass1), { cast: false });
    k.sphere(0.24, -2.6, 3.85, -0.9, glow(C.brass3, 0.95), { cast: false });
    k.cyl(0.12, 0.2, 0.16, -2.6, 4.02, -0.9, toon(C.brass1), 8, { cast: false });
    k.light({ kind: "point", pos: [-2.6, 3.6, -0.9], color: "#ffd9a0", intensity: 10, distance: 9, decay: 1.5 });
    k.light({ kind: "point", pos: [doorX, 3.6, zf + 1.4], color: "#95b3cf", intensity: 4, distance: 5, decay: 1.4 });
  }

  // ======================================================================
  // The old bathroom: darkroom, sink, and the files that fit nowhere else
  // ======================================================================
  {
    const zf = DARK;
    const mid = (WEST + B - T / 2) / 2;
    const w = B - T / 2 - WEST;
    k.push(mid, 0, zf + 0.65);
    P.darkroomCounter(k, w - 0.1);
    k.pop();
    const ct = 1.47;
    k.push(WEST + 0.55, ct, zf + 0.45);
    P.chemBottles(k);
    k.pop();
    tray.set(mid - 0.35, ct + 0.13, zf + 0.72);
    k.push(mid - 0.35, ct, zf + 0.72, 0, 0.85);
    P.trays(k);
    k.pop();
    at("trays", mid - 0.35, 2.0, zf + 1.0);
    k.push(B - 1.05, ct, zf + 0.65, 0, 0.9);
    P.enlarger(k);
    k.pop();
    at("enlarger", B - 1.05, 3.4, zf + 1.0);
    k.push(WEST + 0.55, 3.7, zf);
    const sl = P.safelight(k);
    lights.push({
      kind: "point",
      pos: k.here(sl.x, sl.y, sl.z),
      color: "#ff3020",
      intensity: 14,
      distance: 12,
      decay: 1.5,
      // in and out like something asleep
      level: (t) => 0.88 + 0.14 * Math.sin(t * 0.8) ** 3,
    });
    k.pop();
    at("safelight", WEST + 0.55, 3.6, zf + 0.4);
    k.push(mid + 0.1, 4.2, zf + 0.85);
    P.clothesline(k, w - 0.5, ["street", "car", "clue", "blank"]);
    k.pop();
    at("photo", mid + 0.1, 3.6, zf + 1.0);
    k.push(WEST + 0.6, 0, -2.85, Math.PI / 2);
    P.sink(k);
    k.pop();
    at("sink", WEST + 0.6, 1.9, -2.85);
    k.push(WEST + 0.42, 0, 0.55, Math.PI / 2);
    dossierShelf(k, 3.4, 3.6, 0.7, 17, false);
    k.pop();
    at("shelves", WEST + 0.6, 3.0, 0.55);
    k.push(-9.0, 0, 1.6, -0.35);
    archiveBoxes(k, false);
    k.pop();
    k.prop("barStool", -9.3, 0, -3.35, 0.3, { collide: true });
    k.decal(w - 0.8, 1.0, mid, 0.014, zf + 1.85, toon(C.ink2));
    k.cyl(0.32, 0.26, 0.66, -8.6, 0, -3.6, toon(C.grey2), 9);
    k.collide(-8.6, -3.6, 0.66, 0.66);
    for (const [x, y, z] of [
      [-8.6, 0.7, -3.6],
      [-8.5, 0.68, -3.46],
      [-9.0, 0.09, -2.9],
    ])
      k.sphere(0.1, x!, y!, z!, toon(C.grey5));
    // the light-tight curtain, pushed aside
    k.box(0.12, 3.2, 0.5, B - T / 2 - 0.12, 0.05, -2.5, toon(C.ink1));
    k.box(0.06, 0.06, 2.4, B - T / 2 - 0.12, 3.25, -1.7, toon(C.grey2));
    k.light({ kind: "point", pos: [-9.2, 3.4, 1.2], color: "#d9845a", intensity: 5, distance: 6, decay: 1.5 });
  }

  const group = k.build();
  // old casements: when the snow swings, the candles bend
  const draught = (t: number) => 1 - 0.3 * wind.gust * (0.6 + 0.4 * Math.sin(t * 7.3));
  for (const [i, l] of lights.filter((l) => l.color === CANDLE).entries()) {
    l.flicker = undefined;
    l.level = (t) => flame(t, i) * draught(t);
  }
  // the gas behind the stove's bars
  const tongues = new THREE.Group();
  for (const [i, x] of [-0.17, -0.06, 0.07, 0.18].entries()) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.26, 4), glow(i % 2 ? C.brass3 : C.red5, 2));
    m.position.set(4.35 + x, 0.58, OFFICE + 0.75 + 0.652);
    tongues.add(m);
  }
  unlined(tongues);
  if (koda)
    fx.push({
      kind: "halo",
      at: flames,
      radius: 0.55,
      color: C.brass3,
      strength: 0.17,
      waver: 0.25,
      level: (t) => flame(t, 5) * draught(t),
    });
  group.add(cat.group, tongues, ...outside, ...fog.map((f) => f.mesh));

  fx.push(
    // his coffee, her tea
    {
      kind: "plume",
      at: [steam, V(-1.15, 1.86, -2.15)],
      count: 9,
      height: 0.8,
      width: 0.22,
      size: 0.14,
      pace: 0.24,
      color: C.grey6,
      opacity: 0.24,
      lean: 0,
    },
    // dust under the banker's lamp and in what comes through the blinds
    {
      kind: "drift",
      colors: [C.brass3, C.skin0, C.brass2, C.grey5],
      box: { min: V(dx - 2.3, 1.6, dz - 0.9), max: V(dx - 0.6, 2.9, dz + 1.0) },
      count: 12,
      size: 0.03,
      fall: 0.05,
      sway: 0.18,
      seed: 531,
    },
    {
      kind: "drift",
      colors: [C.blue4, C.blue3, C.blue5, C.blue3],
      box: { min: V(6.6, 0.3, -7.2), max: V(11.4, 3.4, -1.6) },
      count: 22,
      size: 0.03,
      fall: 0.06,
      sway: 0.3,
      seed: 541,
    },
    // and over the stove it goes up
    {
      kind: "drift",
      colors: [C.red5, C.brass2, C.skin0, C.brass1],
      box: { min: V(3.6, 2.4, OFFICE + 0.5), max: V(5.1, 5.2, OFFICE + 1.9) },
      count: 9,
      size: 0.03,
      fall: -0.32,
      sway: 0.2,
      seed: 551,
    },
    { kind: "halo", at: [V(dx - 1.7, 2.12, dz - 0.44)], radius: 0.95, color: C.brass2, strength: 0.06, waver: 0.05 },
    { kind: "halo", at: [V(-2.6, 3.85, -0.9)], radius: 0.95, color: C.skin1, strength: 0.05, waver: 0.03 },
    // a tap that drips into the wash
    {
      kind: "ripples",
      on: [-0.85, 0, 0.85].map((d) => ({ x: tray.x + d, z: tray.z, rx: 0.2, rz: 0.12, y: tray.y })),
      count: 3,
      rate: 0.22,
      size: 0.42,
      color: C.red5,
      opacity: 0.8,
      seed: 7,
    },
  );

  return {
    group,
    animate: (t) => {
      cat.animate(t);
      for (const f of fog) f.animate(t);
      const beat = Math.floor(t * 7);
      for (const [i, m] of tongues.children.entries()) m.scale.y = 0.6 + 0.6 * Math.abs(Math.sin(beat * 2.1 + i * 2.3));
    },
    colliders: k.colliders,
    spots: k.spots,
    lights,
    windows: k.windows,
    spawns: { default: { x: 6.2, z: 0.7, yaw: Math.PI } },
    ambience: "office",
    fill: koda
      ? { sky: "#7a719c", ground: "#4e2c26", intensity: 4.0 }
      : { sky: "#6b76a8", ground: "#3a2730", intensity: 3.7 },
    occluders: [{ pos: new THREE.Vector3(9, 10, OFFICE - 0.35), size: new THREE.Vector3(13.5, 10.8, 0.7) }],
    fx,
    // out of doors only: it is what the snow leans with, and what finds the candle
    wind: { x: 0.22, z: 0, gusty: 1 },
    cameraBounds: { minX: -4.6, maxX: 6.6, minZ: -4.6, maxZ: -3.0 },
  };
};
