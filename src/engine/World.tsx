import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { LightDef, SetDef, WindowDef } from "../core/types";
import { WorldEffects } from "./WorldEffects";
import { hang } from "./anime/surface";
import { isAnime } from "./look";
import { C } from "./palette";
import { NO_OUTLINE } from "./layers";
import { bulbFlicker, neonFlicker } from "./rig";

const NIGHT_FILL = { sky: "#46557a", ground: "#24182a", intensity: 3.2 };

/** Renders one set. Mount with a key so switching sets remounts it. */
export function World({ def }: { def: SetDef }) {
  const fill = def.fill ?? NIGHT_FILL;
  const gl = useThree((s) => s.gl);
  // before the first frame; an effect, because the compiler drops a memo nobody reads
  useLayoutEffect(() => hang(gl, def.group, isAnime()), [gl, def]);
  useFrame(({ clock }, delta) => def.animate?.(clock.elapsedTime, Math.min(delta, 0.05)));
  return (
    <>
      <color attach="background" args={[C.ink1]} />
      <hemisphereLight args={[fill.sky, fill.ground, fill.intensity]} />
      <primitive object={def.group} />
      {def.occluders?.map((o, i) => (
        <MoonOccluder key={i} pos={o.pos} size={o.size} />
      ))}
      {def.windows.map((w, i) => (
        <CityWindow key={i} def={w} />
      ))}
      {def.lights.map((l, i) => (
        <SceneLight key={i} def={l} index={i} />
      ))}
      {def.dust?.map((d, i) => (
        <DustMotes key={i} {...d} />
      ))}
      {def.smoke?.map((o, i) => (
        <Smoke key={i} origin={o} />
      ))}
      <WorldEffects def={def} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Lights
// ---------------------------------------------------------------------------

/**
 * The cutaway has no ceiling, so low moonlight would pour in over the back
 * wall. This slab extends that wall upward, but only in shadow maps: it
 * writes no colour or depth, and sits on the no-outline layer so the normal
 * pass skips it. (three filters shadow casters by the *view* camera's layers.)
 */
function MoonOccluder({ pos, size }: { pos: THREE.Vector3; size: THREE.Vector3 }) {
  const ref = useRef<THREE.Mesh>(null);
  useEffect(() => ref.current?.layers.set(NO_OUTLINE), []);
  return (
    <mesh ref={ref} position={pos} castShadow>
      <boxGeometry args={[size.x, size.y, size.z]} />
      <meshBasicMaterial colorWrite={false} depthWrite={false} />
    </mesh>
  );
}

/** Venetian-blind stripes for the moon's cookie. */
function blindsCookie() {
  const S = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = "#fff";
  // ~ one slat per 0.3u at the window; the frustum spans ~7u there
  for (let y = 0; y < S; y += 8) ctx.fillRect(0, y, S, 5);
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

function SceneLight({ def, index }: { def: LightDef; index: number }) {
  const ref = useRef<THREE.PointLight & THREE.SpotLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const cookie = useMemo(() => (def.cookie === "blinds" ? blindsCookie() : null), [def.cookie]);
  useEffect(() => () => cookie?.dispose(), [cookie]);

  useEffect(() => {
    const l = ref.current;
    if (!l) return;
    l.shadow.bias = -0.0015;
    l.shadow.normalBias = 0.02;
    if (def.kind === "spot") {
      target.position.copy(def.target ?? new THREE.Vector3());
      target.updateMatrixWorld();
      l.target = target;
      l.map = cookie;
      l.shadow.mapSize.setScalar((def.shadowMap ?? 1024) * (isAnime() ? 2 : 1));
      l.shadow.camera.near = 10;
      l.shadow.camera.far = def.shadowFar ?? 60;
      l.shadow.bias = -0.0004;
    } else {
      l.shadow.mapSize.setScalar(isAnime() ? 1024 : 512);
      l.shadow.camera.near = 0.1;
      l.shadow.camera.far = def.distance + 2;
    }
  }, [def, target, cookie]);

  useFrame(({ clock }) => {
    const l = ref.current;
    if (!l || !(def.flicker || def.level)) return;
    const t = clock.elapsedTime;
    const seed = def.seed ?? index;
    const f = !def.flicker
      ? 1
      : def.flicker === "neon"
        ? neonFlicker(t, seed)
        : def.flicker === "safelight"
          ? 0.97 + 0.03 * Math.sin(t * 2.1)
          : bulbFlicker(t, seed);
    l.intensity = def.intensity * f * (def.level?.(t) ?? 1);
  });

  if (def.kind === "spot") {
    return (
      <spotLight
        ref={ref}
        position={def.pos}
        color={def.color}
        intensity={def.intensity}
        distance={def.distance}
        decay={def.decay ?? 0}
        angle={def.angle ?? 0.3}
        penumbra={def.penumbra ?? 0.05}
        castShadow={def.shadow}
      />
    );
  }
  return (
    <pointLight
      ref={ref}
      position={def.pos}
      color={def.color}
      intensity={def.intensity}
      distance={def.distance}
      decay={def.decay ?? 2}
      castShadow={def.shadow}
    />
  );
}

// ---------------------------------------------------------------------------
// The city outside: rain, lit windows, a neon sign that can't stay lit.
// ---------------------------------------------------------------------------

const windowVert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const windowFrag = /* glsl */ `
uniform float uTime;
uniform vec2 uSize;
uniform float uSeed;
uniform float uNeon;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  vec2 S = floor(uSize * 16.0);
  vec2 p = floor(vUv * S);
  float y = p.y / S.y;

  vec3 col = mix(vec3(0.004, 0.003, 0.012), vec3(0.03, 0.022, 0.06), y);

  // far skyline
  float fx = floor((p.x + uSeed * 53.0) / 6.0);
  float fh = S.y * (0.5 + 0.38 * hash(vec2(fx, uSeed + 1.0)));
  if (p.y < fh) {
    col = vec3(0.008, 0.008, 0.02);
    if (mod(p.x, 3.0) == 1.0 && mod(p.y, 3.0) == 1.0 && hash(p + uSeed) > 0.8) col = vec3(0.22, 0.15, 0.06);
  }

  // the building across the street
  float nx = floor((p.x + uSeed * 17.0) / 18.0);
  float nh = S.y * (0.25 + 0.3 * hash(vec2(nx, uSeed + 7.0)));
  if (p.y < nh) {
    col = vec3(0.004, 0.003, 0.01);
    vec2 w = mod(p, vec2(5.0, 6.0));
    if (w.x > 0.5 && w.x < 3.5 && w.y > 1.5 && w.y < 4.5) {
      float h = hash(floor(p / vec2(5.0, 6.0)) + uSeed * 3.0);
      if (h > 0.72) col = h > 0.93 ? vec3(0.04, 0.3, 0.28) : vec3(0.35, 0.22, 0.08);
    }
  }

  // vertical neon blade sign
  float sx = floor(S.x * (uSeed < 1.5 ? 0.7 : 0.25));
  if (p.x >= sx && p.x <= sx + 5.0 && y > 0.18 && y < 0.95) {
    bool edge = p.x == sx || p.x == sx + 5.0 || mod(p.y, 7.0) == 0.0;
    vec3 tube = uSeed < 1.5 ? vec3(1.6, 0.25, 0.5) : vec3(0.2, 1.3, 1.2);
    col = edge ? tube * uNeon : vec3(0.02, 0.01, 0.02) + tube * 0.05 * uNeon;
    if (!edge && mod(p.y, 7.0) > 1.5 && mod(p.y, 7.0) < 5.5 && p.x > sx + 1.5 && p.x < sx + 3.5) col = tube * 0.6 * uNeon;
  }

  // rain: slanted streaks on per-column timers
  float c = floor(p.x + p.y * 0.25);
  float speed = 26.0 + 22.0 * hash(vec2(c, 3.0));
  float len = 10.0 + 14.0 * hash(vec2(c, 5.0));
  float yy = p.y + uTime * speed + hash(vec2(c, 9.0)) * 200.0;
  float cell = floor(yy / len);
  if (fract(yy / len) < 0.22 && hash(vec2(c, cell)) > 0.62) col += vec3(0.07, 0.085, 0.12);

  // condensation haze toward the bottom of the glass
  col += vec3(0.01, 0.014, 0.024) * smoothstep(0.4, 0.0, y);
  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * The same night for the anime look, as a background painter would do it: the town out of
 * focus behind wet glass, lamps as soft discs, drops with the light caught in them and
 * runs of water down the pane.
 */
const windowPainted = /* glsl */ `
uniform float uTime;
uniform vec2 uSize;
uniform float uSeed;
uniform float uNeon;
varying vec2 vUv;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float roofs(float x, float wide, float low, float high, float s) {
  return low + high * hash(vec2(floor(x / wide), s));
}
vec3 town(vec2 p) {
  float y = p.y / uSize.y;
  vec3 col = mix(vec3(0.05, 0.035, 0.1), vec3(0.008, 0.01, 0.04), smoothstep(0.1, 1.0, y));
  float far = roofs(p.x + uSeed * 3.3, 0.42, 0.5, 0.3, uSeed + 1.0);
  col = mix(vec3(0.012, 0.012, 0.035), col, smoothstep(-0.015, 0.015, y - far));
  float near = roofs(p.x + uSeed * 1.1, 1.15, 0.24, 0.3, uSeed + 7.0);
  col = mix(vec3(0.006, 0.005, 0.016), col, smoothstep(-0.008, 0.008, y - near));
  // lit windows, out of focus
  for (int layer = 0; layer < 2; layer++) {
    float cell = layer == 0 ? 0.2 : 0.38;
    vec2 g = p / cell;
    vec2 id = floor(g);
    float h = hash(id + uSeed * 9.0 + float(layer) * 31.0);
    float top = layer == 0 ? far : near;
    if (h > 0.66 && (id.y + 1.0) * cell / uSize.y < top) {
      vec2 q = fract(g) - 0.5;
      float disc = smoothstep(0.46, 0.34, length(q)) * (0.65 + 0.5 * smoothstep(0.2, 0.42, length(q)));
      vec3 lamp = h > 0.94 ? vec3(0.1, 0.55, 0.6) : mix(vec3(0.9, 0.42, 0.12), vec3(0.95, 0.68, 0.34), hash(id + 4.0));
      col += lamp * disc * (layer == 0 ? 0.3 : 0.5);
    }
  }
  // the sign that cannot stay lit
  float sx = uSize.x * (uSeed < 1.5 ? 0.74 : 0.28);
  vec3 tube = uSeed < 1.5 ? vec3(1.9, 0.22, 0.52) : vec3(0.16, 1.4, 1.35);
  vec2 b = abs(p - vec2(sx, uSize.y * 0.56)) - vec2(0.13, uSize.y * 0.36);
  float d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0);
  col += tube * uNeon * (smoothstep(0.035, 0.0, abs(d)) * 0.9 + 0.1 * exp(-5.0 * max(d, 0.0)));
  return col;
}
void main() {
  vec2 p = vUv * uSize;
  vec2 bend = vec2(0.0);
  float shine = 0.0;
  // beads of rain, standing still; now and then one lets go
  for (int layer = 0; layer < 2; layer++) {
    float cell = layer == 0 ? 0.16 : 0.34;
    vec2 g = p / cell;
    vec2 id = floor(g);
    float h = hash(id + float(layer) * 17.0 + uSeed);
    vec2 at = vec2(hash(id + 3.1), hash(id + 7.7)) * 0.6 - 0.3;
    vec2 q = fract(g) - 0.5 - at;
    float r = (0.06 + 0.16 * h * h);
    float in1 = smoothstep(r, r * 0.6, length(q));
    bend += q * in1 * cell * 3.0;
    shine += in1 * smoothstep(0.0, r, -q.x - q.y * 0.6 + r * 0.2) * 0.05;
  }
  float lane = floor(p.x / 0.22);
  float h = hash(vec2(lane, uSeed));
  if (h > 0.55) {
    float path = (fract(p.x / 0.22) - 0.5) - 0.18 * sin(p.y * 5.0 + h * 40.0);
    float head = fract(-uTime * (0.05 + 0.1 * h) + h * 7.0) * 1.3 - 0.1;
    float y = p.y / uSize.y;
    float run = smoothstep(0.11, 0.03, abs(path)) * smoothstep(head - 0.01, head + 0.02, y) * smoothstep(head + 0.5, head, y);
    bend.x += path * run * 0.5;
    shine += run * 0.035;
  }
  vec3 col = town(p - bend);
  col += vec3(0.5, 0.6, 0.9) * shine;
  col += vec3(0.02, 0.022, 0.045) * smoothstep(0.35, 0.0, vUv.y);
  gl_FragColor = vec4(col, 1.0);
}
`;

function CityWindow({ def }: { def: WindowDef }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uSize: { value: new THREE.Vector2(def.w, def.h) },
          uSeed: { value: def.seed },
          uNeon: { value: 1 },
        },
        vertexShader: windowVert,
        fragmentShader: isAnime() ? windowPainted : windowFrag,
      }),
    [def],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(({ clock }) => {
    mat.uniforms.uTime.value = clock.elapsedTime;
    // same seeds as the neon point lights in level.ts, so glass and spill stutter together
    mat.uniforms.uNeon.value = neonFlicker(clock.elapsedTime, def.seed === 1 ? 10 : 13);
  });
  return (
    <mesh position={def.center} material={mat}>
      <planeGeometry args={[def.w, def.h]} />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Dust motes and smoke: single-pixel points, no outline.
// ---------------------------------------------------------------------------

function DustMotes({
  min,
  max,
  count,
  color,
}: {
  min: THREE.Vector3;
  max: THREE.Vector3;
  count: number;
  color: string;
}) {
  // three multiplies point size by the pixel ratio; undo that so a point is one art pixel
  const dpr = useThree((s) => s.viewport.dpr);
  const { geo, seeds } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const seeds = new Float32Array(count * 3).map(() => Math.random());
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    return { geo: g, seeds };
  }, [count]);
  const ref = useRef<THREE.Points>(null);
  useEffect(() => ref.current?.layers.set(NO_OUTLINE), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const a = geo.getAttribute("position") as THREE.BufferAttribute;
    const h = Math.max(0.5, max.y - min.y);
    for (let i = 0; i < count; i++) {
      const sx = seeds[i * 3];
      const sy = seeds[i * 3 + 1];
      const sz = seeds[i * 3 + 2];
      a.setXYZ(
        i,
        min.x + sx * (max.x - min.x) + Math.sin(t * 0.3 + sy * 20) * 0.25,
        min.y + ((sy * h + t * 0.05 * (0.3 + sx)) % h),
        min.z + sz * (max.z - min.z) + Math.cos(t * 0.21 + sx * 13) * 0.2,
      );
    }
    a.needsUpdate = true;
  });

  return (
    <points ref={ref} geometry={geo} frustumCulled={false}>
      <pointsMaterial
        color={color}
        size={(isAnime() ? 2.4 : 1) / dpr}
        sizeAttenuation={false}
        transparent
        opacity={0.5}
        depthWrite={false}
      />
    </points>
  );
}

function Smoke({ origin }: { origin: THREE.Vector3 }) {
  const dpr = useThree((s) => s.viewport.dpr);
  const N = 16;
  const ref = useRef<THREE.Points>(null);
  const { geo, life } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(N * 4), 4));
    const l = new Float32Array(N);
    for (let i = 0; i < N; i++) l[i] = i / N;
    return { geo: g, life: l };
  }, []);

  useEffect(() => ref.current?.layers.set(NO_OUTLINE), []);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const pos = geo.getAttribute("position") as THREE.BufferAttribute;
    const col = geo.getAttribute("color") as THREE.BufferAttribute;
    for (let i = 0; i < N; i++) {
      life[i] += Math.min(delta, 0.05) / 4.5;
      if (life[i] > 1) life[i] -= 1;
      const a = life[i];
      const curl = Math.sin(a * 6 + t * 0.8) * a * 0.18;
      pos.setXYZ(i, origin.x + curl + a * 0.12, origin.y + a * 1.8, origin.z + Math.cos(a * 5 + t * 0.5) * a * 0.08);
      col.setXYZ(i, 0.42, 0.4, 0.46);
      col.setW(i, Math.sin(Math.min(1, a * 1.2) * Math.PI) * 0.45);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
  });

  return (
    <points ref={ref} geometry={geo} frustumCulled={false}>
      <pointsMaterial
        vertexColors
        size={(isAnime() ? 5 : 1) / dpr}
        sizeAttenuation={false}
        transparent
        depthWrite={false}
      />
    </points>
  );
}
