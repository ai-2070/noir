/**
 * Fade to black before an action that changes the set or raises a title card,
 * so the player never sees a hard cut. The story is plain data, so we can look
 * ahead in it and know what the next key press leads to.
 */
import { CHAPTERS } from "../content/registry";
import { test } from "../core/conditions";
import { useGame } from "../core/game";
import type { Step } from "../core/types";
import { reducedMotion } from "./keys";
import { liftCurtain, useUi } from "./state";

/** Will these steps move or raise a card before they stop for the player? */
function cutsAway(steps: Step[]) {
  const g = useGame.getState();
  const facts = {
    flags: [...g.flags],
    evidence: [...g.evidence],
    anomalies: [...g.anomalies],
    solved: g.solved,
    used: g.used,
  };
  let list = steps;
  for (let guard = 0; guard < 200 && list.length; guard++) {
    const [s, ...rest] = list;
    list = rest;
    if (typeof s === "string" || "say" in s || "choice" in s) return false;
    if ("move" in s || "card" in s || "end" in s) return true;
    if ("puzzle" in s) {
      if (!facts.solved.includes(s.puzzle)) return false;
    } else if ("flag" in s) facts.flags.push(s.flag);
    else if ("ev" in s) facts.evidence.push(s.ev);
    else if ("an" in s) facts.anomalies.push(s.an);
    else if ("if" in s) list = [...(test(s.if, facts) ? s.then : (s.else ?? [])), ...list];
    else if ("goto" in s) list = [...(CHAPTERS[g.chapter].scripts[s.goto] ?? []), ...list];
  }
  return false;
}

const FADE_MS = 420;

export function cutTo(action: () => void) {
  if (useUi.getState().fading) return; // a second click while the first cut runs
  if (reducedMotion()) return action();
  const card = useGame.getState().card;
  useUi.setState({ dark: true, instant: false, fading: true, card });
  setTimeout(() => {
    action();
    liftCurtain(220);
  }, FADE_MS);
}

/** Run `action`, behind a fade if what it starts is a cut. */
export function advanceThrough(next: Step[], action: () => void) {
  if (cutsAway(next)) cutTo(action);
  else action();
}
