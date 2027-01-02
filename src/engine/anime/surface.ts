/**
 * How surfaces answer light in the anime look. Places are painted: soft-edged tones,
 * textures redrawn without their texels, a little gouache unevenness. People are cels:
 * two tones with a hard edge, and a rim of light from behind.
 *
 * It works through the one hook every three.js material has (samples.ts calls `dress`),
 * so that materials the sets make for themselves are dressed too.
 *
 * The alpha of the picture says what a texel is, for the passes that come after:
 * lettering far below zero, people PEOPLE, everything else about one.
 */
import * as THREE from "three";
import { hangTextures } from "./redraw";

export const PEOPLE = 1000;
/** What an ink is of. The order is their number in the `part` of a limb's points (limbs.ts). */
export const KINDS = ["cloth", "skin", "hair", "eye", "line"] as const;
export type Cel = (typeof KINDS)[number];

/** A tile of soft clouds, the same at every edge. */
function washes() {
  const n = 64;
  const data = new Uint8Array(n * n);
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const waves = Array.from({ length: 26 }, () => {
    const [x, y] = [Math.round(random() * 12 - 6), Math.round(random() * 12 - 6)];
    return { x, y, at: random() * 6.283, size: 1 / (1 + Math.hypot(x, y) * 0.55) };
  });
  const sum = waves.reduce((s, w) => s + w.size * w.size, 0);
  for (let i = 0; i < n * n; i++) {
    const [u, v] = [((i % n) / n) * 6.283, (Math.floor(i / n) / n) * 6.283];
    const h = waves.reduce((s, w) => s + w.size * Math.sin(u * w.x + v * w.y + w.at), 0) / Math.sqrt(sum / 2);
    data[i] = Math.max(0, Math.min(255, 128 + 52 * h));
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RedFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** Written once a frame by the renderer. */
export const studio = {
  /** View space to world space. */
  uEye: { value: new THREE.Matrix4() },
  /** The light from behind that parts people from the dark. */
  uRim: { value: new THREE.Color(0.5, 0.6, 0.9) },
  /** What people's shadow side is multiplied by. */
  uShade: { value: new THREE.Color(0.62, 0.52, 0.86) },
  /** Cloudy paper, for washes of paint. */
  tWash: { value: washes() },
};

/** Tones over N·L from -1 to 1. Linear filtering, so an edge is as soft as it is drawn here. */
function ramp(tone: (nl: number) => number) {
  const n = 256;
  const data = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) data.fill(Math.round(255 * tone((i / (n - 1)) * 2 - 1)), i * 4, i * 4 + 4);
  const t = new THREE.DataTexture(data, n, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
const step = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
let place: THREE.DataTexture | null = null;
let cel: THREE.DataTexture | null = null;
/** Three painted tones that run into each other a little. */
export const placeRamp = () =>
  (place ??= ramp((x) => 0.05 * step(-0.5, 0, x) + 0.5 * step(0.02, 0.2, x) + 0.45 * step(0.42, 0.72, x)));
/** One edge, a hair's breadth soft. */
export const celRamp = () => (cel ??= ramp((x) => step(0.1, 0.13, x)));

/**
 * Gouache: the brush never lays a colour down quite evenly. In world space, so it stays on
 * the wall; out of a small cloudy texture, because every material compiles this.
 */
const BRUSH_HEAD = /* glsl */ `
uniform mat4 uEye;
uniform sampler2D tWash;
`;
const BRUSH = /* glsl */ `
  {
    vec3 spot = (uEye * vec4(-vViewPosition, 1.0)).xyz;
    float wash = texture2D(tWash, spot.xz * vec2(0.05, 0.05) + spot.y * vec2(0.031, 0.067)).r;
    diffuseColor.rgb *= 0.8 + 0.4 * wash;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.9, 0.95, 1.16), smoothstep(0.62, 0.3, wash) * 0.6);
  }`;

/** Close under a lamp a thing keeps its colour: it may be bright, but not white. */
const TEMPER = /* glsl */ `
  {
    vec3 grey = vec3(0.3, 0.59, 0.11);
    float bright = dot(outgoingLight, grey) / max(0.03, dot(diffuseColor.rgb, grey));
    outgoingLight *= 1.0 / (1.0 + max(0.0, bright - 1.3) * 0.5);
  }
  #include <opaque_fragment>`;

const tag = (code: string) => `#include <dithering_fragment>\n  gl_FragColor.a = ${code};`;

const CEL_HEAD = /* glsl */ `
uniform vec3 uRim;
uniform vec3 uShade;
`;
/**
 * Shade tint, rim, and a band of shine on hair, once the light has been added up. `kind` is
 * a number where one material serves a whole limb, and a constant where it is one ink.
 */
const CEL = (kind: string) => /* glsl */ `
  {
    float kind = ${kind};
    if (kind > 2.5) {
      // drawn and not shaded: ink, and the white of an eye in the shade of the brow
      outgoingLight = diffuseColor.rgb * (kind > 3.5 ? 1.0 : 0.62);
    } else {
      bool skin = kind > 0.5 && kind < 1.5;
      vec3 v = normalize(vViewPosition);
      float facing = max(0.0, dot(normal, v));
      float lit = dot(reflectedLight.directDiffuse, vec3(0.33)) /
        max(1e-4, dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.33)));
      outgoingLight *= mix(uShade * (skin ? vec3(1.3, 1.06, 0.92) : vec3(1.0)), vec3(1.0), smoothstep(0.25, 0.6, lit));
      // a face right under a lamp keeps its colour: a painter would not let it burn out
      float bright = dot(outgoingLight, vec3(0.3, 0.59, 0.11)) / max(0.03, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)));
      outgoingLight *= 1.0 / (1.0 + max(0.0, bright - 0.75) * 0.75);
      float from = skin ? 0.66 : 0.58;
      float edge = smoothstep(from, from + 0.06, 1.0 - facing);
      edge *= smoothstep(0.05, 0.45, normal.y * 0.7 + abs(normal.x) * 0.6);
      outgoingLight += uRim * edge * (0.25 + diffuseColor.rgb) * 0.6;
      if (kind > 1.5) {
        float shine = smoothstep(0.055, 0.03, abs(normal.y - 0.52 - 0.05 * sin(normal.x * 17.0)));
        outgoingLight += (diffuseColor.rgb * 1.4 + 0.035) * (1.0 - 0.75 * smoothstep(0.1, 0.5, diffuseColor.r)) *
          shine * (0.15 + lit) * smoothstep(0.25, 0.6, facing);
      }
    }
    LIFTED
  }
  #include <opaque_fragment>`;

/** Drawings lie in layers on the skin: white of the eye, iris, ink. */
const LAYERS = /* glsl */ `
  vKind = part.y * 5.0;
  gl_Position.z -= max(0.0, vKind - 2.0) * 1.2e-5 * gl_Position.w;`;

/** Called from the material hook when the anime look is on. Short, because every material compiles it. */
export function dress(m: THREE.Material, shader: THREE.WebGLProgramParametersWithUniforms, crisp: boolean) {
  const kind = m.userData.cel as Cel | undefined;
  let f = shader.fragmentShader;
  if ((m as THREE.PointsMaterial).isPointsMaterial) {
    shader.fragmentShader = f.replace(
      "#include <color_fragment>",
      "#include <color_fragment>\n  diffuseColor.a *= smoothstep(0.5, 0.2, length(gl_PointCoord - 0.5));",
    );
    return;
  }
  if (!f.includes("#include <map_fragment>")) return;
  Object.assign(shader.uniforms, studio);
  if ((m as THREE.MeshToonMaterial).isMeshToonMaterial && (kind || !crisp)) {
    const limb = m.userData.limb as boolean | undefined;
    // the lead gives off a little of his own ink, so that no corner swallows him
    const lift = m.userData.lift ? "outgoingLight += diffuseColor.rgb * 0.12;" : "";
    if (limb) {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec4 part;\nvarying float vKind;")
        .replace("#include <project_vertex>", `#include <project_vertex>${LAYERS}`);
    }
    f = kind
      ? f.replace(
          "#include <opaque_fragment>",
          CEL(limb ? "floor(vKind + 0.5)" : `${KINDS.indexOf(kind)}.0`).replace("LIFTED", lift),
        )
      : f
          .replace("#include <color_fragment>", `#include <color_fragment>${BRUSH}`)
          .replace("#include <opaque_fragment>", TEMPER);
    f = f.replace(
      "#include <common>",
      `#include <common>\n${kind ? CEL_HEAD : BRUSH_HEAD}${limb ? "varying float vKind;\n" : ""}`,
    );
  }
  if (!m.transparent) {
    f = f.replace("#include <dithering_fragment>", tag(kind ? `${PEOPLE}.0` : crisp ? "-1000.0" : "1.0"));
  }
  shader.fragmentShader = f;
}

/** What tells two dressed programs apart. */
export const dressKey = (m: THREE.Material, crisp: boolean) =>
  `anime ${(m.userData.cel as string | undefined) ?? ""}${m.userData.limb ? " limb" : ""}${m.userData.lift ? " lift" : ""}${crisp ? " crisp" : ""}${m.transparent ? " clear" : ""}`;

// ---------------------------------------------------------------------------

const cels = new Map<string, THREE.Material>();

/** A person's ink. `line` and `eye` are unlit: drawn, not shaded. */
export function celMaterial(kind: Cel, color: string, side: THREE.Side = THREE.FrontSide): THREE.Material {
  const key = `${kind}|${color}|${side}`;
  let m = cels.get(key);
  if (!m) {
    m =
      kind === "line" || kind === "eye"
        ? new THREE.MeshBasicMaterial({ color, side })
        : new THREE.MeshToonMaterial({ color, side, gradientMap: celRamp() });
    // drawn white, an eye still sits in the shade of the brow
    if (kind === "eye") (m as THREE.MeshBasicMaterial).color.multiplyScalar(0.62);
    // drawings lie in layers on the skin: white of the eye, iris, ink
    if (kind === "eye" || kind === "line") {
      m.polygonOffset = true;
      m.polygonOffsetFactor = m.polygonOffsetUnits = kind === "eye" ? -1 : -2;
    }
    m.userData.cel = kind;
    cels.set(key, m);
  }
  return m;
}

const casts = new Map<string, THREE.MeshToonMaterial>();

/** The one material of every limb (limbs.ts). `lift`: the lead's. */
export function castMaterial(side: THREE.Side, lift = false) {
  const key = `${side}|${lift}`;
  let m = casts.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({ vertexColors: true, side, gradientMap: celRamp() });
    Object.assign(m.userData, { cel: "cloth", limb: true, lift });
    casts.set(key, m);
  }
  return m;
}

/** Gone through each time a place is shown: its materials may be older than the look it is shown in. */
export function hang(gl: THREE.WebGLRenderer, root: THREE.Object3D, anime: boolean) {
  const seen = new Set<THREE.Material>();
  root.traverse((o) => {
    const own = (o as THREE.Mesh).material;
    for (const m of Array.isArray(own) ? own : own ? [own] : []) seen.add(m);
  });
  hangTextures(gl, seen, anime);
  for (const m of seen) {
    if ((m.userData.look ?? false) !== anime) {
      m.userData.look = anime;
      m.needsUpdate = true;
    }
    const toon = m as THREE.MeshToonMaterial;
    if (anime && toon.isMeshToonMaterial && !m.userData.cel) toon.gradientMap = placeRamp();
  }
}
