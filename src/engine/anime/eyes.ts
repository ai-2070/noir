/**
 * The cut to the eyes: when something does not fit, a strip of the detective's face fills
 * the band the interface tears across the picture (ui/anime/Notices.tsx). It is drawn by
 * the same passes as everything else, twelve times a second, into a canvas in that band.
 */
import * as THREE from "three";
import { CHAPTERS } from "../../content/registry";
import { useGame } from "../../core/game";
import { applyFrame, basePose, makeFrame } from "../animate";
import { makeCharacter, type CharacterRig, type ModelId } from "../models";
import { SLICE } from "./busts";
import { geoMaterial } from "./geo";
import { moodOf } from "./mood";
import type { Studio } from "./studio";

const W = 1040;
const H = 340;
/** The lids stay down this long, and then open wide. */
const OPENS = 0.28;

export class EyesCut {
  private studio: Studio | null = null;
  private target: THREE.WebGLRenderTarget | null = null;
  private place: HTMLElement | null = null;
  private context: CanvasRenderingContext2D | null = null;
  private began = 0;
  private drawing = -1;
  private who: ModelId | null = null;
  private person: CharacterRig | null = null;
  private middle = new THREE.Vector3();
  private tall = 0.4;
  private readonly scene = new THREE.Scene();
  /** A long lens from some way off: nearer, it would stand inside the head. */
  private readonly camera = new THREE.PerspectiveCamera(3.4, W / H, 0.5, 60);
  private readonly pixels = new Uint8Array(W * H * 4);
  private readonly back = new THREE.DirectionalLight("#ffffff", 3);

  constructor(private readonly make: () => Studio) {
    const key = new THREE.DirectionalLight("#fff2dc", 3.6);
    key.position.set(-3.4, 1.6, 2.6);
    this.back.position.set(3, 0.6, -1.2);
    this.scene.add(new THREE.HemisphereLight("#6d78b0", "#2a1634", 1.3), key, this.back);
  }

  /** Once a frame. Costs one look at the page while no band is up. */
  tick(gl: THREE.WebGLRenderer, t: number) {
    const place = document.getElementById("cutin-eyes");
    if (!place) {
      this.place = null;
      return;
    }
    if (place !== this.place) {
      this.place = place;
      this.began = t;
      this.drawing = -1;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      place.append(canvas);
      this.context = canvas.getContext("2d");
      this.seat();
    }
    const drawing = Math.floor((t - this.began) * 12);
    if (drawing === this.drawing || !this.context || !this.person) return;
    this.drawing = drawing;
    this.draw(gl, t - this.began);
  }

  /** Puts the right man before the lens, and finds his eyes. */
  private seat() {
    const g = useGame.getState();
    const who = CHAPTERS[g.chapter].player;
    const m = moodOf(g.set, g.variant);
    this.back.color.set(m.accent);
    if (!this.studio) {
      this.studio = this.make();
      this.studio.size(W, H, 4, 2);
      this.studio.brush.uniforms.uRadius!.value = 0;
      this.studio.line.uniforms.uPx!.value = 1.5;
      this.target = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false });
      (this.studio.smooth.uniforms.uScreen!.value as THREE.Vector2).set(W, H);
    }
    this.studio.grade({ ...m, exposure: 1.15, contrast: 1.3, washed: 0, bloom: 0.2, dark: ["#08060c", "#08060c"] });
    if (who === this.who) return;
    if (this.person) this.scene.remove(this.person.root);
    this.who = who;
    const c = makeCharacter(who);
    const f = makeFrame();
    basePose(f, "stand");
    applyFrame(c, f, 1);
    c.root.rotation.y = 0.16;
    this.scene.add(c.root);
    c.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(c.face?.eyes.open ?? c.joints.head ?? c.root);
    box.getCenter(this.middle);
    // a strip as wide as the face: two and a half times the span of the eyes
    this.tall = ((box.max.x - box.min.x) * (c.face ? 1.75 : 1.5) * H) / W;
    this.person = c;
  }

  private draw(gl: THREE.WebGLRenderer, t: number) {
    const { studio: st, target, person, camera, scene } = this;
    if (!st || !target || !person) return;
    const { face } = person;
    if (face) {
      const shut = t < OPENS;
      face.eyes.open.visible = !shut;
      face.eyes.shut.visible = shut;
      face.brows.position.copy(face.browsAt);
      // the brows come down as he sees it
      face.brows.position.y -= shut ? 0 : 0.008;
    }
    // the lens closes in, quickly and then hardly at all
    const near = 1.16 - 0.16 * (1 - Math.exp(-t * 5)) - 0.03 * t * 0.3;
    const distance = (this.tall * near) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    camera.position.set(this.middle.x, this.middle.y, this.middle.z + distance);
    camera.lookAt(this.middle);
    camera.updateMatrixWorld();
    st.near.value = camera.near;
    st.far.value = camera.far;
    st.stand.uniforms.uTime!.value = t;
    gl.setRenderTarget(st.scene);
    gl.setClearColor(0x020104, 1);
    gl.clear();
    // drawn like the large figures, with their lines
    const context = gl.getContext();
    context.depthRange(0, SLICE);
    gl.autoClear = false;
    gl.render(scene, camera);
    scene.overrideMaterial = geoMaterial;
    gl.setRenderTarget(st.geo);
    gl.setClearColor(0x8080ff, 1);
    gl.clear();
    gl.render(scene, camera);
    scene.overrideMaterial = null;
    gl.autoClear = true;
    context.depthRange(0, 1);
    st.finish(gl, target);
    gl.readRenderTargetPixels(target, 0, 0, W, H, this.pixels);
    gl.setRenderTarget(null);
    // read from the bottom up, shown from the top down
    const image = this.context!.createImageData(W, H);
    for (let y = 0; y < H; y++) image.data.set(this.pixels.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    for (let i = 3; i < image.data.length; i += 4) image.data[i] = 255;
    this.context!.putImageData(image, 0, 0);
  }

  dispose() {
    this.studio?.dispose();
    this.target?.dispose();
  }
}
