/**
 * Game state and the story runner. UI and engine talk only through this store.
 *
 * The runner keeps a queue of Steps. It runs them until one blocks (a line,
 * a choice, a puzzle or a title card); the matching action unblocks it.
 */
import { create } from "zustand";
import { activeHotspots, test, type Facts } from "./conditions";
import { readSave, type Progress, type SaveData } from "./save";
import {
  CHAPTER_IDS,
  type AnomalyId,
  type Chapter,
  type ChapterId,
  type CharacterId,
  type Choice,
  type Cond,
  type SetId,
  type SfxId,
  type StampId,
  type Step,
} from "./types";

export type { SaveData };

export interface Fx {
  pixel: boolean;
  outline: boolean;
  palette: boolean;
  dither: boolean;
}

export interface GameState extends Omit<SaveData, "v" | "queue" | "build" | "partial"> {
  partial: Record<string, number[]>;
  phase: "title" | "play" | "end";
  /** The save just loaded was damaged or unplayable, so the chapter began again. */
  recovered: boolean;
  /** The blocking step on screen, if any; `queue` is what follows it. */
  current: Step | null;
  queue: Step[];
  dialogue: { who?: CharacterId; name?: string; text: string; key: number } | null;
  choice: { prompt?: string; options: Choice[] } | null;
  puzzle: string | null;
  card: { title: string; sub?: string } | null;
  /** Bumped every time the player must be moved to `spawn`. */
  spawnSeq: number;
  nearby: string | null;
  toast: { text: string; key: number } | null;
  journalOpen: boolean;
  muted: boolean;
  fx: Fx;
  /** Screen pixels per art pixel. null = fit to window height. */
  pixelScale: number | null;
  activeScale: number;

  newGame: () => void;
  /** False when there is nothing to continue. Never destroys what it cannot read. */
  continueGame: () => boolean;
  /** The way out of any dead end: the current chapter from its beginning. */
  restartChapter: () => void;
  /** The save as text, for carrying it elsewhere. Null when there is none. */
  saveText: () => string | null;
  /** Replace the save with `text` and continue it. False, and nothing changes, if it is not a save. */
  loadText: (text: string) => boolean;
  toTitle: () => void;
  /** Dev and test aid: start a chapter with everything earlier chapters grant. */
  jump: (id: ChapterId) => void;
  advance: () => void;
  choose: (index: number) => void;
  solve: (id: string) => void;
  dismissCard: () => void;
  interact: (hotspotId: string) => void;
  revealHint: (puzzleId: string) => void;
  /** Remember one finished part of a puzzle still open, so closing the tab does not lose it. */
  keepPart: (puzzleId: string, part: number) => void;
  setNearby: (id: string | null) => void;
  toggleJournal: (open?: boolean) => void;
  toggleMute: () => void;
  toggleFx: (k: keyof Fx) => void;
  nudgeScale: (d: number) => void;
  setActiveScale: (s: number) => void;
}

export interface Slot {
  get: () => string | null;
  set: (v: string) => void;
}

export interface Deps {
  chapter: (id: ChapterId) => Chapter;
  storage?: Slot;
  /** Holds the state at the start of the chapter, in case the main save is lost. */
  backup?: Slot;
  /** Somewhere to set aside a save that is about to be replaced. */
  rescue?: (raw: string) => void;
  /** Fingerprint of the story, to notice a save from an older build. */
  build?: () => string;
  sfx?: (id: SfxId) => void;
  cue?: (name: string) => void;
  /** Toast text for the case file. */
  logged?: (name: string) => string;
}

/** True while something on screen is waiting for the player. */
export const isBusy = (s: Pick<GameState, "dialogue" | "choice" | "puzzle" | "card">) =>
  !!(s.dialogue || s.choice || s.puzzle || s.card);

const choiceBodies = new WeakMap<Chapter, Map<string, string[]>>();

/**
 * What a once-only answer is remembered by. Several people can be asked the same
 * question, so answers that share a label but do different things are numbered:
 * the first keeps the plain label, which older saves hold.
 */
export function choiceKey(ch: Chapter, c: Choice) {
  let labels = choiceBodies.get(ch);
  if (!labels) {
    labels = new Map();
    for (const s of walkSteps(chapterSteps(ch))) {
      if (typeof s !== "object" || !("choice" in s)) continue;
      for (const x of s.choice) {
        const bodies = labels.get(x.label) ?? [];
        labels.set(x.label, bodies);
        const body = JSON.stringify(x.steps);
        if (!bodies.includes(body)) bodies.push(body);
      }
    }
    choiceBodies.set(ch, labels);
  }
  const n = Math.max(0, labels.get(c.label)?.indexOf(JSON.stringify(c.steps)) ?? 0);
  return `choice:${ch.id}:${c.label}${n ? `#${n}` : ""}`;
}

/**
 * How any answer once given is remembered, so a menu can show it has been asked.
 * An answer that turns on what is known goes by that too: once it has something
 * new to say, it counts as not yet asked.
 */
export function askedKey(ch: Chapter, c: Choice, f: Facts) {
  const turns = c.steps.map((s) => (typeof s === "object" && "if" in s ? (test(s.if, f) ? "1" : "0") : "")).join("");
  return `${choiceKey(ch, c).replace(/^choice:/, "asked:")}${turns && `?${turns}`}`;
}

/** Every step reachable from a list, including nested branches and choices. */
export function* walkSteps(steps: Step[]): Generator<Step> {
  for (const s of steps) {
    yield s;
    if (typeof s !== "object") continue;
    if ("choice" in s) for (const c of s.choice) yield* walkSteps(c.steps);
    if ("if" in s) {
      yield* walkSteps(s.then);
      yield* walkSteps(s.else ?? []);
    }
  }
}

export function chapterSteps(ch: Chapter): Step[] {
  return [...ch.intro, ...ch.hotspots.flatMap((h) => h.steps), ...Object.values(ch.scripts).flat()];
}

const progress = (p: Progress): Progress => ({
  flags: p.flags,
  evidence: p.evidence,
  anomalies: p.anomalies,
  stamps: p.stamps,
  solved: p.solved,
  used: p.used,
  hints: p.hints,
});

/** Flags, evidence and the like that a chapter can hand out, as "kind:id". */
function grants(ch: Chapter) {
  const out = new Set<string>(Object.keys(ch.evidence).map((e) => `ev:${e}`));
  for (const s of walkSteps(chapterSteps(ch))) {
    if (typeof s === "string") continue;
    if ("flag" in s) out.add(`flag:${s.flag}`);
    else if ("ev" in s) out.add(`ev:${s.ev}`);
    else if ("an" in s) out.add(`an:${s.an}`);
    else if ("stamp" in s) out.add(`stamp:${s.stamp}`);
  }
  return out;
}

/** The evidence a chapter asks about, in conditions and interrogations. */
function asksFor(ch: Chapter) {
  const out = new Set<string>();
  const read = (c: Cond | undefined) => {
    if (!c) return;
    if ("ev" in c) out.add(c.ev);
    else if ("all" in c) c.all.forEach(read);
    else if ("any" in c) c.any.forEach(read);
    else if ("not" in c) read(c.not);
  };
  for (const s of walkSteps(chapterSteps(ch))) {
    if (typeof s === "string") continue;
    if ("if" in s) read(s.if);
    else if ("choice" in s) for (const c of s.choice) read(c.if);
  }
  for (const x of [...ch.hotspots, ...ch.actors]) read(x.when);
  for (const o of ch.objectives) {
    read(o.when);
    read(o.done);
  }
  for (const p of Object.values(ch.puzzles)) {
    if (p.kind === "present") for (const r of p.rounds) for (const e of r.evidence) out.add(e);
  }
  return out;
}

export function createGameStore(deps: Deps) {
  let seq = 0;
  return create<GameState>()((set, get) => {
    const fresh = () => ({
      chapter: "ch01" as ChapterId,
      set: "shop" as SetId,
      variant: "",
      spawn: "default",
      flags: [] as string[],
      evidence: [] as string[],
      anomalies: [] as AnomalyId[],
      stamps: [] as StampId[],
      solved: [] as string[],
      used: [] as string[],
      view: null as string | null,
      hints: {} as Record<string, number>,
      partial: {} as Record<string, number[]>,
      current: null as Step | null,
      queue: [] as Step[],
      dialogue: null,
      choice: null,
      puzzle: null,
      card: null,
      nearby: null,
      toast: null,
      journalOpen: false,
      recovered: false,
    });

    const chaptersBefore = (id: ChapterId) => CHAPTER_IDS.slice(0, CHAPTER_IDS.indexOf(id)).map(deps.chapter);

    /** The progress as it stood when chapter `id` began. */
    const atStartOf = (id: ChapterId, p: Progress): Progress => {
      const earlier = new Set(chaptersBefore(id).flatMap((c) => [...grants(c)]));
      const ch = deps.chapter(id);
      const mine = grants(ch);
      const keep = (kind: string) => (x: string) => earlier.has(`${kind}:${x}`) || !mine.has(`${kind}:${x}`);
      return {
        flags: p.flags.filter(keep("flag")),
        evidence: p.evidence.filter(keep("ev")),
        anomalies: p.anomalies.filter(keep("an")),
        stamps: p.stamps.filter(keep("stamp")),
        solved: p.solved.filter((x) => !Object.hasOwn(ch.puzzles, x)),
        used: p.used.filter((x) => ![`${id}.`, `choice:${id}:`, `asked:${id}:`].some((p) => x.startsWith(p))),
        hints: p.hints,
      };
    };

    /**
     * A newer build may ask for something an older save never had the chance to
     * pick up in a chapter already behind the player. Hand it over.
     */
    const upToDate = <S extends Progress & { chapter: ChapterId; build?: string }>(save: S): S => {
      if (!deps.build || save.build === deps.build()) return save;
      const before = chaptersBefore(save.chapter);
      const asked = new Set(CHAPTER_IDS.slice(before.length).flatMap((c) => [...asksFor(deps.chapter(c))]));
      const owed = before.flatMap((c) => Object.keys(c.evidence).filter((e) => asked.has(e)));
      return { ...save, evidence: [...new Set([...save.evidence, ...owed])] };
    };

    const snapshot = (): SaveData => {
      const s = get();
      return {
        v: 1,
        chapter: s.chapter,
        set: s.set,
        variant: s.variant,
        spawn: s.spawn,
        ...progress(s),
        queue: s.current ? [s.current, ...s.queue] : s.queue,
        view: s.view,
        partial: s.partial,
        build: deps.build?.(),
      };
    };

    const persist = () => {
      if (get().phase === "play") deps.storage?.set(JSON.stringify(snapshot()));
    };

    const toast = (text: string) => set({ toast: { text, key: ++seq } });
    const add = <K extends "flags" | "evidence" | "anomalies" | "stamps" | "solved" | "used">(
      key: K,
      value: GameState[K][number],
    ) => {
      const list = get()[key] as string[];
      if (list.includes(value)) return false;
      set({ [key]: [...list, value] } as unknown as Partial<GameState>);
      return true;
    };

    const enter = (id: ChapterId) => {
      const ch = deps.chapter(id);
      set((s) => ({
        chapter: id,
        set: ch.set,
        variant: ch.variant ?? "",
        spawn: ch.spawn ?? "default",
        spawnSeq: s.spawnSeq + 1,
        view: null,
        nearby: null,
        queue: [{ card: { title: ch.title, sub: ch.dateline } }, ...ch.intro],
      }));
      deps.backup?.set(JSON.stringify({ ...snapshot(), queue: [] }));
    };

    /** Run queued steps until one blocks or the queue drains. */
    const pump = () => {
      set({ current: null });
      // the guard only trips on a script that loops without ever blocking
      for (let guard = 0; guard < 10000; guard++) {
        const s = get();
        if (s.phase !== "play" || isBusy(s)) break;
        const [step, ...rest] = s.queue;
        if (step === undefined) break;
        set({ queue: rest });
        const ch = deps.chapter(s.chapter);

        if (typeof step === "string") set({ current: step, dialogue: { text: step, key: ++seq } });
        else if ("say" in step)
          set({ current: step, dialogue: { who: step.who, name: step.name, text: step.say, key: ++seq } });
        else if ("choice" in step) {
          const options = step.choice.filter(
            (c) => test(c.if, get()) && !(c.once && get().used.includes(choiceKey(deps.chapter(get().chapter), c))),
          );
          if (options.length) set({ current: step, choice: { prompt: step.prompt, options } });
        } else if ("flag" in step) add("flags", step.flag);
        else if ("ev" in step) {
          if (add("evidence", step.ev)) {
            const name = ch.evidence[step.ev]?.name ?? step.ev;
            toast(deps.logged?.(name) ?? name);
            deps.sfx?.("paper");
          }
        } else if ("an" in step) {
          if (add("anomalies", step.an)) deps.sfx?.("page");
        } else if ("stamp" in step) {
          if (add("stamps", step.stamp)) deps.sfx?.("stamp");
        } else if ("puzzle" in step) {
          if (!s.solved.includes(step.puzzle)) set({ current: step, puzzle: step.puzzle });
        } else if ("if" in step) {
          set({ queue: [...(test(step.if, get()) ? step.then : (step.else ?? [])), ...rest] });
        } else if ("goto" in step) {
          set({ queue: [...(ch.scripts[step.goto] ?? []), ...rest] });
        } else if ("move" in step) {
          set({
            set: step.move.set,
            variant: step.move.variant ?? "",
            spawn: step.move.spawn ?? "default",
            spawnSeq: get().spawnSeq + 1,
            view: null,
            nearby: null,
          });
          deps.sfx?.("door");
        } else if ("card" in step) set({ current: step, card: step.card });
        else if ("view" in step) set({ view: step.view });
        else if ("sfx" in step) deps.sfx?.(step.sfx);
        else if ("cue" in step) deps.cue?.(step.cue);
        else if ("end" in step) {
          const next = CHAPTER_IDS[CHAPTER_IDS.indexOf(s.chapter) + 1];
          if (next) enter(next);
          else {
            // a finished game has nothing to continue
            deps.storage?.set("");
            deps.backup?.set("");
            set({ phase: "end", queue: [], nearby: null });
          }
        }
      }
      // movement is blocked while a view is up, so one must never outlive its script
      const end = get();
      if (end.view && !isBusy(end) && !end.queue.length) set({ view: null });
      persist();
    };

    return {
      ...fresh(),
      phase: "title",
      spawnSeq: 0,
      muted: false,
      fx: { pixel: true, outline: true, palette: true, dither: true },
      pixelScale: null,
      activeScale: 3,

      newGame: () => {
        const raw = deps.storage?.get();
        if (raw && !readSave(raw, deps.chapter)) deps.rescue?.(raw);
        set({ ...fresh(), phase: "play" });
        enter("ch01");
        pump();
      },

      continueGame: () => {
        const raw = deps.storage?.get();
        if (raw === "") return false; // a finished game
        const main = readSave(raw, deps.chapter);
        if (main?.intact) {
          const { v: _, build: __, queue, ...rest } = upToDate(main.save);
          set((s) => ({ ...fresh(), ...rest, queue, phase: "play", spawnSeq: s.spawnSeq + 1 }));
          pump();
          return true;
        }
        // damaged or unplayable: fall back to the start of the chapter
        const start = readSave(deps.backup?.get(), deps.chapter)?.save;
        const from = main?.save ?? start;
        if (!from) return false;
        if (raw) deps.rescue?.(raw);
        const base = start?.chapter === from.chapter ? start : { ...from, ...atStartOf(from.chapter, from) };
        const kept = upToDate(base);
        set({
          ...fresh(),
          ...progress(kept),
          hints: from.hints,
          partial: from.partial ?? {},
          recovered: true,
          phase: "play",
        });
        enter(from.chapter);
        pump();
        return true;
      },

      restartChapter: () => {
        const s = get();
        if (s.phase !== "play") return;
        const start = readSave(deps.backup?.get(), deps.chapter)?.save;
        const base = start?.chapter === s.chapter ? start : atStartOf(s.chapter, s);
        set({ ...fresh(), ...progress(base), hints: s.hints, phase: "play" });
        enter(s.chapter);
        pump();
      },

      saveText: () => {
        if (get().phase === "play") return JSON.stringify(snapshot());
        const found = [deps.storage?.get(), deps.backup?.get()].find((raw) => readSave(raw, deps.chapter));
        return found ?? null;
      },

      loadText: (text) => {
        const read = readSave(text, deps.chapter);
        if (!read) return false;
        const old = deps.storage?.get();
        if (old) deps.rescue?.(old);
        const start = { ...read.save, ...atStartOf(read.save.chapter, read.save), queue: [] };
        deps.storage?.set(text);
        deps.backup?.set(JSON.stringify(start));
        return get().continueGame();
      },

      toTitle: () => set({ ...fresh(), phase: "title" }),

      jump: (id) => {
        const before = chaptersBefore(id);
        const steps = before.flatMap((c) => [...walkSteps(chapterSteps(c))]);
        const collect = <T>(pickFrom: (s: Exclude<Step, string>) => T | undefined) => [
          ...new Set(steps.flatMap((s) => (typeof s === "string" ? [] : (pickFrom(s) ?? [])))),
        ];
        set({
          ...fresh(),
          phase: "play",
          flags: collect((s) => ("flag" in s ? s.flag : undefined)),
          evidence: before.flatMap((c) => Object.keys(c.evidence)),
          anomalies: collect((s) => ("an" in s ? s.an : undefined)),
          stamps: collect((s) => ("stamp" in s ? s.stamp : undefined)),
          solved: before.flatMap((c) => Object.keys(c.puzzles)),
        });
        enter(id);
        pump();
      },

      advance: () => {
        if (!get().dialogue) return;
        set({ dialogue: null });
        pump();
      },

      choose: (index) => {
        const c = get().choice?.options[index];
        if (!c) return;
        if (c.once) add("used", choiceKey(deps.chapter(get().chapter), c));
        add("used", askedKey(deps.chapter(get().chapter), c, get()));
        set((s) => ({ choice: null, queue: [...c.steps, ...s.queue] }));
        deps.sfx?.("click");
        pump();
      },

      solve: (id) => {
        if (get().puzzle !== id) return;
        add("solved", id);
        set({ puzzle: null });
        deps.sfx?.("success");
        pump();
      },

      dismissCard: () => {
        if (!get().card) return;
        set({ card: null });
        pump();
      },

      interact: (hotspotId) => {
        const s = get();
        if (s.phase !== "play" || isBusy(s) || s.journalOpen) return;
        const h = activeHotspots(deps.chapter(s.chapter), s.set, s).find((x) => x.id === hotspotId);
        if (!h) return;
        if (h.once) add("used", h.id);
        set({ queue: [...h.steps, ...s.queue], nearby: null });
        pump();
      },

      revealHint: (puzzleId) => {
        set((s) => ({ hints: { ...s.hints, [puzzleId]: (s.hints[puzzleId] ?? 0) + 1 } }));
        persist();
      },

      keepPart: (puzzleId, part) => {
        const had = get().partial[puzzleId] ?? [];
        if (had.includes(part)) return;
        set((s) => ({ partial: { ...s.partial, [puzzleId]: [...had, part] } }));
        persist();
      },

      setNearby: (id) => {
        if (get().nearby !== id) set({ nearby: id });
      },
      toggleJournal: (open) => set((s) => ({ journalOpen: open ?? !s.journalOpen })),
      toggleMute: () => set((s) => ({ muted: !s.muted })),
      toggleFx: (k) => set((s) => ({ fx: { ...s.fx, [k]: !s.fx[k] } })),
      nudgeScale: (d) => {
        const cur = get().pixelScale ?? get().activeScale;
        // 1x would shrink the picture to a thumbnail in the middle of the screen
        set({ pixelScale: Math.min(8, Math.max(2, cur + d)) });
      },
      setActiveScale: (s) => {
        if (get().activeScale !== s) set({ activeScale: s });
      },
    };
  });
}
