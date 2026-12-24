/** Held-key state and mouse orders, polled from the frame loop. */
export const held = new Set<string>();

export function axis() {
  let x = 0;
  let z = 0;
  if (held.has("KeyA") || held.has("ArrowLeft")) x -= 1;
  if (held.has("KeyD") || held.has("ArrowRight")) x += 1;
  if (held.has("KeyW") || held.has("ArrowUp")) z -= 1;
  if (held.has("KeyS") || held.has("ArrowDown")) z += 1;
  return { x, z, run: held.has("ShiftLeft") || held.has("ShiftRight") };
}

/** What a click asked for: somewhere to walk, or a thing to walk up to and use. */
export type Order = ({ hotspot: string } | { x: number; z: number }) & { run: boolean };

export const mouse = {
  /** Waiting for the player to pick up. */
  order: null as Order | null,
  /** Where the player is headed on a click, for the floor marker. */
  heading: null as { x: number; z: number } | null,
};
