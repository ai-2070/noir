/**
 * The prototype's three-room office, now the defence lawyer's chambers (2014).
 * Variant "koda" is the same room the week before Christmas, with a parcel from
 * Tokyo on the desk. OWNER: lane C6. Spots are the contract.
 */
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { toon } from "../engine/materials";
import { C } from "../engine/palette";
import {
  checkerTexture,
  concreteTexture,
  corkboardTexture,
  darkroomWallTexture,
  officeWallTexture,
  plankTexture,
  receptionWallTexture,
  rugTexture,
} from "../engine/textures";
import {
  adventWreath,
  archiveBoxes,
  darkroomTable,
  christmas,
  credenza,
  deskPlate,
  desktopThings,
  doorWreath,
  festiveTray,
  firJug,
  frontDoor,
  garland,
  lowTable,
  officeCat,
  parcel,
  settee,
  snowyWindow,
  tileStove,
} from "./office-parts";
import { calendarTexture2014, diplomaTexture } from "./office-textures";
import * as P from "./props";
import { shell, T } from "./shell";
import { plateTexture, signPlate } from "./signs";

const FRONT = 3; // z of the cut front edge of every room

// Stairs down to the street, cut into the lobby's front edge.
const STAIR = { x0: -5, x1: -2, z0: FRONT, run: 3.6, drop: 2.7, steps: 6 };

export const buildOffice: SetBuilder = (variant) => {
  const koda = variant === "koda";
  const k = new Kit();
  const { mats: base, wall, cap, backWall, partition, floor } = shell(k);
  const { lights, windows } = k;
  const smoke = new THREE.Vector3();
  const cat = officeCat();
  const at = (id: string, _label: string, x: number, y: number, z: number, reach?: number) =>
    k.spot(id, x, y, z, { reach });
  // at Advent it snows outside; the rest of the year the engine's rainy city shows
  const snow: ReturnType<typeof snowyWindow>[] = [];
  const outside = (center: THREE.Vector3, w: number, h: number, seed: number) => {
    if (koda) snow.push(snowyWindow(w, h, center, seed));
    else windows.push({ center, w, h, seed });
  };

  const mats = {
    ...base,
    office: toon("#ffffff", { map: officeWallTexture() }),
    reception: toon("#ffffff", { map: receptionWallTexture() }),
    darkroom: toon("#ffffff", { map: darkroomWallTexture() }),
    planks: toon("#ffffff", { map: plankTexture() }),
    checker: toon("#ffffff", { map: checkerTexture() }),
    concrete: toon("#ffffff", { map: concreteTexture() }),
  };

  // ======================================================================
  // Shell
  // ======================================================================
  // Office      x [3, 19]    z [-12, FRONT]
  // Reception   x [-12, 3]   z [-10, FRONT]
  // Darkroom    x [-22, -12] z [-8, FRONT]
  floor(3, 19 + T, -12 - T, FRONT, mats.planks, 4);
  floor(-12, 3, -10 - T, FRONT, mats.checker, 2);
  floor(-22 - T, -12, -8 - T, FRONT, mats.concrete, 4);

  backWall(3 - T / 2, 19 + T, -12, mats.office, { a: 9, b: 13, y0: 1.4, y1: 3.9 });
  backWall(-12, 3, -10, mats.reception, { a: 0, b: 2.2, y0: 1.5, y1: 3.6 });
  backWall(-22 - T, -12, -8, mats.darkroom);
  // outer side walls
  wall(19, 19 + T, -12 - T, FRONT, mats.office);
  cap(19, 19 + T, -12, FRONT);
  wall(-22 - T, -22, -8, FRONT, mats.darkroom);
  cap(-22 - T, -22, -8, FRONT);
  // partitions
  partition(3, -12 - T, FRONT, mats.reception, mats.office, { a: -3.5, b: -0.5, h: 3.6 });
  partition(-12, -10 - T, FRONT, mats.darkroom, mats.reception, { a: -4, b: -1, h: 3.6 });
  // the reception partition past the darkroom's shallower back wall faces void on its left
  k.collide(-12, -9.4, T, 2.8);

  // front edge: invisible rail everywhere except the stairwell
  k.collide((-23 + STAIR.x0) / 2, FRONT + 0.4, STAIR.x0 + 23, 0.8);
  k.collide((STAIR.x1 + 20) / 2, FRONT + 0.4, 20 - STAIR.x1, 0.8);

  // ======================================================================
  // Office
  // ======================================================================
  {
    // window: frame, mullion, sill, venetian blinds (real geometry; the
    // moonlight's shadow map turns the slats into stripes on the floor)
    const zf = -12;
    k.box(4.3, 0.16, 0.5, 11, 1.26, zf + 0.1, mats.trimLt);
    k.box(4.2, 0.14, 0.14, 11, 3.88, zf + 0.04, mats.trim);
    k.box(0.14, 2.5, 0.14, 8.95, 1.4, zf + 0.04, mats.trim);
    k.box(0.14, 2.5, 0.14, 13.05, 1.4, zf + 0.04, mats.trim);
    k.box(0.1, 2.5, 0.1, 11, 1.4, zf - 0.3, mats.trim);
    // blinds drawn up into a stack under the head rail; their striped shadow
    // is projected by the moonlight's cookie (see SceneLight)
    k.box(4.0, 0.12, 0.22, 11, 3.72, zf + 0.16, toon(C.grey2));
    k.box(3.96, 0.26, 0.2, 11, 3.46, zf + 0.17, toon(C.grey3));
    for (let i = 0; i < 4; i++) k.box(3.98, 0.02, 0.21, 11, 3.48 + i * 0.06, zf + 0.17, toon(C.grey1), { cast: false });
    for (const x of [9.6, 12.4]) k.box(0.02, 1.6, 0.02, x, 1.9, zf + 0.22, toon(C.grey1), { cast: false });
    outside(new THREE.Vector3(11, 2.65, zf - T - 0.4), 4.8, 3.2, 1);
    if (koda) {
      // snow lying on the ledge outside
      k.box(3.9, 0.07, 0.55, 11, 1.4, zf - 0.42, toon(C.blue5, { emissive: C.blue0 }), { cast: false });
      for (const [x, w] of [
        [9.7, 0.9],
        [11.6, 1.4],
      ] as const)
        k.box(w, 0.06, 0.34, x, 1.47, zf - 0.48, toon(C.grey6, { emissive: C.blue0 }), { cast: false });
      k.push(11, 1.46, zf + 0.3);
      garland(k, 4.0);
      k.pop();
    }
    at("window", "Window", 11, 3.1, -11.6);

    k.push(11, 0, -11.62);
    P.radiator(k, 3.6);
    k.pop();

    k.decal(8.2, 6.2, 11, 0.01, -4.9, toon("#ffffff", { map: rugTexture(8.2, 6.2, "oxblood") }));

    // desk and what's on it
    k.push(11, 0, -6);
    P.executiveDesk(k);
    k.pop();
    const top = 1.56;
    // a lighter edge and a leather blotter, so the dark desk reads as a desk
    k.box(5.24, 0.05, 0.09, 11, top - 0.04, -4.7, toon(C.wood5), { cast: false });
    for (const x of [8.4, 13.6]) k.box(0.09, 0.05, 2.6, x, top - 0.04, -6, toon(C.wood4), { cast: false });
    k.box(2.3, 0.02, 1.25, 11.05, top, -5.65, toon(C.green3), { cast: false });
    for (const sx of [-1, 1]) k.box(0.18, 0.026, 1.25, 11.05 + sx * 1.06, top, -5.65, toon(C.wood2), { cast: false });
    k.decal(0.5, 0.66, 10.6, top + 0.03, -5.7, toon(C.grey5), { rot: [0, 0, 0.14] });
    k.decal(0.5, 0.66, 11.55, top + 0.032, -5.6, toon(C.grey6), { rot: [0, 0, -0.22] });
    k.push(9.2, top, -6.7, 0.15);
    const bulb = P.bankerLamp(k);
    const bulbW = k.here(bulb.x, bulb.y, bulb.z);
    k.pop();
    lights.push({
      kind: "point",
      pos: bulbW,
      color: "#ffd59a",
      intensity: 17,
      distance: 12,
      decay: 1.6,
      shadow: true,
      flicker: "bulb",
    });
    // what the lamp throws back off the ceiling: the client side of the desk,
    // where the lawyer stands, so a dark overcoat still reads
    k.light({ kind: "point", pos: [10.6, 4.4, -1.6], color: "#f2d5a8", intensity: 11, distance: 9.5, decay: 1.4 });
    // cool fill along the filing wall
    k.light({ kind: "point", pos: [5.2, 4.2, -7.6], color: "#95b3cf", intensity: 7, distance: 8, decay: 1.4 });
    // and the reading corner's share of it
    k.light({ kind: "point", pos: [16.8, 3.4, -7.4], color: "#c9783f", intensity: 6, distance: 7, decay: 1.5 });
    at("lamp", "Desk lamp", 9.2, 2.5, -6.7);

    // 2014: a laptop where the typewriter stood, coffee where the ashtray was
    smoke.copy(desktopThings(k, top, koda));
    at("typewriter", "Laptop", 11.3, 2.5, -6.4);
    at("matchbook", "Coffee", 12.8, 2.1, -5.3);
    at("file", "Archive box", 9.85, 2.1, -5.35);
    at("desk", "Desk", 11, 2.2, -5.3);
    at("parcel", "Parcel", 11.2, 2.2, -5.2);
    if (koda) {
      parcel(k, 11.0, top, -5.25);
      christmas(k, top);
    }

    k.push(13.05, top, -6.7, 0);
    P.bottle(k);
    k.pop();
    k.push(12.55, top, -6.35, 0);
    P.tumbler(k);
    k.pop();
    at("whiskey", "Bottle of rye", 12.85, 2.5, -6.55);

    k.prop("deskPhone", 10.15, top, -6.85, 0.3);
    at("phone", "Telephone", 10.15, 2.5, -6.85);
    at("phone_2014", "Telephone", 10.15, 2.5, -6.85);

    // at Christmas the parcel has the middle of the desk to itself
    if (!koda) {
      k.push(11.25, top, -4.75, 0);
      deskPlate(k, "ÜGYVÉD");
      k.pop();
    }

    k.push(11, 0, -8.5, 0);
    P.swivelChair(k);
    k.pop();
    k.push(9.3, 0, -2.6, Math.PI + 0.25);
    P.clientChair(k);
    k.pop();
    k.spot("guest_chair", 9.3, 0, -2.6, { face: Math.PI });
    k.spot("caller", 13.7, 0, -2.4, { face: -0.9 });
    k.push(12.7, 0, -2.6, Math.PI - 0.25);
    P.clientChair(k);
    k.pop();

    // back wall, left of window
    k.push(4.3, 0, -11.38);
    P.filingCabinet(k);
    k.pop();
    k.push(5.5, 0, -11.38);
    P.filingCabinet(k);
    k.pop();
    at("files", "Filing cabinets", 4.9, 3.0, -11.2);
    k.push(4.9, 3.0, -11.97);
    P.framed(k, diplomaTexture(), 2.25, 1.5);
    k.pop();

    k.push(7.3, 0, -10.9);
    P.coatRack(k, true);
    k.pop();
    at("coatrack", "Coat rack", 7.3, 3.6, -10.9);

    // right of window
    k.push(15.3, 0, -11.5);
    P.bookshelf(k, 2.6, 3.9, 0.9, 4);
    k.pop();
    at("bookshelf", "Bookshelf", 15.3, 3.4, -11.1);
    k.push(17.85, 2.15, -11.97);
    P.framed(k, corkboardTexture(), 2.0, 1.33);
    k.pop();
    at("pinboard", "Pinboard", 17.85, 3.2, -11.6);

    k.push(17.9, 0, -9.1);
    P.safe(k);
    k.pop();
    at("safe", "Safe", 17.9, 2.4, -8.4);

    // reading corner
    k.push(16.6, 0, -0.5, -Math.PI / 2 - 0.35);
    P.armchair(k);
    cat.group.position.copy(k.here(0.05, 1.1, 0.12));
    cat.group.rotation.y = k.yaw(0.5);
    k.pop();
    at("cat", "Cat", 16.6, 1.9, -0.4);
    k.push(16.9, 0, 1.75);
    P.sideTable(k);
    k.pop();
    k.push(16.9, 1.35, 1.75, -0.5);
    P.radio(k);
    k.pop();
    at("radio", "Radio", 16.9, 2.6, 1.75);
    k.push(18.3, 0, -2.4);
    const fl = P.floorLamp(k);
    lights.push({
      kind: "point",
      pos: k.here(fl.x, fl.y, fl.z),
      color: "#ffc27a",
      intensity: 14,
      distance: 10,
      decay: 1.6,
      flicker: "bulb",
    });
    k.pop();

    // moonlight through the blinds
    const winC = new THREE.Vector3(11, 2.65, -12);
    // raking in from the right so the striped patch lands on open floor beside the desk
    const dir = new THREE.Vector3(-0.5, -Math.sin(0.4), Math.cos(0.4)).normalize();
    lights.push({
      kind: "spot",
      pos: winC.clone().addScaledVector(dir, -24),
      target: winC.clone().addScaledVector(dir, 8),
      color: "#9fbde0",
      intensity: 14,
      distance: 0,
      decay: 0,
      angle: 0.18,
      shadow: true,
      cookie: "blinds",
    });
    // neon from the hotel sign across the street
    lights.push({
      kind: "point",
      pos: new THREE.Vector3(12.5, 3.6, -13.6),
      color: "#ff4d7d",
      intensity: koda ? 1.5 : 5,
      distance: 9,
      decay: 1.4,
      flicker: "neon",
      seed: 10,
    });
  }

  // ======================================================================
  // Reception
  // ======================================================================
  {
    const zf = -10;
    // window
    k.box(2.5, 0.16, 0.45, 1.1, 1.36, zf + 0.1, mats.trimLt);
    k.box(2.4, 0.14, 0.14, 1.1, 3.58, zf + 0.04, mats.trim);
    k.box(0.12, 2.1, 0.1, 1.1, 1.5, zf - 0.3, mats.trim);
    k.box(2.2, 0.1, 0.1, 1.1, 2.5, zf - 0.3, mats.trim);
    outside(new THREE.Vector3(1.1, 2.55, zf - T - 0.4), 3.0, 2.8, 2);
    at("window2", "Window", 1.1, 2.9, -9.6);
    lights.push({
      kind: "point",
      pos: new THREE.Vector3(1.1, 3.0, -11.6),
      color: "#39d0c8",
      intensity: 3.2,
      distance: 8,
      decay: 1.4,
      flicker: "neon",
      seed: 13,
    });

    k.push(1.1, 0, -9.4);
    P.bench(k, 2.4);
    k.pop();
    at("bench", "Bench", 1.1, 1.8, -9.0);
    k.push(1.0, 0, -7.4);
    P.magazineTable(k);
    k.pop();

    // door to the corridor (decorative: the elevator's been out for years)
    k.push(-3.2, 0, zf + 0.1);
    frontDoor(k);
    k.pop();
    k.collide(-3.2, zf + 0.2, 2.4, 0.4);
    at("door", "Door", -3.2, 2.6, -9.6);
    for (const [line, y] of [
      ["ÜGYVÉDI", 2.8],
      ["IRODA", 1.75],
    ] as const) {
      k.push(-3.2, y, zf + 0.16);
      signPlate(k, plateTexture(line, C.ink1, C.grey5, C.grey2));
      k.pop();
    }
    if (koda) {
      k.push(-3.2, 1.15, zf + 0.32);
      doorWreath(k);
      k.pop();
    }
    k.push(-3.2, 4.15, zf);
    P.wallClock(k);
    k.pop();
    k.push(-1.25, 0, -9.45);
    P.umbrellaStand(k);
    k.pop();
    at("umbrella", "Umbrella", -1.25, 2.2, -9.3);

    for (const x of [-5.3, -0.9]) {
      k.push(x, 3.6, zf);
      const b = P.sconce(k);
      lights.push({
        kind: "point",
        pos: k.here(b.x, b.y, b.z),
        color: "#ffcf8a",
        intensity: 6,
        distance: 7,
        decay: 1.6,
        flicker: "bulb",
      });
      k.pop();
    }

    k.push(-10.1, 1.75, zf);
    P.framed(k, calendarTexture2014(koda ? "DEC" : "FEBR"), 1.5, 2.25);
    k.pop();
    k.push(-10.1, 3.25, zf + 0.06);
    signPlate(k, plateTexture(koda ? "DEC" : "FEBR", C.grey6, C.blue1));
    k.pop();
    at("calendar", "Calendar", -10.1, 3.2, -9.6);
    // the new board: a brass line of the draft's words to each rail
    k.box(4.3, 3.1, 0.06, -7.4, 1.35, zf + 0.03, toon(C.brass0));
    k.box(4.1, 2.9, 0.04, -7.4, 1.45, zf + 0.07, toon(C.ink2));
    for (const [line, y, ink] of [
      ["ÜGYVÉDI IRODA", 3.6, C.brass3],
      ["VÉDELEM", 2.55, C.grey6],
      ["BÜNTETŐÜGYEKBEN", 1.5, C.grey6],
    ] as const) {
      k.push(-7.5, y, zf + 0.09);
      signPlate(k, plateTexture(line, ink, C.ink2, C.brass1));
      k.pop();
    }
    at("plaque", "Plaque", -7.4, 3.0, -9.5);

    k.push(-11.15, 0, -9.3);
    P.waterCooler(k);
    k.pop();
    at("cooler", "Water cooler", -11.15, 2.6, -9.0);

    // the junior colleague's desk
    k.push(-7, 0, -5.2);
    P.receptionDesk(k);
    k.pop();
    const vt = 1.5;
    k.push(-8.55, vt, -5.5);
    const vb = P.deskLamp(k);
    lights.push({
      kind: "point",
      pos: k.here(vb.x, vb.y, vb.z),
      color: "#ffcf8a",
      intensity: 5.5,
      distance: 6,
      decay: 1.6,
      flicker: "bulb",
    });
    k.pop();
    k.push(-6.55, vt, -5.45, Math.PI + 0.9);
    k.box(0.8, 0.05, 0.56, 0, 0, 0, toon(C.grey2));
    k.box(0.8, 0.56, 0.04, 0, 0.04, 0.3, toon(C.grey1), { rot: [0.25, 0, 0] });
    k.pop();
    k.prop("deskPhone", -5.35, vt, -5.6, -0.3);
    k.push(-5.45, vt, -4.65);
    P.vase(k);
    k.pop();
    k.push(-8.1, vt, -4.7, 0.1);
    P.inbox(k);
    k.pop();
    k.push(-7, vt, -4.35);
    deskPlate(k, "KELEMEN");
    k.pop();
    k.push(-7, 0, -6.95, 0);
    P.clientChair(k);
    k.pop();
    at("vera", "Colleague", -7, 3.1, -6.8, 4.9); // talked to across the desk
    k.spot("colleague", -7, 0, -6.8, { reach: 4.9 });

    k.decal(6, 4.4, -3.6, 0.01, -0.8, toon("#ffffff", { map: rugTexture(6, 4.4, "navy") }));

    k.push(-11.05, 0, 2.1);
    P.pottedPlant(k, 1);
    k.pop();
    at("plant", "Fern", -11.05, 2.4, 2.1);
    k.push(2.0, 0, 2.1);
    P.pottedPlant(k, 4);
    k.pop();

    // stairwell down to the street
    const { x0, x1, z0, run, drop, steps } = STAIR;
    const depth = run / steps;
    const rise = drop / steps;
    const sw = x1 - x0;
    for (let i = 0; i < steps; i++) {
      const topY = -(i + 1) * rise;
      k.box(sw, 3.6 + topY, depth, (x0 + x1) / 2, -3.6, z0 + depth * (i + 0.5), mats.planks, { worldUV: [4, 4] });
      k.box(sw, 0.06, 0.08, (x0 + x1) / 2, topY - 0.02, z0 + depth * i + 0.04, mats.trimLt);
    }
    k.box(sw + 0.6, 0.6, 1.6, (x0 + x1) / 2, -drop - 0.6, z0 + run + 0.8, mats.planks, { worldUV: [4, 4] });
    for (const sx of [x0 - 0.15, x1 + 0.15]) {
      for (let i = 0; i < steps; i++) {
        const topY = -(i + 1) * rise;
        k.box(0.3, 3.0 + topY + 0.5, depth, sx, -3.0, z0 + depth * (i + 0.5), mats.trim);
      }
      // newel posts + banister
      k.box(0.2, 1.6, 0.2, sx, 0, z0 + 0.1, mats.trimLt);
      k.sphere(0.13, sx, 1.65, z0 + 0.1, mats.trimLt);
      k.box(0.2, 1.4, 0.2, sx, -drop, z0 + run, mats.trimLt);
      const len = Math.hypot(run, drop);
      k.add(new THREE.BoxGeometry(0.12, 0.12, len), sx, 1.4 - drop / 2, z0 + run / 2, mats.trimLt, {
        rot: [Math.atan2(drop, run), 0, 0],
      });
    }
    k.collide(x0 - 0.3, z0 + 2.6, 0.5, 5.6);
    k.collide(x1 + 0.3, z0 + 2.6, 0.5, 5.6);
    k.collide((x0 + x1) / 2, z0 + run + 1.9, sw + 1, 0.4);
    lights.push({
      kind: "point",
      pos: new THREE.Vector3((x0 + x1) / 2, -1.2, z0 + run + 0.8),
      color: "#6585ad",
      intensity: 2.2,
      distance: 6,
      decay: 1.5,
    });
  }

  // ======================================================================
  // Darkroom
  // ======================================================================
  {
    const zf = -8;
    k.push(-17.8, 0, zf + 0.65);
    P.darkroomCounter(k, 7.6);
    k.pop();
    const ct = 1.47;
    k.push(-21.2, ct, -7.55);
    P.chemBottles(k);
    k.pop();
    k.push(-18.6, ct, -7.3);
    P.trays(k);
    k.pop();
    at("trays", "Developing trays", -18.6, 2.0, -7.0);
    k.push(-15.3, ct, -7.3);
    P.enlarger(k);
    k.pop();
    at("enlarger", "Enlarger", -15.3, 3.4, -7.0);

    k.push(-13.1, 3.5, zf);
    const sl = P.safelight(k);
    lights.push({
      kind: "point",
      pos: k.here(sl.x, sl.y, sl.z),
      color: "#ff3020",
      intensity: 18,
      distance: 15,
      decay: 1.5,
      flicker: "safelight",
    });
    k.pop();
    at("safelight", "Safelight", -13.1, 3.6, -7.6);

    // prints drying over the counter
    k.push(-19.0, 4.25, -7.15);
    P.clothesline(k, 5.2, ["street", "car", "clue", "blank"]);
    k.pop();
    at("photo", "Hanging prints", -18.0, 3.6, -7.0);

    k.push(-21.2, 0, -3.4, Math.PI / 2);
    P.sink(k);
    k.pop();
    at("sink", "Sink", -21.2, 1.9, -3.4);
    k.push(-21.4, 0, 0.6, Math.PI / 2);
    P.metalShelves(k, 2.6);
    k.pop();
    at("shelves", "Shelves", -21.2, 3.0, 0.6);
    k.push(-20.2, 0, 1.9, Math.PI / 2 - 0.3);
    archiveBoxes(k);
    k.pop();

    // the middle of the room: a table for sorting prints, lit red from its own lamp
    k.push(-17.3, 0, -2.6);
    const red = darkroomTable(k);
    lights.push({
      kind: "point",
      pos: k.here(red.x, red.y, red.z),
      color: "#ff6a4a",
      intensity: 7,
      distance: 7,
      decay: 1.4,
    });
    k.pop();
    k.prop("barStool", -17.9, 0, -0.9, 0.3, { collide: true });
    // a ribbed rubber mat along the counter
    k.decal(7.0, 1.1, -17.8, 0.014, -5.95, toon(C.ink2));
    for (let i = 0; i < 4; i++) k.decal(6.8, 0.07, -17.8, 0.018, -6.3 + i * 0.24, toon(C.ink4));
    // spoiled paper: the bin and what missed it
    k.cyl(0.36, 0.28, 0.7, -14.4, 0, -5.7, toon(C.grey2), 9);
    for (const [x, y, z] of [
      [-14.4, 0.74, -5.7],
      [-14.25, 0.72, -5.55],
      [-13.85, 0.09, -5.35],
      [-14.9, 0.09, -5.1],
    ])
      k.sphere(0.11, x, y, z, toon(C.grey5));
    k.collide(-14.4, -5.7, 0.72, 0.72);
    for (const [x, z, a] of [
      [-18.9, -4.6, 0.4],
      [-15.6, -0.9, -0.7],
      [-16.4, -4.9, 1.9],
    ])
      k.box(0.7, 0.012, 0.16, x, 0.012, z, toon(C.grey5), { rot: [0, a, 0] });
    // a crate of old negatives by the front
    k.prop("crate", -14.0, 0, 1.6, 0.25, { collide: true });
    k.prop("bookStack", -14.05, 0.98, 1.6, 0.6);

    // light-tight curtain pulled aside in the doorway
    for (const z of [-3.75, -1.25]) k.box(0.12, 3.5, 0.55, -12.5, 0.05, z, toon(C.ink1));
    k.box(0.06, 0.06, 3.6, -12.5, 3.55, -2.5, toon(C.grey2));
    k.decal(0.6, 0.6, -17, 0.012, -1.2, toon(C.ink2));
    for (let i = 0; i < 4; i++) k.decal(0.5, 0.05, -17, 0.014, -1.4 + i * 0.13, toon(C.grey0));
  }

  // ======================================================================
  // The front: a stove, a place for the client to wait, and in December
  // the wreath
  // ======================================================================
  k.push(5.0, 0, -7.4, 0.35);
  tileStove(k);
  k.pop();
  lights.push({
    kind: "point",
    pos: new THREE.Vector3(5.5, 1.0, -6.1),
    color: "#ff9148",
    intensity: 8,
    distance: 6,
    decay: 1.5,
    flicker: "bulb",
  });
  k.decal(4.6, 3.8, 5.75, 0.011, 0.9, toon("#ffffff", { map: rugTexture(4.6, 3.8, "navy") }));
  k.push(4.1, 0, 1.0, Math.PI / 2);
  settee(k);
  k.pop();
  k.push(6.3, 0, 1.0);
  lowTable(k, 1.5, 2.2);
  k.pop();
  const tableTop = 0.72;
  if (koda) {
    k.push(6.3, tableTop, 0.45);
    adventWreath(k);
    k.pop();
    k.push(6.3, tableTop, 1.55, Math.PI / 2);
    festiveTray(k);
    k.pop();
    k.push(13.9, 0, 1.9);
    firJug(k);
    k.pop();
    lights.push({
      kind: "point",
      pos: new THREE.Vector3(6.4, 1.9, 0.6),
      color: "#ffb45a",
      intensity: 8,
      distance: 7,
      decay: 1.5,
      flicker: "bulb",
    });
  } else {
    // work spread out where a client would sit
    k.prop("openBook", 6.2, tableTop, 0.5, 0.3);
    k.push(6.35, tableTop, 1.5, -0.2);
    P.paperStack(k, 5);
    k.pop();
    k.push(13.9, 0, 1.9, -0.4);
    archiveBoxes(k);
    k.pop();
    lights.push({
      kind: "point",
      pos: new THREE.Vector3(6.2, 2.2, 1.0),
      color: "#ffcf8a",
      intensity: 4,
      distance: 6,
      decay: 1.5,
    });
  }
  k.push(10.9, 0, 2.5);
  credenza(k, 3.6);
  k.pop();
  k.prop("globe", 9.6, 1.05, 2.5, 0.4, { scale: 0.6 });
  k.prop("bookStack", 12.2, 1.05, 2.5, -0.3);

  // and the outer room's own corner for waiting
  k.push(-10.0, 0, 0.6, Math.PI / 2 - 0.3);
  P.armchair(k);
  k.pop();
  k.push(-7.0, 0, 1.0, -Math.PI / 2 + 0.3);
  P.armchair(k);
  k.pop();
  k.push(-8.5, 0, 1.0);
  lowTable(k, 1.2, 1.2);
  k.pop();
  if (koda) {
    k.push(-8.5, 0.72, 1.0);
    adventWreath(k);
    k.pop();
    lights.push({
      kind: "point",
      pos: new THREE.Vector3(-8.5, 1.9, 1.0),
      color: "#ffb45a",
      intensity: 6,
      distance: 6,
      decay: 1.5,
      flicker: "bulb",
    });
  } else {
    k.prop("openBook", -8.5, 0.72, 1.0, -0.2);
  }

  k.spot("exit", -3.5, 1.6, 1.2);

  const group = k.build();
  group.add(cat.group, ...snow.flatMap((s) => s.meshes));
  if (koda) {
    lights.push({
      kind: "point",
      pos: new THREE.Vector3(9.8, 2.45, -4.8),
      color: "#ffc27a",
      intensity: 3,
      distance: 4,
      decay: 1.6,
      flicker: "bulb",
    });
  }

  return {
    group,
    animate: (t) => {
      cat.animate(t);
      for (const s of snow) s.animate(t);
    },
    colliders: k.colliders,
    spots: k.spots,
    lights,
    windows,
    spawns: { default: { x: 10.2, z: -0.4, yaw: Math.PI } },
    ambience: "office",
    fill: koda
      ? { sky: "#7a719c", ground: "#4e2c26", intensity: 4.4 }
      : { sky: "#6b76a8", ground: "#3a2730", intensity: 4.1 },
    occluders: [{ pos: new THREE.Vector3(11.35, 10, -12.35), size: new THREE.Vector3(17.5, 10.8, 0.7) }],
    dust: [
      { min: new THREE.Vector3(9.2, 0.4, -11.6), max: new THREE.Vector3(12.8, 3.6, -5.1), count: 36, color: C.blue3 },
    ],
    smoke: [smoke],
    heightAt: (x, z) => {
      if (x > STAIR.x0 - 0.3 && x < STAIR.x1 + 0.3 && z > STAIR.z0) {
        return -Math.min(1, (z - STAIR.z0) / STAIR.run) * STAIR.drop;
      }
      return 0;
    },
    cameraBounds: { minX: -15, maxX: 12, minZ: -6.6, maxZ: -3.2 },
  };
};
