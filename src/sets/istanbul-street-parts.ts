/**
 * Built pieces of the Eminönü quay: the New Mosque, the Galata Bridge, the city
 * ferries, the pier, the tram, the street sellers and the crowd. The people and
 * all that moves are life size, the buildings about four fifths of it or less.
 */
import * as THREE from "three";
import type { CharacterId } from "../core/types";
import { applyFrame, basePose, makeFrame, STRIDE, walk } from "../engine/animate";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { makeCharacter } from "../engine/models";
import { C } from "../engine/palette";
import { rng } from "../engine/textures";
import { sinceCue } from "../engine/weather";
import { flagTexture } from "./bazaar-textures";
import { signPlate } from "./signs";
import * as T from "./istanbul-street-textures";

const WHITE = "#ffffff";
const flat = (map: THREE.Texture, emissive?: string) => toon(WHITE, { map, emissive });
/** How far boards lean back: halfway between the walking camera and the arrival's. */
const LEAN = 0.2;

/** An upright strip facing local +Z, its texture repeated every `unit` along it. */
function strip(k: Kit, tex: THREE.Texture, unit: number, w: number, h: number, x: number, y: number, z: number) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (w / unit));
  k.add(g, x, y, z, flat(tex, C.ink4), { cast: false });
}

/** A dome: the upper half of a sphere, ribbed with lead, with its finial. */
function dome(k: Kit, r: number, x: number, y: number, z: number, finial = true) {
  const g = new THREE.SphereGeometry(r, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * Math.max(1, Math.round(r * 0.32)));
  k.add(g, x, y, z, flat(T.leadTexture()));
  k.cyl(r * 1.04, r * 1.04, 0.12, x, y - 0.06, z, toon(C.grey4), 18);
  if (!finial) return;
  k.cyl(0.03, 0.05, r * 0.3 + 0.2, x, y + r - 0.05, z, toon(C.brass2), 5);
  k.sphere(0.07 + r * 0.02, x, y + r + 0.1, z, toon(C.brass3));
}

/**
 * A standing rig posed once and merged, like court-people's extras but scaled:
 * the people out on the bridge are further off than the set's own.
 */
export function figure(
  k: Kit,
  who: CharacterId,
  x: number,
  y: number,
  z: number,
  yaw: number,
  scale: number,
  arms = 0,
  recolor: readonly [string, string][] = [],
) {
  const rig = makeCharacter(who);
  const ink = (c: string) => toon(c, { side: THREE.FrontSide });
  const swaps = new Map<THREE.Material, THREE.Material>(recolor.map(([f, t]) => [ink(f), ink(t)]));
  for (const s of ["L", "R"] as const) {
    if (!arms) break;
    rig.joints[`upperArm${s}`]?.rotation.set(-arms * 0.5, 0, 0);
    rig.joints[`foreArm${s}`]?.rotation.set(-arms, 0, 0);
  }
  rig.root.position.set(x, y, z);
  rig.root.rotation.y = yaw;
  rig.root.scale.setScalar(scale);
  rig.root.updateMatrixWorld(true);
  rig.root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const g = new THREE.BufferGeometry();
    for (const name of ["position", "normal", "uv"]) {
      const a = mesh.geometry.getAttribute(name);
      if (!a) continue;
      const data = new Float32Array(a.count * a.itemSize);
      for (let i = 0; i < a.count; i++)
        for (let c = 0; c < a.itemSize; c++) data[i * a.itemSize + c] = a.getComponent(i, c);
      g.setAttribute(name, new THREE.BufferAttribute(data, a.itemSize));
    }
    g.setIndex(mesh.geometry.index);
    k.add(g.applyMatrix4(mesh.matrixWorld), 0, 0, 0, swaps.get(mesh.material) ?? mesh.material);
  });
}

// ---------------------------------------------------------------------------
// Yeni Cami, a little under half its size: whole cascades of domes have to fit the frame
// ---------------------------------------------------------------------------

/** How large it stands, and where its drawing's origin lies. */
const YENI = { x: -2.5, z: 0.1, s: 0.72 };
/** In the drawing: the forecourt wall's line, its two ends, and the platform before the door. */
const MOSQUE = { x0: -51, x1: -9, front: -16, court: 22, steps: [-43, -17] as const, foot: -8.8, rise: 2.1 };

const STEPS = 7;

/** The stairs as they stand in the set: their foot, tread and riser, and the middle of the door. */
export const STAIRS = {
  foot: YENI.z + MOSQUE.foot * YENI.s,
  tread: 0.62 * YENI.s,
  riser: (MOSQUE.rise * YENI.s) / STEPS,
  top: MOSQUE.rise * YENI.s,
  x0: YENI.x + MOSQUE.steps[0] * YENI.s,
  x1: YENI.x + MOSQUE.steps[1] * YENI.s,
  door: { x: YENI.x - 30 * YENI.s, z: YENI.z + (MOSQUE.front + 1.4) * YENI.s },
};

/** How high the stairs before the mosque stand at (x, z). */
export function onSteps(wx: number, wz: number) {
  const x = (wx - YENI.x) / YENI.s;
  const z = (wz - YENI.z) / YENI.s;
  return climb(x, z) * YENI.s;
}
function climb(x: number, z: number) {
  const { steps, foot, rise, front } = MOSQUE;
  if (x < steps[0] || x > steps[1] || z > foot || z < front - 1) return 0;
  return Math.min(rise, (Math.floor((foot - z) / 0.62) + 1) * (rise / STEPS));
}

function minaret(k: Kit, x: number, z: number) {
  const stone = flat(T.ashlarTexture());
  k.box(4.4, 15, 4.4, x, 0, z, stone, { worldUV: [4, 4] });
  k.box(4.8, 0.5, 4.8, x, 15, z, toon(C.grey5));
  k.cyl(1.35, 2.2, 2.4, x, 15.4, z, toon(C.grey4), 12);
  k.cyl(1.15, 1.35, 30, x, 17.6, z, toon(C.grey5), 12);
  for (const y of [25, 33, 41]) {
    // the corbels under a gallery, its floor, its pierced parapet
    k.cyl(2.1, 1.25, 1.2, x, y - 1.2, z, toon(C.grey4), 12);
    k.cyl(2.2, 2.2, 0.25, x, y, z, toon(C.grey6), 12);
    k.cyl(2.1, 2.1, 1.0, x, y + 0.25, z, toon(C.grey3, { side: THREE.DoubleSide }), 12);
  }
  k.cyl(0.06, 1.3, 9, x, 47.4, z, toon(C.blue1), 12);
  k.cyl(0.1, 0.1, 1.6, x, 56.2, z, toon(C.brass2), 5);
  k.sphere(0.3, x, 57.8, z, toon(C.brass3));
}

/** Steps, forecourt with its ring of little domes, and the prayer hall climbing behind it. */
export function newMosque(k: Kit) {
  k.push(YENI.x, 0, YENI.z, 0, YENI.s);
  const { x0, x1, front, court, steps, foot, rise } = MOSQUE;
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const stone = flat(T.ashlarTexture());
  const ashlar = { worldUV: [4, 4] as [number, number] };
  const H = 10.4;

  // the broad stairs, and the platform one stands on before the door
  const sw = steps[1] - steps[0];
  for (let i = 0; i < STEPS; i++) {
    const z0 = foot - i * 0.62;
    k.box(
      sw,
      (rise / STEPS) * (i + 1),
      z0 - front,
      (steps[0] + steps[1]) / 2,
      0,
      (z0 + front) / 2,
      toon(i % 2 ? C.grey4 : C.grey5),
    );
  }
  for (const x of steps) {
    const s = x === steps[0] ? -1 : 1;
    k.box(1.2, rise + 0.7, foot - front + 0.6, x + s * 0.6, 0, (foot + front) / 2 + 0.3, stone, ashlar);
    k.box(1.4, 0.25, foot - front + 0.8, x + s * 0.6, rise + 0.7, (foot + front) / 2 + 0.3, toon(C.grey6));
    k.collide(x + s * 0.6, (foot + front) / 2 + 0.3, 1.2, foot - front + 0.6);
  }

  // the forecourt: a box of wall, its faces painted
  k.box(w, H, court, cx, 0, front - court / 2, stone, ashlar);
  k.panel(w, H, cx, H / 2, front + 0.03, flat(T.courtWallTexture(w, H, YENI.s), C.ink3));
  k.push(x1 + 0.03, 0, front - court / 2, Math.PI / 2);
  k.panel(court, H, 0, H / 2, 0, flat(T.courtWallTexture(court, H, YENI.s, true), C.ink3));
  k.pop();
  k.box(w + 0.8, 0.4, court + 0.8, cx, H, front - court / 2, toon(C.grey5));
  k.collide(cx, front - court / 2, w, court);
  // the domes of the arcades, all the way round
  for (let i = 0; i < 9; i++) {
    const x = x0 + 2.7 + i * ((w - 5.4) / 8);
    if (i === 4) continue;
    k.cyl(1.9, 2.05, 0.7, x, H + 0.3, front - 2.6, toon(C.grey4), 14);
    dome(k, 1.85, x, H + 1.1, front - 2.6);
  }
  for (let j = 1; j < 5; j++)
    for (const x of [x0 + 2.7, x1 - 2.7]) {
      k.cyl(1.9, 2.05, 0.7, x, H + 0.3, front - 2.6 - j * 4.2, toon(C.grey4), 12);
      dome(k, 1.85, x, H + 1.1, front - 2.6 - j * 4.2, false);
    }
  // the great door stands forward of the wall and above it
  k.box(9, 14.2, 2.2, cx, 0, front, stone, ashlar);
  k.panel(8.4, 12.2, cx, rise + 6.1, front + 1.14, flat(T.portalTexture(), C.ink3));
  k.box(9.6, 0.5, 2.8, cx, 14.2, front, toon(C.grey6));
  for (let i = 0; i < 7; i++) k.box(0.7, 0.9, 0.5, cx - 3.9 + i * 1.3, 14.7, front + 0.6, toon(C.grey5));
  dome(k, 2.5, cx, 15.2, front - 2.6);
  k.collide(cx, front + 0.6, 9, 1.4);

  // the prayer hall: a cube of windows, then the cascade
  const z0 = front - court;
  const hall = flat(T.hallTexture(w, 17), C.ink4);
  k.box(w, 17, 40, cx, 0, z0 - 20, stone, ashlar);
  k.panel(w, 17, cx, 8.5, z0 + 0.04, hall);
  k.push(x1 + 0.03, 0, z0 - 20, Math.PI / 2);
  k.panel(40, 17, 0, 8.5, 0, flat(T.hallTexture(40, 17), C.ink4));
  k.pop();
  k.box(w + 0.8, 0.5, 40.8, cx, 17, z0 - 20, toon(C.grey5));
  k.box(31, 5.5, 31, cx, 17, z0 - 20, stone, ashlar);
  k.panel(31, 5.5, cx, 19.8, z0 - 4.46, flat(T.hallTexture(31, 5.5), C.ink4));
  dome(k, 8.2, cx, 18.4, z0 - 7);
  for (const s of [-1, 1]) {
    dome(k, 7.4, cx + s * 12, 18.0, z0 - 20);
    dome(k, 3.1, cx + s * 16.4, 17.4, z0 - 4.4);
    dome(k, 2.4, cx + s * 9.6, 17.4, z0 - 2.9);
    for (const z of [z0 - 9.6, z0 - 30.4]) {
      k.cyl(2.1, 2.3, 8.2, cx + s * 10.4, 19.5, z, toon(C.grey5), 8);
      dome(k, 2.2, cx + s * 10.4, 27.8, z);
    }
  }
  k.cyl(10.2, 10.6, 4.4, cx, 22.4, z0 - 20, toon(C.grey5), 24);
  for (let i = -6; i <= 6; i++) {
    const a = i * 0.24;
    k.box(1.1, 2.5, 0.3, cx + Math.sin(a) * 10.4, 23.4, z0 - 20 + Math.cos(a) * 10.4, toon(C.blue0), {
      rot: [0, a, 0],
    });
  }
  dome(k, 9.9, cx, 26.8, z0 - 20);
  minaret(k, x0 + 2.2, z0);
  minaret(k, x1 - 2.2, z0);
  k.pop();
}

// ---------------------------------------------------------------------------
// The Galata Bridge
// ---------------------------------------------------------------------------

/** Upper deck over the water. */
export const DECK_Y = 7.4;
const BRIDGE = { x: 4, z: -34, away: (36 * Math.PI) / 180, bays: 20, bay: 10, half: 11 };
/** Every bay is drawn this much smaller than the one before: 490 metres in the space of 80. */
const SHRINK = 0.95;

/** A place on the bridge, `u` bays out from the landing: where it is, and how large things are there. */
export function onBridge(u: number) {
  const q = SHRINK ** u;
  const run = (BRIDGE.bay * (1 - q)) / -Math.log(SHRINK);
  return { x: BRIDGE.x + Math.sin(BRIDGE.away) * run, z: BRIDGE.z - Math.cos(BRIDGE.away) * run, q };
}
/** Turns local +X to run along the bridge toward Karaköy; local +Z then faces the quay. */
export const BRIDGE_TURN = Math.PI / 2 - BRIDGE.away;
export const BAYS = BRIDGE.bays;

/**
 * Two decks on their pontoon piers: restaurants under the awnings below, the
 * roadway above between railings and tall lamps, the bascule's towers in the middle.
 */
export function galataBridge(k: Kit) {
  const { half } = BRIDGE;
  const L = BRIDGE.bay * 1.03;
  const rail = toon(C.grey4);
  for (let i = 0; i < BAYS; i++) {
    const { x, z, q } = onBridge(i + 0.5);
    k.push(x, -1.2 * (1 - q), z, BRIDGE_TURN, q);
    const opening = i === 8 || i === 9;
    if (!opening) {
      k.box(3.4, 3.2, half * 2 - 2, 0, -2.6, 0, toon(C.grey2));
      k.box(L, 0.5, half * 2, 0, 0.6, 0, toon(C.grey3));
      strip(k, T.diningTexture(), 10, L, 5.4, 0, 3.8, half - 1.6);
      k.box(L, 0.16, 0.16, 0, 2.1, half - 0.1, toon(C.grey5), { cast: false });
      for (let p = -4; p <= 4; p += 2) k.box(0.14, 1.4, 0.14, p, 0.9, half - 0.1, toon(C.grey5), { cast: false });
      for (const p of [-5, 0]) k.box(0.5, 5.4, 0.5, p, 0.9, half - 0.6, toon(C.grey4), { cast: false });
    }
    k.box(L, 1.2, half * 2, 0, DECK_Y - 1.2, 0, toon(C.grey3));
    strip(k, T.fasciaTexture(), 10, L, 1.7, 0, DECK_Y - 0.5, half + 0.04);
    k.decal(L, half * 1.35, 0, DECK_Y + 0.02, 0, toon(C.grey1));
    for (const r of [-0.8, 0.8]) k.box(L, 0.05, 0.16, 0, DECK_Y, r, toon(C.grey5), { cast: false });
    // both railings: concrete posts with domed heads, lattice between
    for (const s of [-1, 1]) {
      k.box(L, 0.2, 0.3, 0, DECK_Y + 1.6, s * (half - 0.2), rail);
      k.box(L, 0.12, 0.14, 0, DECK_Y + 0.35, s * (half - 0.2), toon(C.blue3), { cast: false });
      for (const p of [-2.5, 2.5]) {
        k.box(0.7, 1.9, 0.7, p, DECK_Y, s * (half - 0.2), rail);
        k.sphere(0.34, p, DECK_Y + 1.95, s * (half - 0.2), toon(C.grey5));
      }
      if (s > 0)
        for (let p = -4.6; p < 5; p += 0.8)
          k.box(0.1, 1.3, 0.1, p, DECK_Y + 0.3, half - 0.2, toon(C.blue3), { cast: false });
    }
    if (i % 2) {
      for (const s of [-1, 1]) {
        k.cyl(0.13, 0.2, 9.5, 0, DECK_Y, s * (half - 1), toon(C.grey3), 6);
        k.box(0.16, 0.16, 2.4, 0, DECK_Y + 9.4, s * (half - 2.1), toon(C.grey3), { cast: false });
        k.box(0.5, 0.2, 1.1, 0, DECK_Y + 9.3, s * (half - 3.3), toon(C.grey6), { cast: false });
      }
    }
    // the white towers of the opening span, hung with flags
    if (i === 7 || i === 10)
      for (const s of [-1, 1]) {
        const z1 = s * (half + 0.6);
        k.box(6, 3.4, 5, 0, -2.6, z1, toon(C.grey3));
        k.box(4.6, DECK_Y + 11, 3.6, 0, -0.5, z1, toon(C.grey5));
        k.box(5.4, 0.5, 4.4, 0, DECK_Y + 7, z1, toon(C.grey4));
        k.box(4.2, 2.2, 3.7, 0, DECK_Y + 7.6, z1, toon(C.blue1));
        k.box(5.6, 0.6, 4.6, 0, DECK_Y + 10.5, z1, toon(C.grey6));
        k.box(2.4, 1.4, 2, 0, DECK_Y + 11, z1, toon(C.grey5));
        if (s > 0) k.panel(3.2, 4.8, 0, DECK_Y + 4.2, z1 + 1.84, flat(T.bannerTexture(), C.red1));
      }
    k.pop();
  }
}

/** The landing on the Eminönü side: shops in its arches, stairs up at the end, a balustrade. */
export function landing(k: Kit) {
  const [x0, x1, z0, z1] = [-9.3, 15.4, -45, -24.6];
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const stone = flat(T.ashlarTexture());
  const ashlar = { worldUV: [4, 4] as [number, number] };
  k.box(w, DECK_Y, z1 - z0, cx, 0, (z0 + z1) / 2, stone, ashlar);
  k.panel(w, DECK_Y, cx, DECK_Y / 2, z1 + 0.04, flat(T.abutmentTexture(w, DECK_Y), C.ink4));
  k.box(w + 0.6, 0.4, 1, cx, DECK_Y, z1 - 0.3, toon(C.grey5));
  for (let x = x0 + 0.4; x < x1; x += 0.8) k.cyl(0.14, 0.2, 1.1, x, DECK_Y + 0.4, z1 - 0.3, toon(C.grey5), 6);
  k.box(w + 0.4, 0.3, 0.6, cx, DECK_Y + 1.5, z1 - 0.3, toon(C.grey6));
  // steps climbing along its flank to the deck, people on them
  for (let i = 0; i < 12; i++)
    k.box(0.75, (DECK_Y / 12) * (12 - i), 3.4, x1 + 0.4 + i * 0.75, 0, z1 - 2.4, toon(i % 2 ? C.grey3 : C.grey4));
  k.box(9.4, 0.14, 0.14, x1 + 4.6, DECK_Y / 2 + 2, z1 - 0.7, toon(C.ink4), { rot: [0, 0, -0.67], cast: false });
  k.collide(cx, z1 - 5, w, 10);
}

// ---------------------------------------------------------------------------
// A tram of the T1 line, 2006
// ---------------------------------------------------------------------------

/** White below, blue along the roof, `cars` cars of it; nose toward +X, origin amidships on the rail. */
export function tram(cars = 3) {
  const k = new Kit();
  const white = toon(C.grey6, { emissive: C.ink2 });
  const pane = toon(C.blue0);
  const L = 14;
  const W = 4.4;
  const total = cars * L;
  for (let i = 0; i < cars; i++) {
    const x = -total / 2 + L * (i + 0.5);
    k.box(L - 1.4, 0.8, W - 0.8, x, 0, 0, toon(C.ink2));
    k.box(L - 0.7, 1.7, W, x, 0.7, 0, white);
    k.box(L - 0.8, 2, W - 0.1, x, 2.4, 0, pane);
    k.box(L - 0.7, 0.9, W, x, 4.4, 0, white);
    k.box(L - 0.7, 0.6, W - 0.3, x, 5.3, 0, toon(C.blue3));
    k.box(L * 0.5, 0.45, W - 2, x, 5.9, 0, toon(C.grey3));
    for (const s of [-1, 1]) {
      for (let p = -L / 2 + 1.6; p < L / 2 - 1; p += 2.2)
        k.box(0.3, 2, 0.06, x + p, 2.4, (s * W) / 2 - s * 0.03, white, { cast: false });
      k.box(L - 0.7, 0.2, 0.06, x, 2.1, (s * W) / 2, toon(C.blue2), { cast: false });
      k.box(2.4, 3.6, 0.08, x + 1.6, 1, (s * W) / 2, toon(C.grey3), { cast: false });
      k.box(2, 2, 0.1, x + 1.6, 2.4, (s * W) / 2, pane, { cast: false });
    }
    if (i) k.box(1.2, 4.6, W - 0.8, x - L / 2, 0.8, 0, toon(C.ink4));
  }
  for (const s of [-1, 1]) {
    const x = (s * total) / 2;
    k.taper(1.6, 1.7, W, [1, W, -s * 0.3], x, 0.7, 0, white);
    k.taper(1.1, 2.4, W - 0.2, [0.4, W - 0.6, -s * 0.35], x - s * 0.1, 2.4, 0, toon(C.blue0));
    k.box(0.1, 0.5, 2.6, x - s * 0.2, 4.75, 0, glow(C.red5, 1.2), { cast: false });
    for (const z of [-1.4, 1.4]) k.sphere(0.24, x + s * 0.62, 1.3, z, glow(C.light, 1.4), { cast: false });
  }
  return k.build();
}

// ---------------------------------------------------------------------------
// Boats
// ---------------------------------------------------------------------------

/**
 * A city ferry, 62 metres of it: white, two saloon decks behind promenades,
 * ochre funnel and masts. Origin at the waterline amidships, bow toward -X.
 */
export function ferry() {
  const k = new Kit();
  const white = toon(C.grey6, { emissive: C.ink2 });
  const deck = toon(C.grey4);
  const [L, B] = [110, 21];
  const plan = (inset: number) => {
    const s = new THREE.Shape();
    const h = B / 2 - inset;
    const e = L / 2 - inset;
    s.moveTo(-e, 0);
    s.quadraticCurveTo(-e + 8, h, -e + 24, h);
    s.lineTo(e - 16, h);
    s.quadraticCurveTo(e - 3, h, e, 0);
    s.quadraticCurveTo(e - 3, -h, e - 16, -h);
    s.lineTo(-e + 24, -h);
    s.quadraticCurveTo(-e + 8, -h, -e, 0);
    return s;
  };
  const slab = (inset: number, y: number, h: number, mat: THREE.Material) =>
    k.add(new THREE.ExtrudeGeometry(plan(inset), { depth: h, bevelEnabled: false, curveSegments: 5 }), 0, y, 0, mat, {
      rot: [-Math.PI / 2, 0, 0],
    });
  slab(0.5, -1, 1.5, toon(C.red2));
  slab(0.3, 0.5, 0.5, toon(C.ink2));
  slab(0, 1, 4, white);
  slab(-0.06, 3.9, 0.35, toon(C.blue2));
  slab(-0.3, 5, 0.35, deck);
  for (let x = -38; x < 42; x += 5) k.sphere(0.6, x, 3, B / 2, toon(C.blue0), { squash: [1, 1, 0.2] });
  // the main saloon, its promenade under the deck above
  k.box(82, 4.2, B - 5, 3, 5.3, 0, white);
  strip(k, T.ferryTexture(), 12, 82, 4.2, 3, 7.4, B / 2 - 2.46);
  k.box(94, 0.4, B - 0.6, 2, 9.5, 0, deck);
  k.box(64, 4.2, B - 6, 6, 9.9, 0, white);
  strip(k, T.ferryTexture(), 12, 64, 4.2, 6, 12, B / 2 - 2.96);
  k.box(78, 0.4, B - 2.4, 4, 14.1, 0, deck);
  for (const [y, w, z, x0] of [
    [5.3, 94, B / 2 - 0.5, 2],
    [9.9, 92, B / 2 - 0.5, 2],
    [14.5, 76, B / 2 - 1.4, 4],
  ] as const) {
    k.box(w, 0.16, 0.16, x0, y + 1.7, z, toon(C.wood5), { cast: false });
    k.box(w, 0.1, 0.1, x0, y + 0.9, z, white, { cast: false });
    for (let x = x0 - w / 2; x <= x0 + w / 2; x += 3.2)
      k.box(0.18, y < 14 ? 4.4 : 1.7, 0.18, x, y, z, white, { cast: false });
  }
  // wheelhouse, funnel, masts
  k.box(11, 4, 11, -29, 14.5, 0, white);
  k.box(11.2, 1.6, 11.2, -29, 16.2, 0, toon(C.blue0));
  k.box(13, 0.4, 13, -29, 18.5, 0, deck);
  k.box(22, 3, 9, 6, 14.5, 0, white);
  k.cyl(3, 3.5, 9, 4, 17, 0, toon(C.brass2), 14);
  k.cyl(3.1, 3.1, 2.6, 4, 26, 0, toon(C.ink2), 14);
  k.box(0.7, 3, 0.2, 4, 20, 3.3, toon(C.ink2), { rot: [0, 0, 0.6] });
  k.box(0.7, 3, 0.2, 4, 20, 3.3, toon(C.ink2), { rot: [0, 0, -0.6] });
  for (const x of [-38, 34]) {
    k.cyl(0.2, 0.35, 17, x, 14.5, 0, toon(C.brass2), 7);
    k.box(0.2, 0.2, 5, x, 27, 0, toon(C.brass2), { cast: false });
  }
  for (const x of [22, 32]) k.sphere(2.4, x, 16.6, B / 2 - 3, toon(C.red5), { squash: [1.7, 0.5, 0.6] });
  for (let x = -24; x < 40; x += 10)
    k.add(new THREE.TorusGeometry(0.75, 0.24, 5, 10), x, 11.4, B / 2 - 0.3, toon(C.red5), { cast: false });
  for (let x = -34; x < 40; x += 9)
    k.add(new THREE.TorusGeometry(1, 0.4, 5, 9), x, 2.4, B / 2 + 0.2, toon(C.ink2), { cast: false });
  k.cyl(0.1, 0.1, 5, L / 2 - 5, 9.9, 0, toon(C.grey5), 5);
  k.panel(3.6, 2.4, L / 2 - 3, 13.4, 0, toon(WHITE, { map: flagTexture(), emissive: C.red1, side: THREE.DoubleSide }));
  return k.build();
}

// ---------------------------------------------------------------------------
// The pier, houses, trees, a bus
// ---------------------------------------------------------------------------

/** The eaves of the pier building. */
export const PIER = 6.6;

/** The red-roofed pier building along the water. */
export function pier(k: Kit, x0: number, x1: number, z0: number, z1: number) {
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  k.box(w, PIER, z1 - z0, cx, 0, cz, toon(C.grey5));
  strip(k, T.pierTexture(), 8, w, PIER, cx, PIER / 2, z1 + 0.03);
  k.push(x0 - 0.03, 0, cz, -Math.PI / 2);
  strip(k, T.pierTexture(), 8, z1 - z0, PIER, 0, PIER / 2, 0);
  k.pop();
  // a shallow hipped roof with deep eaves
  const roof = toon(C.red4);
  k.box(w + 4, 0.7, z1 - z0 + 4, cx, PIER, cz, toon(C.red3));
  k.taper(w + 4, 2.6, z1 - z0 + 4, [w - 8, 2.4], cx, PIER + 0.7, cz, roof);
  for (let x = x0 - 1; x < x1 + 2; x += 5) {
    k.cyl(0.24, 0.28, PIER, x, 0, z1 + 2, toon(C.grey6), 8);
    k.collide(x, z1 + 2, 0.5, 0.5);
  }
  k.collide(cx, cz, w, z1 - z0);
}

/** Storeys of 4.5 over a ground floor of 5.6: four fifths of what the fronts are drawn for. */
const FRONTS = 0.8;

/** A house front with a body behind it, `h` high; the front faces local +Z at the origin's line. */
export function house(
  k: Kit,
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  seed: number,
  f: T.Facade,
  tpu = 16,
) {
  k.box(w, h, d, x, 0, z - d / 2, toon(f.wall));
  k.panel(w, h, x, h / 2, z + 0.04, flat(T.facadeTexture(w / FRONTS, h / FRONTS, seed, f, tpu * FRONTS), C.ink3));
  k.box(w + 0.6, 0.5, d + 0.6, x, h, z - d / 2, toon(f.trim ?? C.grey5));
}

/** A plane tree of `h` units: pale trunk, crown in clumps lit from the right. */
export function plane(k: Kit, x: number, z: number, h: number, seed: number) {
  const r = rng(seed);
  k.cyl(0.42, 0.7, h * 0.5, x, 0, z, toon(C.grey3), 8);
  for (let i = 0; i < 4; i++) {
    const a = r() * 6.28;
    k.cyl(0.16, 0.36, h * 0.3, x + Math.sin(a) * 0.9, h * 0.44, z + Math.cos(a) * 0.9, toon(C.grey2), 6, {
      rot: [Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5],
    });
  }
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.28;
    const up = r();
    const d = Math.sqrt(r()) * h * 0.24 * (1.15 - up * 0.6);
    const lit = up + Math.sin(a) * 0.3;
    k.sphere(
      h * (0.045 + r() * 0.035),
      x + Math.sin(a) * d,
      h * (0.56 + up * 0.4),
      z + Math.cos(a) * d,
      toon(lit > 0.6 ? C.green5 : lit > 0.15 ? C.green4 : C.green3, { emissive: C.green0 }),
      { squash: [1.3, 0.75, 1.1] },
    );
  }
}

/** A white-over-red city bus, nose toward +X. */
export function bus(k: Kit) {
  k.box(21, 1.7, 4.4, 0, 0.7, 0, toon(C.red4));
  k.box(21, 2.1, 4.3, 0, 2.4, 0, toon(C.blue0));
  k.box(21, 0.8, 4.4, 0, 4.5, 0, toon(C.grey6));
  k.box(12, 0.4, 3, -2, 5.3, 0, toon(C.grey4));
  for (const s of [-1, 1]) {
    for (let x = -9.4; x < 10; x += 2.7) k.box(0.3, 2.1, 0.08, x, 2.4, s * 2.16, toon(C.grey5), { cast: false });
    for (const x of [-6.6, 6.8]) k.cyl(0.9, 0.9, 0.5, x, 0.65, s * 2, toon(C.ink2), 12, { rot: [Math.PI / 2, 0, 0] });
  }
  k.box(0.1, 0.6, 2.8, 10.55, 4.5, 0, glow(C.brass3, 0.9), { cast: false });
  for (const z of [-1.6, 1.6]) k.box(0.1, 0.4, 0.6, 10.55, 1.2, z, toon(C.light));
}

// ---------------------------------------------------------------------------
// People on the move
// ---------------------------------------------------------------------------

export interface Mover {
  object: THREE.Object3D;
  update: (t: number) => void;
}

/**
 * Somebody crossing the quay along `path` and back again. The ends of a path lie
 * out of sight (a pier door, the underpass, round a corner), so nobody is seen
 * turning on his heel.
 */
export function walker(
  who: CharacterId,
  path: [x: number, z: number, y?: number][],
  opts: { speed?: number; offset?: number; recolor?: [string, string][]; scale?: number } = {},
): Mover {
  const rig = makeCharacter(who);
  const ink = (c: string) => toon(c, { side: THREE.FrontSide });
  const swaps = new Map<THREE.Material, THREE.Material>((opts.recolor ?? []).map(([f, t]) => [ink(f), ink(t)]));
  rig.root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && !Array.isArray(mesh.material)) mesh.material = swaps.get(mesh.material) ?? mesh.material;
  });
  rig.root.scale.setScalar(opts.scale ?? 1);
  const speed = opts.speed ?? 2.5;
  const legs = path.slice(1).map((b, i) => Math.hypot(b[0] - path[i]![0], b[1] - path[i]![1]));
  const total = legs.reduce((a, b) => a + b, 0);
  const frame = makeFrame();
  return {
    object: rig.root,
    update: (t) => {
      const run = (t * speed + (opts.offset ?? 0)) % (2 * total);
      const back = run > total;
      let s = back ? 2 * total - run : run;
      let i = 0;
      while (i < legs.length - 1 && s > legs[i]!) s -= legs[i++]!;
      const [a, b] = [path[i]!, path[i + 1]!];
      const f = Math.min(1, s / legs[i]!);
      rig.root.position.set(
        a[0] + (b[0] - a[0]) * f,
        (a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * f,
        a[1] + (b[1] - a[1]) * f,
      );
      rig.root.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]) + (back ? Math.PI : 0);
      basePose(frame, "stand");
      walk(frame, (run / STRIDE) * Math.PI * 2, 1, 0);
      applyFrame(rig, frame, 1);
    },
  };
}

// ---------------------------------------------------------------------------
// On the quay
// ---------------------------------------------------------------------------

export function car(k: Kit, x: number, y: number, z: number, hue: string, turn = 0) {
  k.push(x, y, z, turn);
  k.taper(2.5, 0.42, 1.06, [2.4, 0.96], 0, 0.2, 0, toon(hue));
  k.taper(1.6, 0.36, 0.98, [1.04, 0.82, -0.08], -0.12, 0.62, 0, toon(C.blue0));
  k.taper(1.1, 0.09, 0.86, [0.98, 0.76], -0.2, 0.98, 0, toon(hue));
  k.box(0.05, 0.02, 0.8, 1.22, 0.62, 0, toon(C.grey6), { cast: false });
  for (const dx of [-0.8, 0.8])
    for (const dz of [-0.5, 0.5]) k.cyl(0.24, 0.24, 0.18, dx, 0.14, dz, toon(C.ink2), 9, { rot: [Math.PI / 2, 0, 0] });
  k.pop();
}

/** A yellow Istanbul taxi, nose toward +X. */
export function taxi(k: Kit) {
  const yellow = toon(C.brass3, { emissive: C.wood1 });
  const pane = toon(C.blue0);
  k.taper(3.9, 0.55, 1.78, [3.74, 1.62], 0, 0.36, 0, yellow);
  k.box(3.96, 0.12, 1.81, 0, 0.34, 0, toon(C.ink3));
  k.taper(2.45, 0.56, 1.6, [1.7, 1.36, -0.08], -0.25, 0.91, 0, pane);
  for (const z of [-0.74, 0.74]) k.box(0.11, 0.58, 0.1, -0.35, 0.9, z, yellow, { rot: [z * 0.2, 0, 0] });
  k.taper(1.78, 0.12, 1.42, [1.6, 1.26], -0.33, 1.46, 0, yellow);
  // bonnet and boot lids
  k.box(0.85, 0.05, 1.36, 1.42, 0.91, 0, yellow);
  k.box(0.04, 0.02, 1.3, 1.42, 0.96, 0, toon(C.brass1), { cast: false });
  k.box(0.3, 0.05, 1.36, -1.68, 0.91, 0, yellow);
  for (const dx of [-1.25, 1.25])
    for (const dz of [-0.82, 0.82]) {
      k.box(0.94, 0.3, 0.06, dx, 0.38, dz * 1.08, toon(C.ink3), { cast: false });
      k.cyl(0.38, 0.38, 0.22, dx, 0, dz * 1.04, toon(C.ink2), 12, { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0.16, 0.16, 0.24, dx, 0.22, dz * 1.04, toon(C.grey4), 8, { rot: [Math.PI / 2, 0, 0] });
    }
  for (const dz of [-0.6, 0.6]) {
    k.box(0.06, 0.16, 0.3, 1.94, 0.6, dz, toon(C.grey6));
    k.box(0.06, 0.16, 0.3, -1.94, 0.6, dz, toon(C.red4));
  }
  for (const x of [-1.98, 1.98]) k.box(0.14, 0.14, 1.74, x, 0.4, 0, toon(C.grey4));
  // the roof lamp
  k.box(0.7, 0.24, 0.36, -0.3, 1.58, 0, glow(C.brass3, 0.9));
  k.box(0.74, 0.06, 0.4, -0.3, 1.82, 0, toon(C.ink2));
  k.collide(0, 0, 4.2, 2.0);
}

/** A small wooden boat with a blue gunwale. */
export function kayik(hue: string) {
  const k = new Kit();
  k.box(2.0, 0.34, 0.85, 0, -0.14, 0, toon(C.wood4));
  for (const s of [-1, 1]) {
    k.box(0.6, 0.34, 0.6, s * 1.0, -0.14, 0, toon(C.wood4), { rot: [0, Math.PI / 4, 0] });
    k.box(2.05, 0.12, 0.1, 0, 0.18, s * 0.42, toon(hue));
  }
  k.box(1.7, 0.02, 0.6, 0, 0.21, 0, toon(C.wood2));
  for (const x of [-0.5, 0.45]) k.box(0.18, 0.07, 0.8, x, 0.24, 0, toon(C.wood6));
  k.box(1.7, 0.05, 0.05, 0.1, 0.3, 0.1, toon(C.wood5), { rot: [0, 0.35, 0], cast: false });
  return k.build();
}

/** A gull: body plus two wings that the set flaps. */
export function gull() {
  const root = new THREE.Group();
  const white = toon(C.grey6, { emissive: C.ink4 });
  const body = new Kit();
  body.sphere(0.13, 0, 0, 0, white, { squash: [1.9, 0.8, 0.9], cast: false });
  body.sphere(0.075, 0.25, 0.04, 0, white, { cast: false });
  body.box(0.1, 0.03, 0.035, 0.35, 0.01, 0, toon(C.brass2), { cast: false });
  body.box(0.16, 0.03, 0.12, -0.3, 0, 0, toon(C.grey3), { cast: false });
  root.add(body.build());
  const wings = [-1, 1].map((s) => {
    const k = new Kit();
    k.box(0.22, 0.035, 0.45, 0, 0, s * 0.3, white, { cast: false });
    k.box(0.15, 0.03, 0.26, -0.05, 0, s * 0.64, toon(C.grey3), { cast: false });
    const g = k.build();
    root.add(g);
    return g;
  });
  return { root, flap: (a: number) => wings.forEach((w, i) => (w.rotation.x = (i ? -1 : 1) * a)) };
}

/** Black iron bollards with a chain slung between, along the water's edge. */
export function chainFence(k: Kit, x0: number, x1: number, z: number) {
  const iron = toon(C.ink3);
  const n = Math.max(1, Math.round((x1 - x0) / 2.1));
  const step = (x1 - x0) / n;
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * step;
    k.cyl(0.11, 0.16, 0.62, x, 0, z, iron, 7);
    k.sphere(0.14, x, 0.68, z, iron);
    if (i === n) break;
    for (const s of [0, 1])
      k.box(step / 2 + 0.04, 0.05, 0.05, x + step * (0.25 + s * 0.5), 0.34, z, toon(C.ink5), {
        rot: [0, 0, s ? 0.19 : -0.19],
        cast: false,
      });
  }
}

/** The quay's railing of 2006: a low flared kerb, square iron posts, a flat rail and a wavy line below it. */
export function quayRailing(k: Kit, x0: number, x1: number, z: number) {
  const iron = toon(C.ink4);
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  k.box(w, 0.42, 0.42, cx, 0, z, toon(C.grey4));
  k.box(w, 0.06, 0.5, cx, 0.4, z, toon(C.grey5));
  k.box(w, 0.09, 0.1, cx, 1.32, z, iron);
  k.box(w, 0.05, 0.06, cx, 0.62, z, iron, { cast: false });
  const n = Math.round(w / 2.4);
  for (let i = 0; i <= n; i++) {
    const x = x0 + (w * i) / n;
    for (const s of [-0.09, 0.09]) k.box(0.09, 1.02, 0.12, x + s, 0.42, z, iron);
    if (i === n) break;
    const step = w / n;
    for (let j = 0; j < 4; j++)
      k.box(step / 4 + 0.03, 0.045, 0.045, x + (step * (j + 0.5)) / 4, 0.95, z, toon(C.ink5), {
        rot: [0, 0, j % 2 ? 0.35 : -0.35],
        cast: false,
      });
  }
}

/** The disc-headed lamp post of the waterfront. */
export function discLamp(k: Kit, x: number, z: number) {
  const iron = toon(C.ink4);
  k.cyl(0.13, 0.26, 0.5, x, 0, z, iron, 8);
  k.cyl(0.07, 0.1, 4.6, x, 0.5, z, iron, 7);
  k.cyl(0.18, 0.08, 0.6, x, 4.7, z, iron, 8);
  for (const a of [0.5, 2.6, 4.7])
    k.box(0.04, 0.95, 0.04, x + Math.sin(a) * 0.28, 5.1, z + Math.cos(a) * 0.28, iron, {
      rot: [Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4],
      cast: false,
    });
  k.cyl(0.46, 0.46, 0.08, x, 6.0, z, toon(C.grey1), 12);
  k.cyl(0.3, 0.3, 0.04, x, 5.96, z, toon(C.grey6), 10, { cast: false });
  k.collide(x, z, 0.4, 0.4);
}

/**
 * Stairs down to the Eminönü underpass, cut into the quay: open toward the
 * camera, tiled walls, treads falling away to the left. The caller leaves the
 * hole x0..x1, z0..z1 out of the paving.
 */
export function underpass(k: Kit, x0: number, x1: number, z0: number, z1: number, sign: THREE.Texture) {
  const w = x1 - x0;
  const d = z1 - z0;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const tiles = flat(T.tileTexture());
  const deep = 5.4;
  k.box(w, deep, 0.2, cx, -deep, z0 - 0.1, tiles, { worldUV: [2, 3], cast: false });
  k.box(0.2, deep, d, x1 + 0.1, -deep, cz, tiles, { worldUV: [2, 3], cast: false });
  k.box(w, deep, 0.2, cx, -deep, z1 + 0.1, tiles, { worldUV: [2, 3], cast: false });
  k.decal(w, d, cx, -deep, cz, toon(C.ink3));
  const n = 16;
  const run = (w - 0.4) / n;
  for (let i = 0; i < n; i++) {
    const top = -0.32 * (i + 1);
    const x = x1 - run * (i + 0.5);
    k.box(run, 0.3, d, x, top - 0.3, cz, toon(i % 2 ? C.grey3 : C.grey2));
    k.box(0.07, 0.02, d, x - run / 2 + 0.04, top, cz, toon(C.brass2), { cast: false });
  }
  // the passage at the bottom is lit by its shops
  k.box(0.1, 3.6, d - 0.6, x0 + 0.08, -deep, cz, glow(C.brass3, 0.8), { cast: false });
  // kerb and pickets on three sides, open where the stairs begin
  const white = toon(C.grey5);
  const iron = toon(C.ink3);
  k.box(w + 0.3, 0.36, 0.2, cx - 0.1, 0, z0 - 0.1, white);
  k.box(0.2, 0.36, d + 0.4, x0 - 0.1, 0, cz, white);
  k.box(w + 0.3, 0.2, 0.16, cx - 0.1, 0, z1 + 0.08, white);
  for (let x = x0; x < x1 - 0.1; x += 0.42) k.box(0.08, 1.35, 0.08, x, 0.36, z0 - 0.1, iron, { cast: false });
  k.box(w, 0.07, 0.09, cx, 1.7, z0 - 0.1, iron);
  for (let z = z0; z <= z1; z += 0.42) k.box(0.08, 1.35, 0.08, x0 - 0.1, 0.36, z, iron, { cast: false });
  k.box(0.12, 0.1, d + 0.2, x0 - 0.1, 1.7, cz, iron);
  k.box(0.2, 2.1, 0.2, x0 - 0.1, 0, z0 - 0.1, iron);
  k.push(x0 + 2.6, 0.42, z0 + 0.05);
  signPlate(k, sign, { lit: true, scale: 1.4 / 1.04, tilt: LEAN });
  k.pop();
  k.collide(cx - 0.05, cz, w + 0.5, d + 0.5);
}

/** Spoked cart wheel standing in the XY plane. */
function wheel(k: Kit, x: number, y: number, z: number, r: number) {
  const rim = toon(C.brass2);
  k.add(new THREE.TorusGeometry(r, 0.05, 5, 14), x, y, z, rim);
  k.add(new THREE.TorusGeometry(r + 0.045, 0.035, 4, 14), x, y, z, toon(C.ink2));
  for (let i = 0; i < 4; i++)
    k.box(r * 2, 0.04, 0.04, x, y - 0.02, z, rim, { rot: [0, 0, (i * Math.PI) / 4], cast: false });
  k.cyl(0.08, 0.08, 0.12, x, y - 0.06, z, toon(C.brass3), 7, { rot: [Math.PI / 2, 0, 0] });
}

/**
 * A simit seller's cart: red panels below, a brass-framed glass case with the
 * rings threaded on rods and heaped behind the pane, more on the roof, and two
 * big spoked wheels.
 */
export function simitCart(k: Kit, sign: THREE.Texture) {
  const red = toon(C.red4);
  const brass = toon(C.brass2);
  const ring = (x: number, y: number, z: number, rot: [number, number, number], c: string) =>
    k.add(new THREE.TorusGeometry(0.13, 0.048, 5, 10), x, y, z, toon(c), { rot });
  k.box(1.9, 0.62, 1.0, 0, 0.48, 0, red);
  for (const x of [-0.95, 0, 0.95]) k.box(0.07, 0.62, 1.04, x, 0.48, 0, brass);
  k.box(2.0, 0.09, 1.1, 0, 1.08, 0, brass);
  k.box(1.8, 0.02, 0.9, 0, 1.17, 0, toon(C.grey6));
  for (const x of [-0.93, 0.93]) for (const z of [-0.48, 0.48]) k.box(0.07, 0.95, 0.07, x, 1.17, z, brass);
  k.box(2.0, 0.07, 1.1, 0, 2.1, 0, brass);
  k.box(1.86, 0.03, 0.96, 0, 2.15, 0, toon(C.blue5));
  const r = rng(61);
  const crust = () => (r() < 0.45 ? C.wood6 : r() < 0.6 ? C.wood5 : C.wood7);
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 6 - row; i++)
      ring(-0.72 + i * 0.29 + row * 0.14, 1.26 + row * 0.15, 0.16 - row * 0.08, [-1.0, 0, 0], crust());
  for (let i = 0; i < 9; i++) ring(-0.68 + i * 0.17, 1.84, -0.25, [0, 1.35, 0], crust());
  // the ones that would not fit
  for (let i = 0; i < 12; i++)
    ring(-0.62 + (i % 5) * 0.29, 2.23 + Math.floor(i / 5) * 0.08, -0.26 + (i % 2) * 0.24, [-1.45, 0, i], crust());
  for (const x of [-0.98, 0.98]) wheel(k, x, 0.46, 0.6, 0.4);
  k.box(0.7, 0.06, 0.06, 1.28, 1.0, 0.35, toon(C.grey4));
  k.box(0.7, 0.06, 0.06, 1.28, 1.0, -0.35, toon(C.grey4));
  k.push(0, 0.34, 0.72);
  signPlate(k, sign, { scale: 1.25 / 1.04, tilt: LEAN });
  k.pop();
  k.collide(0, 0, 2.1, 1.3);
}

/** A charcoal grill under a striped umbrella, mackerel on the rack. */
export function grillCart(k: Kit, sign: THREE.Texture) {
  const steel = toon(C.grey3);
  k.box(2.3, 0.75, 1.0, 0, 0.4, 0, steel);
  k.box(2.36, 0.08, 1.06, 0, 1.15, 0, toon(C.grey5));
  k.box(1.3, 0.05, 0.8, -0.35, 1.23, 0, toon(C.ink2));
  for (let i = 0; i < 8; i++)
    k.box(0.07, 0.04, 0.05, -0.9 + i * 0.16, 1.27, ((i * 5) % 3) * 0.2 - 0.2, glow(C.red5, 1.5), { cast: false });
  for (let i = 0; i < 5; i++) {
    k.sphere(0.1, -0.85 + i * 0.25, 1.36, 0.02, toon(i % 2 ? C.blue3 : C.grey4), { squash: [0.75, 0.4, 2.4] });
    k.box(0.14, 0.02, 0.08, -0.85 + i * 0.25, 1.34, -0.27, toon(C.blue2), { cast: false });
  }
  for (let i = 0; i < 6; i++)
    k.sphere(0.13, 0.55 + (i % 3) * 0.24, 1.3 + Math.floor(i / 3) * 0.13, -0.15, toon(C.wood7), {
      squash: [1, 0.7, 1.5],
    });
  for (const [x, c] of [
    [0.6, C.dusk1],
    [0.8, C.grey6],
    [1.0, C.green5],
  ] as const)
    k.sphere(0.11, x, 1.3, 0.3, toon(c));
  for (const x of [-0.85, 0.85]) k.cyl(0.3, 0.3, 0.12, x, 0.05, 0.52, toon(C.ink2), 10, { rot: [Math.PI / 2, 0, 0] });
  k.box(0.08, 1.9, 0.08, 1.05, 1.2, -0.45, toon(C.grey4));
  k.push(-0.2, 0.55, 0.52);
  signPlate(k, sign, { scale: 0.9 / 1.04, tilt: LEAN });
  k.pop();
  k.collide(0, 0, 2.4, 1.2);
}

/** A low table and two stools no higher than a child's. */
export function lowTable(k: Kit, seed: number) {
  const r = rng(seed);
  k.cyl(0.46, 0.46, 0.07, 0, 0.62, 0, toon(C.wood5), 10);
  k.cyl(0.07, 0.12, 0.62, 0, 0, 0, toon(C.wood3), 6);
  for (const s of [-1, 1]) {
    k.box(0.45, 0.1, 0.45, s * 0.8, 0.36, (r() - 0.5) * 0.3, toon(r() < 0.5 ? C.blue2 : C.green3));
    for (const dx of [-0.16, 0.16]) k.box(0.06, 0.36, 0.3, s * 0.8 + dx, 0, 0, toon(C.wood3));
  }
  k.sphere(0.09, 0.12, 0.74, 0.06, toon(C.wood7), { squash: [1.5, 0.8, 1] });
  k.cyl(0.05, 0.04, 0.16, -0.14, 0.69, -0.08, toon(C.grey5), 7);
  k.collide(0, 0, 2.0, 0.9);
}

/** The bird-seed seller's folding table: a sack and rows of shallow tin bowls. */
export function seedTable(k: Kit) {
  k.box(1.5, 0.07, 0.7, 0, 0.82, 0, toon(C.wood5));
  for (const s of [-1, 1]) k.box(0.08, 0.9, 0.08, s * 0.55, 0, 0, toon(C.wood3), { rot: [0, 0, s * 0.35] });
  for (let i = 0; i < 8; i++) {
    const x = -0.56 + (i % 4) * 0.37;
    const z = i < 4 ? -0.17 : 0.17;
    k.cyl(0.14, 0.1, 0.08, x, 0.89, z, toon(C.grey4), 9);
    k.cyl(0.11, 0.11, 0.03, x, 0.96, z, toon(i % 3 ? C.brass2 : C.brass3), 9);
  }
  k.cyl(0.3, 0.36, 0.6, 1.1, 0, 0.1, toon(C.wood6), 9);
  k.cyl(0.02, 0.26, 0.18, 1.1, 0.6, 0.1, toon(C.brass2), 9);
  k.collide(0.2, 0, 2.2, 0.8);
}

/** A white rabbit on a tray of folded fortunes. */
export function rabbitTable(k: Kit) {
  k.box(1.3, 0.08, 0.75, 0, 0.85, 0, toon(C.green3));
  for (const s of [-1, 1]) k.box(0.08, 0.95, 0.08, s * 0.45, 0, 0, toon(C.wood3), { rot: [0, 0, s * 0.3] });
  const r = rng(12);
  for (let i = 0; i < 24; i++)
    k.box(
      0.09,
      0.03,
      0.17,
      0.0 + (i % 8) * 0.075,
      0.93 + Math.floor(i / 16) * 0.03,
      -0.18 + Math.floor(i / 8) * 0.17,
      toon([C.grey6, C.neonPinkLt, C.brass3, C.blue4][Math.floor(r() * 4)]!),
      { rot: [0, (r() - 0.5) * 0.3, 0] },
    );
  // a big white rabbit sitting up: haunches, head, two long pink-lined ears
  const fur = toon(C.grey6, { emissive: C.grey1 });
  k.sphere(0.3, -0.4, 1.16, -0.02, fur, { squash: [1.15, 0.95, 1] });
  k.sphere(0.21, -0.22, 1.47, 0.1, fur);
  for (const s of [-1, 1]) {
    k.box(0.11, 0.5, 0.06, -0.24 + s * 0.11, 1.58, 0.04, fur, { rot: [-0.15, 0, -s * 0.22] });
    k.box(0.05, 0.36, 0.02, -0.24 + s * 0.11, 1.65, 0.08, toon(C.neonPinkLt), { rot: [-0.15, 0, -s * 0.22] });
    k.sphere(0.035, -0.22 + s * 0.09, 1.52, 0.29, toon(C.red4));
    k.sphere(0.09, -0.3 + s * 0.14, 0.99, 0.28, fur, { squash: [1, 0.6, 1.4] });
  }
  k.sphere(0.035, -0.22, 1.44, 0.32, toon(C.neonPinkLt));
  k.sphere(0.11, -0.72, 1.14, 0, fur);
  k.collide(0, 0, 1.4, 0.8);
}

/** A cloth spread on the paving with small wares in rows. */
export function mat(k: Kit, x: number, z: number, seed: number, cloth: string, turn = 0) {
  k.push(x, 0, z, turn);
  k.box(2.75, 0.03, 1.25, 0, 0, 0, toon(C.ink2), { cast: false });
  k.decal(2.75, 1.25, 0, 0.035, 0, flat(T.matTexture(seed, cloth), C.ink2));
  k.collide(0, 0, 2.7, 1.2);
  k.pop();
}

/** The pole of a market parasol. */
export function parasolPole(k: Kit, x: number, z: number) {
  k.box(0.08, 2.9, 0.08, x, 0, z, toon(C.grey4));
}

/** Its canopy in two colours, wedge by wedge, hung from the origin so that the wind can tip it. */
export function canopy(a: string, b: string, r = 1.15) {
  const k = new Kit();
  for (let i = 0; i < 10; i++) {
    const wedge = new THREE.ConeGeometry(r, r * 0.4, 2, 1, true, (i / 10) * Math.PI * 2, Math.PI / 5);
    k.add(wedge, 0, 0, 0, toon(i % 2 ? a : b, { side: THREE.DoubleSide }));
  }
  k.sphere(0.08, 0, r * 0.24, 0, toon(C.brass2));
  return k.build();
}

/** A cloth on a pole at its left edge that ripples from the pole outward. */
export function flag(w: number, map: THREE.Texture) {
  const h = w * 0.66;
  const g = new THREE.PlaneGeometry(w, h, 9, 1).translate(w / 2, 0, 0);
  const rest = (g.getAttribute("position") as THREE.BufferAttribute).clone();
  const mesh = new THREE.Mesh(g, toon(WHITE, { map, emissive: C.red1, side: THREE.DoubleSide }));
  return {
    mesh,
    /** `gust` 0 lets it hang and stir, 1 stretches it out. */
    wave(t: number, gust: number) {
      const at = g.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < at.count; i++) {
        const x = rest.getX(i);
        const u = x / w;
        const roll = Math.sin(x * (2.6 / (w / 3)) - t * (3 + 5 * gust));
        const reach = 0.72 + 0.28 * gust;
        at.setXYZ(i, x * reach, rest.getY(i) - u * u * w * 0.2 * (1 - gust), roll * u * (0.12 + 0.1 * gust) * w * 0.8);
      }
      // its normals stay as they were: cloth this small is one flat ink
      at.needsUpdate = true;
    },
  };
}

/** Bends everything in `g` with the wind, the more the higher it stands above `foot`. */
export function bend(g: THREE.Object3D, foot: number, x: number, z: number) {
  g.matrixAutoUpdate = false;
  g.matrix.set(1, x, 0, -x * foot, 0, 1, 0, 0, 0, z, 1, -z * foot, 0, 0, 0, 1);
  g.matrixWorldNeedsUpdate = true;
}

/** Sea mist lying on the water before the far bank: a stipple that thins upward and drifts. */
export function mist(w: number, h: number, seed: number) {
  const k = new Kit();
  k.panel(w, h, 0, h / 2, 0, T.farMaterial(T.mistTexture(w, h, seed)));
  return k.build();
}

/** Seconds a frightened flock stays in the air, and one called up by thrown seed. How near he may come. */
const ALOFT = 11;
const SEEDED = 46;
const FRIGHT = 4.4;

/**
 * The great flock before the mosque. The birds walk and peck; when somebody steps in
 * among them all go up together, the nearest first, sweep round before the domes
 * twice or so in one loose body, and come down again where he is not. When the story throws them seed (`cue`) they go up
 * likewise and the square is all wings for the better part of a minute.
 */
export function flockBefore(x: number, z: number, rx: number, rz: number, n: number, seed: number, cue: string) {
  const r = rng(seed);
  const parts = [
    { geo: new THREE.SphereGeometry(0.16, 7, 5).scale(0.9, 0.85, 1.35), ink: C.grey3, each: 1 },
    { geo: new THREE.SphereGeometry(0.085, 6, 4), ink: C.blue3, each: 1 },
    { geo: new THREE.BoxGeometry(0.46, 0.03, 0.26), ink: C.grey5, each: 2 },
  ].map(({ geo, ink, each }) => {
    const mesh = new THREE.InstancedMesh(geo, toon(ink), n * each);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    return mesh;
  });
  const body = parts[0]!;
  const head = parts[1]!;
  const wing = parts[2]!;
  body.castShadow = true;
  const group = new THREE.Group();
  group.add(...parts);
  const birds = Array.from({ length: n }, () => {
    const a = r() * 6.283;
    const d = Math.sqrt(r());
    return {
      home: new THREE.Vector3(x + Math.cos(a) * d * rx, 0, z + Math.sin(a) * d * rz),
      land: new THREE.Vector3(),
      yaw: r() * 6.283,
      s: [r(), r(), r()] as const,
      wait: 0,
    };
  });
  for (const b of birds) b.land.copy(b.home);
  let since = -1;
  let calm = true;
  /** How long this flight lasts; a call from the story not yet answered; when it last came. */
  let stay = ALOFT;
  let called = false;
  let last = Infinity;
  const [p, before, q, wq, fwd, side] = [0, 1, 2, 3, 4, 5].map((i) =>
    i === 2 || i === 3 ? new THREE.Quaternion() : new THREE.Vector3(),
  ) as [THREE.Vector3, THREE.Vector3, THREE.Quaternion, THREE.Quaternion, THREE.Vector3, THREE.Vector3];
  const e = new THREE.Euler();
  const m = new THREE.Matrix4();
  const one = new THREE.Vector3(1, 1, 1);
  const none = new THREE.Vector3(0.001, 0.001, 0.001);
  const ease = (u: number) => THREE.MathUtils.smootherstep(u, 0, 1);
  /** Where a bird that rose at 0 is after `s` seconds. */
  const aloft = (b: (typeof birds)[number], s: number, out: THREE.Vector3) => {
    const [s0, s1, s2] = b.s;
    const long = stay + s0 * 2.5;
    const a = 0.6 + s * (0.98 + s2 * 0.1) + s1 * 1.5;
    out.set(
      // no two rounds alike: the body swells, tightens, and rises and sinks as a whole
      x + 7 + Math.cos(a) * (13 + s0 * 5 + Math.sin(s * 0.33) * 2.5),
      8.6 + s2 * 4.6 + Math.sin(a * 2 + s1 * 5) * 1.1 + Math.sin(s * 0.47) * 1.4,
      z - 2.2 + Math.sin(a) * (3.4 + s1 * 2),
    );
    const up = ease(Math.min(1, s / (1.5 + s1 * 0.7)));
    const down = ease(Math.max(0, Math.min(1, (s - long + 2.8) / 2.8)));
    out.set(
      THREE.MathUtils.lerp(THREE.MathUtils.lerp(b.home.x, out.x, up), b.land.x, down),
      THREE.MathUtils.lerp(out.y * Math.sqrt(up), 0, down),
      THREE.MathUtils.lerp(THREE.MathUtils.lerp(b.home.z, out.z, up), b.land.z, down),
    );
    return s >= long;
  };
  return {
    group,
    update(t: number, dt: number, him: THREE.Vector3) {
      const near = Math.hypot((him.x - x) / rx, (him.z - z) / rz);
      const c = sinceCue(cue);
      if (c < last && c < 1) called = true;
      last = c;
      const up = (seconds: number) => {
        stay = seconds;
        since = 0;
        for (const b of birds) {
          b.wait = Math.hypot(b.home.x - him.x, b.home.z - him.z) * 0.085 + b.s[0] * 0.18;
          b.land.copy(b.home);
        }
      };
      if (since >= 0) since += dt;
      if (called && since < 0) {
        called = false;
        up(SEEDED);
      } else if (called && since < stay - 3.5) {
        // already in the air: then they stay there
        called = false;
        stay = since + SEEDED;
      } else if (since < 0 && calm && near < FRIGHT / 5) {
        calm = false;
        up(ALOFT);
      }
      // he has to go away before they trust the place again
      if (near > 1.7) calm = true;
      let flying = false;
      for (const [i, b] of birds.entries()) {
        const [s0, s1] = b.s;
        const s = since < 0 ? -1 : since - b.wait;
        let air = s > 0;
        if (air) {
          // not down onto him: to the edge of the ring he stands in
          const dx = b.home.x - him.x;
          const dz = b.home.z - him.z;
          const d = Math.hypot(dx, dz) || 1;
          if (s < stay - 2.9)
            b.land.set(
              d < 3 ? him.x + (dx / d) * (3 + s1) : b.home.x,
              0,
              d < 3 ? him.z + (dz / d) * (3 + s1) * 0.7 : b.home.z,
            );
          air = !aloft(b, s, p);
        }
        if (air) {
          flying = true;
          aloft(b, Math.max(0, s - 0.06), before);
          e.set(0, Math.atan2(p.x - before.x, p.z - before.z), 0);
          p.y += 0.2;
        } else {
          // a few steps, a stop, a peck
          const k = Math.floor(t * 0.5 + s0 * 10);
          p.set(b.land.x + Math.sin(k * 12.9 + s0 * 78) * 0.35, 0.2, b.land.z + Math.cos(k * 7.7 + s0 * 31) * 0.3);
          e.set(0, b.yaw + k * 1.3 * (s0 > 0.5 ? 1 : -1), 0);
        }
        q.setFromEuler(e);
        body.setMatrixAt(i, m.compose(p, q, one));
        fwd.set(0, !air && Math.sin(t * 3 + s0 * 40) > 0.6 ? -0.16 : 0.13, 0.22).applyQuaternion(q);
        head.setMatrixAt(i, m.compose(fwd.add(p), q, one));
        // hard beats going up, then some gliding with the wings held high
        const glide = air && s > 3 && Math.sin(t * 1.7 + s1 * 3) > 0.35;
        const beat = glide ? 0.35 : Math.sin(t * 24 + s0 * 9) * 0.95;
        for (const w of [0, 1]) {
          const sign = w ? 1 : -1;
          e.set(0, 0, sign * beat);
          wq.setFromEuler(e).premultiply(q);
          side
            .set(sign * 0.25, 0.05 + 0.1 * beat, 0)
            .applyQuaternion(q)
            .add(p);
          wing.setMatrixAt(i * 2 + w, m.compose(side, wq, air ? one : none));
        }
      }
      if (since > 2 && !flying) {
        since = -1;
        for (const b of birds) b.home.copy(b.land);
      }
      for (const mesh of parts) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** The white water a ferry leaves: `n` dashes on two lines spreading from the stern, toward +X. */
export function wake(length: number, seed: number) {
  const r = rng(seed);
  return [0, 1, 2].map(() => {
    const k = new Kit();
    for (let i = 0; i < 34; i++) {
      const u = r() ** 1.5;
      const side = r() < 0.5 ? -1 : 1;
      const x = u * length;
      k.decal(
        1.4 + r() * 2.6,
        0.3 + r() * 0.25,
        x,
        0,
        side * (3 + u * 15 + (r() - 0.5) * 5),
        glow(u < 0.35 || r() < 0.3 ? C.grey6 : C.blue5, 0.95),
      );
    }
    return k.build();
  });
}

/** The shoeshine man's box: brass domes over the bottles, a foot rest, and the customer's stool. */
export function shoeshine(k: Kit) {
  k.box(1.1, 0.5, 0.5, 0, 0, 0, toon(C.brass1));
  k.box(1.16, 0.06, 0.56, 0, 0.5, 0, toon(C.brass3));
  for (let i = 0; i < 5; i++) {
    k.cyl(0.08, 0.09, 0.14, -0.42 + i * 0.21, 0.56, -0.08, toon([C.red3, C.ink3, C.wood5, C.blue1, C.wood3][i]!), 7);
    k.sphere(0.08, -0.42 + i * 0.21, 0.73, -0.08, toon(C.brass3));
  }
  k.box(0.3, 0.12, 0.18, 0, 0.56, 0.16, toon(C.brass2), { rot: [0.3, 0, 0] });
  for (let i = 0; i < 4; i++) k.box(0.14, 0.24, 0.03, -0.4 + i * 0.27, 0.12, 0.26, toon(C.brass3), { cast: false });
  k.collide(0, 0, 1.2, 0.6);
}
