/** A title card set as the eyecatch between two halves of an episode. */
import type { CSSProperties } from "react";
import { CHAPTERS } from "../../content/registry";
import { useGame } from "../../core/game";
import { CHAPTER_IDS } from "../../core/types";
import { T } from "../text";

/** Two lines for a long title; League Gothic's capitals are about 0.39 em wide. */
function measure(text: string) {
  const lines = text.length > 21 ? 2 : 1;
  const longest = Math.max(text.length / lines + (lines > 1 ? 3 : 0), 5);
  return Math.round(Math.min(lines > 1 ? 210 : 330, 1420 / (longest * 0.39)));
}

/** `waiting`: the card is up and can be dismissed, not just fading out with the curtain. */
export function Eyecatch({ title, sub, waiting }: { title: string; sub?: string; waiting: boolean }) {
  const chapter = useGame((s) => s.chapter);
  // only the chapter's own card is numbered; the ones inside it are scene titles
  const number = CHAPTERS[chapter].title === title ? CHAPTER_IDS.indexOf(chapter) + 1 : 0;
  // a dash between two cities stays at the end of its line
  const [head, ...rest] = title.replaceAll(" – ", "\u00a0– ").split(" — ");
  return (
    <div className="eyecatch" style={{ "--size": measure(head!) } as CSSProperties}>
      <div className="eyecatch-ink" aria-hidden />
      {number > 0 && (
        <div className="eyecatch-number" aria-hidden>
          {String(number).padStart(2, "0")}
        </div>
      )}
      <div className="eyecatch-line" aria-hidden />
      <div className="eyecatch-words">
        <h2>
          <span>{head}</span>
          {rest.length > 0 && (
            <>
              <i className="eyecatch-dash"> — </i>
              <small>{rest.join(" — ")}</small>
            </>
          )}
        </h2>
        {sub && <p>{sub}</p>}
      </div>
      {waiting && <span className="card-next">{T.cardNext}</span>}
    </div>
  );
}
