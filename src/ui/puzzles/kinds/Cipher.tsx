/** A coded telegram, a pencil line and a typewriter's keys for those who would rather click. */
import { useRef, useState } from "react";
import type { PuzzleDef } from "../../../core/types";
import { sfx } from "../../../engine/audio";
import { Check } from "../Actions";
import { useFrame, useKeys } from "../frame";
import { checkCipher } from "../logic";
import { Paper } from "../Paper";

const ROWS = ["0123456789ÖÜÓ", "QWERTZUIOPŐÚ", "ASDFGHJKLÉÁŰ", "ÍYXCVBNM-"];

export function Cipher({ def }: { def: Extract<PuzzleDef, { kind: "cipher" }> }) {
  const { fail, say, win, solved, given } = useFrame();
  const [own, setText] = useState("");
  const text = given ? def.answer : own;
  const input = useRef<HTMLInputElement>(null);
  const limit = Math.max(24, def.answer.length + 8);

  const edit = (next: (t: string) => string) => {
    if (solved || given) return;
    sfx("tick");
    say(null);
    setText((t) => next(t).slice(0, limit));
  };

  const attempt = () => {
    if (solved || given || !text.trim()) return;
    if (checkCipher(def.answer, text)) win();
    else {
      fail(def.fail);
      input.current?.select();
    }
  };

  useKeys((e, focused) => {
    const inField = focused === input.current;
    if (inField) {
      if (e.key !== "Enter") return false;
      if (!e.repeat) attempt();
      return true;
    }
    // typing works wherever the focus is
    if (e.key === "Enter" && !focused) {
      if (!e.repeat) attempt();
      return true;
    }
    if (e.key === "Backspace") {
      edit((t) => t.slice(0, -1));
      return true;
    }
    if (e.key.length === 1 && e.key !== "?" && (e.key !== " " || !focused)) {
      edit((t) => t + e.key.toLocaleUpperCase("hu"));
      return true;
    }
    return false;
  });

  return (
    <div className="pz-cipher pz-scroll">
      <div className="pz-cipher-papers">
        <Paper style="telegram">
          <p className="pz-code">{def.cipher}</p>
        </Paper>
        <p className="pz-clue">{def.clue}</p>
      </div>
      <input
        ref={input}
        className="pz-input"
        value={text}
        maxLength={limit}
        spellCheck={false}
        autoComplete="off"
        aria-label="A megfejtés"
        data-autofocus
        readOnly={given}
        onChange={(e) => edit(() => e.target.value)}
      />
      <div className="pz-keys">
        {ROWS.map((row, i) => (
          <div key={row}>
            {[...row].map((c) => (
              <button key={c} className="pz-key" onClick={() => edit((t) => t + c)}>
                {c}
              </button>
            ))}
            {i === ROWS.length - 1 && (
              <>
                <button className="pz-key wide" onClick={() => edit((t) => t + " ")}>
                  szóköz
                </button>
                <button className="pz-key wide" onClick={() => edit((t) => t.slice(0, -1))}>
                  törlés
                </button>
              </>
            )}
          </div>
        ))}
      </div>
      <Check onClick={attempt} disabled={!text.trim()}>
        Megfejtettem
      </Check>
    </div>
  );
}
