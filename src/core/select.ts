/** Which hotspot the E key would act on. Shared by the engine and the tests. */
import type { Hotspot, Spot } from "./types";

/** The nearest hotspot within reach, biased toward what the player is facing. */
export function nearestHotspot(
  hotspots: readonly Hotspot[],
  spots: Record<string, Spot>,
  x: number,
  z: number,
  yaw: number,
): string | null {
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  let best: string | null = null;
  let bestScore = Infinity;
  for (const h of hotspots) {
    const spot = spots[h.at];
    if (!spot) continue;
    const dx = spot.pos.x - x;
    const dz = spot.pos.z - z;
    const d = Math.hypot(dx, dz);
    if (d > spot.reach) continue;
    const score = d - (0.9 * (dx * fx + dz * fz)) / Math.max(d, 0.001);
    if (score < bestScore) {
      bestScore = score;
      best = h.id;
    }
  }
  return best;
}
