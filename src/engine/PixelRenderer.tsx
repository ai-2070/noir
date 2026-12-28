import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useGame } from "../core/game";
import type { PlayCamera } from "../core/types";
import { buildPaletteLUT, C } from "./palette";
import { getSet } from "../sets/registry";
import { fromPitch, stage, type Free } from "./staging";
import { rig } from "./rig";
import { NO_OUTLINE } from "./layers";
import { newScene, TIERS, useQuality, watchPace } from "./quality";
import { sampling, SHIFT } from "./samples";
import { TPU } from "./textures";

/**
 * The player's body, drawn a second time on its own so the composite knows
 * which texels are him: where scenery stands in front he shows through as a
 * dithered ghost, and in the dark his upper edge keeps a catch-light.
 */
const ghost = {
  scene: new THREE.Scene(),
  pairs: [] as [body: THREE.Mesh, proxy: THREE.Mesh][],
};
ghost.scene.matrixWorldAutoUpdate = false;

/** Register the player's meshes. Returns the undo. */
export function showThrough(root: THREE.Object3D) {
  const added: typeof ghost.pairs = [];
  root.traverse((o) => {
    const body = o as THREE.Mesh;
    if (!body.isMesh) return;
    // flat, unlit copies of his own inks: tan coat, hat, its band, his face
    const ink = (body.material as THREE.MeshToonMaterial).color;
    const proxy = new THREE.Mesh(body.geometry, new THREE.MeshBasicMaterial({ color: ink, side: THREE.DoubleSide }));
    proxy.matrixAutoUpdate = false;
    proxy.matrixWorldAutoUpdate = false;
    proxy.frustumCulled = false;
    ghost.scene.add(proxy);
    added.push([body, proxy]);
  });
  ghost.pairs.push(...added);
  return () => {
    for (const pair of added) {
      ghost.scene.remove(pair[1]);
      (pair[1].material as THREE.Material).dispose();
      ghost.pairs.splice(ghost.pairs.indexOf(pair), 1);
    }
  };
}

/** Target art-pixel height of the screen; the integer scale is fitted to it. */
const TARGET_LINES = 270;

const vertexShader = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const fragmentShader = /* glsl */ `
precision highp float;
precision highp sampler3D;

uniform sampler2D tColor;
uniform sampler2D tNormal;
uniform sampler2D tDepth;
uniform sampler3D tLUT;
uniform vec2 uLow;
uniform vec2 uScreen;
uniform float uScale;
uniform vec2 uOffset;
uniform vec2 uSub;
uniform float uFocal;
uniform vec2 uBodyOffset;
uniform vec2 uDitherOrigin;
uniform float uNear;
uniform float uFar;
uniform float uOutline;
uniform float uPalette;
uniform float uDither;
uniform float uExposure;
uniform vec3 uVoid;
uniform sampler2D tBody;
uniform sampler2D tBodyDepth;
uniform float uBody;
uniform float uGrazing;
uniform vec3 uHaze;
uniform vec4 uHazeAt;
uniform vec2 uRay;
uniform vec3 uRim;
uniform vec3 uContour;
uniform float uFine;

layout(location = 0) out highp vec4 fragColor;

float linearDepth(float d) {
  return (uNear * uFar) / (uFar - d * (uFar - uNear));
}

// The light of one art pixel. Drawn fine, it is the mean of four samples, each weighed
// by its darkness so that one spark does not swallow three; lettering (negative alpha)
// keeps the first sample, which lies where the only one would.
vec3 colourAt(ivec2 p) {
  if (uFine < 0.5) return texelFetch(tColor, p, 0).rgb;
  vec4 mid = texelFetch(tColor, p * 2, 0);
  if (mid.a < 0.0) return mid.rgb;
  vec3 sum = vec3(0.0);
  float all = 0.0;
  for (int i = 0; i < 4; i++) {
    vec3 c = max(texelFetch(tColor, p * 2 + ivec2(i & 1, i >> 1), 0).rgb, 0.0);
    float w = 1.0 / (1.0 + max(c.r, max(c.g, c.b)));
    sum += c * w;
    all += w;
  }
  return sum / all;
}

float depthAt(ivec2 p) {
  return linearDepth(texelFetch(tDepth, p, 0).r);
}

// The player at p: 0 not there, 1 in plain sight, 2 behind something.
int bodyAt(ivec2 p) {
  float d = texelFetch(tBodyDepth, p, 0).r;
  if (d >= 0.99999) return 0;
  return depthAt(p) < linearDepth(d) - 0.4 ? 2 : 1;
}

// In plain sight a few texels to both sides of p, along step.
bool seenAround(ivec2 p, ivec2 step) {
  return bodyAt(p + step) == 1 && bodyAt(p - step) == 1;
}

vec3 normalAt(ivec2 p) {
  return texelFetch(tNormal, p, 0).rgb * 2.0 - 1.0;
}

const float bayer[16] = float[16](
  0.0, 8.0, 2.0, 10.0,
  12.0, 4.0, 14.0, 6.0,
  3.0, 11.0, 1.0, 9.0,
  15.0, 7.0, 13.0, 5.0
);

// Exponential shoulder: highlights roll off, but unlike ACES it has no toe,
// so the low-key shadows keep enough value to land on distinct palette inks.
vec3 tonemap(vec3 x) {
  return 1.0 - exp(-x);
}

vec3 toSRGB(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  // Every screen pixel inside one art pixel resolves to the same texel, so
  // all the work below is effectively done at art resolution.
  vec2 q = gl_FragCoord.xy / uScale + uOffset;
  ivec2 most = ivec2(uLow) - 2;
  ivec2 t = clamp(ivec2(floor(q)), ivec2(1), most);
  // The remainder of the camera's snap is a whole share only at the focal plane; a
  // skyline hardly moves with the camera and would shake if it slid as far.
  if (uFocal > 0.0) {
    float d = depthAt(t);
    ivec2 own = clamp(ivec2(floor(q + uSub * (min(uFocal / d, 2.0) - 1.0))), ivec2(1), most);
    // not onto the edge of something that stands before it
    if (depthAt(own) > d * 0.9) t = own;
  }
  // The player goes with the camera, not with the ground: he has a slide of his own.
  ivec2 tb = clamp(ivec2(floor(gl_FragCoord.xy / uScale + uBodyOffset)), ivec2(1), most);
  int body = uBody > 0.5 ? bodyAt(tb) : 0;
  if (body == 1 || (uBody > 0.5 && bodyAt(t) == 1)) t = tb;
  vec3 col = colourAt(t);
  // Empty space around the cutaway: one flat palette ink, never dithered.
  if (texelFetch(tDepth, t, 0).r >= 0.99999) {
    fragColor = vec4(toSRGB(uVoid), 1.0);
    return;
  }

  if (uOutline > 0.5) {
    float d = depthAt(t);
    vec3 n = normalAt(t);
    ivec2 offs[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));
    float diff = 0.0;
    float crease = 0.0;
    for (int i = 0; i < 4; i++) {
      ivec2 tp = t + offs[i];
      float nd = depthAt(tp);
      float step = nd - d;
      // Seen at a low angle flat ground also falls away from texel to texel, but
      // evenly: what the opposite neighbour already gained is slope, not an edge.
      if (uGrazing > 0.5) step = min(step, step + depthAt(t - offs[i]) - d);
      diff += clamp(step, 0.0, 4.0);
      vec3 nn = normalAt(tp);
      float side = clamp(smoothstep(-0.01, 0.01, dot(n - nn, vec3(1.0))), 0.0, 1.0);
      float shallower = clamp(sign((nd - d) * 0.25 + 0.0025), 0.0, 1.0);
      crease += (1.0 - dot(n, nn)) * side * shallower;
    }
    if (diff > 0.2 + d * 0.004) {
      // Silhouette: a darker, hue-kept version of the surface (selective
      // outlining) rather than flat black.
      col = col * 0.22 + vec3(0.004, 0.003, 0.007);
    } else if (crease > 0.12) {
      // Convex edge catch-light.
      col *= 1.55;
    }
  }

  // Air: far things fade toward its colour. Before the vignette, after the outlines.
  if (uHazeAt.z > 0.0) {
    float at = depthAt(t);
    float away = clamp((at - uHazeAt.x) / (uHazeAt.y - uHazeAt.x), 0.0, 1.0);
    // the backdrop stands in a ring round the scene, so its distance is the way to it, not the depth
    vec2 off = ((vec2(t) + 0.5) / uLow * 2.0 - 1.0) * uRay;
    if (at * sqrt(1.0 + dot(off, off)) < uHazeAt.w) col = mix(col, uHaze, uHazeAt.z * away * (2.0 - away));
  }

  // Vignette, evaluated at the texel centre so it dithers on the art grid.
  vec2 uv = ((vec2(t) + 0.5 - uOffset) * uScale) / uScreen;
  vec2 vc = (uv - 0.5) * vec2(uScreen.x / uScreen.y, 1.0);
  col *= 1.0 - 0.5 * smoothstep(0.38, 1.0, length(vc));

  // A lamp over his shoulder: where the dark behind him would swallow the
  // player's outline, the top of his hat and shoulders catches the light.
  if (body == 1 && bodyAt(t + ivec2(0, 1)) == 0) {
    vec3 rim = max(col * 1.5, uRim);
    vec3 behind = colourAt(t + ivec2(0, 1));
    if (dot(behind, vec3(0.3, 0.6, 0.1)) < dot(rim, vec3(0.3, 0.6, 0.1)) * 0.6) col = rim;
  }

  col = toSRGB(tonemap(col * uExposure));

  if (uPalette > 0.5) {
    if (uDither > 0.5) {
      ivec2 dp = (t + ivec2(uDitherOrigin)) & 3;
      float b = bayer[dp.x + dp.y * 4] / 16.0 - 0.47;
      col += b * 0.026;
    }
    col = texture(tLUT, clamp(col, 0.0, 1.0) * (31.0 / 32.0) + 0.5 / 32.0).rgb;
  }

  // Behind a column or a kiosk he is still drawn: a warm contour and a sparse
  // stipple of his own inks. A post, a rail or a rung hides too little to need it.
  if (body == 2 && !seenAround(tb, ivec2(3, 0)) && !seenAround(tb, ivec2(0, 3))) {
    bool edge = bodyAt(tb + ivec2(1, 0)) == 0 || bodyAt(tb - ivec2(1, 0)) == 0 ||
                bodyAt(tb + ivec2(0, 1)) == 0 || bodyAt(tb - ivec2(0, 1)) == 0;
    ivec2 g = (tb + ivec2(uDitherOrigin)) & 1;
    if (edge) col = toSRGB(uContour);
    else if (g.x == g.y) col = toSRGB(texelFetch(tBody, tb, 0).rgb);
  }

  fragColor = vec4(col, 1.0);
}
`;

function createPipeline() {
  const opts = {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
    depthBuffer: true,
  };
  const colorRT = new THREE.WebGLRenderTarget(4, 4, { ...opts, type: THREE.HalfFloatType });
  const normalRT = new THREE.WebGLRenderTarget(4, 4, { ...opts, type: THREE.UnsignedByteType });
  normalRT.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);

  const bodyRT = new THREE.WebGLRenderTarget(4, 4, { ...opts, type: THREE.HalfFloatType });
  bodyRT.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);

  const normalMat = new THREE.MeshNormalMaterial();
  const lut = buildPaletteLUT(32);

  const uniforms = {
    tColor: { value: colorRT.texture },
    tNormal: { value: normalRT.texture },
    tDepth: { value: normalRT.depthTexture },
    tLUT: { value: lut },
    uLow: { value: new THREE.Vector2(4, 4) },
    uScreen: { value: new THREE.Vector2(4, 4) },
    uScale: { value: 3 },
    uOffset: { value: new THREE.Vector2() },
    uSub: { value: rig.sub },
    uFocal: { value: 0 },
    uBodyOffset: { value: new THREE.Vector2() },
    uDitherOrigin: { value: new THREE.Vector2() },
    uNear: { value: rig.camera.near },
    uFar: { value: rig.camera.far },
    uOutline: { value: 1 },
    uPalette: { value: 1 },
    uDither: { value: 1 },
    uExposure: { value: 1.25 },
    uVoid: { value: new THREE.Color(C.ink1) },
    tBody: { value: bodyRT.texture },
    tBodyDepth: { value: bodyRT.depthTexture },
    uBody: { value: 0 },
    uGrazing: { value: 0 },
    uHaze: { value: new THREE.Color() },
    uHazeAt: { value: new THREE.Vector4() },
    uRay: { value: new THREE.Vector2() },
    // linear light, before exposure: lands on a warm mid ink
    uRim: { value: new THREE.Color(0.13, 0.085, 0.05) },
    uContour: { value: new THREE.Color(C.wood7) },
    uFine: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms,
    vertexShader,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene();
  quadScene.add(quad);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  return {
    colorRT,
    normalRT,
    bodyRT,
    normalMat,
    uniforms,
    quadScene,
    quadCam,
    dispose() {
      colorRT.dispose();
      normalRT.dispose();
      normalRT.depthTexture?.dispose();
      bodyRT.dispose();
      bodyRT.depthTexture?.dispose();
      normalMat.dispose();
      lut.dispose();
      material.dispose();
      quad.geometry.dispose();
    },
  };
}

/** The camera of the rooms. */
const INDOORS: PlayCamera = { wide: 1, pitch: 56, fov: 20, ahead: 4.5 };

/** Out of doors the eye comes in for a conversation: to this share of its distance, and of its look ahead. */
const NEARER = 0.66;
const AHEAD_NEAR = 0.5;

/** The part of the picture the interface leaves free, in art pixels from its middle. */
function freeOfText(): Free {
  const px = rig.rtScale / rig.dpr;
  const w = rig.rtSize.x / 2 - rig.margin;
  const h = rig.rtSize.y / 2 - rig.margin;
  const { text, cardRight, cardBottom } = rig.covered;
  return {
    left: -w,
    right: w,
    top: -h,
    bottom: Math.min(h, text / px - h),
    card: { right: cardRight / px - w, bottom: cardBottom / px - h },
  };
}

function setLens(cam: THREE.PerspectiveCamera, fov: number, near: number) {
  if (cam.fov === fov && cam.near === near) return;
  cam.fov = fov;
  cam.near = near;
  cam.updateProjectionMatrix();
}

/**
 * ID render: each named marker is painted white and everything else black, so a
 * test can ask how much of a door is actually visible from a view.
 */
function measure(gl: THREE.WebGLRenderer, names: string[]) {
  const scene = rig.scene;
  const out: Record<string, number> = {};
  if (!scene || !rig.set?.markers) return out;
  const W = 320;
  const H = 180;
  const rt = new THREE.WebGLRenderTarget(W, H);
  const black = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false });
  const cam = rig.camera.clone();
  cam.layers.disable(NO_OUTLINE);
  cam.aspect = W / H;
  cam.updateProjectionMatrix();
  const saved = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) saved.set(m, m.material);
  });
  const bg = scene.background;
  scene.background = null;
  const buf = new Uint8Array(W * H * 4);
  for (const name of names) {
    for (const m of saved.keys()) m.material = black;
    rig.set.markers[name]?.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = white;
    });
    gl.setRenderTarget(rt);
    gl.setClearColor(0x000000, 1);
    gl.clear();
    gl.render(scene, cam);
    gl.readRenderTargetPixels(rt, 0, 0, W, H, buf);
    let n = 0;
    for (let i = 0; i < buf.length; i += 4) if (buf[i] > 200) n++;
    out[name] = n;
  }
  for (const [m, mat] of saved) m.material = mat;
  scene.background = bg;
  gl.setRenderTarget(null);
  rt.dispose();
  return out;
}

const damp = (a: number, b: number, lambda: number, dt: number) =>
  THREE.MathUtils.lerp(a, b, 1 - Math.exp(-lambda * dt));

/**
 * Takes over R3F's render loop:
 *   1. scene → low-res HDR colour target (with shadows); twice as fine on the high tier
 *   2. scene → low-res normal + depth target (outline source)
 *   3. the player alone → colour + depth (to draw him through scenery)
 *   4. full-screen composite: nearest upscale with sub-pixel camera
 *      offset, outlines, tone map, ordered dither, palette snap.
 */
export function PixelRenderer() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const fx = useGame((s) => s.fx);
  const pixelScale = useGame((s) => s.pixelScale);
  const setId = useGame((s) => s.set);
  const variant = useGame((s) => s.variant);
  const lens = getSet(setId, variant).camera ?? INDOORS;
  // without the pixels the picture is already as fine as the screen
  const samples = useQuality((s) => TIERS[s.tier].samples);
  const fine = fx.pixel && samples > 1;
  const pipe = useMemo(createPipeline, []);

  useEffect(() => () => pipe.dispose(), [pipe]);

  useLayoutEffect(() => {
    const buf = gl.getDrawingBufferSize(new THREE.Vector2());
    const auto = Math.max(2, Math.round(buf.y / TARGET_LINES));
    const chosen = pixelScale ?? auto;
    // out of doors the art pixels are smaller; the interface keeps its own size
    const framing = Math.max(2, Math.round(chosen / lens.wide));
    const rtScale = fx.pixel ? framing : 1;
    const m = rig.margin;
    const lw = Math.ceil(buf.x / rtScale) + m * 2;
    const lh = Math.ceil(buf.y / rtScale) + m * 2;
    pipe.colorRT.setSize(fine ? lw * 2 : lw, fine ? lh * 2 : lh);
    pipe.uniforms.uFine.value = fine ? 1 : 0;
    pipe.normalRT.setSize(lw, lh);
    pipe.bodyRT.setSize(lw, lh);

    rig.scene = scene;
    const cam = rig.camera;
    cam.aspect = lw / lh;
    const worldPerTexel = rtScale / (TPU * framing);
    rig.distance = (lh * worldPerTexel) / (2 * Math.tan(THREE.MathUtils.degToRad(lens.fov) / 2));
    rig.pitch = THREE.MathUtils.degToRad(lens.pitch);
    rig.beyond = lens === INDOORS ? 0 : lens.ahead * Math.cos(rig.pitch);
    rig.snap = true;
    cam.updateProjectionMatrix();

    rig.rtScale = rtScale;
    rig.rtSize.set(lw, lh);
    rig.dpr = dpr;
    rig.cssHeight = size.height;

    const u = pipe.uniforms;
    u.uLow.value.set(lw, lh);
    u.uScreen.value.copy(buf);
    u.uScale.value = rtScale;
    u.uGrazing.value = lens === INDOORS ? 0 : 1;
    useGame.getState().setActiveScale(chosen);
    document.documentElement.style.setProperty("--px", `${chosen / dpr}px`);
  }, [gl, scene, size, dpr, fx.pixel, pixelScale, lens, pipe, fine]);

  useEffect(() => {
    const u = pipe.uniforms;
    u.uOutline.value = fx.outline ? 1 : 0;
    u.uPalette.value = fx.palette ? 1 : 0;
    u.uDither.value = fx.dither ? 1 : 0;
  }, [fx, pipe]);

  useEffect(() => newScene(), [setId, variant]);

  useEffect(() => {
    rig.measure = (names) => measure(gl, names);
    rig.renderer = gl;
    return () => {
      rig.measure = null;
      rig.renderer = null;
    };
  }, [gl]);

  useFrame((_, delta) => {
    watchPace(delta * 1000);
    const dt = Math.min(delta, 1 / 20);
    const cam = rig.camera;
    const view = rig.view;
    let sx = 0;
    let sy = 0;

    if (view) {
      // a fixed eye: no follow, no snapping, a close near plane
      setLens(cam, view.fov, 0.1);
      cam.position.copy(view.pos);
      cam.up.set(0, 1, 0);
      cam.lookAt(view.target);
      cam.updateMatrixWorld();
      rig.sub.set(0, 0);
      rig.focal = 0;
    } else {
      setLens(cam, lens.fov, 5);
      // --- follow -------------------------------------------------------
      // look a little past the player, toward the back wall
      const near = lens !== INDOORS && rig.cast.length > 0 ? 1 : 0;
      rig.close = rig.snap ? near : damp(rig.close, near, 2.6, dt);
      const share = 1 - (1 - NEARER) * rig.close;
      const aheadShare = 1 - (1 - AHEAD_NEAR) * rig.close;
      const b = rig.set?.cameraBounds ?? { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };
      const tx = THREE.MathUtils.clamp(rig.target.x, b.minX, b.maxX);
      const ty = rig.target.y * 0.6;
      const tz = THREE.MathUtils.clamp(
        rig.target.z - lens.ahead * aheadShare,
        b.minZ,
        b.maxZ + lens.ahead * (1 - aheadShare),
      );
      const { down, taller } = fromPitch(rig.pitch);
      const at = rig.cast.length
        ? stage({ x: tx, z: tz }, rig.cast, freeOfText(), { down, taller, zoom: lens === INDOORS ? 1 : 1 / NEARER })
        : { x: tx, z: tz };
      // never past the sides or the back of the set; past its front there is only the dark
      at.x = THREE.MathUtils.clamp(at.x, b.minX, b.maxX);
      at.z = THREE.MathUtils.clamp(at.z, b.minZ, b.maxZ + 3 + lens.ahead * (1 - aheadShare));
      if (rig.snap) {
        rig.focus.set(at.x, ty, at.z);
        rig.snap = false;
      }
      rig.focus.x = damp(rig.focus.x, at.x, 3.2, dt);
      rig.focus.y = damp(rig.focus.y, ty, 3.2, dt);
      rig.focus.z = damp(rig.focus.z, at.z, 3.2, dt);

      const up = new THREE.Vector3(0, Math.cos(rig.pitch), -Math.sin(rig.pitch));
      const back = new THREE.Vector3(0, Math.sin(rig.pitch), Math.cos(rig.pitch));
      cam.position.copy(rig.focus).addScaledVector(back, rig.distance * share + rig.beyond * aheadShare);
      cam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), up, back));

      // --- snap to the texel grid -----------------------------------------
      // Move the camera only in whole art pixels (so texels don't swim), and
      // hand the remainder to the composite, which slides the upscaled image
      // by that fraction for smooth scrolling.
      const texelWorld = (2 * rig.distance * share * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / rig.rtSize.y;
      const cx = cam.position.x / texelWorld;
      const cy = cam.position.dot(up) / texelWorld;
      sx = Math.round(cx);
      sy = Math.round(cy);
      cam.position.x += (sx - cx) * texelWorld;
      cam.position.addScaledVector(up, (sy - cy) * texelWorld);
      cam.updateMatrixWorld();
      rig.sub.set(cx - sx, cy - sy);
      // in a room everything is near the focal plane, and one slide for all keeps the grid whole
      rig.focal = lens === INDOORS ? 0 : rig.distance * share;

      // --- the player on the grid -----------------------------------------
      // He moves with the camera, so the remainder would shake him to and fro by an art
      // pixel. He is drawn at the middle of a texel, and the composite puts him back.
      const feet = rig.target.clone().project(cam);
      const depth = cam.position.clone().sub(rig.target).dot(back);
      const px = (feet.x * 0.5 + 0.5) * rig.rtSize.x;
      const py = (feet.y * 0.5 + 0.5) * rig.rtSize.y;
      const dx = Math.floor(px) + 0.5 - px;
      const dy = Math.floor(py) + 0.5 - py;
      const focal = rig.distance * share;
      const texelThere = (texelWorld * depth) / focal;
      rig.body?.position.copy(rig.target).addScaledVector(up, dy * texelThere);
      if (rig.body) rig.body.position.x += dx * texelThere;
      pipe.uniforms.uBodyOffset.value.set(
        rig.margin + (rig.sub.x * focal) / depth + dx,
        rig.margin + (rig.sub.y * focal) / depth + dy,
      );
    }

    const u = pipe.uniforms;
    u.uOffset.value.set(rig.margin + rig.sub.x, rig.margin + rig.sub.y);
    u.uFocal.value = rig.focal;
    u.uDitherOrigin.value.set(((sx % 4) + 4) % 4, ((sy % 4) + 4) % 4);
    u.uNear.value = cam.near;
    const haze = rig.set?.haze;
    if (haze) u.uHaze.value.set(haze.color);
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    u.uRay.value.set(half * cam.aspect, half);
    u.uHazeAt.value.set(haze?.near ?? 0, haze?.far ?? 1, haze?.amount ?? 0, haze?.until ?? 1e6);

    // --- 1. colour --------------------------------------------------------
    cam.layers.enable(NO_OUTLINE);
    gl.setRenderTarget(pipe.colorRT);
    if (u.uFine.value) {
      const { elements } = cam.projectionMatrix;
      const [right, up] = [elements[8]!, elements[9]!];
      elements[8] = right + (2 * SHIFT) / rig.rtSize.x;
      elements[9] = up + (2 * SHIFT) / rig.rtSize.y;
      sampling.uSamples.value = 2;
      sampling.uArt.value.copy(rig.rtSize);
      gl.render(scene, cam);
      sampling.uSamples.value = 1;
      elements[8] = right;
      elements[9] = up;
    } else gl.render(scene, cam);

    // --- 2. normals + depth --------------------------------------------
    const bg = scene.background;
    scene.background = null;
    scene.overrideMaterial = pipe.normalMat;
    cam.layers.disable(NO_OUTLINE);
    gl.shadowMap.autoUpdate = false;
    gl.setRenderTarget(pipe.normalRT);
    gl.setClearColor(0x8080ff, 1);
    gl.clear();
    gl.render(scene, cam);
    gl.shadowMap.autoUpdate = true;
    scene.overrideMaterial = null;
    scene.background = bg;
    cam.layers.enable(NO_OUTLINE);

    // --- 3. the player alone ---------------------------------------------
    // never in a fixed close-up: there the eye is his own
    const body = !view && ghost.pairs.length > 0;
    u.uBody.value = body ? 1 : 0;
    if (body) {
      for (const [mesh, proxy] of ghost.pairs) proxy.matrixWorld.copy(mesh.matrixWorld);
      gl.setRenderTarget(pipe.bodyRT);
      gl.setClearColor(0x000000, 0);
      gl.clear();
      gl.render(ghost.scene, cam);
    }

    // --- 4. composite -----------------------------------------------------
    gl.setRenderTarget(null);
    gl.render(pipe.quadScene, pipe.quadCam);
  }, 1);

  return null;
}
