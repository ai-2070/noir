/**
 * ch11: the shop laid out on the courtroom floor, after the photographs of 2006.
 * OWNER: lane C2.
 *
 * The plan is the shop's own (shop.ts), pulled together to fit: seen from the
 * camera the street door is in the far wall left of the dividing bookcase, the
 * yard door in the same wall right of it, the counter is on the left, the ladder
 * leans at the bookcase and the body lies from its foot toward the far wall. From
 * the ladder's top the street door is in plain sight and the yard door is behind
 * the shelves; tools/tour.ts --measure streetDoor,courtyardDoor checks it.
 */
import * as THREE from "three";
import type { ViewDef } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { propMeshes } from "../engine/models";
import { C } from "../engine/palette";
import { rng } from "../engine/textures";
import { oak } from "./court-parts";
import { chalkMan } from "./court-textures";
import { plateTexture, signPlate } from "./signs";

/** Where the shop's far wall is taped, and the bookcase that leaves it. */
const WALL = -2.75;
const DIV = { x: 2.1, angle: 0.38, len: 4.4 };
const LADDER_S = 3.1;
const DOOR_X = -2.9;
const YARD_X = 5.35;

/** Point in the bookcase's frame: `off` sideways (negative = shop side), `s` along it. */
function onDivider(off: number, y: number, s: number) {
  const sin = Math.sin(DIV.angle);
  const cos = Math.cos(DIV.angle);
  return new THREE.Vector3(DIV.x + off * cos + s * sin, y, WALL - off * sin + s * cos);
}

export function ladderView(): ViewDef {
  const eye = onDivider(-1.75, 4.5, LADDER_S);
  const yaw = THREE.MathUtils.degToRad(-32);
  const pitch = THREE.MathUtils.degToRad(-27);
  const to = new THREE.Vector3(
    Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    -Math.cos(yaw) * Math.cos(pitch),
  ).multiplyScalar(6);
  return { pos: eye, target: eye.clone().add(to), fov: 56 };
}

export function reconstruction(k: Kit) {
  const chalk = toon(C.grey6);
  const line = (x0: number, z0: number, x1: number, z1: number) =>
    k.decal(Math.hypot(x1 - x0, z1 - z0), 0.09, (x0 + x1) / 2, 0.02, (z0 + z1) / 2, chalk, {
      rot: [0, 0, -Math.atan2(z1 - z0, x1 - x0)],
    });
  // the walls in chalk, broken where the doors are; the front is left open
  line(-7.7, WALL, DOOR_X - 1.1, WALL);
  line(DOOR_X + 1.1, WALL, YARD_X - 1.0, WALL);
  line(YARD_X + 1.0, WALL, 7.0, WALL);
  line(-7.7, WALL, -7.7, 2.6);
  line(7.0, WALL, 7.0, 0.4);
  // which way the street door swings, and the line it was wrongly given first
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * (Math.PI / 2);
    const b = ((i + 1) / 5) * (Math.PI / 2);
    line(DOOR_X + 1 - 2 * Math.cos(a), WALL + 2 * Math.sin(a), DOOR_X + 1 - 2 * Math.cos(b), WALL + 2 * Math.sin(b));
  }

  // ------------------------------------------------ the dividing bookcase
  const wood = oak.dark();
  const edge = toon(C.wood4);
  const H = 4.5;
  k.push(DIV.x, 0, WALL, DIV.angle);
  k.box(0.1, H, DIV.len, 0, 0, DIV.len / 2, toon(C.wood1));
  const r = rng(71);
  const rows = [0.12, 0.98, 1.84, 2.7, 3.56];
  for (const side of [-1, 1]) {
    for (const y of rows) k.box(0.5, 0.08, DIV.len, side * 0.29, y, DIV.len / 2, edge);
    k.box(0.5, 0.08, DIV.len, side * 0.29, H - 0.08, DIV.len / 2, edge);
    for (const s of [0.05, DIV.len / 2, DIV.len - 0.05])
      k.box(0.52, H, 0.1, side * 0.29, 0, s, wood, { worldUV: [2, 2] });
    // cardboard boxes as high as the books were, one place left empty at the top
    for (const [i, y] of rows.entries()) {
      let s = 0.12;
      while (s < DIV.len - 0.4) {
        const w = 0.42 + r() * 0.3;
        const mid = s + w / 2;
        const gap = side < 0 && i === 4 && Math.abs(mid - (LADDER_S + 0.05)) < 0.42;
        const post = Math.abs(mid - DIV.len / 2) < w / 2 + 0.05;
        if (!gap && !post) {
          const h = 0.52 + r() * 0.16;
          k.box(0.4, h, w - 0.04, side * 0.3, y + 0.08, mid, toon(r() < 0.6 ? C.wood5 : r() < 0.6 ? C.wood4 : C.wood6));
          if (r() < 0.3) k.box(0.01, 0.16, 0.22, side * 0.505, y + 0.26, mid, toon(C.grey5), { cast: false });
        }
        s += w;
      }
    }
  }
  k.box(1.1, H, 0.1, 0, 0, DIV.len + 0.05, wood, { worldUV: [2, 2] });
  for (let s = 0.3; s < DIV.len; s += 0.55) k.collide(0, Math.min(s, DIV.len - 0.2), 1.0, 0.6);
  k.pop();

  // ------------------------------------------------------------- the ladder
  const foot = onDivider(-1.15, 0, LADDER_S);
  k.push(foot.x, 0, foot.z, DIV.angle - Math.PI / 2);
  // a step paler than the prop, so it stands off the boxes at a glance
  for (const m of propMeshes("ladder") ?? []) {
    const step = `#${(m.material as THREE.MeshToonMaterial).color.getHexString()}` === C.wood7;
    k.add(m.geometry.clone(), 0, 0, 0, toon(step ? C.skin1 : C.wood7, { emissive: C.wood1 }));
  }
  k.pop();
  k.collide(foot.x, foot.z, 1.4, 1.3);
  // the four feet, measured off the marks in the dust
  for (const [off, along] of [
    [-1.85, -0.6],
    [-1.85, 0.6],
    [-0.75, -0.6],
    [-0.75, 0.6],
  ]) {
    const p = onDivider(off!, 0, LADDER_S + along!);
    k.decal(0.26, 0.26, p.x, 0.022, p.z, toon(C.brass3), { rot: [0, 0, DIV.angle] });
  }
  k.spot("ladder", foot.x, 1.4, foot.z, { reach: 2.8 });
  const rung = onDivider(-1.8, 1.23, LADDER_S);
  k.spot("ladder_rung", rung.x, rung.y, rung.z, { face: DIV.angle + Math.PI / 2 });
  const shelf = onDivider(-1.35, 2.4, 1.05);
  k.spot("shelf", shelf.x, shelf.y, shelf.z, { face: 1.1, reach: 2.4 });
  // she speaks from where every witness speaks, turned to the bench
  k.spot("marta", 0, 0, -3.85, { face: 2.5, reach: 2.8 });

  // ------------------------------------------------------------- the counter
  k.prop("shopCounter", -5.5, 0, 0.9, 0, { collide: true });
  k.prop("ledger", -4.5, 1.6, 1.0, 0.2);
  k.prop("bookStack", -6.5, 1.6, 0.8, 0.4);

  // ----------------------------------- the body, the lamp, the numbered tents
  k.add(
    new THREE.PlaneGeometry(30 / 14, 52 / 14),
    0.35,
    0.024,
    -0.85,
    new THREE.MeshBasicMaterial({ map: chalkMan(), alphaTest: 0.5, color: new THREE.Color(0.62, 0.6, 0.58) }),
    { rot: [-Math.PI / 2, 0, 0.62], cast: false },
  );
  k.push(-1.55, 0, 0.55, 2.3);
  k.cyl(0.24, 0.28, 0.08, 0, 0.24, 0, toon(C.brass1), 10, { rot: [0, 0, Math.PI / 2] });
  k.cyl(0.035, 0.035, 0.8, 0.44, -0.12, 0, toon(C.brass2), 6, { rot: [0, 0, Math.PI / 2] });
  k.cyl(0.14, 0.3, 0.3, 0.95, 0.14, 0, toon(C.green4), 8, { rot: [0, 0, Math.PI / 2] });
  k.pop();
  k.prop("evidenceMarker", -1.0, 0, -2.2, 0.1, { scale: 1.6 });
  k.prop("evidenceMarker2", -1.7, 0, 1.25, -0.1, { scale: 1.6 });
  // the tape measure, left where the usher put it down
  k.cyl(0.14, 0.14, 0.08, 2.3, 0, 2.35, toon(C.brass2), 10);
  k.decal(1.5, 0.05, 1.5, 0.03, 2.3, toon(C.brass3), { rot: [0, 0, 0.1] });

  // --------------------------------------------- two doors of lath and board
  const lath = toon(C.wood6);
  const lathDk = toon(C.wood5);
  /** Each its own group, so a test can measure what is visible of it. */
  const mockDoor = (x: number, w: number, bell: boolean) => {
    const d = new Kit();
    d.push(x, 0, WALL);
    for (const s of [-1, 1]) {
      d.box(0.16, 3.4, 0.16, (s * w) / 2, 0, 0, lath);
      d.box(0.14, 0.08, 0.9, (s * w) / 2, 0, 0, lathDk);
      d.box(0.08, 1.1, 0.08, (s * w) / 2, 0.02, -0.36, lathDk, { rot: [0.45, 0, 0] });
    }
    d.box(w + 0.16, 0.18, 0.18, 0, 3.4, 0, lath);
    // the leaf: a sheet of board below, open above, so the bench is seen through it
    d.box(w - 0.2, 1.35, 0.06, 0, 0.04, 0, toon(bell ? C.wood7 : C.green3));
    for (const s of [-1, 1]) d.box(0.1, 3.3, 0.08, (s * (w - 0.24)) / 2, 0.04, 0, lathDk);
    d.box(w - 0.2, 0.1, 0.08, 0, 1.39, 0, lathDk);
    d.sphere(0.09, w / 2 - 0.3, 1.55, 0.12, toon(C.brass2));
    d.push(0, 0.42, 0.06);
    signPlate(d, plateTexture(bell ? "UTCA" : "UDVAR", C.ink1, C.grey6, C.ink3));
    d.pop();
    if (bell) {
      d.cyl(0.07, 0.22, 0.26, 0.55, 3.02, 0.18, toon(C.brass3), 8);
      d.sphere(0.055, 0.55, 2.98, 0.18, glow(C.light, 1.4), { cast: false });
    }
    d.pop();
    k.collide(x, WALL, w + 0.1, 0.3);
    return d.build();
  };
  return { streetDoor: mockDoor(DOOR_X, 2.2, true), courtyardDoor: mockDoor(YARD_X, 2.0, false) };
}
