/**
 * Street furniture, vehicles and figures of Alfi Bey Street. Static things go
 * into the caller's Kit; anything that moves gets a Kit of its own, so the set
 * can carry its group about.
 */
import * as THREE from "three";
import type { CharacterId } from "../core/types";
import { applyFrame, basePose, makeFrame, STRIDE, walk } from "../engine/animate";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { makeCharacter } from "../engine/models";
import { C } from "../engine/palette";
import { rng } from "../engine/textures";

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

/** Old lamp post with a lantern head, unlit by day. */
export function lampPost(k: Kit) {
  const iron = toon(C.green1);
  k.cyl(0.2, 0.28, 0.35, 0, 0, 0, iron, 8);
  k.cyl(0.07, 0.11, 4.2, 0, 0.35, 0, iron, 7);
  k.box(0.9, 0.07, 0.07, 0, 4.2, 0, iron);
  for (const x of [-0.42, 0.42]) {
    k.cyl(0.2, 0.12, 0.36, x, 3.82, 0, toon(C.blue4, { emissive: C.ink4 }), 6);
    k.cyl(0.04, 0.26, 0.16, x, 4.18, 0, iron, 6);
  }
  k.sphere(0.1, 0, 4.7, 0, toon(C.brass1));
  k.collide(0, 0, 0.5, 0.5);
}

/** A ficus in a square brick planter: whitewashed foot, yellow tie, dense dark crown. */
export function streetTree(k: Kit, seed: number, lush = 1) {
  const r = rng(seed);
  k.box(1.1, 0.42, 1.1, 0, 0, 0, toon(C.red2));
  for (let i = 0; i < 4; i++) k.box(1.12, 0.03, 1.12, 0, 0.08 + i * 0.1, 0, toon(C.grey3));
  k.box(0.9, 0.04, 0.9, 0, 0.41, 0, toon(C.wood1));
  const bark = toon(C.grey2);
  k.cyl(0.13, 0.2, 2.2, 0, 0.42, 0, bark, 7);
  k.cyl(0.19, 0.205, 0.95, 0, 0.42, 0, toon(C.grey6), 7);
  k.cyl(0.185, 0.185, 0.07, 0, 1.55, 0, toon(C.brass3), 7);
  for (const [x, lean, h] of [
    [-0.25, 0.5, 1.1],
    [0.28, -0.6, 1.0],
    [0.02, 0.1, 1.3],
  ] as const) {
    k.cyl(0.05, 0.09, h, x, 2.45, 0, bark, 5, { rot: [0, 0, lean] });
    for (let i = 0; i < 9 * lush; i++)
      k.sphere(
        0.2 + r() * 0.17,
        x * 2.6 + (r() - 0.5) * 1.0,
        3.45 + h - 1.1 + (r() - 0.4) * 0.55,
        (r() - 0.5) * 0.7,
        toon(r() < 0.5 ? C.green4 : r() < 0.5 ? C.green5 : C.green3),
        { squash: [1, 0.7, 1] },
      );
  }
  k.collide(0, 0, 1.1, 1.1);
}

/** Iron balcony on stone brackets, fixed to a face looking +z. Origin at floor level on the wall. */
export function balcony(k: Kit, w: number) {
  const iron = toon(C.ink3);
  k.box(w, 0.12, 0.62, 0, -0.12, 0.31, toon(C.grey5));
  for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) k.box(0.14, 0.3, 0.4, x, -0.42, 0.2, toon(C.grey4));
  k.box(w, 0.06, 0.06, 0, 0.68, 0.6, iron, { cast: false });
  for (let x = -w / 2 + 0.05; x <= w / 2; x += 0.19) k.box(0.035, 0.7, 0.035, x, 0, 0.6, iron, { cast: false });
  for (const x of [-w / 2, w / 2]) k.box(0.06, 0.06, 0.6, x, 0.68, 0.3, iron, { cast: false });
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

/** A rock dove pecking. */
export function pigeon(k: Kit, x: number, z: number, turn: number) {
  k.push(x, 0, z, turn);
  k.sphere(0.13, 0, 0.17, 0, toon(C.blue2), { squash: [0.85, 0.85, 1.35] });
  k.sphere(0.08, 0, 0.27, 0.15, toon(C.ink5));
  k.box(0.05, 0.03, 0.07, 0, 0.25, 0.24, toon(C.grey4));
  k.box(0.12, 0.04, 0.14, 0, 0.14, -0.2, toon(C.ink4));
  k.pop();
}

// ---------------------------------------------------------------------------
// Things that move
// ---------------------------------------------------------------------------

export interface Mover {
  object: THREE.Object3D;
  update: (t: number) => void;
}

/**
 * Somebody walking a straight beat there and back, pausing at each end. The
 * colours of a cast rig are swapped, so a borrowed body reads as a stranger.
 */
export function walker(
  who: CharacterId,
  from: [number, number],
  to: [number, number],
  opts: { speed?: number; offset?: number; recolor?: [string, string][]; load?: (k: Kit) => void } = {},
): Mover {
  const rig = makeCharacter(who);
  const rigInk = (c: string) => toon(c, { side: THREE.FrontSide });
  const swaps = new Map<THREE.Material, THREE.Material>((opts.recolor ?? []).map(([f, t]) => [rigInk(f), rigInk(t)]));
  rig.root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && !Array.isArray(mesh.material)) mesh.material = swaps.get(mesh.material) ?? mesh.material;
  });
  if (opts.load) {
    const k = new Kit();
    opts.load(k);
    (rig.joints.head ?? rig.root).add(k.build());
  }
  const speed = opts.speed ?? 1.5;
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const length = Math.hypot(dx, dz);
  const leg = length / speed;
  const rest = 1.6;
  const frame = makeFrame();
  return {
    object: rig.root,
    update: (t) => {
      const u = (t + (opts.offset ?? 0)) % (2 * (leg + rest));
      const back = u >= leg + rest;
      const s = back ? u - leg - rest : u;
      const gone = Math.min(length, s * speed);
      const along = back ? length - gone : gone;
      rig.root.position.set(from[0] + (dx * along) / length, 0, from[1] + (dz * along) / length);
      rig.root.rotation.y = Math.atan2(dx, dz) + (back ? Math.PI : 0);
      basePose(frame, "stand");
      if (s < leg) walk(frame, (gone / STRIDE) * Math.PI * 2, 1, 0);
      applyFrame(rig, frame, 1);
    },
  };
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
