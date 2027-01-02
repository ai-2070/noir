/**
 * Four samples to the art pixel, for machines that can afford it.
 *
 * On the high tier the scene is drawn at twice the art resolution and averaged down
 * before the palette, so that a chalk line, a railing or a far window is a line and not
 * a row of chance hits. Three things must not be averaged, and none needs a list:
 *
 *   Lettering. Letters are drawn one texel to the art pixel and turn to mush between
 *   two. Whatever canvas a font has drawn on is known here (`lettering`), and every
 *   material that shows such a canvas is "crisp": the composite takes its one middle
 *   sample, which is the very one the low tier draws. A new sign need do nothing.
 *   Letters built as geometry say `material.userData.crisp = true`.
 *
 *   Points. Dust, snow and smoke are whole texels: they are set on the art grid.
 *
 *   Lines. Rain is one pixel wide at any resolution, so it is drawn stronger instead.
 */
import * as THREE from "three";
import { dress, dressKey } from "./anime/surface";
import { isAnime } from "./look";

const lettered = new WeakSet<object>();

/** Every routine that draws letters calls this with the context it draws on. */
export function lettering(ctx: CanvasRenderingContext2D) {
  lettered.add(ctx.canvas);
}

/** Shows letters, and so is never averaged. */
export function isCrisp(m: THREE.Material) {
  if (m.userData.crisp === true) return true;
  const map = (m as THREE.MeshBasicMaterial).map;
  // a texture redrawn for the anime look remembers the board it was made from
  const board: unknown = map?.userData.board ?? map?.image;
  return !!board && lettered.has(board);
}

/** What the colour pass is drawing with just now; one sample for every other render. */
export const sampling = {
  uSamples: { value: 1 },
  uArt: { value: new THREE.Vector2(1, 1) },
};

/** How far the picture is moved, in art pixels, so that the first of the four samples is the middle of the art pixel. */
export const SHIFT = 0.25;

const POINTS = /* glsl */ `
  if (uSamples > 1.5) {
    vec2 seen = (gl_Position.xy / gl_Position.w * 0.5 + 0.5) * uArt + ${SHIFT};
    vec2 first = ceil(seen - gl_PointSize * 0.5 - 0.5);
    gl_Position.xy = ((first + gl_PointSize * 0.5) / uArt * 2.0 - 1.0) * gl_Position.w;
    gl_PointSize *= 2.0;
  }
}`;

/**
 * A negative alpha marks a crisp texel. Opaque surfaces write theirs unblended, nothing
 * reads it on the low tier, and what is blended over it cannot lift it back above zero
 * short of covering it.
 */
const CRISP = "#include <dithering_fragment>\n  gl_FragColor.a = -1000.0;";

/**
 * A board far off has less than one art pixel to the texel, and the middle of the pixel
 * then steps over whole columns: a stem goes, or a dot, and with its dot an Arabic letter
 * becomes another one. So the pixel looks just far enough to its sides that no texel
 * falls between two of them, and of what it sees it takes what stands out from the
 * ground: ink before board. Face to face with the board nothing changes.
 */
const INK = /* glsl */ `
#ifdef USE_MAP
  vec4 inked = texture2D(map, vMapUv);
  {
    vec2 size = vec2(textureSize(map, 0));
    vec2 across = dFdx(vMapUv) * uSamples;
    vec2 down = dFdy(vMapUv) * uSamples;
    vec2 per = vec2(length(across * size), length(down * size));
    if (max(per.x, per.y) > 1.02) {
      vec2 reach = max(vec2(0.0), 0.5 - 0.5 / max(per, 1.0)) + 0.01;
      vec3 ground = vec3(0.0);
      for (int y = -2; y <= 2; y++)
        for (int x = -2; x <= 2; x++) ground += texture2D(map, vMapUv + vec2(x, y) / size).rgb;
      ground /= 25.0;
      float most = distance(inked.rgb, ground);
      for (int i = 0; i < 4; i++) {
        vec2 side = (vec2(i & 1, i >> 1) * 2.0 - 1.0) * reach;
        vec4 seen = texture2D(map, vMapUv + across * side.x + down * side.y);
        float stands = distance(seen.rgb, ground);
        if (stands > most) {
          most = stands;
          inked = seen;
        }
      }
    }
  }
  diffuseColor *= inked;
#endif`;

/** A board, and not a house front with a name on it: there the windows would shout. */
const BOARD = 8192;
const isBoard = (m: THREE.Material) => {
  const { width, height } = ((m as THREE.MeshBasicMaterial).map?.image ?? {}) as { width?: number; height?: number };
  return isCrisp(m) && !!width && !!height && width * height <= BOARD;
};

const marks = (m: THREE.Material) => isCrisp(m) && !m.transparent;

THREE.Material.prototype.onBeforeCompile = function (this: THREE.Material, shader) {
  if (isAnime()) return dress(this, shader, isCrisp(this));
  if (marks(this)) shader.fragmentShader = shader.fragmentShader.replace("#include <dithering_fragment>", CRISP);
  if (isBoard(this)) {
    shader.uniforms.uSamples = sampling.uSamples;
    shader.fragmentShader = `uniform float uSamples;\n${shader.fragmentShader.replace("#include <map_fragment>", INK)}`;
  }
  // hiding a point sets its size to 0.0; whoever sets another is drawing points
  if (!/gl_PointSize = (?!0\.0)/.test(shader.vertexShader)) return;
  Object.assign(shader.uniforms, sampling);
  shader.vertexShader = `uniform float uSamples;\nuniform vec2 uArt;\n${shader.vertexShader.replace(/\}\s*$/, POINTS)}`;
  shader.fragmentShader = `uniform float uSamples;\n${shader.fragmentShader.replaceAll("gl_FragCoord.xy", "(gl_FragCoord.xy / uSamples)")}`;
};
THREE.Material.prototype.customProgramCacheKey = function (this: THREE.Material) {
  if (isAnime()) return dressKey(this, isCrisp(this));
  return `${marks(this) ? "crisp" : ""}${isBoard(this) ? " board" : ""}`;
};
