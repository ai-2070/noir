/** Set registry and cache. A set is built once per variant, and once more for the other look. */
import type { SetBuilder, SetDef, SetId } from "../core/types";
import { currentLook, makeFor } from "../engine/look";
import { buildShop } from "./shop";
import { buildSquare } from "./square";
import { buildStation } from "./station";
import { buildBazaar } from "./bazaar";
import { buildHotel } from "./hotel";
import { buildVilla } from "./villa";
import { buildTokyo } from "./tokyo";
import { buildCourt } from "./court";
import { buildPrison } from "./prison";
import { buildBeerhall } from "./beerhall";
import { buildOffice } from "./office";
import { buildIstanbulStreet } from "./istanbul-street";
import { buildCairoStreet } from "./cairo-street";
import { buildBuenosStreet } from "./buenos-street";
import { buildTokyoStreet } from "./tokyo-street";
import { buildPecsCentre } from "./pecs-centre";
import { buildUranvaros } from "./uranvaros";

export const SETS: Record<SetId, SetBuilder> = {
  shop: buildShop,
  square: buildSquare,
  station: buildStation,
  bazaar: buildBazaar,
  hotel: buildHotel,
  villa: buildVilla,
  tokyo: buildTokyo,
  court: buildCourt,
  prison: buildPrison,
  beerhall: buildBeerhall,
  office: buildOffice,
  istanbul_street: buildIstanbulStreet,
  cairo_street: buildCairoStreet,
  buenos_street: buildBuenosStreet,
  tokyo_street: buildTokyoStreet,
  pecs_centre: buildPecsCentre,
  uranvaros: buildUranvaros,
};

const cache = new Map<string, SetDef>();
export function getSet(id: SetId, variant = "", look = currentLook()): SetDef {
  const key = `${look}:${id}:${variant}`;
  let def = cache.get(key);
  if (!def) {
    def = makeFor(look, () => SETS[id](variant));
    cache.set(key, def);
  }
  return def;
}
