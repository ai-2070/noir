/**
 * The passes of the anime look and the pictures they hand on: brush, lines, glow, camera
 * stand, smoothing. One is made for the window, and a small one for the cut-in of the eyes.
 */
import * as THREE from "three";
import type { Mood } from "./mood";
import { DOWN, FLOW, FLOW_BLUR, FULL, LINES, PAINT, SMOOTH, STAND, UP } from "./shaders";

const GLOWS = 5;

export type Studio = ReturnType<typeof createStudio>;

/** An sRGB ink as the numbers the camera stand works in. */
function ink(v: THREE.Vector3, hex: string) {
  const c = new THREE.Color(hex).convertLinearToSRGB();
  return v.set(c.r, c.g, c.b);
}

type Uniforms = Record<string, { value: unknown }>;

function pass(fragmentShader: string, uniforms: Uniforms, blending: THREE.Blending = THREE.NoBlending) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: FULL,
    fragmentShader,
    uniforms,
    blending,
    depthTest: false,
    depthWrite: false,
  });
}

export function createStudio() {
  const target = (type: THREE.TextureDataType, filter: THREE.MagnificationTextureFilter, more = {}) =>
    new THREE.WebGLRenderTarget(4, 4, {
      type,
      minFilter: filter as THREE.MinificationTextureFilter,
      magFilter: filter,
      generateMipmaps: false,
      depthBuffer: false,
      ...more,
    });
  const half = THREE.HalfFloatType;
  const byte = THREE.UnsignedByteType;
  const withDepth = (rt: THREE.WebGLRenderTarget) => {
    rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    return rt;
  };
  const scene = target(half, THREE.LinearFilter, { depthBuffer: true });
  const geo = withDepth(target(byte, THREE.NearestFilter, { depthBuffer: true }));
  const body = withDepth(target(half, THREE.NearestFilter, { depthBuffer: true }));
  const flowA = target(half, THREE.LinearFilter);
  const flowB = target(half, THREE.LinearFilter);
  const paint = target(half, THREE.LinearFilter);
  const lines = target(byte, THREE.LinearFilter);
  const picture = target(byte, THREE.LinearFilter);
  const soft = target(half, THREE.LinearFilter);
  const glow = Array.from({ length: GLOWS }, () => target(half, THREE.LinearFilter));
  const all = [scene, geo, body, flowA, flowB, paint, lines, picture, soft, ...glow];

  const v2 = () => ({ value: new THREE.Vector2() });
  const tex = (t: THREE.Texture | null) => ({ value: t });
  const texel = v2();
  const near = { value: 5 };
  const far = { value: 300 };
  /** Normals and depth to a pixel, each way. */
  const fine = { value: 1 };
  const flow = pass(FLOW, { tColor: tex(scene.texture), uTexel: texel });
  const flowBlur = pass(FLOW_BLUR, { tFlow: tex(null), uStep: v2() });
  const brush = pass(PAINT, {
    tColor: tex(scene.texture),
    tFlow: tex(flowA.texture),
    uTexel: texel,
    uRadius: { value: 4 },
  });
  const line = pass(LINES, {
    tGeo: tex(geo.texture),
    tDepth: tex(geo.depthTexture),
    uNear: near,
    uFar: far,
    uPx: { value: 1 },
    uGrazing: { value: 0 },
    uFine: fine,
  });
  const down = pass(DOWN, { tFrom: tex(null), uTexel: v2(), uFirst: { value: 0 } });
  const up = pass(UP, { tFrom: tex(null), uTexel: v2(), uShare: { value: 1 } }, THREE.AdditiveBlending);
  const stand = pass(STAND, {
    tPaint: tex(paint.texture),
    tLines: tex(lines.texture),
    tGlow: tex(glow[0]!.texture),
    tDepth: tex(geo.depthTexture),
    tBody: tex(body.texture),
    tBodyDepth: tex(body.depthTexture),
    uBody: { value: 0 },
    uTexel: texel,
    uAspect: { value: 1 },
    uNear: near,
    uFar: far,
    uHaze: { value: new THREE.Color() },
    uHazeAt: { value: new THREE.Vector4() },
    uRay: v2(),
    uShadow: { value: new THREE.Vector3() },
    uLight: { value: new THREE.Vector3() },
    uTint: { value: 0.3 },
    uExposure: { value: 1 },
    uContrast: { value: 1 },
    uSaturation: { value: 1 },
    uBloom: { value: 0.5 },
    uWash: { value: new THREE.Vector3() },
    uWashed: { value: 0 },
    uDarkTop: { value: new THREE.Vector3() },
    uDarkLow: { value: new THREE.Vector3() },
    uTime: { value: 0 },
    uTalk: { value: 0 },
    tSoft: tex(soft.texture),
    uFine: fine,
  });
  const smooth = pass(SMOOTH, { tPicture: tex(picture.texture), uTexel: texel, uScreen: v2() });
  const passes = [flow, flowBlur, brush, line, down, up, stand, smooth];

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), flow);
  quad.frustumCulled = false;
  const quads = new THREE.Scene();
  quads.add(quad);
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  return {
    scene,
    geo,
    body,
    flowA,
    flowB,
    paint,
    lines,
    picture,
    soft,
    glow,
    texel,
    near,
    far,
    flow,
    flowBlur,
    brush,
    line,
    down,
    up,
    stand,
    smooth,
    grade(m: Mood) {
      const u = stand.uniforms;
      ink(u.uShadow!.value as THREE.Vector3, m.shadow);
      ink(u.uLight!.value as THREE.Vector3, m.light);
      ink(u.uWash!.value as THREE.Vector3, m.wash);
      ink(u.uDarkTop!.value as THREE.Vector3, m.dark[0]);
      ink(u.uDarkLow!.value as THREE.Vector3, m.dark[1]);
      u.uTint!.value = m.tint;
      u.uExposure!.value = m.exposure;
      u.uContrast!.value = m.contrast;
      u.uSaturation!.value = m.saturation;
      u.uBloom!.value = m.bloom;
      u.uWashed!.value = m.washed;
    },
    /** Passes 4 to 8 over what has been drawn into `scene` and `geo`. */
    finish(gl: THREE.WebGLRenderer, to: THREE.WebGLRenderTarget | null, talking = false) {
      const run = (material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) => {
        quad.material = material;
        gl.setRenderTarget(target);
        gl.render(quads, flat);
      };
      // --- 4. brush ---------------------------------------------------------------
      let painted = scene.texture;
      if ((brush.uniforms.uRadius!.value as number) > 0.5) {
        run(flow, flowA);
        flowBlur.uniforms.tFlow!.value = flowA.texture;
        (flowBlur.uniforms.uStep!.value as THREE.Vector2).set(1, 0);
        run(flowBlur, flowB);
        flowBlur.uniforms.tFlow!.value = flowB.texture;
        (flowBlur.uniforms.uStep!.value as THREE.Vector2).set(0, 1);
        run(flowBlur, flowA);
        run(brush, paint);
        painted = paint.texture;
      }
      stand.uniforms.tPaint!.value = painted;

      if (talking) {
        down.uniforms.tFrom!.value = painted;
        (down.uniforms.uTexel!.value as THREE.Vector2).set(2 / scene.width, 2 / scene.height);
        down.uniforms.uFirst!.value = 0;
        run(down, soft);
      }

      // --- 5. lines -----------------------------------------------------------------
      run(line, lines);

      // --- 6. glow --------------------------------------------------------------------
      let from = scene;
      glow.forEach((to, i) => {
        down.uniforms.tFrom!.value = from.texture;
        (down.uniforms.uTexel!.value as THREE.Vector2).set(1 / from.width, 1 / from.height);
        down.uniforms.uFirst!.value = i === 0 ? 1 : 0;
        run(down, to);
        from = to;
      });
      gl.autoClear = false;
      for (let i = GLOWS - 1; i > 0; i--) {
        const small = glow[i]!;
        up.uniforms.tFrom!.value = small.texture;
        (up.uniforms.uTexel!.value as THREE.Vector2).set(1 / small.width, 1 / small.height);
        up.uniforms.uShare!.value = 0.85;
        run(up, glow[i - 1]!);
      }
      gl.autoClear = true;

      // --- 7, 8 ----------------------------------------------------------------------
      run(stand, picture);
      run(smooth, to);
    },
    size(w: number, h: number, samples: number, finer: 1 | 2 = 1) {
      fine.value = finer;
      geo.setSize(w * finer, h * finer);
      for (const rt of [scene, body, paint, lines, picture]) rt.setSize(w, h);
      if (scene.samples !== samples) {
        scene.samples = samples;
        scene.dispose();
      }
      const hw = Math.ceil(w / 2);
      const hh = Math.ceil(h / 2);
      flowA.setSize(hw, hh);
      flowB.setSize(hw, hh);
      soft.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
      glow.forEach((rt, i) =>
        rt.setSize(Math.max(1, Math.ceil(w / 2 ** (i + 1))), Math.max(1, Math.ceil(h / 2 ** (i + 1)))),
      );
      texel.value.set(1 / w, 1 / h);
      stand.uniforms.uAspect!.value = w / h;
      line.uniforms.uPx!.value = Math.max(0.8, h / 1080);
    },
    dispose() {
      for (const rt of all) {
        rt.depthTexture?.dispose();
        rt.dispose();
      }
      for (const p of passes) p.dispose();
      quad.geometry.dispose();
    },
  };
}
