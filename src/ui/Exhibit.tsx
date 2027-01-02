/** A verdict, the stopwatch or a piece of evidence, over the scene while its line is up. */
import { useEffect, useRef, type ReactNode } from "react";
import { useGame } from "../core/game";
import { DrawnStopwatch } from "./anime/Art";
import { useAnime } from "./anime/look";
import { exhibitFor, type ExhibitKind } from "./exhibits";
import { useUi } from "./state";
import { Fax, Funeral, Hands, Match, Plan, Receipt } from "./ExhibitPapers";
import { T } from "./text";
import { useRun } from "./useRun";

/** A pocket stopwatch in art pixels; `turn` is the hand, 0 to 1 round the dial. */
function Stopwatch({ turn }: { turn: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    g.clearRect(0, 0, 33, 39);
    const dot = (x: number, y: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(x, y, 1, 1);
    };
    for (let y = -16; y <= 16; y++)
      for (let x = -16; x <= 16; x++) {
        const d = Math.hypot(x, y);
        if (d > 16.3) continue;
        dot(16 + x, 22 + y, d > 15.2 ? "#0a080d" : d > 13 ? (x + y < 0 ? "#e6c66a" : "#8a6a2a") : "#ece4d4");
      }
    // the crown and its button
    g.fillStyle = "#bd9742";
    g.fillRect(14, 2, 5, 4);
    g.fillRect(12, 0, 9, 3);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      dot(Math.round(16 + Math.sin(a) * 11), Math.round(22 - Math.cos(a) * 11), "#544c4c");
    }
    const a = turn * Math.PI * 2;
    for (let r = 0; r <= 10; r++) dot(Math.round(16 + Math.sin(a) * r), Math.round(22 - Math.cos(a) * r), "#922c2a");
    dot(16, 22, "#0a080d");
  }, [turn]);
  return <canvas ref={ref} width={33} height={39} aria-hidden />;
}

const WALK_MIN = 26;
const RUN_MS = 1400;

function Walk() {
  const t = useRun(RUN_MS);
  const minutes = Math.round(t * WALK_MIN);
  const anime = useAnime();
  return (
    <div className="exhibit-card exhibit-walk pixel-frame">
      {anime ? <DrawnStopwatch turn={(t * WALK_MIN) / 60} /> : <Stopwatch turn={minutes / 60} />}
      <div>
        <div className="hud-label">{T.stopwatch.title}</div>
        <div className="exhibit-digits">{String(minutes).padStart(2, "0")}:00</div>
        <div className="exhibit-note">{T.stopwatch.route}</div>
      </div>
    </div>
  );
}

/** Where 22:00 falls on a line from 21:38 to 22:04. */
const GATE = 22 / WALK_MIN;

function Gate() {
  const t = useRun(RUN_MS);
  return (
    <div className="exhibit-card exhibit-gate pixel-frame">
      <div className="exhibit-line">
        <div className="exhibit-walked" style={{ width: `${Math.min(t, GATE) * 100}%` }} />
        {/* what he would still have had to walk after the gate shut */}
        <div
          className="exhibit-walked late"
          style={{ left: `${GATE * 100}%`, width: `${Math.max(0, t - GATE) * 100}%` }}
        />
        <div className="exhibit-shut" style={{ left: `${GATE * 100}%` }}>
          <b>22:00</b>
          <span>{T.stopwatch.shut}</span>
        </div>
      </div>
      <div className="exhibit-ends">
        <div>
          <b>21:38</b>
          <span>{T.stopwatch.paid}</span>
        </div>
        <div className={t >= 1 ? "arrived" : "arrived not-yet"}>
          <b>22:04</b>
          <span>{T.stopwatch.arrives}</span>
        </div>
      </div>
    </div>
  );
}

function Verdict({ kind }: { kind: "guilty" | "acquittal" }) {
  return (
    <div className={`exhibit-verdict ${kind}`}>
      <small>{T.verdict.label}</small>
      <strong>{T.verdict[kind]}</strong>
    </div>
  );
}

const BODY: Record<ExhibitKind, () => ReactNode> = {
  guilty: () => <Verdict kind="guilty" />,
  acquittal: () => <Verdict kind="acquittal" />,
  walk: () => <Walk />,
  gate: () => <Gate />,
  receipt: () => <Receipt />,
  plan: () => <Plan />,
  fax: () => <Fax />,
  hands: () => <Hands />,
  funeral: () => <Funeral />,
  match: () => <Match />,
};

export function Exhibit() {
  const kind = useGame((s) => (s.dialogue ? exhibitFor(s.dialogue.text) : null));
  const recap = useUi((s) => s.recap);
  if (!kind || recap) return null;
  return (
    // keyed by what it shows, so a second line about the same thing does not replay it
    <div className="exhibit" key={kind} role="status">
      {BODY[kind]()}
    </div>
  );
}
