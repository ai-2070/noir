/** Drawn lines: the speed and focus lines of the cut-ins, made once from a fixed seed. */

/** Park–Miller; the same lines every time, or the picture would flicker between renders. */
function dice(seed: number) {
  let a = seed;
  return () => (a = (a * 48271) % 2147483647) / 2147483647;
}

/** Long thin wedges flying across a `w` × `h` box, thick in the middle and sharp at both ends. */
export function speedLines(w: number, h: number, count: number, seed: number) {
  const r = dice(seed);
  let d = "";
  for (let i = 0; i < count; i++) {
    // crowded toward the two edges, so the middle stays clear for what is shown there
    const side = r() < 0.5 ? r() ** 2.2 : 1 - r() ** 2.2;
    const y = Math.round(side * h);
    const length = w * (0.25 + r() * 0.6);
    const x = Math.round(r() * (w - length * 0.5) - length * 0.25);
    const thick = (1 + r() ** 3 * 9) * (0.4 + Math.abs(side - 0.5) * 1.4);
    d += `M${x} ${y}l${Math.round(length * 0.35)}-${thick.toFixed(1)} ${Math.round(length * 0.65)} ${thick.toFixed(1)}z`;
  }
  return d;
}

/** Wedges that point at the middle of a `w` × `h` box and stop short of it. */
export function focusLines(w: number, h: number, count: number, seed: number, clear = 0.45) {
  const r = dice(seed);
  const reach = Math.hypot(w, h) / 2;
  let d = "";
  for (let i = 0; i < count; i++) {
    const a = ((i + r() * 0.9) / count) * Math.PI * 2;
    const wide = (0.25 + r() ** 2 * 1.5) / count;
    // the clear space is an oval of the box's own shape
    const stop = clear * (1 + r() * 0.55);
    const tip = [w / 2 + (Math.cos(a) * w * stop) / 2, h / 2 + (Math.sin(a) * h * stop) / 2];
    const far = (b: number) => `${Math.round(w / 2 + Math.cos(b) * reach)} ${Math.round(h / 2 + Math.sin(b) * reach)}`;
    d += `M${tip.map(Math.round).join(" ")}L${far(a - wide)}L${far(a + wide)}z`;
  }
  return d;
}
