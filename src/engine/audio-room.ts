/**
 * What a place is built from: the room (beds, hums, emitters, reverbs, wind) and
 * the sounds that indoor and outdoor places share.
 * OWNER: the audio lane.
 */
import type { AmbienceId } from "../core/types";
import {
  between,
  biquad,
  burst,
  LOOP_SECONDS,
  noiseBuffer,
  reverb,
  tone,
  type Burst,
  type NoiseKind,
  type Rand,
} from "./audio-core";

/** Every place with a sound of its own: some sets share one AmbienceId between two rooms or hours. */
export type PlaceId = Exclude<AmbienceId, "silence"> | "teahouse" | "square_night" | "kitchen" | "foyer" | "party";

/** What the engine asks the game, five times a second. Everything may be left out. */
export interface World {
  /** 0 still .. 1 the height of a gust, as in weather.ts. */
  gust?: number;
  /** Seconds since the crossing at Shibuya last turned green. */
  lights?: number;
  /** Someone is speaking, or there is a line to read. */
  talk?: "voice" | "text" | null;
}

/** One turn of the lights at Shibuya, and for how much of it people cross (sets/tokyo-street.ts). */
export const CROSSING = { cycle: 48, walk: 23 };

export interface Place {
  /** Overall trim. */
  level: number;
  /** Reverb length and level. */
  space: [seconds: number, wet: number];
  build: (r: Room) => void;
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
  /** 0..1: two unrelated noises this far to either side. Air has no direction. */
  wide?: number;
  /** Where to, if not straight into the room. */
  to?: AudioNode;
}

export function room(ctx: BaseAudioContext, out: GainNode, t0: number, rand: Rand, seconds: number, wetLevel: number) {
  const nodes: AudioNode[] = [out];
  const sources: AudioScheduledSourceNode[] = [];
  const emitters: Emitter[] = [];
  const gusts: ((gust: number, t: number) => void)[] = [];
  let world: World & { at: number } = { at: t0 };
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
  const filter = (type: BiquadFilterType, f: number, q = 0.7) => keep(biquad(ctx, type, f, q));
  const panner = (pan: number) => {
    const node = keep(ctx.createStereoPanner());
    node.pan.value = Math.max(-1, Math.min(1, pan));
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
    // the speed wanders a few percent for as long as the place is heard, so that
    // no two passes of the loop line up. A steady wobble came round again.
    node.playbackRate.value = between(rand, 0.96, 1.04);
    emitters.push({
      next: t0 + between(rand, 2, 12),
      fire: (t) => {
        node.playbackRate.setTargetAtTime(between(rand, 0.95, 1.05), t, 6);
        return between(rand, 12, 30);
      },
    });
    node.start(t0, rand() * (LOOP_SECONDS[kind] - 0.1));
    sources.push(node);
    return node;
  };
  const every = (first: number, fire: (t: number) => number) => {
    emitters.push({ next: t0 + first, fire });
  };

  // Now and then a place holds its breath: for a few seconds nothing new begins.
  const lull = { from: t0 + between(rand, 18, 45), to: 0 };
  lull.to = lull.from + between(rand, 5, 11);
  const waitFor = (t: number) => {
    while (t >= lull.to) {
      lull.from = lull.to + between(rand, 30, 80);
      lull.to = lull.from + between(rand, 6, 14);
    }
    return t >= lull.from ? lull.to - t : 0;
  };

  return {
    ctx,
    rand,
    dry: dry as AudioNode,
    wet: wet as AudioNode,
    /** Dry plus reverb. */
    both: [dry, wet] as AudioNode[],
    sources,
    nodes,
    emitters,
    gusts,
    gain,
    filter,
    osc,
    noise,
    between: (a: number, b: number) => between(rand, a, b),
    bed(o: Bed) {
      const f = filter(o.type, o.f, o.q);
      const g = gain(o.g, o.to ?? dry);
      const pan = o.pan ?? 0;
      if (o.wide) {
        // panned before the filter, so that there is still one filter to turn
        for (const side of [-o.wide, o.wide]) {
          noise(o.kind ?? "white")
            .connect(panner(pan + side))
            .connect(f);
        }
      } else if (pan)
        noise(o.kind ?? "white")
          .connect(panner(pan))
          .connect(f);
      else noise(o.kind ?? "white").connect(f);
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
    every,
    /** As `every`, for things that can wait: they keep out of the place's lulls. */
    sometimes(first: number, fire: (t: number) => number) {
      every(first, (t) => {
        const wait = waitFor(t);
        return wait > 0 ? wait + between(rand, 0, 6) : fire(t);
      });
    },
    /** Told the wind on every tick, to follow it from `t` on. */
    gust(follow: (gust: number, t: number) => void) {
      gusts.push(follow);
    },
    /** Something the wind knocks about: up to `rate` times a second, oftener and harder in a gust. */
    knock(rate: number, fire: (t: number, gust: number) => void) {
      let last = Infinity;
      gusts.push((gust, t) => {
        const seconds = Math.min(1, Math.max(0, t - last));
        last = t;
        if (gust > 0.12 && rand() < rate * gust * seconds) fire(t + between(rand, 0.03, 0.25), gust);
      });
    },
    /** Seconds into the turn of the lights at `t`. */
    lights(t: number) {
      const at = world.lights === undefined ? t - t0 + 30 : world.lights + t - world.at;
      return ((at % CROSSING.cycle) + CROSSING.cycle) % CROSSING.cycle;
    },
    /** A second, longer space, dulled by distance: what is heard from over the roofs. */
    far(lowpass: number, seconds: number, level: number) {
      const input = filter("lowpass", lowpass);
      const space = reverb(ctx, out, seconds, level);
      nodes.push(...space.nodes);
      input.connect(space.send);
      input.connect(gain(0.25, dry));
      return input as AudioNode;
    },
    /** The street beyond a wall or a closed window, on the side where that is. */
    outside(lowpass: number, level: number, pan: number) {
      const input = filter("lowpass", lowpass, 0.5);
      const g = gain(level, dry);
      g.connect(wet);
      input
        .connect(filter("lowpass", lowpass, 0.5))
        .connect(panner(pan))
        .connect(g);
      return input as AudioNode;
    },
    /** The world moves on: the wind, and the lights if there are any. */
    blow(now: World, t: number) {
      world = { gust: now.gust, lights: now.lights, at: t };
      for (const follow of gusts) follow(now.gust ?? 0, t);
    },
  };
}

export type Room = ReturnType<typeof room>;

/** The same room, but everything made in it goes to `node`: out over the roofs, or through a wall. */
export const through = (r: Room, node: AudioNode): Room => ({ ...r, dry: node, wet: node, both: [node] });

export function thud(r: Room, t: number, level: number, f = 90, pan = 0) {
  tone(r.ctx, r.both, { t, f: f * 1.4, to: f * 0.7, glide: 0.12, g: level, a: 0.004, d: 0.22, pan });
  burst(r.ctx, r.both, { t, noise: "brown", filter: "lowpass", f: f * 6, g: level * 0.9, d: 0.1, pan }, r.rand);
}

export function rustle(r: Room, t: number, level: number) {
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
export function ping(r: Room, t: number, f: number, level: number, ring: number, pan = 0) {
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
export function babble(r: Room, voices: number, level: number, muffle: number, lively: number) {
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

/**
 * Pigeons going up all at once. Each has its own wingbeat, nine or ten to the
 * second, and its own way off; in the first strokes the wings clap together over
 * the back, and what is left as they climb is air. A few come round once, further off.
 */
export function flush(
  rand: Rand,
  play: (at: number, o: Omit<Burst, "t">) => void,
  o: { g: number; birds: number; pan: number },
) {
  const away = rand() < 0.5 ? -1 : 1;
  for (let b = 0; b < o.birds; b++) {
    const beat = between(rand, 0.092, 0.122);
    const strokes = 6 + Math.floor(rand() * 7);
    const start = b < 2 ? b * between(rand, 0.02, 0.06) : between(rand, 0.05, 0.55);
    // most go the way of the flock
    const side = (rand() < 0.8 ? away : -away) * between(rand, 0.35, 1);
    const size = between(rand, 0.8, 1.25);
    const own = between(rand, 0.55, 1);
    let at = start;
    for (let i = 0; i < strokes; i++) {
      const gone = i / strokes;
      const g = o.g * own * (1 - gone) ** 1.4;
      const pan = Math.max(-0.95, Math.min(0.95, o.pan + side * gone));
      play(at, { noise: "pink", f: (850 - 330 * gone) * size, q: 1, g: g * 0.6, a: 0.018, d: 0.045, pan });
      if (i < 5) {
        const f = (2300 - 220 * i) * size * between(rand, 0.9, 1.1);
        play(at + beat * 0.45, { noise: "pink", f, q: 0.8, g: g * (1 - i * 0.14), a: 0.002, d: 0.02, pan });
      }
      at += beat * between(rand, 0.94, 1.08) * (1 + 0.25 * gone);
    }
  }
  for (let b = Math.floor(o.birds / 4); b > 0; b--) {
    let at = between(rand, 1.7, 3);
    const from = Math.max(-0.9, Math.min(0.9, o.pan + away * between(rand, 0.5, 0.9)));
    const n = 8;
    for (let i = 0; i < n; i++) {
      const g = o.g * 0.16 * Math.sin((Math.PI * (i + 0.5)) / n);
      play(at, { noise: "pink", f: 520, q: 1, g, a: 0.02, d: 0.05, pan: from * (1 - (1.1 * i) / n) });
      at += between(rand, 0.105, 0.13);
    }
  }
}
