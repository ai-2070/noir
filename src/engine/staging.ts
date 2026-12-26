/**
 * Where the camera looks while a line is up. It leaves its usual place only as
 * far as it must, so that whoever is speaking, and what is being looked at, is
 * clear of the text box and of the case card. No three.js here: ground points
 * in, a ground point out.
 */
export interface Ground {
  x: number;
  z: number;
}

/** Someone or something that should be seen, tallest part included. */
export interface Subject extends Ground {
  /** Art pixels from the ground to the top of it, as the play camera sees it. */
  tall: number;
}

/** What the interface leaves free, in art pixels from the middle of the picture (y down). */
export interface Free {
  left: number;
  right: number;
  top: number;
  /** The upper edge of the text box. */
  bottom: number;
  /** The case card: it covers everything left of `right` and above `bottom`. */
  card: { right: number; bottom: number };
}

/** Art pixels per world unit across the screen, and down it (the play camera's pitch is 56°). */
export const ACROSS = 16;
export const DOWN = 16 * Math.sin((56 * Math.PI) / 180);
/** A standing adult at that pitch, and half the width of one. */
export const TALL = 30;
/** The same two measures from another height: ground gets flatter as people get taller. */
export const fromPitch = (radians: number) => ({
  down: ACROSS * Math.sin(radians),
  taller: Math.cos(radians) / Math.cos((56 * Math.PI) / 180),
});
const HALF = 13;
const AIR = 5;

const clamp = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));

/** How the picture is taken: art pixels per unit down the ground, height against 56°, and how close the eye is. */
export interface Lens {
  down: number;
  taller: number;
  zoom: number;
}
const ROOM: Lens = { down: DOWN, taller: 1, zoom: 1 };

/** `subjects` run from the least to the most important: a later one overrules an earlier one. */
export function stage(rest: Ground, subjects: readonly Subject[], free: Free, lens = ROOM): Ground {
  const across = ACROSS * lens.zoom;
  const down = lens.down * lens.zoom;
  const half = HALF * lens.zoom;
  let { x, z } = rest;
  for (const s of subjects) {
    const tall = s.tall * lens.taller * lens.zoom;
    x = clamp(x, s.x - (free.right - half) / across, s.x - (free.left + half) / across);
    z = clamp(z, s.z - (free.bottom - AIR) / down, s.z - (free.top + AIR + tall) / down);
    const right = (s.x - x) * across;
    const head = (s.z - z) * down - tall;
    if (right - half < free.card.right && head < free.card.bottom) {
      // out from behind the card by the shorter way: sideways, or down as far as the text allows
      const aside = free.card.right + half + AIR - right;
      const lower = free.card.bottom + AIR - head;
      const room = free.bottom - AIR - (head + tall);
      if (lower <= room && lower <= aside) z -= lower / down;
      else x -= aside / across;
    }
  }
  return { x, z };
}
