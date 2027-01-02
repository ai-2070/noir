/** Interrogation: mark the lie, then lay the thing that breaks it on the table. */
import { useEffect, useState } from "react";
import { NAMES } from "../../../content/cast";
import { CHAPTERS } from "../../../content/registry";
import { useGame } from "../../../core/game";
import type { CharacterId, PuzzleDef } from "../../../core/types";
import { sfx } from "../../../engine/audio";
import { useAnime } from "../../anime/look";
import { mug } from "../../anime/mug";
import { Actions, Check } from "../Actions";
import { portrait } from "../../portrait";
import { Portrait } from "../art";
import { useFrame } from "../frame";
import { checkPresent, evidencePool } from "../logic";
import { evidenceDef } from "../Paper";

const NONE: number[] = [];

/** The same face as in the dialogue box, rendered from the 3D model; painted if that fails. */
function Suspect({ who, shaken }: { who: CharacterId; shaken: boolean }) {
  const anime = useAnime();
  const [face] = useState(() => (anime ? mug(who) : portrait(who)));
  if (!face) return <Portrait who={who} shaken={shaken} />;
  return (
    <span className={`pz-mug${shaken ? " shaken" : ""}`}>
      <img src={face} alt="" />
    </span>
  );
}

export function Present({ def }: { def: Extract<PuzzleDef, { kind: "present" }> }) {
  const { id, fail, say, win, solved, given } = useFrame();
  const owned = useGame((s) => s.evidence);
  // rounds already won are in the save: closing the tab does not start the questioning over
  const won = useGame((s) => s.partial[id]) ?? NONE;
  const keep = useGame((s) => s.keepPart);
  const [round, setRound] = useState(() => {
    let i = 0;
    while (i < def.rounds.length - 1 && won.includes(i)) i++;
    return i;
  });
  const [picked, setStatement] = useState<number | null>(null);
  const [laid, setProof] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caught, setBroken] = useState(() => won.includes(round));
  const r = def.rounds[round];
  // the answer to this round, laid out as if the player had found it
  const answer = r.evidence.find((id) => owned.includes(id)) ?? r.evidence[0];
  const broken = given || caught;
  const statement = broken ? r.lie : picked;
  const proof = given ? answer : (laid ?? (caught ? answer : null));
  const chapter = useGame((s) => s.chapter);
  const pool = evidencePool(owned, def.rounds, Object.keys(CHAPTERS[chapter].evidence));
  const shown = preview ?? proof;

  // the proof that did it must be in view, should the list ever have to scroll
  useEffect(() => {
    if (broken) document.querySelector(`.pz-panel [data-proof="${proof}"]`)?.scrollIntoView({ block: "nearest" });
  }, [broken, proof]);

  const focusLater = (selector: string) =>
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`.pz-panel ${selector}`)?.focus());

  const present = () => {
    if (statement === null || proof === null || broken || solved) return;
    if (!checkPresent(r, statement, proof)) return fail(r.fail);
    sfx("lock");
    say(null);
    keep(id, round);
    setBroken(true);
    focusLater("[data-next]");
  };

  const next = () => {
    if (round + 1 >= def.rounds.length) return win();
    sfx("page");
    setRound(round + 1);
    setStatement(null);
    setProof(null);
    setPreview(null);
    setBroken(false);
    focusLater("[data-statement]");
  };

  return (
    <div className="pz-present">
      <figure className="pz-suspect">
        <Suspect who={def.speaker} shaken={broken} />
        <figcaption>{def.name ?? NAMES[def.speaker]}</figcaption>
        {def.rounds.length > 1 && (
          <div className="pz-count">
            {round + 1} / {def.rounds.length}
          </div>
        )}
      </figure>
      <section className="pz-statements pz-scroll">
        <h4>Jegyzőkönyv</h4>
        {r.statements.map((text, i) => (
          <button
            key={`${round}:${text}`}
            className={`pz-statement${statement === i ? " on" : ""}${broken && i === r.lie ? " broken" : ""}`}
            aria-pressed={statement === i}
            data-statement
            data-autofocus={i === 0 || undefined}
            disabled={broken}
            onClick={() => {
              sfx("click");
              setStatement(i);
              focusLater("[data-proof]");
            }}
          >
            „{text}”
          </button>
        ))}
      </section>
      <section className="pz-proofs">
        <h4>Bizonyítékok</h4>
        <div className="pz-proof-list pz-scroll">
          {pool.map((item) => (
            <button
              key={item}
              className={`pz-item${proof === item ? " on" : ""}`}
              aria-pressed={proof === item}
              data-proof={item}
              disabled={broken}
              onFocus={() => setPreview(item)}
              onBlur={() => setPreview(null)}
              onClick={() => {
                sfx("click");
                setProof(item);
                if (statement !== null) focusLater("[data-check]");
              }}
            >
              {evidenceDef(item).name}
            </button>
          ))}
        </div>
      </section>
      {/* across the whole width, so two lines hold any exhibit; once he is caught, his answer */}
      {broken ? (
        <p className="pz-reaction pz-scroll">{r.broken}</p>
      ) : (
        <p className="pz-proof-text pz-scroll">
          {shown ? evidenceDef(shown).text : "Válasszon egy tételt, és itt elolvashatja."}
        </p>
      )}
      {broken ? (
        <Actions>
          <button className="pz-btn" data-next data-check onClick={next}>
            Tovább
          </button>
        </Actions>
      ) : (
        <Check onClick={present} disabled={statement === null || proof === null}>
          Bemutatom
        </Check>
      )}
    </div>
  );
}
