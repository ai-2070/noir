import { useState } from "react";
import type { PuzzleDef } from "../../../core/types";
import { useFrame, useKeys } from "../frame";
import { checkQuiz } from "../logic";

export function Quiz({ def }: { def: Extract<PuzzleDef, { kind: "quiz" }> }) {
  const { fail, win, solved } = useFrame();
  const [struck, setStruck] = useState<number[]>([]);
  const [right, setRight] = useState<number | null>(null);

  const pick = (i: number) => {
    if (solved) return;
    if (checkQuiz(def.options, i)) {
      setRight(i);
      win();
    } else {
      setStruck((s) => (s.includes(i) ? s : [...s, i]));
      fail(def.options[i].fail ?? "Nem ez az. Gondolja végig újra.");
    }
  };

  useKeys((e) => {
    const n = Number(e.key);
    if (!Number.isInteger(n) || n < 1 || n > def.options.length) return false;
    if (!e.repeat) pick(n - 1);
    return true;
  });

  return (
    <div className="pz-quiz pz-scroll">
      <p className="pz-question">{def.question}</p>
      <div className={`pz-options${def.options.some((o) => o.text.length > 52) ? " single" : ""}`}>
        {def.options.map((o, i) => (
          <button
            key={o.text}
            className={`pz-card${struck.includes(i) ? " struck" : ""}${right === i ? " right" : ""}`}
            data-autofocus={i === 0 || undefined}
            onClick={() => pick(i)}
          >
            <span className="pz-num">{i + 1}</span>
            <span>{o.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
