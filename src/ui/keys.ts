/**
 * One capture-phase keyboard router for the whole interface. Layers register
 * with a priority; the first that returns true consumes the key, so the game's
 * own shortcuts (and any layer underneath) never see it.
 */
import { useEffect, useLayoutEffect, useRef } from "react";
import { unlockAudio } from "../engine/audio";

/** True: the key is used up. "native": the browser may act on it, but nothing else in the game. */
type Handler = (e: KeyboardEvent) => boolean | "native";

export const LAYER = { curtain: 100, help: 90, journal: 80, recap: 70, screen: 50, story: 40, world: 10 };

const layers: { priority: number; handler: { current: Handler } }[] = [];

window.addEventListener(
  "keydown",
  (e) => {
    unlockAudio();
    // browser shortcuts stay with the browser; while typing, the game must not see them either
    if (e.ctrlKey || e.metaKey || e.altKey) {
      if (e.target instanceof HTMLTextAreaElement) e.stopImmediatePropagation();
      return;
    }
    for (const layer of layers) {
      const used = layer.handler.current(e);
      if (!used) continue;
      if (used !== "native") e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
  },
  true,
);

export function useKeys(priority: number, handler: Handler) {
  const ref = useRef(handler);
  useLayoutEffect(() => {
    ref.current = handler;
  });
  useEffect(() => {
    const layer = { priority, handler: ref };
    layers.push(layer);
    layers.sort((a, b) => b.priority - a.priority);
    return () => {
      layers.splice(layers.indexOf(layer), 1);
    };
  }, [priority]);
}

export const isConfirm = (e: KeyboardEvent) => ["KeyE", "Space", "Enter", "NumpadEnter"].includes(e.code);

/** -1 up, +1 down, 0 neither. */
export function vertical(e: KeyboardEvent) {
  if (e.code === "ArrowUp" || e.code === "KeyW") return -1;
  if (e.code === "ArrowDown" || e.code === "KeyS") return 1;
  return 0;
}

/** 0-based index for the number keys, or -1. */
export function digit(e: KeyboardEvent) {
  const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
  return m ? Number(m[1]) - 1 : -1;
}

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
