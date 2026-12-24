/**
 * Which hotspot the E key, or the mouse, would act on. Shared by the engine and
 * the tests.
 */
import type { ActorPlacement, Hotspot, Spot } from "./types";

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

type V3 = readonly [number, number, number];

/** A clickable capsule around a person or a thing. */
export interface Target {
  id: string;
  a: V3;
  b: V3;
  radius: number;
  /** Where the hover label hangs. */
  label: V3;
  /** Set on an upright person: where their feet are. */
  feet?: V3;
}

/** A person who has no hotspot of their own belongs to one this close: the table they are sat at. */
const COMPANY = 2;
/** Hotspots that are done up the stepladder, so the ladder itself is them too. */
const UP_THE_LADDER = ["ladder_foot", "shelf_top"];

function person(id: string, spot: Spot, pose: ActorPlacement["pose"]): Target {
  const { x, y, z } = spot.pos;
  const top = pose === "sit" || pose === "desk" ? 2.6 : 3.1;
  return { id, a: [x, 0.3, z], b: [x, top, z], radius: 0.75, label: [x, top + 0.6, z], feet: [x, y, z] };
}

/**
 * What can be clicked for each hotspot: a whole person if one stands there, else
 * the thing. A hotspot may have more than one target: whoever sits behind the
 * table it is on, or the ladder beside the spot one climbs it from.
 */
export function clickTargets(
  hotspots: readonly Hotspot[],
  spots: Record<string, Spot>,
  actors: readonly ActorPlacement[],
): Target[] {
  const out: Target[] = [];
  const open = hotspots.filter((h) => spots[h.at]);
  for (const h of open) {
    const spot = spots[h.at]!;
    const { x, y, z } = spot.pos;
    const who = actors.find((a) => a.at === h.at);
    if (who?.pose === "lie") {
      // the body stretches from the feet (+1.5) to the head (-1.7) along its facing
      const sin = Math.sin(spot.face);
      const cos = Math.cos(spot.face);
      const along = (t: number): V3 => [x + sin * t, y + 0.3, z + cos * t];
      out.push({ id: h.id, a: along(1.3), b: along(-1.5), radius: 0.8, label: [x, y + 1.2, z] });
    } else if (who) {
      out.push(person(h.id, spot, who.pose));
    } else {
      // things on walls (doors, windows) are tall: reach down from the marker
      const low = y > 1.2 ? y - 1.1 : y;
      const high = y > 1.2 ? y + 0.4 : y;
      out.push({ id: h.id, a: [x, low, z], b: [x, high, z], radius: 1.05, label: [x, y, z] });
    }
    const ladder = spots.ladder;
    if (ladder && UP_THE_LADDER.includes(h.at) && !open.some((o) => o.at === "ladder")) {
      const p = ladder.pos;
      out.push({ id: h.id, a: [p.x, 0.3, p.z], b: [p.x, 3.2, p.z], radius: 0.9, label: [p.x, 3.6, p.z] });
    }
  }
  for (const a of actors) {
    const at = spots[a.at];
    if (!at || a.pose === "lie" || a.pose === "climb" || open.some((h) => h.at === a.at)) continue;
    let near: Hotspot | undefined;
    let best = COMPANY;
    for (const h of open) {
      const p = spots[h.at]!.pos;
      const d = Math.hypot(p.x - at.pos.x, p.z - at.pos.z);
      if (d <= best) [near, best] = [h, d];
    }
    if (near) out.push(person(near.id, at, a.pose));
  }
  return out;
}

/** Distance between the ray (o + s·d, s ≥ 0, |d| = 1) and the segment a–b. */
function rayToSegment(o: V3, d: V3, a: V3, b: V3) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
  const w = [a[0] - o[0], a[1] - o[1], a[2] - o[2]] as const;
  const dot = (p: V3, q: V3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const uu = dot(u, u);
  const ud = dot(u, d);
  const denom = uu - ud * ud;
  // closest point on the segment's line to the ray's line, clamped to the segment
  let t = denom > 1e-9 ? (ud * dot(w, d) - dot(w, u)) / denom : 0;
  t = Math.min(1, Math.max(0, t));
  const p: V3 = [w[0] + u[0] * t, w[1] + u[1] * t, w[2] + u[2] * t];
  const s = Math.max(0, dot(p, d));
  return Math.hypot(p[0] - d[0] * s, p[1] - d[1] * s, p[2] - d[2] * s);
}

/** The target the pointer ray hits most squarely, if any. */
export function pickTarget(targets: readonly Target[], origin: V3, dir: V3): Target | null {
  let best: Target | null = null;
  let bestScore = 1;
  for (const t of targets) {
    const score = rayToSegment(origin, dir, t.a, t.b) / t.radius;
    if (score < bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}
