/**
 * Posing. Every frame a character builds the pose it wants (base, then walk or
 * idle habits, then talk) and eases its joints toward it, so nothing snaps.
 *
 * Rotations are radians. About X, negative swings a limb forward. About Z,
 * positive swings a hanging limb toward +x (inward for "L", outward for "R").
 */
import type { CharacterId, Pose } from "../core/types";
import { JOINTS, type CharacterRig, type Joint } from "./models";

type Vec = [number, number, number];
export type Frame = Record<Joint, Vec> & {
  /** Hips offset from rest, up. */
  lift: number;
};

export const HIP = 1.45;
/** Hips drop this far onto a seat 1.0 high. */
const SEAT = HIP - 1.15;

export function makeFrame(): Frame {
  const f = { lift: 0 } as Frame;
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
}

/** Overwrite `f` with the still pose. */
export function basePose(f: Frame, pose: Pose) {
  for (const j of JOINTS) f[j].fill(0);
  f.lift = 0;
  if (pose === "sit" || pose === "desk") {
    f.lift = -SEAT;
    // thighs slope down to the knee so the feet reach the floor from a 1.0 seat
    f.thighL[0] = f.thighR[0] = -1.15;
    f.shinL[0] = f.shinR[0] = 1.15;
    f.tail[0] = -0.5;
    // hands rest in the lap, or forward on the desk top
    const desk = pose === "desk";
    f.upperArmL[0] = f.upperArmR[0] = desk ? -0.5 : -0.08;
    f.foreArmL[0] = f.foreArmR[0] = desk ? -1.05 : -0.72;
    f.foreArmL[2] = desk ? 0.22 : 0.42;
    f.foreArmR[2] = desk ? -0.22 : -0.42;
  } else if (pose === "lie") {
    f.upperArmL[2] = -0.5;
    f.upperArmR[2] = 0.9;
    f.thighL[0] = -0.25;
    f.shinL[0] = 0.5;
  } else {
    f.foreArmL[0] = f.foreArmR[0] = -0.12;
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

const HABITS: Partial<Record<CharacterId, Habit[]>> = {
  detective: [sway(0.025, 0.7), glance(0.18, 0.4)],
  defender: [sway(0.03, 0.55), glance(0.12, 0.3), handToFace(17, 2.4, 0.08)],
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
    (f, t) => {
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
export function idle(f: Frame, who: CharacterId, t: number, seated: boolean, calm = 1) {
  if (calm <= 0) return;
  for (const j of JOINTS) for (let i = 0; i < 3; i++) scratch[j][i] = f[j][i]!;
  for (const habit of HABITS[who] ?? []) habit(scratch, t, seated);
  for (const j of JOINTS) for (let i = 0; i < 3; i++) f[j][i] = f[j][i]! + (scratch[j][i]! - f[j][i]!) * calm;
}

// ---------------------------------------------------------------------------
// Talking
// ---------------------------------------------------------------------------

type Manner = "hand" | "both" | "point" | "still";

const MANNER: Partial<Record<CharacterId, Manner>> = {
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

/** The beat of a spoken line: a lifted hand and a moving head. */
export function talk(f: Frame, who: CharacterId, t: number, seated: boolean) {
  const manner = MANNER[who] ?? "hand";
  const beat = Math.sin(t * 5.2) * 0.6 + Math.sin(t * 8.3) * 0.4;
  f.head[0] += Math.sin(t * 6.4) * (manner === "still" ? 0.07 : 0.1);
  f.head[2] += Math.sin(t * 2.1) * 0.05;
  if (manner === "still") return;
  const arm = (side: "L" | "R", phase: number, lift: number) => {
    const b = Math.sin(t * 5.2 + phase) * 0.28 + Math.sin(t * 2.4 + phase) * 0.12;
    const inward = side === "L" ? 1 : -1;
    f[`upperArm${side}`][0] = (seated ? -0.3 : -0.2) - lift;
    f[`upperArm${side}`][2] = -inward * 0.08;
    f[`foreArm${side}`][0] = -1.25 - b;
    f[`foreArm${side}`][2] = inward * 0.1;
  };
  if (manner === "point") {
    arm("R", 0, 0.55);
    f.foreArmR[0] = -0.75 - beat * 0.2;
    return;
  }
  arm("R", 0, 0);
  if (manner === "both") arm("L", Math.PI * 0.7, 0);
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
  const reach = 0.58 + run * 0.22;
  const bendKnee = 0.95 + run * 0.5;
  f.thighL[0] = -s * reach * k;
  f.thighR[0] = s * reach * k;
  // the knee folds while its leg swings through, and gives a little on landing
  f.shinL[0] = (Math.max(0, c) * bendKnee + Math.max(0, s) * 0.12) * k;
  f.shinR[0] = (Math.max(0, -c) * bendKnee + Math.max(0, -s) * 0.12) * k;
  // arms swing against the legs, elbows folding as they come forward
  f.upperArmL[0] = s * (0.45 + run * 0.3) * k;
  f.upperArmR[0] = -s * (0.45 + run * 0.3) * k;
  f.foreArmL[0] = -0.12 - (Math.max(0, -s) * 0.45 + run * 0.7) * k;
  f.foreArmR[0] = -0.12 - (Math.max(0, s) * 0.45 + run * 0.7) * k;
  // shoulders turn against the hips; the head stays on the way ahead
  f.hips[1] = -s * 0.1 * k;
  f.torso[1] = s * 0.19 * k;
  f.head[1] = -s * 0.09 * k;
  f.hips[2] = c * 0.035 * k;
  f.torso[0] = (0.07 + run * 0.14) * k;
  f.head[0] = -0.04 * k;
  f.tail[0] = (0.05 + run * 0.14 + Math.sin(phase * 2) * 0.015) * k;
  // highest as the legs pass, lowest at full stride
  f.lift = (Math.abs(c) - 0.6) * (0.14 + run * 0.06) * k;
}

/**
 * On the stepladder. `u` counts rungs climbed (fractions are the reach to the
 * next one); `moving` 0 is standing at the top, holding on with one hand.
 */
export function climb(f: Frame, u: number, moving: number) {
  for (const j of JOINTS) f[j].fill(0);
  f.lift = 0;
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
