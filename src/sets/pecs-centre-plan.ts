/**
 * The plan of Széchenyi tér: where the fronts stand, how the ground climbs, and
 * how anything flat is laid on it. Order and bearings are the street map's; one
 * metre is 1.77 units, the square's width is kept at about nine tenths and its
 * length at about a third (docs/reference/pecs.md, "Reference pass: the squares").
 */
import * as THREE from "three";
import type { Kit } from "../engine/kit";

/** The middle of the square: the garden of 2006, the open floor of 2014. */
export const MID = { x0: -28, x1: 26, south: -9, north: -36 } as const;
/** The flight up to the mosque's foot, between two retaining walls. */
export const STAIR = { x0: -21, x1: 5, foot: -37, head: -43, low: 1.2, high: 3.4 } as const;
export const COLUMN = { x: -8, z: -25 } as const;
export const STATUE = { x: 19, z: -15.5, s: 2.1 } as const;
export const FOUNTAIN = { x: 37.5, z: 0.5, s: 1.7 } as const;
export const MOSQUE = { x: -7, z: -74, y: 4.4, yaw: 0.72, side: 23.6, h: 13.8 } as const;

/** A front from its left end to its right end, as one stands before it. */
export type Front = readonly [ax: number, az: number, bx: number, bz: number];
export const COUNTY: Front = [-46, -18, -40.5, -60];
export const SCHOOL: Front = [-39.8, -67, -34, -117];
export const ARTS: Front = [-47.5, 24, -47.5, -8];
export const TOWN: Front = [45.5, -34, 49, 3];
export const PINK: Front = [43.6, -57, 45, -43];
export const NADOR: Front = [40.4, -86, 43.4, -57.6];
export const CORNER: Front = [50.5, 14, 51.5, 40];

/** Middle, turn and length of a front. */
export function frame([ax, az, bx, bz]: Front) {
  const dx = bx - ax;
  const dz = bz - az;
  return { x: (ax + bx) / 2, z: (az + bz) / 2, yaw: Math.atan2(-dz, dx), w: Math.hypot(dx, dz) };
}

const line = (z: number, z0: number, z1: number, a: number, b: number) => a + ((b - a) * (z0 - z)) / (z0 - z1);

/** How high the ground lies. The middle goes up by the stair, the streets beside it by a ramp. */
export function ground(x: number, z: number, mid = x > MID.x0 && x < MID.x1) {
  if (z >= -8) return 0;
  if (z > -24) return line(z, -8, -24, 0, 0.8);
  if (z < -56) return STAIR.high + (-56 - z) * 0.1;
  if (mid) {
    if (z > STAIR.foot) return line(z, -24, STAIR.foot, 0.8, STAIR.low);
    return z > STAIR.head ? line(z, STAIR.foot, STAIR.head, STAIR.low, STAIR.high) : STAIR.high;
  }
  return z > -47 ? line(z, -24, -47, 0.8, STAIR.high) : STAIR.high;
}

const BREAKS_Z = [-8, -24, STAIR.foot, STAIR.head, -47, -56];
const BREAKS_X = [MID.x0, MID.x1];
const cuts = (a: number, b: number, at: readonly number[]) => [
  a,
  ...at.filter((v) => v > a && v < b).sort((p, q) => p - q),
  b,
];

/**
 * Something flat laid on the ground over a rectangle, following every slope.
 * `tile` is the texture's size in units, repeated in world space; without it the
 * picture is stretched once over the whole.
 */
export function lay(
  k: Kit,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  mat: THREE.Material,
  opts: { lift?: number; tile?: number } = {},
) {
  const pos: number[] = [];
  const uv: number[] = [];
  const xs = cuts(x0, x1, BREAKS_X);
  const zs = cuts(z0, z1, BREAKS_Z);
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < zs.length - 1; j++) {
      const [a, b, n, s] = [xs[i]!, xs[i + 1]!, zs[j]!, zs[j + 1]!];
      const mid = (a + b) / 2 > MID.x0 && (a + b) / 2 < MID.x1;
      for (const [x, z] of [
        [a, s],
        [b, s],
        [b, n],
        [a, s],
        [b, n],
        [a, n],
      ] as const) {
        // just inside the piece, so that a break takes the height of its own side
        pos.push(x, ground(x, z, mid) + (opts.lift ?? 0), z);
        if (opts.tile) uv.push(x / opts.tile, -z / opts.tile);
        else uv.push((x - x0) / (x1 - x0), (z1 - z) / (z1 - z0));
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uv), 2));
  g.computeVertexNormals();
  k.add(g, 0, 0, 0, mat, { cast: false });
}

/** A strip laid along a way, its texture running with it: `per` units to one length of the picture. */
export function ribbon(
  k: Kit,
  points: readonly (readonly [number, number])[],
  width: number,
  mat: THREE.Material,
  opts: { lift?: number; per?: number } = {},
) {
  const pos: number[] = [];
  const uv: number[] = [];
  const lift = opts.lift ?? 0.04;
  const per = opts.per ?? 8;
  let run = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i]!;
    const [bx, bz] = points[i + 1]!;
    const len = Math.hypot(bx - ax, bz - az);
    const [ux, uz] = [(bx - ax) / len, (bz - az) / len];
    const n = Math.ceil(len / 1.5);
    const edge = (t: number, side: number) => {
      const x = ax + ux * t - uz * side * (width / 2);
      const z = az + uz * t + ux * side * (width / 2);
      pos.push(x, ground(ax + ux * t, z) + lift, z);
      uv.push((run + t) / per, side < 0 ? 0 : 1);
    };
    for (let j = 0; j < n; j++) {
      const [s, e] = [(j / n) * len, ((j + 1) / n) * len];
      for (const [t, side] of [
        [s, 1],
        [e, -1],
        [s, -1],
        [s, 1],
        [e, 1],
        [e, -1],
      ] as const)
        edge(t, side);
    }
    run += len;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uv), 2));
  g.computeVertexNormals();
  // whichever way the way ran, the strip looks up
  const nor = g.getAttribute("normal");
  if (nor.getY(0) < 0) {
    for (let i = 0; i < pos.length; i += 9)
      for (let c = 0; c < 3; c++) [pos[i + c], pos[i + 3 + c]] = [pos[i + 3 + c]!, pos[i + c]!];
    for (let i = 0; i < uv.length; i += 6)
      for (let c = 0; c < 2; c++) [uv[i + c], uv[i + 2 + c]] = [uv[i + 2 + c]!, uv[i + c]!];
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.computeVertexNormals();
  }
  k.add(g, 0, 0, 0, mat, { cast: false });
}
