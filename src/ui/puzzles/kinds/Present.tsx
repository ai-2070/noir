/** Interrogation: mark the lie, then lay the thing that breaks it on the table. */
import { useEffect, useState } from "react";
import { NAMES } from "../../../content/cast";
import { CHAPTERS } from "../../../content/registry";
import { useGame } from "../../../core/game";
import type { PuzzleDef } from "../../../core/types";
import { sfx } from "../../../engine/audio";
import { Actions, Check } from "../Actions";
import { Portrait } from "../art";
import { useFrame } from "../frame";
import { checkPresent, evidencePool } from "../logic";
import { evidenceDef } from "../Paper";

export function Present({ def }: { def: Extract<PuzzleDef, { kind: "present" }> }) {
  const { fail, say, win, solved, given } = useFrame();
  const owned = useGame((s) => s.evidence);
  const [round, setRound] = useState(0);
  const [picked, setStatement] = useState<number | null>(null);
  const [laid, setProof] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caught, setBroken] = useState(false);
  const r = def.rounds[round];
  // the answer to this round, laid out as if the player had found it
  const answer = r.evidence.find((id) => owned.includes(id)) ?? r.evidence[0];
  const statement = given ? r.lie : picked;
  const proof = given ? answer : laid;
  const broken = given || caught;
  const chapter = useGame((s) => s.chapter);
  const pool = evidencePool(owned, def.rounds, Object.keys(CHAPTERS[chapter].evidence));
  const shown = preview ?? proof;

  // the answer and the reaction to it must be in view, however long the lists are
  useEffect(() => {
    if (!broken) return;
    for (const selector of [`[data-proof="${proof}"]`, ".pz-reaction"])
      document.querySelector(`.pz-panel ${selector}`)?.scrollIntoView({ block: "nearest" });
  }, [broken, proof]);

  const focusLater = (selector: string) =>
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`.pz-panel ${selector}`)?.focus());

  const present = () => {
    if (statement === null || proof === null || broken || solved) return;
    if (!checkPresent(r, statement, proof)) return fail(r.fail);
    sfx("lock");
    say(null);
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
        <Portrait who={def.speaker} shaken={broken} />
        <figcaption>{NAMES[def.speaker]}</figcaption>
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
        {broken && <p className="pz-reaction">{r.broken}</p>}
      </section>
      <section className="pz-proofs">
        <h4>Bizonyítékok</h4>
        <div className="pz-proof-list pz-scroll">
          {pool.map((id) => (
            <button
              key={id}
              className={`pz-item${proof === id ? " on" : ""}`}
              aria-pressed={proof === id}
              data-proof={id}
              disabled={broken}
              onFocus={() => setPreview(id)}
              onBlur={() => setPreview(null)}
              onClick={() => {
                sfx("click");
                setProof(id);
                if (statement !== null) focusLater("[data-check]");
              }}
            >
              {evidenceDef(id).name}
            </button>
          ))}
        </div>
        <p className="pz-proof-text pz-scroll">
          {shown ? evidenceDef(shown).text : "Válasszon egy tételt, és itt elolvashatja."}
        </p>
      </section>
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
