/** What flies in over the scene in the anime look: the anomaly's cut-in, and slips for new evidence. */
import { useEffect, useState } from "react";
import { ANOMALIES } from "../../content/canon";
import type { AnomalyId } from "../../core/types";
import { T } from "../text";
import { focusLines, speedLines } from "./lines";

const FLYING = speedLines(2400, 340, 90, 77);
const FLYING_BACK = speedLines(2400, 340, 46, 5);
const FOCUS = focusLines(1000, 340, 120, 19);

/** How long the band is up. anime.css divides it among coming, standing and going. */
export const CUTIN_MS = 3600;

/**
 * An anomaly found: one inverted flash, and a band torn across the picture with the thing
 * that does not fit. It catches no clicks and stops no keys.
 *
 * `#cutin-eyes` is a place for a live strip of the detective's eyes: a canvas put into it
 * fills it, leaning with the band, and the drawn lines give way (anime.css). Without one
 * the focus lines are the picture.
 */
function AnomalyCut({ id }: { id: AnomalyId }) {
  const [up, setUp] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setUp(false), CUTIN_MS);
    return () => clearTimeout(t);
  }, []);
  if (!up) return null;
  return (
    <div className="cutin" role="status">
      <div className="cutin-flash" />
      <div className="cutin-band">
        <svg className="cutin-far" viewBox="0 0 2400 340" preserveAspectRatio="none" aria-hidden>
          <path d={FLYING_BACK} />
        </svg>
        <div className="cutin-stage">
          <div id="cutin-eyes" />
          <svg className="cutin-focus" viewBox="0 0 1000 340" preserveAspectRatio="none" aria-hidden>
            <path d={FOCUS} />
          </svg>
        </div>
        <svg className="cutin-near" viewBox="0 0 2400 340" preserveAspectRatio="none" aria-hidden>
          <path d={FLYING} />
        </svg>
        <div className="cutin-words">
          <small>{T.mismatch}</small>
          <strong>{ANOMALIES[id]}</strong>
        </div>
      </div>
    </div>
  );
}

/** „Az aktába került: …” as a slip of paper: what happened small, what was found large. */
function Slip({ text }: { text: string }) {
  const cut = text.indexOf(": ");
  return (
    <div className="toast">
      {cut > 0 && <small>{text.slice(0, cut + 1)} </small>}
      {cut > 0 ? text.slice(cut + 2) : text}
    </div>
  );
}

export function AnimeNotices({
  toasts,
  banner,
  puzzle,
}: {
  toasts: readonly { text: string; key: number }[];
  banner: { id: AnomalyId; key: number } | null;
  /** A puzzle is open: the slips keep to its corner, and the cut-in stays away. */
  puzzle: boolean;
}) {
  return (
    <>
      {banner && !puzzle && <AnomalyCut key={banner.key} id={banner.id} />}
      <div className={puzzle ? "notices aside" : "notices"} role="status">
        {toasts.map((t) => (
          <Slip key={t.key} text={t.text} />
        ))}
      </div>
    </>
  );
}
