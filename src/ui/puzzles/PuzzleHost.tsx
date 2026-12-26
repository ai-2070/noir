/**
 * OWNER: the puzzle lane. The frame every puzzle sits in: title and intro, the
 * old chief's hints, the case file, the fail line, the solved stamp, and the
 * keyboard. One component per kind lives in ./kinds.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type FunctionComponent } from "react";
import { CHAPTERS } from "../../content/registry";
import { useGame } from "../../core/game";
import type { PuzzleDef, PuzzleKind } from "../../core/types";
import { sfx } from "../../engine/audio";
import { ChiefHead } from "./art";
import {
  ARROWS,
  focusables,
  FrameContext,
  moveFocus,
  useUnit,
  type Frame,
  type KeyHandler,
  type Message,
} from "./frame";
import { Cipher } from "./kinds/Cipher";
import { Clock } from "./kinds/Clock";
import { Compare } from "./kinds/Compare";
import { Connect } from "./kinds/Connect";
import { Lock } from "./kinds/Lock";
import { Present } from "./kinds/Present";
import { Quiz } from "./kinds/Quiz";
import { Assemble, Order } from "./kinds/Reorder";
import { Route } from "./kinds/Route";
import { Search } from "./kinds/Search";
import { CaseFile } from "./Paper";

type Kinds = { [K in PuzzleKind]: FunctionComponent<{ def: Extract<PuzzleDef, { kind: K }> }> };

const KINDS: Kinds = {
  quiz: Quiz,
  present: Present,
  order: Order,
  lock: Lock,
  compare: Compare,
  assemble: Assemble,
  connect: Connect,
  search: Search,
  cipher: Cipher,
  route: Route,
  clock: Clock,
};

const HELP: Record<PuzzleKind, string> = {
  quiz: "Kattintson a válaszra, vagy nyomja meg a számát.",
  present: "Jelölje meg a hibás sort, válasszon hozzá bizonyítékot, majd mutassa be.",
  order: "Húzza a helyére, vagy: kiválaszt (Enter), mozgat (↑ ↓), letesz (Enter).",
  lock: "Tekerés: ↑ ↓ vagy görgő. Beírni is lehet. Nyitás: Enter.",
  compare: "Jelöléshez kattintson a sorra (vagy Enter); még egyszer: a jel lekerül.",
  assemble: "Húzza a helyére, vagy: kiválaszt (Enter), mozgat (↑ ↓), letesz (Enter).",
  connect: "Válasszon egy kártyát, majd a párját. Ha ugyanarra kétszer kattint, a szál lekerül.",
  search: "Egér vagy nyilak (Shift: gyorsabban). Vizsgálat: kattintás vagy Enter.",
  cipher: "Gépelje be a megfejtést, majd Enter.",
  route: "Lépés: nyilak vagy kattintás. Ha odaért: Enter. Elölről: R.",
  clock: "Húzza a mutatókat, vagy írja be az időt, pl. 0730. ↑ ↓ állít, ← → vált.",
};

/** The chief is quoted; a line written with its own quotation marks is not quoted twice. */
const quoted = (line = "") =>
  line.lastIndexOf("„") === 0 && line.indexOf("”") === line.length - 1 ? line : `„${line}”`;

const isConfirm = (e: KeyboardEvent) => e.key === "Enter" || e.key === " ";

/**
 * A puzzle sits in the middle of a scene and cannot be put aside (the scene
 * could not be opened again from everywhere), so Escape says how to get on.
 */
function stuckLine(hintKey: string, allHeard: boolean) {
  return allHeard
    ? "Ha elakadt, lent kattintson: „Mutassa meg a megoldást”."
    : `Ha elakadt, kérjen tippet (${hintKey}); az utolsó után a megoldást is megkapja.`;
}

export function PuzzleHost() {
  const id = useGame((s) => s.puzzle);
  const chapter = useGame((s) => s.chapter);
  if (!id) return null;
  return <Puzzle key={`${chapter}:${id}`} id={id} def={CHAPTERS[chapter].puzzles[id]} />;
}

function Puzzle({ id, def }: { id: string; def: PuzzleDef | undefined }) {
  const u = useUnit();
  const solve = useGame((s) => s.solve);
  const revealHint = useGame((s) => s.revealHint);
  const revealed = useGame((s) => s.hints[id] ?? 0);
  const [message, setMessage] = useState<(Message & { key: number }) | null>(null);
  const [page, setPage] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);
  const [given, setGiven] = useState(false);
  const [fileOpen, setFileOpen] = useState(false);
  const [actions, setActions] = useState<HTMLElement | null>(null);
  const [shake, setShake] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const handlers = useRef(new Set<KeyHandler>());
  const openedAt = useRef(0);
  const solvedAt = useRef(0);
  const beforeFile = useRef<HTMLElement | null>(null);
  const serial = useRef(0);

  // clearing a fail line leaves the chief's hint up: players work with it in view
  const say = useCallback((m: Message | null) => {
    if (m) setPage(null);
    setMessage(m && { ...m, key: ++serial.current });
  }, []);
  const fail = useCallback(
    (text: string) => {
      sfx("fail");
      say({ tone: "fail", text });
      setShake((n) => n + 1);
    },
    [say],
  );
  const win = useCallback(() => {
    solvedAt.current = performance.now();
    sfx("stamp");
    setSolved(true);
  }, []);
  const register = useCallback((h: KeyHandler) => {
    handlers.current.add(h);
    return () => void handlers.current.delete(h);
  }, []);
  // where letters are the answer, H, J and K are just letters
  const typing = def?.kind === "cipher" || (def?.kind === "lock" && !/^\d+$/.test(def.code));
  const frame = useMemo<Frame>(
    () => ({ id, u, typing, solved, given, say, fail, win, register, actions }),
    [id, u, typing, solved, given, say, fail, win, register, actions],
  );

  // the flourish, then back to the story (store.solve ignores a second call)
  useEffect(() => {
    if (!solved) return;
    const t = setTimeout(() => solve(id), 1500);
    return () => clearTimeout(t);
  }, [solved, solve, id]);

  useEffect(() => {
    openedAt.current = performance.now();
    const root = panel.current;
    if (!root) return;
    (root.querySelector<HTMLElement>("[data-autofocus]") ?? focusables(root)[0])?.focus();
  }, []);

  const hints = def?.hints ?? [];
  // the way out of being stuck: offered only once every hint has been heard
  const canGive = !solved && !given && hints.length > 0 && revealed >= hints.length;

  const giveUp = () => {
    sfx("page");
    say(null);
    setPage(null);
    setGiven(true);
  };

  useEffect(() => {
    if (!given) return;
    const raf = requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>("[data-check]")?.focus());
    return () => cancelAnimationFrame(raf);
  }, [given]);

  const hint = () => {
    if (!hints.length || given) return;
    if (revealed < hints.length) {
      revealHint(id);
      sfx("page");
      setPage(revealed);
    } else setPage(page === null ? hints.length - 1 : (page + 1) % hints.length);
  };

  const openFile = (open: boolean) => {
    sfx("paper");
    if (open) beforeFile.current = document.activeElement as HTMLElement | null;
    else {
      const back = beforeFile.current;
      requestAnimationFrame(() => back?.isConnected && back.focus());
    }
    setFileOpen(open);
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const root = panel.current;
      if (!root || (e.ctrlKey && !e.getModifierState("AltGraph")) || e.metaKey) return;
      // zoom stays with the engine
      if (e.code === "BracketLeft" || e.code === "BracketRight") {
        if (!typing) return;
      }
      const consume = (prevent = true) => {
        if (prevent) e.preventDefault();
        e.stopImmediatePropagation();
      };
      if (solved) {
        if (isConfirm(e) && !e.repeat && performance.now() - solvedAt.current > 350) solve(id);
        return consume();
      }
      // the key that closed the last line of dialogue, or a second tap of it, must not act on
      // the puzzle: the first answer has focus, so a stray Space would pick it
      if (isConfirm(e) && (e.repeat || performance.now() - openedAt.current < 600)) return consume();
      if (e.key === "Tab") {
        const all = focusables(fileOpen ? (root.querySelector<HTMLElement>(".pz-file") ?? root) : root);
        const at = all.indexOf(document.activeElement as HTMLElement);
        all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();
        return consume();
      }
      const focused = root.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null;
      const key = e.key.toLowerCase();
      const arrow = ARROWS[e.key];
      const wantsFile = e.key === "F2" || (!typing && key === "j");
      if (fileOpen) {
        if (e.key === "Escape" || wantsFile) {
          openFile(false);
          return consume();
        }
        if (arrow) {
          moveFocus(root.querySelector<HTMLElement>(".pz-file") ?? root, ...arrow);
          return consume();
        }
        return consume(false);
      }
      if (e.key === "Escape") {
        if (!e.repeat && !given) say({ tone: "info", text: stuckLine(typing ? "F1" : "H", canGive) });
        return consume();
      }
      for (const handle of handlers.current) if (handle(e, focused)) return consume();
      if (wantsFile) {
        openFile(true);
        return consume();
      }
      if (e.key === "F1" || e.key === "?" || (!typing && key === "h")) {
        if (!e.repeat) hint();
        return consume();
      }
      if (!typing && key === "k") {
        if (!e.repeat) root.querySelector<HTMLButtonElement>("[data-check]:not(:disabled)")?.click();
        return consume();
      }
      if (arrow) {
        // inside a text field, left and right still move the caret
        if (focused instanceof HTMLInputElement && arrow[0]) return consume(false);
        moveFocus(root, ...arrow);
        return consume();
      }
      if (e.code === "KeyE" && focused instanceof HTMLButtonElement && !typing) {
        if (!e.repeat) focused.click();
        return consume();
      }
      // native Enter/Space still press the focused button; nobody else hears them
      consume(false);
    };
    window.addEventListener("keydown", down, true);
    return () => window.removeEventListener("keydown", down, true);
  });

  const Kind = def && (KINDS[def.kind] as FunctionComponent<{ def: PuzzleDef }> | undefined);
  const shownHint = page !== null ? hints[page] : undefined;

  return (
    <div className="pz-scrim">
      <div
        ref={panel}
        className={`pz-panel${shake ? (shake % 2 ? " shake-a" : " shake-b") : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={def?.title ?? id}
      >
        <header className="pz-head">
          <h2>{def?.title ?? id}</h2>
          <p>{def?.intro}</p>
        </header>
        <div className="pz-body">
          <FrameContext value={frame}>{Kind && <Kind def={def} />}</FrameContext>
          {!Kind && (
            <button className="pz-btn" data-autofocus onClick={() => solve(id)}>
              Tovább
            </button>
          )}
        </div>
        <div className={`pz-message ${shownHint || given ? "hint" : (message?.tone ?? "")}`} aria-live="polite">
          {given ? (
            <>
              <ChiefHead />
              <p data-solution>
                <b>A megoldás:</b> {quoted(def?.solution)}
              </p>
            </>
          ) : shownHint ? (
            <>
              <ChiefHead />
              <p>
                <b>
                  Az öreg főnök ({page! + 1}/{hints.length}):
                </b>{" "}
                {quoted(shownHint)}
              </p>
            </>
          ) : (
            message && <p key={message.key}>{message.text}</p>
          )}
        </div>
        <footer className="pz-foot">
          {hints.length > 0 && !given && (
            <button className="pz-btn quiet" data-hint onClick={hint}>
              <kbd>{typing ? "F1" : "H"}</kbd>Tipp{" "}
              <small>
                {Math.min(revealed, hints.length)}/{hints.length}
              </small>
            </button>
          )}
          <button className="pz-btn quiet" data-file onClick={() => openFile(true)}>
            <kbd>{typing ? "F2" : "J"}</kbd>Az akta
          </button>
          {canGive && (
            <button className="pz-btn quiet" data-give onClick={giveUp}>
              Mutassa meg a megoldást
            </button>
          )}
          <span className="pz-help">{def && !canGive && !given && HELP[def.kind]}</span>
          <div className="pz-actions" ref={setActions} />
        </footer>
        {fileOpen && <CaseFile onClose={() => openFile(false)} />}
        {solved && (
          <button className="pz-solved" onClick={() => solve(id)} aria-label="Megoldva, tovább">
            <span>Megoldva</span>
          </button>
        )}
      </div>
    </div>
  );
}
