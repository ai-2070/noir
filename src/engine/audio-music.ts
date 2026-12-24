/**
 * Sparse generative noir: a slow piano line, a plucked bass, a bandoneón-like
 * reed. Every phrase is rolled fresh and long silences separate them.
 * OWNER: the audio lane.
 */
import { between, burst, hz, pick, tone, type Out, type Rand } from "./audio-core";

export function piano(ctx: BaseAudioContext, out: Out, t: number, midi: number, vel: number, rand: Rand) {
  const f = hz(midi);
  const ring = Math.max(1.2, 4.5 - (midi - 48) / 14);
  const partials = [
    [1, 1],
    [2.003, 0.34],
    [3.01, 0.14],
    [4.02, 0.06],
  ];
  for (const [ratio, amp] of partials) {
    tone(ctx, out, { t, f: f * ratio, g: vel * amp, a: 0.006, d: ring / ratio ** 0.7 });
  }
  // the second string, a hair sharp: this is what makes it shimmer like a piano
  tone(ctx, out, { t, f: f * 1.0025, g: vel * 0.45, a: 0.008, d: ring * 1.2 });
  burst(ctx, out, { t, f: Math.min(4000, f * 6), filter: "lowpass", g: vel * 0.5, d: 0.04 }, rand);
}

export function bass(ctx: BaseAudioContext, out: Out, t: number, midi: number, vel: number, rand: Rand) {
  const f = hz(midi);
  tone(ctx, out, { t, f: f * 1.02, to: f, glide: 0.08, type: "triangle", lp: 520, g: vel, a: 0.012, d: 2.4 });
  tone(ctx, out, { t, f: f * 2, g: vel * 0.22, a: 0.01, d: 0.9 });
  burst(ctx, out, { t, noise: "brown", filter: "lowpass", f: 500, g: vel * 0.8, d: 0.06 }, rand);
}

/** A held chord on two slightly detuned reeds per note, swelling with the bellows. */
export function bandoneon(ctx: BaseAudioContext, out: Out, t: number, chord: number[], dur: number, vel: number) {
  for (const midi of chord) {
    for (const cents of [-6, 7]) {
      tone(ctx, out, {
        t,
        f: hz(midi) * 2 ** (cents / 1200),
        type: "sawtooth",
        lp: 950,
        g: vel,
        a: dur * 0.4,
        h: dur * 0.2,
        d: dur * 0.9,
        pan: cents / 30,
      });
    }
  }
}

export interface MusicStyle {
  /** Seconds before the first phrase. */
  first: [number, number];
  /** Silence after a phrase. */
  gap: [number, number];
  level: number;
  /** MIDI note of the key, around the piano's lower middle. */
  root: number;
  bassOnly?: boolean;
}

/** D-minor colours: natural minor with the major sixth and seventh as passing tones. */
const SCALE = [0, 2, 3, 5, 7, 8, 9, 10, 11];
/** Chord roots a phrase may sit on: i, iv, bVI, v. */
const DEGREES = [0, 0, 5, 8, 7];
const CHORD = [0, 3, 7, 10, 14];

/** Schedule one phrase at `t` and return how long it lasts. */
export function phrase(ctx: BaseAudioContext, out: Out, t: number, style: MusicStyle, rand: Rand) {
  const { root, level } = style;
  const degree = pick(rand, DEGREES);
  const low = root - 24 + degree;
  const beat = between(rand, 0.55, 0.85);
  const vel = () => level * between(rand, 0.7, 1);
  const roll = rand();

  if (style.bassOnly || roll < 0.2) {
    let at = t;
    for (const step of [0, pick(rand, [7, 3, 10]), pick(rand, [5, -2, 0])].slice(0, 2 + Math.round(rand()))) {
      bass(ctx, out, at, low + step, vel() * 1.3, rand);
      at += beat * pick(rand, [2, 3, 4]);
    }
    return at - t + 2;
  }

  bass(ctx, out, t, low, vel(), rand);

  if (roll < 0.4) {
    // a rolled chord, then perhaps one note left hanging above it
    let at = t + beat;
    for (const step of CHORD.slice(1, 4 + Math.round(rand()))) {
      piano(ctx, out, at, root + degree + step - 12, vel() * 0.55, rand);
      at += between(rand, 0.05, 0.14);
    }
    if (rand() < 0.6) piano(ctx, out, at + beat * 3, root + degree + pick(rand, [14, 12, 17]), vel() * 0.6, rand);
    return at - t + beat * 3 + 3;
  }

  // a short walking line, stepwise with the odd leap, settling on a chord tone
  const count = 3 + Math.floor(rand() * 4);
  let index = pick(rand, [4, 6, 7, 9]);
  let at = t + beat * pick(rand, [0, 0.5, 1]);
  for (let i = 0; i < count; i++) {
    const octave = Math.floor(index / SCALE.length);
    const step = SCALE[((index % SCALE.length) + SCALE.length) % SCALE.length] + 12 * octave;
    const last = i === count - 1;
    piano(ctx, out, at, root + (last ? degree + pick(rand, [0, 3, 7, 14]) : step), vel(), rand);
    at += beat * pick(rand, [1, 1, 1.5, 2, 0.66]);
    index = Math.max(0, Math.min(15, index + pick(rand, [-2, -1, -1, 1, 1, 3])));
  }
  if (rand() < 0.5) bass(ctx, out, t + (at - t) * 0.6, low + 7, vel() * 0.7, rand);
  return at - t + 3;
}
