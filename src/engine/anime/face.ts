/** Blinking and speaking, for the faces of the anime look. Drawn on twos, like the rest of it. */
import type { CharacterRig } from "../models";

/** Anime is drawn twelve times a second, however often it is shown. */
export const onTwos = (t: number) => Math.floor(t * 12) / 12;

const wobble = (n: number, seed: number) => {
  const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * `mood` lifts the brows (1) or draws them down (-1). Without an anime face, nothing
 * happens: the pixel art's people have no lids to lower.
 */
export function animateFace(c: CharacterRig, t: number, seed: number, talking: boolean, mood = 0) {
  const { face } = c;
  if (!face) return;
  const f = Math.floor(t * 12);
  // a blink every three or four seconds, now and then a double one
  const beat = Math.floor(t / 3.4 + seed);
  const into = (t / 3.4 + seed - beat) * 3.4 - wobble(beat, seed) * 2;
  const shut = (into > 0 && into < 0.13) || (wobble(beat, seed + 5) > 0.75 && into > 0.26 && into < 0.37);
  face.eyes.open.visible = !shut;
  face.eyes.shut.visible = shut;
  // syllables: two frames to a mouth, resting on a shut one now and then
  const n = Math.floor(f / 2);
  const v = wobble(n, seed + 9);
  const say = !talking || v < 0.28 ? "shut" : v < 0.68 ? "half" : "open";
  face.mouth.shut.visible = say === "shut";
  face.mouth.half.visible = say === "half";
  face.mouth.open.visible = say === "open";
  const lift = mood * 0.012 + (talking && wobble(Math.floor(t * 0.9), seed + 3) > 0.6 ? 0.009 : 0);
  face.brows.position.copy(face.browsAt);
  face.brows.position.y += lift;
}
