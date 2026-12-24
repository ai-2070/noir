/**
 * One place per AmbienceId: a continuous bed (looped noise, hums, babble) plus
 * events scheduled a little ahead of the clock, so nothing audibly repeats.
 * OWNER: the audio lane.
 */
import type { AmbienceId } from "../core/types";
import { between, burst, LOOP_SECONDS, noiseBuffer, pick, reverb, tone, type NoiseKind, type Rand } from "./audio-core";
import { bandoneon, phrase, type MusicStyle } from "./audio-music";

export interface Scene {
  /** Crossfade handle. Connected to the destination given to createScene. */
  out: GainNode;
  /** Queue every event that starts before `until` (context time). */
  schedule(until: number): void;
  /** Stop all sources at `at` and disconnect once they have ended. */
  stop(at: number): void;
}

interface Emitter {
  next: number;
  /** Plays at `t`, returns the seconds until the next call. */
  fire: (t: number) => number;
}

interface Bed {
  kind?: NoiseKind;
  type: BiquadFilterType;
  f: number;
  q?: number;
  g: number;
  pan?: number;
}

function room(ctx: BaseAudioContext, out: GainNode, t0: number, rand: Rand, seconds: number, wetLevel: number) {
  const nodes: AudioNode[] = [out];
  const sources: AudioScheduledSourceNode[] = [];
  const emitters: Emitter[] = [];
  const keep = <T extends AudioNode>(node: T) => {
    nodes.push(node);
    return node;
  };

  const dry = keep(ctx.createGain());
  dry.connect(out);
  const hall = reverb(ctx, out, seconds, wetLevel);
  nodes.push(...hall.nodes);
  const wet = hall.send;

  const gain = (value: number, to: AudioNode) => {
    const g = keep(ctx.createGain());
    g.gain.value = value;
    g.connect(to);
    return g;
  };
  const filter = (type: BiquadFilterType, f: number, q = 0.7) => {
    const node = keep(ctx.createBiquadFilter());
    node.type = type;
    node.frequency.value = f;
    node.Q.value = q;
    return node;
  };
  const osc = (type: OscillatorType, f: number) => {
    const node = keep(ctx.createOscillator());
    node.type = type;
    node.frequency.value = f;
    node.start(t0);
    sources.push(node);
    return node;
  };
  const noise = (kind: NoiseKind) => {
    const node = keep(ctx.createBufferSource());
    node.buffer = noiseBuffer(ctx, kind);
    node.loop = true;
    node.start(t0, rand() * (LOOP_SECONDS[kind] - 0.1));
    sources.push(node);
    return node;
  };

  return {
    ctx,
    rand,
    dry,
    wet,
    /** Dry plus reverb. */
    both: [dry, wet] as AudioNode[],
    sources,
    nodes,
    emitters,
    gain,
    filter,
    osc,
    noise,
    between: (a: number, b: number) => between(rand, a, b),
    bed(o: Bed) {
      const f = filter(o.type, o.f, o.q);
      let to: AudioNode = dry;
      if (o.pan) {
        const pan = keep(ctx.createStereoPanner());
        pan.pan.value = o.pan;
        pan.connect(dry);
        to = pan;
      }
      const g = gain(o.g, to);
      noise(o.kind ?? "white").connect(f);
      f.connect(g);
      return { filter: f, gain: g };
    },
    hum(type: OscillatorType, f: number, g: number, lp?: number) {
      const level = gain(g, dry);
      const source = osc(type, f);
      if (lp) {
        const low = filter("lowpass", lp);
        source.connect(low);
        low.connect(level);
      } else source.connect(level);
      return { osc: source, gain: level };
    },
    /** Slow wobble of a parameter around its value. */
    lfo(rate: number, depth: number, param: AudioParam, type: OscillatorType = "sine") {
      const amount = keep(ctx.createGain());
      amount.gain.value = depth;
      osc(type, rate).connect(amount);
      amount.connect(param);
    },
    every(first: number, fire: (t: number) => number) {
      emitters.push({ next: t0 + first, fire });
    },
  };
}

type Room = ReturnType<typeof room>;

// ---------------------------------------------------------------------------
// Shared furniture
// ---------------------------------------------------------------------------

function rain(r: Room, level: number, brightness: number, drops: number) {
  const hiss = r.bed({ type: "lowpass", f: brightness, g: 0.085 * level });
  r.lfo(0.071, 0.022 * level, hiss.gain.gain);
  r.lfo(0.043, brightness * 0.2, hiss.filter.frequency);
  r.bed({ kind: "pink", type: "bandpass", f: 900, q: 0.5, g: 0.09 * level, pan: -0.3 });
  r.bed({ kind: "brown", type: "lowpass", f: 260, g: 0.14 * level });
  // individual drops on the sill and the cobbles
  r.every(0.05, (t) => {
    const f = r.between(900, 2600);
    tone(r.ctx, r.both, {
      t,
      f,
      to: f * r.between(1.15, 1.5),
      g: r.between(0.004, 0.016) * level,
      d: 0.045,
      pan: r.between(-0.8, 0.8),
    });
    return r.between(0.3, 1.7) / drops;
  });
}

/** A pendulum clock: alternating tick and tock. */
function clock(r: Room, pitch: number, level: number, period = 1) {
  let tock = false;
  r.every(0.2, (t) => {
    tock = !tock;
    const f = tock ? pitch * 0.8 : pitch;
    burst(r.ctx, r.both, { t, f, q: 9, g: level, d: 0.035 }, r.rand);
    tone(r.ctx, r.dry, { t, f: f * 0.22, g: level * 0.16, d: 0.06 });
    return period;
  });
}

function creak(r: Room, t: number, level: number) {
  const f = r.between(280, 620);
  burst(
    r.ctx,
    r.both,
    { t, f, to: f * r.between(1.2, 1.7), q: 22, g: level, a: 0.09, d: r.between(0.2, 0.55), pan: r.between(-0.6, 0.6) },
    r.rand,
  );
}

function thud(r: Room, t: number, level: number, f = 90, pan = 0) {
  tone(r.ctx, r.both, { t, f: f * 1.4, to: f * 0.7, glide: 0.12, g: level, a: 0.004, d: 0.22, pan });
  burst(r.ctx, r.both, { t, noise: "brown", filter: "lowpass", f: f * 6, g: level * 0.9, d: 0.1, pan }, r.rand);
}

function rustle(r: Room, t: number, level: number) {
  for (let i = 0; i < 4; i++) {
    burst(
      r.ctx,
      r.both,
      { t: t + i * r.between(0.05, 0.13), f: r.between(2500, 5200), q: 1.2, g: level, a: 0.02, d: 0.09 },
      r.rand,
    );
  }
}

/** Struck metal or glass: a few inharmonic partials. */
function ping(r: Room, t: number, f: number, level: number, ring: number, pan = 0) {
  for (const [ratio, amp] of [
    [1, 1],
    [2.76, 0.5],
    [5.4, 0.2],
  ]) {
    tone(r.ctx, r.both, { t, f: f * ratio, g: level * amp, a: 0.001, d: ring / ratio, pan });
  }
}

/**
 * Wordless talk: a buzzing source through two moving formants, in phrases of
 * syllables. Muffled and washed in reverb it reads as people, not speech.
 */
function babble(r: Room, voices: number, level: number, muffle: number, lively: number) {
  const bus = r.filter("lowpass", muffle);
  bus.connect(r.dry);
  bus.connect(r.wet);
  for (let v = 0; v < voices; v++) {
    const base = r.between(95, 210);
    const source = r.osc("sawtooth", base);
    const amp = r.gain(0, bus);
    const formants = [r.filter("bandpass", 500, 5), r.filter("bandpass", 1400, 7)];
    for (const f of formants) {
      source.connect(f);
      f.connect(amp);
    }
    let left = 0;
    r.every(r.between(0.1, 2.5), (t) => {
      if (left === 0) left = 3 + Math.floor(r.rand() * 9);
      const long = r.between(0.11, 0.27);
      source.frequency.setTargetAtTime(base * r.between(0.85, 1.25), t, 0.05);
      formants[0].frequency.setTargetAtTime(r.between(320, 750), t, 0.03);
      formants[1].frequency.setTargetAtTime(r.between(900, 1900), t, 0.03);
      amp.gain.setTargetAtTime(level * r.between(0.4, 1), t, 0.025);
      amp.gain.setTargetAtTime(0, t + long * 0.6, 0.04);
      return --left > 0 ? long : long + r.between(0.5, 4.5) / lively;
    });
  }
}

function music(r: Room, style: MusicStyle) {
  r.every(r.between(...style.first), (t) => phrase(r.ctx, r.both, t, style, r.rand) + r.between(...style.gap));
}

// ---------------------------------------------------------------------------
// Places
// ---------------------------------------------------------------------------

interface Place {
  /** Overall trim. */
  level: number;
  /** Reverb length and level. */
  space: [seconds: number, wet: number];
  build: (r: Room) => void;
}

const PLACES: Record<Exclude<AmbienceId, "silence">, Place> = {
  title: {
    level: 0.95,
    space: [3.2, 0.9],
    build(r) {
      rain(r, 0.35, 3200, 2);
      const low = r.hum("sine", 73.42, 0.02);
      r.hum("sine", 73.9, 0.016); // beats slowly against the other
      r.lfo(0.05, 0.008, low.gain.gain);
      r.hum("triangle", 110, 0.006, 400);
      music(r, { first: [1.5, 2.5], gap: [3, 9], level: 0.1, root: 62 });
    },
  },

  /** Pécs: rain on the glass. */
  rain: {
    level: 0.8,
    space: [2.2, 0.8],
    build(r) {
      rain(r, 1, 5200, 7);
      r.every(r.between(30, 80), (t) => {
        // thunder, far off behind the Mecsek
        const d = r.between(3.5, 6);
        burst(r.ctx, r.both, { t, noise: "brown", filter: "lowpass", f: 180, to: 60, g: 0.22, a: 0.9, d }, r.rand);
        return r.between(100, 260);
      });
      music(r, { first: [9, 18], gap: [40, 95], level: 0.075, root: 62 });
    },
  },

  /** A shop at night in the cold: wind, old wood. */
  night: {
    level: 1.25,
    space: [2.4, 0.7],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 180, g: 0.09 });
      r.bed({ kind: "pink", type: "bandpass", f: 750, q: 0.6, g: 0.026 });
      const wind = r.bed({ kind: "pink", type: "bandpass", f: 420, q: 4, g: 0.035, pan: 0.4 });
      r.lfo(0.063, 160, wind.filter.frequency);
      r.lfo(0.027, 0.022, wind.gain.gain);
      r.every(r.between(4, 10), (t) => {
        creak(r, t, r.between(0.05, 0.12));
        return r.between(9, 28);
      });
      r.every(r.between(20, 40), (t) => {
        // a tower clock somewhere across the square
        for (const [ratio, amp] of [
          [1, 1],
          [2.4, 0.35],
          [3, 0.2],
        ]) {
          tone(r.ctx, r.wet, { t, f: 294 * ratio, g: 0.02 * amp, a: 0.01, d: 5 / ratio, lp: 1200 });
        }
        return r.between(70, 190);
      });
      music(r, { first: [7, 14], gap: [45, 110], level: 0.07, root: 60 });
    },
  },

  station: {
    level: 2.1,
    space: [1.4, 0.6],
    build(r) {
      // fluorescent tubes on 50 Hz mains
      r.hum("sawtooth", 100, 0.012, 700);
      const buzz = r.hum("square", 300, 0.0014, 2400);
      r.lfo(7.3, 0.0006, buzz.gain.gain);
      r.bed({ kind: "pink", type: "bandpass", f: 500, q: 0.6, g: 0.045 });
      babble(r, 2, 0.05, 650, 0.6);
      r.every(r.between(2, 6), (t) => {
        // someone two doors down typing a report
        let at = t;
        for (let i = 3 + Math.floor(r.rand() * 14); i > 0; i--) {
          burst(r.ctx, r.wet, { t: at, f: r.between(1800, 2600), q: 3, g: 0.11, d: 0.025 }, r.rand);
          at += r.between(0.09, 0.24);
        }
        return at - t + r.between(4, 16);
      });
      r.every(r.between(25, 60), (t) => {
        for (let i = 0; i < 2; i++) {
          for (let k = 0; k < 16; k++) ping(r, t + i * 1.6 + k * 0.05, 850, 0.0045, 0.1, -0.7);
        }
        return r.between(80, 200);
      });
    },
  },

  /** Istanbul: a covered market, coppersmiths at work. */
  bazaar: {
    level: 0.9,
    space: [2.6, 0.9],
    build(r) {
      r.bed({ kind: "pink", type: "bandpass", f: 550, q: 0.5, g: 0.075, pan: 0.2 });
      const far = r.bed({ kind: "brown", type: "lowpass", f: 320, g: 0.08 });
      r.lfo(0.09, 0.025, far.gain.gain);
      babble(r, 6, 0.085, 1500, 1.8);
      for (const [f, pan] of [
        [1180, -0.6],
        [1720, 0.55],
      ]) {
        r.every(r.between(0.5, 4), (t) => {
          // a run of small hammer taps, then the smith turns the piece over
          let at = t;
          const gap = r.between(0.24, 0.36);
          for (let i = 3 + Math.floor(r.rand() * 7); i > 0; i--) {
            ping(r, at, f * r.between(0.97, 1.03), r.between(0.012, 0.028), 0.32, pan);
            at += gap * r.between(0.92, 1.1);
          }
          return at - t + r.between(2.5, 9);
        });
      }
      r.every(r.between(3, 8), (t) => {
        // tea glasses
        ping(r, t, r.between(2900, 3600), 0.01, 0.25, r.between(-0.5, 0.5));
        ping(r, t + 0.11, r.between(2900, 3600), 0.006, 0.2);
        return r.between(6, 18);
      });
    },
  },

  /** Cairo: a slow ceiling fan and the city beyond the shutters. */
  cairo: {
    level: 0.95,
    space: [1.6, 0.5],
    build(r) {
      const air = r.bed({ kind: "pink", type: "lowpass", f: 520, g: 0.11 });
      r.lfo(3.1, 0.065, air.gain.gain); // blade passes
      r.lfo(3.1, 130, air.filter.frequency);
      r.hum("sine", 58, 0.014);
      const traffic = r.bed({ kind: "brown", type: "bandpass", f: 260, q: 0.6, g: 0.11, pan: -0.4 });
      r.lfo(0.11, 0.035, traffic.gain.gain);
      r.lfo(0.037, 0.028, traffic.gain.gain);
      r.every(0.4, (t) => {
        // the loose pull chain, once a turn
        burst(r.ctx, r.both, { t, f: 3800, q: 6, g: 0.018, d: 0.02, pan: 0.25 }, r.rand);
        return 1.29;
      });
      r.every(r.between(3, 9), (t) => {
        // car horns, far down the street
        const f = r.between(380, 520);
        const pan = r.between(-0.8, 0.8);
        for (let i = 1 + Math.floor(r.rand() * 2); i > 0; i--) {
          const at = t + i * 0.24;
          tone(r.ctx, r.wet, { t: at, f, type: "square", lp: 900, g: 0.012, a: 0.02, h: 0.12, d: 0.08, pan });
          tone(r.ctx, r.wet, { t: at, f: f * 1.26, type: "square", lp: 900, g: 0.009, a: 0.02, h: 0.12, d: 0.08, pan });
        }
        return r.between(7, 24);
      });
      music(r, { first: [14, 28], gap: [60, 130], level: 0.065, root: 64 });
    },
  },

  /** Buenos Aires: a collector's library, a clock, a bandoneón in another house. */
  buenos: {
    level: 1.35,
    space: [2, 0.7],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 140, g: 0.07 });
      r.bed({ kind: "pink", type: "bandpass", f: 460, q: 0.6, g: 0.048 });
      r.bed({ kind: "pink", type: "highpass", f: 2500, g: 0.006 });
      clock(r, 2100, 0.085);
      const chords = [
        [57, 60, 64],
        [62, 65, 69],
        [56, 59, 64],
        [57, 60, 65],
      ];
      r.every(r.between(3, 7), (t) => {
        let at = t;
        for (let i = 2 + Math.floor(r.rand() * 3); i > 0; i--) {
          const dur = r.between(2.6, 4.2);
          bandoneon(r.ctx, r.wet, at, pick(r.rand, chords), dur, 0.006);
          at += dur;
        }
        return at - t + r.between(22, 55);
      });
      r.every(r.between(15, 30), (t) => {
        creak(r, t, 0.07);
        return r.between(30, 90);
      });
    },
  },

  /** Tokyo: rain on a steel roof, a neon tube, a train line. */
  tokyo: {
    level: 1.05,
    space: [1.8, 0.7],
    build(r) {
      rain(r, 0.55, 7500, 11);
      const neon = r.hum("sawtooth", 100, 0.016, 1400);
      const whine = r.hum("square", 1200, 0.0011, 2600);
      r.lfo(11, 0.0005, whine.gain.gain);
      r.every(r.between(3, 7), (t) => {
        // the tube stutters
        for (let i = 0; i < 3; i++) {
          const at = t + i * r.between(0.05, 0.12);
          neon.gain.gain.setValueAtTime(0.002, at);
          neon.gain.gain.setValueAtTime(0.016, at + 0.035);
          burst(r.ctx, r.dry, { t: at, f: 4200, q: 2, g: 0.02, d: 0.02, pan: 0.5 }, r.rand);
        }
        return r.between(5, 19);
      });
      r.every(r.between(12, 30), (t) => {
        burst(r.ctx, r.both, { t, noise: "brown", filter: "lowpass", f: 420, g: 0.14, a: 3, h: 2, d: 4 }, r.rand);
        for (let i = 0; i < 14; i++) {
          const at = t + 2 + i * 0.42 + (i % 2) * -0.24;
          burst(r.ctx, r.wet, { t: at, noise: "brown", filter: "lowpass", f: 900, g: 0.09, d: 0.07 }, r.rand);
        }
        return r.between(45, 110);
      });
      music(r, { first: [12, 24], gap: [55, 120], level: 0.06, root: 65 });
    },
  },

  /** A large tiled courtroom that waits. */
  court: {
    level: 1.3,
    space: [3.4, 1.1],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 220, g: 0.085 });
      r.bed({ kind: "pink", type: "bandpass", f: 380, q: 0.8, g: 0.048 });
      babble(r, 2, 0.022, 800, 0.25);
      r.every(r.between(3, 9), (t) => {
        const what = r.rand();
        if (what < 0.35) creak(r, t, 0.09);
        else if (what < 0.65) rustle(r, t, 0.02);
        else if (what < 0.85) {
          // a cough from the gallery
          for (const at of [t, t + 0.22]) {
            burst(r.ctx, r.wet, { t: at, noise: "pink", f: 700, to: 350, q: 2.5, g: 0.2, a: 0.012, d: 0.13 }, r.rand);
          }
        } else thud(r, t, 0.05, 110, r.between(-0.5, 0.5));
        return r.between(7, 24);
      });
    },
  },

  /** The law office: a wall clock, the radiator, the street far below. */
  office: {
    level: 1.3,
    space: [1.3, 0.6],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 160, g: 0.08 });
      const street = r.bed({ kind: "pink", type: "lowpass", f: 700, g: 0.045, pan: -0.5 });
      r.lfo(0.047, 0.018, street.gain.gain);
      r.bed({ type: "bandpass", f: 6200, q: 2, g: 0.0035, pan: 0.6 }); // radiator
      clock(r, 1300, 0.055, 1.02);
      r.every(r.between(8, 20), (t) => {
        ping(r, t, r.between(620, 700), 0.008, 0.5, 0.6);
        return r.between(16, 50);
      });
      music(r, { first: [6, 14], gap: [35, 85], level: 0.08, root: 62 });
    },
  },

  /** Concrete, a vent, a drip, a steel door somewhere. */
  prison: {
    level: 1.1,
    space: [3.8, 1.3],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 120, g: 0.1 });
      r.bed({ kind: "pink", type: "bandpass", f: 620, q: 0.7, g: 0.038 });
      const vent = r.bed({ kind: "pink", type: "bandpass", f: 190, q: 7, g: 0.09 });
      r.lfo(0.031, 0.03, vent.gain.gain);
      r.hum("sine", 49, 0.014);
      r.every(r.between(1, 3), (t) => {
        tone(r.ctx, r.wet, { t, f: 1250, to: 1900, g: 0.05, d: 0.05, pan: 0.3 });
        return r.between(2.6, 4.2);
      });
      r.every(r.between(7, 16), (t) => {
        // a gate, two corridors off
        thud(r, t, 0.11, 75, -0.6);
        ping(r, t + 0.01, 240, 0.035, 1.6, -0.6);
        return r.between(22, 65);
      });
      r.every(r.between(18, 35), (t) => {
        for (let i = 0; i < 7; i++) thud(r, t + i * 0.62, 0.02 + 0.006 * (3 - Math.abs(i - 3)), 130, -0.7 + i * 0.2);
        return r.between(40, 110);
      });
      music(r, { first: [20, 40], gap: [60, 140], level: 0.06, root: 58, bassOnly: true });
    },
  },

  /** Uránváros beer hall: warm talk and glass. */
  /** Jókai tér by day: the fountain, sparrows, talk at the café tables. */
  square: {
    level: 1.3,
    space: [1.8, 0.5],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 220, g: 0.06 });
      const water = r.bed({ type: "bandpass", f: 2400, q: 0.7, g: 0.018, pan: -0.35 });
      r.lfo(0.31, 500, water.filter.frequency);
      r.bed({ kind: "pink", type: "bandpass", f: 900, q: 0.8, g: 0.022 });
      babble(r, 2, 0.028, 1100, 0.5);
      r.every(r.between(1, 4), (t) => {
        // a sparrow: two or three quick chirps from one side
        const pan = r.between(-0.8, 0.8);
        const f = r.between(3200, 4600);
        for (let i = 0, n = 2 + Math.floor(r.rand() * 2); i < n; i++) {
          tone(r.ctx, r.both, { t: t + i * 0.11, f, to: f * 1.25, g: r.between(0.008, 0.018), a: 0.005, d: 0.06, pan });
        }
        return r.between(3, 11);
      });
      r.every(r.between(15, 30), (t) => {
        // a cup set down at the café
        ping(r, t, r.between(1500, 2100), 0.016, 0.25, r.between(0.2, 0.7));
        return r.between(14, 40);
      });
      music(r, { first: [10, 20], gap: [50, 110], level: 0.06, root: 65 });
    },
  },

  beerhall: {
    level: 0.95,
    space: [1.3, 0.6],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 300, g: 0.085 });
      r.bed({ kind: "pink", type: "bandpass", f: 700, q: 0.7, g: 0.04 });
      r.hum("sine", 100, 0.006); // the tap cooler
      babble(r, 7, 0.1, 1900, 2.4);
      r.every(r.between(1, 4), (t) => {
        const f = r.between(1900, 2800);
        const pan = r.between(-0.7, 0.7);
        ping(r, t, f, 0.014, 0.22, pan);
        ping(r, t + 0.045, f * 1.12, 0.01, 0.18, pan);
        return r.between(2.5, 11);
      });
      r.every(r.between(3, 9), (t) => {
        thud(r, t, 0.05, 140, r.between(-0.6, 0.6)); // a mug set down
        return r.between(5, 15);
      });
    },
  },
};

export function createScene(ctx: BaseAudioContext, id: AmbienceId, to: AudioNode, t0: number, rand: Rand): Scene {
  const out = ctx.createGain();
  out.connect(to);
  if (id === "silence") return { out, schedule() {}, stop: () => out.disconnect() };

  const place = PLACES[id];
  const trim = ctx.createGain();
  trim.gain.value = place.level;
  trim.connect(out);
  const r = room(ctx, trim, t0, rand, ...place.space);
  place.build(r);

  return {
    out,
    schedule(until) {
      for (const e of r.emitters) {
        // after a stalled timer, carry on from now: never fire a backlog at once
        if (e.next < ctx.currentTime) e.next = ctx.currentTime + 0.05;
        while (e.next < until) e.next += Math.max(0.01, e.fire(e.next));
      }
    },
    stop(at) {
      r.emitters.length = 0;
      for (const source of r.sources) source.stop(at);
      r.sources[0].onended = () => {
        for (const n of r.nodes) n.disconnect();
        out.disconnect();
      };
    },
  };
}
