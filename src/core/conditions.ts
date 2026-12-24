import type { ActorPlacement, Chapter, Cond, Hotspot, Objective } from "./types";

export interface Facts {
  flags: readonly string[];
  evidence: readonly string[];
  anomalies: readonly string[];
  solved: readonly string[];
  used: readonly string[];
}

export function test(c: Cond | undefined, f: Facts): boolean {
  if (!c) return true;
  if ("flag" in c) return f.flags.includes(c.flag);
  if ("ev" in c) return f.evidence.includes(c.ev);
  if ("an" in c) return f.anomalies.includes(c.an);
  if ("solved" in c) return f.solved.includes(c.solved);
  if ("all" in c) return c.all.every((x) => test(x, f));
  if ("any" in c) return c.any.some((x) => test(x, f));
  return !test(c.not, f);
}

export function activeHotspots(ch: Chapter, set: string, f: Facts): Hotspot[] {
  return ch.hotspots.filter((h) => h.set === set && test(h.when, f) && !(h.once && f.used.includes(h.id)));
}

export function activeActors(ch: Chapter, set: string, f: Facts): ActorPlacement[] {
  return ch.actors.filter((a) => a.set === set && test(a.when, f));
}

export function openObjectives(ch: Chapter, f: Facts): Objective[] {
  return ch.objectives.filter((o) => test(o.when, f) && !test(o.done, f));
}
