/**
 * The two cards in the top corners (the case panel and "what now?") must not
 * hide the thing the player is looking for: they turn faint while it is under
 * them, and an arrow pinned to the edge stays clear of them.
 */

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const cards = () => [...document.querySelectorAll<HTMLElement>(".hud-card, .whatnow")];

const meets = (a: Box, b: Box) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/** A small box round a point, so that something just at the edge of a card counts too. */
export const around = (x: number, y: number, r = 16): Box => ({ left: x - r, top: y - r, right: x + r, bottom: y + r });

/** Fade every card that has one of `boxes` under it. Each caller keeps its own say (`by`). */
export function veil(by: "mark" | "arrow", boxes: readonly Box[]) {
  for (const el of cards()) {
    const r = el.getBoundingClientRect();
    el.classList.toggle(
      `veil-${by}`,
      boxes.some((b) => meets(r, b)),
    );
  }
}

/** The bottom edge of the card that `box` runs into, or null if it is clear of both. */
export function cardUnder(box: Box) {
  for (const el of cards()) {
    const r = el.getBoundingClientRect();
    if (meets(r, box)) return r.bottom;
  }
  return null;
}
