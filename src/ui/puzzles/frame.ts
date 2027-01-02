/** What every puzzle gets from the host, and the few hooks they share. */
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useGame } from "../../core/game";
import { isAnime } from "../../engine/look";

export interface Message {
  tone: "fail" | "ok" | "info";
  text: string;
}

/** Return true when the key was used; the host then keeps it from everyone else. */
export type KeyHandler = (e: KeyboardEvent, focused: HTMLElement | null) => boolean;

export interface Frame {
  id: string;
  /** One puzzle art pixel in CSS px (the CSS twin is --u). */
  u: number;
  /** Letters are being typed, so single-letter shortcuts are off. */
  typing: boolean;
  /** Set while the solved flourish plays. */
  solved: boolean;
  /** The player asked for the answer: the puzzle shows it and only lets him go on. */
  given: boolean;
  say: (m: Message | null) => void;
  /** Buzzer, shake and the fail line. */
  fail: (text: string) => void;
  /** Flourish, then store.solve. */
  win: () => void;
  register: (handler: KeyHandler) => () => void;
  /** Footer node where a puzzle portals its buttons. */
  actions: HTMLElement | null;
}

export const FrameContext = createContext<Frame | null>(null);

export function useFrame(): Frame {
  const frame = useContext(FrameContext);
  if (!frame) throw new Error("puzzle rendered outside PuzzleHost");
  return frame;
}

export function useKeys(handler: KeyHandler) {
  const { register } = useFrame();
  const ref = useRef(handler);
  useLayoutEffect(() => {
    ref.current = handler;
  });
  useEffect(() => register((e, f) => ref.current(e, f)), [register]);
}

/**
 * The puzzle grid follows the game's art pixel, but never grows past what the
 * window can hold (the player may zoom the scene to 8×). Mirrors --u in CSS.
 */
export function unit() {
  // no art pixel to follow in the anime look: as large as the window holds (anime.css)
  if (isAnime()) return Math.min(window.innerWidth / 440, window.innerHeight / 250);
  const px = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--px")) || 2;
  return Math.min(px, window.innerWidth / 420, window.innerHeight / 240);
}

export function useUnit() {
  const scale = useGame((s) => s.activeScale);
  const [u, setU] = useState(unit);
  useEffect(() => {
    const read = () => setU(unit());
    // the renderer writes --px in its frame loop, a tick after activeScale
    const raf = requestAnimationFrame(read);
    window.addEventListener("resize", read);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", read);
    };
  }, [scale]);
  return u;
}

export const ARROWS: Record<string, readonly [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

const FOCUSABLE = 'button:not([disabled]), input, [tabindex="0"]';

export function focusables(root: HTMLElement) {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
}

/** Move focus to the nearest control in the direction of an arrow key. */
export function moveFocus(root: HTMLElement, dx: number, dy: number) {
  const all = focusables(root);
  const from = document.activeElement as HTMLElement | null;
  if (!from || !all.includes(from)) {
    (root.querySelector<HTMLElement>("[data-autofocus]") ?? all[0])?.focus();
    return;
  }
  const a = from.getBoundingClientRect();
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const el of all) {
    if (el === from) continue;
    const b = el.getBoundingClientRect();
    const cx = b.left + b.width / 2 - (a.left + a.width / 2);
    const cy = b.top + b.height / 2 - (a.top + a.height / 2);
    const along = cx * dx + cy * dy;
    if (along <= 1) continue;
    // gap between the two boxes on the other axis: overlapping boxes are "in line"
    const gap = dx ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right);
    const score = along + gap * 4 + Math.abs(dx ? cy : cx) * 0.2;
    if (score < bestScore) {
      best = el;
      bestScore = score;
    }
  }
  best?.focus();
  best?.scrollIntoView({ block: "nearest" });
}
