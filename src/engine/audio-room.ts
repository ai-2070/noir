/**
 * What a place is built from: the room (beds, hums, emitters, reverbs) and the
 * sounds that indoor and outdoor places share.
 * OWNER: the audio lane.
 */
import { between, burst, LOOP_SECONDS, noiseBuffer, reverb, tone, type NoiseKind, type Rand } from "./audio-core";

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
}

export function room(ctx: BaseAudioContext, out: GainNode, t0: number, rand: Rand, seconds: number, wetLevel: number) {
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
    /** A second, longer space, dulled by distance: what is heard from over the roofs. */
    far(lowpass: number, seconds: number, level: number) {
      const input = filter("lowpass", lowpass);
      const space = reverb(ctx, out, seconds, level);
      nodes.push(...space.nodes);
      input.connect(space.send);
      input.connect(gain(0.25, dry));
      return input as AudioNode;
    },
  };
}

export type Room = ReturnType<typeof room>;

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
