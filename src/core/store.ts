/**
 * Game state and the story runner. UI and engine talk only through this store.
 *
 * The runner keeps a queue of Steps. It runs them until one blocks (a line,
 * a choice, a puzzle or a title card); the matching action unblocks it.
 */
import { create } from "zustand";
import { activeHotspots, test } from "./conditions";
import {
  CHAPTER_IDS,
  type AnomalyId,
  type Chapter,
  type ChapterId,
  type CharacterId,
  type Choice,
  type SetId,
  type SfxId,
  type StampId,
  type Step,
} from "./types";

export interface Fx {
  pixel: boolean;
  outline: boolean;
  palette: boolean;
  dither: boolean;
}

/** Everything that goes into a save file. */
export interface SaveData {
  v: 1;
  chapter: ChapterId;
  set: SetId;
  variant: string;
  spawn: string;
  flags: string[];
  evidence: string[];
  anomalies: AnomalyId[];
  stamps: StampId[];
  solved: string[];
  used: string[];
  queue: Step[];
  view: string | null;
  hints: Record<string, number>;
}

export interface GameState extends Omit<SaveData, "v" | "queue"> {
  phase: "title" | "play" | "end";
  /** The blocking step on screen, if any; `queue` is what follows it. */
  current: Step | null;
  queue: Step[];
  dialogue: { who?: CharacterId; text: string; key: number } | null;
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
  continueGame: () => boolean;
  toTitle: () => void;
  /** Dev and test aid: start a chapter with everything earlier chapters grant. */
  jump: (id: ChapterId) => void;
  advance: () => void;
  choose: (index: number) => void;
  solve: (id: string) => void;
  dismissCard: () => void;
  interact: (hotspotId: string) => void;
  revealHint: (puzzleId: string) => void;
  setNearby: (id: string | null) => void;
  toggleJournal: (open?: boolean) => void;
  toggleMute: () => void;
  toggleFx: (k: keyof Fx) => void;
  nudgeScale: (d: number) => void;
  setActiveScale: (s: number) => void;
}

export interface Deps {
  chapter: (id: ChapterId) => Chapter;
  storage?: { get: () => string | null; set: (v: string) => void };
  sfx?: (id: SfxId) => void;
  /** Toast text for the case file. */
  logged?: (name: string) => string;
}

/** True while something on screen is waiting for the player. */
export const isBusy = (s: Pick<GameState, "dialogue" | "choice" | "puzzle" | "card">) =>
  !!(s.dialogue || s.choice || s.puzzle || s.card);

const choiceKey = (chapter: ChapterId, c: Choice) => `choice:${chapter}:${c.label}`;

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
      current: null as Step | null,
      queue: [] as Step[],
      dialogue: null,
      choice: null,
      puzzle: null,
      card: null,
      nearby: null,
      toast: null,
      journalOpen: false,
    });

    const persist = () => {
      const s = get();
      if (s.phase !== "play" || !deps.storage) return;
      const save: SaveData = {
        v: 1,
        chapter: s.chapter,
        set: s.set,
        variant: s.variant,
        spawn: s.spawn,
        flags: s.flags,
        evidence: s.evidence,
        anomalies: s.anomalies,
        stamps: s.stamps,
        solved: s.solved,
        used: s.used,
        queue: s.current ? [s.current, ...s.queue] : s.queue,
        view: s.view,
        hints: s.hints,
      };
      deps.storage.set(JSON.stringify(save));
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
        else if ("say" in step) set({ current: step, dialogue: { who: step.who, text: step.say, key: ++seq } });
        else if ("choice" in step) {
          const options = step.choice.filter(
            (c) => test(c.if, get()) && !(c.once && get().used.includes(choiceKey(get().chapter, c))),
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
        else if ("end" in step) {
          const next = CHAPTER_IDS[CHAPTER_IDS.indexOf(s.chapter) + 1];
          if (next) enter(next);
          else {
            // a finished game has nothing to continue
            deps.storage?.set("");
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
        set({ ...fresh(), phase: "play" });
        enter("ch01");
        pump();
      },

      continueGame: () => {
        const raw = deps.storage?.get();
        if (!raw) return false;
        let save: SaveData;
        try {
          save = JSON.parse(raw);
        } catch {
          return false;
        }
        if (save.v !== 1 || !CHAPTER_IDS.includes(save.chapter)) return false;
        const { v: _, queue, ...rest } = save;
        set((s) => ({ ...fresh(), ...rest, queue, phase: "play", spawnSeq: s.spawnSeq + 1 }));
        pump();
        return true;
      },

      toTitle: () => set({ ...fresh(), phase: "title" }),

      jump: (id) => {
        const before = CHAPTER_IDS.slice(0, CHAPTER_IDS.indexOf(id)).map(deps.chapter);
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
        if (c.once) add("used", choiceKey(get().chapter, c));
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
