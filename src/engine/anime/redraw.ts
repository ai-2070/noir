/**
 * Textures of the anime look. The sets are painted in texels, sixteen to the unit; seen
 * at full size those would be tiles. Each is redrawn once into a finer one: where texels
 * make a slope or a curve the edge is cut along it (the xBRZ rules), and real type goes
 * over signs (letters.ts). It is done here, in one program, and not in the materials:
 * compiled into every one of them it froze the game for seconds at each new place.
 */
import * as THREE from "three";
import { sheetOver } from "./letters";
import { FULL } from "./shaders";

/** Finer by this much, as long as the longest side stays within MOST. */
const FINE = 4;
const TYPED = 8;
const MOST = 2048;

const REDRAW = /* glsl */ `
precision highp float;
uniform sampler2D tFrom;
uniform sampler2D tType;
uniform vec2 uFrom;
uniform float uScale;
uniform float uTyped;
uniform float uSky;
layout(location = 0) out vec4 fragColor;
float unlike(vec4 a, vec4 b) {
  vec3 d = sqrt(max(a.rgb, 0.0)) - sqrt(max(b.rgb, 0.0));
  float y = dot(d, vec3(0.2627, 0.6780, 0.0593));
  return sqrt(y * y + pow(0.5 * (d.b - y) / 0.9407, 2.0) + pow(0.5 * (d.r - y) / 0.7373, 2.0)) + abs(a.a - b.a);
}
bool alike(vec4 a, vec4 b) { return unlike(a, b) < 0.09; }
float leftOf(vec2 p, vec2 origin, vec2 dir, float scale) {
  vec2 from = p - origin;
  float side = dot(from, vec2(-dir.y, dir.x)) / length(dir);
  return smoothstep(-0.7071, 0.7071, side * scale);
}
vec4 corner(vec4 res, vec4 E, vec4 B, vec4 C, vec4 D, vec4 F, vec4 G, vec4 H, vec4 I,
            vec4 F4, vec4 I4, vec4 H5, vec4 I5, vec2 p, float scale) {
  if ((E == F && H == I) || (E == H && F == I)) return res;
  float hf = unlike(G, E) + unlike(E, C) + unlike(H5, I) + unlike(I, F4) + 4.0 * unlike(H, F);
  float ei = unlike(D, H) + unlike(H, I5) + unlike(B, F) + unlike(F, I4) + 4.0 * unlike(E, I);
  if (!(hf < ei) || E == F || E == H) return res;
  bool strong = 3.6 * hf < ei;
  bool line = strong || !((alike(G, H) && alike(H, I) && alike(I, F) && alike(F, C) && !alike(E, I)));
  vec2 origin = vec2(0.0, 0.7071);
  vec2 dir = vec2(1.0, -1.0);
  if (line) {
    float fg = unlike(F, G);
    float hc = unlike(H, C);
    bool shallow = 2.2 * fg <= hc && E != G && D != G;
    bool steep = 2.2 * hc <= fg && E != C && B != C;
    origin = vec2(0.0, shallow ? 0.25 : 0.5);
    dir += vec2(shallow ? 1.0 : 0.0, steep ? -1.0 : 0.0);
  }
  vec4 ink = unlike(E, F) <= unlike(E, H) ? F : H;
  return mix(res, ink, leftOf(p, origin, dir, scale));
}
/**
 * Skies and far shores are dithered from one ink into the next. Drawn large that is a
 * pattern of dots; here the two inks run together, and only what stands out stays sharp.
 */
vec4 washed(vec2 at) {
  vec4 own = textureLod(tFrom, (floor(at) + 0.5) / uFrom, 0.0);
  vec4 mid = vec4(0.0);
  float all = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec4 c = textureLod(tFrom, (floor(at) + 0.5 + vec2(x, y)) / uFrom, 0.0);
    float w = step(unlike(c, own), 0.3);
    mid += c * w;
    all += w;
  }
  mid /= all;
  vec4 sum = vec4(0.0);
  all = 0.0;
  for (int y = -6; y <= 6; y++) for (int x = -6; x <= 6; x++) {
    vec2 q = floor(at) + 0.5 + vec2(x, y);
    vec4 c = textureLod(tFrom, q / uFrom, 0.0);
    vec2 d = q - at;
    float u = unlike(c, mid) / 0.17;
    float w = exp(-dot(d, d) / 14.0 - u * u);
    sum += c * w;
    all += w;
  }
  return sum / max(all, 1e-5);
}
void main() {
  vec2 at = gl_FragCoord.xy / uScale;
  vec2 p = fract(at) - 0.5;
  vec2 o = (floor(at) + 0.5) / uFrom;
  vec2 u = 1.0 / uFrom;
  #define T(x, y) textureLod(tFrom, o + vec2(x, y) * u, 0.0)
  vec4 E = T(0, 0);
  vec4 res = E;
  vec4 A = T(-1, -1), B = T(0, -1), C = T(1, -1), D = T(-1, 0), F = T(1, 0), G = T(-1, 1), H = T(0, 1), I = T(1, 1);
  if (!(A == E && B == E && C == E && D == E && F == E && G == E && H == E && I == E)) {
    vec4 a1 = T(-1, -2), b1 = T(0, -2), c1 = T(1, -2), a0 = T(-2, -1), d0 = T(-2, 0), g0 = T(-2, 1);
    vec4 c4 = T(2, -1), f4 = T(2, 0), i4 = T(2, 1), g5 = T(-1, 2), h5 = T(0, 2), i5 = T(1, 2);
    res = corner(res, E, B, C, D, F, G, H, I, f4, i4, h5, i5, p, uScale);
    res = corner(res, E, D, A, H, B, I, F, C, b1, c1, f4, c4, vec2(-p.y, p.x), uScale);
    res = corner(res, E, H, G, F, D, C, B, A, d0, a0, b1, a1, -p, uScale);
    res = corner(res, E, F, I, B, H, A, D, G, h5, g5, d0, g0, vec2(p.y, -p.x), uScale);
  }
  if (uSky > 0.5) res = washed(at);
  if (uTyped > 0.5) {
    vec4 type = texture(tType, gl_FragCoord.xy / (uFrom * uScale));
    if (type.a > 0.003) res = mix(res, vec4(pow(type.rgb / type.a, vec3(2.2)), 1.0), type.a);
  }
  fragColor = res;
}`;

const material = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  vertexShader: FULL,
  fragmentShader: REDRAW,
  uniforms: {
    tFrom: { value: null },
    tType: { value: null },
    uFrom: { value: new THREE.Vector2() },
    uScale: { value: 1 },
    uTyped: { value: 0 },
    uSky: { value: 0 },
  },
  blending: THREE.NoBlending,
  depthTest: false,
  depthWrite: false,
});
const sheet = new THREE.Scene();
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
quad.frustumCulled = false;
sheet.add(quad);
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

interface Fine {
  target: THREE.WebGLRenderTarget;
  /** The state of the original it was made from. */
  version: number;
  typed: number;
}
const made = new WeakMap<THREE.Texture, Fine>();

const sizeOf = (map: THREE.Texture) => (map.image ?? {}) as { width?: number; height?: number };

/** The finer texture for `map`, made or brought up to date. Null for what is no picture yet. */
function fineOf(gl: THREE.WebGLRenderer, map: THREE.Texture, sky: boolean): THREE.Texture | null {
  const { width = 0, height = 0 } = sizeOf(map);
  if (!width || !height) return null;
  const type = sheetOver(map.image);
  const typed = type?.version ?? 0;
  let fine = made.get(map);
  if (fine && fine.version === map.version && fine.typed === typed) return fine.target.texture;
  const most = Math.min(MOST, gl.capabilities.maxTextureSize) / Math.max(width, height);
  const scale = Math.max(1, Math.min(type ? TYPED : FINE, Math.floor(most)));
  if (!fine) {
    const target = new THREE.WebGLRenderTarget(width * scale, height * scale, {
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: map.wrapS,
      wrapT: map.wrapT,
      colorSpace: map.colorSpace as THREE.ColorSpace,
      anisotropy: 8,
    });
    const t = target.texture;
    // what a set does to its own texture, it does to this one
    t.offset = map.offset;
    t.repeat = map.repeat;
    t.center = map.center;
    t.rotation = map.rotation;
    t.userData.board = map.image;
    fine = { target, version: -1, typed: -1 };
    made.set(map, fine);
  }
  const u = material.uniforms;
  u.tFrom!.value = map;
  u.tType!.value = type;
  (u.uFrom!.value as THREE.Vector2).set(width, height);
  u.uScale!.value = scale;
  u.uTyped!.value = type ? 1 : 0;
  u.uSky!.value = sky ? 1 : 0;
  const was = gl.getRenderTarget();
  gl.setRenderTarget(fine.target);
  gl.render(sheet, flat);
  gl.setRenderTarget(was);
  fine.version = map.version;
  fine.typed = typed;
  return fine.target.texture;
}

/** The materials on show, each with the texture its set gave it. */
let hung: { material: THREE.MeshBasicMaterial; own: THREE.Texture }[] = [];

/** Painted distance: large, unlit, and with no writing on it. */
const isSky = (m: THREE.MeshBasicMaterial, map: THREE.Texture) => {
  const { width = 0, height = 0 } = sizeOf(map);
  return !!m.isMeshBasicMaterial && width * height > 30_000 && !sheetOver(map.image);
};

/** Everything in a place gets its finer textures, or its own ones back. */
export function hangTextures(gl: THREE.WebGLRenderer, materials: Iterable<THREE.Material>, anime: boolean) {
  hung = [];
  for (const m of materials as Iterable<THREE.MeshBasicMaterial>) {
    const own = (m.userData.own as THREE.Texture | undefined) ?? m.map;
    if (!own) continue;
    if (!anime) {
      if (m.userData.own) {
        m.map = own;
        delete m.userData.own;
      }
      continue;
    }
    m.userData.own = own;
    const fine = fineOf(gl, own, isSky(m, own));
    if (fine) m.map = fine;
    hung.push({ material: m, own });
  }
}

/** Once a frame: boards that were written again, and materials that were handed another picture. */
export function tendTextures(gl: THREE.WebGLRenderer) {
  for (const h of hung) {
    const { material: m } = h;
    if (!m.map) continue;
    if (m.map !== h.own && !m.map.userData.board) h.own = m.userData.own = m.map;
    const fine = fineOf(gl, h.own, isSky(m, h.own));
    if (fine && m.map !== fine) m.map = fine;
  }
}
