/** Lay the papers side by side and pencil-mark whatever does not fit. */
import { useState } from "react";
import type { PuzzleDef } from "../../../core/types";
import { sfx } from "../../../engine/audio";
import { Check } from "../Actions";
import { useFrame } from "../frame";
import { checkCompare } from "../logic";
import { Paper } from "../Paper";

export function Compare({ def }: { def: Extract<PuzzleDef, { kind: "compare" }> }) {
  const { fail, say, win, solved, given } = useFrame();
  const [own, setMarked] = useState<string[]>([]);
  const marked = given ? def.wrong : own;

  const lengths = def.docs.map((doc) => doc.lines.reduce((n, l) => n + l.text.length, 0));
  const shortest = Math.min(...lengths);

  const toggle = (line: string) => {
    if (solved || given) return;
    sfx("click");
    say(null);
    setMarked((m) => (m.includes(line) ? m.filter((x) => x !== line) : [...m, line]));
  };

  return (
    <div className={`pz-compare docs-${def.docs.length}`}>
      {def.docs.map((doc, d) => (
        <div
          key={doc.title}
          className="pz-doc pz-scroll"
          style={{ "--long": Math.min(1.7, lengths[d]! / shortest) } as React.CSSProperties}
        >
          <Paper style={doc.style} title={doc.title}>
            {doc.lines.map((l, i) => (
              <button
                key={l.id}
                className={`pz-line${marked.includes(l.id) ? " marked" : ""}`}
                aria-pressed={marked.includes(l.id)}
                data-line={l.id}
                data-autofocus={(d === 0 && i === 0) || undefined}
                onClick={() => toggle(l.id)}
              >
                {l.text}
              </button>
            ))}
          </Paper>
        </div>
      ))}
      <Check
        disabled={!marked.length}
        onClick={() => !solved && (checkCompare(def.wrong, marked) ? win() : fail(def.fail))}
      >
        Megjelöltem ({marked.length})
      </Check>
    </div>
  );
}
