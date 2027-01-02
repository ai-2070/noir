/**
 * The large talking figures of a conversation: whoever speaks stands before the scene,
 * the player's own figure on the left and everybody else on the right, lit by the
 * place's colour script. They are drawn into the same picture as the scene, in a thin
 * slice of depth before everything (`inFront`), so that brush, lines and grading treat
 * them as they treat the rest.
 */
import * as THREE from "three";
import { CHAPTERS } from "../../content/registry";
import { useGame } from "../../core/game";
import { isBusy } from "../../core/store";
import type { CharacterId } from "../../core/types";
import { applyFrame, basePose, idle, makeFrame, talk, type Frame } from "../animate";
import { speaking } from "../cues";
import { makeCharacter, type CharacterRig, type ModelId } from "../models";
import { rig } from "../rig";
import { animateFace, onTwos } from "./face";
import type { Mood } from "./mood";

/** The slice of depth the figures live in; the shaders know it too (`BUST` in shaders.ts). */
export const SLICE = 0.01;
/** Height of the picture, in world units at the figure: how large people are. */
const VIEW = 1.9;
/** Where a figure stands across the picture (-1 to 1), and how far beyond the edge it waits. */
const STAND = 0.52;
const AWAY = 1.7;

interface Figure {
  who: CharacterId | null;
  rig: CharacterRig | null;
  frame: Frame;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  side: -1 | 1;
  /** Now, in units of half a picture width. */
  at: number;
  /** 1 when it is this one's turn. */
  lead: number;
  crown: number;
}

const ease = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));

export class Busts {
  private left: Figure;
  private right: Figure;
  private key = new THREE.Color();
  private rim = new THREE.Color();
  private cache = new Map<string, CharacterRig>();
  /** How much a conversation fills the picture: 0 none, 1 full. */
  presence = 0;

  constructor() {
    this.left = this.figure(-1);
    this.right = this.figure(1);
  }

  private figure(side: -1 | 1): Figure {
    const scene = new THREE.Scene();
    const sky = new THREE.HemisphereLight("#8f8fc0", "#4a2c46", 2.7);
    // the key comes from the middle of the picture, where the scene is, and low enough from
    // the side that half a face lies in shadow; the other light from behind
    const key = new THREE.DirectionalLight("#ffffff", 3.4);
    key.position.set(-side * 3.6, 2.1, 1.5);
    key.name = "key";
    const back = new THREE.DirectionalLight("#ffffff", 2.2);
    back.position.set(side * 3.2, 1.6, -2.4);
    back.name = "back";
    scene.add(sky, key, back);
    return {
      who: null,
      rig: null,
      frame: makeFrame(),
      scene,
      camera: new THREE.PerspectiveCamera(14, 16 / 9, 5, 300),
      side,
      at: AWAY,
      lead: 0,
      crown: 3.1,
    };
  }

  light(m: Mood) {
    // the place tints the light, but skin has to stay skin
    this.key.set(m.light).lerp(new THREE.Color("#fff6ea"), 0.55);
    this.rim.set(m.rim);
    for (const f of [this.left, this.right]) {
      (f.scene.getObjectByName("key") as THREE.DirectionalLight).color.copy(this.key);
      (f.scene.getObjectByName("back") as THREE.DirectionalLight).color.copy(this.rim);
    }
  }

  private cast(f: Figure, who: CharacterId) {
    if (f.who === who) return;
    if (f.rig) f.scene.remove(f.rig.root);
    let c = this.cache.get(who);
    if (!c) {
      c = makeCharacter(who as ModelId);
      this.cache.set(who, c);
    }
    basePose(f.frame, "stand");
    applyFrame(c, f.frame, 1);
    c.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(c.joints.head ?? c.root);
    f.crown = box.max.y;
    // a new face on the same side comes in from a little further out
    f.at = Math.max(f.at, f.who ? STAND + 0.12 : AWAY);
    f.who = who;
    f.rig = c;
    f.scene.add(c.root);
  }

  update(dt: number, t: number) {
    const g = useGame.getState();
    const player = CHAPTERS[g.chapter].player;
    if (g.phase === "title") return this.title(dt, t);
    const talking = g.phase === "play" && !g.view && !g.journalOpen && !g.puzzle && !g.card && isBusy(g);
    const who = talking ? g.dialogue?.who : undefined;
    if (who) this.cast(who === player ? this.left : this.right, who);

    const mine = who === player;
    // while the player picks an answer he stands there thinking, and the other waits for it
    const leftIn = talking && (mine || (!!g.choice && !!this.right.who && this.right.at < 1));
    if (talking && g.choice) this.cast(this.left, player);
    // the other stays through the player's own lines, and leaves when the narrator takes over
    const rightIn = talking && !!this.right.who && (who ? true : !!g.choice);
    const places: [Figure, boolean, boolean][] = [
      [this.left, leftIn, mine || !!g.choice],
      [this.right, rightIn, !mine && !!who],
    ];
    let widest = 0;
    for (const [f, here, lead] of places) {
      f.at = ease(f.at, here ? STAND : AWAY, here ? 11 : 7, dt);
      f.lead = ease(f.lead, lead ? 1 : 0, 9, dt);
      if (!here && f.at > AWAY - 0.05) {
        f.at = AWAY;
        if (f.rig) f.scene.remove(f.rig.root);
        f.who = f.rig = null;
        continue;
      }
      widest = Math.max(widest, 1 - (f.at - STAND) / (AWAY - STAND));
      this.pose(f, t, !!who && g.dialogue?.who === f.who && speaking(g.dialogue, t));
    }
    this.presence = Math.max(0, widest);
    rig.between.left = leftIn ? 0.34 : 0;
    rig.between.right = rightIn ? 0.64 : 1;
  }

  /** On the title he stands alone at the right, looking past us. */
  private title(dt: number, t: number) {
    const f = this.right;
    this.cast(f, "detective");
    f.at = ease(f.at, STAND - 0.06, 2.2, dt);
    f.lead = ease(f.lead, 1, 3, dt);
    this.pose(f, t, false);
    this.presence = 0.75 * Math.min(1, Math.max(0, 1 - (f.at - STAND) / (AWAY - STAND)));
    rig.between.left = 0;
    rig.between.right = 1;
  }

  private pose(f: Figure, t: number, says: boolean) {
    const c = f.rig;
    if (!c || !f.who) return;
    const now = onTwos(t);
    const seed = f.who.length * 0.37 + f.who.charCodeAt(0);
    basePose(f.frame, "stand");
    idle(f.frame, f.who as ModelId, now + seed, false, 0.25);
    if (says) talk(f.frame, f.who as ModelId, now + seed, false);
    // turned toward the other, the eyes toward us
    c.root.rotation.y = -f.side * 0.5;
    f.frame.head[1] += f.side * 0.16;
    f.frame.head[0] = f.frame.head[0] * 0.5 + 0.02;
    applyFrame(c, f.frame, 0.35);
    if (c.joints.torso) c.joints.torso.scale.y = 1 + Math.sin(now * 1.6 + seed) * 0.006;
    animateFace(c, t, seed, says);
  }

  /** Draws whoever is there into the current target. `geo` takes the place of every material. */
  render(
    gl: THREE.WebGLRenderer,
    target: THREE.WebGLRenderTarget,
    main: THREE.PerspectiveCamera,
    geo?: THREE.Material,
  ) {
    if (!this.presence) return;
    const context = gl.getContext();
    const auto = gl.autoClear;
    gl.autoClear = false;
    gl.setRenderTarget(target);
    context.depthRange(0, SLICE);
    for (const f of [this.left, this.right]) {
      if (!f.rig) continue;
      const cam = f.camera;
      cam.near = main.near;
      cam.far = main.far;
      cam.aspect = target.width / target.height;
      cam.updateProjectionMatrix();
      const lean = 1 + 0.035 * f.lead;
      const view = VIEW / lean;
      const distance = view / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
      // the crown stands at 70% of the height; the feet are far below the edge
      const y = f.crown - view * 0.2;
      cam.position.set(0, y + 0.18, distance);
      cam.lookAt(0, y, 0);
      // the lens is shifted, not the figure, so that nobody is seen from the side for standing at it
      const narrow = Math.min(1, 16 / 9 / cam.aspect);
      cam.projectionMatrix.elements[8] = -f.side * f.at * narrow;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const key = f.scene.getObjectByName("key") as THREE.DirectionalLight;
      key.intensity = 1.3 + 2.1 * f.lead;
      f.scene.overrideMaterial = geo ?? null;
      gl.render(f.scene, cam);
      f.scene.overrideMaterial = null;
    }
    context.depthRange(0, 1);
    gl.autoClear = auto;
  }
}
