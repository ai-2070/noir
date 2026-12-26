/**
 * The places out of doors. Each has three depths: near, dry and bright, to one
 * side or the other; across the street, with its walls in it; and far off, over the
 * roofs (`far`), dull and wide. Under them lies the wind, which follows the one
 * that moves the leaves on the screen, and what that wind knocks about.
 *
 * Things happen at random: nothing here is a loop, and every call, cry and engine
 * is made afresh. What can wait keeps out of the place's lulls (`sometimes`).
 * Religious sounds are wordless, far off and rare.
 * OWNER: the audio lane.
 */
import { biquad, burst, LOOP_SECONDS, noiseBuffer, pick, tone, type NoiseKind } from "./audio-core";
import {
  babble,
  CROSSING,
  flush,
  ping,
  rustle,
  thud,
  through,
  type Place,
  type PlaceId,
  type Room,
} from "./audio-room";

type To = AudioNode | AudioNode[];
/** [seconds from the start, value], joined by straight lines. */
type Points = [at: number, value: number][];

// ---------------------------------------------------------------------------
// Three kinds of one-off sound: a voice, a swell of noise and an engine
// ---------------------------------------------------------------------------

/** Start a graph of its own and take it down when it has ended. */
function play(r: Room, sources: AudioScheduledSourceNode[], nodes: AudioNode[], t: number, end: number) {
  for (const s of sources) {
    if ("loop" in s && s.loop) (s as AudioBufferSourceNode).start(t, r.between(0, LOOP_SECONDS.white - 1));
    else s.start(t);
    s.stop(end);
  }
  sources[0].onended = () => {
    sources[0].onended = null;
    for (const n of [...sources, ...nodes]) n.disconnect();
  };
}

function follow(param: AudioParam, t: number, points: Points) {
  param.setValueAtTime(points[0][1], t + points[0][0]);
  for (const [at, value] of points.slice(1)) param.linearRampToValueAtTime(value, t + at);
}

/** Wire `nodes` in a row, pan the end of it (still, or travelling) and send it on. */
function chain(r: Room, nodes: AudioNode[], to: To, t: number, seconds: number, pan?: number | [number, number]) {
  if (pan !== undefined) {
    const panner = r.ctx.createStereoPanner();
    if (typeof pan === "number") panner.pan.value = pan;
    else
      follow(panner.pan, t, [
        [0, pan[0]],
        [seconds, pan[1]],
      ]);
    nodes.push(panner);
  }
  for (let i = 1; i < nodes.length; i++) nodes[i - 1].connect(nodes[i]);
  for (const o of Array.isArray(to) ? to : [to]) nodes[nodes.length - 1].connect(o);
  return nodes;
}

function filtered(r: Room, type: BiquadFilterType, f: number, q = 0.7) {
  return biquad(r.ctx, type, f, q);
}

/** A wobble of `depth` around whatever `param` is doing. */
function wobble(r: Room, rate: number, depth: number, param: AudioParam) {
  const osc = r.ctx.createOscillator();
  osc.frequency.value = rate;
  const amount = r.ctx.createGain();
  amount.gain.value = depth;
  osc.connect(amount);
  amount.connect(param);
  return { osc, amount };
}

interface Voice {
  t: number;
  /** [frequency, seconds] steps, each slid into over `glide`. */
  line: [number, number][];
  g: number;
  type?: OscillatorType;
  glide?: number;
  /** Parallel bandpasses [frequency, q]: a throat. */
  formants?: [number, number][];
  lp?: number;
  /** [rate, depth as a share of the pitch]. */
  vibrato?: [number, number];
  /** [rate, depth 0..1] of the loudness: a rasp, a purr, an insect's pulse. */
  flutter?: [number, number];
  a?: number;
  release?: number;
  /** How far the loudness falls between steps, 0..1, so that they are syllables. */
  dip?: number;
  pan?: number;
  to: To;
}

/** A throat, human or animal. */
function voice(r: Room, v: Voice) {
  const a = v.a ?? 0.03;
  const release = v.release ?? 0.1;
  const glide = v.glide ?? 0.05;
  const osc = r.ctx.createOscillator();
  osc.type = v.type ?? "sawtooth";
  const amp = r.ctx.createGain();
  amp.gain.value = 0;
  amp.gain.setValueAtTime(0, v.t);
  amp.gain.linearRampToValueAtTime(v.g, v.t + a);
  osc.frequency.setValueAtTime(v.line[0][0], v.t);
  let at = v.t;
  for (const [i, [f, seconds]] of v.line.entries()) {
    if (i) {
      if (v.dip) {
        amp.gain.setValueAtTime(v.g, at - 0.03);
        amp.gain.linearRampToValueAtTime(v.g * (1 - v.dip), at);
        amp.gain.linearRampToValueAtTime(v.g, at + Math.min(a, seconds * 0.5));
      }
      osc.frequency.linearRampToValueAtTime(f, at + Math.min(glide, seconds));
    }
    at += seconds;
    osc.frequency.setValueAtTime(f, at);
  }
  amp.gain.setValueAtTime(v.g, at);
  amp.gain.linearRampToValueAtTime(0, at + release);

  const sources: AudioScheduledSourceNode[] = [osc];
  const nodes: AudioNode[] = [];
  const throat: AudioNode[] = [];
  if (v.formants) {
    for (const [f, q] of v.formants) {
      const band = filtered(r, "bandpass", f, q);
      osc.connect(band);
      band.connect(amp);
      throat.push(band);
    }
  } else osc.connect(amp);
  const row: AudioNode[] = [amp];
  if (v.flutter) {
    const trem = r.ctx.createGain();
    trem.gain.value = 1 - v.flutter[1] / 2;
    const w = wobble(r, v.flutter[0], v.flutter[1] / 2, trem.gain);
    sources.push(w.osc);
    nodes.push(w.amount);
    row.push(trem);
  }
  if (v.vibrato) {
    const w = wobble(r, v.vibrato[0], v.line[0][0] * v.vibrato[1], osc.frequency);
    sources.push(w.osc);
    nodes.push(w.amount);
  }
  if (v.lp) row.push(filtered(r, "lowpass", v.lp));
  nodes.push(...throat, ...chain(r, row, v.to, v.t, at - v.t, v.pan));
  play(r, sources, nodes, v.t, at + release + 0.02);
}

interface Swell {
  t: number;
  noise?: NoiseKind;
  filter?: BiquadFilterType;
  f: number;
  q?: number;
  /** Where the filter has got to half way, before coming back. */
  peak?: number;
  g: number;
  /** Rise, hold and fall, seconds. */
  a: number;
  h?: number;
  d: number;
  pan?: number | [number, number];
  flutter?: [number, number];
  to: To;
}

/** Noise that comes and goes: a car, a gust, a wave, a chorus of insects. */
export function swell(r: Room, s: Swell) {
  const source = r.ctx.createBufferSource();
  source.buffer = noiseBuffer(r.ctx, s.noise ?? "white");
  source.loop = true;
  const filter = filtered(r, s.filter ?? "bandpass", s.f, s.q ?? 0.8);
  const total = s.a + (s.h ?? 0) + s.d;
  if (s.peak)
    follow(filter.frequency, s.t, [
      [0, s.f],
      [total / 2, s.peak],
      [total, s.f],
    ]);
  const amp = r.ctx.createGain();
  amp.gain.value = 0;
  follow(amp.gain, s.t, [
    [0, 0],
    [s.a, s.g],
    [s.a + (s.h ?? 0), s.g],
    [total, 0],
  ]);
  const sources: AudioScheduledSourceNode[] = [source];
  const nodes: AudioNode[] = [];
  const row: AudioNode[] = [source, filter, amp];
  if (s.flutter) {
    const trem = r.ctx.createGain();
    trem.gain.value = 1 - s.flutter[1] / 2;
    const w = wobble(r, s.flutter[0], s.flutter[1] / 2, trem.gain);
    sources.push(w.osc);
    nodes.push(w.amount);
    row.push(trem);
  }
  nodes.push(...chain(r, row, s.to, s.t, total, s.pan).slice(1));
  play(r, sources, nodes, s.t, s.t + total + 0.02);
}

interface Motor {
  t: number;
  /** Firing rate: what makes a diesel a diesel. */
  rate: Points;
  level: Points;
  pan?: number | [number, number];
  to: To;
}

/** An engine: the note of its firing, and rumble and clatter beating in time with it. */
export function motor(r: Room, m: Motor) {
  const seconds = m.level[m.level.length - 1][0];
  const note = r.ctx.createOscillator();
  note.type = "sawtooth";
  follow(note.frequency, m.t, m.rate);
  const beat = r.ctx.createOscillator();
  follow(beat.frequency, m.t, m.rate);
  const amp = r.ctx.createGain();
  amp.gain.value = 0;
  follow(amp.gain, m.t, m.level);
  const sources: AudioScheduledSourceNode[] = [note, beat];
  const nodes: AudioNode[] = [];
  const low = filtered(r, "lowpass", 260);
  const body = r.ctx.createGain();
  body.gain.value = 0.35;
  note.connect(low);
  low.connect(body);
  body.connect(amp);
  nodes.push(low, body);
  for (const [kind, type, f, q, level] of [
    ["brown", "lowpass", 420, 0.7, 0.9],
    ["pink", "bandpass", 850, 1, 0.3],
  ] as const) {
    const noise = r.ctx.createBufferSource();
    noise.buffer = noiseBuffer(r.ctx, kind);
    noise.loop = true;
    const filter = filtered(r, type, f, q);
    const pulse = r.ctx.createGain();
    pulse.gain.value = level;
    const depth = r.ctx.createGain();
    depth.gain.value = level * 0.8;
    beat.connect(depth);
    depth.connect(pulse.gain);
    noise.connect(filter);
    filter.connect(pulse);
    pulse.connect(amp);
    sources.push(noise);
    nodes.push(filter, pulse, depth);
  }
  nodes.push(...chain(r, [amp], m.to, m.t, seconds, m.pan));
  play(r, sources, nodes, m.t, m.t + seconds + 0.02);
}

/**
 * A level or a pitch that wanders about `around`. Not a sine: a swell that keeps
 * time is heard coming round.
 */
export function drift(r: Room, param: AudioParam, around: number, depth: number, seconds: number) {
  r.every(r.between(0.5, seconds), (t) => {
    param.setTargetAtTime(around + r.between(-depth, depth), t, seconds / 4);
    return r.between(0.5, 1.5) * seconds;
  });
}

// ---------------------------------------------------------------------------
// The wind, and what it moves
// ---------------------------------------------------------------------------

interface Air {
  /** The middle of its sound in still air; a full gust takes it up by `lift` times that. */
  f: number;
  lift?: number;
  q?: number;
  /** Level at the height of a gust, and the share of it that is always there. */
  g: number;
  calm?: number;
  /** The side it comes from: -1 left, 1 right. It is heard there first. */
  from?: number;
  to?: AudioNode;
}

/** The air itself, louder and brighter as a gust goes over from one side to the other. */
export function air(r: Room, o: Air) {
  const calm = o.calm ?? 0.35;
  const from = o.from ?? -1;
  for (const [i, side] of [from, -from].entries()) {
    const bed = r.bed({
      kind: "pink",
      type: "bandpass",
      f: o.f,
      q: o.q ?? 0.7,
      g: o.g * calm,
      pan: side * 0.75,
      to: o.to,
    });
    let last = 0;
    r.gust((gust, t) => {
      if (Math.abs(gust - last) < 0.012) return;
      last = gust;
      bed.gain.gain.setTargetAtTime(o.g * (calm + (1 - calm) * gust), t + i * 0.4, 0.35);
      bed.filter.frequency.setTargetAtTime(o.f * (1 + (o.lift ?? 0.9) * gust), t + i * 0.4, 0.45);
    });
  }
}

/** Foliage: silent in still air, and never steady in a gust. */
function leaves(r: Room, o: { f: number; g: number; pan: number; wide?: number }) {
  const bed = r.bed({ type: "bandpass", f: o.f, q: 0.6, g: 0, pan: o.pan, wide: o.wide ?? 0.3 });
  let last = 0;
  r.gust((gust, t) => {
    if (gust < 0.04 && last < 0.04) return;
    last = gust;
    bed.gain.gain.setTargetAtTime(o.g * gust ** 1.4 * r.between(0.65, 1.2), t, r.between(0.12, 0.3));
    bed.filter.frequency.setTargetAtTime(o.f * (0.8 + 0.5 * gust) * r.between(0.92, 1.08), t, 0.25);
  });
}

/** Cloth in the wind: a flag, an awning's valance, a sheet on a line. `size` 0.5 small and quick .. 2 heavy and slow. */
function flap(r: Room, t: number, gust: number, o: { g: number; size: number; pan: number; to?: To }) {
  let at = t;
  const n = 2 + Math.floor(gust * r.between(2, 8));
  for (let i = 0; i < n; i++) {
    const g = o.g * (0.35 + 0.65 * gust) * r.between(0.4, 1) * Math.sin((Math.PI * (i + 0.7)) / (n + 0.4));
    const f = (r.between(420, 700) * (1 + 0.5 * gust)) / o.size;
    burst(
      r.ctx,
      o.to ?? r.both,
      { t: at, noise: "pink", filter: "lowpass", f, g, a: 0.012 * o.size, d: 0.07 * o.size, pan: o.pan },
      r.rand,
    );
    at += (r.between(0.09, 0.2) * o.size) / (0.7 + 0.6 * gust);
  }
}

/** Dry leaves or paper dragged a little way over stone. */
function scrape(r: Room, t: number, gust: number, g: number, pan: number) {
  const side = r.between(0.1, 0.5) * (r.rand() < 0.7 ? 1 : -1);
  const n = 3 + Math.floor(gust * r.between(3, 10));
  let at = t;
  for (let i = 0; i < n; i++) {
    const p = Math.max(-1, Math.min(1, pan + (side * i) / n));
    const f = r.between(1600, 3200);
    burst(
      r.ctx,
      r.both,
      { t: at, noise: "pink", f, q: 2, g: g * r.between(0.3, 1), a: 0.008, d: r.between(0.03, 0.07), pan: p },
      r.rand,
    );
    at += r.between(0.05, 0.19);
  }
}

/** Halyards and blocks on a moored boat: a few dull taps, metal on a mast. */
function rigging(r: Room, t: number, gust: number, to: To) {
  const f = r.between(900, 1500);
  let at = t;
  for (let i = 1 + Math.floor(gust * r.between(1, 5)); i > 0; i--) {
    const g = r.between(0.004, 0.012);
    tone(r.ctx, to, { t: at, f, g, a: 0.002, d: 0.22, pan: 0.5 });
    tone(r.ctx, to, { t: at, f: f * 2.63, g: g * 0.4, a: 0.002, d: 0.09, pan: 0.5 });
    at += r.between(0.16, 0.5);
  }
}

/** Something hung on two hooks: a sign, a lamp, a shutter that was not fastened. */
function squeak(r: Room, t: number, g: number, pan: number) {
  const f = r.between(520, 760);
  for (const [at, up] of [
    [0, 1.18],
    [r.between(0.55, 0.8), 0.86],
  ]) {
    burst(r.ctx, r.both, { t: t + at, f, to: f * up, q: 26, g, a: 0.1, d: r.between(0.14, 0.26), pan }, r.rand);
  }
}

// ---------------------------------------------------------------------------
// The things that make them
// ---------------------------------------------------------------------------

/** A pigeon: a throbbing "rr-COO-coo", once or twice over. */
export function coo(r: Room, t: number, g: number, pan: number) {
  const f = r.between(380, 470);
  for (let i = 0, n = r.rand() < 0.5 ? 1 : 2; i < n; i++) {
    voice(r, {
      t: t + i * r.between(1, 1.25),
      type: "triangle",
      line: [
        [f, 0.14],
        [f * 1.22, 0.3],
        [f * 0.98, 0.24],
      ],
      glide: 0.14,
      dip: 0.7,
      flutter: [r.between(24, 31), 0.7],
      a: 0.05,
      lp: 900,
      g,
      pan,
      to: r.both,
    });
  }
}

/** Pigeons going up all at once, across the square. */
function wings(r: Room, t: number, g: number, pan: number) {
  flush(r.rand, (at, o) => burst(r.ctx, r.both, { ...o, t: t + at }, r.rand), {
    g,
    birds: 3 + Math.floor(r.rand() * 4),
    pan,
  });
}

export function sparrows(r: Room, level: number, seldom: number) {
  r.sometimes(r.between(1, 4), (t) => {
    const pan = r.between(-0.8, 0.8);
    const f = r.between(2900, 4200);
    for (let i = 0, n = 2 + Math.floor(r.rand() * 3); i < n; i++) {
      const at = t + i * r.between(0.1, 0.15);
      tone(r.ctx, r.both, {
        t: at,
        f,
        to: f * r.between(1.1, 1.3),
        g: r.between(0.5, 1) * level,
        a: 0.005,
        d: 0.06,
        pan,
      });
    }
    return r.between(3, 11) * seldom;
  });
}

/** Hooded and jungle crows: a few hoarse calls. */
export function crow(r: Room, t: number, g: number, pan: number) {
  const f = r.between(470, 580);
  let at = t;
  for (let i = 2 + Math.floor(r.rand() * 3); i > 0; i--) {
    voice(r, {
      t: at,
      line: [
        [f, 0.07],
        [f * 0.84, r.between(0.16, 0.26)],
      ],
      glide: 0.2,
      formants: [
        [1050, 4],
        [1650, 6],
      ],
      flutter: [r.between(60, 80), 0.8],
      a: 0.025,
      g,
      pan,
      to: r.both,
    });
    at += r.between(0.42, 0.62);
  }
}

/** A yellow-legged gull over the water. */
function gull(r: Room, t: number, g: number, pan: number) {
  const f = r.between(760, 960);
  let at = t;
  const long = r.rand() < 0.2;
  for (let i = long ? 5 : 1 + Math.floor(r.rand() * 2); i > 0; i--) {
    const d = long ? r.between(0.18, 0.26) : r.between(0.4, 0.65);
    voice(r, {
      t: at,
      line: [
        [f, 0.05],
        [f * 1.3, 0.09],
        [f * 0.86, d],
      ],
      glide: d * 0.8,
      formants: [
        [1500, 3],
        [2500, 5],
      ],
      lp: 3200,
      a: 0.03,
      g: g * r.between(0.6, 1),
      pan,
      to: r.both,
    });
    at += d + r.between(0.16, 0.34);
  }
}

/** Footsteps of someone going by. */
export function passer(r: Room, t: number, g: number, gap: number) {
  const n = 7 + Math.floor(r.rand() * 9);
  const from = r.rand() < 0.5 ? -0.9 : 0.9;
  for (let i = 0; i < n; i++) {
    const at = t + i * gap * r.between(0.95, 1.06);
    const level = g * Math.sin((Math.PI * (i + 0.5)) / n);
    const pan = from * (1 - (2 * i) / n);
    burst(
      r.ctx,
      r.both,
      { t: at, noise: "brown", filter: "lowpass", f: 700, g: level, a: 0.004, d: 0.06, pan },
      r.rand,
    );
    burst(r.ctx, r.both, { t: at + 0.012, noise: "pink", f: 1900, q: 1.5, g: level * 0.25, d: 0.025, pan }, r.rand);
  }
}

function walkers(r: Room, g: number, seldom: number) {
  r.sometimes(r.between(2, 8), (t) => {
    passer(r, t, g, r.between(0.48, 0.62));
    return r.between(8, 24) * seldom;
  });
}

/** Someone crossing on fresh snow: each step packs it down with a creak. */
function snowSteps(r: Room, t: number, g: number) {
  const n = 7 + Math.floor(r.rand() * 9);
  const gap = r.between(0.56, 0.7);
  const from = r.rand() < 0.5 ? -0.8 : 0.8;
  for (let i = 0; i < n; i++) {
    const at = t + i * gap * r.between(0.95, 1.06);
    const level = g * Math.sin((Math.PI * (i + 0.5)) / n);
    const pan = from * (1 - (2 * i) / n);
    const f = r.between(1100, 1700);
    burst(r.ctx, r.both, { t: at, noise: "pink", f, to: f * 1.5, q: 1.4, g: level, a: 0.05, d: 0.1, pan }, r.rand);
    burst(r.ctx, r.both, { t: at, noise: "brown", filter: "lowpass", f: 400, g: level, a: 0.02, d: 0.08, pan }, r.rand);
  }
}

/** A great tit, the bird of a February morning: "nyit-ni-kék", over and over. */
function tit(r: Room, level: number) {
  const pan = r.between(-0.7, -0.2);
  r.sometimes(r.between(3, 8), (t) => {
    const high = r.between(3500, 3900);
    for (let i = 0, n = 2 + Math.floor(r.rand() * 3); i < n; i++) {
      const at = t + i * 0.42;
      tone(r.ctx, r.both, { t: at, f: high, g: level * 0.6, a: 0.02, h: 0.07, d: 0.05, pan });
      tone(r.ctx, r.both, { t: at + 0.18, f: high * 0.8, g: level, a: 0.02, h: 0.09, d: 0.06, pan });
    }
    return r.between(9, 26);
  });
}

/** A vehicle going past: tyres and air, loudest as it draws level. */
export function passing(r: Room, t: number, g: number, seconds: number, to: To) {
  const side = r.rand() < 0.5 ? -0.9 : 0.9;
  swell(r, {
    t,
    noise: "brown",
    filter: "lowpass",
    f: 260,
    peak: r.between(700, 1100),
    g,
    a: seconds * 0.5,
    d: seconds * 0.5,
    pan: [side, -side],
    to,
  });
}

/** A church bell: hum, strike note, minor third, fifth and the octave above. */
export function bell(r: Room, t: number, f: number, g: number, to: To, pan: number) {
  for (const [ratio, amp, ring] of [
    [0.5, 0.45, 7],
    [1, 1, 4.5],
    [1.003, 0.5, 4],
    [1.19, 0.4, 3],
    [1.5, 0.2, 2],
    [2, 0.3, 1.8],
    [2.67, 0.1, 0.9],
  ]) {
    tone(r.ctx, to, { t, f: f * ratio, g: g * amp, a: 0.006, d: ring, pan });
  }
}

/** A bell, or two, set swinging somewhere over the roofs, now and then. */
export function peal(
  r: Room,
  to: To,
  o: { first: number; rest: [number, number]; strikes: [number, number]; bells: number[]; g: number; pan?: number },
) {
  let left = 0;
  let count = 0;
  let total = 0;
  r.every(o.first, (t) => {
    if (left === 0) {
      left = total = Math.round(r.between(...o.strikes));
      count = 0;
    }
    // it takes a few swings to get going, and a few to die down
    const swing = Math.min(1, (count + 1) / 4, left / 4);
    bell(r, t, o.bells[count % o.bells.length], o.g * swing * r.between(0.8, 1), to, o.pan ?? -0.35);
    count++;
    return --left > 0 ? (total > 1 ? r.between(1.05, 1.2) : 1) : r.between(...o.rest);
  });
}

/**
 * The call to prayer as it reaches a street some way off: one voice on an open
 * vowel, no words, long phrases and longer pauses. The line is made up as it
 * goes, in the scale of the city's theme, and quotes no real recitation.
 */
export function call(r: Room, to: To, o: { first: number; rest: [number, number]; g: number }) {
  const scale = [0, 1, 4, 5, 7, 8, 10, 12].map((s) => 146.83 * 2 ** (s / 12));
  let left = 0;
  r.every(o.first, (t) => {
    if (left === 0) left = 4 + Math.floor(r.rand() * 2);
    let step = 3 + Math.floor(r.rand() * 2);
    const line: [number, number][] = [[scale[step], r.between(0.9, 1.6)]];
    for (let i = 3 + Math.floor(r.rand() * 4); i > 0; i--) {
      step = Math.min(7, Math.max(0, step + pick(r.rand, [-2, -1, -1, 1, 1, 2])));
      line.push([scale[step], r.between(0.25, 0.8)]);
    }
    line.push([scale[pick(r.rand, [0, 4, 4])], r.between(1.4, 2.6)]);
    voice(r, {
      t,
      line,
      glide: 0.17,
      formants: [
        [620, 4],
        [1050, 6],
      ],
      vibrato: [r.between(4.8, 5.6), 0.012],
      a: 0.3,
      release: 0.9,
      lp: 1300,
      g: o.g,
      pan: -0.45,
      to,
    });
    const sung = line.reduce((sum, [, seconds]) => sum + seconds, 1);
    return sung + (--left > 0 ? r.between(3, 6) : r.between(...o.rest));
  });
}

/** A street cry without words: a few sung syllables. */
function cry(r: Room, t: number, line: [number, number][], g: number, pan: number) {
  voice(r, {
    t,
    line,
    glide: 0.07,
    dip: 0.75,
    formants: [
      [680, 5],
      [1500, 7],
    ],
    vibrato: [5.5, 0.01],
    lp: 2000,
    a: 0.04,
    release: 0.18,
    g,
    pan,
    to: r.both,
  });
}

export function horn(r: Room, t: number, f: number, seconds: number, g: number, pan: number, to: To) {
  for (const pitch of [f, f * 1.26]) {
    voice(r, { t, type: "square", line: [[pitch, seconds]], lp: 1100, a: 0.015, release: 0.05, g, pan, to });
  }
}

/** Metal struck with a spanner: the gas seller's cylinders. */
function clang(r: Room, t: number, f: number, g: number, pan: number) {
  for (const [ratio, amp, ring] of [
    [1, 1, 0.8],
    [2.32, 0.45, 0.4],
    [3.9, 0.15, 0.2],
  ]) {
    tone(r.ctx, r.both, { t, f: f * ratio, g: g * amp, a: 0.002, d: ring, pan });
  }
}

/** Water: a basin lapping or a fountain's trickle, in single drops. */
export function drops(r: Room, level: number, often: number, low: number, high: number, pan: number) {
  r.every(0.1, (t) => {
    const f = r.between(low, high);
    tone(r.ctx, r.both, {
      t,
      f,
      to: f * r.between(1.2, 1.6),
      g: r.between(0.3, 1) * level,
      a: 0.004,
      d: 0.05,
      pan: pan + r.between(-0.15, 0.15),
    });
    return r.between(0.3, 1.7) / often;
  });
}

// ---------------------------------------------------------------------------
// Places
// ---------------------------------------------------------------------------

/** The streets that have their own sound. */
export type StreetId = Extract<
  PlaceId,
  | "istanbul_street"
  | "cairo_street"
  | "buenos_street"
  | "tokyo_street"
  | "pecs_centre"
  | "pecs_advent"
  | "uranvaros"
  | "square"
  | "square_night"
>;

export const OUTDOOR: Record<StreetId, Place> = {
  /** Istanbul in May: the water, gulls, ferries, the tram and a mosque up the hill. */
  istanbul_street: {
    level: 1.3,
    space: [1.3, 0.45],
    build(r) {
      const far = r.far(1800, 4, 0.9);
      r.bed({ kind: "brown", type: "lowpass", f: 210, g: 0.066, wide: 0.9 });
      // the traffic of the other shore, a wide murmur over the water
      const shore = r.bed({ kind: "pink", type: "bandpass", f: 330, q: 0.6, g: 0.03, wide: 1 });
      drift(r, shore.gain.gain, 0.03, 0.012, 14);
      // the wind comes in from the Bosphorus, from the right
      air(r, { f: 480, g: 0.109, calm: 0.21, from: 1 });
      r.knock(0.55, (t, gust) => flap(r, t, gust, { g: 0.1, size: r.between(0.9, 1.4), pan: r.between(-0.2, 0.8) }));
      r.knock(0.3, (t, gust) => rigging(r, t, gust, r.both));
      const wash = r.bed({ kind: "pink", type: "lowpass", f: 900, g: 0.022, pan: 0.15, wide: 0.6 });
      drift(r, wash.gain.gain, 0.022, 0.011, 2.5);
      drift(r, wash.filter.frequency, 900, 260, 3);
      babble(r, 3, 0.03, 1100, 1.1);
      r.every(0.6, (t) => {
        // a wave slapping the quay, then drawing back
        const a = r.between(0.15, 0.4);
        const f = r.between(500, 900);
        swell(r, {
          t,
          noise: "pink",
          filter: "lowpass",
          f,
          peak: f * 2,
          g: r.between(0.02, 0.05),
          a,
          d: 0.8,
          pan: r.between(-0.3, 0.6),
          to: r.both,
        });
        return r.between(1.4, 4.2);
      });
      r.sometimes(r.between(2, 5), (t) => {
        gull(r, t, r.between(0.012, 0.03), r.between(-0.9, 0.5));
        return r.between(6, 19);
      });
      r.sometimes(r.between(9, 15), (t) => {
        // a vapur leaving the pier: its horn, then the engine taking it away
        const g = r.between(0.018, 0.028);
        for (const [f, level] of [
          [110, g],
          [164.8, g * 0.6],
        ]) {
          voice(r, {
            t,
            line: [[f, r.between(1.6, 2.6)]],
            lp: 460,
            a: 0.25,
            release: 0.9,
            g: level,
            pan: 0.55,
            to: far,
          });
        }
        motor(r, {
          t: t + 3,
          rate: [
            [0, 11],
            [14, 16],
          ],
          level: [
            [0, 0],
            [4, 0.05],
            [8, 0.04],
            [14, 0],
          ],
          pan: [0.5, 0],
          to: far,
        });
        if (r.rand() < 0.5) {
          // now and then another answers, from up the Golden Horn or from Üsküdar
          const pan = r.rand() < 0.5 ? -0.7 : 0.85;
          for (const [f, level] of [
            [98, g * 0.5],
            [147, g * 0.25],
          ]) {
            const line: [number, number][] = [[f, r.between(2, 3)]];
            voice(r, { t: t + r.between(5, 8), line, lp: 300, a: 0.5, release: 1.4, g: level, pan, to: far });
          }
        }
        return r.between(55, 140);
      });
      r.sometimes(r.between(14, 24), (t) => {
        // the tram: two strokes of its bell, then the rails
        const f = r.between(940, 1020);
        for (const at of [t, t + 0.34]) {
          tone(r.ctx, r.both, { t: at, f, g: 0.015, a: 0.002, d: 0.6, pan: 0.6 });
          tone(r.ctx, r.both, { t: at, f: f * 2.4, g: 0.0035, a: 0.002, d: 0.25, pan: 0.6 });
        }
        passing(r, t + 0.8, 0.07, r.between(6, 9), r.dry);
        return r.between(35, 80);
      });
      r.sometimes(r.between(6, 12), (t) => {
        // the simit seller, twice
        const f = r.between(270, 320);
        const pan = r.between(-0.2, 0.2); // his cart is in the middle
        for (const at of [t, t + r.between(1.5, 2)]) {
          cry(
            r,
            at,
            [
              [f, 0.2],
              [f * 1.19, 0.22],
              [f, r.between(0.4, 0.65)],
            ],
            0.038,
            pan,
          );
        }
        return r.between(24, 60);
      });
      // mackerel on the plate by the bridge
      const grill = r.bed({ type: "bandpass", f: 4600, q: 0.8, g: 0.0035, pan: 0.6 });
      drift(r, grill.gain.gain, 0.0035, 0.0025, 3);
      r.sometimes(r.between(4, 10), (t) => {
        // tea glasses on a tray
        ping(r, t, r.between(2500, 3100), 0.012, 0.2, 0.3);
        ping(r, t + 0.13, r.between(2500, 3100), 0.008, 0.18, 0.35);
        return r.between(11, 30);
      });
      r.sometimes(r.between(12, 30), (t) => {
        wings(r, t, r.between(0.1, 0.18), r.between(-0.8, -0.3));
        return r.between(25, 65);
      });
      r.sometimes(r.between(5, 12), (t) => {
        // the pigeons before the New Mosque
        coo(r, t, r.between(0.008, 0.016), r.between(-0.8, -0.4));
        return r.between(9, 24);
      });
      walkers(r, 0.09, 1);
      // once soon enough to be heard on a visit, then as rarely as the real thing seems
      call(r, far, { first: r.between(22, 40), rest: [520, 800], g: 0.038 });
    },
  },

  /** Cairo in June: a walking street and its coffee house, the horns round the corner. */
  cairo_street: {
    level: 1.2,
    space: [1.1, 0.4],
    build(r) {
      const far = r.far(1700, 2.8, 0.8);
      r.bed({ kind: "brown", type: "lowpass", f: 190, g: 0.04, wide: 0.9 });
      // the whole city, over the roofs
      const city = r.bed({ kind: "pink", type: "bandpass", f: 380, q: 0.5, g: 0.036, wide: 1 });
      drift(r, city.gain.gain, 0.036, 0.0132, 16);
      // hot wind: canvas over the shops, washing on the lines above
      air(r, { f: 400, g: 0.09, calm: 0.17 });
      r.knock(0.5, (t, gust) => flap(r, t, gust, { g: 0.12, size: r.between(1.5, 2.1), pan: r.between(-0.8, 0.1) }));
      r.knock(0.35, (t, gust) => flap(r, t, gust, { g: 0.05, size: r.between(0.7, 1), pan: r.between(-0.9, 0.9) }));
      const road = r.bed({ kind: "brown", type: "bandpass", f: 240, q: 0.5, g: 0.1, pan: 0.45 });
      const tyres = r.bed({ kind: "pink", type: "bandpass", f: 650, q: 0.6, g: 0.03, pan: 0.6 });
      r.every(2, (t) => {
        road.gain.gain.setTargetAtTime(r.between(0.08, 0.15), t, 2.5);
        tyres.gain.gain.setTargetAtTime(r.between(0.022, 0.044), t, 2);
        return r.between(4, 11);
      });
      babble(r, 4, 0.034, 1300, 1.5);
      r.sometimes(r.between(1, 4), (t) => {
        // a taxi along the cross street: it comes no nearer than the corner
        swell(r, {
          t,
          noise: "brown",
          filter: "lowpass",
          f: 260,
          peak: r.between(600, 900),
          g: r.between(0.026, 0.068),
          a: r.between(1.5, 3),
          d: r.between(1.5, 3),
          pan: [r.between(0.4, 0.6), 0.95],
          to: r.dry,
        });
        return r.between(4, 13);
      });
      r.sometimes(r.between(0.5, 2), (t) => {
        // the horn as a language: a tap, two taps, or two and a long one
        const phrase = pick(r.rand, [[0.09], [0.09, 0.09], [0.09, 0.09, 0.3], [0.4], [0.07, 0.07, 0.07]]);
        const near = r.rand() < 0.2; // at the corner
        const f = r.between(340, 500);
        const pan = r.between(0.2, 0.9);
        let at = t;
        for (const seconds of phrase) {
          horn(r, at, f, seconds, near ? 0.0085 : 0.0062, pan, near ? r.both : far);
          at += seconds + 0.09;
        }
        return r.between(1.8, 8);
      });
      r.sometimes(r.between(6, 12), (t) => {
        // the donkey cart on the cross street: hooves, the wheels, and the man's "hah"
        const n = 10 + Math.floor(r.rand() * 10);
        const gap = r.between(0.27, 0.33);
        for (let i = 0; i < n; i++) {
          const at = t + i * gap + (i % 2) * 0.09;
          const g = 0.035 * Math.sin((Math.PI * (i + 0.5)) / n);
          burst(r.ctx, r.both, { t: at, f: i % 2 ? 950 : 1150, q: 6, g, a: 0.002, d: 0.05, pan: 0.75 }, r.rand);
          tone(r.ctx, r.dry, { t: at, f: 180, to: 120, g: g * 0.5, a: 0.002, d: 0.06, pan: 0.75 });
        }
        swell(r, {
          t,
          noise: "brown",
          f: 300,
          q: 1,
          g: 0.05,
          a: n * gap * 0.5,
          d: n * gap * 0.5,
          pan: 0.75,
          to: r.dry,
        });
        if (r.rand() < 0.6) {
          cry(r, t + r.between(0.5, 2), [[r.between(190, 230), 0.22]], 0.022, 0.75);
        }
        return r.between(30, 80);
      });
      let bar = 0;
      let bars = 0;
      r.every(r.between(9, 16), (t) => {
        // the gas seller, coming and going: tang, ta-tang
        if (bar === 0) bars = 5 + Math.floor(r.rand() * 4);
        const near = Math.sin((Math.PI * (bar + 0.7)) / (bars + 0.4));
        for (const [at, level] of [
          [0, 1],
          [0.44, 0.6],
          [0.63, 0.85],
        ]) {
          clang(r, t + at, r.between(525, 545), 0.022 * near * level, 0.8 - bar * 0.1);
        }
        if (++bar < bars) return r.between(1.2, 1.5);
        bar = 0;
        return r.between(65, 150);
      });
      r.sometimes(r.between(24, 45), (t) => {
        // the rag-and-bone man, two syllables
        const f = r.between(250, 310);
        const pan = r.between(-0.7, 0.3);
        for (const at of [t, t + 1.6]) {
          cry(
            r,
            at,
            [
              [f, 0.22],
              [f * 1.5, r.between(0.45, 0.7)],
            ],
            0.04,
            pan,
          );
        }
        return r.between(40, 100);
      });
      r.sometimes(r.between(3, 7), (t) => {
        // backgammon at the café: the dice, then a man putting down his pieces
        let at = t;
        for (let i = 3 + Math.floor(r.rand() * 3); i > 0; i--) {
          burst(
            r.ctx,
            r.both,
            { t: at, f: r.between(1600, 2400), q: 4, g: 0.04 * (i / 5), d: 0.025, pan: -0.6 },
            r.rand,
          );
          at += r.between(0.04, 0.09);
        }
        for (let i = 1 + Math.floor(r.rand() * 2); i > 0; i--) {
          at += r.between(0.5, 1);
          thud(r, at, 0.03, 190, -0.6);
        }
        return r.between(6, 17);
      });
      r.sometimes(r.between(8, 20), (t) => {
        // a spoon round a tea glass
        const f = r.between(2300, 2700);
        for (let i = 0; i < 7; i++) ping(r, t + i * 0.12, f * r.between(0.99, 1.01), 0.009, 0.1, -0.5);
        return r.between(19, 50);
      });
      r.sometimes(r.between(18, 40), (t) => {
        // the water pipe
        let at = t;
        for (let i = 14 + Math.floor(r.rand() * 14); i > 0; i--) {
          const f = r.between(220, 430);
          tone(r.ctx, r.dry, { t: at, f, to: f * 1.5, g: r.between(0.009, 0.019), a: 0.008, d: 0.04, pan: -0.55 });
          at += r.between(0.045, 0.085);
        }
        return r.between(28, 70);
      });
      r.sometimes(r.between(25, 60), (t) => {
        crow(r, t, r.between(0.02, 0.032), r.between(-0.8, 0.8));
        return r.between(45, 120);
      });
      sparrows(r, 0.007, 1.8);
      // once in a long while, and from the other side of the river by the sound of it
      call(r, far, { first: r.between(170, 260), rest: [560, 900], g: 0.03 });
    },
  },

  /** Buenos Aires in July, a winter fair: cold wind, colectivos, parakeets. */
  buenos_street: {
    level: 1.2,
    space: [1.3, 0.45],
    build(r) {
      const far = r.far(2000, 3, 0.8);
      r.bed({ kind: "brown", type: "lowpass", f: 190, g: 0.07, wide: 0.9 });
      // the avenues, down the hill
      const avenues = r.bed({ kind: "pink", type: "bandpass", f: 300, q: 0.6, g: 0.036, wide: 1 });
      drift(r, avenues.gain.gain, 0.036, 0.0132, 15);
      air(r, { f: 430, q: 1.1, g: 0.145, calm: 0.21 });
      // the leathery crown of the great rubber tree; plane leaves over the slabs; the flags
      leaves(r, { f: 1500, g: 0.05, pan: 0.45 });
      r.knock(1, (t, gust) => scrape(r, t, gust, 0.03, r.between(-0.7, 0.5)));
      r.knock(0.25, (t, gust) => flap(r, t, gust, { g: 0.09, size: 1.1, pan: r.rand() < 0.5 ? -0.7 : 0.35 }));
      babble(r, 4, 0.038, 1400, 1.2);
      r.sometimes(r.between(6, 10), (t) => {
        // a colectivo: up to the stop, air brakes, and away
        const side = r.rand() < 0.5 ? -0.9 : 0.9;
        motor(r, {
          t,
          rate: [
            [0, 44],
            [4, 21],
            [7, 21],
            [10, 46],
            [10.4, 33],
            [14, 58],
          ],
          level: [
            [0, 0],
            [4, 0.062],
            [7, 0.038],
            [10, 0.068],
            [14, 0],
          ],
          pan: [side, -side],
          to: r.both,
        });
        swell(r, { t: t + 4.2, f: 1700, q: 0.7, g: 0.028, a: 0.04, h: 0.25, d: 0.7, pan: side * 0.2, to: r.both });
        swell(r, { t: t + 7.4, f: 1400, q: 0.8, g: 0.018, a: 0.03, d: 0.45, pan: side * 0.1, to: r.both });
        return r.between(28, 75);
      });
      r.sometimes(r.between(2, 6), (t) => {
        // silver, glass and old keys being picked over on the stalls
        const f = r.between(1500, 2600);
        const pan = r.between(-0.8, 0.8);
        for (let i = 1 + Math.floor(r.rand() * 3); i > 0; i--) {
          ping(r, t + i * r.between(0.07, 0.18), f * r.between(0.9, 1.15), r.between(0.008, 0.015), 0.25, pan);
        }
        return r.between(3, 11);
      });
      r.sometimes(r.between(14, 28), (t) => {
        // monk parakeets crossing from one plane tree to another, quarrelling
        const from = r.rand() < 0.5 ? -0.9 : 0.9;
        const n = 6 + Math.floor(r.rand() * 7);
        for (let i = 0; i < n; i++) {
          const f = r.between(1500, 2000);
          voice(r, {
            t: t + i * 0.22 + r.between(0, 0.2),
            line: [
              [f, 0.04],
              [f * 0.8, r.between(0.07, 0.13)],
            ],
            formants: [[2100, 2.5]],
            flutter: [r.between(80, 110), 0.8],
            lp: 2800,
            a: 0.015,
            g: 0.025 * Math.sin((Math.PI * (i + 0.5)) / n),
            pan: from * (1 - (1.6 * i) / n),
            to: r.both,
          });
        }
        return r.between(35, 90);
      });
      r.sometimes(r.between(9, 20), (t) => {
        coo(r, t, r.between(0.012, 0.022), r.between(-0.6, 0.6));
        return r.between(14, 36);
      });
      r.sometimes(r.between(20, 45), (t) => {
        // one of a dog walker's charges
        const f = r.between(330, 480);
        const pan = r.between(-0.7, 0.7);
        for (let i = 2 + Math.floor(r.rand() * 2); i > 0; i--) {
          voice(r, {
            t: t + i * r.between(0.28, 0.4),
            line: [
              [f, 0.03],
              [f * 0.6, 0.11],
            ],
            glide: 0.11,
            formants: [
              [650, 3],
              [1350, 4],
            ],
            flutter: [55, 0.6],
            a: 0.01,
            g: 0.058,
            pan,
            to: far,
          });
        }
        return r.between(35, 90);
      });
      r.sometimes(r.between(18, 40), (t) => {
        // the soda siphon at the corner café
        swell(r, { t, f: 2200, peak: 1500, q: 0.9, g: 0.034, a: 0.02, h: 0.2, d: 0.3, pan: 0.55, to: r.both });
        ping(r, t + 0.9, r.between(2000, 2400), 0.012, 0.2, 0.55);
        return r.between(40, 100);
      });
      r.sometimes(r.between(6, 14), (t) => {
        // cups at the tables under the rubber tree
        const f = r.between(1600, 2100);
        ping(r, t, f, 0.011, 0.25, 0.65);
        ping(r, t + r.between(0.4, 1.3), f * 1.4, 0.005, 0.15, 0.65);
        return r.between(12, 34);
      });
      walkers(r, 0.1, 1);
      // Nuestra Señora del Pilar, across the square
      peal(r, far, { first: r.between(45, 90), rest: [200, 420], strikes: [8, 14], bells: [392], g: 0.012, pan: 0.4 });
    },
  },

  /**
   * Shibuya on an August evening in warm rain: umbrellas, wet tyres, the
   * crossing filling and emptying, the green trains, the screen, and a few
   * cicadas that have not given up.
   */
  tokyo_street: {
    level: 1.3,
    space: [0.9, 0.35],
    build(r) {
      const far = r.far(3600, 2.2, 0.7);
      r.bed({ kind: "brown", type: "lowpass", f: 200, g: 0.062, wide: 0.9 });
      const city = r.bed({ kind: "pink", type: "bandpass", f: 420, q: 0.5, g: 0.033, wide: 1 });
      drift(r, city.gain.gain, 0.033, 0.0108, 13);
      // warm rain, that turns in the gusts: two curtains of it, now one nearer and now the other
      for (const side of [-0.7, 0.7]) {
        const rain = r.bed({ type: "lowpass", f: 3600, g: 0.018, pan: side });
        r.gust((gust, t) => {
          const near = 1 + 1.5 * gust * r.between(0.3, 1);
          rain.gain.gain.setTargetAtTime(0.018 * near, t, 0.4);
          rain.filter.frequency.setTargetAtTime(3400 + 1900 * gust, t, 0.5);
        });
      }
      r.bed({ kind: "pink", type: "bandpass", f: 950, q: 0.5, g: 0.024, wide: 0.8 });
      // a handful of drops flung on to the umbrellas
      r.knock(0.8, (t, gust) => {
        const pan = r.between(-0.8, 0.8);
        for (let i = 3 + Math.floor(gust * 9); i > 0; i--) {
          const at = t + r.between(0, 0.35);
          const f = r.between(900, 2300);
          burst(r.ctx, r.dry, { t: at, noise: "pink", f, q: 2.5, g: r.between(0.05, 0.13), d: 0.022, pan }, r.rand);
        }
      });
      r.hum("sine", 100, 0.004); // vending machines
      babble(r, 4, 0.024, 1200, 1.3);
      r.every(0.1, (t) => {
        // drops on the umbrellas going by: dull, close taps
        const f = r.between(800, 1900);
        const pan = r.between(-0.9, 0.9);
        burst(r.ctx, r.dry, { t, noise: "pink", f, q: 2.5, g: r.between(0.06, 0.18), d: 0.025, pan }, r.rand);
        return r.between(0.04, 0.3);
      });
      r.sometimes(r.between(3, 7), (t) => {
        // abura-zemi in the square's trees: a sizzle like hot oil that swells and stops
        swell(r, {
          t,
          f: r.between(3400, 4200),
          q: 4,
          g: r.between(0.04, 0.075),
          a: r.between(2.5, 4),
          h: r.between(1, 5),
          d: r.between(2, 4),
          flutter: [r.between(95, 120), 0.9],
          pan: r.between(-0.9, 0.9),
          to: r.both,
        });
        return r.between(19, 45);
      });
      r.sometimes(r.between(10, 16), (t) => {
        // one min-min-zemi: "miiin, min min min, miiii"
        const resonance = r.between(3600, 4100);
        const rate = r.between(370, 420);
        const line: [number, number][] = [
          [rate * 0.82, 0.12],
          [rate * 1.08, r.between(0.6, 0.9)],
        ];
        for (let i = 3 + Math.floor(r.rand() * 4); i > 0; i--) line.push([rate * 0.9, 0.1], [rate * 1.12, 0.22]);
        line.push([rate * 1.05, r.between(0.7, 1)], [rate * 0.7, 0.5]);
        voice(r, {
          t,
          line,
          glide: 0.09,
          formants: [
            [resonance, 7],
            [resonance * 1.27, 9],
          ],
          lp: 5200,
          a: 0.15,
          release: 0.4,
          g: r.between(0.028, 0.048),
          pan: r.between(-0.8, 0.8),
          to: r.both,
        });
        return r.between(28, 70);
      });
      // Four hundred people crossing: shoes and voices that fill the road while the lamps
      // are green and drain away after, and the wheels that take it from them.
      const feet = r.bed({ kind: "pink", type: "bandpass", f: 640, q: 0.7, g: 0, wide: 0.8 });
      const crowd = through(r, r.gain(0, r.dry));
      babble(crowd, 5, 0.05, 1500, 2.6);
      let crossing = -1;
      r.gust((_, t) => {
        const at = r.lights(t);
        const share = at < 6 ? at / 6 : at < CROSSING.walk - 4 ? 1 : Math.max(0, 1 - (at - CROSSING.walk + 4) / 8);
        if (Math.abs(share - crossing) < 0.02) return;
        crossing = share;
        feet.gain.gain.setTargetAtTime(0.05 * share, t, 0.8);
        (crowd.dry as GainNode).gain.setTargetAtTime(share, t, 1);
      });
      r.every(0.05, (t) => {
        const at = r.lights(t);
        // not on the turn yet (it was entered in the middle of one): wait for it
        if (at > 0.4 && at < CROSSING.cycle - 0.05) return CROSSING.cycle - at + 0.1;
        // now and then the wind lets the cuckoo through from the far kerb
        if (r.rand() < 0.6) {
          for (let i = 0, n = 5 + Math.floor(r.rand() * 5); i < n; i++) {
            const start = t + 1.5 + i * 1.6;
            voice(r, { t: start, type: "sine", line: [[1180, 0.09]], a: 0.008, g: 0.017, pan: -0.4, to: far });
            voice(r, { t: start + 0.2, type: "sine", line: [[940, 0.24]], a: 0.01, g: 0.017, pan: -0.4, to: far });
          }
        }
        for (let i = 0; i < 4; i++) passer(r, t + 1 + i * r.between(1, 4), 0.06, r.between(0.44, 0.56));
        return CROSSING.cycle - at + 0.1;
      });
      r.every(r.between(1, 3), (t) => {
        // a car or a taxi: the hiss of tyres on a wet road, once the people are off it
        const at = r.lights(t);
        if (at < CROSSING.walk) return CROSSING.walk - at + r.between(0.5, 3);
        const side = r.rand() < 0.5 ? -0.9 : 0.9;
        const half = r.between(1.5, 3);
        swell(r, {
          t,
          f: 900,
          peak: r.between(2000, 2800),
          q: 0.7,
          g: r.between(0.018, 0.04),
          a: half,
          d: half,
          pan: [side, -side],
          to: r.dry,
        });
        return r.between(3, 10);
      });
      r.sometimes(r.between(16, 26), (t) => {
        // a train over the bridge behind, its wheels in pairs over the joints
        swell(r, {
          t,
          noise: "brown",
          filter: "lowpass",
          f: 380,
          g: 0.065,
          a: 3,
          h: 2,
          d: 3.5,
          pan: [0.8, -0.6],
          to: r.both,
        });
        for (let i = 0; i < 14; i++) {
          const at = t + 2 + i * 0.36 - (i % 2) * 0.2;
          burst(r.ctx, far, { t: at, noise: "brown", filter: "lowpass", f: 900, g: 0.045, d: 0.07, pan: 0.2 }, r.rand);
        }
        return r.between(34, 75);
      });
      r.sometimes(r.between(18, 30), (t) => {
        // the screen on the glass corner: a few bright notes, then someone selling
        const scale = [523.25, 587.33, 659.25, 783.99, 880];
        let at = t;
        for (let i = 3 + Math.floor(r.rand() * 4); i > 0; i--) {
          tone(r.ctx, far, { t: at, f: pick(r.rand, scale), type: "triangle", g: 0.012, a: 0.01, d: 0.35 });
          at += pick(r.rand, [0.16, 0.16, 0.32]);
        }
        const f = r.between(240, 300);
        for (let i = 0; i < 3; i++) {
          cry(
            r,
            at + 0.5 + i * 0.75,
            [
              [f * r.between(0.9, 1.2), 0.16],
              [f * r.between(0.9, 1.3), 0.18],
              [f, 0.2],
            ],
            0.011,
            0,
          );
        }
        return r.between(30, 70);
      });
    },
  },

  /** The middle of Pécs: a fountain, pigeons, people crossing, bells over the roofs. */
  pecs_centre: {
    level: 1.5,
    space: [1.5, 0.45],
    build(r) {
      const far = r.far(2200, 4, 0.9);
      r.bed({ kind: "brown", type: "lowpass", f: 200, g: 0.058, wide: 0.9 });
      const town = r.bed({ kind: "pink", type: "bandpass", f: 320, q: 0.6, g: 0.027, wide: 1 });
      drift(r, town.gain.gain, 0.027, 0.012, 15);
      air(r, { f: 480, g: 0.096, calm: 0.21 });
      // April: small leaves, the florist's paper, the coffee house's awning
      leaves(r, { f: 2500, g: 0.016, pan: -0.35, wide: 0.5 });
      r.knock(0.25, (t, gust) => scrape(r, t, gust, 0.02, -0.4));
      r.knock(0.25, (t, gust) => flap(r, t, gust, { g: 0.08, size: 1.6, pan: 0.6 }));
      const basin = r.bed({ type: "bandpass", f: 2100, q: 0.8, g: 0.011, pan: 0.55 });
      drift(r, basin.filter.frequency, 2100, 420, 1.8);
      drops(r, 0.01, 7, 700, 1800, 0.55); // the Zsolnay fountain
      r.sometimes(r.between(3, 8), (t) => {
        // a car round the raised garden, in no hurry
        passing(r, t, r.between(0.03, 0.065), r.between(5, 8), r.dry);
        return r.between(9, 24);
      });
      r.sometimes(r.between(20, 45), (t) => {
        // somebody parks: a door, then another
        thud(r, t, 0.035, 110, -0.7);
        thud(r, t + r.between(0.8, 2.2), 0.028, 120, -0.6);
        return r.between(40, 110);
      });
      babble(r, 2, 0.03, 1100, 0.6);
      r.sometimes(r.between(2, 6), (t) => {
        coo(r, t, r.between(0.01, 0.021), r.between(-0.7, 0.7));
        return r.between(5, 16);
      });
      r.sometimes(r.between(9, 20), (t) => {
        wings(r, t, r.between(0.1, 0.19), r.between(-0.7, 0.4));
        return r.between(22, 60);
      });
      sparrows(r, 0.014, 1.3);
      walkers(r, 0.1, 0.9);
      r.sometimes(r.between(12, 25), (t) => {
        // a cup set down, a spoon after it
        const f = r.between(1500, 2000);
        ping(r, t, f, 0.012, 0.25, 0.55);
        ping(r, t + r.between(0.5, 1.4), f * 1.5, 0.005, 0.15, 0.55);
        return r.between(17, 45);
      });
      r.sometimes(r.between(40, 70), (t) => {
        // a bicycle over the slabs: its bell, then the chain ticking past
        for (let i = 0; i < 5; i++) ping(r, t + i * 0.045, 1500, 0.006, 0.2, -0.7);
        for (let i = 0; i < 22; i++) {
          burst(
            r.ctx,
            r.both,
            {
              t: t + 0.6 + i * 0.11,
              f: 2300,
              q: 3,
              g: 0.01 * Math.sin((Math.PI * (i + 0.5)) / 22),
              d: 0.02,
              pan: -0.7 + i * 0.065,
            },
            r.rand,
          );
        }
        return r.between(60, 160);
      });
      peal(r, far, { first: r.between(14, 24), rest: [170, 330], strikes: [12, 22], bells: [330, 440], g: 0.022 });
    },
  },

  /** The same square in Advent, 2014: snow, few people, everything muffled. */
  pecs_advent: {
    level: 1.15,
    space: [0.9, 0.25],
    build(r) {
      const far = r.far(1300, 4.5, 1);
      r.bed({ kind: "brown", type: "lowpass", f: 170, g: 0.056, wide: 0.9 });
      const town = r.bed({ kind: "pink", type: "bandpass", f: 260, q: 0.6, g: 0.018, wide: 1 });
      drift(r, town.gain.gain, 0.018, 0.0072, 18);
      // snow takes the edge off the wind as well
      air(r, { f: 340, lift: 0.6, g: 0.072, calm: 0.24 });
      r.knock(0.2, (t, gust) => flap(r, t, gust, { g: 0.06, size: 1.7, pan: r.between(0.2, 0.6) }));
      babble(r, 2, 0.018, 700, 0.5); // the market, at the other end of the square
      r.sometimes(r.between(2, 6), (t) => {
        snowSteps(r, t, r.between(0.05, 0.085));
        return r.between(9, 26);
      });
      r.sometimes(r.between(8, 20), (t) => {
        // mugs of mulled wine set down on a stall counter
        const f = r.between(900, 1300);
        const pan = r.between(0.3, 0.7);
        ping(r, t, f, 0.008, 0.18, pan);
        ping(r, t + r.between(0.08, 0.3), f * 1.12, 0.006, 0.15, pan);
        return r.between(16, 45);
      });
      r.sometimes(r.between(25, 50), (t) => {
        crow(r, t, r.between(0.008, 0.014), r.between(-0.8, 0.8));
        return r.between(50, 120);
      });
      r.sometimes(r.between(12, 30), (t) => {
        // snow sliding off the fir
        swell(r, { t, noise: "pink", f: 900, peak: 500, q: 0.8, g: 0.03, a: 0.15, d: 0.6, pan: -0.2, to: r.both });
        thud(r, t + 0.6, 0.018, 85, -0.2);
        return r.between(25, 60);
      });
      r.sometimes(r.between(20, 40), (t) => {
        // one careful car in the slush, climbing away up Király utca
        passing(r, t, r.between(0.02, 0.035), r.between(7, 10), r.dry);
        return r.between(35, 80);
      });
      peal(r, far, { first: r.between(12, 20), rest: [150, 280], strikes: [10, 18], bells: [262, 330], g: 0.016 });
    },
  },

  /** Uránváros on a February morning: the main road, the bus, a carpet being beaten. */
  uranvaros: {
    level: 1.3,
    space: [1.4, 0.5],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 170, g: 0.068, wide: 0.9 });
      const town = r.bed({ kind: "pink", type: "bandpass", f: 290, q: 0.6, g: 0.027, wide: 1 });
      drift(r, town.gain.gain, 0.027, 0.0108, 16);
      // the wind between the blocks; at its height it finds a note on the corner of the tower
      air(r, { f: 380, q: 0.9, g: 0.123, calm: 0.21 });
      const corner = r.bed({ kind: "pink", type: "bandpass", f: 520, q: 14, g: 0, pan: 0.45 });
      r.gust((gust, t) => {
        corner.gain.gain.setTargetAtTime(0.06 * Math.max(0, gust - 0.35), t, 0.6);
        corner.filter.frequency.setTargetAtTime(470 + 150 * gust, t, 0.8);
      });
      // bare planes: twig on twig, and last year's leaves; washing on the balconies
      r.knock(1.1, (t, gust) => {
        const pan = r.between(-0.9, -0.2);
        for (let i = 2 + Math.floor(gust * r.between(1, 6)); i > 0; i--) {
          const f = r.between(900, 1900);
          const g = r.between(0.015, 0.045);
          burst(r.ctx, r.both, { t: t + r.between(0, 0.5), noise: "pink", f, q: 5, g, a: 0.002, d: 0.03, pan }, r.rand);
        }
      });
      r.knock(0.5, (t, gust) => scrape(r, t, gust, 0.025, r.between(-0.6, 0.6)));
      r.knock(0.25, (t, gust) => flap(r, t, gust, { g: 0.06, size: 0.9, pan: r.between(0, 0.8) }));
      r.sometimes(r.between(1, 4), (t) => {
        // town-bound and out: cars on the main road, on wet February tarmac
        const east = r.rand() < 0.6;
        const half = r.between(1.6, 2.8);
        const g = r.between(0.02, 0.045);
        const pan: [number, number] = east ? [-0.9, 0.9] : [0.9, -0.9];
        swell(r, {
          t,
          noise: "pink",
          f: 500,
          peak: r.between(1100, 1700),
          q: 0.7,
          g,
          a: half,
          d: half,
          pan,
          to: r.dry,
        });
        return r.between(5, 15);
      });
      r.sometimes(r.between(5, 9), (t) => {
        // the bus pulls in, sighs, idles with its doors open and grinds away
        motor(r, {
          t,
          rate: [
            [0, 40],
            [5, 22],
            [13, 22],
            [17, 44],
            [17.5, 29],
            [21, 50],
            [21.5, 36],
            [26, 56],
          ],
          level: [
            [0, 0],
            [5, 0.047],
            [6, 0.03],
            [13, 0.03],
            [17, 0.055],
            [21, 0.034],
            [26, 0],
          ],
          pan: [0.9, -0.9],
          to: r.both,
        });
        swell(r, { t: t + 4.8, f: 1600, q: 0.7, g: 0.026, a: 0.04, h: 0.2, d: 0.8, pan: 0.5, to: r.both });
        for (const at of [t + 6.2, t + 11.6]) {
          // the folding doors
          swell(r, { t: at, f: 1300, peak: 900, q: 0.9, g: 0.018, a: 0.05, h: 0.3, d: 0.4, pan: 0.4, to: r.both });
          thud(r, at + 0.75, 0.035, 120, 0.4);
        }
        return r.between(38, 80);
      });
      let strokes = 0;
      r.every(r.between(14, 24), (t) => {
        // a carpet over the frame, and the blocks giving each stroke back
        if (strokes === 0) strokes = 7 + Math.floor(r.rand() * 9);
        const g = r.between(0.06, 0.09);
        for (const [at, level, pan] of [
          [0, 1, 0.55],
          [0.17, 0.28, -0.4],
        ]) {
          thud(r, t + at, g * level * 0.6, 100, pan);
          burst(
            r.ctx,
            r.both,
            { t: t + at, noise: "pink", filter: "lowpass", f: 1500, g: g * level, a: 0.003, d: 0.09, pan },
            r.rand,
          );
        }
        if (--strokes > 0) return strokes % 6 === 0 ? r.between(1.4, 2.6) : r.between(0.52, 0.66);
        return r.between(35, 90);
      });
      tit(r, 0.008);
      sparrows(r, 0.008, 1.5);
      // the last of the snow going: drips from the eaves, one at a time
      drops(r, 0.009, 0.8, 900, 1400, -0.6);
      r.sometimes(r.between(16, 35), (t) => {
        // the beer hall's door: warm air, two glasses, and it swings shut
        thud(r, t, 0.028, 130, -0.55);
        ping(r, t + 0.5, r.between(1700, 2300), 0.009, 0.2, -0.55);
        ping(r, t + 0.8, r.between(1700, 2300), 0.007, 0.18, -0.55);
        thud(r, t + r.between(1.8, 3), 0.04, 95, -0.55);
        return r.between(35, 90);
      });
      r.sometimes(r.between(25, 55), (t) => {
        crow(r, t, r.between(0.014, 0.024), r.between(-0.8, 0.8));
        return r.between(45, 110);
      });
      r.sometimes(r.between(30, 60), (t) => {
        // a balcony door, and somebody shaking out a cloth
        thud(r, t, 0.03, 80, 0.7);
        rustle(r, t + 1.2, 0.012);
        return r.between(45, 120);
      });
      walkers(r, 0.09, 1.4);
    },
  },

  /** Jókai tér on a February day, the fountain drained: sparrows, talk at the café tables. */
  square: {
    level: 1.55,
    space: [1.5, 0.5],
    build(r) {
      const far = r.far(1500, 3, 0.8);
      r.bed({ kind: "brown", type: "lowpass", f: 200, g: 0.05, wide: 0.9 });
      // Széchenyi tér, round the corner at the end of the street
      const town = r.bed({ kind: "pink", type: "bandpass", f: 300, q: 0.6, g: 0.024, wide: 0.8 });
      drift(r, town.gain.gain, 0.024, 0.0096, 15);
      air(r, { f: 460, g: 0.072, calm: 0.24 });
      r.knock(0.3, (t, gust) => flap(r, t, gust, { g: 0.06, size: 1.4, pan: r.between(-0.7, 0) })); // the café
      r.knock(0.3, (t, gust) => scrape(r, t, gust, 0.018, r.between(-0.5, 0.5)));
      r.knock(0.12, (t) => squeak(r, t, 0.05, -0.3));
      babble(r, 2, 0.03, 1100, 0.5);
      sparrows(r, 0.013, 1.2);
      r.sometimes(r.between(15, 30), (t) => {
        // a cup set down at the café
        ping(r, t, r.between(1500, 2100), 0.014, 0.25, r.between(-0.7, -0.3));
        return r.between(14, 40);
      });
      r.sometimes(r.between(12, 30), (t) => {
        coo(r, t, r.between(0.007, 0.014), r.between(-0.6, 0.6));
        return r.between(20, 55);
      });
      r.sometimes(r.between(25, 50), (t) => {
        // a car feeling its way out of Ferencesek utcája
        passing(r, t, r.between(0.025, 0.045), r.between(6, 9), r.dry);
        return r.between(50, 120);
      });
      walkers(r, 0.08, 1.8);
      // the Franciscans, at the other end of the street
      peal(r, far, { first: r.between(35, 60), rest: [220, 420], strikes: [6, 12], bells: [370], g: 0.013, pan: 0.5 });
    },
  },

  /** The same small square long after dark: one lamp, wet slabs, nobody. */
  square_night: {
    level: 1.2,
    space: [2, 0.6],
    build(r) {
      const far = r.far(1100, 4, 0.9);
      r.bed({ kind: "brown", type: "lowpass", f: 170, g: 0.07, wide: 0.9 });
      const town = r.bed({ kind: "pink", type: "bandpass", f: 230, q: 0.6, g: 0.021, wide: 1 });
      drift(r, town.gain.gain, 0.021, 0.009, 18);
      air(r, { f: 400, q: 1.2, g: 0.123, calm: 0.24 });
      r.knock(0.14, (t) => squeak(r, t, 0.08, -0.25)); // the bookshop's lamp on its bracket
      r.knock(0.2, (t, gust) => scrape(r, t, gust, 0.02, r.between(-0.6, 0.6)));
      drops(r, 0.009, 0.5, 800, 1300, 0.4); // a gutter emptying itself
      r.sometimes(r.between(30, 60), (t) => {
        passing(r, t, r.between(0.015, 0.03), r.between(8, 12), far);
        return r.between(60, 150);
      });
      r.sometimes(r.between(40, 90), (t) => {
        // somebody going home by the other street
        passer(through(r, far), t, 0.09, r.between(0.55, 0.65));
        return r.between(90, 220);
      });
      peal(r, far, { first: r.between(18, 35), rest: [150, 300], strikes: [1, 3], bells: [294], g: 0.07 });
    },
  },
};
