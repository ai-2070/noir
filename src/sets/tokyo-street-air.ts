/**
 * The air over Shibuya crossing: light hanging in the wet round signs, rain caught
 * in the headlamps, spray off the wheels, a train's windows running over the road,
 * and the umbrella that a gust takes from somebody. Rain, spatter, rings, steam and
 * haze themselves are the engine's (docs/EFFECTS.md). OWNER: the Tokyo lane.
 */
import * as THREE from "three";
import { puff } from "../engine/effects";
import { toonGradient } from "../engine/materials";
import { NO_OUTLINE } from "../engine/layers";
import { C } from "../engine/palette";
import { rig } from "../engine/rig";
import { wind } from "../engine/weather";
import * as T from "./tokyo-street-textures";

const additive = (map: THREE.Texture, color: THREE.ColorRepresentation = "#ffffff", strength = 1) => {
  const m = new THREE.MeshBasicMaterial({
    map,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  m.color.set(color).multiplyScalar(strength);
  return m;
};

const airy = <M extends THREE.Object3D>(o: M) => {
  o.layers.set(NO_OUTLINE);
  o.renderOrder = 4;
  return o;
};

/** Light in the wet air round a lamp or a sign, in three flat steps, facing the camera. */
export function bloom(x: number, y: number, z: number, radius: number, color: string, strength: number, flat = 1) {
  const m = airy(
    new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2 * flat), additive(T.disc(), color, strength)),
  );
  m.position.set(x, y, z);
  return m;
}

/** The same round a screen whose frame is `w` by `h`: its colour is set as the picture changes. */
export function screenAir(x: number, y: number, z: number, w: number, h: number) {
  const m = airy(new THREE.Mesh(new THREE.PlaneGeometry(w / 0.62, h / 0.57), additive(T.screenGlow())));
  m.position.set(x, y, z);
  return m;
}

/** Rain seen in the light of a pair of lamps: a wedge standing along +x from the bumper. */
export function litRain() {
  const map = T.beamRain();
  const mat = additive(map, C.light, 0.42);
  const wedge = (z: number) => {
    const g = new THREE.BufferGeometry();
    const len = 11;
    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([0, 0.7, z, len, 0.05, z, len, 3.3, z, 0, 0.7, z, len, 3.3, z, 0, 1.3, z], 3),
    );
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0.21, 1, 0, 1, 1, 0, 0.21, 1, 1, 0, 0.4], 2));
    return g;
  };
  const sheets = [wedge(-1.05), wedge(1.05)];
  return {
    /** For one vehicle, its nose at x = `nose`. */
    at(nose: number) {
      const g = new THREE.Group();
      for (const s of sheets) g.add(airy(new THREE.Mesh(s, mat)));
      g.position.x = nose;
      return g;
    },
    update(t: number) {
      map.offset.set((t * 0.9) % 1, (t * 5.5) % 1);
    },
  };
}

const SPRAY = new THREE.Color(C.blue4).multiplyScalar(0.6);
const at = new THREE.Vector3();
const go = new THREE.Vector3();
/** Water thrown up behind a wheel, for a vehicle at (x, z) heading (ux, uz). */
export function spray(x: number, z: number, ux: number, uz: number, back: number) {
  const s = Math.random() < 0.5 ? -1 : 1;
  at.set(x - ux * back - uz * s * 1.3, 0.25, z - uz * back + ux * s * 1.3);
  go.set(-ux * 1.4 - uz * s * 0.9, 1.5 + Math.random(), -uz * 1.4 + ux * s * 0.9);
  puff(at, go, SPRAY, 0.16 + Math.random() * 0.16, 0.5);
}

/**
 * The windows of a passing train, thrown down on the wet road at the side: a row of
 * warm patches as long as the train, fixed under it. `length` along x, reaching from
 * `near` to `far` on the -z side.
 */
export function windowsOnRoad(length: number, near: number, far: number) {
  const g = new THREE.PlaneGeometry(length, far - near);
  g.rotateX(-Math.PI / 2);
  // each patch slants away from the train, as light through a window does
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0) p.setX(i, p.getX(i) + 5);
  const map = T.trainWindows();
  map.repeat.set(length / 3.75 / 4, 1);
  const m = airy(new THREE.Mesh(g, additive(map, C.skin1, 0.6)));
  m.position.set(0, 0, -(near + far) / 2);
  m.frustumCulled = false;
  return m;
}

/**
 * Once in a while a gust takes an umbrella out of somebody's hand: it goes up over
 * the heads, turns over, comes down on the road and is rolled along until it lies
 * still. It keeps clear of the detective.
 */
export function strayUmbrella(geometry: THREE.BufferGeometry) {
  const own = geometry.clone();
  own.translate(0.12, -3.2, -0.12);
  const mesh = new THREE.Mesh(
    own,
    new THREE.MeshToonMaterial({
      vertexColors: true,
      color: C.red5,
      emissive: C.red3,
      gradientMap: toonGradient(),
      side: THREE.DoubleSide,
    }),
  );
  mesh.visible = false;
  mesh.frustumCulled = false;
  const v = new THREE.Vector3();
  const spin = new THREE.Vector3();
  let since = 100;
  let landed = 0;
  return {
    mesh,
    update(dt: number) {
      since += dt;
      const p = mesh.position;
      if (since > 38 && wind.gust > 0.5) {
        since = landed = 0;
        const side = Math.sign(wind.now.x) || 1;
        // from the thick of the crossing, upwind of where he is looking
        p.set(rig.target.x - side * 13, 3.4, Math.min(-8.6, Math.max(-39, rig.target.z - 5.5)));
        v.set(side * 3.4, 5.6, 0);
        spin.set(2.1, 1.2, -side * 3.4);
        mesh.rotation.set(0, 0, 0);
        mesh.visible = true;
      }
      if (!mesh.visible) return;
      if (since > 34 && Math.hypot(p.x - rig.target.x, p.z - rig.target.z) > 30) mesh.visible = false;
      if (landed > 6) return;
      const near = Math.hypot(p.x - rig.target.x, p.z - rig.target.z);
      if (p.y > 0.95 || v.y > 0) {
        // broad side to the wind it is carried, edge on it drops
        const held = 0.5 + 0.5 * Math.cos(mesh.rotation.z);
        v.x += (wind.now.x * 1.7 - v.x) * 0.9 * dt;
        v.z += (wind.now.z * 1.4 - v.z) * 0.9 * dt;
        v.y += (-5.4 + 4.2 * held * wind.gust) * dt;
        if (near < 4) v.z -= 9 * dt;
      } else {
        landed += dt;
        p.y = 0.9;
        v.y = 0;
        const drag = Math.exp(-1.1 * dt);
        v.x = v.x * drag + wind.now.x * wind.gust * 0.6 * dt;
        v.z *= drag;
        spin.multiplyScalar(drag);
        // it comes to rest on its rim and the end of its handle
        mesh.rotation.z += (Math.round((mesh.rotation.z - 1.9) / 6.283) * 6.283 + 1.9 - mesh.rotation.z) * 1.6 * dt;
        mesh.rotation.x += (Math.round(mesh.rotation.x / 6.283) * 6.283 - mesh.rotation.x) * 1.6 * dt;
      }
      p.addScaledVector(v, dt);
      mesh.rotation.x += spin.x * dt;
      mesh.rotation.y += spin.y * dt;
      mesh.rotation.z += spin.z * dt;
    },
  };
}
