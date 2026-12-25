/**
 * Synth primitives shared by the ambiences, the music and the effects.
 * Everything takes a BaseAudioContext, so it renders offline as well as live.
 * One-shot voices disconnect themselves when their source ends.
 * OWNER: the audio lane.
 */
export type Rand = () => number;

export const between = (rand: Rand, min: number, max: number) => min + rand() * (max - min);
export const pick = <T>(rand: Rand, list: readonly T[]) => list[Math.floor(rand() * list.length) % list.length];
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export function seeded(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Buffers
// ---------------------------------------------------------------------------

export type NoiseKind = "white" | "pink" | "brown";

/**
 * Loop lengths in seconds. Unrelated, so layered beds do not repeat together,
 * and long, because an 11 s loop of low rumble can be heard coming round.
 */
export const LOOP_SECONDS: Record<NoiseKind, number> = { white: 17.3, pink: 23.9, brown: 31.7 };
const NOISE_SEED: Record<NoiseKind, number> = { white: 1, pink: 2, brown: 3 };

/**
 * Noise of RMS 0.2 that loops without a step: the samples that run on past the
 * end are faded into the head, so `out[0]` continues from `out[length - 1]`.
 */
export function loopNoise(kind: NoiseKind, length: number, fade: number, rand: Rand) {
  const raw = new Float32Array(length + fade);
  let brown = 0;
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < raw.length; i++) {
    const w = rand() * 2 - 1;
    if (kind === "white") raw[i] = w;
    else if (kind === "brown") raw[i] = brown = brown * 0.98 + w * 0.1;
    else {
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      raw[i] = b0 + b1 + b2 + w * 0.1848;
    }
  }
  let mean = 0;
  for (const v of raw) mean += v;
  mean /= raw.length;
  let power = 0;
  for (const v of raw) power += (v - mean) ** 2;
  const scale = 0.2 / Math.sqrt(power / raw.length);
  for (let i = 0; i < raw.length; i++) raw[i] = (raw[i] - mean) * scale;

  const out = raw.slice(0, length);
  for (let i = 0; i < fade; i++) {
    const a = ((i / fade) * Math.PI) / 2;
    out[i] = raw[i] * Math.sin(a) + raw[length + i] * Math.cos(a);
  }
  return out;
}

const buffers = new WeakMap<BaseAudioContext, Map<string, AudioBuffer>>();

export function cached(ctx: BaseAudioContext, key: string, make: () => AudioBuffer) {
  let map = buffers.get(ctx);
  if (!map) buffers.set(ctx, (map = new Map()));
  let buffer = map.get(key);
  if (!buffer) map.set(key, (buffer = make()));
  return buffer;
}

export function noiseBuffer(ctx: BaseAudioContext, kind: NoiseKind) {
  return cached(ctx, kind, () => {
    const rate = ctx.sampleRate;
    const data = loopNoise(
      kind,
      Math.round(LOOP_SECONDS[kind] * rate),
      Math.round(0.25 * rate),
      seeded(NOISE_SEED[kind]),
    );
    const buffer = ctx.createBuffer(1, data.length, rate);
    buffer.getChannelData(0).set(data);
    return buffer;
  });
}

/** A synthetic room: stereo noise that dies away and darkens. */
export function impulse(ctx: BaseAudioContext, seconds: number) {
  return cached(ctx, `ir${seconds}`, () => {
    const length = Math.round(seconds * ctx.sampleRate);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      const rand = seeded(97 + ch);
      let low = 0;
      for (let i = 0; i < length; i++) {
        const at = i / length;
        low += (rand() * 2 - 1 - low) * (0.7 - 0.55 * at);
        data[i] = low * (1 - at) ** 3.2 * Math.min(1, i / (0.008 * ctx.sampleRate));
      }
    }
    return buffer;
  });
}

/** A convolver fed by the returned node, mixed into `out`. */
export function reverb(ctx: BaseAudioContext, out: AudioNode, seconds: number, level: number) {
  const send = ctx.createGain();
  const room = ctx.createConvolver();
  const wet = ctx.createGain();
  room.buffer = impulse(ctx, seconds);
  wet.gain.value = level;
  send.connect(room).connect(wet).connect(out);
  return { send, nodes: [send, room, wet] as AudioNode[] };
}

// ---------------------------------------------------------------------------
// Output chain
// ---------------------------------------------------------------------------

export const MASTER_GAIN = 1.2;
/** Takes back the makeup gain that DynamicsCompressorNode adds on its own. */
const MAKEUP_TRIM = 0.535;
export const CEILING = 0.89; // -1 dBFS

function ceilingCurve() {
  const curve = new Float32Array(2049); // odd, so that silence maps to exactly zero
  const knee = 0.6;
  for (let i = 0; i < curve.length; i++) {
    const x = i / 1024 - 1;
    const a = Math.abs(x);
    curve[i] = Math.sign(x) * (a < knee ? a : knee + (CEILING - knee) * Math.tanh((a - knee) / (CEILING - knee)));
  }
  return curve;
}

/** master gain, limiter, hard ceiling, mute. */
export function createOutput(ctx: BaseAudioContext) {
  const input = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  const trim = ctx.createGain();
  const ceiling = ctx.createWaveShaper();
  const mute = ctx.createGain();
  input.gain.value = MASTER_GAIN;
  limiter.threshold.value = -9;
  limiter.knee.value = 6;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.25;
  trim.gain.value = MAKEUP_TRIM;
  ceiling.curve = ceilingCurve();
  input.connect(limiter).connect(trim).connect(ceiling).connect(mute).connect(ctx.destination);
  return { input, mute };
}

// ---------------------------------------------------------------------------
// One-shot voices
// ---------------------------------------------------------------------------

export type Out = AudioNode | AudioNode[];

interface Shape {
  /** Start time. */
  t: number;
  /** Peak gain. */
  g: number;
  /** Attack, seconds. */
  a?: number;
  /** Hold at the peak, seconds. */
  h?: number;
  /** Decay to -60 dB, seconds. */
  d: number;
  pan?: number;
}

export interface Tone extends Shape {
  f: number;
  type?: OscillatorType;
  /** Glide to this frequency over `glide` seconds (default: the whole decay). */
  to?: number;
  glide?: number;
  lp?: number;
}

export interface Burst extends Shape {
  noise?: NoiseKind;
  filter?: BiquadFilterType;
  f: number;
  q?: number;
  /** Sweep the filter to this frequency over the decay. */
  to?: number;
}

/**
 * A filter whose settings move once per block of 128 samples. By default they move with
 * every sample, which costs as much as all the rest of a place together and is not heard.
 */
export function biquad(ctx: BaseAudioContext, type: BiquadFilterType, f: number, q: number) {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.automationRate = "k-rate";
  node.frequency.value = f;
  node.Q.value = q;
  return node;
}

/** Envelope, pan, connect, start, and disconnect everything at the end. */
function play(
  ctx: BaseAudioContext,
  source: AudioScheduledSourceNode,
  chain: AudioNode[],
  out: Out,
  s: Shape,
  offset?: number,
) {
  const a = s.a ?? 0.002;
  const held = s.t + a + (s.h ?? 0);
  const end = held + s.d;
  const amp = ctx.createGain();
  amp.gain.value = 0;
  amp.gain.setValueAtTime(0, s.t);
  amp.gain.linearRampToValueAtTime(s.g, s.t + a);
  amp.gain.setValueAtTime(s.g, held);
  amp.gain.exponentialRampToValueAtTime(s.g * 0.001, end);
  amp.gain.linearRampToValueAtTime(0, end + 0.008);
  const nodes: AudioNode[] = [source, ...chain, amp];
  if (s.pan) {
    const pan = ctx.createStereoPanner();
    pan.pan.value = s.pan;
    nodes.push(pan);
  }
  for (let i = 1; i < nodes.length; i++) nodes[i - 1].connect(nodes[i]);
  for (const o of Array.isArray(out) ? out : [out]) nodes[nodes.length - 1].connect(o);
  source.onended = () => {
    source.onended = null;
    for (const n of nodes) n.disconnect();
  };
  if (offset === undefined) source.start(s.t);
  else (source as AudioBufferSourceNode).start(s.t, offset);
  source.stop(end + 0.01);
}

export function tone(ctx: BaseAudioContext, out: Out, o: Tone) {
  const osc = ctx.createOscillator();
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(o.f, o.t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, o.t + (o.glide ?? o.d));
  const chain: AudioNode[] = o.lp ? [biquad(ctx, "lowpass", o.lp, 1)] : [];
  play(ctx, osc, chain, out, o);
}

export function burst(ctx: BaseAudioContext, out: Out, o: Burst, rand: Rand) {
  const source = ctx.createBufferSource();
  const kind = o.noise ?? "white";
  source.buffer = noiseBuffer(ctx, kind);
  source.loop = true;
  const filter = biquad(ctx, o.filter ?? "bandpass", o.f, o.q ?? 0.8);
  if (o.to) filter.frequency.setValueAtTime(o.f, o.t);
  if (o.to) filter.frequency.exponentialRampToValueAtTime(o.to, o.t + (o.a ?? 0.002) + (o.h ?? 0) + o.d);
  play(ctx, source, [filter], out, o, rand() * (LOOP_SECONDS[kind] - 0.1));
}
