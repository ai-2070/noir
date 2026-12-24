/**
 * The instruments of the score and the player that keeps a theme running:
 * felt piano, upright bass, brushes, bandoneón, oud, koto, ney, vibraphone and
 * soft strings. What they play is decided in audio-score.ts.
 * OWNER: the audio lane.
 */
import { burst, cached, hz, seeded, tone, type Out, type Rand } from "./audio-core";
import type { Composer, Note, Voice } from "./audio-score";

export function piano(ctx: BaseAudioContext, out: Out, t: number, midi: number, vel: number, rand: Rand, pan = 0) {
  const f = hz(midi);
  const ring = Math.max(1.2, 4.5 - (midi - 48) / 14);
  const partials = [
    [1, 1],
    [2.003, 0.3],
    [3.01, 0.11],
    [4.02, 0.04],
  ];
  for (const [ratio, amp] of partials) {
    tone(ctx, out, { t, f: f * ratio, g: vel * amp, a: 0.008, d: ring / ratio ** 0.7, pan });
  }
  // the second string, a hair sharp: this is what makes it shimmer like a piano
  tone(ctx, out, { t, f: f * 1.0022, g: vel * 0.42, a: 0.01, d: ring * 1.2, pan });
  // the felt on the string
  burst(ctx, out, { t, f: Math.min(2400, f * 5), filter: "lowpass", g: vel * 0.35, d: 0.035, pan }, rand);
}

export function bass(ctx: BaseAudioContext, out: Out, t: number, midi: number, vel: number, rand: Rand) {
  const f = hz(midi);
  tone(ctx, out, { t, f: f * 1.02, to: f, glide: 0.08, type: "triangle", lp: 520, g: vel, a: 0.014, d: 2.4 });
  tone(ctx, out, { t, f: f * 2, g: vel * 0.22, a: 0.012, d: 0.9 });
  burst(ctx, out, { t, noise: "brown", filter: "lowpass", f: 500, g: vel * 0.7, d: 0.06 }, rand);
}

/** A held note on two slightly detuned reeds, swelling with the bellows. */
function reed(ctx: BaseAudioContext, out: Out, t: number, midi: number, vel: number, dur: number, pan: number) {
  const a = Math.min(0.14, dur * 0.3);
  for (const cents of [-5, 6]) {
    tone(ctx, out, {
      t,
      f: hz(midi) * 2 ** (cents / 1200),
      type: "sawtooth",
      lp: Math.min(1500, hz(midi) * 3),
      g: vel,
      a,
      h: Math.max(0, dur - a - 0.1),
      d: 0.35,
      pan: pan + cents / 40,
    });
  }
}

/** Whole samples in the string's loop for a note; `stringRate` makes up the rest. */
const loopLength = (rate: number, midi: number) => Math.max(2, Math.floor(rate / hz(midi) - 0.5));
/** Playback rate that tunes the loop: averaging two neighbours shortens it by half a sample. */
export const stringRate = (rate: number, midi: number) => (hz(midi) * (loopLength(rate, midi) - 0.5)) / rate;

/** Karplus-Strong: a burst of noise going round a string that loses its top. */
export function stringBuffer(ctx: BaseAudioContext, midi: number, kind: "oud" | "koto") {
  return cached(ctx, `${kind}${midi}`, () => {
    const rate = ctx.sampleRate;
    const f = hz(midi);
    const period = loopLength(rate, midi);
    const length = Math.round(2.2 * rate);
    const buffer = ctx.createBuffer(1, length, rate);
    const data = buffer.getChannelData(0);
    const rand = seeded(midi * 31 + (kind === "oud" ? 1 : 2));
    // a softer pick for the oud: the noise is smoothed before it goes round
    const soft = kind === "oud" ? 0.35 : 0.45;
    let low = 0;
    let mean = 0;
    for (let i = 0; i < period; i++) {
      low += (rand() * 2 - 1 - low) * soft;
      data[i] = low;
      mean += low;
    }
    let peak = 0;
    for (let i = 0; i < period; i++) {
      data[i] -= mean / period;
      peak = Math.max(peak, Math.abs(data[i]));
    }
    for (let i = 0; i < period; i++) data[i] /= peak || 1;
    // loss per turn, so that low and high strings die away in similar time
    const loss = 10 ** (-3 / (f * (kind === "oud" ? 1.6 : 2.4)));
    for (let i = period; i < length; i++) data[i] = loss * 0.5 * (data[i - period] + data[i - period + 1]);
    // ease the pick on and the tail off, after the loop has been run
    const attack = Math.round(0.003 * rate);
    for (let i = 0; i < attack; i++) data[i] *= i / attack;
    const fade = Math.round(0.05 * rate);
    for (let i = 0; i < fade; i++) data[length - 1 - i] *= i / fade;
    return buffer;
  });
}

function string(
  ctx: BaseAudioContext,
  out: Out,
  t: number,
  midi: number,
  vel: number,
  kind: "oud" | "koto",
  pan: number,
) {
  const source = ctx.createBufferSource();
  source.buffer = stringBuffer(ctx, midi, kind);
  source.playbackRate.value = stringRate(ctx.sampleRate, midi);
  const low = ctx.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = kind === "oud" ? 1500 : 2500;
  const amp = ctx.createGain();
  amp.gain.value = vel;
  const panner = ctx.createStereoPanner();
  panner.pan.value = pan;
  source.connect(low).connect(amp).connect(panner);
  for (const o of Array.isArray(out) ? out : [out]) panner.connect(o);
  source.onended = () => {
    source.onended = null;
    for (const n of [source, low, amp, panner]) n.disconnect();
  };
  source.start(t);
  source.stop(t + 2.3);
}

/** A reed flute: a near-pure tone, late vibrato and the breath around it. */
function ney(
  ctx: BaseAudioContext,
  out: Out,
  t: number,
  midi: number,
  vel: number,
  dur: number,
  pan: number,
  rand: Rand,
) {
  const f = hz(midi);
  const a = Math.min(0.18, dur * 0.35);
  const end = t + dur + 0.3;
  const osc = ctx.createOscillator();
  // slide up into the note
  osc.frequency.setValueAtTime(f * 0.97, t);
  osc.frequency.exponentialRampToValueAtTime(f, t + a);
  const wobble = ctx.createOscillator();
  wobble.frequency.value = 4.6 + rand();
  const depth = ctx.createGain();
  depth.gain.value = 0;
  depth.gain.setValueAtTime(0, t + a);
  depth.gain.linearRampToValueAtTime(f * 0.008, t + Math.max(a + 0.05, dur * 0.8));
  wobble.connect(depth).connect(osc.frequency);
  const amp = ctx.createGain();
  amp.gain.value = 0;
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(vel, t + a);
  amp.gain.linearRampToValueAtTime(vel * 0.8, t + Math.max(a, dur - 0.05));
  amp.gain.linearRampToValueAtTime(0, end);
  const panner = ctx.createStereoPanner();
  panner.pan.value = pan;
  osc.connect(amp).connect(panner);
  for (const o of Array.isArray(out) ? out : [out]) panner.connect(o);
  osc.onended = () => {
    osc.onended = null;
    for (const n of [osc, wobble, depth, amp, panner]) n.disconnect();
  };
  osc.start(t);
  wobble.start(t);
  osc.stop(end + 0.02);
  wobble.stop(end + 0.02);
  tone(ctx, out, { t, f: f * 2, g: vel * 0.07, a, h: Math.max(0, dur - a), d: 0.3, pan });
  burst(
    ctx,
    out,
    { t, noise: "pink", f: Math.min(2400, f * 2), q: 3, g: vel * 0.5, a, h: Math.max(0, dur - a), d: 0.25, pan },
    rand,
  );
}

function vibes(ctx: BaseAudioContext, out: Out, t: number, midi: number, vel: number, pan: number) {
  const f = hz(midi);
  tone(ctx, out, { t, f, g: vel, a: 0.006, d: 3.4, pan });
  tone(ctx, out, { t, f: f * 1.004, g: vel * 0.35, a: 0.01, d: 3, pan: -pan });
  if (f * 4 < 3600) tone(ctx, out, { t, f: f * 4, g: vel * 0.09, a: 0.004, d: 0.5, pan });
}

function pad(ctx: BaseAudioContext, out: Out, t: number, midi: number, vel: number, dur: number) {
  const a = Math.min(1.6, dur * 0.4);
  for (const cents of [-7, 8]) {
    tone(ctx, out, {
      t,
      f: hz(midi) * 2 ** (cents / 1200),
      type: "triangle",
      lp: 900,
      g: vel,
      a,
      h: Math.max(0, dur - a),
      d: 2,
      pan: cents / 18,
    });
  }
}

/** How loud each voice is at full velocity, to sit them together. */
const GAIN: Record<Voice, number> = {
  piano: 0.1,
  bass: 0.1,
  swish: 0.11,
  tap: 0.09,
  reed: 0.022,
  oud: 0.2,
  koto: 0.15,
  ney: 0.06,
  vibes: 0.07,
  pad: 0.022,
};

export function playNote(ctx: BaseAudioContext, out: Out, t: number, n: Note, rand: Rand) {
  const g = n.vel * GAIN[n.voice];
  switch (n.voice) {
    case "piano":
      return piano(ctx, out, t, n.midi, g, rand, n.pan);
    case "bass":
      return bass(ctx, out, t, n.midi, g, rand);
    case "swish":
      // a brush drawn round the head
      return burst(
        ctx,
        out,
        { t, noise: "pink", f: 1100, to: 2300, q: 0.7, g, a: n.dur * 0.45, d: n.dur * 0.55, pan: n.pan },
        rand,
      );
    case "tap":
      return burst(ctx, out, { t, noise: "pink", f: 1700, q: 0.8, g, a: 0.006, d: 0.11, pan: n.pan }, rand);
    case "reed":
      return reed(ctx, out, t, n.midi, g, n.dur, n.pan);
    case "oud":
    case "koto":
      return string(ctx, out, t, n.midi, g, n.voice, n.pan);
    case "ney":
      return ney(ctx, out, t, n.midi, g, n.dur, n.pan, rand);
    case "vibes":
      return vibes(ctx, out, t, n.midi, g, n.pan);
    case "pad":
      return pad(ctx, out, t, n.midi, g, n.dur);
  }
}

/** Queues a composer's notes a little ahead of the clock. */
export function createPlayer(ctx: BaseAudioContext, score: Composer, out: Out, t0: number, rand: Rand) {
  let cursor = t0 + score.first;
  let pending: { t: number; note: Note }[] = [];
  return {
    schedule(until: number) {
      const now = ctx.currentTime;
      // after a stalled timer, pick up from here: never play a backlog
      if (cursor < now - 0.5) cursor = now + 1;
      while (cursor < until) {
        const phrase = score.next();
        for (const note of phrase.notes) pending.push({ t: cursor + note.at, note });
        cursor += phrase.span;
      }
      pending.sort((a, b) => a.t - b.t);
      let due = 0;
      for (; due < pending.length && pending[due].t < until; due++) {
        const { t, note } = pending[due];
        if (t >= now - 0.05) playNote(ctx, out, Math.max(t, now), note, rand);
      }
      pending = pending.slice(due);
    },
  };
}
