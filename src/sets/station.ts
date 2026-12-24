/**
 * The county police headquarters, Pécs, April 2006: an interrogation room with
 * a one-way mirror and the detectives' office. Variant "party": the autumn
 * afternoon of the verdict, with champagne. OWNER: lane C2.
 *
 * Interrogation room x [-12, -3], z [-8, 3] — office x [-3, 12], z [-10, 3].
 */
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { paperTexture, rugTexture } from "../engine/textures";
import { extra } from "./court-people";
import * as CT from "./court-textures";
import * as P from "./props";
import { shell, T } from "./shell";
import { plateTexture, signPlate } from "./signs";
import * as X from "./station-textures";

const FRONT = 3;
const tex = (map: THREE.Texture) => toon("#ffffff", { map });

export const buildStation: SetBuilder = (variant) => {
  const party = variant === "party";
  const k = new Kit();
  const { mats, wall, cap, backWall, partition, floor, frontRail } = shell(k);
  const office = tex(X.stationWall("office"));
  const room = tex(X.stationWall("room"));
  const paper = tex(paperTexture(12));
  const smoke = new THREE.Vector3();
  const sheet = (x: number, y: number, z: number, turn: number, w = 0.36, d = 0.46) =>
    k.decal(w, d, x, y, z, paper, { rot: [0, 0, turn] });
  const mug = (x: number, y: number, z: number, color: string) => {
    k.cyl(0.11, 0.1, 0.24, x, y, z, toon(color), 8);
    k.cyl(0.08, 0.08, 0.02, x, y + 0.23, z, toon(C.wood0), 8);
    k.box(0.05, 0.14, 0.04, x + 0.13, y + 0.05, z, toon(color));
  };
  const folder = (x: number, y: number, z: number, color: string, turn = 0) =>
    k.box(0.62, 0.07, 0.8, x, y, z, toon(color), { rot: [0, turn, 0] });

  floor(-12 - T, -3, -8 - T, FRONT, tex(X.linoleum("room")), 2);
  floor(-3, 12 + T, -10 - T, FRONT, tex(X.linoleum("office")), 2);
  backWall(-12 - T, -3, -8, room);
  backWall(-3, 12 + T, -10, office, { a: 2.4, b: 6.0, y0: 1.7, y1: 4.0 });
  wall(-12 - T, -12, -8, FRONT, room);
  cap(-12 - T, -12, -8, FRONT);
  wall(12, 12 + T, -10, FRONT, office);
  cap(12, 12 + T, -10, FRONT);
  partition(-3, -10 - T, FRONT, room, office, { a: -0.6, b: 2.2, h: 3.4 });
  k.collide(-3, -9.4, T, 2.8);
  frontRail(-12, 12, FRONT);
  // the padded door of the interrogation room, swung open against the partition
  k.box(0.16, 3.3, 2.6, -2.5, 0, -2.1, toon(C.wood2));
  k.box(0.06, 2.6, 2.0, -2.4, 0.4, -2.1, toon(C.red1));
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 4; j++)
      k.box(0.05, 0.07, 0.07, -2.36, 0.8 + i * 0.8, -2.85 + j * 0.5, toon(C.brass1), { cast: false });
  k.collide(-2.5, -2.1, 0.25, 2.6);

  // ======================================================================
  // Interrogation room
  // ======================================================================
  {
    // the table: a steel frame under a scarred top
    const tx = -7.6;
    const tz = -3.2;
    k.box(3.4, 0.14, 1.8, tx, 1.36, tz, toon(C.wood4));
    k.box(3.3, 0.14, 1.7, tx, 1.22, tz, toon(C.grey0));
    for (const sx of [-1.55, 1.55])
      for (const sz of [-0.75, 0.75]) k.box(0.12, 1.24, 0.12, tx + sx, 0, tz + sz, toon(C.grey1));
    k.collide(tx, tz, 3.4, 1.8);
    k.prop("woodChair", tx, 0, tz - 1.4);
    k.prop("woodChair", tx + 0.5, 0, tz + 2.0, Math.PI - 0.35);
    // the lamp: enamel shade tipped toward the man opposite
    k.cyl(0.24, 0.3, 0.07, tx + 1.3, 1.5, tz + 0.35, toon(C.ink3), 10);
    k.box(0.07, 0.8, 0.07, tx + 1.3, 1.55, tz + 0.35, toon(C.ink4), { rot: [0, 0, 0.12] });
    k.box(0.5, 0.06, 0.06, tx + 1.06, 2.33, tz + 0.3, toon(C.ink4), { rot: [0, 0.2, 0.15] });
    k.cyl(0.16, 0.36, 0.3, tx + 0.78, 2.08, tz + 0.24, toon(C.green3, { side: THREE.DoubleSide }), 10, {
      rot: [-0.25, 0, -0.45],
    });
    k.sphere(0.11, tx + 0.74, 2.1, tz + 0.22, glow(C.light, 2.6), { cast: false });
    k.light({
      kind: "point",
      pos: [tx + 0.5, 2.55, tz + 0.55],
      color: "#ffd08a",
      intensity: 17,
      distance: 10,
      decay: 1.6,
      shadow: true,
      flicker: "bulb",
    });
    // dictaphone with two spools, a glass of water, the statement form
    k.box(0.7, 0.18, 0.46, tx - 1.1, 1.5, tz + 0.2, toon(C.grey1), { rot: [0, 0.2, 0] });
    for (const s of [-0.17, 0.17]) k.cyl(0.12, 0.12, 0.05, tx - 1.1 + s, 1.68, tz + 0.2 - s * 0.2, toon(C.ink2), 10);
    k.box(0.06, 0.03, 0.06, tx - 0.82, 1.69, tz + 0.32, glow(C.red5, 2), { cast: false });
    k.cyl(0.09, 0.08, 0.26, tx - 0.3, 1.5, tz - 0.45, toon(C.blue4), 8);
    sheet(tx + 0.25, 1.505, tz + 0.25, 0.1);
    sheet(tx - 0.2, 1.51, tz + 0.3, -0.2);
    k.box(0.34, 0.03, 0.04, tx + 0.05, 1.52, tz + 0.55, toon(C.blue2), { rot: [0, 0.4, 0] });
    k.spot("table", tx, 1.7, tz, { reach: 3.0 });
    k.spot("barath", tx, 0, tz - 1.4, { face: 0 });
    k.spot("recorder", tx - 1.1, 1.9, tz + 0.2, { reach: 2.4 });

    // the one-way mirror
    k.box(3.8, 1.75, 0.1, -9.3, 1.55, -7.98, toon(C.grey1));
    k.panel(3.5, 1.5, -9.3, 2.42, -7.91, tex(X.mirrorGlass()));
    k.spot("mirror", -9.3, 2.4, -7.6, { reach: 3.0 });
    // radiator under the mirror, a clock, a bare notice
    k.push(-9.3, 0, -7.6);
    P.radiator(k, 2.4);
    k.pop();
    k.push(-5.4, 3.5, -8);
    P.wallClock(k);
    k.pop();
    k.box(1.1, 1.4, 0.03, -5.4, 1.5, -7.98, toon(C.grey5));
    for (let i = 0; i < 7; i++) k.box(0.8, 0.04, 0.01, -5.4, 1.7 + i * 0.15, -7.95, toon(C.grey2), { cast: false });
    // a steel cabinet in the corner, a coat on a hook
    k.box(1.2, 2.2, 0.8, -11.3, 0, -7.4, toon(C.grey1));
    k.box(0.04, 1.9, 0.04, -11.3, 0.15, -6.98, toon(C.ink2));
    for (const s of [-0.16, 0.16]) k.box(0.06, 0.2, 0.06, -11.3 + s, 1.3, -6.96, toon(C.grey3));
    folder(-11.3, 2.2, -7.4, C.wood6, 0.3);
    k.collide(-11.3, -7.4, 1.2, 0.8);
    // Baráth's jacket on a peg, and a waste basket with paper cups
    k.box(0.1, 0.1, 0.2, -11.92, 2.9, -2.4, toon(C.brass1));
    k.box(0.2, 1.5, 0.7, -11.86, 1.4, -2.4, toon(C.wood3), { rot: [0.04, 0, 0] });
    k.box(0.22, 0.3, 0.36, -11.82, 2.55, -2.4, toon(C.wood2));
    k.cyl(0.3, 0.24, 0.6, -11.3, 0, 0.6, toon(C.grey1), 8);
    for (const [dx, dz] of [
      [-0.08, 0],
      [0.12, 0.08],
    ])
      k.cyl(0.07, 0.05, 0.14, -11.3 + dx, 0.6, 0.6 + dz, toon(C.grey5), 6);
    // a bench for whoever has to wait with him
    k.push(-11.35, 0, 0.9, Math.PI / 2);
    P.bench(k, 1.8);
    k.pop();
    k.light({ kind: "point", pos: [-9.3, 3.4, -6.8], color: "#6585ad", intensity: 4, distance: 8, decay: 1.4 });
  }

  // ======================================================================
  // Detectives' office
  // ======================================================================
  {
    // window: frame, mullions, sill; the slatted daylight comes from the light below
    const zw = -10;
    k.box(3.9, 0.16, 0.5, 4.2, 1.56, zw + 0.1, mats.trimLt);
    k.box(3.8, 0.14, 0.14, 4.2, 3.98, zw + 0.04, mats.trim);
    for (const x of [2.34, 4.2, 6.06]) k.box(0.12, 2.35, 0.12, x, 1.68, zw - 0.02, mats.trim);
    k.box(3.6, 0.08, 0.08, 4.2, 2.85, zw - 0.05, mats.trim);
    k.box(3.8, 0.24, 0.2, 4.2, 3.75, zw + 0.14, toon(C.grey3));
    for (let i = 0; i < 3; i++) k.box(3.8, 0.02, 0.21, 4.2, 3.78 + i * 0.07, zw + 0.15, toon(C.grey1), { cast: false });
    // April morning over the rooftops; the same view goes brown by the verdict
    k.panel(3.8, 3.2, 4.2, 2.75, zw - 0.3, CT.daylight(CT.mecsekDay(party ? 3 : 2, 62, !party)));
    k.spot("window", 4.2, 2.6, -9.4, { reach: 3.0 });
    k.push(4.2, 0, -9.62);
    P.radiator(k, 3.0);
    k.pop();
    // things on the sill
    k.cyl(0.16, 0.12, 0.26, 2.9, 1.72, zw + 0.15, toon(C.red3), 8);
    k.sphere(0.24, 2.9, 2.1, zw + 0.15, toon(C.green3), { squash: [1.2, 0.8, 1] });
    folder(5.5, 1.72, zw + 0.12, C.wood6, 1.4);

    // the pinboard with this morning's photographs
    k.push(-0.6, 1.75, -9.97);
    P.framed(k, X.caseBoard(), 3.5, 2.125);
    k.pop();
    // toward its left edge: the duty officer stands under the middle and would take the prompt
    k.spot("board", -2.1, 3.0, -9.0, { reach: 3.7 });

    // the city map, right of the window
    k.push(7.7, 1.9, -9.97);
    P.framed(k, X.cityMap(), 3.0, 2.125);
    k.pop();
    k.spot("map", 7.7, 3.0, -9.5, { reach: 3.2 });
    for (const x of [7.0, 8.35]) {
      k.prop("filingCabinet", x, 0, -9.35, 0, { collide: true });
      for (let i = 0; i < 3; i++) folder(x + (i % 2) * 0.1, 2.7 + i * 0.07, -9.35, i % 2 ? C.wood6 : C.wood7, i * 0.3);
    }

    // the chief's door, with its frosted light behind the glass
    k.push(10.5, 0, -9.92);
    P.door(k);
    k.pop();
    // a brass plate on the lintel
    k.box(0.9, 0.22, 0.04, 10.5, 3.82, -9.96, toon(C.brass2));
    k.light({ kind: "point", pos: [10.5, 2.9, -9.2], color: "#ffc27a", intensity: 4.5, distance: 5, decay: 1.5 });
    k.spot("chief", 10.3, 0, -8.5, { face: -0.35, reach: 3.0 });

    // the duty officer's desk under the board
    k.prop("officeDesk", -0.1, 0, -7.4, 0, { collide: true });
    k.prop("woodChair", -0.1, 0, -8.9);
    k.prop("typewriter", -0.4, 1.55, -7.3, Math.PI);
    k.prop("computerCRT", 1.1, 1.55, -7.55, Math.PI + 0.5);
    k.prop("rotaryPhone", -1.5, 1.55, -7.1, 0.4);
    k.push(-1.6, 1.55, -7.9);
    P.inbox(k);
    k.pop();
    mug(0.55, 1.55, -6.95, C.grey5);
    sheet(0.3, 1.56, -7.0, 0.3);
    k.spot("policeman", -0.1, 0, -8.9, { face: 0, reach: 3.4 });

    // the detective's own desk
    const dx = 3.0;
    const dz = -3.4;
    k.decal(6.4, 4.4, dx, 0.012, dz + 0.2, tex(rugTexture(6.4, 4.4, "navy")));
    k.prop("officeDesk", dx, 0, dz, 0, { collide: true });
    k.push(dx, 0, dz - 1.65);
    P.swivelChair(k);
    k.pop();
    k.push(dx - 1.55, 1.55, dz - 0.35, 0.35);
    const lamp = P.bankerLamp(k);
    const lampAt = k.here(lamp.x, lamp.y, lamp.z);
    k.pop();
    k.lights.push({
      kind: "point",
      pos: lampAt,
      color: "#ffd59a",
      intensity: 11,
      distance: 9,
      decay: 1.6,
      flicker: "bulb",
    });
    k.prop("deskPhone", dx + 1.4, 1.55, dz - 0.3, -0.3);
    k.push(dx - 1.55, 1.55, dz + 0.55);
    const tip = P.ashtray(k);
    smoke.copy(k.here(tip.x, tip.y, tip.z));
    k.pop();
    folder(dx + 0.1, 1.55, dz + 0.15, C.wood7, 0.1);
    folder(dx + 0.14, 1.62, dz + 0.12, C.wood6, -0.08);
    sheet(dx + 0.7, 1.56, dz + 0.3, 0.4);
    sheet(dx - 0.6, 1.56, dz + 0.4, -0.3);
    if (party) {
      // the champagne, its foil and four glasses
      k.prop("bottle", dx - 0.1, 1.69, dz - 0.35);
      k.cyl(0.09, 0.1, 0.14, dx - 0.1, 2.25, dz - 0.35, toon(C.brass3), 8);
      for (const [gx, gz] of [
        [0.45, 0.25],
        [0.95, -0.4],
        [-0.7, 0.05],
        [1.7, 0.45],
      ]) {
        k.cyl(0.08, 0.03, 0.22, dx + gx, 1.69, dz + gz, toon(C.blue5), 8);
        k.cyl(0.015, 0.015, 0.14, dx + gx, 1.55, dz + gz, toon(C.blue4), 4);
        k.cyl(0.07, 0.07, 0.08, dx + gx, 1.82, dz + gz, toon(C.brass3, { emissive: C.brass1 }), 8);
      }
      k.box(0.16, 0.03, 0.12, dx + 0.2, 1.56, dz + 0.55, toon(C.brass2));
    } else {
      mug(dx + 0.85, 1.55, dz - 0.1, C.red3);
      mug(dx - 0.9, 1.55, dz + 0.55, C.grey5);
    }
    k.spot("desk", dx - 0.4, 1.9, dz, { reach: 3.0 });
    k.spot("phone", dx + 1.4, 1.9, dz - 0.3, { reach: 2.6 });

    // the table of things taken from the shop
    const ex = 8.4;
    const ez = -5.0;
    k.box(3.6, 0.14, 1.9, ex, 1.3, ez, toon(C.wood4));
    k.box(3.4, 0.16, 1.7, ex, 1.14, ez, toon(C.wood2));
    for (const sx of [-1.65, 1.65])
      for (const sz of [-0.8, 0.8]) k.box(0.16, 1.14, 0.16, ex + sx, 0, ez + sz, toon(C.wood2));
    k.collide(ex, ez, 3.6, 1.9);
    k.prop("crate", ex - 1.2, 1.44, ez - 0.4, 0.2, { scale: 0.7 });
    k.panel(0.8, 0.22, ex - 1.15, 1.75, ez - 0.02, tex(X.boxLabel("2006/114")));
    k.prop("ledger", ex - 0.2, 1.44, ez + 0.3, -0.2);
    k.prop("openBook", ex + 0.75, 1.44, ez - 0.35, 0.25);
    k.prop("bookStack", ex + 1.35, 1.44, ez + 0.35, 0.5);
    k.prop("bookRow", ex + 0.1, 1.44, ez - 0.6);
    for (const [bx, bz] of [
      [-1.3, 0.5],
      [0.55, 0.45],
    ]) {
      k.box(0.55, 0.12, 0.42, ex + bx, 1.44, ez + bz, toon(C.grey5), { rot: [0, 0.2, 0] });
      k.box(0.18, 0.02, 0.12, ex + bx + 0.08, 1.56, ez + bz, toon(C.red4), { cast: false });
    }
    k.prop("crate", ex - 0.8, 0, ez - 0.1, 0.4, { scale: 0.8 });
    k.prop("crate", ex + 0.7, 0, ez + 0.1, -0.2, { scale: 0.7 });
    k.spot("seized", ex, 1.9, ez, { reach: 3.0 });
    k.light({ kind: "point", pos: [ex, 3.3, ez + 0.3], color: "#ffcf8a", intensity: 5, distance: 6, decay: 1.5 });

    // the cabinet with the shop's papers, beside the board
    k.box(1.3, 1.7, 0.9, -2.0, 0, -5.0, toon(C.grey2));
    for (let i = 0; i < 3; i++) {
      k.box(1.1, 0.44, 0.05, -2.0, 0.14 + i * 0.52, -4.54, toon(C.grey3));
      k.box(0.34, 0.06, 0.05, -2.0, 0.42 + i * 0.52, -4.5, toon(C.brass2));
    }
    folder(-2.05, 1.7, -5.0, C.wood6, 0.2);
    sheet(-1.85, 1.78, -4.9, -0.3);
    k.collide(-2.0, -5.0, 1.3, 0.9);
    k.spot("papers", -2.0, 2.0, -4.7, { reach: 2.8 });

    // coffee corner: a two-ring stove, the espresso pot, sugar tin
    k.box(1.2, 1.3, 0.9, -2.0, 0, -7.5, toon(C.wood3));
    k.box(1.3, 0.08, 1.0, -2.0, 1.3, -7.5, toon(C.grey4));
    k.cyl(0.18, 0.2, 0.06, -2.2, 1.38, -7.4, toon(C.ink2), 10);
    k.cyl(0.13, 0.17, 0.36, -2.2, 1.44, -7.4, toon(C.grey3), 8);
    k.cyl(0.14, 0.12, 0.2, -2.2, 1.8, -7.4, toon(C.grey4), 8);
    k.cyl(0.13, 0.13, 0.28, -1.7, 1.38, -7.6, toon(C.red3), 8);
    mug(-1.65, 1.38, -7.2, C.blue3);
    k.collide(-2.0, -7.5, 1.2, 0.9);
    k.spot("kettle", -2.0, 1.9, -7.3, { reach: 2.6 });

    // wall clock and the calendar, on the chief's side
    k.push(9.35, 3.6, -9.97);
    P.wallClock(k);
    k.pop();
    k.box(0.06, 2.1, 1.7, 11.97, 1.7, -6.0, toon(C.ink1));
    k.add(new THREE.PlaneGeometry(1.6, 1.95), 11.93, 2.75, -6.0, tex(X.calendar(party ? "NOV" : "ÁPR", 21)), {
      rot: [0, -Math.PI / 2, 0],
      cast: false,
    });
    // the side wall is seen edge-on, so the month also stands out from it
    k.push(11.45, 3.75, -5.9);
    signPlate(k, plateTexture(party ? "NOV" : "ÁPR", C.grey6, C.blue1));
    k.pop();
    k.spot("calendar", 11.5, 2.8, -6.0, { reach: 2.6 });

    // the witnesses' bench along the right wall
    k.push(11.3, 0, -0.8, -Math.PI / 2);
    P.bench(k, 4.4);
    k.pop();
    k.spot("neighbor", 11.15, 0, -2.0, { face: -Math.PI / 2, reach: 3.0 });
    k.spot("cleaner", 11.15, 0, 0.3, { face: -Math.PI / 2, reach: 3.0 });
    k.box(0.5, 0.45, 0.4, 11.0, 0.98, -0.85, toon(C.red2));
    k.push(11.3, 0, 2.3);
    P.umbrellaStand(k);
    k.pop();
    k.push(11.45, 0, -7.0);
    P.waterCooler(k);
    k.pop();
    k.prop("coatStand", 6.0, 0, -9.35, 0, { collide: true });

    // where the public waits its turn: a table of old magazines and two chairs
    k.push(6.9, 0, 0.45, 0.06);
    P.magazineTable(k);
    k.pop();
    k.prop("woodChair", 5.4, 0, 0.55, Math.PI / 2 + 0.15, { collide: true });
    k.prop("woodChair", 8.5, 0, 0.3, -Math.PI / 2 - 0.3, { collide: true });
    mug(7.4, 0.88, 0.3, C.grey5);
    // a waste basket that has missed a few
    k.cyl(0.32, 0.25, 0.65, dx - 2.4, 0, dz + 0.3, toon(C.grey1), 9);
    for (const [px, pz] of [
      [0.5, 0.4],
      [0.3, -0.45],
      [0.02, 0.0],
    ])
      k.sphere(0.09, dx - 2.4 + px, pz ? 0.08 : 0.66, dz + 0.3 + pz, toon(C.grey5));
    k.collide(dx - 2.4, dz + 0.3, 0.65, 0.65);

    // front of house: the low gate to the stairs
    for (const x of [-1.9, 0.4]) {
      k.box(0.18, 1.5, 0.18, x, 0, 2.6, toon(C.wood2));
      k.sphere(0.12, x, 1.56, 2.6, toon(C.brass2));
    }
    k.box(1.0, 0.1, 0.1, -1.4, 1.25, 2.6, toon(C.wood4));
    k.decal(2.0, 1.4, -0.75, 0.014, 2.0, toon(C.ink3));
    // the exit sign stands in the unlit front of the room, so it carries its own light
    k.push(0.4, 1.35, 2.62);
    signPlate(k, plateTexture("KIJÁRAT", C.grey6, C.green2, C.grey5), { lit: true });
    k.pop();
    k.spot("exit", -0.75, 1.6, 2.0, { reach: 2.4 });
    // a potted rubber plant and stacked files where the corner would be empty
    k.push(5.9, 0, 1.9);
    P.pottedPlant(k, 2);
    k.pop();
    for (let i = 0; i < 6; i++) folder(7.4, i * 0.09, 1.9, i % 2 ? C.wood6 : C.grey4, i * 0.21);
    for (let i = 0; i < 4; i++) folder(8.15, i * 0.09, 2.1, i % 2 ? C.wood7 : C.wood5, -i * 0.18);
    k.push(-2.2, 0, 2.2);
    P.pottedPlant(k, 5);
    k.pop();
  }

  if (party) celebration(k);

  // ---------------------------------------------------------------- daylight
  const winC = new THREE.Vector3(4.2, 2.85, -10);
  const dir = new THREE.Vector3(-0.42, -Math.sin(0.46), Math.cos(0.46)).normalize();
  k.lights.push({
    kind: "spot",
    pos: winC.clone().addScaledVector(dir, -24),
    target: winC.clone().addScaledVector(dir, 8),
    color: party ? "#e6c08a" : "#9fbde0",
    intensity: party ? 9 : 16,
    distance: 0,
    decay: 0,
    angle: 0.15,
    shadow: true,
    cookie: "blinds",
  });
  k.light({ kind: "point", pos: [4.2, 3.6, -8.8], color: "#6585ad", intensity: 5, distance: 9, decay: 1.4 });
  k.light({ kind: "point", pos: [10.2, 3.6, 0], color: "#ffc27a", intensity: 6, distance: 8, decay: 1.6 });
  k.light({ kind: "point", pos: [1.0, 4.4, -1.2], color: "#ffcf8a", intensity: 6, distance: 10, decay: 1.4 });
  k.light({ kind: "point", pos: [6.0, 4.4, -6.5], color: "#c9b48f", intensity: 4, distance: 8, decay: 1.4 });
  k.light({ kind: "point", pos: [-8.6, 4.2, -0.4], color: "#95b3cf", intensity: 6, distance: 9, decay: 1.4 });
  // the floor between the desks, so nobody stands in the dark
  k.light({ kind: "point", pos: [4.5, 4.2, 0.2], color: "#e8d2ae", intensity: 6, distance: 8, decay: 1.4 });
  if (party)
    for (const x of [0.2, 6.6])
      k.light({ kind: "point", pos: [x, 3.8, -3.6], color: "#ffc27a", intensity: 9, distance: 8, decay: 1.4 });

  return {
    group: k.build(),
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    spawns: { default: { x: party ? 0.5 : 2.5, z: party ? -0.2 : -0.4, yaw: Math.PI } },
    cameraBounds: { minX: -4.6, maxX: 4.6, minZ: -6.4, maxZ: -3.4 },
    ambience: "station",
    fill: { sky: "#7a86b4", ground: "#403038", intensity: 4.4 },
    occluders: [{ pos: new THREE.Vector3(4.5, 10, -10.35), size: new THREE.Vector3(16, 10.8, 0.7) }],
    dust: [{ min: new THREE.Vector3(1.0, 0.5, -9), max: new THREE.Vector3(6, 3.5, -4), count: 26, color: C.blue3 }],
    smoke: [smoke],
  };
};

/** The verdict afternoon: a banner, paper bunting, a cake and colleagues. */
function celebration(k: Kit) {
  const colours = [C.red4, C.brass3, C.green4, C.blue4];
  // two swags of bunting across the back of the office
  for (const [x0, x1] of [
    [-2.6, 2.2],
    [6.2, 11.6],
  ]) {
    const n = Math.round((x1 - x0) / 0.42);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const y = 4.35 - Math.sin(t * Math.PI) * 0.45;
      const x = x0 + (x1 - x0) * t;
      k.box(0.44, 0.05, 0.05, x, y, -9.62, toon(C.grey5), { cast: false });
      k.cyl(0.19, 0.01, 0.48, x, y - 0.46, -9.6, toon(colours[i % colours.length]), 3, { cast: false });
    }
  }
  k.push(4.2, 3.35, -9.55);
  signPlate(k, plateTexture("GRATULÁLUNK!", C.red3, C.grey6, C.red2));
  k.pop();
  // a cake on the evidence table, where the books were shoved aside
  k.cyl(0.52, 0.52, 0.06, 7.4, 1.45, -4.45, toon(C.grey4), 12);
  k.cyl(0.42, 0.42, 0.26, 7.4, 1.51, -4.45, toon(C.wood6), 12);
  k.cyl(0.43, 0.43, 0.08, 7.4, 1.77, -4.45, toon(C.grey6), 12);
  for (let i = 0; i < 6; i++)
    k.sphere(0.06, 7.4 + Math.sin(i) * 0.26, 1.89, -4.45 + Math.cos(i) * 0.26, toon(C.red4), { cast: false });
  // colleagues who came in for a glass
  const guest = (who: Parameters<typeof extra>[1]["who"], x: number, z: number, yaw: number, head = 0) => {
    extra(k, { who, x, z, yaw, head, pose: "stand" });
    k.collide(x, z, 0.8, 0.8);
  };
  guest("sergeant", 0.6, -3.5, 1.2, -0.2);
  guest("coroner", 5.6, -4.7, -0.7, 0.2);
  guest("caretaker", 6.3, -2.4, -1.9);
}
