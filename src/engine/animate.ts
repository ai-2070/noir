/**
 * Posing. Every frame a character builds the pose it wants (base, then walk or
 * idle habits, then talk) and eases its joints toward it, so nothing snaps.
 *
 * Rotations are radians. About X, negative swings a limb forward. About Z,
 * positive swings a hanging limb toward +x (inward for "L", outward for "R").
 * The tail (coat, skirt, robe) can also be gathered up and let out front to back.
 */
import * as THREE from "three";
import type { Pose } from "../core/types";
import { isAnime } from "./look";
import { JOINTS, type CharacterRig, type Joint, type ModelId } from "./models";

type Vec = [number, number, number];
export type Frame = Record<Joint, Vec> & {
  /** Hips offset from rest, up. */
  lift: number;
  /** How much of its length the tail hangs: under 1 when it is sat on. */
  hang: number;
  /** Front-to-back fullness of the tail: over 1 when the legs stride under it. */
  swell: number;
};

export const HIP = 1.45;
/** Hips drop this far onto a seat 1.0 high. */
const SEAT = HIP - 1.15;

export function makeFrame(): Frame {
  const f = { lift: 0, hang: 1, swell: 1 } as Frame;
  for (const j of JOINTS) f[j] = [0, 0, 0];
  return f;
}

/** Blend the rig toward a frame; `k` = 1 sets it outright. */
export function applyFrame(c: CharacterRig, f: Frame, k: number) {
  for (const j of JOINTS) {
    const node = c.joints[j];
    if (!node) continue;
    const [x, y, z] = f[j];
    const r = node.rotation;
    r.set(r.x + (x - r.x) * k, r.y + (y - r.y) * k, r.z + (z - r.z) * k);
  }
  const hips = c.joints.hips;
  const rest = c.rest.hips;
  if (hips && rest) hips.position.y += (rest.y + f.lift - hips.position.y) * k;
  const tail = c.joints.tail;
  if (tail) {
    tail.scale.y += (f.hang - tail.scale.y) * k;
    tail.scale.z += (f.swell - tail.scale.z) * k;
  }
}

/** Overwrite `f` with the still pose. */
export function basePose(f: Frame, pose: Pose) {
  for (const j of JOINTS) f[j].fill(0);
  f.lift = 0;
  f.hang = f.swell = 1;
  if (pose === "sit" || pose === "desk") {
    f.lift = -SEAT - 0.04;
    // A lap: knees forward and apart, shins down to the floor from a 1.0 seat,
    // the coat or skirt gathered under him rather than hanging to the ground.
    f.thighL[0] = f.thighR[0] = -1.28;
    f.thighL[2] = -0.17;
    f.thighR[2] = 0.17;
    f.shinL[0] = f.shinR[0] = 1.24;
    f.shinL[2] = 0.11;
    f.shinR[2] = -0.11;
    f.tail[0] = -0.92;
    f.hang = 0.52;
    f.swell = 1.12;
    f.torso[0] = 0.13;
    f.head[0] = -0.07;
    // hands on the knees, or forward on the desk top
    const desk = pose === "desk";
    f.upperArmL[0] = f.upperArmR[0] = desk ? -0.6 : -0.42;
    f.foreArmL[0] = f.foreArmR[0] = desk ? -1.0 : -0.72;
    f.foreArmL[2] = desk ? 0.22 : 0.2;
    f.foreArmR[2] = desk ? -0.22 : -0.2;
  } else if (pose === "lie") {
    f.upperArmL[2] = -0.5;
    f.upperArmR[2] = 0.9;
    f.thighL[0] = -0.25;
    f.shinL[0] = 0.5;
  } else {
    f.foreArmL[0] = f.foreArmR[0] = -0.16;
    if (pose === "lean") {
      f.torso[0] = 0.16;
      f.upperArmL[0] = -0.4;
      f.foreArmL[0] = -0.8;
    }
  }
}

// ---------------------------------------------------------------------------
// Habits: what each person does while nobody is talking to them
// ---------------------------------------------------------------------------

/** 0→1→0 for `length` seconds out of every `period`. */
function pulse(t: number, period: number, length: number, ease = 0.45) {
  const u = t % period;
  return u < length ? Math.max(0, Math.min(1, u / ease, (length - u) / ease)) : 0;
}

/** Ease `f`'s joint toward a target by `amount`. */
function toward(f: Frame, j: Joint, x: number, z: number, amount: number) {
  f[j][0] += (x - f[j][0]) * amount;
  f[j][2] += (z - f[j][2]) * amount;
}

type Habit = (f: Frame, t: number, seated: boolean) => void;

/** Seated, their long skirts lie along the lap and fall from the knee. */
const ROBED: ReadonlySet<ModelId> = new Set<ModelId>(["oldclerk", "judge", "osman"]);

/**
 * Nobody stands to attention: the weight is on one leg, the other knee gives a
 * little, the toes turn out and one elbow is more bent than the other. Which
 * side, and how much, is the person's own.
 */
function stance(f: Frame, who: ModelId) {
  let n = 0;
  for (let i = 0; i < who.length; i++) n = (n * 31 + who.charCodeAt(i)) % 997;
  const side = n % 2 ? 1 : -1;
  const much = 0.7 + (n % 7) / 10;
  f.hips[2] += 0.03 * side * much;
  f.thighL[2] -= 0.03 * side * much;
  f.thighR[2] -= 0.03 * side * much;
  f.torso[2] -= 0.022 * side * much;
  f.head[2] += 0.035 * side * much;
  f.thighL[1] -= 0.16;
  f.thighR[1] += 0.16;
  const free = side > 0 ? "L" : "R";
  f[`thigh${free}`][0] -= 0.1 * much;
  f[`shin${free}`][0] += 0.17 * much;
  f[`foreArm${free}`][0] -= 0.14 * much;
}

/** Arms hanging their full length down the seams of the coat. */
const atHisSides: Habit = (f, _, seated) => {
  if (seated) return;
  f.upperArmL[0] += 0.07;
  f.upperArmR[0] += 0.05;
  f.foreArmL[0] += 0.06;
  f.foreArmR[0] += 0.08;
  f.foreArmL[2] += 0.05;
  f.foreArmR[2] -= 0.05;
};

/** A hand up to the brim to settle the hat. */
const hatBrim: Habit = (f, t, seated) => {
  const u = seated ? 0 : pulse(t + 8, 19, 1.9, 0.5);
  if (!u) return;
  toward(f, "upperArmR", -1.0, 0.45, u);
  toward(f, "foreArmR", -1.85, -0.55, u);
  f.head[0] += 0.14 * u;
};

/** Shift the weight from foot to foot. */
const sway =
  (amount: number, speed: number): Habit =>
  (f, t, seated) => {
    if (seated) return;
    const s = Math.sin(t * speed) * amount;
    f.hips[2] += s;
    f.thighL[2] -= s;
    f.thighR[2] -= s;
    f.torso[2] -= s * 0.5;
  };

const glance =
  (amount: number, speed: number): Habit =>
  (f, t) => {
    f.head[1] += Math.sin(t * speed) * amount + Math.sin(t * speed * 2.3 + 1) * amount * 0.4;
  };

/** The right hand comes up to the mouth or chin now and then. */
const handToFace =
  (period: number, length: number, nod = 0): Habit =>
  (f, t) => {
    const u = pulse(t, period, length);
    if (!u) return;
    toward(f, "upperArmR", -0.65, -0.2, u);
    toward(f, "foreArmR", -2.2, -0.3, u);
    f.head[0] += nod * u;
  };

/** Head down over papers, the right hand busy in short runs. */
const writes: Habit = (f, t) => {
  const busy = pulse(t, 7, 4.4);
  f.head[0] += 0.22 * busy;
  f.foreArmR[2] += Math.sin(t * 11) * 0.12 * busy;
  f.foreArmR[0] += Math.sin(t * 5.5) * 0.06 * busy;
};

/** Head down, turns a page with a sweep of the hand. */
const reads: Habit = (f, t, seated) => {
  f.head[0] += 0.18 * pulse(t, 9, 6.5);
  const turn = pulse(t, 6.5, 1.1, 0.35);
  toward(f, "foreArmR", seated ? -1.35 : -1.2, -0.65, turn);
  if (!seated) {
    // holding the notes
    f.upperArmL[0] = -0.3;
    f.foreArmL[0] = -1.25;
    f.foreArmL[2] = 0.35;
  }
};

/** Both hands working at something in front of the body. */
const handiwork =
  (speed: number, size: number): Habit =>
  (f, t, seated) => {
    const busy = pulse(t, 8, 5.5);
    if (!seated) {
      toward(f, "upperArmL", -0.45, 0, busy);
      toward(f, "upperArmR", -0.45, 0, busy);
      toward(f, "foreArmL", -1.1, 0.4, busy);
      toward(f, "foreArmR", -1.1, -0.4, busy);
    }
    f.foreArmL[0] += Math.sin(t * speed) * size * busy;
    f.foreArmR[0] += Math.sin(t * speed + 2.4) * size * busy;
    f.head[0] += 0.14 * busy;
  };

/** Wiping the counter in circles. */
const wipes: Habit = (f, t) => {
  const busy = pulse(t, 9, 5);
  toward(f, "upperArmR", -0.75 + Math.sin(t * 4.2) * 0.18, Math.cos(t * 4.2) * 0.25, busy);
  toward(f, "foreArmR", -0.75, -0.2, busy);
  f.torso[0] += 0.12 * busy;
  f.head[0] += 0.14 * busy;
};

const HABITS: Partial<Record<ModelId, Habit[]>> = {
  detective: [atHisSides, sway(0.03, 0.7), glance(0.3, 0.4), hatBrim],
  defender: [atHisSides, sway(0.03, 0.55), glance(0.2, 0.3), handToFace(17, 2.4, 0.08)],
  chief: [handToFace(9, 2.6), sway(0.02, 0.45), glance(0.1, 0.25)],
  barath: [handiwork(6, 0.07), glance(0.3, 0.7)],
  weisz: [sway(0.02, 0.5), glance(0.15, 0.4)],
  marta: [
    (f, t) => {
      // looks down, and now and then draws a long breath
      f.head[0] += 0.2 - 0.14 * pulse(t, 11, 3, 1.4);
      f.head[1] += Math.sin(t * 0.21) * 0.12;
    },
  ],
  cleaner: [
    (f, t, seated) => {
      // wringing her hands
      const fret = pulse(t, 5.5, 3);
      if (seated) {
        f.foreArmL[2] += Math.sin(t * 6) * 0.14 * fret;
        f.foreArmR[2] += Math.sin(t * 6) * 0.14 * fret;
      }
      f.head[0] += 0.18;
      f.head[1] += Math.sin(t * 0.9) * 0.16 * (1 - fret);
    },
  ],
  neighbor: [glance(0.45, 1.05), sway(0.035, 1.1)],
  policeman: [writes, glance(0.15, 0.5)],
  sergeant: [
    (f, t, seated) => {
      if (seated) return;
      // hands behind his back, rocking on his heels
      f.upperArmL[0] = f.upperArmR[0] = 0.28;
      f.foreArmL[0] = f.foreArmR[0] = 0.12;
      f.foreArmL[2] = 0.5;
      f.foreArmR[2] = -0.5;
      f.torso[0] += Math.sin(t * 1.3) * 0.035;
    },
    glance(0.3, 0.4),
  ],
  coroner: [writes, sway(0.015, 0.4)],
  osman: [handToFace(12, 3.4, 0.1), glance(0.12, 0.28)],
  binder: [handiwork(3.4, 0.22)],
  officer: [
    (f, t) => {
      // the stamp goes up, and comes down
      const u = t % 4.6;
      const raise = u < 0.7 ? u / 0.7 : u < 0.85 ? 1 - (u - 0.7) / 0.15 : 0;
      f.foreArmR[0] -= raise * 0.75;
      f.upperArmR[0] -= raise * 0.3;
      f.head[0] += 0.12;
    },
    glance(0.1, 0.33),
  ],
  receptionist: [
    (f, t) => {
      // drums his fingers on the desk
      const tap = pulse(t, 7.5, 2.2);
      toward(f, "upperArmR", -0.55, 0, tap);
      toward(f, "foreArmR", -0.95 + Math.sin(t * 13) * 0.12, -0.15, tap);
    },
    glance(0.2, 0.45),
    sway(0.015, 0.6),
  ],
  oldclerk: [
    (f, t, seated) => {
      // on his low stool, folded forward over his knees
      if (seated) {
        f.torso[0] += 0.2;
        f.head[0] -= 0.1;
        f.upperArmL[0] -= 0.14;
        f.upperArmR[0] -= 0.14;
      }
      // nods off, and catches himself
      const u = t % 10;
      const droop = u < 6 ? Math.min(1, u / 5) : u < 6.3 ? 1 - (u - 6) / 0.3 : 0;
      f.head[0] += droop * 0.45;
      f.torso[0] += droop * 0.08;
    },
  ],
  aldana: [
    (f, t) => {
      // swirls his glass, sips
      const sip = pulse(t, 10, 2.2);
      f.foreArmL[2] += Math.sin(t * 5) * 0.08 * (1 - sip);
      toward(f, "upperArmL", -0.8, 0.22, sip);
      toward(f, "foreArmL", -2.05, 0.25, sip);
      f.head[0] -= 0.12 * sip;
    },
  ],
  bartender: [handiwork(7, 0.1), glance(0.2, 0.35)],
  teaboy: [sway(0.045, 1.3), glance(0.55, 0.8)],
  lawyer: [reads],
  ito: [
    (f, t) => {
      // very still; now and then a small, correct bow of the head
      f.head[0] += 0.24 * pulse(t, 8, 1.6, 0.6);
    },
  ],
  liaison: [reads, glance(0.12, 0.5)],
  sato: [reads, glance(0.2, 0.6)],
  // at his post: gloved hands folded in front of him, a small bow now and then
  kobanOfficer: [
    (f, t, seated) => {
      if (seated) return;
      f.upperArmL[0] = f.upperArmR[0] = -0.16;
      f.foreArmL[0] = f.foreArmR[0] = -0.5;
      f.foreArmL[2] = 0.45;
      f.foreArmR[2] = -0.45;
      f.torso[0] += 0.3 * pulse(t, 11, 1.8, 0.7);
    },
    glance(0.25, 0.45),
  ],
  cabbie: [sway(0.035, 0.9), glance(0.5, 0.6)],
  florist: [sway(0.045, 1.1), glance(0.45, 0.7)],
  oldman: [glance(0.25, 0.35)],
  townman: [glance(0.5, 0.5)],
  townwoman: [sway(0.035, 1.0), glance(0.4, 0.6)],
  youth: [sway(0.06, 1.5), glance(0.6, 0.9)],
  prosecutor: [reads, handToFace(19, 2)],
  judge: [writes, glance(0.22, 0.22)],
  juror: [glance(0.35, 0.3), handiwork(2.2, 0.05)],
  guard: [sway(0.03, 0.35), glance(0.6, 0.25)],
  caretaker: [sway(0.035, 0.8), glance(0.35, 0.6), handToFace(13, 2.2, 0.1)],
  pensioner: [handiwork(8.5, 0.09), glance(0.2, 0.5)],
  barkeep: [wipes, glance(0.2, 0.3)],
  // Keller does not fidget
  keller: [glance(0.05, 0.14)],
};

/** Layer this person's habits onto a base pose. `calm` 0 silences them (in conversation). */
const scratch = makeFrame();
export function idle(f: Frame, who: ModelId, t: number, seated: boolean, calm = 1) {
  // breathing, and the way they stand, go on through a conversation
  const breath = Math.sin(t * 1.5);
  f.upperArmL[2] -= 0.012 * breath;
  f.upperArmR[2] += 0.012 * breath;
  f.head[0] += 0.012 * breath;
  if (!seated) stance(f, who);
  else if (ROBED.has(who)) {
    f.tail[0] = -1.3;
    // the fuller robes of the anime lie flat on the lap only when they are gathered in
    if (isAnime()) f.swell = 0.5;
    f.hang = 0.46;
    f.thighL[2] = -0.04;
    f.thighR[2] = 0.04;
    f.shinL[2] = f.shinR[2] = 0;
    f.foreArmL[2] += 0.22;
    f.foreArmR[2] -= 0.22;
  }
  if (calm <= 0) return;
  for (const j of JOINTS) for (let i = 0; i < 3; i++) scratch[j][i] = f[j][i]!;
  for (const habit of HABITS[who] ?? []) habit(scratch, t, seated);
  for (const j of JOINTS) for (let i = 0; i < 3; i++) f[j][i] = f[j][i]! + (scratch[j][i]! - f[j][i]!) * calm;
}

// ---------------------------------------------------------------------------
// Talking
// ---------------------------------------------------------------------------

type Manner = "hand" | "both" | "point" | "still";

const MANNER: Partial<Record<ModelId, Manner>> = {
  chief: "both",
  cleaner: "both",
  barkeep: "both",
  caretaker: "both",
  binder: "both",
  pensioner: "both",
  teaboy: "both",
  prosecutor: "point",
  sergeant: "point",
  judge: "still",
  ito: "still",
  marta: "still",
  keller: "still",
  weisz: "still",
};

/** The beat of a spoken line: a hand that comes up for a phrase and drops again, and a moving head. */
export function talk(f: Frame, who: ModelId, t: number, seated: boolean) {
  const manner = MANNER[who] ?? "hand";
  const beat = Math.sin(t * 5.2) * 0.6 + Math.sin(t * 8.3) * 0.4;
  f.head[0] += Math.sin(t * 6.4) * (manner === "still" ? 0.07 : 0.1);
  f.head[2] += Math.sin(t * 2.1) * 0.06;
  f.torso[0] += (seated ? 0.03 : 0.05) + Math.sin(t * 2.6) * 0.025;
  if (manner === "still") return;
  const phrase = (phase: number) => THREE.MathUtils.smoothstep(Math.sin(t * 1.7 + phase), -0.7, 0.1);
  const arm = (side: "L" | "R", phase: number, lift: number, u: number) => {
    const b = Math.sin(t * 5.2 + phase) * 0.3 + Math.sin(t * 2.4 + phase) * 0.14;
    const inward = side === "L" ? 1 : -1;
    toward(f, `upperArm${side}`, (seated ? -0.45 : -0.28) - lift, -inward * 0.14, u);
    toward(f, `foreArm${side}`, -1.3 - b, inward * 0.1, u);
  };
  if (manner === "point") {
    arm("R", 0, 0.55, phrase(0));
    f.foreArmR[0] += (0.55 - beat * 0.2) * phrase(0);
    return;
  }
  arm("R", 0, 0, phrase(0));
  if (manner === "both") arm("L", Math.PI * 0.7, 0, phrase(Math.PI * 0.4));
}

// ---------------------------------------------------------------------------
// The player: walking and the ladder
// ---------------------------------------------------------------------------

/** World units covered by one full stride (two steps). */
export const STRIDE = 3.5;

/** Blend a walk cycle over `f`. `phase` advances 2π per STRIDE; `k` is 0 at rest, 1 walking. */
export function walk(f: Frame, phase: number, k: number, run: number) {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  const reach = 0.5 + run * 0.24;
  const bendKnee = 0.95 + run * 0.5;
  const swing = 0.38 + run * 0.34;
  f.thighL[0] = -s * reach * k;
  f.thighR[0] = s * reach * k;
  // the knee folds while its leg swings through, and gives a little on landing
  f.shinL[0] = (Math.max(0, c) * bendKnee + Math.max(0, s) * 0.12) * k;
  f.shinR[0] = (Math.max(0, -c) * bendKnee + Math.max(0, -s) * 0.12) * k;
  // arms swing against the legs, elbows folding as they come forward
  f.upperArmL[0] = (s * swing + 0.04) * k;
  f.upperArmR[0] = (-s * swing + 0.04) * k;
  f.foreArmL[0] = -0.16 - (0.14 + Math.max(0, -s) * 0.5 + run * 0.7) * k;
  f.foreArmR[0] = -0.16 - (0.14 + Math.max(0, s) * 0.5 + run * 0.7) * k;
  // shoulders turn against the hips; the head stays on the way ahead
  f.hips[1] = -s * 0.1 * k;
  f.torso[1] = s * 0.17 * k;
  f.head[1] = -s * 0.08 * k;
  f.hips[2] = c * 0.04 * k;
  f.torso[2] = -c * 0.02 * k;
  f.torso[0] = (0.08 + run * 0.14) * k;
  f.head[0] = -0.05 * k;
  // the coat trails a little and fills out as the legs stride under it
  f.tail[0] = (0.05 + run * 0.14 + Math.sin(phase * 2) * 0.02) * k;
  f.swell = 1 + (Math.abs(s) * 0.2 + run * 0.08) * k;
  // highest as the legs pass, lowest at full stride
  f.lift = (Math.abs(c) - 0.6) * (0.13 + run * 0.06) * k;
}

/**
 * On the stepladder. `u` counts rungs climbed (fractions are the reach to the
 * next one); `moving` 0 is standing at the top, holding on with one hand.
 */
export function climb(f: Frame, u: number, moving: number) {
  for (const j of JOINTS) f[j].fill(0);
  f.lift = 0;
  f.hang = f.swell = 1;
  const step = u * Math.PI;
  const left = Math.max(0, Math.sin(step)) * moving;
  const right = Math.max(0, -Math.sin(step)) * moving;
  f.torso[0] = 0.14;
  f.head[0] = -0.12;
  f.thighL[0] = -0.12 - left * 1.0;
  f.shinL[0] = 0.18 + left * 1.45;
  f.thighR[0] = -0.12 - right * 1.0;
  f.shinR[0] = 0.18 + right * 1.45;
  // hand over hand up the rails, opposite the rising foot
  f.upperArmL[0] = -1.45 - right * 0.75;
  f.upperArmR[0] = -1.45 - left * 0.75;
  f.foreArmL[0] = -0.75 + right * 0.45;
  f.foreArmR[0] = -0.75 + left * 0.45;
  f.tail[0] = 0.12;
}
