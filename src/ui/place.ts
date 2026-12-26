/**
 * Where the E prompt goes. It must not sit on the detective or on what he is
 * looking at, so it tries the four sides of them and takes the clearest spot
 * close by. Screen pixels in, screen pixels out; no DOM.
 */
import type { Box } from "./veil";

export type Side = "above" | "below" | "left" | "right";

export interface Scene {
  /** The prompt box. */
  size: { w: number; h: number };
  /** The air between the box and what it points at; the pointer lives in it. */
  gap: number;
  /** What the prompt is about. */
  target: Box;
  player: Box;
  /** Other people: better not covered. */
  others: readonly Box[];
  /** Interface already on screen. */
  cards: readonly Box[];
  view: { w: number; h: number };
}

export interface Placement {
  left: number;
  top: number;
  side: Side;
  /** Where along the box's edge the pointer sits, facing the target. */
  tail: number;
  key: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The share of `a` that lies under `b`. */
export function covered(a: Box, b: Box) {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return w > 0 && h > 0 ? (w * h) / ((a.right - a.left) * (a.bottom - a.top)) : 0;
}

const union = (a: Box, b: Box): Box => ({
  left: Math.min(a.left, b.left),
  top: Math.min(a.top, b.top),
  right: Math.max(a.right, b.right),
  bottom: Math.max(a.bottom, b.bottom),
});

/** Over the head reads best; under the feet is where the eye looks last. */
const TASTE: Record<Side, number> = { above: 0, right: 0.6, left: 0.6, below: 1.5 };
/** A new spot has to be this much better, or the box would hop as he shifts about. */
const STICK = 6;

/** `previous` is the `key` of the last placement of the same prompt. */
export function placePrompt(s: Scene, previous?: string): Placement {
  const { w, h } = s.size;
  const { target: t, gap, view } = s;
  const cx = (t.left + t.right) / 2;
  const cy = (t.top + t.bottom) / 2;
  const edge = gap;
  let best: (Placement & { score: number }) | null = null;
  let kept: (Placement & { score: number }) | null = null;

  const consider = (side: Side, key: string, left: number, top: number) => {
    left = clamp(left, edge, Math.max(edge, view.w - w - edge));
    top = clamp(top, edge, Math.max(edge, view.h - h - edge));
    const box = { left, top, right: left + w, bottom: top + h };
    // how far the box ended up from what it names, in box heights
    const dx = Math.max(0, t.left - box.right, box.left - t.right);
    const dy = Math.max(0, t.top - box.bottom, box.top - t.bottom);
    let score = TASTE[side] + (Math.hypot(dx, dy) / h) * 2;
    score += covered(box, s.player) * 120 + covered(box, t) * 100;
    for (const c of s.cards) score += covered(box, c) * 80;
    for (const o of s.others) score += covered(box, o) * 25;
    const along = side === "above" || side === "below" ? clamp(cx - left, gap, w - gap) : clamp(cy - top, gap, h - gap);
    const found = { left, top, side, tail: along, key, score };
    if (!best || score < best.score) best = found;
    if (key === previous) kept = found;
  };

  for (const [name, box] of [
    ["target", t],
    ["both", union(t, s.player)],
  ] as const) {
    consider("above", `above-${name}`, cx - w / 2, box.top - gap - h);
    consider("below", `below-${name}`, cx - w / 2, box.bottom + gap);
    consider("right", `right-${name}`, box.right + gap, cy - h / 2);
    consider("left", `left-${name}`, box.left - gap - w, cy - h / 2);
  }
  // slid along the top, for when a neighbour stands in the middle
  consider("above", "above-start", cx - gap * 2, t.top - gap - h);
  consider("above", "above-end", cx - w + gap * 2, t.top - gap - h);

  const b = best!;
  const k = kept as (Placement & { score: number }) | null;
  const { score: _, ...placement } = k && k.score <= b.score + STICK ? k : b;
  return placement;
}
