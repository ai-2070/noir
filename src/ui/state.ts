/**
 * Interface-only state: the things the story store has no business knowing
 * (the black curtain, stamp and anomaly flourishes, stacked toasts, the
 * scrollback, the recap and the "what now?" card). It listens to the game
 * store and never writes to it.
 */
import { create } from "zustand";
import { useGame } from "../core/game";
import type { AnomalyId, CharacterId, StampId } from "../core/types";

/** What conditions are tested against, kept current. */
export function useFacts() {
  return {
    flags: useGame((s) => s.flags),
    evidence: useGame((s) => s.evidence),
    anomalies: useGame((s) => s.anomalies),
    solved: useGame((s) => s.solved),
    used: useGame((s) => s.used),
  };
}

export interface LogLine {
  key: number;
  who?: CharacterId;
  name?: string;
  text: string;
  /** A topic the player picked, not a spoken line. */
  picked?: boolean;
}

interface UiState {
  /** The curtain is down (independently of any title card). */
  dark: boolean;
  /** Drop it without a transition. */
  instant: boolean;
  /** A cut is in progress; input waits. */
  fading: boolean;
  card: { title: string; sub?: string } | null;
  stamp: { id: StampId; key: number } | null;
  banner: { id: AnomalyId; key: number } | null;
  toasts: { text: string; key: number }[];
  log: LogLine[];
  help: boolean;
  /** The last card, asked for again from the title. */
  endCard: boolean;
  tab: number;
  /** "Previously", over a game just resumed. */
  recap: boolean;
  /** The "what now?" card is up; the number changes each time it is asked. */
  asked: number | null;
}

const LOG_KEY = "az-utolso-peldany:log";
const LOG_LENGTH = 80;

function loadLog(): LogLine[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(LOG_KEY) ?? "[]");
    return Array.isArray(raw) ? (raw as LogLine[]).map((l, i) => ({ ...l, key: -1 - i })) : [];
  } catch {
    return [];
  }
}

export const useUi = create<UiState>()(() => ({
  dark: false,
  instant: false,
  fading: false,
  card: null,
  stamp: null,
  banner: null,
  toasts: [],
  log: loadLog(),
  help: false,
  endCard: false,
  tab: 0,
  recap: false,
  asked: null,
}));

let seq = 0;

export function addLine(line: Omit<LogLine, "key">) {
  const log = useUi.getState().log;
  const last = log[log.length - 1];
  // a resumed save replays its last line
  if (last && last.text === line.text && last.who === line.who) return;
  const next = [...log, { ...line, key: ++seq }].slice(-LOG_LENGTH);
  useUi.setState({ log: next });
  try {
    localStorage.setItem(LOG_KEY, JSON.stringify(next));
  } catch {
    /* storage can be blocked on file:// */
  }
}

export function clearLog() {
  useUi.setState({ log: [], tab: 0 });
  try {
    localStorage.removeItem(LOG_KEY);
  } catch {
    /* storage can be blocked on file:// */
  }
}

let release: ReturnType<typeof setTimeout> | undefined;

/** Lift the curtain after `ms`, once the set behind it has had a few frames. */
export function liftCurtain(ms: number) {
  clearTimeout(release);
  release = setTimeout(() => useUi.setState({ dark: false, instant: false, fading: false }), ms);
}

const STAMP_MS = 3000;
const BANNER_MS = 6000;
const TOAST_MS = 3600;

useGame.subscribe((s, prev) => {
  if (s.dialogue && s.dialogue !== prev.dialogue)
    addLine({ who: s.dialogue.who, name: s.dialogue.name, text: s.dialogue.text });
  if (s.card && s.card !== prev.card) useUi.setState({ card: s.card });

  if (s.toast && s.toast !== prev.toast) {
    const t = { text: s.toast.text, key: s.toast.key };
    useUi.setState((u) => ({ toasts: [...u.toasts.slice(-2), t] }));
    setTimeout(() => useUi.setState((u) => ({ toasts: u.toasts.filter((x) => x.key !== t.key) })), TOAST_MS);
  }

  // flourishes only for something earned while playing, not for a loaded save
  if (s.phase === "play" && prev.phase === "play" && s.chapter === prev.chapter) {
    if (s.stamps.length === prev.stamps.length + 1) {
      const stamp = { id: s.stamps[s.stamps.length - 1], key: ++seq };
      useUi.setState({ stamp });
      setTimeout(() => useUi.setState((u) => (u.stamp?.key === stamp.key ? { stamp: null } : u)), STAMP_MS);
    }
    if (s.anomalies.length === prev.anomalies.length + 1) {
      const banner = { id: s.anomalies[s.anomalies.length - 1], key: ++seq };
      useUi.setState({ banner });
      setTimeout(() => useUi.setState((u) => (u.banner?.key === banner.key ? { banner: null } : u)), BANNER_MS);
    }
  }

  // every move is covered, even one nothing could foresee: the curtain drops and lifts again
  if (s.spawnSeq !== prev.spawnSeq && s.phase === "play") {
    if (!useUi.getState().fading) useUi.setState({ dark: true, instant: true, card: s.card });
    liftCurtain(260);
  }

  // an answer is only good for the room and chapter it was asked in
  if (s.set !== prev.set || s.chapter !== prev.chapter) useUi.setState({ asked: null });

  if (s.phase === "title" && prev.phase !== "title") {
    useUi.setState({ stamp: null, banner: null, toasts: [], recap: false, asked: null });
  }
});
