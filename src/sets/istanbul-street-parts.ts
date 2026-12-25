/**
 * Primitive-built pieces of the Eminönü quay: the New Mosque, the Galata
 * Bridge, the city ferry and small boats, the street sellers' carts and tables,
 * a taxi, gulls and pigeons.
 */
import * as THREE from "three";
import type { CharacterId } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { makeCharacter } from "../engine/models";
import { C } from "../engine/palette";
import { rng } from "../engine/textures";
import { flagTexture } from "./bazaar-textures";
import { BOTH_VIEWS, signPlate } from "./signs";
import * as T from "./istanbul-street-textures";

const WHITE = "#ffffff";
const flat = (map: THREE.Texture, emissive?: string) => toon(WHITE, { map, emissive });

/** A vertical strip facing the camera, its texture repeated every `unit` along it. */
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
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * Math.max(1, Math.round(r * 0.9)));
  k.add(g, x, y, z, flat(T.leadTexture()));
  k.cyl(r * 1.04, r * 1.04, 0.12, x, y - 0.06, z, toon(C.grey4), 18);
  if (!finial) return;
  k.cyl(0.03, 0.05, r * 0.3 + 0.2, x, y + r - 0.05, z, toon(C.brass2), 5);
  k.sphere(0.07 + r * 0.02, x, y + r + 0.1, z, toon(C.brass3));
}

// ---------------------------------------------------------------------------
// People at a distance
// ---------------------------------------------------------------------------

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
  recolor: [string, string][] = [],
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
// Yeni Cami
// ---------------------------------------------------------------------------

/** One slender minaret with its three galleries and pointed lead cap. */
function minaret(k: Kit, x: number, z: number) {
  const stone = flat(T.ashlarTexture());
  k.box(0.9, 3.4, 0.9, x, 0, z, stone, { worldUV: [4, 4] });
  k.cyl(0.3, 0.36, 7.4, x, 3.4, z, toon(C.grey5), 10);
  for (const y of [5.3, 7.4, 9.3]) {
    k.cyl(0.55, 0.32, 0.3, x, y - 0.3, z, toon(C.grey4), 10);
    k.cyl(0.57, 0.57, 0.08, x, y, z, toon(C.grey5), 10);
    k.cyl(0.54, 0.54, 0.3, x, y + 0.08, z, toon(C.grey3, { side: THREE.DoubleSide }), 10);
  }
  k.cyl(0.02, 0.34, 2.3, x, 10.8, z, toon(C.blue1), 10);
  k.cyl(0.03, 0.03, 0.6, x, 13.0, z, toon(C.brass2), 4);
  k.sphere(0.1, x, 13.3, z, toon(C.brass3));
}

/** The New Mosque from the quay: steps, forecourt wall, the cascade of domes. */
export function newMosque(k: Kit, x0: number, x1: number) {
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const stone = flat(T.ashlarTexture());
  const ashlar = { worldUV: [4, 4] as [number, number] };
  // three shallow steps up from the paving
  for (let i = 0; i < 3; i++)
    k.box(w - 0.8 + (2 - i) * 0.3, 0.14, 0.42, cx, i * 0.14, -8.55 - i * 0.4, toon(i % 2 ? C.grey3 : C.grey4));
  // the forecourt wall and its little domes
  k.box(w, 3.1, 0.5, cx, 0, -9.95, stone, ashlar);
  k.panel(w - 1.0, 3.1, cx, 1.55, -9.69, flat(T.mosqueWallTexture(w - 1.0, 3.1), C.ink3));
  k.box(w + 0.1, 0.16, 0.7, cx, 3.1, -9.95, toon(C.grey5));
  for (let i = 0; i < 9; i++) {
    const x = x0 + 0.95 + i * ((w - 1.9) / 8);
    k.cyl(0.46, 0.5, 0.22, x, 3.26, -10.35, toon(C.grey4), 10);
    dome(k, i === 4 ? 0.62 : 0.46, x, 3.5, -10.35, i % 2 === 0);
  }
  // the prayer hall, stepping up
  k.box(w - 1.6, 3.9, 3.2, cx, 0, -13.1, stone, ashlar);
  for (let i = 0; i < 7; i++) {
    const x = cx - 3.3 + i * 1.1;
    k.box(0.36, 0.62, 0.05, x, 3.0, -11.47, toon(C.blue0));
    k.sphere(0.18, x, 3.62, -11.48, toon(C.blue0), { squash: [1, 1, 0.2] });
  }
  k.box(6.6, 0.9, 2.6, cx, 3.9, -13.1, stone, ashlar);
  // half domes: one toward the court, one to either side
  dome(k, 1.45, cx, 4.3, -11.85);
  for (const s of [-1, 1]) {
    dome(k, 1.15, cx + s * 2.7, 4.3, -12.4);
    dome(k, 0.6, cx + s * 3.9, 3.9, -11.8);
    // weight turrets at the corners
    for (const z of [-12.1, -14.2]) {
      k.cyl(0.42, 0.46, 1.9, cx + s * 2.2, 4.0, z, toon(C.grey5), 8);
      dome(k, 0.46, cx + s * 2.2, 5.92, z);
    }
  }
  // drum with its ring of windows, and the great dome
  k.cyl(2.05, 2.15, 0.9, cx, 4.8, -13.3, toon(C.grey5), 18);
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.32;
    k.box(0.22, 0.45, 0.08, cx + Math.sin(a) * 2.12, 5.0, -13.3 + Math.cos(a) * 2.12, toon(C.blue0), {
      rot: [0, a, 0],
    });
  }
  dome(k, 2.0, cx, 5.72, -13.3);
  minaret(k, x0 + 0.5, -10.5);
  minaret(k, x1 - 0.5, -10.5);
  k.collide(cx, -12.0, w, 6.6);
}

// ---------------------------------------------------------------------------
// The Galata Bridge
// ---------------------------------------------------------------------------

export const DECK_Y = 2.25;

/**
 * Two decks over the inlet, running north from Eminönü: restaurants below,
 * railing, lamps and tram rails above, and the white towers of the bascule.
 */
export function galataBridge(k: Kit, x0: number, x1: number) {
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  for (let x = x0 + 2.6; x < x1; x += 5.2) {
    k.box(1.0, 0.8, 2.6, x, -0.45, -13.0, toon(C.grey3));
    k.box(1.1, 0.14, 2.7, x, -0.14, -13.0, toon(C.grey1));
  }
  // lower deck and its restaurants
  k.box(w, 0.2, 2.9, cx, 0.25, -13.0, toon(C.grey3));
  strip(k, T.diningTexture(), 8, w, 1.5, cx, 1.2, -11.85);
  k.box(w, 1.5, 0.2, cx, 0.45, -13.9, toon(C.wood1));
  for (let x = x0 + 0.4; x < x1; x += 2) k.box(0.1, 1.5, 0.1, x, 0.45, -11.62, toon(C.grey4));
  k.box(w, 0.06, 0.06, cx, 0.95, -11.55, toon(C.grey5), { cast: false });
  // upper deck: slab, pierced fascia, roadway and rails
  k.box(w, 0.3, 3.0, cx, DECK_Y - 0.3, -13.05, toon(C.grey3));
  strip(k, T.fasciaTexture(), 4, w, 0.5, cx, DECK_Y - 0.22, -11.53);
  k.decal(w, 1.5, cx, DECK_Y + 0.006, -13.25, toon(C.grey1));
  for (const z of [-13.65, -13.05]) k.box(w, 0.02, 0.07, cx, DECK_Y, z, toon(C.grey4), { cast: false });
  railing(k, x0, x1);
  const rail = toon(C.blue3);
  k.box(w, 0.08, 0.08, cx, DECK_Y + 0.66, -14.5, rail);
  for (let x = x0 + 0.2; x < x1; x += 1.25) k.box(0.1, 0.7, 0.1, x, DECK_Y, -14.5, rail, { cast: false });
  for (let x = x0 + 3; x < x1; x += 6.4) {
    k.box(0.1, 2.9, 0.1, x, DECK_Y, -14.3, toon(C.grey4));
    k.box(0.7, 0.07, 0.07, x + 0.3, DECK_Y + 2.9, -14.3, toon(C.grey4));
    k.box(0.28, 0.14, 0.2, x + 0.66, DECK_Y + 2.8, -14.3, toon(C.grey6));
  }
}

/** The front railing: capped posts and a lattice. */
function railing(k: Kit, x0: number, x1: number) {
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const rail = toon(C.blue3);
  k.box(w, 0.09, 0.12, cx, DECK_Y + 0.72, -11.6, rail);
  k.box(w, 0.05, 0.08, cx, DECK_Y + 0.12, -11.6, rail, { cast: false });
  for (let x = x0 + 0.2; x < x1; x += 1.25) {
    k.box(0.16, 0.82, 0.16, x, DECK_Y, -11.6, rail);
    k.sphere(0.11, x, DECK_Y + 0.9, -11.6, toon(C.grey5));
    for (const s of [-1, 1])
      k.box(0.055, 0.76, 0.05, x + 0.62, DECK_Y + 0.07, -11.6, rail, { rot: [0, 0, s * 0.95], cast: false });
  }
}

/** The Galata Tower on the crown of its hill, well behind the landing. */
export const TOWER = { x: 13.6, z: -27.2, scale: 0.64 };
/** How far up the slope the ground stands at x: 1 under the tower, falling away to both sides. */
const slope = (x: number) => 0.28 + 0.72 * Math.exp(-(((x - TOWER.x) / 9.5) ** 2));
export const TOWER_FOOT = 2.25 + 5.1;

/**
 * The north bank at the far end of the bridge: Karaköy's quay at deck height,
 * and Beyoğlu's houses climbing away behind it.
 */
export function karakoy(k: Kit, x0: number, x1: number) {
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const stone = flat(T.ashlarTexture());
  k.box(w, DECK_Y + 0.44, 19.4, cx, -0.45, -21.3, stone, { worldUV: [4, 4] });
  // the roadway carries on across it, with the tram's rails
  k.decal(w, 1.5, cx, DECK_Y + 0.006, -13.25, toon(C.grey1));
  for (const z of [-13.65, -13.05]) k.box(w, 0.02, 0.07, cx, DECK_Y, z, toon(C.grey4), { cast: false });
  k.box(w, 0.12, 0.3, cx, DECK_Y - 0.14, -11.52, toon(C.grey4));
  strip(k, T.diningTexture(), 8, w, 1.5, cx, 1.0, -11.58);
  railing(k, x0 + 0.1, x1);
  const h = rng(1348);
  const near = [C.grey5, C.grey4, C.skin0, C.grey6, C.grey4, C.grey3, C.grey4, C.blue4, C.grey5];
  const far = [C.grey4, C.grey5, C.grey4, C.blue4, C.grey3];
  // six streets one above the other, each standing higher and paler than the last
  for (const [row, [z, lift]] of (
    [
      [-16.8, 0],
      [-19.1, 0.9],
      [-21.4, 1.9],
      [-23.7, 3.0],
      [-26.0, 4.0],
      [-28.6, 4.7],
    ] as const
  ).entries()) {
    const hazy = row > 2;
    const tones = hazy ? far : near;
    const pane = toon(hazy ? C.blue3 : C.blue1);
    for (let x = x0 + 0.2; x < x1 - 1;) {
      const hw = 1.1 + h() * 1.3;
      const mid = x + hw / 2;
      // the crown runs down to the water at its near end too
      const ground = lift * slope(mid) * Math.min(1, 0.12 + (mid - x0) / 5.5);
      const beside = row > 3 && Math.abs(mid - TOWER.x) < 1.7;
      const tall = ground + (beside ? 0.7 : 0.8 + h() * Math.min(1.1, 0.35 + (mid - x0) * 0.2));
      k.box(hw, tall, 1.9, mid, DECK_Y, z, toon(tones[Math.floor(h() * tones.length)]!));
      if (h() < 0.25) {
        // a pitched roof of two slopes
        const roof = toon(hazy ? C.wood5 : h() < 0.6 ? C.red3 : C.wood4);
        for (const s of [-1, 1])
          k.box(hw + 0.12, 0.12, 1.15, mid, DECK_Y + tall + 0.14, z + s * 0.5, roof, { rot: [s * 0.38, 0, 0] });
      } else {
        // mostly they end flat: a parapet, a stair head, a water tank
        k.box(hw + 0.06, 0.1, 1.96, mid, DECK_Y + tall, z, toon(C.grey3));
        k.box(0.42, 0.32, 0.5, x + 0.4 + h() * (hw - 0.8), DECK_Y + tall + 0.1, z - 0.3, toon(C.grey5));
      }
      for (let i = 0.26; i < hw - 0.2; i += 0.42)
        for (let y = ground + 0.3; y < tall - 0.2; y += 0.55)
          k.box(0.17, 0.28, 0.04, x + i, DECK_Y + y, z + 0.96, pane, { cast: false });
      // gardens and planes between the houses
      if (h() < 0.3)
        k.sphere(0.4, x + hw, DECK_Y + ground + 0.7, z + 0.7, toon(hazy ? C.green5 : C.green4), {
          squash: [1.3, 0.8, 0.8],
          cast: false,
        });
      x += hw + 0.1;
    }
  }
  // the planes along the landing
  for (let x = x0 + 1.4; x < x1; x += 2.1 + h()) {
    for (let i = 0; i < 7; i++)
      k.sphere(
        0.24 + h() * 0.16,
        x + (h() - 0.5) * 0.8,
        DECK_Y + 0.75 + h() * 0.5,
        -15.5 + (h() - 0.5) * 0.4,
        toon(h() < 0.5 ? C.green3 : C.green4),
        { cast: false },
      );
  }
}

/**
 * The Galata Tower: a stone drum with rows of small windows, the corbelled
 * gallery, the narrower storey above it and the dark cone. Origin at its foot.
 */
export function galataTower(k: Kit, x: number, y: number, z: number) {
  // seen through a mile of morning haze: nothing darker than slate
  const stone = toon(C.grey4);
  const dark = toon(C.blue2);
  const ring = toon(C.grey5);
  k.cyl(1.0, 1.12, 2.4, x, y, z, stone, 16);
  k.cyl(1.16, 1.16, 0.14, x, y + 0.95, z, ring, 16);
  const windows = (r: number, wy: number, h: number, n: number, ww: number) => {
    for (let i = 0; i < n; i++) {
      const a = ((i - (n - 1) / 2) * Math.PI * 1.1) / n;
      k.box(ww, h, 0.08, x + Math.sin(a) * r, y + wy, z + Math.cos(a) * r, dark, { rot: [0, a, 0], cast: false });
    }
  };
  windows(1.09, 0.35, 0.4, 5, 0.16);
  windows(1.05, 1.3, 0.4, 5, 0.16);
  windows(1.02, 1.85, 0.34, 7, 0.22);
  y -= 0.4;
  // corbels and the gallery with its rail
  k.cyl(1.34, 1.0, 0.24, x, y + 2.8, z, ring, 16);
  k.cyl(1.34, 1.34, 0.08, x, y + 3.04, z, toon(C.grey3), 16);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    k.box(0.06, 0.34, 0.06, x + Math.sin(a) * 1.27, y + 3.12, z + Math.cos(a) * 1.27, toon(C.blue1), { cast: false });
  }
  k.add(new THREE.TorusGeometry(1.27, 0.045, 4, 24), x, y + 3.46, z, toon(C.blue1), {
    rot: [Math.PI / 2, 0, 0],
    cast: false,
  });
  k.cyl(0.9, 0.9, 0.62, x, y + 3.12, z, stone, 16);
  windows(0.9, 3.2, 0.44, 7, 0.24);
  k.cyl(1.06, 1.06, 0.12, x, y + 3.74, z, ring, 16);
  k.cyl(0.06, 1.0, 1.5, x, y + 3.86, z, toon(C.blue1), 16);
  k.cyl(0.04, 0.04, 0.4, x, y + 5.3, z, toon(C.brass2), 4);
  k.sphere(0.09, x, y + 5.72, z, toon(C.brass3));
}

/** The bascule's towers, in pairs across the deck, hung with red flags. */
export function bridgeTowers(k: Kit, x: number) {
  const white = toon(C.grey5);
  for (const [z, foot] of [
    [-11.15, -0.45],
    [-14.75, DECK_Y - 0.3],
  ] as const) {
    const h = DECK_Y + 2.7 - foot;
    k.box(1.35, h, 0.75, x, foot, z, white);
    k.box(1.55, 0.18, 0.95, x, foot + h, z, toon(C.grey4));
    k.box(0.9, 0.42, 0.55, x, foot + h + 0.18, z, white);
    if (z > -12) {
      k.box(2.1, 0.35, 1.2, x, -0.45, z, toon(C.grey3));
      k.panel(1.1, 1.55, x, DECK_Y + 1.62, z + 0.39, flat(T.bannerTexture(), C.red1));
      k.box(0.5, 0.8, 0.02, x, 0.55, z + 0.39, toon(C.blue0));
      k.sphere(0.25, x, 1.35, z + 0.39, toon(C.blue0), { squash: [1, 1, 0.1] });
    }
  }
}

/** An angler's rod, from his hands out over the rail; the line goes in `lines`. */
export function rod(k: Kit, lines: Kit, x: number, hue: string) {
  const [handY, handZ] = [DECK_Y + 1.0, -11.95];
  const [tipY, tipZ] = [DECK_Y + 2.15, -10.1];
  const len = Math.hypot(tipY - handY, tipZ - handZ);
  // box() turns about its middle
  k.box(0.085, len, 0.085, x, (handY + tipY) / 2 - len / 2, (handZ + tipZ) / 2, toon(hue), {
    rot: [Math.atan2(tipZ - handZ, tipY - handY), 0, 0],
    cast: false,
  });
  lines.box(0.05, tipY + 0.35, 0.05, x, -0.35, tipZ, toon(C.grey4), { cast: false });
}

/** A tram of the T1 line, as it ran across the bridge from 2005. */
export function tram() {
  const k = new Kit();
  const white = toon(C.grey6, { emissive: C.ink3 });
  const blue = toon(C.blue2);
  const pane = toon(C.blue0);
  for (const x of [-1.9, 1.9]) {
    k.box(3.5, 0.3, 1.0, x, 0.02, 0, toon(C.ink3));
    k.box(3.7, 0.42, 1.12, x, 0.26, 0, white);
    k.box(3.72, 0.16, 1.14, x, 0.56, 0, blue);
    k.box(3.64, 0.55, 1.08, x, 0.72, 0, pane);
    for (let i = -1; i <= 2; i++) k.box(0.09, 0.55, 1.12, x + i * 0.9 - 0.45, 0.72, 0, white);
    k.box(3.7, 0.3, 1.1, x, 1.26, 0, white);
    k.box(2.0, 0.16, 0.8, x, 1.56, 0, toon(C.grey3));
  }
  k.box(0.36, 1.2, 0.9, 0, 0.32, 0, toon(C.ink4));
  for (const s of [-1, 1]) k.sphere(0.07, s * 3.74, 0.45, 0.4, glow(C.light, 1.3));
  k.box(0.05, 0.9, 0.05, 1.9, 1.7, 0, toon(C.ink3), { rot: [0, 0, 0.5], cast: false });
  return k.build();
}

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

// ---------------------------------------------------------------------------
// Boats
// ---------------------------------------------------------------------------

/** A white city ferry with an ochre funnel, origin at the waterline amidships. */
export function ferry() {
  const k = new Kit();
  const white = toon(C.grey6, { emissive: C.ink2 });
  const pane = toon(C.blue0);
  const L = 10;
  k.box(L, 0.36, 2.5, 0, -0.3, 0, toon(C.red2));
  k.box(L + 0.1, 0.16, 2.56, 0, 0.04, 0, toon(C.ink2));
  k.box(L, 0.75, 2.5, 0, 0.18, 0, white);
  for (const s of [-1, 1]) {
    // bow and stern, each a square turned to a point
    k.box(1.76, 0.75, 1.76, (s * L) / 2, 0.18, 0, white, { rot: [0, Math.PI / 4, 0] });
    k.box(1.74, 0.36, 1.74, (s * L) / 2, -0.3, 0, toon(C.red2), { rot: [0, Math.PI / 4, 0] });
  }
  for (let i = 0; i < 17; i++) k.box(0.2, 0.2, 0.04, -4.6 + i * 0.57, 0.46, 1.27, pane);
  k.box(L + 1.2, 0.1, 2.6, 0, 0.93, 0, toon(C.grey4));
  // saloon deck
  k.box(8.2, 1.0, 2.0, 0, 1.03, 0, white);
  for (let i = 0; i < 14; i++) k.box(0.38, 0.5, 0.04, -3.7 + i * 0.57, 1.33, 1.01, pane);
  k.box(9.4, 0.1, 2.5, 0, 2.03, 0, toon(C.grey4));
  // benches out on the top deck
  for (const x of [-4.2, -1.45, -0.75, 3.55, 4.25]) {
    k.box(0.3, 0.2, 1.8, x, 2.13, 0, toon(C.wood5));
    k.box(0.07, 0.2, 1.8, x - 0.16, 2.23, 0, toon(C.wood4));
  }
  for (let x = -4.6; x <= 4.6; x += 0.46) {
    k.box(0.05, 0.42, 0.05, x, 2.13, 1.22, white, { cast: false });
    k.box(0.05, 0.42, 0.05, x, 1.03, 1.3, white, { cast: false });
  }
  k.box(9.3, 0.06, 0.06, 0, 2.55, 1.22, toon(C.wood5), { cast: false });
  k.box(10, 0.06, 0.06, 0, 1.45, 1.3, toon(C.wood5), { cast: false });
  // wheelhouse, funnel and masts
  k.box(1.7, 0.85, 1.5, -2.9, 2.13, 0, white);
  k.box(1.5, 0.34, 0.04, -2.9, 2.55, 0.77, pane);
  k.box(1.95, 0.12, 1.75, -2.9, 2.98, 0, toon(C.grey3));
  k.box(3.2, 0.5, 1.4, 1.4, 2.13, 0, white);
  k.cyl(0.55, 0.64, 1.35, 0.7, 2.63, 0, toon(C.brass2), 14);
  k.cyl(0.58, 0.58, 0.42, 0.7, 3.98, 0, toon(C.ink2), 14);
  k.cyl(0.6, 0.6, 0.1, 0.7, 3.5, 0, toon(C.ink3), 14);
  k.box(0.1, 0.42, 0.04, 0.7, 2.95, 0.66, toon(C.ink2), { rot: [0, 0, 0.6] });
  k.box(0.1, 0.42, 0.04, 0.7, 2.95, 0.66, toon(C.ink2), { rot: [0, 0, -0.6] });
  for (const x of [-3.9, 3.9]) {
    k.box(0.08, 2.8, 0.08, x, 2.13, 0, toon(C.brass2));
    k.box(0.8, 0.05, 0.05, x, 4.4, 0, toon(C.brass2), { cast: false });
  }
  for (const x of [-4.2, -1.2, 2.2, 4.2]) {
    k.add(new THREE.TorusGeometry(0.19, 0.065, 5, 10), x, 2.3, 1.28, toon(C.red5), { cast: false });
  }
  k.box(0.05, 1.1, 0.05, 5.0, 0.95, 0.3, toon(C.grey5));
  k.panel(0.95, 0.62, 5.52, 1.72, 0.3, toon(WHITE, { map: flagTexture(), emissive: C.red1, side: THREE.DoubleSide }));
  // mooring tyres along the side
  for (let x = -4; x <= 4; x += 2)
    k.add(new THREE.TorusGeometry(0.2, 0.09, 5, 9), x + 0.4, 0.3, 1.33, toon(C.ink2), { cast: false });
  return k.build();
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

// ---------------------------------------------------------------------------
// On the quay
// ---------------------------------------------------------------------------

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
  signPlate(k, sign, { scale: 1 / 1.04, tilt: BOTH_VIEWS });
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
  // a shallow striped umbrella, wedge by wedge
  for (let i = 0; i < 10; i++) {
    const wedge = new THREE.ConeGeometry(0.8, 0.4, 2, 1, true, (i / 10) * Math.PI * 2, Math.PI / 5);
    k.add(wedge, 1.05, 3.1, -0.45, toon(i % 2 ? C.red4 : C.grey5, { side: THREE.DoubleSide }));
  }
  k.sphere(0.08, 1.05, 3.4, -0.45, toon(C.brass2));
  k.push(-0.2, 0.55, 0.52);
  signPlate(k, sign, { scale: 1 / 1.04, tilt: BOTH_VIEWS });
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

// ---------------------------------------------------------------------------
// Birds
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// The quay's own furniture
// ---------------------------------------------------------------------------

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
  const deep = 3.0;
  k.box(w, deep, 0.2, cx, -deep, z0 - 0.1, tiles, { worldUV: [2, 3], cast: false });
  k.box(0.2, deep, d, x1 + 0.1, -deep, cz, tiles, { worldUV: [2, 3], cast: false });
  k.box(w, deep, 0.2, cx, -deep, z1 + 0.1, tiles, { worldUV: [2, 3], cast: false });
  k.decal(w, d, cx, -deep, cz, toon(C.ink3));
  const n = 9;
  const run = (w - 0.4) / n;
  for (let i = 0; i < n; i++) {
    const top = -0.3 * (i + 1);
    const x = x1 - run * (i + 0.5);
    k.box(run, 0.3, d, x, top - 0.3, cz, toon(i % 2 ? C.grey3 : C.grey2));
    k.box(0.07, 0.02, d, x - run / 2 + 0.04, top, cz, toon(C.brass2), { cast: false });
  }
  // the passage at the bottom is lit by its shops
  k.box(0.1, 1.5, d - 0.3, x0 + 0.08, -deep, cz, glow(C.brass3, 0.8), { cast: false });
  // kerb and pickets on three sides, open where the stairs begin
  const white = toon(C.grey5);
  const iron = toon(C.ink3);
  k.box(w + 0.3, 0.36, 0.2, cx - 0.1, 0, z0 - 0.1, white);
  k.box(0.2, 0.36, d + 0.4, x0 - 0.1, 0, cz, white);
  k.box(w + 0.3, 0.2, 0.16, cx - 0.1, 0, z1 + 0.08, white);
  for (let x = x0; x < x1 - 0.1; x += 0.3) k.box(0.05, 0.75, 0.05, x, 0.36, z0 - 0.1, iron, { cast: false });
  k.box(w, 0.07, 0.09, cx, 1.1, z0 - 0.1, iron);
  for (let z = z0; z <= z1; z += 0.3) k.box(0.05, 0.75, 0.05, x0 - 0.1, 0.36, z, iron, { cast: false });
  k.box(0.09, 0.07, d + 0.2, x0 - 0.1, 1.1, cz, iron);
  k.box(0.1, 2.0, 0.1, x0 - 0.1, 0, z0 - 0.1, iron);
  // out to the left of its post, where it hides neither the stairs nor the grill
  k.push(x0 - 1.1, 1.25, z0 - 0.05);
  signPlate(k, sign, { lit: true, scale: 1 / 1.04 });
  k.pop();
  k.collide(cx - 0.05, cz, w + 0.5, d + 0.5);
}

/** The tram's bed along the front: kerb in warning colours, ballast, sleepers, two rails. */
export function tramBed(k: Kit, x0: number, x1: number, z0: number, z1: number) {
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  k.box(w, 0.66, z1 - z0, cx, -0.8, cz, flat(T.ballastTexture()), { worldUV: [4, 4], cast: false });
  for (let x = x0; x < x1; x += 0.8)
    k.box(0.34, 0.06, z1 - z0 - 0.3, x + 0.4, -0.14, cz + 0.12, toon(C.grey2), { cast: false });
  for (const z of [cz - 0.28, cz + 0.5]) {
    k.box(w, 0.08, 0.09, cx, -0.1, z, toon(C.grey5), { cast: false });
    k.box(w, 0.05, 0.05, cx, -0.12, z - 0.08, toon(C.wood3), { cast: false });
  }
  for (let x = x0, i = 0; x < x1; x += 0.9, i++)
    k.box(0.9, 0.24, 0.24, x + 0.45, -0.02, z0, toon(i % 2 ? C.brass3 : C.ink3));
  k.collide(cx, cz, w, z1 - z0 + 0.3);
}

/** A cloth spread on the paving with small wares in rows. */
export function mat(k: Kit, x: number, z: number, seed: number, cloth: string, turn = 0) {
  k.push(x, 0, z, turn);
  k.box(2.75, 0.03, 1.25, 0, 0, 0, toon(C.ink2), { cast: false });
  k.decal(2.75, 1.25, 0, 0.035, 0, flat(T.matTexture(seed, cloth), C.ink2));
  k.collide(0, 0, 2.7, 1.2);
  k.pop();
}

/** A market parasol in two colours, foot at the origin. */
export function parasol(k: Kit, x: number, z: number, a: string, b: string, r = 1.15) {
  k.box(0.08, 2.9, 0.08, x, 0, z, toon(C.grey4));
  for (let i = 0; i < 10; i++) {
    const wedge = new THREE.ConeGeometry(r, 0.45, 2, 1, true, (i / 10) * Math.PI * 2, Math.PI / 5);
    k.add(wedge, x, 2.85, z, toon(i % 2 ? a : b, { side: THREE.DoubleSide }));
  }
  k.sphere(0.08, x, 3.12, z, toon(C.brass2));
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

/**
 * The nose of a T1 tram as it ran in 2006, white with a blue roof, `len` of it,
 * front toward -X with its nose at the origin. As high as the set's cut walls.
 */
export function tramCar(len: number) {
  const k = new Kit();
  const white = toon(C.grey6, { emissive: C.ink2 });
  const blue = toon(C.blue3);
  const pane = toon(C.ink4);
  const W = 1.5;
  k.box(len - 0.5, 0.3, W - 0.2, len / 2 + 0.25, 0, 0, toon(C.ink2));
  k.box(len - 0.7, 1.15, W, len / 2 + 0.35, 0.22, 0, white);
  k.box(len - 0.9, 1.45, W - 0.04, len / 2 + 0.45, 1.37, 0, pane);
  k.box(len - 0.8, 0.5, W, len / 2 + 0.4, 2.82, 0, white);
  k.box(len - 0.8, 0.42, W - 0.06, len / 2 + 0.4, 3.3, 0, blue);
  k.box(len - 2.4, 0.3, W - 0.6, len / 2 + 1.2, 3.72, 0, toon(C.grey3));
  // the raked front: bumper, dark screen, the lit board with the line's end on it
  k.taper(0.9, 1.15, W, [0.62, W, 0.14], 0.45, 0.22, 0, white);
  k.taper(0.62, 1.45, W - 0.06, [0.4, W - 0.16, 0.12], 0.6, 1.37, 0, toon(C.blue0));
  k.box(0.3, 0.42, W - 0.2, 0.75, 2.84, 0, toon(C.ink2));
  k.box(0.04, 0.2, 0.9, 0.59, 2.95, 0, glow(C.red5, 1.2), { cast: false });
  for (const z of [-0.5, 0.5]) k.sphere(0.12, 0.05, 0.78, z, glow(C.light, 1.4), { cast: false });
  k.box(0.05, 0.28, 0.28, 0.02, 0.5, 0, toon(C.red4), { rot: [0.78, 0, 0], cast: false });
  // window posts, doors, the blue line along the side facing us and the far one
  for (const s of [-1, 1]) {
    k.box(len - 0.8, 0.1, 0.03, len / 2 + 0.4, 1.1, (s * W) / 2, toon(C.blue2), { cast: false });
    for (let x = 1.7; x < len; x += 1.15) k.box(0.1, 1.45, 0.04, x, 1.37, (s * (W - 0.02)) / 2, white, { cast: false });
    k.box(1.5, 2.3, 0.05, 3.6, 0.4, (s * W) / 2, toon(C.grey3));
    k.box(1.3, 1.3, 0.06, 3.6, 1.3, (s * W) / 2, pane);
    k.box(0.05, 2.3, 0.07, 3.6, 0.4, (s * W) / 2, toon(C.grey5));
  }
  return k.build();
}
