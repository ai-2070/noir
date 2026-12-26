/**
 * Street furniture, vehicles and people of Alfi Bey Street. Static things go
 * into the caller's Kit. Whatever moves is baked into one mesh with its colours
 * on the vertices, so that a crowd and three lanes of traffic cost one draw each.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Joint, ModelId } from "../engine/models";
import { Kit } from "../engine/kit";
import { glow, toon, toonGradient } from "../engine/materials";
import { C } from "../engine/palette";
import { rng } from "../engine/textures";
import { cloth } from "./cairo-street-life";
import { extra } from "./court-people";

const flat = (w: number) => [w, 0, 0] as [number, number, number];

/**
 * A Cairo taxi of 2006, nose toward +x: a boxy black saloon with white wings
 * over the wheels, sloping windscreen and rear window, and a slim roof rack.
 */
export function taxi(k: Kit) {
  const black = toon(C.ink2);
  const body = toon(C.ink3);
  const top = toon(C.ink4);
  const white = toon(C.grey6);
  const chrome = toon(C.grey5);
  const glass = toon(C.blue4);
  const side = toon(C.blue1);
  k.box(4.3, 0.6, 1.76, 0, 0.45, 0, body);
  // bonnet and boot, a shade lighter than the flanks so the shape reads from above
  k.box(1.25, 0.1, 1.5, 1.5, 1.05, 0, top);
  k.box(0.85, 0.1, 1.5, -1.68, 1.05, 0, top);
  k.box(1.1, 0.03, 0.07, 1.5, 1.15, 0, chrome);
  // the glasshouse: side windows, a raked screen and rear window, a short roof
  k.box(1.5, 0.56, 1.56, -0.35, 1.05, 0, side);
  for (const x of [-1.05, -0.35, 0.35]) k.box(0.1, 0.56, 1.6, x, 1.05, 0, black);
  k.box(0.08, 0.76, 1.46, 0.64, 1.0, 0, glass, { rot: [0, 0, 0.68] });
  k.box(0.08, 0.72, 1.46, -1.31, 1.01, 0, glass, { rot: [0, 0, -0.62] });
  k.box(1.6, 0.14, 1.62, -0.33, 1.6, 0, top);
  for (const z of [-0.8, 0.8]) k.box(1.6, 0.04, 0.05, -0.33, 1.7, z, chrome, { cast: false });
  for (const x of [-0.75, 0.1]) k.box(0.07, 0.07, 1.34, x, 1.76, 0, chrome);
  // white wings over the wheels, wide enough to read from above
  for (const x of [-1.45, 1.45]) {
    for (const z of [-0.93, 0.93]) {
      k.box(1.2, 0.46, 0.14, x, 0.68, z, white);
      k.cyl(0.4, 0.4, 0.26, x, 0.27, z * 0.92, toon(C.ink1), 12, { rot: flat(Math.PI / 2) });
      k.cyl(0.17, 0.17, 0.3, x, 0.25, z * 0.96, chrome, 8, { rot: flat(Math.PI / 2) });
    }
    for (const z of [-0.72, 0.72]) k.box(1.2, 0.08, 0.42, x, 1.08, z, white);
  }
  for (const z of [-0.98, 0.98]) k.box(0.14, 0.14, 0.2, 0.75, 1.2, z, black);
  k.box(0.18, 0.2, 1.92, 2.19, 0.45, 0, chrome);
  k.box(0.18, 0.2, 1.92, -2.19, 0.45, 0, chrome);
  for (const z of [-0.6, 0.6]) {
    k.box(0.08, 0.22, 0.32, 2.15, 0.78, z, toon(C.light, { emissive: C.brass1 }));
    k.box(0.08, 0.2, 0.3, -2.15, 0.8, z, toon(C.red4, { emissive: C.red1 }));
  }
  k.box(0.04, 0.2, 0.5, 2.29, 0.46, 0, toon(C.red5));
  k.box(0.04, 0.2, 0.5, -2.29, 0.46, 0, toon(C.red5));
}

/** What people tie on a taxi's roof rack: rolled carpets, cases, a crate of oranges. Taxi's own scale. */
export function roofLoad(k: Kit, kind: number) {
  if (kind === 1)
    for (let i = 0; i < 5; i++)
      k.box(
        2.3,
        0.24,
        0.24,
        -0.33,
        1.84 + (i > 2 ? 0.24 : 0),
        -0.3 + (i % 3) * 0.28,
        toon([C.red3, C.grey4, C.wood6, C.blue2, C.red4][i]!),
      );
  if (kind === 2) {
    k.box(0.9, 0.26, 0.6, -0.5, 1.82, 0.2, toon(C.wood4));
    k.box(0.6, 0.3, 0.45, 0.15, 1.82, -0.3, toon(C.red2));
    k.box(0.7, 0.2, 0.5, -0.5, 2.08, 0.1, toon(C.blue1));
  }
}

/** A city bus of the period, nose toward +x: 21 units long, white over red, tired. Origin at its middle. */
export function bus(k: Kit) {
  const L = 21;
  const W = 4.4;
  const body = toon(C.grey5);
  const red = toon(C.red3);
  const glass = toon(C.ink4);
  k.box(L, 1.7, W, 0, 0.8, 0, red);
  k.box(L, 0.24, W + 0.06, 0, 2.5, 0, toon(C.grey6));
  k.box(L - 0.1, 2.3, W - 0.12, 0, 2.7, 0, body);
  k.box(L - 0.5, 0.34, W - 0.4, 0, 5.0, 0, toon(C.grey6));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const x = -L / 2 + 1.5 + i * 1.98;
      k.box(1.6, 1.35, 0.06, x, 3.1, (s * W) / 2 - s * 0.05, glass, { cast: false });
      k.box(1.6, 0.06, 0.08, x, 3.95, (s * W) / 2 - s * 0.03, toon(C.grey4), { cast: false });
      // heads at the glass: no bus here was ever empty
      if ((i * 7) % 5 < 4)
        k.box(0.42, 0.5, 0.05, x - 0.3 + (i % 3) * 0.3, 3.1, (s * W) / 2 - s * 0.01, toon(C.wood4), { cast: false });
    }
    for (const x of [-6.2, 6.6]) {
      k.cyl(0.92, 0.92, 0.5, x, 0.67, s * (W / 2 - 0.2), toon(C.ink1), 14, { rot: flat(Math.PI / 2) });
      k.cyl(0.42, 0.42, 0.56, x, 0.64, s * (W / 2 - 0.2), toon(C.grey3), 10, { rot: flat(Math.PI / 2) });
      k.box(2.5, 0.2, 0.2, x, 1.86, (s * W) / 2, toon(C.red2), { cast: false });
    }
  }
  // the doors on its right side, open, with men on the step
  for (const x of [8.4, -1]) {
    k.box(1.7, 3.2, 0.1, x, 0.9, W / 2 + 0.02, toon(C.ink2), { cast: false });
    k.box(0.5, 1.3, 0.4, x, 1.5, W / 2 + 0.15, toon(x > 0 ? C.blue2 : C.grey4));
    k.box(0.36, 0.42, 0.36, x, 2.85, W / 2 + 0.15, toon(C.wood5));
    k.box(0.4, 0.9, 0.3, x, 0.7, W / 2 + 0.15, toon(C.ink4));
  }
  for (const s of [-1, 1]) {
    const x = (s * L) / 2;
    k.box(0.08, 1.8, W - 0.7, x, 2.9, 0, glass);
    k.box(0.1, 0.5, W - 1.4, x, 4.72, 0, toon(s > 0 ? C.brass2 : C.grey4));
    k.box(0.34, 0.45, W + 0.1, x, 0.62, 0, toon(C.grey3));
    for (const z of [-1.5, 1.5]) k.box(0.12, 0.42, 0.62, x + s * 0.03, 1.36, z, toon(s > 0 ? C.light : C.red5));
    k.box(0.14, 0.42, 1.1, x + s * 0.12, 0.66, 0, toon(C.red5));
  }
}

/** The shared microbus, nose toward +x: 8.4 units long, white over blue, its door open. */
export function microbus(k: Kit) {
  const white = toon(C.grey6);
  const blue = toon(C.blue2);
  const glass = toon(C.ink4);
  k.box(8.2, 1.3, 3.0, 0, 0.6, 0, blue);
  k.box(8.0, 1.5, 2.9, -0.1, 1.9, 0, white);
  k.box(7.0, 0.3, 2.6, -0.5, 3.4, 0, white);
  k.box(0.1, 1.2, 2.5, 3.8, 2.1, 0, glass, { rot: [0, 0, 0.28] });
  k.box(0.06, 1.0, 2.4, -4.12, 2.2, 0, glass);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) k.box(1.4, 0.95, 0.05, -3.0 + i * 1.7, 2.2, s * 1.46, glass, { cast: false });
    for (const x of [-2.5, 2.6]) {
      k.cyl(0.62, 0.62, 0.36, x, 0.45, s * 1.38, toon(C.ink1), 12, { rot: flat(Math.PI / 2) });
      k.cyl(0.28, 0.28, 0.4, x, 0.43, s * 1.38, toon(C.grey4), 8, { rot: flat(Math.PI / 2) });
    }
    k.box(0.1, 0.34, 0.5, 4.12, 1.2, s * 1.0, toon(C.light));
    k.box(0.1, 0.4, 0.4, -4.14, 1.1, s * 1.1, toon(C.red4));
  }
  for (const x of [-2.6, -0.6, 1.4]) k.box(0.1, 0.1, 2.5, x, 3.78, 0, toon(C.grey3));
  for (const z of [-1.2, 1.2]) k.box(5.0, 0.1, 0.08, -0.6, 3.84, z, toon(C.grey3));
  k.box(1.5, 0.5, 1.1, -1.4, 3.9, -0.3, toon(C.wood5));
}

/** A private saloon of the nineties, nose toward +x, 7.2 units long. */
export function saloon(k: Kit, paint: string, dark: string) {
  k.box(7.0, 0.95, 2.85, 0, 0.62, 0, toon(paint));
  k.box(6.6, 0.2, 2.6, 0, 1.55, 0, toon(paint));
  k.taper(4.1, 1.0, 2.6, [2.7, 2.2, -0.1], -0.4, 1.7, 0, toon(C.ink4));
  k.box(2.5, 0.12, 2.2, -0.5, 2.68, 0, toon(paint));
  for (const z of [-1.42, 1.42]) {
    k.box(6.6, 0.12, 0.06, 0, 1.12, z, toon(dark), { cast: false });
    for (const x of [-2.2, 2.25]) {
      k.cyl(0.58, 0.58, 0.32, x, 0.42, z * 0.93, toon(C.ink1), 12, { rot: flat(Math.PI / 2) });
      k.cyl(0.28, 0.28, 0.36, x, 0.4, z * 0.94, toon(C.grey4), 8, { rot: flat(Math.PI / 2) });
    }
  }
  for (const z of [-1.0, 1.0]) {
    k.box(0.1, 0.3, 0.5, 3.5, 1.1, z, toon(C.light));
    k.box(0.1, 0.3, 0.5, -3.5, 1.1, z, toon(C.red4));
  }
  for (const x of [-3.5, 3.5]) k.box(0.2, 0.3, 2.9, x, 0.6, 0, toon(dark));
}

/** A parked scooter, nose toward +x, leaning on its stand. */
export function scooter(k: Kit, paint: string) {
  const body = toon(paint);
  const dark = toon(C.ink3);
  for (const x of [-1.0, 1.05]) {
    k.cyl(0.38, 0.38, 0.18, x, 0.29, 0, toon(C.ink1), 12, { rot: flat(Math.PI / 2) });
    k.cyl(0.17, 0.17, 0.22, x, 0.27, 0, toon(C.grey4), 8, { rot: flat(Math.PI / 2) });
  }
  k.box(1.1, 0.14, 0.5, 0.2, 0.42, 0, dark);
  k.box(1.0, 0.62, 0.56, -0.85, 0.62, 0, body);
  k.box(1.25, 0.16, 0.46, -0.6, 1.24, 0, dark);
  k.box(0.14, 1.1, 0.5, 0.86, 0.5, 0, body, { rot: [0, 0, 0.28] });
  k.box(0.6, 0.1, 0.34, 1.08, 0.74, 0, body, { rot: [0, 0, -0.2] });
  k.box(0.1, 0.1, 1.1, 0.7, 1.62, 0, dark);
  k.sphere(0.15, 0.86, 1.5, 0, toon(C.light));
  k.box(0.5, 0.4, 0.5, -1.35, 1.36, 0, toon(C.grey5));
}

/** A donkey between the shafts of a flat cart, heading +x. Origin under the bed. */
export function donkeyCart(k: Kit, melons: boolean) {
  const wood = toon(C.wood4);
  const dark = toon(C.wood2);
  const iron = toon(C.ink3);
  k.box(2.7, 0.14, 1.5, -0.3, 0.92, 0, wood);
  for (const z of [-0.74, 0.74]) k.box(2.7, 0.14, 0.08, -0.3, 1.06, z, dark);
  k.box(0.08, 0.14, 1.5, -1.64, 1.06, 0, dark);
  for (const x of [-1.15, 0.55]) {
    for (const z of [-0.84, 0.84]) {
      // a wooden rim, four spokes, a hub
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        k.box(0.34, 0.1, 0.1, x + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5, z, iron, {
          rot: [0, 0, a + Math.PI / 2],
        });
      }
      for (const a of [0, Math.PI / 4, Math.PI / 2, (Math.PI * 3) / 4])
        k.box(0.95, 0.06, 0.06, x, 0.52, z, dark, { rot: [0, 0, a] });
      k.cyl(0.13, 0.13, 0.16, x, 0.47, z, iron, 8, { rot: flat(Math.PI / 2) });
    }
  }
  // shafts either side of the beast
  for (const z of [-0.5, 0.5]) k.box(2.1, 0.08, 0.08, 1.95, 0.98, z, dark);
  // the donkey: a brown-grey barrel, narrow enough that all four legs show, a
  // long neck reaching forward to a white-muzzled head, and two tall ears
  const hide = toon(C.wood5);
  const shade = toon(C.wood2);
  const pale = toon(C.grey6);
  for (const [x, lean] of [
    [1.78, -0.06],
    [2.78, 0.1],
  ] as const)
    for (const z of [-0.34, 0.34]) {
      k.box(0.14, 1.02, 0.14, x, 0, z, hide, { rot: [0, 0, lean] });
      k.box(0.19, 0.14, 0.18, x + lean * 0.5, 0, z, iron);
    }
  k.sphere(0.4, 2.27, 1.16, 0, hide, { squash: [1.65, 0.9, 0.72] });
  k.box(1.25, 0.05, 0.1, 2.22, 1.5, 0, shade);
  k.box(0.14, 0.05, 0.5, 2.62, 1.48, 0, shade);
  // neck, mane, head
  k.box(0.3, 1.0, 0.28, 3.12, 1.12, 0, hide, { rot: [0, 0, -0.95] });
  k.box(0.14, 0.92, 0.1, 3.03, 1.3, 0, iron, { rot: [0, 0, -0.95] });
  k.box(0.52, 0.34, 0.4, 3.66, 1.6, 0, hide, { rot: [0, 0, -0.25] });
  k.box(0.44, 0.28, 0.3, 4.08, 1.5, 0, pale, { rot: [0, 0, -0.25] });
  k.box(0.12, 0.12, 0.28, 4.32, 1.52, 0, iron, { rot: [0, 0, -0.25] });
  for (const s of [-1, 1]) {
    k.sphere(0.055, 3.82, 1.92, s * 0.19, iron);
    k.box(0.15, 0.62, 0.1, 3.4, 1.86, s * 0.23, hide, { rot: [s * 0.5, 0, 0.28] });
    k.box(0.15, 0.16, 0.11, 3.31, 2.36, s * 0.38, iron, { rot: [s * 0.5, 0, 0.28] });
  }
  // tail, collar, a tassel on the brow
  k.box(0.08, 0.66, 0.08, 1.5, 0.68, 0, shade, { rot: [0, 0, -0.45] });
  k.box(0.09, 0.2, 0.11, 1.36, 0.54, 0, iron);
  k.box(0.13, 0.46, 0.44, 2.92, 1.02, 0, toon(C.red3), { rot: [0, 0, -0.95] });
  if (melons) {
    const r = rng(71);
    for (let layer = 0; layer < 3; layer++)
      for (let i = 0; i < 4 - layer; i++)
        for (let j = 0; j < 3 - layer; j++) {
          const x = -1.35 + i * 0.55 + layer * 0.28 + r() * 0.05;
          const z = -0.44 + j * 0.44 + layer * 0.22;
          k.sphere(0.27, x, 1.3 + layer * 0.36, z, toon(r() < 0.5 ? C.green3 : C.green2), {
            squash: [1.15, 0.95, 1],
          });
          k.sphere(0.268, x, 1.305 + layer * 0.36, z, toon(C.green5), { squash: [0.2, 0.97, 1.01] });
        }
    // one split open, to show it is ripe
    k.cyl(0.26, 0.26, 0.1, 0.75, 1.06, 0.3, toon(C.green4), 10);
    k.cyl(0.21, 0.21, 0.04, 0.75, 1.16, 0.3, toon(C.red5), 10);
  }
}

/** A steel lamp post twelve units high, its arm bent out over the road (toward +z). */
export function lampPost(k: Kit) {
  const steel = toon(C.green1);
  k.cyl(0.3, 0.42, 1.0, 0, 0, 0, steel, 8);
  k.cyl(0.13, 0.22, 10.4, 0, 1.0, 0, steel, 7);
  for (const [y, z, tip] of [
    [11.5, 0.25, 0.35],
    [12.0, 0.95, 1.0],
    [12.15, 1.85, 1.5],
  ])
    k.box(0.16, 1.0, 0.16, 0, y! - 0.4, z!, steel, { rot: [tip!, 0, 0] });
  k.cyl(0.16, 0.62, 0.5, 0, 11.55, 2.5, steel, 8);
  k.sphere(0.34, 0, 11.6, 2.5, toon(C.grey5), { squash: [1, 0.6, 1] });
  // bills and a transformer box, as on every one of them
  k.box(0.5, 0.8, 0.34, 0, 3.4, 0.24, toon(C.grey4));
  k.box(0.46, 0.6, 0.02, 0, 2.2, 0.24, toon(C.grey6), { cast: false });
  k.collide(0, 0, 0.7, 0.7);
}

/**
 * A pavement ficus of Cairo: whitewashed foot in a square of kerbstones, a
 * leaning grey trunk that forks above a man's reach, a clipped dark crown.
 */
export function streetTree(k: Kit, seed: number, h = 9.6) {
  const r = rng(seed);
  k.box(2.2, 0.36, 2.2, 0, 0, 0, toon(C.grey4));
  k.box(1.8, 0.05, 1.8, 0, 0.34, 0, toon(C.wood1));
  const bark = toon(C.grey2);
  const lean = (r() - 0.5) * 0.16;
  k.cyl(0.24, 0.34, h * 0.5, 0, 0.3, 0, bark, 8, { rot: [0, 0, lean] });
  k.cyl(0.35, 0.38, 1.9, 0, 0.3, 0, toon(C.grey6), 8);
  k.cyl(0.37, 0.37, 0.1, 0, 2.4, 0, toon(C.brass3), 8);
  const cx = -lean * h * 0.4;
  for (const [dx, tip] of [
    [-0.7, 0.55],
    [0.75, -0.5],
    [0.1, 0.05],
  ])
    k.cyl(0.1, 0.18, h * 0.3, cx + dx!, h * 0.48, 0, bark, 6, { rot: [0, 0, tip!] });
  const inks = [C.green2, C.green3, C.green3, C.green4];
  for (let i = 0; i < 58; i++) {
    const a = r() * Math.PI * 2;
    const out = Math.sqrt(r()) * 2.3;
    const up = r();
    k.sphere(
      0.48 + r() * 0.42,
      cx + Math.cos(a) * out * (1 - up * 0.45),
      h * 0.68 + up * h * 0.26,
      Math.sin(a) * out * 0.8 * (1 - up * 0.45),
      toon(up > 0.7 && r() < 0.6 ? C.green5 : inks[Math.floor(r() * inks.length)]!),
      { squash: [1.1, 0.72, 1.1] },
    );
  }
  k.collide(0, 0, 1.3, 1.3);
}

/** A stone balcony on brackets with an iron rail a man can lean on. Origin at floor level on a wall facing +z. */
export function balcony(k: Kit, w: number, stone: string = C.grey5) {
  const iron = toon(C.ink3);
  const D = 1.5;
  k.box(w, 0.26, D, 0, -0.26, D / 2, toon(stone));
  for (const x of [-w / 2 + 0.4, w / 2 - 0.4]) {
    k.box(0.34, 0.5, 1.1, x, -0.74, 0.55, toon(stone));
    k.box(0.34, 0.5, 0.5, x, -1.2, 0.25, toon(stone));
  }
  k.box(w, 0.1, 0.1, 0, 1.62, D - 0.08, iron, { cast: false });
  k.box(w, 0.08, 0.08, 0, 0.12, D - 0.08, iron, { cast: false });
  const n = Math.round(w / 0.36);
  for (let i = 0; i <= n; i++) k.box(0.06, 1.6, 0.06, -w / 2 + (w * i) / n, 0, D - 0.08, iron, { cast: false });
  for (const x of [-w / 2, w / 2]) {
    k.box(0.1, 0.1, D, x, 1.62, D / 2, iron, { cast: false });
    for (const z of [0.5, 1]) k.box(0.06, 1.6, 0.06, x, 0, z, iron, { cast: false });
  }
}

/** Washing pegged along a line of width `w` at (0, y, 0): sheets, shirts, a galabeya. */
export function washing(k: Kit, w: number, seed: number) {
  const r = rng(seed);
  k.box(w, 0.04, 0.04, 0, 0, 0, toon(C.grey3), { cast: false });
  for (let x = -w / 2 + 0.4; x < w / 2 - 0.4;) {
    const cw = 0.7 + r() * 0.9;
    const ch = 0.9 + r() * 1.3;
    const c = [C.grey6, C.grey5, C.blue4, C.red4, C.skin1, C.blue2, C.green5, C.grey6][Math.floor(r() * 8)]!;
    k.box(cw, ch, 0.06, x + cw / 2, -ch, 0, cloth(c));
    if (r() < 0.4) k.box(cw + 0.5, 0.36, 0.06, x + cw / 2, -0.42, 0, cloth(c));
    x += cw + 0.15 + r() * 0.5;
  }
}

/** A string of faded paper pennants, as they stay up after a wedding. */
export function pennants(k: Kit, w: number, seed: number) {
  const r = rng(seed);
  k.box(w, 0.04, 0.04, 0, 0, 0, toon(C.grey3), { cast: false });
  for (let x = -w / 2 + 0.3; x < w / 2 - 0.3; x += 0.62)
    if (r() < 0.86)
      k.box(0.4, 0.62, 0.04, x, -0.62, 0, cloth([C.red4, C.brass2, C.green4, C.blue4][Math.floor(r() * 4)]!));
}

/** A corn roaster's barrow: a tin tray of coals, cobs lying over it, a heap of husks. */
export function cornBarrow(k: Kit) {
  k.box(2.2, 0.14, 1.1, 0, 1.05, 0, toon(C.wood4));
  for (const s of [-1, 1]) {
    k.box(2.2, 0.3, 0.08, 0, 1.12, s * 0.52, toon(C.blue3));
    k.cyl(0.42, 0.42, 0.1, -0.5, 0.42, s * 0.62, toon(C.ink3), 12, { rot: flat(Math.PI / 2) });
    k.box(0.1, 1.05, 0.1, 0.85, 0, s * 0.42, toon(C.wood3));
  }
  k.box(1.2, 0.12, 0.8, -0.4, 1.3, 0, toon(C.ink3));
  k.box(1.05, 0.05, 0.66, -0.4, 1.4, 0, glow(C.red4, 1.1), { cast: false });
  for (let i = 0; i < 6; i++)
    k.cyl(0.075, 0.06, 0.6, -0.84 + i * 0.18, 1.5, 0.3, toon(i % 3 === 1 ? C.wood5 : C.brass3), 6, {
      rot: flat(Math.PI / 2),
      cast: false,
    });
  for (let i = 0; i < 9; i++)
    k.sphere(
      0.17,
      0.5 + (i % 3) * 0.2,
      1.36 + Math.floor(i / 6) * 0.16,
      -0.28 + (i % 4) * 0.18,
      toon(i % 2 ? C.green5 : C.green4),
      {
        squash: [1.6, 0.6, 0.7],
      },
    );
}

export function airConditioner(k: Kit) {
  k.box(0.72, 0.46, 0.36, 0, 0, 0.18, toon(C.grey5));
  k.cyl(0.16, 0.16, 0.04, -0.12, 0.07, 0.37, toon(C.ink4), 10, { rot: flat(Math.PI / 2) });
  k.box(0.03, 0.5, 0.03, 0.3, -0.5, 0.1, toon(C.ink4));
}

export function dish(k: Kit, turn: number) {
  k.push(0, 0, 0, turn);
  k.box(0.07, 0.4, 0.07, 0, 0, 0, toon(C.ink4));
  k.cyl(0.42, 0.3, 0.1, 0, 0.45, 0.08, toon(C.grey5), 12, { rot: flat(1.1) });
  k.box(0.04, 0.04, 0.5, 0, 0.5, 0.3, toon(C.ink4));
  k.pop();
}

/** Striped canvas, sloping down and out from a wall at (0, y, 0). */
export function awning(k: Kit, w: number, depth: number, a: string, b: string) {
  const n = Math.round(w / 0.42);
  const step = w / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + step * (i + 0.5);
    const cloth = toon(i % 2 ? a : b);
    k.box(step, 0.05, depth * 1.08, x, -depth * 0.2, depth / 2, cloth, { rot: [0.38, 0, 0] });
    k.box(step * 0.86, 0.2, 0.04, x, -depth * 0.4 - 0.2, depth, cloth, { cast: false });
  }
  for (const x of [-w / 2, w / 2])
    k.box(0.05, 0.05, depth, x, -depth * 0.2, depth / 2, toon(C.ink3), { rot: [0.38, 0, 0] });
}

/** Round tin-topped coffee-house table. */
export function tinTable(k: Kit, x: number, z: number, top: string = C.grey5) {
  k.cyl(0.56, 0.56, 0.06, x, 1.1, z, toon(C.grey4), 12);
  k.cyl(0.52, 0.52, 0.02, x, 1.16, z, toon(top), 12);
  k.cyl(0.06, 0.06, 1.1, x, 0, z, toon(C.ink4), 6);
  k.cyl(0.32, 0.36, 0.06, x, 0, z, toon(C.ink4), 10);
  k.collide(x, z, 0.9, 0.9);
}

/** The stackable plastic armchair of every Cairo pavement; faces +z before turning. */
export function plasticChair(k: Kit, x: number, z: number, turn: number, color: string) {
  const m = toon(color);
  k.push(x, 0, z, turn);
  k.box(0.76, 0.08, 0.7, 0, 0.84, 0, m);
  for (const sx of [-0.35, 0.35]) {
    k.box(0.1, 0.86, 0.1, sx, 0, 0.3, m, { rot: [0.06, 0, 0] });
    k.box(0.1, 0.86, 0.1, sx, 0, -0.3, m, { rot: [-0.06, 0, 0] });
    k.box(0.12, 0.06, 0.66, sx * 1.1, 1.26, 0, m);
    k.box(0.08, 0.42, 0.1, sx * 1.1, 0.88, 0.28, m);
  }
  for (const sx of [-0.27, -0.09, 0.09, 0.27]) k.box(0.12, 0.8, 0.05, sx, 0.9, -0.36, m, { rot: [-0.12, 0, 0] });
  k.box(0.8, 0.16, 0.06, 0, 1.66, -0.45, m, { rot: [-0.12, 0, 0] });
  k.pop();
}

/** A glass-doored drinks fridge with a lit sign on top, front toward +z. */
export function fridge(k: Kit, x: number, z: number, body: string, trim: string) {
  k.box(0.95, 2.5, 0.8, x, 0, z, toon(body));
  k.box(0.76, 1.6, 0.03, x, 0.4, z + 0.41, toon(C.blue0));
  const r = rng(Math.round(x * 13));
  for (let row = 0; row < 3; row++) {
    k.box(0.74, 0.04, 0.03, x, 0.46 + row * 0.52, z + 0.43, toon(C.grey4), { cast: false });
    for (let i = 0; i < 6; i++)
      k.box(
        0.08,
        0.3,
        0.03,
        x - 0.3 + i * 0.12,
        0.5 + row * 0.52,
        z + 0.43,
        toon([C.red4, C.green5, C.brass2, C.grey6][Math.floor(r() * 4)]!),
        {
          cast: false,
        },
      );
  }
  k.box(0.8, 0.28, 0.03, x, 2.12, z + 0.41, toon(trim, { emissive: C.ink4 }));
  k.box(0.5, 0.07, 0.02, x, 2.23, z + 0.43, toon(body), { cast: false });
}

/** A water pipe: brass base, glass belly, stem, clay bowl and the hose. */
export function waterPipe(k: Kit, x: number, z: number) {
  k.cyl(0.18, 0.26, 0.14, x, 0, z, toon(C.brass1), 10);
  k.sphere(0.23, x, 0.32, z, toon(C.green4, { emissive: C.green0 }), { squash: [1, 0.9, 1] });
  k.cyl(0.04, 0.05, 0.95, x, 0.45, z, toon(C.brass3), 6);
  k.cyl(0.13, 0.05, 0.14, x, 1.4, z, toon(C.wood4), 8);
  k.cyl(0.1, 0.1, 0.04, x, 1.54, z, glow(C.red5, 1.4), 8);
  k.box(0.6, 0.03, 0.03, x + 0.3, 0.9, z, toon(C.red2), { rot: [0, 0, 0.5] });
}

/** A backgammon board mid-game, lying open. */
export function backgammon(k: Kit, x: number, y: number, z: number) {
  k.box(0.72, 0.07, 0.52, x, y, z, toon(C.wood3));
  k.box(0.66, 0.01, 0.46, x, y + 0.07, z, toon(C.wood7));
  k.box(0.03, 0.02, 0.48, x, y + 0.07, z, toon(C.wood2));
  for (let i = 0; i < 10; i++) {
    const side = i % 2 ? 1 : -1;
    k.box(0.04, 0.012, 0.14, x - 0.27 + Math.floor(i / 2) * 0.135, y + 0.08, z + side * 0.13, toon(C.red3));
    if (i % 3 === 0)
      k.cyl(0.042, 0.042, 0.03, x - 0.27 + Math.floor(i / 2) * 0.135, y + 0.09, z + side * 0.18, toon(C.grey6), 7);
    else if (i % 3 === 1)
      k.cyl(0.042, 0.042, 0.03, x - 0.27 + Math.floor(i / 2) * 0.135, y + 0.09, z + side * 0.09, toon(C.ink2), 7);
  }
}

/** A sitting cat, facing +z. */
export function cat(k: Kit, x: number, y: number, z: number, color: string) {
  const fur = toon(color);
  k.sphere(0.17, x, y + 0.17, z, fur, { squash: [0.9, 1.1, 1.2] });
  k.sphere(0.12, x, y + 0.42, z + 0.12, fur);
  for (const dx of [-0.07, 0.07]) k.cyl(0, 0.05, 0.11, x + dx, y + 0.49, z + 0.12, fur, 3);
  k.box(0.06, 0.06, 0.36, x + 0.16, y + 0.02, z - 0.1, fur, { rot: [0, 0.5, 0] });
}

// ---------------------------------------------------------------------------
// Baking
// ---------------------------------------------------------------------------

const painted = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });

/**
 * Merges every plainly coloured mesh of a built Kit into one, colour on the
 * vertices. Textured, glowing and two-sided ones stay as they are.
 */
export function bake(group: THREE.Group) {
  const lots: Record<string, THREE.BufferGeometry[]> = { cast: [], plain: [] };
  for (const o of [...group.children]) {
    const mesh = o as THREE.Mesh;
    const m = mesh.material as THREE.MeshToonMaterial;
    if (!m.isMeshToonMaterial || m.map || m.transparent || m.side !== THREE.FrontSide || m.emissive.getHex()) continue;
    const g = mesh.geometry;
    const n = g.getAttribute("position").count;
    const color = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) color.set([m.color.r, m.color.g, m.color.b], i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(color, 3));
    g.deleteAttribute("uv");
    lots[mesh.castShadow ? "cast" : "plain"]!.push(g);
    group.remove(mesh);
  }
  for (const [lot, geos] of Object.entries(lots)) {
    if (!geos.length) continue;
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!merged) continue;
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, painted);
    mesh.castShadow = lot === "cast";
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

/** A thing built once and shown many times: every copy shares its geometry. */
export function stamp(build: (k: Kit) => void) {
  const k = new Kit();
  build(k);
  const made = bake(k.build());
  return () => {
    const copy = new THREE.Group();
    for (const o of made.children) {
      const mesh = o as THREE.Mesh;
      const twin = new THREE.Mesh(mesh.geometry, mesh.material);
      twin.castShadow = mesh.castShadow;
      twin.receiveShadow = true;
      copy.add(twin);
    }
    return copy;
  };
}

// ---------------------------------------------------------------------------
// Things that move
// ---------------------------------------------------------------------------

export interface Mover {
  object: THREE.Object3D;
  update: (t: number) => void;
}

/** The flat loaves a bread boy carries on his head, on a palm-wood crate. */
export function breadTray(k: Kit) {
  const r = rng(5);
  k.box(1.5, 0.08, 0.9, 0, 0.66, 0, toon(C.wood6));
  for (let x = -0.65; x <= 0.66; x += 0.26) k.box(0.05, 0.12, 0.92, x, 0.66, 0, toon(C.wood4));
  for (let layer = 0; layer < 2; layer++)
    for (let i = 0; i < 4 - layer; i++)
      for (let j = 0; j < 2; j++)
        k.cyl(
          0.19,
          0.19,
          0.09,
          -0.52 + i * 0.35 + layer * 0.17 + r() * 0.04,
          0.78 + layer * 0.1,
          -0.2 + j * 0.4,
          toon(r() < 0.5 ? C.wood7 : C.wood6),
          9,
        );
}

/** A black kite wheeling: two bent wings and a forked tail, drawn as a silhouette. */
export function kite() {
  const k = new Kit();
  const ink = toon(C.ink3);
  k.box(0.14, 0.08, 0.5, 0, 0, 0, ink);
  for (const s of [-1, 1]) {
    k.box(0.5, 0.05, 0.24, s * 0.3, 0.05, 0, ink, { rot: [0, 0, s * 0.3] });
    k.box(0.42, 0.04, 0.16, s * 0.72, 0.1, -0.08, ink, { rot: [0, s * 0.35, -s * 0.1] });
    k.box(0.07, 0.04, 0.26, s * 0.07, 0, -0.34, ink, { rot: [0, s * 0.3, 0] });
  }
  const group = k.build();
  group.traverse((o) => (o.castShadow = false));
  return group;
}

/** Ground covered by one full stride, two steps. */
const STRIDE = 3.4;

export interface Look {
  who: ModelId;
  recolor?: [string, string][];
  scale?: number;
  load?: (k: Kit) => void;
}

/**
 * A passer-by drawn as four baked poses, swapped as he covers the ground: a
 * walk cycle at the price of one mesh. `unit` is the size of the frame he walks in:
 * he keeps his own size and stride in a street that is scaled.
 */
export function figure(look: Look, unit = 1) {
  const poses: Partial<Record<Joint, number>>[] = [
    { thighL: -0.5, shinL: 0.12, thighR: 0.42, shinR: 0.35, upperArmL: 0.4, upperArmR: -0.4, foreArmR: -0.35 },
    { thighL: -0.05, shinL: 0.05, thighR: -0.12, shinR: 0.75, foreArmL: -0.2, foreArmR: -0.2 },
    { thighL: 0.42, shinL: 0.35, thighR: -0.5, shinR: 0.12, upperArmL: -0.4, upperArmR: 0.4, foreArmL: -0.35 },
    { thighL: -0.12, shinL: 0.75, thighR: -0.05, shinR: 0.05, foreArmL: -0.2, foreArmR: -0.2 },
  ];
  const stamps = poses.map((bend) =>
    stamp((k) => {
      extra(k, { who: look.who, x: 0, z: 0, yaw: 0, pose: "stand", bend, recolor: look.recolor, scale: look.scale });
      if (look.load) {
        k.push(0, 2.45, 0);
        look.load(k);
        k.pop();
      }
    }),
  );
  return () => {
    const group = new THREE.Group();
    const frames = stamps.map((make) => make());
    group.add(...frames);
    group.scale.setScalar(1 / unit);
    return {
      object: group as THREE.Object3D,
      /** Shows the pose for the ground covered; standing still, the feet are together. */
      show: (gone: number, still = false) => {
        const on = still ? 1 : Math.floor(((gone * unit) / STRIDE) * 4) % 4;
        frames.forEach((f, i) => (f.visible = i === on));
        group.position.y = on % 2 ? 0.05 : 0;
      },
    };
  };
}
export type Figure = ReturnType<ReturnType<typeof figure>>;

/** Somebody walking a line there and back, pausing at each end. */
export function stroll(
  f: Figure,
  from: [number, number],
  to: [number, number],
  speed: number,
  offset: number,
  rest = 3,
): Mover {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const length = Math.hypot(dx, dz);
  const leg = length / speed;
  return {
    object: f.object,
    update: (t) => {
      const u = (t + offset) % (2 * (leg + rest));
      const back = u >= leg + rest;
      const gone = Math.min(length, (back ? u - leg - rest : u) * speed);
      const along = back ? length - gone : gone;
      f.show(gone, gone >= length);
      f.object.position.x = from[0] + (dx * along) / length;
      f.object.position.z = from[1] + (dz * along) / length;
      f.object.rotation.y = Math.atan2(dx, dz) + (back ? Math.PI : 0);
    },
  };
}
