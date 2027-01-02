import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { LightDef, Spot, WindowDef } from "../core/types";
import { numberPart } from "./anime/geo";
import { isAnime } from "./look";
import { toon } from "./materials";
import { propMeshes, PROP_SIZES, type PropId } from "./models";
import { C } from "./palette";

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface PartOpts {
  /** Euler rotation in radians, applied in the part's local frame. */
  rot?: [number, number, number];
  /** Casts shadows. Default true. */
  cast?: boolean;
  /**
   * World-space UV projection: [unitsPerTileU, unitsPerTileV]. Vertical faces
   * map v to world height; horizontal faces use the U scale on both axes.
   * Omit to keep the geometry's own 0..1 face UVs (signs, paintings).
   */
  worldUV?: [number, number];
}

interface Bucket {
  material: THREE.Material;
  cast: boolean;
  geos: THREE.BufferGeometry[];
}

/**
 * Builds the static set from primitives with a transform stack, then merges
 * everything by material so the whole interior is a few dozen draw calls.
 * That matters: each frame renders the scene for colour, normals and
 * several shadow maps.
 */
export class Kit {
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  private buckets = new Map<string, Bucket>();
  readonly colliders: AABB[] = [];
  readonly spots: Record<string, Spot> = {};
  readonly lights: LightDef[] = [];
  readonly windows: WindowDef[] = [];

  private get top() {
    return this.stack[this.stack.length - 1];
  }

  /** Enter a local frame at (x, y, z), rotated about Y and uniformly scaled. */
  push(x: number, y: number, z: number, rotY = 0, scale = 1) {
    const m = new THREE.Matrix4().makeRotationY(rotY).setPosition(x, y, z);
    if (scale !== 1) m.scale(new THREE.Vector3(scale, scale, scale));
    this.stack.push(this.top.clone().multiply(m));
    return this;
  }

  pop() {
    if (this.stack.length > 1) this.stack.pop();
    return this;
  }

  /** Current frame's local point → world. */
  here(x = 0, y = 0, z = 0) {
    return new THREE.Vector3(x, y, z).applyMatrix4(this.top);
  }

  /** Local rotation about Y → world yaw (for placing dynamic actors). */
  yaw(local = 0) {
    const e = new THREE.Euler().setFromRotationMatrix(this.top, "YXZ");
    return e.y + local;
  }

  add(geo: THREE.BufferGeometry, x: number, y: number, z: number, mat: THREE.Material, opts: PartOpts = {}) {
    const local = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(opts.rot ?? [0, 0, 0]))),
      new THREE.Vector3(1, 1, 1),
    );
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const name of Object.keys(g.attributes)) {
      if (name !== "position" && name !== "normal" && name !== "uv") g.deleteAttribute(name);
    }
    if (!g.getAttribute("uv")) {
      g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.getAttribute("position").count * 2), 2));
    }
    g.applyMatrix4(this.top.clone().multiply(local));
    if (opts.worldUV) worldUV(g, opts.worldUV[0], opts.worldUV[1]);
    const cast = opts.cast ?? true;
    const key = mat.uuid + (cast ? "|c" : "|n");
    let b = this.buckets.get(key);
    if (!b) {
      b = { material: mat, cast, geos: [] };
      this.buckets.set(key, b);
    }
    b.geos.push(g);
    geo.dispose();
    return this;
  }

  /** Box whose BOTTOM sits at y (furniture is easier to author that way). */
  box(w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, opts?: PartOpts) {
    return this.add(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, mat, opts);
  }

  /**
   * A box whose top is another size than its bottom, bottom at y: a car's
   * glasshouse with a raked screen. `top` is [width, depth, shift along x].
   */
  taper(
    w: number,
    h: number,
    d: number,
    top: [number, number, number?],
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    opts?: PartOpts,
  ) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    const pos = g.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) < 0) continue;
      pos.setXYZ(i, (pos.getX(i) * top[0]) / w + (top[2] ?? 0), pos.getY(i), (pos.getZ(i) * top[1]) / d);
    }
    g.computeVertexNormals();
    return this.add(g, x, y + h / 2, z, mat, opts);
  }

  /** Cylinder whose bottom sits at y. */
  cyl(
    rTop: number,
    rBot: number,
    h: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    seg = 10,
    opts?: PartOpts,
  ) {
    return this.add(new THREE.CylinderGeometry(rTop, rBot, h, round(seg)), x, y + h / 2, z, mat, opts);
  }

  sphere(
    r: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    opts?: PartOpts & { squash?: [number, number, number] },
  ) {
    const g = isAnime() ? new THREE.SphereGeometry(r, 24, 16) : new THREE.SphereGeometry(r, 10, 7);
    if (opts?.squash) g.scale(...opts.squash);
    return this.add(g, x, y, z, mat, opts);
  }

  /** Plane facing +Z (toward the camera) centred at (x, y, z). */
  panel(w: number, h: number, x: number, y: number, z: number, mat: THREE.Material, opts?: PartOpts) {
    return this.add(new THREE.PlaneGeometry(w, h), x, y, z, mat, { cast: false, ...opts });
  }

  /** Plane lying on the floor (facing +Y). */
  decal(w: number, d: number, x: number, y: number, z: number, mat: THREE.Material, opts?: PartOpts) {
    return this.add(new THREE.PlaneGeometry(w, d), x, y, z, mat, {
      cast: false,
      ...opts,
      rot: [-Math.PI / 2, 0, opts?.rot?.[2] ?? 0],
    });
  }

  /**
   * Name a point the story can hang a hotspot or an actor on. `face` is a local
   * yaw for actors (0 = toward the camera).
   */
  spot(name: string, x: number, y: number, z: number, opts: { reach?: number; face?: number } = {}) {
    this.spots[name] = { pos: this.here(x, y, z), face: this.yaw(opts.face ?? 0), reach: opts.reach ?? 2.9 };
    return this;
  }

  /** Add a light positioned in the current frame. */
  light(def: Omit<LightDef, "pos"> & { pos: [number, number, number] }) {
    this.lights.push({ ...def, pos: this.here(...def.pos) });
    return this;
  }

  /**
   * Place a Blender prop (see engine/models.ts) with its origin on the floor at
   * (x, y, z). Its geometry merges into the static buckets like any primitive.
   * `collide` adds its footprint as a blocker.
   */
  prop(id: PropId, x: number, y: number, z: number, rotY = 0, opts: { scale?: number; collide?: boolean } = {}) {
    const scale = opts.scale ?? 1;
    const [w, h, d] = PROP_SIZES[id];
    this.push(x, y, z, rotY);
    const meshes = propMeshes(id);
    if (meshes) {
      const sm = new THREE.Matrix4().makeScale(scale, scale, scale);
      for (const m of meshes) this.add(m.geometry.clone().applyMatrix4(sm), 0, 0, 0, m.material);
    } else {
      this.box(w * scale, h * scale, d * scale, 0, 0, 0, toon(C.grey1));
    }
    if (opts.collide) this.collide(0, 0, w * scale, d * scale);
    this.pop();
    return this;
  }

  /** Axis-aligned blocker in the current frame's local XZ. */
  collide(x: number, z: number, w: number, d: number) {
    const pts = [
      this.here(x - w / 2, 0, z - d / 2),
      this.here(x + w / 2, 0, z - d / 2),
      this.here(x - w / 2, 0, z + d / 2),
      this.here(x + w / 2, 0, z + d / 2),
    ];
    this.colliders.push({
      minX: Math.min(...pts.map((p) => p.x)),
      maxX: Math.max(...pts.map((p) => p.x)),
      minZ: Math.min(...pts.map((p) => p.z)),
      maxZ: Math.max(...pts.map((p) => p.z)),
    });
    return this;
  }

  build() {
    const group = new THREE.Group();
    group.name = "static-set";
    for (const b of this.buckets.values()) {
      const merged = mergeGeometries(b.geos, false);
      b.geos.forEach((g) => g.dispose());
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, b.material);
      mesh.castShadow = b.cast;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      // people baked into the set keep the lines between their inks
      if (b.material.userData.cel) numberPart(mesh, 0.06 + (group.children.length % 28) * 0.03);
      group.add(mesh);
    }
    return group;
  }
}

/** What is meant to be round is round when it is seen up close; a square post stays square. */
const round = (sides: number) => (isAnime() && sides > 6 ? Math.max(20, sides * 2) : sides);

/** Projects UVs from world position by dominant normal axis. */
function worldUV(g: THREE.BufferGeometry, su: number, sv: number) {
  const pos = g.getAttribute("position");
  const nor = g.getAttribute("normal");
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = nor.getX(i);
    const ny = nor.getY(i);
    const nz = nor.getZ(i);
    const ax = Math.abs(nx);
    const ay = Math.abs(ny);
    const az = Math.abs(nz);
    if (ay >= ax && ay >= az) {
      uv.setXY(i, x / su, -z / su);
    } else if (ax >= az) {
      uv.setXY(i, (nx > 0 ? -z : z) / su, y / sv);
    } else {
      uv.setXY(i, (nz > 0 ? x : -x) / su, y / sv);
    }
  }
  uv.needsUpdate = true;
}
