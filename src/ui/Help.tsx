/**
 * The help card: the keys, the comfort settings, and the two safety nets (the
 * save as a code, and starting the chapter over). Reached with H anywhere but in
 * a puzzle, including the title.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { readCode, saveCode, saveStatus, storageWorks, useGame } from "../core/game";
import type { Fx } from "../core/store";
import { sfx } from "../engine/audio";
import { CHOICES, chooseQuality, useQuality } from "../engine/quality";
import { LOOKS, useLook } from "../engine/look";
import { switchLook } from "./anime/look";
import { isConfirm, LAYER, useKeys, vertical } from "./keys";
import { chooseLarge, LEVELS, SPEEDS, useSettings, type Settings } from "./settings";
import { clearLog, useUi } from "./state";
import { T } from "./text";
import { cutTo } from "./transition";

type View = "main" | "code" | "restart";

const FX: [keyof Fx, string][] = [
  ["pixel", "1"],
  ["outline", "2"],
  ["palette", "3"],
  ["dither", "4"],
];

const close = () => useUi.setState({ help: false });
/** Keeps the pointer from stealing the focus that the keyboard put somewhere. */
const hold = (e: React.MouseEvent) => e.preventDefault();

interface Row {
  id: string;
  label: string;
  value?: ReactNode;
  /** Left and right. */
  change?: (d: number) => void;
  /** Enter, or a click on the label; rows with only `change` step forward and wrap. */
  press?: () => void;
}

const step = <V,>(list: readonly V[], value: V, d: number) =>
  list[Math.min(list.length - 1, Math.max(0, list.indexOf(value) + d))];
const cycle = <V,>(list: readonly V[], value: V) => list[(list.indexOf(value) + 1) % list.length];

function volume(key: "music" | "effects", level: number): Pick<Row, "value" | "change" | "press"> {
  const set = (v: number) => {
    useSettings.setState({ [key]: v } as Pick<Settings, typeof key>);
    sfx("click"); // so the new level of the effects can be heard
  };
  return {
    value: (
      <span className="pips" role="img" aria-label={`${level}/${LEVELS}`}>
        {Array.from({ length: LEVELS }, (_, i) => (
          <i key={i} className={i < level ? "on" : ""} />
        ))}
      </span>
    ),
    change: (d) => set(Math.min(LEVELS, Math.max(0, level + d))),
    press: () => set((level + 1) % (LEVELS + 1)),
  };
}

function Main({ go }: { go: (view: View) => void }) {
  const s = useSettings();
  const fx = useGame((g) => g.fx);
  const scale = useGame((g) => g.activeScale);
  const muted = useGame((g) => g.muted);
  const quality = useQuality((q) => q.choice);
  const look = useLook((l) => l.look);
  const pixels = look === "pixel";
  const playing = useGame((g) => g.phase === "play");
  const [sel, setSel] = useState<number | null>(null);

  const mute = () => useGame.getState().toggleMute();
  const size = () => chooseLarge(!s.large);
  // the card steps aside, so the room is there to be seen when the curtain lifts
  const turn = () => {
    close();
    switchLook(cycle(LOOKS, look));
  };
  const mark = () => useSettings.setState({ highlight: !s.highlight });
  const rows: Row[] = [
    { id: "sound", label: T.sound, value: muted ? T.off : T.on, change: mute },
    { id: "music", label: T.music, ...volume("music", s.music) },
    { id: "effects", label: T.effects, ...volume("effects", s.effects) },
    {
      id: "speed",
      label: T.speed,
      value: T.speeds[s.speed],
      change: (d) => useSettings.setState({ speed: step(SPEEDS, s.speed, d) }),
      press: () => useSettings.setState({ speed: cycle(SPEEDS, s.speed) }),
    },
    { id: "size", label: T.size, value: s.large ? T.sizes.large : T.sizes.normal, change: size },
    { id: "look", label: T.look, value: T.looks[look], change: turn },
    {
      id: "quality",
      label: T.quality,
      value: T.qualities[quality],
      change: (d) => chooseQuality(step(CHOICES, quality, d)),
      press: () => chooseQuality(cycle(CHOICES, quality)),
    },
    { id: "mark", label: T.highlight, value: s.highlight ? T.on : T.off, change: mark },
    { id: "code", label: `${T.codeOpen}…`, press: () => go("code") },
    ...(playing ? [{ id: "restart", label: `${T.restartOpen}…`, press: () => go("restart") }] : []),
    { id: "close", label: T.shut, press: close },
  ];

  const run = (row: Row) => (row.press ?? (() => row.change?.(1)))();

  useKeys(LAYER.help, (e) => {
    // the picture keys stay live, so their effect can be tried from here
    if (/^(Digit[1-4]|Bracket(Left|Right)|KeyM)$/.test(e.code)) return !pixels && e.code !== "KeyM";
    const v = vertical(e);
    const h = e.code === "ArrowLeft" || e.code === "KeyA" ? -1 : e.code === "ArrowRight" || e.code === "KeyD" ? 1 : 0;
    if (v) setSel((i) => (i === null ? (v > 0 ? 0 : rows.length - 1) : (i + v + rows.length) % rows.length));
    else if (h && sel !== null) rows[sel]?.change?.(h);
    else if (e.repeat) return true;
    else if (e.code === "KeyH" || e.code === "Escape") close();
    else if (isConfirm(e)) {
      // the card opened by accident closes on the first Enter
      if (sel === null) close();
      else if (rows[sel]) run(rows[sel]);
    }
    return true;
  });

  return (
    <>
      <div className="journal-title">{T.helpTitle}</div>
      {!storageWorks() && <p className="help-warning">{T.noStorage}</p>}
      <div className="help-columns">
        <section>
          <div className="hud-label">{T.mouseTitle}</div>
          <dl>
            {T.mouse.map(([action, what]) => (
              <div key={action}>
                <dt>{action}</dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
          <div className="hud-label">{T.controls}</div>
          <dl>
            {T.keys.map(([key, what]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
          {pixels && (
            <>
              <div className="hud-label">{T.picture}</div>
              <dl>
                {FX.map(([k, key]) => (
                  <div key={k}>
                    <dt>{key}</dt>
                    <dd>
                      {T.fx[k]}: {fx[k] ? T.on : T.off}
                    </dd>
                  </div>
                ))}
                <div>
                  <dt>+ −</dt>
                  <dd>
                    {T.zoom}: {scale}×
                  </dd>
                </div>
              </dl>
            </>
          )}
        </section>
        <section>
          <div className="hud-label">{T.settings}</div>
          <ul className="rows">
            {rows.map((row, i) => (
              <li key={row.id} className={i === sel ? "row sel" : "row"} onPointerMove={() => setSel(i)}>
                <button tabIndex={-1} className="row-label" onMouseDown={hold} onClick={() => run(row)}>
                  {row.label}
                </button>
                {row.value !== undefined && (
                  <span className="row-value">
                    <button tabIndex={-1} aria-label={T.less} onMouseDown={hold} onClick={() => row.change?.(-1)}>
                      ‹
                    </button>
                    <span>{row.value}</span>
                    <button tabIndex={-1} aria-label={T.more} onMouseDown={hold} onClick={() => row.change?.(1)}>
                      ›
                    </button>
                  </span>
                )}
              </li>
            ))}
          </ul>
          <p className="help-hint">{T.settingsKeys}</p>
        </section>
      </div>
    </>
  );
}

/** Keys for the pages with real buttons and text boxes: focus moves, the browser presses. */
function usePageKeys(back: () => void) {
  const page = useRef<HTMLDivElement>(null);
  useKeys(LAYER.help, (e) => {
    const typing = e.target instanceof HTMLTextAreaElement;
    if (e.code === "Escape" || (e.code === "KeyH" && !typing)) {
      if (!e.repeat) back();
      return true;
    }
    if (typing || e.code === "Tab") return "native";
    const focused = document.activeElement;
    if ((e.code === "Enter" || e.code === "Space") && focused instanceof HTMLButtonElement) return "native";
    const v = vertical(e) || (e.code === "ArrowLeft" ? -1 : e.code === "ArrowRight" ? 1 : 0);
    if (v) {
      const all = [...(page.current?.querySelectorAll<HTMLElement>("button:not(:disabled), textarea") ?? [])];
      const at = all.indexOf(focused as HTMLElement);
      all[(at + v + all.length) % all.length]?.focus();
    }
    return true;
  });
  return page;
}

function Code({ back }: { back: () => void }) {
  const [code, setCode] = useState<string | null>(null);
  const [entry, setEntry] = useState("");
  const [note, setNote] = useState<string | null>(null);
  /** A good code waiting for "yes, replace my game". */
  const [pending, setPending] = useState<string | null>(null);
  const out = useRef<HTMLTextAreaElement>(null);
  const page = usePageKeys(back);

  useEffect(() => {
    saveCode().then(
      (c) => setCode(c ?? ""),
      () => setCode(""),
    );
  }, []);

  const copy = () => {
    out.current?.select();
    const failed = () => setNote(T.copyByHand);
    if (!navigator.clipboard || !code) return failed();
    navigator.clipboard.writeText(code).then(() => setNote(T.copied), failed);
  };

  const apply = (text: string) => {
    close();
    cutTo(() => {
      clearLog();
      if (useGame.getState().loadText(text)) useUi.setState({ recap: true });
    });
  };

  const load = async () => {
    const text = await readCode(entry);
    if (!text) return setNote(T.badCode);
    setNote(null);
    if (useGame.getState().phase === "play" || saveStatus() === "ok") setPending(text);
    else apply(text);
  };

  return (
    <div className="help-page" ref={page}>
      <div className="journal-title">{T.codeTitle}</div>
      <p>{T.codeIntro}</p>
      {code === "" ? (
        <p className="dim">{T.noSave}</p>
      ) : (
        <>
          <label>
            {T.yourCode}
            <textarea ref={out} readOnly rows={4} value={code ?? "…"} onFocus={(e) => e.target.select()} />
          </label>
          <button className="choice" disabled={!code} onClick={copy}>
            {T.copy}
          </button>
        </>
      )}
      <label>
        {T.paste}
        <textarea
          rows={3}
          value={entry}
          spellCheck={false}
          onChange={(e) => {
            setEntry(e.target.value);
            setPending(null);
            setNote(null);
          }}
        />
      </label>
      {pending ? (
        <>
          <p className="help-warning">{T.loadWarn}</p>
          <button className="choice" onClick={() => setPending(null)}>
            {T.keep}
          </button>
          <button className="choice" onClick={() => apply(pending)}>
            {T.loadYes}
          </button>
        </>
      ) : (
        <button className="choice" disabled={!entry.trim()} onClick={() => void load()}>
          {T.load}
        </button>
      )}
      {note && (
        <p className="help-note" role="status">
          {note}
        </p>
      )}
      <button className="choice" onClick={back}>
        {T.back}
      </button>
    </div>
  );
}

function Restart({ back }: { back: () => void }) {
  const page = usePageKeys(back);
  const safe = useRef<HTMLButtonElement>(null);
  useEffect(() => safe.current?.focus(), []);

  const restart = () => {
    close();
    cutTo(() => useGame.getState().restartChapter());
  };

  return (
    <div className="help-page" ref={page}>
      <div className="journal-title">{T.restartOpen}</div>
      <p>{T.restartWarn}</p>
      <button ref={safe} className="choice" onClick={back}>
        {T.keep}
      </button>
      <button className="choice" onClick={restart}>
        {T.restartYes}
      </button>
    </div>
  );
}

function HelpCard() {
  const [view, setView] = useState<View>("main");
  const back = () => setView("main");
  return (
    // only a click beside the main page closes it: a half-pasted code must not vanish
    <div className="journal-veil help-veil" onClick={view === "main" ? close : undefined}>
      <div
        className={view === "main" ? "help pixel-frame" : "help narrow pixel-frame"}
        role="dialog"
        aria-label={T.helpTitle}
        onClick={(e) => e.stopPropagation()}
      >
        {view === "main" && <Main go={setView} />}
        {view === "code" && <Code back={back} />}
        {view === "restart" && <Restart back={back} />}
      </div>
    </div>
  );
}

export function Help() {
  const help = useUi((s) => s.help);
  useKeys(LAYER.world, (e) => {
    // a puzzle may want the letter for itself
    if (e.code !== "KeyH" || useGame.getState().puzzle) return false;
    if (!e.repeat) useUi.setState({ help: true });
    return true;
  });
  return help ? <HelpCard /> : null;
}
