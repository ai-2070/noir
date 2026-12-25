/**
 * What the detective walks on, for the sound of his steps. A set may say it itself
 * (`floor` in SetDef); otherwise it is looked up here by set, variant and place.
 * Coordinates are those of the set files; only the large zones matter, since a step
 * that sounds of parquet a hand's breadth on to the rug offends nobody.
 * OWNER: the audio lane.
 */
import type { Floor, SetDef, SetId } from "../core/types";

type Ground = Floor | ((x: number, z: number) => Floor);

/** Within a box given by its middle and its size. */
const on = (x: number, z: number, cx: number, cz: number, w: number, d: number) =>
  Math.abs(x - cx) < w / 2 && Math.abs(z - cz) < d / 2;

/** The lawns before the Recoleta that one can walk over: middle and half axes. */
const LAWNS = [
  [-3, -5.2, 13, 5.8],
  [-46, -0.8, 8, 4.8],
  [20.5, 1.2, 7, 4.6],
].map((lawn) => lawn.map((v) => v * 0.75));
const recoleta =
  (paving: Floor) =>
  (x: number, z: number): Floor =>
    LAWNS.some(([cx, cz, rx, rz]) => Math.hypot((x - cx) / rx, (z - cz) / rz) < 0.95) ? "grass" : paving;

/** By set, or by "set:variant" where the variant is another room or another weather. */
const GROUND: Partial<Record<SetId | `${SetId}:${string}`, Ground>> = {
  shop: "parquet",
  square: "stone",
  "square:night": "wet",
  station: (x) => (x < -2.4 ? "tile" : "parquet"),
  bazaar: "stone",
  hotel: (x, z) =>
    x > -2.2 ? "tile" : on(x, z, -5.3, -2, 3.4, 2.4) || on(x, z, -11, -0.2, 6.4, 4.2) ? "carpet" : "parquet",
  "hotel:room": (x, z) => (on(x, z, 1.5, 0.6, 3.6, 2.6) ? "carpet" : "parquet"),
  villa: (x, z) => {
    if (x < -9.6) return on(x, z, -11.5, -2.4, 1.2, 6.6) ? "carpet" : "tile";
    if (x > 4) return "tile";
    return on(x, z, -4, -6.1, 5.4, 3.6) || on(x, z, -2.8, -1.6, 12.7, 1.6) ? "carpet" : "parquet";
  },
  tokyo: (x, z) => (x < -3.5 && z < -6.5 ? "tile" : "carpet"),
  "tokyo:tea": (x, z) => (x < -6.7 ? "wet" : on(x, z, 2.9, -3.1, 6, 6) ? "tatami" : "gravel"),
  court: "parquet",
  "court:hall": "tile",
  "court:hall2014": "tile",
  "court:kitchen": (x) => (x > -4.6 && x < 3.3 ? "tile" : "parquet"),
  prison: "tile",
  beerhall: "tile",
  office: (x, z) => (x < 3 ? "tile" : on(x, z, 8.6, -1.6, 4.6, 4.2) ? "carpet" : "parquet"),
  istanbul_street: "stone",
  cairo_street: "stone",
  buenos_street: recoleta("stone"),
  "buenos_street:evening": recoleta("wet"),
  tokyo_street: "wet",
  pecs_centre: "stone",
  "pecs_centre:advent": "snow",
  uranvaros: "stone",
};

export function floorAt(def: Pick<SetDef, "floor" | "tread">, set: SetId, variant: string, x: number, z: number) {
  const own = def.floor ?? GROUND[`${set}:${variant}`] ?? GROUND[set] ?? "stone";
  const floor = typeof own === "function" ? own(x, z) : own;
  // what is thrown up under his feet is also heard there
  const tread = typeof def.tread === "function" ? def.tread(x, z) : def.tread;
  if (tread === "snow") return "snow";
  if (tread === "wet" && floor === "stone") return "wet";
  return floor;
}
