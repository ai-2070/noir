/**
 * The anime look's render loop. The scene is drawn once at the window's own size, and
 * then worked on as an animation studio would: places are painted over with a brush,
 * lines are drawn, and the camera stand adds air, glow and the colour script.
 *
 *   1. scene → light (HDR); what a texel is goes into its alpha (surface.ts)
 *   2. scene → normals, numbers of people's parts, depth: what lines are drawn from
 *   3. the player alone, to show him through scenery
 *   4. flow of the picture → brush   5. lines   6. glow   7. camera stand   8. smoothing
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { useGame } from "../../core/game";
import { getSet } from "../../sets/registry";
import { fit, follow, INDOORS_ANIME } from "../follow";
import { ghost } from "../ghost";
import { NO_OUTLINE } from "../layers";
import { measure } from "../measure";
import { newScene, Pace, useQuality, watchPace, type Tier } from "../quality";
import { rig } from "../rig";
import { sampling } from "../samples";
import { Busts } from "./busts";
import { EyesCut } from "./eyes";
import { geoMaterial } from "./geo";
import { moodOf } from "./mood";
import { createStudio } from "./studio";
import { tendTextures } from "./redraw";
import { studio } from "./surface";

/** Art pixels are gone, but places are still framed as if the window had this many lines of them. */
const TARGET_LINES = 270;

/** What a tier pays for: samples to a pixel, finer lines, reach of the brush at 1080 lines, size of the picture. */
const PAYS: Record<Tier, { samples: number; finer: 1 | 2; brush: number; most: number }> = {
  low: { samples: 0, finer: 1, brush: 0, most: 1080 },
  high: { samples: 4, finer: 2, brush: 4.2, most: 1440 },
};

/**
 * Unlike the pixel art this look fills the whole window, which a small graphics chip may
 * not manage even on the low tier. Then the picture itself gets smaller, step by step,
 * and is drawn out to the window: softer, but in time.
 */
const THRIFT = [1, 0.8, 0.64, 0.5];

export function AnimeRenderer() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const pixelScale = useGame((s) => s.pixelScale);
  const setId = useGame((s) => s.set);
  const variant = useGame((s) => s.variant);
  const tier = useQuality((s) => s.tier);
  const lens = getSet(setId, variant).camera ?? INDOORS_ANIME;
  const [thrift, setThrift] = useState(0);
  const pace = useMemo(() => new Pace(), []);
  const st = useMemo(createStudio, []);
  const busts = useMemo(() => new Busts(), []);
  const eyes = useMemo(() => new EyesCut(createStudio), []);

  useEffect(
    () => () => {
      st.dispose();
      eyes.dispose();
    },
    [st, eyes],
  );

  useLayoutEffect(() => {
    const was = gl.shadowMap.type;
    gl.shadowMap.type = THREE.PCFShadowMap;
    return () => {
      gl.shadowMap.type = was;
    };
  }, [gl]);

  useLayoutEffect(() => {
    const buf = gl.getDrawingBufferSize(new THREE.Vector2());
    const pays = PAYS[tier];
    const rtScale = Math.max(1, buf.y / pays.most) / (tier === "low" ? THRIFT[thrift]! : 1);
    const w = Math.ceil(buf.x / rtScale);
    const h = Math.ceil(buf.y / rtScale);
    st.size(w, h, pays.samples, pays.finer);
    st.brush.uniforms.uRadius!.value = pays.brush * (h / 1080);
    (st.smooth.uniforms.uScreen!.value as THREE.Vector2).copy(buf);

    const chosen = pixelScale ?? Math.max(2, Math.round(buf.y / TARGET_LINES));
    const framing = Math.max(2, chosen / lens.wide);
    rig.margin = 0;
    rig.fine = framing / rtScale;
    rig.scene = scene;
    rig.dpr = dpr;
    rig.cssHeight = size.height;
    fit(lens, { w, h, rtScale, framing });
    sampling.uSamples.value = 1;
    st.line.uniforms.uGrazing!.value = lens === INDOORS_ANIME ? 0 : 1;
    useGame.getState().setActiveScale(chosen);
    document.documentElement.style.setProperty("--px", `${chosen / dpr}px`);
    return () => {
      rig.margin = 2;
    };
  }, [gl, scene, size, dpr, pixelScale, lens, st, tier, thrift]);

  useLayoutEffect(() => {
    const m = moodOf(setId, variant);
    st.grade(m);
    busts.light(m);
    studio.uRim.value.set(m.rim);
    document.documentElement.style.setProperty("--accent", m.accent);
    return () => {
      document.documentElement.style.removeProperty("--accent");
    };
  }, [st, busts, setId, variant]);

  useEffect(() => {
    newScene();
    pace.reset();
  }, [pace, setId, variant, tier]);

  useEffect(() => {
    rig.measure = (names) => measure(gl, names);
    rig.renderer = gl;
    return () => {
      rig.measure = null;
      rig.renderer = null;
    };
  }, [gl]);

  useFrame(({ clock }, delta) => {
    watchPace(delta * 1000);
    // only once the tiers have nothing left to give
    if (tier === "low" && thrift < THRIFT.length - 1 && pace.frame(delta * 1000, "high")) setThrift(thrift + 1);
    const cam = rig.camera;
    follow(lens, Math.min(delta, 1 / 20), false);
    studio.uEye.value.copy(cam.matrixWorld);
    tendTextures(gl);
    st.near.value = cam.near;
    st.far.value = cam.far;
    const u = st.stand.uniforms;
    u.uTime!.value = clock.elapsedTime;
    const haze = rig.set?.haze;
    if (haze) (u.uHaze!.value as THREE.Color).set(haze.color);
    (u.uHazeAt!.value as THREE.Vector4).set(haze?.near ?? 0, haze?.far ?? 1, haze?.amount ?? 0, haze?.until ?? 1e6);
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    (u.uRay!.value as THREE.Vector2).set(half * cam.aspect, half);

    busts.update(Math.min(delta, 1 / 20), clock.elapsedTime);
    u.uTalk!.value = busts.presence;

    // --- 1. light -----------------------------------------------------------
    cam.layers.enable(NO_OUTLINE);
    gl.setRenderTarget(st.scene);
    gl.render(scene, cam);
    busts.render(gl, st.scene, cam);

    // --- 2. what lines are drawn from ----------------------------------------
    const bg = scene.background;
    scene.background = null;
    scene.overrideMaterial = geoMaterial;
    cam.layers.disable(NO_OUTLINE);
    gl.shadowMap.autoUpdate = false;
    gl.setRenderTarget(st.geo);
    gl.setClearColor(0x8080ff, 1);
    gl.clear();
    gl.render(scene, cam);
    busts.render(gl, st.geo, cam, geoMaterial);
    gl.shadowMap.autoUpdate = true;
    scene.overrideMaterial = null;
    scene.background = bg;
    cam.layers.enable(NO_OUTLINE);

    // --- 3. the player alone --------------------------------------------------
    const body = !rig.view && ghost.pairs.length > 0;
    u.uBody!.value = body ? 1 : 0;
    if (body) {
      for (const [mesh, proxy] of ghost.pairs) {
        proxy.matrixWorld.copy(mesh.matrixWorld);
        proxy.visible = mesh.visible;
      }
      gl.setRenderTarget(st.body);
      gl.setClearColor(0x000000, 0);
      gl.clear();
      gl.render(ghost.scene, cam);
    }

    st.finish(gl, null, busts.presence > 0);
    eyes.tick(gl, clock.elapsedTime);
  }, 1);

  return null;
}
