/**
 * World effects: what falls, rises, glitters, drifts and flies. A set lists them in
 * `fx`; WorldEffects.tsx builds and runs them. All motion is worked out on the graphics
 * card from a seed and the clock, so a thousand flakes cost no more than one, and
 * everything leans with the one wind in weather.ts.
 *
 * Sizes are in world units and are drawn as whole art pixels, never blurred. Colours
 * are inks from the palette; `boost` lifts them against the dark. Nothing here casts a
 * shadow or an outline.
 */
import * as THREE from "three";
import type { DryBox, FxDef } from "../core/types";
import { NO_OUTLINE } from "./layers";
import { C } from "./palette";
import { rig } from "./rig";
import { sampling } from "./samples";
import { rng } from "./textures";
import { sinceCue, wind } from "./weather";

export interface Effect {
  object: THREE.Object3D;
  update?: (t: number, dt: number) => void;
}

/** Shared by every effect; written once a frame by `tick`. */
const shared = {
  uTime: { value: 0 },
  uGust: { value: 0 },
  uWind: { value: wind.now },
  uDrift: { value: wind.drift },
  uBlown: { value: wind.blown },
  /** Middle of the box that falling things fill round the eye. */
  uFocus: { value: new THREE.Vector3() },
  /** Art pixels that one unit covers at distance one. */
  uLens: { value: 400 },
  /** How flat a circle on the ground looks to the eye. */
  uFlat: { value: 0.5 },
};

export function tick(t: number) {
  shared.uTime.value = t;
  shared.uGust.value = wind.gust;
  shared.uLens.value = rig.rtSize.y / (2 * Math.tan(THREE.MathUtils.degToRad(rig.camera.fov) / 2));
  const look = rig.camera.getWorldDirection(new THREE.Vector3());
  shared.uFlat.value = Math.max(0.16, Math.abs(look.y));
  // half a box length before the eye, on the ground
  shared.uFocus.value.copy(rig.camera.position).addScaledVector(look.setY(0).normalize(), 24).setY(0);
}

const HEAD = /* glsl */ `
uniform float uTime;
uniform float uGust;
uniform vec3 uWind;
uniform vec3 uDrift;
uniform vec3 uBlown;
uniform vec3 uFocus;
uniform float uLens;
uniform float uFlat;
/** Where the thing it follows is, how that moves, and its strength just now. */
uniform vec3 uAlong;
uniform vec3 uMoving;
uniform float uLevel;
attribute vec4 aSeed;
varying vec4 vSeed;
varying float vAlpha;
varying float vAge;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void hide() { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; }
float texels(float size, vec4 mv) { return max(1.0, floor(size * uLens / max(0.1, -mv.z) + 0.5)); }
`;

/** Under roofs nothing falls: up to eight boxes. */
const DRY = /* glsl */ `
uniform vec4 uDry[8];
uniform float uDryTop[8];
bool dry(vec3 p) {
  for (int i = 0; i < 8; i++)
    if (p.y < uDryTop[i] && p.x > uDry[i].x && p.x < uDry[i].y && p.z > uDry[i].z && p.z < uDry[i].w) return true;
  return false;
}
`;

const FALLING = /* glsl */ `
uniform vec3 uSize;
uniform vec3 uCorner;
uniform float uFollow;
uniform float uFall;
uniform float uSway;
uniform float uCarry;
vec3 fallen(vec4 s) {
  float v = uFall * (0.7 + 0.6 * s.w);
  float y = uCorner.y + mod(s.y * uSize.y - uTime * v, uSize.y);
  vec2 sway = uSway * vec2(sin(uTime * (0.6 + s.z) + s.x * 40.0), cos(uTime * (0.5 + s.x) + s.z * 40.0));
  vec2 p = s.xz * uSize.xz + uDrift.xz * uCarry * (0.6 + 0.8 * s.w) + sway;
  vec2 corner = mix(uCorner.xz, uFocus.xz - uSize.xz * 0.5, uFollow);
  p = corner + mod(p - corner, uSize.xz);
  return vec3(p.x, y, p.y);
}
`;

function seeds(n: number, seed: number, each = 1) {
  const r = rng(seed);
  const a = new Float32Array(n * each * 4);
  for (let i = 0; i < n; i++) {
    const s = [r(), r(), r(), r()];
    for (let j = 0; j < each; j++) a.set(s, (i * each + j) * 4);
  }
  return new THREE.BufferAttribute(a, 4);
}

function cloud(n: number, seed: number, extra: Record<string, THREE.BufferAttribute> = {}, each = 1) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * each * 3), 3));
  g.setAttribute("aSeed", seeds(n, seed, each));
  for (const [k, v] of Object.entries(extra)) g.setAttribute(k, v);
  return g;
}

function paint(
  vertexShader: string,
  fragmentShader: string,
  uniforms: Record<string, { value: unknown }>,
  additive = false,
) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uAlong: { value: new THREE.Vector3() },
      uMoving: { value: new THREE.Vector3() },
      uLevel: { value: 1 },
      ...uniforms,
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}

function free<T extends THREE.Object3D>(o: T) {
  o.layers.set(NO_OUTLINE);
  o.frustumCulled = false;
  o.renderOrder = 5;
  return o;
}

const ink = (c: string, boost = 1) => new THREE.Color(c).multiplyScalar(boost);

/** Four inks for things that come in several colours. */
function inks(list: string[], boost = 1) {
  return Array.from({ length: 4 }, (_, i) => ink(list[i % list.length]!, boost));
}

function dryBoxes(list: DryBox[] | undefined) {
  const boxes = Array.from({ length: 8 }, (_, i) => list?.[i]);
  return {
    uDry: { value: boxes.map((b) => (b ? new THREE.Vector4(b.minX, b.maxX, b.minZ, b.maxZ) : new THREE.Vector4())) },
    uDryTop: { value: boxes.map((b) => (b ? (b.top ?? 100) : -100)) },
  };
}

type Kind<K extends FxDef["kind"]> = Extract<FxDef, { kind: K }>;

/** The box things fall through: one that stays, or one that goes with the eye. */
function space(d: { box?: { min: THREE.Vector3; max: THREE.Vector3 }; height?: number }) {
  const size = d.box ? d.box.max.clone().sub(d.box.min) : new THREE.Vector3(64, d.height ?? 18, 52);
  return {
    uSize: { value: size },
    uCorner: { value: d.box ? d.box.min : new THREE.Vector3() },
    uFollow: { value: d.box ? 0 : 1 },
  };
}

// ------------------------------------------------------------------ falling

function rain(d: Kind<"rain">): Effect {
  const n = d.count ?? 900;
  const end = new Float32Array(n * 2).map((_, i) => i % 2);
  const mat = paint(
    /* glsl */ `${HEAD}${DRY}${FALLING}
    attribute float aEnd;
    uniform float uLength;
    void main() {
      vSeed = aSeed;
      vec3 p = fallen(aSeed);
      if (dry(p)) { hide(); return; }
      p += aEnd * uLength * (0.7 + 0.6 * aSeed.z) * normalize(vec3(-uWind.x * uCarry, uFall, -uWind.z * uCarry));
      vAlpha = uLevel * (1.0 - 0.6 * aEnd);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`,
    /* glsl */ `
    uniform vec3 uInk;
    uniform float uOpacity;
    uniform float uSamples;
    varying float vAlpha;
    // a line is one sample wide: drawn fine, it covers half its art pixel
    void main() { gl_FragColor = vec4(uInk, min(1.0, uOpacity * vAlpha * uSamples)); }`,
    {
      ...space(d),
      ...dryBoxes(d.dry),
      uSamples: sampling.uSamples,
      uFall: { value: d.fall ?? 26 },
      uSway: { value: 0 },
      uCarry: { value: 1.5 },
      uLength: { value: d.length ?? 1.1 },
      uInk: { value: ink(d.color ?? C.blue5, d.boost ?? 0.8) },
      uOpacity: { value: d.opacity ?? 0.5 },
    },
  );
  return {
    object: free(new THREE.LineSegments(cloud(n, 11, { aEnd: new THREE.BufferAttribute(end, 1) }, 2), mat)),
  };
}

/** Snow, petals, leaves, ash: anything light. `tumble` makes it turn over as it comes down. */
function drift(d: Kind<"drift">): Effect {
  const n = d.count ?? 300;
  const mat = paint(
    /* glsl */ `${HEAD}${DRY}${FALLING}
    uniform float uGrain;
    uniform float uTumble;
    void main() {
      vSeed = aSeed;
      vec3 p = fallen(aSeed);
      if (dry(p) || fract(aSeed.w * 7.31) > uLevel) { hide(); return; }
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      // right before the eye a flake would be a tile
      if (-mv.z < 7.0) { hide(); return; }
      float turned = abs(sin(uTime * (1.5 + 3.0 * aSeed.w) + aSeed.x * 30.0));
      vAge = turned;
      gl_PointSize = texels(uGrain * (0.7 + 0.6 * aSeed.z) * mix(1.0, 0.45 + 0.55 * turned, uTumble), mv);
      // things leave and land softly
      float h = (p.y - uCorner.y) / uSize.y;
      vAlpha = smoothstep(0.0, 0.03, h) * smoothstep(1.0, 0.9, h);
      gl_Position = projectionMatrix * mv;
    }`,
    /* glsl */ `
    uniform vec3 uInks[4];
    uniform float uTumble;
    uniform float uOpacity;
    varying vec4 vSeed;
    varying float vAlpha;
    varying float vAge;
    void main() {
      if (vAlpha < 0.5) discard;
      // near enough to have a shape, a leaf is a slanting lozenge, not a square
      vec2 q = gl_PointCoord * 2.0 - 1.0;
      if (uTumble > 0.5 && abs(q.x + q.y) * 0.9 + abs(q.x - q.y) * 0.45 > 1.2) discard;
      int i = int(vSeed.w * 3.999);
      vec3 c = i == 0 ? uInks[0] : i == 1 ? uInks[1] : i == 2 ? uInks[2] : uInks[3];
      // a leaf is darker on the side it turns away
      gl_FragColor = vec4(c * mix(1.0, 0.6 + 0.4 * step(0.5, vAge), uTumble), uOpacity);
    }`,
    {
      ...space(d),
      ...dryBoxes(d.dry),
      uFall: { value: d.fall ?? 1.2 },
      uSway: { value: d.sway ?? 0.5 },
      uCarry: { value: d.carry ?? 1 },
      uGrain: { value: d.size ?? 0.09 },
      uTumble: { value: d.tumble ? 1 : 0 },
      uInks: { value: inks(d.colors, d.boost ?? 1) },
      uOpacity: { value: d.opacity ?? 1 },
    },
  );
  return { object: free(new THREE.Points(cloud(n, d.seed ?? 21), mat)) };
}

/** Leaves and paper on the ground: they lie still, then a gust takes them along in hops. */
function litter(d: Kind<"litter">): Effect {
  const n = d.count ?? 60;
  const size = d.box.max.clone().sub(d.box.min);
  const mat = paint(
    /* glsl */ `${HEAD}
    uniform vec3 uSize;
    uniform vec3 uCorner;
    uniform float uGrain;
    void main() {
      vSeed = aSeed;
      // the heavier half stays until the gust is strong
      vec2 p = aSeed.xz * uSize.xz + uBlown.xz * (0.5 + aSeed.w);
      vec2 way = p;
      p = mod(p, uSize.xz);
      float hop = abs(sin((way.x + way.y) * (0.5 + aSeed.y) + aSeed.x * 20.0));
      float y = 0.06 + hop * uGust * (0.3 + 1.7 * aSeed.y);
      vec4 mv = modelViewMatrix * vec4(uCorner.x + p.x, uCorner.y + y, uCorner.z + p.y, 1.0);
      vAge = hop;
      gl_PointSize = texels(uGrain * (0.7 + 0.6 * aSeed.w), mv);
      // no sudden jump where the patch begins again
      vec2 edge = min(p, uSize.xz - p);
      vAlpha = step(0.6, min(edge.x, edge.y));
      gl_Position = projectionMatrix * mv;
    }`,
    /* glsl */ `
    uniform vec3 uInks[4];
    varying vec4 vSeed;
    varying float vAlpha;
    varying float vAge;
    void main() {
      if (vAlpha < 0.5) discard;
      vec2 q = gl_PointCoord * 2.0 - 1.0;
      if (abs(q.x + q.y) * 0.9 + abs(q.x - q.y) * 0.45 > 1.2) discard;
      int i = int(vSeed.z * 3.999);
      vec3 c = i == 0 ? uInks[0] : i == 1 ? uInks[1] : i == 2 ? uInks[2] : uInks[3];
      gl_FragColor = vec4(c * (0.7 + 0.3 * step(0.4, vAge)), 1.0);
    }`,
    {
      uSize: { value: size },
      uCorner: { value: d.box.min },
      uGrain: { value: d.size ?? 0.16 },
      uInks: { value: inks(d.colors, d.boost ?? 0.8) },
    },
  );
  return { object: free(new THREE.Points(cloud(n, d.seed ?? 31), mat)) };
}

// ------------------------------------------------------------- on the ground

/** Rings where drops meet water, or a crown of spray where they meet stone. */
function ripples(d: Kind<"ripples">): Effect {
  const n = d.count ?? 60;
  // each ring belongs to one puddle, the larger ones having more of them
  const r = rng(d.seed ?? 41);
  const area = d.on.map((p) => p.rx * p.rz);
  const all = area.reduce((a, b) => a + b, 0);
  const at = new Float32Array(n * 4);
  const high = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let pick = r() * all;
    let k = 0;
    while (k < area.length - 1 && (pick -= area[k]!) > 0) k++;
    const p = d.on[k]!;
    at.set([p.x, p.z, p.rx, p.rz], i * 4);
    high[i] = p.y ?? 0.03;
  }
  const mat = paint(
    /* glsl */ `${HEAD}
    attribute vec4 aPool;
    attribute float aLevel;
    uniform float uRate;
    uniform float uWide;
    void main() {
      vSeed = aSeed;
      float clock = uTime * uRate * (0.7 + 0.6 * aSeed.w) + aSeed.x * 7.0;
      float turn = floor(clock);
      vAge = fract(clock);
      float a = 6.2832 * hash(vec2(turn, aSeed.y));
      float r = sqrt(hash(vec2(aSeed.z, turn))) * 0.92;
      vec4 mv = modelViewMatrix * vec4(aPool.x + cos(a) * r * aPool.z, aLevel, aPool.y + sin(a) * r * aPool.w, 1.0);
      gl_PointSize = max(3.0, texels(uWide * (0.25 + 0.75 * vAge), mv));
      vAlpha = uLevel * (1.0 - vAge);
      gl_Position = projectionMatrix * mv;
    }`,
    /* glsl */ `
    uniform vec3 uInk;
    uniform float uFlat;
    uniform float uOpacity;
    varying float vAlpha;
    varying float vAge;
    void main() {
      vec2 p = (gl_PointCoord - 0.5) * vec2(2.0, 2.0 / uFlat);
      float r = length(p);
      if (r > 1.0 || r < 0.62) discard;
      gl_FragColor = vec4(uInk, uOpacity * vAlpha);
    }`,
    {
      uRate: { value: d.rate ?? 0.9 },
      uWide: { value: d.size ?? 0.8 },
      uInk: { value: ink(d.color ?? C.blue5, d.boost ?? 0.9) },
      uOpacity: { value: d.opacity ?? 0.7 },
    },
  );
  return {
    object: free(
      new THREE.Points(
        cloud(n, d.seed ?? 41, {
          aPool: new THREE.BufferAttribute(at, 4),
          aLevel: new THREE.BufferAttribute(high, 1),
        }),
        mat,
      ),
    ),
  };
}

/** Spray thrown up by rain all over the ground round the eye: one or two texels, gone at once. */
function spatter(d: Kind<"spatter">): Effect {
  const mat = paint(
    /* glsl */ `${HEAD}${DRY}
    uniform float uGround;
    void main() {
      float clock = uTime * (2.2 + 1.5 * aSeed.w) + aSeed.x * 9.0;
      float turn = floor(clock);
      float age = fract(clock);
      vec2 size = vec2(56.0, 44.0);
      vec2 corner = uFocus.xz - size * 0.5;
      vec2 p = vec2(hash(vec2(turn, aSeed.y)), hash(vec2(aSeed.z, turn))) * size;
      p = corner + mod(p - corner, size);
      vec3 q = vec3(p.x + (aSeed.w - 0.5) * age * 0.5, uGround + 0.35 * age * (1.0 - age) * 4.0 * aSeed.y, p.y);
      if (age > 0.45 || dry(q)) { hide(); return; }
      vec4 mv = modelViewMatrix * vec4(q, 1.0);
      gl_PointSize = texels(0.07, mv);
      vAlpha = uLevel * (1.0 - age * 2.0);
      gl_Position = projectionMatrix * mv;
    }`,
    /* glsl */ `
    uniform vec3 uInk;
    uniform float uOpacity;
    varying float vAlpha;
    void main() { gl_FragColor = vec4(uInk, uOpacity * vAlpha); }`,
    {
      ...dryBoxes(d.dry),
      uGround: { value: d.ground ?? 0.04 },
      uInk: { value: ink(d.color ?? C.blue5, d.boost ?? 1) },
      uOpacity: { value: d.opacity ?? 0.75 },
    },
  );
  return { object: free(new THREE.Points(cloud(d.count ?? 500, 51), mat)) };
}

/** Points of light on water or wet stone that wink on and off. */
function glints(d: Kind<"glints">): Effect {
  const mat = paint(
    /* glsl */ `${HEAD}
    uniform vec3 uSize;
    uniform vec3 uCorner;
    uniform float uPace;
    void main() {
      float wink = sin(uTime * uPace * (0.6 + aSeed.w) + aSeed.y * 60.0);
      if (wink < 0.86) { hide(); return; }
      vec4 mv = modelViewMatrix * vec4(uAlong + vec3(uCorner.x + aSeed.x * uSize.x, uCorner.y, uCorner.z + aSeed.z * uSize.z), 1.0);
      gl_PointSize = 1.0;
      vAlpha = uLevel * (wink - 0.86) / 0.14;
      gl_Position = projectionMatrix * mv;
    }`,
    /* glsl */ `
    uniform vec3 uInk;
    varying float vAlpha;
    void main() { gl_FragColor = vec4(uInk * vAlpha, 1.0); }`,
    {
      uSize: { value: d.box.max.clone().sub(d.box.min) },
      uCorner: { value: d.box.min },
      uPace: { value: d.pace ?? 1.6 },
      uInk: { value: ink(d.color ?? C.light, d.boost ?? 1.6) },
    },
    true,
  );
  return { object: free(new THREE.Points(cloud(d.count ?? 120, d.seed ?? 61), mat)) };
}

// ------------------------------------------------------------------- rising

/** Smoke, steam, exhaust, incense: puffs that climb, spread and lean with the wind. */
function plume(d: Kind<"plume">): Effect {
  const each = d.count ?? 18;
  const n = each * d.at.length;
  const from = new Float32Array(n * 3);
  const phase = new Float32Array(n);
  d.at.forEach((p, i) => {
    for (let j = 0; j < each; j++) {
      from.set([p.x, p.y, p.z], (i * each + j) * 3);
      phase[i * each + j] = j / each;
    }
  });
  const mat = paint(
    /* glsl */ `${HEAD}
    attribute vec3 aFrom;
    attribute float aPhase;
    uniform float uHigh;
    uniform float uPace;
    uniform float uWide;
    uniform float uGrain;
    uniform float uLean;
    uniform float uPulse;
    void main() {
      vSeed = aSeed;
      float u = fract(aPhase + uTime * uPace * (0.9 + 0.2 * aSeed.w));
      vAge = u;
      float spread = uWide * (0.12 + 0.88 * u);
      vec3 p = aFrom + uAlong - uMoving * (u / uPace);
      p.y += uHigh * u * (0.85 + 0.3 * aSeed.y);
      p.xz += uWind.xz * uLean * u * u;
      p.x += spread * (0.5 * sin(uTime * 0.7 + aSeed.x * 9.0 + u * 5.0) + (aSeed.z - 0.5));
      p.z += spread * (aSeed.x - 0.5);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_PointSize = texels(uGrain * (0.35 + 0.65 * u), mv);
      vAlpha = sin(3.1416 * min(1.0, u * 1.05 + 0.06)) * mix(1.0, step(0.0, sin(uTime * 0.9 + aFrom.x)), uPulse) * uLevel;
      gl_Position = projectionMatrix * mv;
    }`,
    /* glsl */ `
    uniform vec3 uInk;
    uniform float uOpacity;
    varying float vAlpha;
    void main() {
      vec2 p = gl_PointCoord * 2.0 - 1.0;
      // no disc: the edge breaks up into a stipple on the art pixels
      float body = 1.0 - dot(p, p);
      ivec2 g = ivec2(gl_FragCoord.xy) & 1;
      float grain = g.x == g.y ? (g.x == 0 ? 0.12 : 0.36) : (g.x == 0 ? 0.6 : 0.0);
      if (body < grain) discard;
      gl_FragColor = vec4(uInk, uOpacity * vAlpha * (0.5 + 0.5 * body));
    }`,
    {
      uHigh: { value: d.height ?? 2.5 },
      uPace: { value: d.pace ?? 0.16 },
      uWide: { value: d.width ?? 0.4 },
      uGrain: { value: d.size ?? 0.3 },
      uLean: { value: d.lean ?? 1 },
      uPulse: { value: d.pulse ? 1 : 0 },
      uInk: { value: ink(d.color ?? C.grey5, d.boost ?? 0.7) },
      uOpacity: { value: d.opacity ?? 0.28 },
    },
  );
  return {
    object: free(
      new THREE.Points(
        cloud(n, d.seed ?? 71, {
          aFrom: new THREE.BufferAttribute(from, 3),
          aPhase: new THREE.BufferAttribute(phase, 1),
        }),
        mat,
      ),
    ),
  };
}

/** Moths, flies, midges, sparks: specks that circle a point. */
function swarm(d: Kind<"swarm">): Effect {
  const each = d.count ?? 7;
  const n = each * d.at.length;
  const from = new Float32Array(n * 3);
  d.at.forEach((p, i) => {
    for (let j = 0; j < each; j++) from.set([p.x, p.y, p.z], (i * each + j) * 3);
  });
  const mat = paint(
    /* glsl */ `${HEAD}
    attribute vec3 aFrom;
    uniform float uRadius;
    uniform float uPace;
    void main() {
      float t = uTime * uPace * (0.7 + 0.6 * aSeed.w);
      vec3 o = vec3(sin(t * 1.3 + aSeed.x * 40.0), 0.6 * sin(t * 1.9 + aSeed.y * 40.0), cos(t * 1.1 + aSeed.z * 40.0));
      vec4 mv = modelViewMatrix * vec4(aFrom + uAlong + o * uRadius * (0.35 + 0.65 * aSeed.y), 1.0);
      gl_PointSize = texels(0.07, mv);
      // wings flash as they turn
      vAlpha = 0.45 + 0.55 * step(0.0, sin(t * 17.0 + aSeed.x * 50.0));
      gl_Position = projectionMatrix * mv;
    }`,
    /* glsl */ `
    uniform vec3 uInk;
    varying float vAlpha;
    void main() { gl_FragColor = vec4(uInk, vAlpha); }`,
    {
      uRadius: { value: d.radius ?? 0.8 },
      uPace: { value: d.pace ?? 1.6 },
      uInk: { value: ink(d.color ?? C.light, d.boost ?? 1) },
    },
  );
  return {
    object: free(new THREE.Points(cloud(n, d.seed ?? 81, { aFrom: new THREE.BufferAttribute(from, 3) }), mat)),
  };
}

// -------------------------------------------------------------------- light

/** A beam with dust in it: the opening's rectangle drawn out along the way the light falls. */
function shaft(d: Kind<"shaft">): Effect {
  const [a, b, c, e] = d.from;
  const verts: number[] = [];
  const uv: number[] = [];
  const quad = (p: THREE.Vector3, q: THREE.Vector3) => {
    const p2 = p.clone().add(d.along);
    const q2 = q.clone().add(d.along);
    for (const [v, u, w] of [
      [p, 0, 0],
      [q, 1, 0],
      [q2, 1, 1],
      [p, 0, 0],
      [q2, 1, 1],
      [p2, 0, 1],
    ] as const) {
      verts.push(v.x, v.y, v.z);
      uv.push(u, w);
    }
  };
  // the four sides, and two sheets through the middle so that it has a body from any side
  quad(a, b);
  quad(b, c);
  quad(c, e);
  quad(e, a);
  quad(a.clone().lerp(b, 0.5), c.clone().lerp(e, 0.5));
  quad(b.clone().lerp(c, 0.5), e.clone().lerp(a, 0.5));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  // Adding light alone turns dark wood grey. Most of a beam therefore brightens what lies
  // behind it in its own colour, and only a little is laid over it as lit dust.
  const uniforms = {
    uAlong: { value: new THREE.Vector3() },
    uMoving: { value: new THREE.Vector3() },
    uLevel: { value: 1 },
    uInk: { value: ink(d.color ?? C.light) },
    uStrength: { value: d.strength ?? 0.035 },
  };
  const beam = (share: string) =>
    paint(
      /* glsl */ `
    uniform vec3 uAlong;
    varying vec2 vUv;
    varying vec3 vAt;
    void main() {
      vUv = uv;
      vAt = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position + uAlong, 1.0);
    }`,
      /* glsl */ `
    uniform vec3 uInk;
    uniform float uStrength;
    uniform float uTime;
    uniform float uLevel;
    varying vec2 vUv;
    varying vec3 vAt;
    void main() {
      float slow = 0.75 + 0.25 * sin(vAt.x * 1.7 + vAt.y * 2.3 + uTime * 0.25) * sin(vAt.z * 1.3 - uTime * 0.18);
      float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
      float fade = smoothstep(0.0, 0.1, vUv.y) * (1.0 - vUv.y) * (0.6 + 0.4 * edge);
      gl_FragColor = vec4(uInk * uStrength * uLevel * fade * slow * ${share}, 1.0);
    }`,
      uniforms,
      true,
    );
  // several sheets of it lie behind one another, so each may only lift a little
  const strength = uniforms.uStrength.value;
  const lift = beam(((0.45 * (1 - Math.exp(-20 * strength))) / strength).toFixed(3));
  lift.blending = THREE.CustomBlending;
  lift.blendSrc = THREE.DstColorFactor;
  lift.blendDst = THREE.OneFactor;
  const object = free(new THREE.Mesh(g, beam("0.4")));
  object.add(free(new THREE.Mesh(g, lift)));
  return { object };
}

/** The bloom round a lamp in damp or dusty air, in three steps. */
function halo(d: Kind<"halo">): Effect {
  const from = new Float32Array(d.at.length * 3);
  d.at.forEach((p, i) => from.set([p.x, p.y, p.z], i * 3));
  const mat = paint(
    /* glsl */ `${HEAD}
    attribute vec3 aFrom;
    uniform float uRadius;
    uniform float uWaver;
    void main() {
      vec4 mv = modelViewMatrix * vec4(aFrom + uAlong, 1.0);
      gl_PointSize = texels(uRadius * 2.0, mv);
      vAlpha = uLevel * (1.0 - uWaver * (0.5 + 0.5 * sin(uTime * 5.0 + aSeed.x * 40.0) * sin(uTime * 2.3 + aSeed.y * 40.0)));
      gl_Position = projectionMatrix * mv;
    }`,
    /* glsl */ `
    uniform vec3 uInk;
    uniform float uStrength;
    varying float vAlpha;
    void main() {
      float r = length(gl_PointCoord * 2.0 - 1.0);
      if (r > 1.0) discard;
      float step3 = r < 0.34 ? 1.0 : r < 0.64 ? 0.5 : 0.2;
      gl_FragColor = vec4(uInk * uStrength * step3 * vAlpha, 1.0);
    }`,
    {
      uRadius: { value: d.radius ?? 1.6 },
      uWaver: { value: d.waver ?? 0.1 },
      uInk: { value: ink(d.color ?? C.brass3) },
      uStrength: { value: d.strength ?? 0.16 },
    },
    true,
  );
  return {
    object: free(
      new THREE.Points(cloud(d.at.length, d.seed ?? 91, { aFrom: new THREE.BufferAttribute(from, 3) }), mat),
    ),
  };
}

// -------------------------------------------------------------------- birds

/** Birds wheeling overhead: a body and two wings of a few texels, beating and gliding. */
function flock(d: Kind<"flock">): Effect {
  const n = d.count ?? 9;
  const mat = paint(
    /* glsl */ `${HEAD}
    uniform vec3 uMiddle;
    uniform vec3 uReach;
    uniform float uPace;
    uniform float uSpan;
    void main() {
      vSeed = aSeed;
      float a = uTime * uPace * (0.85 + 0.3 * aSeed.w) + aSeed.x * uReach.y;
      vec3 p = uMiddle + uAlong + vec3(cos(a) * uReach.x * (0.7 + 0.5 * aSeed.y), (aSeed.z - 0.5) * 3.0 + sin(a * 2.0 + aSeed.y * 6.0), sin(a) * uReach.z * (0.7 + 0.5 * aSeed.z));
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_PointSize = max(3.0, texels(uSpan, mv));
      // some beats, then a glide
      float phase = uTime * 7.0 + aSeed.x * 30.0;
      vAge = sin(uTime * 0.8 + aSeed.y * 20.0) > 0.2 ? 0.5 : 0.5 + 0.5 * sin(phase);
      gl_Position = projectionMatrix * mv;
    }`,
    /* glsl */ `
    uniform vec3 uInk;
    varying float vAge;
    void main() {
      vec2 p = gl_PointCoord * 2.0 - 1.0;
      // wings: a shallow V that opens upward and downward
      float wing = (vAge - 0.5) * 1.3;
      float y = -p.y - wing * abs(p.x) + 0.1;
      if (abs(y) > 0.2 - 0.1 * abs(p.x)) discard;
      gl_FragColor = vec4(uInk, 1.0);
    }`,
    {
      uMiddle: { value: d.at },
      uReach: { value: new THREE.Vector3(d.reach ?? 14, d.scattered === false ? 1.6 : 6.28, d.reach ?? 14) },
      uPace: { value: d.pace ?? 0.35 },
      uSpan: { value: d.size ?? 0.8 },
      uInk: { value: ink(d.color ?? C.grey1) },
    },
  );
  return { object: free(new THREE.Points(cloud(n, d.seed ?? 101), mat)) };
}

/**
 * Pigeons on the ground. They walk and peck, burst up when the detective comes near,
 * wheel once, and settle again when he has gone. `startled` tells the sound.
 */
function pigeons(d: Kind<"pigeons">, startled: () => void): Effect {
  const n = d.count ?? 12;
  const r = rng(d.seed ?? 111);
  const plain = (c: string) => new THREE.MeshToonMaterial({ color: c });
  const body = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.16, 7, 5).scale(0.9, 0.85, 1.35),
    plain("#ffffff"),
    n,
  );
  // a town flock is of all sorts: slate, blue-grey, a rusty one, a pale one
  const coats = (d.colors ?? [C.grey1, C.grey2, C.grey2, C.grey3, C.blue3, C.wood4, C.grey5]).map(
    (c) => new THREE.Color(c),
  );
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 6, 4), plain(C.blue2), n);
  const wing = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.03, 0.24), plain(C.grey3), n * 2);
  const group = new THREE.Group();
  group.add(body, head, wing);
  for (const m of [body, head, wing]) {
    m.frustumCulled = false;
    m.castShadow = m === body;
  }
  let last = Infinity;
  const birds = Array.from({ length: n }, () => {
    const a = r() * 6.283;
    const s = Math.sqrt(r()) * (d.radius ?? 3);
    return {
      home: new THREE.Vector3(d.at.x + Math.cos(a) * s, d.at.y, d.at.z + Math.sin(a) * s),
      yaw: r() * 6.283,
      seed: r(),
      /** Seconds since it took off, or -1 on the ground. */
      up: -1,
      /** Seconds until its neighbours' alarm reaches it; 0 when calm. */
      fright: 0,
    };
  });
  birds.forEach((b, i) => body.setColorAt(i, coats[Math.floor(b.seed * coats.length)]!));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  const none = new THREE.Vector3(0.001, 0.001, 0.001);
  const FLIGHT = 9;
  return {
    object: group,
    update(t, dt) {
      const him = rig.target;
      let burst = 0;
      // called up by the story: all of them, from the middle outwards
      const since = d.cue ? sinceCue(d.cue) : Infinity;
      const called = since < last && since < 1;
      last = since;
      const near = d.at.distanceTo(him) < (d.radius ?? 3) + 5;
      birds.forEach((b, i) => {
        const close = Math.hypot(b.home.x - him.x, b.home.z - him.z);
        if (b.fright > 0 && (b.fright -= dt) <= 0 && b.up < 0) {
          b.up = 0;
          burst++;
        }
        if (called && b.up < 0) b.fright = 0.02 + b.home.distanceTo(d.at) * 0.08;
        if (b.up < 0 && close < 2.6 + b.seed * 1.2) {
          b.up = b.seed * 0.02;
          b.fright = 0;
          burst++;
          // one goes up and its neighbours follow, and theirs after them
          for (const o of birds) {
            const gap = o.home.distanceTo(b.home);
            if (o.up < 0 && o.fright <= 0 && gap < 3.2) o.fright = 0.04 + gap * 0.09 + o.seed * 0.1;
          }
        } else if (b.up >= 0) {
          b.up += dt;
          // it comes down only where nobody stands
          if (b.up > FLIGHT + b.seed * 3) b.up = near && close < 5 ? FLIGHT * 0.5 : -1;
        }
        const flying = b.up >= 0;
        if (flying) {
          const u = Math.min(1, b.up / (FLIGHT + b.seed * 3));
          const high = Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.6 * (6 + b.seed * 4);
          const a = b.yaw + u * 7.5;
          const far = Math.sin(Math.PI * u) * (7 + b.seed * 5);
          p.set(b.home.x + Math.cos(a) * far, b.home.y + 0.2 + high, b.home.z + Math.sin(a) * far * 0.7);
          e.set(0, -a, 0);
        } else {
          // a few steps, a stop, a peck
          const s = Math.floor(t * 0.5 + b.seed * 10);
          const step = Math.sin(s * 12.9 + b.seed * 78) * 0.35;
          p.set(b.home.x + step, b.home.y + 0.2, b.home.z + Math.cos(s * 7.7 + b.seed * 31) * 0.35);
          e.set(0, b.yaw + s * 1.3 * (b.seed > 0.5 ? 1 : -1), 0);
        }
        q.setFromEuler(e);
        body.setMatrixAt(i, m.compose(p, q, one));
        const peck = !flying && Math.sin(t * 3 + b.seed * 40) > 0.6 ? -0.16 : 0.13;
        const forward = new THREE.Vector3(0, peck, 0.22).applyQuaternion(q);
        head.setMatrixAt(i, m.compose(forward.add(p), q, one));
        const beat = Math.sin(t * 26 + b.seed * 9) * 0.9;
        for (const side of [0, 1]) {
          const sign = side ? 1 : -1;
          const wq = q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, sign * beat)));
          const wp = new THREE.Vector3(sign * 0.24, 0.05 + 0.1 * beat, 0).applyQuaternion(q).add(p);
          wing.setMatrixAt(i * 2 + side, m.compose(wp, wq, flying ? one : none));
        }
      });
      for (const mesh of [body, head, wing]) mesh.instanceMatrix.needsUpdate = true;
      if (burst > 0) startled();
    },
  };
}

// --------------------------------------------------- puffs made as things happen

const POOL = 256;
const pool = (() => {
  const g = new THREE.BufferGeometry();
  const attr = (n: number) => new THREE.BufferAttribute(new Float32Array(POOL * n), n).setUsage(THREE.DynamicDrawUsage);
  const born = attr(2).copyArray(new Float32Array(POOL * 2).fill(-100));
  const a = { position: attr(3), aVel: attr(3), aBorn: born, aLook: attr(4) };
  for (const [k, v] of Object.entries(a)) g.setAttribute(k, v);
  const mat = paint(
    /* glsl */ `
    uniform float uTime;
    uniform float uLens;
    uniform vec3 uWind;
    attribute vec3 aVel;
    attribute vec2 aBorn;
    attribute vec4 aLook;
    varying vec4 vLook;
    varying float vAlpha;
    void main() {
      float age = (uTime - aBorn.x) / max(0.01, aBorn.y);
      if (age < 0.0 || age > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
      float s = age * aBorn.y;
      vec3 p = position + aVel * s * (1.0 - 0.4 * age) + uWind * 0.35 * s * s;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_PointSize = max(1.0, floor(aLook.w * (0.4 + 0.8 * age) * uLens / max(0.1, -mv.z) + 0.5));
      vAlpha = 1.0 - age;
      vLook = aLook;
      gl_Position = projectionMatrix * mv;
    }`,
    /* glsl */ `
    varying vec4 vLook;
    varying float vAlpha;
    void main() {
      vec2 p = gl_PointCoord * 2.0 - 1.0;
      float body = 1.0 - dot(p, p);
      ivec2 g = ivec2(gl_FragCoord.xy) & 1;
      if (body < (g.x == g.y ? 0.1 : 0.4) && vLook.w > 0.1) discard;
      gl_FragColor = vec4(vLook.rgb, 0.5 * vAlpha);
    }`,
    {},
  );
  return { points: free(new THREE.Points(g, mat)), a, next: 0 };
})();

/** One puff at `at`, moving off at `vel`. */
export function puff(at: THREE.Vector3, vel: THREE.Vector3, color: THREE.Color, size: number, life: number) {
  const i = pool.next++ % POOL;
  pool.a.position.setXYZ(i, at.x, at.y, at.z);
  pool.a.aVel.setXYZ(i, vel.x, vel.y, vel.z);
  pool.a.aBorn.setXY(i, shared.uTime.value, life);
  pool.a.aLook.setXYZW(i, color.r, color.g, color.b, size);
  for (const v of Object.values(pool.a)) v.needsUpdate = true;
}
export const puffs = pool.points;

const BREATH = ink(C.grey6, 0.8);
const UNDERFOOT = {
  dust: { ink: ink(C.grey5, 0.7), size: 0.3, life: 0.9, n: 2, up: 0.5 },
  wet: { ink: ink(C.blue5, 0.9), size: 0.07, life: 0.35, n: 4, up: 1.6 },
  snow: { ink: ink(C.grey6, 0.9), size: 0.12, life: 0.6, n: 3, up: 0.8 },
} as const;
const v = new THREE.Vector3();
const w = new THREE.Vector3();

/** Breath on cold air, from in front of a face that looks along `yaw`. */
export function breathe(face: THREE.Vector3, yaw: number) {
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  for (let i = 0; i < 3; i++) {
    v.set(face.x + fx * 0.28, face.y, face.z + fz * 0.28);
    w.set(fx * (0.35 + i * 0.12), 0.18 + i * 0.05, fz * (0.35 + i * 0.12));
    puff(v, w, BREATH, 0.2 + i * 0.05, 1.1 + i * 0.2);
  }
}

/** What a step throws up. */
export function tread(kind: keyof typeof UNDERFOOT, at: THREE.Vector3) {
  const u = UNDERFOOT[kind];
  for (let i = 0; i < u.n; i++) {
    const a = Math.random() * 6.283;
    v.set(at.x + Math.cos(a) * 0.12, at.y + 0.06, at.z + Math.sin(a) * 0.12);
    w.set(Math.cos(a) * 0.4, u.up * (0.6 + 0.6 * Math.random()), Math.sin(a) * 0.4);
    puff(v, w, u.ink, u.size, u.life);
  }
}

// ---------------------------------------------------------------------------

function make(d: FxDef, startled: () => void): Effect {
  switch (d.kind) {
    case "rain":
      return rain(d);
    case "drift":
      return drift(d);
    case "litter":
      return litter(d);
    case "ripples":
      return ripples(d);
    case "spatter":
      return spatter(d);
    case "glints":
      return glints(d);
    case "plume":
      return plume(d);
    case "swarm":
      return swarm(d);
    case "shaft":
      return shaft(d);
    case "halo":
      return halo(d);
    case "flock":
      return flock(d);
    case "pigeons":
      return pigeons(d, startled);
  }
}

/** An effect with its life: its strength over time and the thing it goes along with. */
export function buildEffect(d: FxDef, startled: () => void): Effect {
  const e = make(d, startled);
  if (!d.level && !d.follow) return e;
  const mat = (e.object as THREE.Mesh).material;
  if (!(mat instanceof THREE.ShaderMaterial)) return e;
  const { uAlong, uMoving, uLevel } = mat.uniforms;
  const at = new THREE.Vector3();
  const step = new THREE.Vector3();
  let first = true;
  return {
    object: e.object,
    update(t, dt) {
      e.update?.(t, dt);
      if (d.level) {
        uLevel!.value = Math.max(0, d.level(t));
        e.object.visible = uLevel!.value > 0.01;
      }
      if (!d.follow) return;
      d.follow.getWorldPosition(at);
      step.copy(at).sub(uAlong!.value);
      // jumped back to its start: do not drag the smoke across the scene
      if (first || step.length() > 6 || dt <= 0) uMoving!.value.set(0, 0, 0);
      else uMoving!.value.lerp(step.divideScalar(dt), Math.min(1, dt * 4));
      uAlong!.value.copy(at);
      first = false;
    },
  };
}

/** Give back what an effect holds on the graphics card. */
export function dropEffect(e: Effect) {
  e.object.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
    if (o instanceof THREE.InstancedMesh) o.dispose();
  });
}
