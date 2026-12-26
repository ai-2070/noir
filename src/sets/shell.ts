/**
 * Room shell helpers shared by every set: thick walls with a dark cut cap,
 * floors with a slab under them, and door partitions. The camera looks from +Z,
 * so rooms are open toward the front (no front wall) and have no ceiling.
 */
import type * as THREE from "three";
import type { Kit } from "../engine/kit";
import { toon } from "../engine/materials";
import { C } from "../engine/palette";
import { capTexture, slabTexture, WALL_H } from "../engine/textures";

/** Wall thickness. */
export const T = 0.7;

export function shell(k: Kit) {
  const mats = {
    cap: toon("#ffffff", { map: capTexture() }),
    slab: toon("#ffffff", { map: slabTexture() }),
    trim: toon(C.wood1),
    trimLt: toon(C.wood3),
  };
  const H = WALL_H;

  /** A solid block of wall covering x0..x1, z0..z1, textured in world space. */
  const wall = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    mat: THREE.Material,
    y0 = 0,
    y1 = H,
    collide = true,
  ) => {
    const w = x1 - x0;
    const d = z1 - z0;
    k.box(w, y1 - y0, d, x0 + w / 2, y0, z0 + d / 2, mat, { worldUV: [2, H] });
    if (collide && y0 === 0) k.collide(x0 + w / 2, z0 + d / 2, w, d);
  };
  const cap = (x0: number, x1: number, z0: number, z1: number, y = H) => {
    k.box(x1 - x0, 0.08, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2, mats.cap, { worldUV: [1, 1], cast: false });
  };
  /** Wall along X whose visible face is at `zFace`, with an optional window hole. */
  const backWall = (
    x0: number,
    x1: number,
    zFace: number,
    mat: THREE.Material,
    hole?: { a: number; b: number; y0: number; y1: number },
  ) => {
    const z0 = zFace - T;
    if (!hole) wall(x0, x1, z0, zFace, mat);
    else {
      wall(x0, hole.a, z0, zFace, mat);
      wall(hole.b, x1, z0, zFace, mat);
      wall(hole.a, hole.b, z0, zFace, mat, 0, hole.y0, false);
      wall(hole.a, hole.b, z0, zFace, mat, hole.y1, H, false);
      k.collide((hole.a + hole.b) / 2, z0 + T / 2, hole.b - hole.a, T);
    }
    cap(x0, x1, z0, zFace);
  };
  /** Outer side wall centred on x, running z0..z1. */
  const sideWall = (x: number, z0: number, z1: number, mat: THREE.Material) => {
    wall(x - T / 2, x + T / 2, z0, z1, mat);
    cap(x - T / 2, x + T / 2, z0, z1);
  };
  /** Wall running along Z with a doorway; each face wears its own room's paper. */
  const partition = (
    x: number,
    z0: number,
    z1: number,
    left: THREE.Material,
    right: THREE.Material,
    door: { a: number; b: number; h: number },
  ) => {
    for (const [xa, xb, m] of [
      [x - T / 2, x, left],
      [x, x + T / 2, right],
    ] as const) {
      wall(xa, xb, z0, door.a, m);
      wall(xa, xb, door.b, z1, m);
      wall(xa, xb, door.a, door.b, m, door.h, H, false);
    }
    cap(x - T / 2, x + T / 2, z0, z1);
    for (const s of [-1, 1]) {
      const fx = x + s * (T / 2 + 0.05);
      k.box(0.12, door.h + 0.2, 0.22, fx, 0, door.a - 0.08, mats.trim);
      k.box(0.12, door.h + 0.2, 0.22, fx, 0, door.b + 0.08, mats.trim);
      k.box(0.12, 0.22, door.b - door.a + 0.4, fx, door.h, (door.a + door.b) / 2, mats.trim);
    }
  };
  /** Floor surface plus the slab that reads as the cut section below it. */
  const floor = (x0: number, x1: number, z0: number, z1: number, mat: THREE.Material, tile: number) => {
    const w = x1 - x0;
    const d = z1 - z0;
    k.decal(w, d, x0 + w / 2, 0, z0 + d / 2, mat, { worldUV: [tile, tile] });
    k.box(w, 0.8, d, x0 + w / 2, -0.802, z0 + d / 2, mats.slab, { worldUV: [1, 1], cast: false });
  };
  /** Invisible rail along the cut front edge so the player cannot walk off. */
  const frontRail = (x0: number, x1: number, z: number) => {
    k.collide((x0 + x1) / 2, z + 0.4, x1 - x0, 0.8);
  };

  return { mats, wall, cap, backWall, sideWall, partition, floor, frontRail };
}
