/** The case file: the panel that is always on screen, and the whole file behind J / Tab. */
import { useLayoutEffect, useRef, useState } from "react";
import { ANOMALIES, ANOMALY_IDS, CASE_NO, TITLE } from "../content/canon";
import { NAMES } from "../content/cast";
import { CHAPTERS } from "../content/registry";
import { openObjectives, test } from "../core/conditions";
import { useGame } from "../core/game";
import { CHAPTER_IDS } from "../core/types";
import { CASE_CLOSED } from "./exhibits";
import { advise } from "./guide";
import { digit, LAYER, useKeys, vertical } from "./keys";
import { Passport } from "./Passport";
import { useFacts, useUi } from "./state";
import { T } from "./text";

function Slots({ anomalies }: { anomalies: readonly string[] }) {
  const fresh = useUi((s) => s.banner?.id);
  return (
    <ul className="slots">
      {ANOMALY_IDS.map((id) => {
        const found = anomalies.includes(id);
        return (
          <li key={id} className={found ? (fresh === id ? "found fresh" : "found") : ""}>
            <span className="box" aria-hidden />
            <span>{found ? ANOMALIES[id] : T.unknown}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function CasePanel() {
  const phase = useGame((s) => s.phase);
  const chapter = useGame((s) => s.chapter);
  const hidden = useGame((s) => !!(s.puzzle || s.card || s.view || s.journalOpen));
  const set = useGame((s) => s.set);
  const variant = useGame((s) => s.variant);
  const facts = useFacts();
  if (phase !== "play" || hidden) return null;
  // the same objective "what now?" would name: the first one that can be worked on
  const goal = advise(CHAPTERS[chapter], set, facts, variant).objective;
  // after the verdict only what is still to be done remains
  const closed = facts.flags.includes(CASE_CLOSED);
  if (closed && !goal) return null;
  return (
    <div className={closed ? "hud-card closed" : "hud-card"}>
      {!closed && (
        <>
          <div className="hud-kicker">{CASE_NO}</div>
          <div className="hud-title">{TITLE}</div>
          <Slots anomalies={facts.anomalies} />
        </>
      )}
      {goal && (
        <div className="hud-goal" key={goal}>
          <div className="hud-label">{T.todo}</div>
          {goal}
        </div>
      )}
    </div>
  );
}

function EvidenceTab({
  facts,
  opened,
  toggle,
}: {
  facts: ReturnType<typeof useFacts>;
  opened: ReadonlySet<string>;
  toggle: (chapter: string) => void;
}) {
  const seen = new Set<string>();
  const groups = CHAPTER_IDS.map((id) => {
    const ch = CHAPTERS[id];
    const items = Object.entries(ch.evidence).filter(([ev]) => facts.evidence.includes(ev) && !seen.has(ev));
    for (const [ev] of items) seen.add(ev);
    return { ch, items };
  })
    .filter((g) => g.items.length)
    .reverse(); // what was found last is what the player is looking for
  return (
    <>
      <h3>{T.anomalies}</h3>
      <Slots anomalies={facts.anomalies} />
      <h3>{T.evidence}</h3>
      {!groups.length && <p className="dim">{T.noEvidence}</p>}
      {groups.map(({ ch, items }, i) => {
        // the newest is what the player is working with; the rest are one line each
        const open = i === 0 || opened.has(ch.id);
        const heading = (
          <>
            {ch.title} <span>{ch.dateline}</span>
          </>
        );
        return (
          <section key={ch.id}>
            {i === 0 ? (
              <h4>{heading}</h4>
            ) : (
              <h4>
                <button
                  className={open ? "fold open" : "fold"}
                  tabIndex={-1}
                  aria-expanded={open}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => toggle(ch.id)}
                >
                  <i aria-hidden />
                  {ch.title} <span>{`${items.length} · ${ch.dateline}`}</span>
                </button>
              </h4>
            )}
            {open && (
              <dl>
                {items.map(([ev, def]) => (
                  <div key={ev}>
                    <dt>{def.name}</dt>
                    <dd>{def.text}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        );
      })}
    </>
  );
}

function ObjectivesTab({ facts }: { facts: ReturnType<typeof useFacts> }) {
  const chapter = useGame((s) => s.chapter);
  const ch = CHAPTERS[chapter];
  const open = openObjectives(ch, facts);
  const done = ch.objectives.filter((o) => test(o.when, facts) && test(o.done, facts));
  return (
    <>
      <h3>{T.objectives}</h3>
      <h4>
        {ch.title} <span>{ch.dateline}</span>
      </h4>
      {!open.length && <p className="dim">{T.noObjectives}</p>}
      <ul className="goals">
        {open.map((o) => (
          <li key={o.text}>
            <span className="box" aria-hidden />
            <span>{o.text}</span>
          </li>
        ))}
        {done.map((o) => (
          <li key={o.text} className="done">
            <span className="box" aria-hidden />
            <span>{o.text}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function LogTab() {
  const log = useUi((s) => s.log);
  if (!log.length) return <p className="dim">{T.noLog}</p>;
  return (
    <ul className="log">
      {log.map((l) => (
        <li key={l.key} className={l.picked ? "picked" : l.who ? "" : "narration"}>
          {l.who && <b>{l.name ?? NAMES[l.who]}</b>}
          {l.text}
        </li>
      ))}
    </ul>
  );
}

function OpenFile() {
  const tab = useUi((s) => s.tab);
  const facts = useFacts();
  const body = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set<string>());
  const toggle = (id: string) =>
    setOpened((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  // Enter opens every earlier chapter, or folds them all again
  const unfold = () => setOpened((now) => new Set<string>(now.size ? [] : CHAPTER_IDS));
  const close = () => useGame.getState().toggleJournal(false);
  const show = (i: number) => useUi.setState({ tab: (i + T.tabs.length) % T.tabs.length });

  // the scrollback opens at its newest line, the other pages at the top
  useLayoutEffect(() => {
    const el = body.current;
    if (el) el.scrollTop = tab === 3 ? el.scrollHeight : 0;
  }, [tab]);

  useKeys(LAYER.journal, (e) => {
    const v = vertical(e);
    const n = digit(e);
    // these keep working with the file open
    if (["KeyM", "BracketLeft", "BracketRight"].includes(e.code)) return false;
    if (e.code === "KeyJ" || e.code === "Tab" || e.code === "Escape") {
      if (!e.repeat) close();
    } else if (v) body.current?.scrollBy({ top: v * body.current.clientHeight * 0.25 });
    else if (e.code === "PageUp" || e.code === "PageDown") {
      body.current?.scrollBy({ top: (e.code === "PageUp" ? -1 : 1) * body.current.clientHeight * 0.85 });
    } else if (e.code === "Enter" && tab === 0) {
      if (!e.repeat) unfold();
    } else if (e.code === "ArrowLeft" || e.code === "KeyA") show(tab - 1);
    else if (e.code === "ArrowRight" || e.code === "KeyD") show(tab + 1);
    else if (n >= 0 && n < T.tabs.length) show(n);
    return true;
  });

  return (
    <div className="journal-veil">
      <div className="journal pixel-frame" role="dialog" aria-label={T.fileTitle}>
        <header>
          <div>
            <div className="hud-kicker">{CASE_NO}</div>
            <div className="journal-title">{T.fileTitle}</div>
          </div>
          <nav>
            {T.tabs.map((name, i) => (
              <button
                key={name}
                tabIndex={-1}
                className={i === tab ? "tab sel" : "tab"}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => show(i)}
              >
                {name}
              </button>
            ))}
          </nav>
        </header>
        <div className="journal-body" ref={body}>
          {tab === 0 && <EvidenceTab facts={facts} opened={opened} toggle={toggle} />}
          {tab === 1 && <ObjectivesTab facts={facts} />}
          {tab === 2 && <Passport />}
          {tab === 3 && <LogTab />}
        </div>
        <footer>
          <span>
            <kbd>{T.arrowsLR}</kbd>
            {T.pageKeys}
          </span>
          <span>
            <kbd>{T.arrowsUD}</kbd>
            {T.scrollKeys}
          </span>
          {tab === 0 && (
            <button tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={unfold}>
              <kbd>Enter</kbd>
              {T.foldKeys}
            </button>
          )}
          <button tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={close}>
            <kbd>J</kbd>
            {T.close}
          </button>
        </footer>
      </div>
    </div>
  );
}

/** During a puzzle J opens the puzzle frame's own reader, so the store's flag stays off. */
export function Journal() {
  const open = useGame((s) => s.journalOpen && s.phase === "play");
  return open ? <OpenFile /> : null;
}
