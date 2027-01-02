/** What the lines of the anime look are drawn from: normals, and a number for every part of a person. */
import * as THREE from "three";

/** Everything that is not a person. */
const PLACE = 1;

/** Writes the normal, and in alpha the number of a person's part. */
export const geoMaterial = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  uniforms: { uId: { value: PLACE } },
  vertexShader: /* glsl */ `
    // limbs carry their numbers themselves; whatever has no such attribute reads (0, 0, 0, 1)
    in vec4 part;
    uniform float uId;
    flat out float vId;
    out vec3 vN;
    void main() {
      vec3 n = normal;
      #ifdef USE_INSTANCING
        n = mat3(instanceMatrix) * n;
        vec4 p = instanceMatrix * vec4(position, 1.0);
      #else
        vec4 p = vec4(position, 1.0);
      #endif
      vId = part.w > 0.5 ? uId : part.x;
      vN = normalMatrix * n;
      gl_Position = projectionMatrix * modelViewMatrix * p;
    }`,
  fragmentShader: /* glsl */ `
    precision highp float;
    in vec3 vN;
    flat in float vId;
    layout(location = 0) out vec4 fragColor;
    void main() {
      vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
      fragColor = vec4(n * 0.5 + 0.5, vId);
    }`,
});

/** Gives a mesh of people, living or baked into a set, its number in the line pass. */
export function numberPart(mesh: THREE.Mesh, id: number) {
  const set = (v: number) => () => {
    geoMaterial.uniforms.uId!.value = v;
    // a coat skirt is seen from inside too; scenery is not, or what only casts shadows would show
    geoMaterial.side = v === PLACE ? THREE.FrontSide : THREE.DoubleSide;
    geoMaterial.uniformsNeedUpdate = true;
  };
  const before = set(id);
  const after = set(PLACE);
  mesh.onBeforeRender = (_r, _s, _c, _g, material) => {
    if (material === geoMaterial) before();
  };
  mesh.onAfterRender = (_r, _s, _c, _g, material) => {
    if (material === geoMaterial) after();
  };
}
