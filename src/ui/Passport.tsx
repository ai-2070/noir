/** The passport page in the file, and the stamp that slams down when a city is earned. */
import { CHAPTERS } from "../content/registry";
import { useGame } from "../core/game";
import type { ChapterId, StampId } from "../core/types";
import { useUi } from "./state";
import { T } from "./text";

const STAMPS: { id: StampId; chapter: ChapterId; ink: string }[] = [
  { id: "ISZTAMBUL", chapter: "ch03", ink: "teal" },
  { id: "KAIRÓ", chapter: "ch04", ink: "red" },
  { id: "B. AIRES", chapter: "ch05", ink: "green" },
  { id: "TOKIÓ", chapter: "ch06", ink: "violet" },
];

function Stamp({ id }: { id: StampId }) {
  const s = STAMPS.find((x) => x.id === id)!;
  return (
    <div className={`stamp ${s.ink}`}>
      <strong>{s.id}</strong>
      <small>{CHAPTERS[s.chapter].dateline}</small>
    </div>
  );
}

export function Passport() {
  const stamps = useGame((s) => s.stamps);
  return (
    <>
      <h3>{T.passport}</h3>
      <div className="passport">
        {STAMPS.map((s) => (
          <div key={s.id} className="passport-slot">
            {stamps.includes(s.id) ? <Stamp id={s.id} /> : <span>{T.noStamp}</span>}
          </div>
        ))}
      </div>
    </>
  );
}

export function StampSlam() {
  const stamp = useUi((s) => s.stamp);
  if (!stamp) return null;
  return (
    <div className="slam" key={stamp.key} role="status">
      <div className="slam-page">
        <div className="slam-label">{T.newStamp}</div>
        <Stamp id={stamp.id} />
      </div>
    </div>
  );
}
