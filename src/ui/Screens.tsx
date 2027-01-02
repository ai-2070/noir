/** Full-screen moments: the title, the chapter cards behind their curtain, the last card. */
import { useEffect, useRef, useState } from "react";
import {
  CASE_NO,
  CHERCHEZ_FEMME,
  CHERCHEZ_VERITE,
  CHRISTMAS_LINE,
  DEDIKACIO,
  ROOM_LINE,
  SUBTITLE,
  TITLE,
  TITLE_LINES,
} from "../content/canon";
import { hasFinished, saveStatus, storageWorks, useGame } from "../core/game";
import { Eyecatch } from "./anime/Eyecatch";
import { useAnime } from "./anime/look";
import { isConfirm, LAYER, reducedMotion, useKeys, vertical } from "./keys";
import { clearLog, useUi } from "./state";
import { T } from "./text";
import { advanceThrough, cutTo } from "./transition";

interface Item {
  label: string;
  run: () => void;
}

function startOver() {
  cutTo(() => {
    clearLog();
    useGame.getState().newGame();
  });
}

function resume() {
  cutTo(() => {
    // never fall back to a new game here: that would overwrite what is saved
    if (useGame.getState().continueGame()) useUi.setState({ recap: true });
  });
}

function TitleScreen() {
  const [status] = useState(saveStatus);
  const [finished] = useState(hasFinished);
  const saved = status === "ok";
  const [confirm, setConfirm] = useState(false);
  const [sel, setSel] = useState(0);

  const ask = (on: boolean) => {
    setConfirm(on);
    setSel(0); // the harmless choice: keep the save, then continue it
  };
  const main: Item[] = saved
    ? [
        { label: T.resume, run: resume },
        { label: T.fresh, run: () => ask(true) },
      ]
    : [{ label: T.open, run: startOver }];
  // the dedication can be read again without playing the game again
  if (finished) main.push({ label: T.endCard, run: () => useUi.setState({ endCard: true }) });
  const items: Item[] = confirm
    ? [
        { label: T.keep, run: () => ask(false) },
        { label: T.restart, run: startOver },
      ]
    : main;

  useKeys(LAYER.screen, (e) => {
    const v = vertical(e);
    if (v) setSel((s) => (s + v + items.length) % items.length);
    else if (e.code === "Escape" && confirm) ask(false);
    else if (isConfirm(e)) {
      if (!e.repeat) items[sel]?.run();
    } else return false;
    return true;
  });

  return (
    <div className="title-screen">
      <div className="title-inner">
        <div className="title-cities">{T.cities}</div>
        <div className="title-kicker">{CASE_NO}</div>
        <h1>{TITLE}</h1>
        <div className="title-sub">{SUBTITLE}</div>
        <div className="title-lines">
          {TITLE_LINES.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <div className="title-femme">„{CHERCHEZ_FEMME}”</div>
        <div className="title-dedication">{DEDIKACIO}</div>
        <div className="menu">
          {confirm && <p className="menu-warning">{T.overwrite}</p>}
          {!storageWorks() && <p className="menu-warning">{T.noStorage}</p>}
          {status === "broken" && <p className="menu-warning">{T.brokenSave}</p>}
          {items.map((item, i) => (
            <button
              key={item.label}
              tabIndex={-1}
              className={i === sel ? "choice sel" : "choice"}
              onMouseDown={(e) => e.preventDefault()}
              onPointerMove={() => setSel(i)}
              onClick={item.run}
            >
              {item.label}
            </button>
          ))}
          <div className="menu-hint">
            <kbd>Enter</kbd>
            {items.length > 1 ? T.choose : T.start}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Title() {
  const phase = useGame((s) => s.phase);
  const endCard = useUi((s) => s.endCard);
  if (phase !== "title") return null;
  return endCard ? <EndScreen label={T.back} leave={() => useUi.setState({ endCard: false })} seen /> : <TitleScreen />;
}

/** Keys for a raised title card; a new one is mounted for every card. */
function CardKeys() {
  const since = useRef(0);
  useEffect(() => {
    since.current = performance.now();
  }, []);

  const dismiss = () => {
    if (useUi.getState().stamp) return useUi.setState({ stamp: null });
    // long enough to have been seen
    if (performance.now() - since.current < 600) return;
    const g = useGame.getState();
    advanceThrough(g.queue, g.dismissCard);
  };

  useKeys(LAYER.story, (e) => {
    if (!isConfirm(e)) return false;
    if (!e.repeat) dismiss();
    return true;
  });

  return <button className="card-click" tabIndex={-1} aria-label={T.resume} onClick={dismiss} />;
}

export function Curtain() {
  const card = useGame((s) => s.card);
  const dark = useUi((s) => s.dark);
  const instant = useUi((s) => s.instant);
  const fading = useUi((s) => s.fading);
  const stamped = useUi((s) => !!s.stamp);
  const last = useUi((s) => s.card);
  const shown = card ?? last;
  const anime = useAnime();

  useKeys(LAYER.curtain, () => useUi.getState().fading);

  const up = dark || !!card;
  return (
    <div className={`curtain${up ? " down" : ""}${instant || (card && !fading) ? " instant" : ""}`}>
      {shown && !stamped && anime && (
        <Eyecatch key={shown.title + (shown.sub ?? "")} title={shown.title} sub={shown.sub} waiting={!!card} />
      )}
      {shown && !stamped && !anime && (
        <div className="card" key={shown.title + (shown.sub ?? "")}>
          <h2>{shown.title}</h2>
          <div className="card-rule" />
          {shown.sub && <p>{shown.sub}</p>}
          {card && (
            <>
              <span className="card-next">{T.cardNext}</span>
              <span className="more on" aria-hidden />
            </>
          )}
        </div>
      )}
      {/* siblings need keys of their own, or React leaves the earlier card standing */}
      {card && <CardKeys key={`keys ${card.title}${card.sub ?? ""}`} />}
    </div>
  );
}

/** When the last card has finished revealing itself. */
const END_MS = 7200;

/** `seen` shows the whole card at once: it is being read again, not revealed. */
function EndScreen({ label, leave, seen }: { label: string; leave: () => void; seen?: boolean }) {
  const [full, setFull] = useState(() => seen || reducedMotion());
  const ready = useRef(false);
  useEffect(() => {
    const id = setTimeout(
      () => {
        ready.current = true;
        setFull(true);
      },
      // a moment even when it is all there, so the key that opened it does not close it
      seen ? 600 : full ? 2500 : END_MS,
    );
    return () => clearTimeout(id);
  }, [full, seen]);

  useKeys(LAYER.screen, (e) => {
    if (!isConfirm(e) && !(seen && e.code === "Escape")) return false;
    if (e.repeat) return true;
    if (ready.current) leave();
    else setFull(true); // first press shows the whole card; it never skips it
    return true;
  });

  return (
    <div className={full ? "end-screen full" : "end-screen"}>
      <h2>{ROOM_LINE}</h2>
      <div className="end-phrases">
        <span className="struck">{CHERCHEZ_FEMME}</span>
        <span className="truth">{CHERCHEZ_VERITE}</span>
      </div>
      <p className="end-dedication">{DEDIKACIO}</p>
      <p className="end-christmas">{CHRISTMAS_LINE}</p>
      <button tabIndex={-1} className="choice sel end-replay" onMouseDown={(e) => e.preventDefault()} onClick={leave}>
        <kbd>Enter</kbd>
        {label}
      </button>
    </div>
  );
}

export function End() {
  const phase = useGame((s) => s.phase);
  if (phase !== "end") return null;
  return <EndScreen label={T.replay} leave={() => cutTo(() => useGame.getState().toTitle())} />;
}
