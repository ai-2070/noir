/** "Previously": what a returning player needs before the game goes on. */
import { useEffect, useRef } from "react";
import { ANOMALIES } from "../content/canon";
import { NAMES } from "../content/cast";
import { CHAPTERS } from "../content/registry";
import { useGame } from "../core/game";
import { advise } from "./guide";
import { isConfirm, LAYER, useKeys } from "./keys";
import { useUi } from "./state";
import { T } from "./text";

function RecapCard() {
  const chapter = useGame((s) => s.chapter);
  const set = useGame((s) => s.set);
  const variant = useGame((s) => s.variant);
  const flags = useGame((s) => s.flags);
  const evidence = useGame((s) => s.evidence);
  const anomalies = useGame((s) => s.anomalies);
  const solved = useGame((s) => s.solved);
  const used = useGame((s) => s.used);
  const recovered = useGame((s) => s.recovered);
  const log = useUi((s) => s.log);
  // under a title card or an arrival the chapter has not yet said what there is to do
  const arriving = useGame((s) => !!(s.card || s.view));
  const since = useRef(0);
  useEffect(() => {
    since.current = performance.now();
  }, []);

  const ch = CHAPTERS[chapter];
  const objective = arriving ? null : advise(ch, set, { flags, evidence, anomalies, solved, used }, variant).objective;
  const go = () => {
    // long enough to have been seen: the Enter that chose "continue" is still warm
    if (performance.now() - since.current > 600) useUi.setState({ recap: false });
  };

  useKeys(LAYER.recap, (e) => {
    // the help card and the mute key stay reachable
    if (e.code === "KeyH" || e.code === "KeyM") return false;
    if (!e.repeat && (isConfirm(e) || e.code === "Escape")) go();
    return true;
  });

  return (
    <div className="recap" role="dialog" aria-label={T.recapTitle}>
      <div className="recap-page">
        <div className="hud-kicker">{T.recapTitle}</div>
        <h2>{ch.title}</h2>
        <div className="recap-date">{ch.dateline}</div>
        {recovered && <p className="help-warning">{T.recovered}</p>}
        <p>{T.recap[chapter]}</p>
        {anomalies.length > 0 && (
          <>
            <div className="hud-label">{T.recapAnomalies}</div>
            <ul className="slots">
              {anomalies.map((id) => (
                <li key={id} className="found">
                  <span className="box" aria-hidden />
                  <span>{ANOMALIES[id]}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {log.length > 0 && (
          <>
            <div className="hud-label">{T.recapLast}</div>
            {log.slice(-2).map((l) => (
              <p key={l.key} className="recap-line">
                {l.who && <b>{l.name ?? NAMES[l.who]}: </b>}
                {l.text}
              </p>
            ))}
          </>
        )}
        {objective && (
          <>
            <div className="hud-label">{T.todo}</div>
            <p className="recap-goal">{objective}</p>
          </>
        )}
        <button className="choice sel" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={go}>
          <kbd>Enter</kbd>
          {T.recapGo}
        </button>
      </div>
    </div>
  );
}

export function Recap() {
  const open = useUi((s) => s.recap);
  const playing = useGame((s) => s.phase === "play");
  return open && playing ? <RecapCard /> : null;
}
