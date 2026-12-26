/**
 * The author's way round: every place of the game, with the people and things that
 * are there when the story first arrives. Pure; the menu is Explore.tsx.
 */
import { activeHotspots } from "../core/conditions";
import { createGameStore, type GameState } from "../core/store";
import type { Chapter, ChapterId, SetId } from "../core/types";

export interface Place {
  name: string;
  /** When it is, to tell two versions of a place apart. */
  when: string;
  chapter: ChapterId;
  set: SetId;
  variant?: string;
}

export const PLACES: { group: string; places: Place[] }[] = [
  {
    group: "Pécs, 2006",
    places: [
      { name: "A bolt", when: "április, hajnal", chapter: "ch01", set: "shop", variant: "2006" },
      { name: "Széchenyi tér", when: "április", chapter: "ch02", set: "pecs_centre" },
      { name: "Kapitányság", when: "április", chapter: "ch02", set: "station" },
      { name: "Bíróság, előtér", when: "ősz", chapter: "ch07", set: "court", variant: "hall" },
      { name: "Tárgyalóterem", when: "ősz", chapter: "ch07", set: "court", variant: "2006" },
      { name: "Kapitányság, ünneplés", when: "ősz", chapter: "ch07", set: "station", variant: "party" },
      { name: "A konyha", when: "ősz, éjjel", chapter: "ch07", set: "court", variant: "kitchen" },
    ],
  },
  {
    group: "Úton, 2006",
    places: [
      { name: "Isztambul, Eminönü", when: "május", chapter: "ch03", set: "istanbul_street" },
      { name: "Isztambul, bazár", when: "május", chapter: "ch03", set: "bazaar" },
      { name: "Kairó, Alfi Bej utca", when: "június", chapter: "ch04", set: "cairo_street" },
      { name: "Kairó, Hotel Windsor", when: "június", chapter: "ch04", set: "hotel" },
      { name: "Kairó, 21-es szoba", when: "június", chapter: "ch04", set: "hotel", variant: "room" },
      { name: "Buenos Aires, Recoleta", when: "július", chapter: "ch05", set: "buenos_street" },
      { name: "Buenos Aires, Aldana háza", when: "július", chapter: "ch05", set: "villa" },
      { name: "Buenos Aires, este", when: "július", chapter: "ch05", set: "buenos_street", variant: "evening" },
      { name: "Tokió, Sibuja", when: "augusztus", chapter: "ch06", set: "tokyo_street" },
      { name: "Tokió, Ito irodája", when: "augusztus", chapter: "ch06", set: "tokyo" },
      { name: "Tokió, teaház", when: "augusztus", chapter: "ch06", set: "tokyo", variant: "tea" },
    ],
  },
  {
    group: "Pécs, 2014",
    places: [
      { name: "Ügyvédi iroda", when: "február", chapter: "ch08", set: "office" },
      { name: "Börtön, beszélő", when: "február", chapter: "ch08", set: "prison" },
      { name: "Jókai tér", when: "február", chapter: "ch09", set: "square" },
      { name: "Uránváros", when: "február", chapter: "ch09", set: "uranvaros" },
      { name: "Söröző", when: "február", chapter: "ch09", set: "beerhall" },
      { name: "A bolt, éjjel", when: "február", chapter: "ch10", set: "shop", variant: "2014-bare" },
      { name: "Jókai tér, éjjel", when: "február", chapter: "ch10", set: "square", variant: "night" },
      { name: "Tárgyalóterem", when: "ősz", chapter: "ch11", set: "court", variant: "2014" },
      { name: "Ügyvédi iroda", when: "advent", chapter: "ch12", set: "office", variant: "koda" },
      { name: "Széchenyi tér", when: "advent", chapter: "ch12", set: "pecs_centre", variant: "advent" },
    ],
  },
];

export const VIEW_NAMES: Record<string, string> = {
  arrival: "Látkép",
  clock: "Toronyóra",
  tower: "Torony",
  corner: "Sarok",
  elephant: "Elefánt",
  ladder_top: "A létráról",
};

export type Snapshot = Pick<
  GameState,
  "chapter" | "set" | "variant" | "spawn" | "flags" | "evidence" | "anomalies" | "stamps" | "solved" | "used"
>;

/**
 * Plays the chapter by itself, unseen, until the story stands in `place` with
 * nothing more to say, and returns how things are then. Null if it never gets there.
 */
export function arriveAt(
  place: Place,
  chapter: (id: ChapterId) => Chapter,
  spotsOf: (set: SetId, variant: string) => Record<string, unknown>,
): Snapshot | null {
  const game = createGameStore({ chapter });
  game.getState().jump(place.chapter);
  const seen = new Map<string, number>();
  const least = <T extends object>(items: T[], key: (t: T) => string) => {
    let best = items[0]!;
    for (const i of items) if ((seen.get(key(i)) ?? 0) < (seen.get(key(best)) ?? 0)) best = i;
    seen.set(key(best), (seen.get(key(best)) ?? 0) + 1);
    return best;
  };
  for (let i = 0; i < 6000; i++) {
    const s = game.getState();
    if (s.chapter !== place.chapter || s.phase !== "play") return null;
    const there = s.set === place.set && s.variant === (place.variant ?? "");
    if (s.card) s.dismissCard();
    else if (s.dialogue) s.advance();
    else if (there && !s.choice && !s.puzzle) {
      const { chapter, set, variant, spawn, flags, evidence, anomalies, stamps, solved, used } = s;
      return { chapter, set, variant, spawn, flags, evidence, anomalies, stamps, solved, used };
    } else if (s.choice) {
      const { options } = s.choice;
      s.choose(options.indexOf(least(options, (o) => `choice:${o.label}`)));
    } else if (s.puzzle) s.solve(s.puzzle);
    else {
      const spots = spotsOf(s.set, s.variant);
      const open = activeHotspots(chapter(s.chapter), s.set, s).filter((h) => h.at in spots);
      if (!open.length) return null;
      s.interact(least(open, (h) => h.id).id);
    }
  }
  return null;
}

/** Off in the game as it is given away: only with one of these at the end of the address. */
export const exploring = () => /^#(explore|dev)\b/.test(globalThis.location?.hash ?? "");
