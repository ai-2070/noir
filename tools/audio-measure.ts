/**
 * Numbers for a rendered sound: peaks, ITU-R BS.1770 loudness, DC, the 2-6 kHz
 * band the ear finds harsh, edges, steps and obvious periodicity.
 * OWNER: the audio lane.
 */

export interface Metrics {
  /** Sample peak and 4x oversampled true peak, dBFS. */
  peak: number;
  truePeak: number;
  /** Samples at or above full scale. */
  clipped: number;
  /** Gated integrated, loudest 400 ms and loudest 3 s loudness, LUFS. */
  lufs: number;
  momentary: number;
  shortTerm: number;
  /** 10th to 95th percentile of the audible 3 s loudness: how much it swells. */
  range: number;
  dc: number;
  /** 2-6 kHz: level in dBFS, share of the total energy, loudest 85 ms frame. */
  harsh: number;
  harshShare: number;
  harshMax: number;
  /** Largest absolute sample in the first and last 5 ms. */
  head: number;
  tail: number;
  /** Largest difference between neighbouring samples. */
  step: number;
  /** Strongest repeat (a peak of the loudness envelope's autocorrelation) and its lag, s. */
  periodic: number;
  period: number;
  /** Side against middle, dB: -999 is mono, 0 is as wide as two unrelated channels. */
  width: number;
  /** Share of the time within 2 dB of the quietest tenth: how often nothing happens. */
  rest: number;
}

const round = (x: number, digits = 1) => (Number.isFinite(x) ? Number(x.toFixed(digits)) : -999);
const db = (x: number) => (x > 0 ? 20 * Math.log10(x) : -999);
const power = (x: number) => (x > 0 ? 10 * Math.log10(x) : -999);

/** 16-bit stereo WAV. */
export function wav(channels: Float32Array[], rate: number) {
  const frames = channels[0].length;
  const bytes = frames * channels.length * 2;
  const buffer = Buffer.alloc(44 + bytes);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + bytes, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(channels.length, 22);
  buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(rate * channels.length * 2, 28);
  buffer.writeUInt16LE(channels.length * 2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(bytes, 40);
  let at = 44;
  for (let i = 0; i < frames; i++) {
    for (const data of channels) {
      buffer.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(data[i] * 32767))), at);
      at += 2;
    }
  }
  return buffer;
}

/** BS.1770 K-weighting at 48 kHz, returned as the squared signal summed over channels. */
function weighted(channels: Float32Array[]) {
  const out = new Float64Array(channels[0].length);
  const stages = [
    [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585],
    [1, -2, 1, -1.99004745483398, 0.99007225036621],
  ];
  for (const data of channels) {
    let signal = Float64Array.from(data);
    for (const [b0, b1, b2, a1, a2] of stages) {
      const next = new Float64Array(signal.length);
      let x1 = 0;
      let x2 = 0;
      let y1 = 0;
      let y2 = 0;
      for (let i = 0; i < signal.length; i++) {
        const x = signal[i];
        const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
        next[i] = y;
        x2 = x1;
        x1 = x;
        y2 = y1;
        y1 = y;
      }
      signal = next;
    }
    for (let i = 0; i < signal.length; i++) out[i] += signal[i] ** 2;
  }
  return out;
}

/** Mean of `squares` over sliding windows. */
function windows(squares: Float64Array, size: number, hop: number) {
  const out: number[] = [];
  for (let start = 0; start + size <= squares.length; start += hop) {
    let sum = 0;
    for (let i = start; i < start + size; i++) sum += squares[i];
    out.push(sum / size);
  }
  return out;
}

const lufsOf = (meanSquare: number) => -0.691 + power(meanSquare);

/** Gated integrated loudness, BS.1770-4. */
function integrated(blocks: number[]) {
  const mean = (list: number[]) => list.reduce((s, v) => s + v, 0) / Math.max(1, list.length);
  const audible = blocks.filter((b) => lufsOf(b) > -70);
  const gate = lufsOf(mean(audible)) - 10;
  return lufsOf(mean(audible.filter((b) => lufsOf(b) > gate)));
}

function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j |= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    for (let k = 0; k < len / 2; k++) {
      const angle = (-2 * Math.PI * k) / len;
      const wr = Math.cos(angle);
      const wi = Math.sin(angle);
      for (let p = k; p < n; p += len) {
        const q = p + len / 2;
        const tr = re[q] * wr - im[q] * wi;
        const ti = re[q] * wi + im[q] * wr;
        re[q] = re[p] - tr;
        im[q] = im[p] - ti;
        re[p] += tr;
        im[p] += ti;
      }
    }
  }
}

/** Energy in 2-6 kHz against the whole spectrum, over Hann frames. */
function harshness(channels: Float32Array[], rate: number) {
  const n = 4096;
  const hann = Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
  let norm = 0;
  for (const w of hann) norm += w * w;
  const low = Math.ceil((2000 * n) / rate);
  const high = Math.floor((6000 * n) / rate);
  let band = 0;
  let total = 0;
  let loudest = 0;
  let frames = 0;
  for (const data of channels) {
    for (let start = 0; start + n <= data.length; start += n / 2) {
      const re = new Float64Array(n);
      const im = new Float64Array(n);
      for (let i = 0; i < n; i++) re[i] = data[start + i] * hann[i];
      fft(re, im);
      let inBand = 0;
      for (let k = 1; k <= n / 2; k++) {
        const e = (re[k] ** 2 + im[k] ** 2) * (k === n / 2 ? 1 : 2);
        total += e;
        if (k >= low && k <= high) inBand += e;
      }
      band += inBand;
      loudest = Math.max(loudest, inBand / (n * norm));
      frames++;
    }
  }
  return {
    harsh: round(power(band / (frames * n * norm))),
    harshShare: round(total ? band / total : 0, 3),
    harshMax: round(power(loudest)),
  };
}

function truePeakOf(data: Float32Array, peak: number) {
  const taps = 16;
  const kernels = [0.25, 0.5, 0.75].map((frac) =>
    Array.from({ length: taps }, (_, k) => {
      const x = k - taps / 2 + 1 - frac;
      return (Math.sin(Math.PI * x) / (Math.PI * x)) * (0.5 + 0.5 * Math.cos((2 * Math.PI * x) / taps));
    }),
  );
  let max = peak;
  for (let i = taps / 2; i < data.length - taps / 2; i++) {
    // only neighbourhoods that could beat the sample peak
    if (Math.abs(data[i]) < peak * 0.5) continue;
    for (const kernel of kernels) {
      let v = 0;
      for (let k = 0; k < taps; k++) v += data[i + k - taps / 2 + 1] * kernel[k];
      max = Math.max(max, Math.abs(v));
    }
  }
  return max;
}

/** Autocorrelation of the 50 ms loudness envelope at lags of 0.6 to 45 s (a third of the file at most). */
function periodicity(squares: Float64Array, rate: number) {
  const hop = 0.05;
  const env = windows(squares, Math.round(rate * hop), Math.round(rate * hop)).map((v) => Math.max(-70, power(v)));
  // against its own average over four seconds: a gust that swells and sinks is no repeat
  const sums = [0];
  for (const v of env) sums.push(sums[sums.length - 1] + v);
  const x = env.map((v, i) => {
    const from = Math.max(0, i - 40);
    const to = Math.min(env.length, i + 41);
    return v - (sums[to] - sums[from]) / (to - from);
  });
  const zero = x.reduce((s, v) => s + v * v, 0) / x.length;
  const r = (k: number) => {
    let sum = 0;
    for (let i = k; i < x.length; i++) sum += x[i] * x[i - k];
    return zero ? sum / (x.length - k) / zero : 0;
  };
  const max = Math.min(900, Math.floor(x.length / 3));
  const all = Array.from({ length: max + 2 }, (_, k) => (k < 11 ? 0 : r(k)));
  let best = 0;
  let lag = 0;
  // only peaks: any slow decay correlates with itself at the shortest lag
  for (let k = 12; k <= max; k++) {
    if (all[k] > best && all[k] >= all[k - 1] && all[k] >= all[k + 1]) {
      best = all[k];
      lag = k * hop;
    }
  }
  return { periodic: round(best, 2), period: round(lag, 2) };
}

function widthOf([left, right]: Float32Array[]) {
  let mid = 0;
  let side = 0;
  for (let i = 0; i < left.length; i++) {
    mid += (left[i] + right[i]) ** 2;
    side += (left[i] - right[i]) ** 2;
  }
  return mid && side ? round(power(side / mid)) : -999;
}

function restOf(blocks: number[]) {
  const levels = blocks.map(lufsOf);
  const quiet = levels.toSorted((x, y) => x - y)[Math.floor(levels.length / 10)];
  return round(levels.filter((v) => v < quiet + 2).length / levels.length, 2);
}

export function analyse(channels: Float32Array[], rate: number, skip: number): Metrics {
  let peak = 0;
  let truePeak = 0;
  let clipped = 0;
  let step = 0;
  let head = 0;
  let tail = 0;
  let dc = 0;
  const edge = Math.round(rate * 0.005);
  for (const data of channels) {
    let own = 0;
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      const v = Math.abs(data[i]);
      sum += data[i];
      if (v > own) own = v;
      if (v >= 0.999) clipped++;
      if (i) step = Math.max(step, Math.abs(data[i] - data[i - 1]));
      if (i < edge) head = Math.max(head, v);
      if (i >= data.length - edge) tail = Math.max(tail, v);
    }
    peak = Math.max(peak, own);
    truePeak = Math.max(truePeak, truePeakOf(data, own));
    dc = Math.max(dc, Math.abs(sum / data.length));
  }
  const body = channels.map((c) => c.subarray(Math.round(skip * rate)));
  const squares = weighted(body);
  const blocks = windows(squares, rate * 0.4, rate * 0.1);
  const short = windows(squares, rate * 3, rate * 0.5)
    .map(lufsOf)
    .filter((v) => v > -70)
    .sort((x, y) => x - y);
  const pct = (p: number) => short[Math.min(short.length - 1, Math.floor(p * short.length))] ?? -999;
  return {
    peak: round(db(peak)),
    truePeak: round(db(truePeak)),
    clipped,
    lufs: round(integrated(blocks)),
    momentary: round(lufsOf(Math.max(...blocks))),
    shortTerm: round(pct(1)),
    range: round(pct(0.95) - pct(0.1)),
    dc: round(dc, 6),
    ...harshness(body, rate),
    head: round(head, 5),
    tail: round(tail, 5),
    step: round(step, 4),
    ...periodicity(squares, rate),
    width: widthOf(body),
    rest: restOf(blocks),
  };
}
