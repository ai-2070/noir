/** Documents that look like the paper they are, and the case file reader. */
import { useState, type ReactNode } from "react";
import { ANOMALIES } from "../../content/canon";
import { CHAPTERS } from "../../content/registry";
import { useGame } from "../../core/game";
import type { Doc, EvidenceDef } from "../../core/types";
import { PhotoPrint } from "./art";

const KICKER: Record<Doc["style"], string> = {
  paper: "",
  fax: "Telefax",
  receipt: "Nyugta",
  passport: "Útlevél",
  // ruled paper: a comparison, a witness's notes, a guest book; the title says which
  ledger: "",
  photo: "Fénykép",
  telegram: "Távirat",
};

export function Paper({ style, title, children }: { style: Doc["style"]; title?: string; children: ReactNode }) {
  const kicker = KICKER[style];
  const echoed = title?.toLocaleLowerCase("hu").includes(kicker.toLocaleLowerCase("hu"));
  return (
    <article className={`pz-paper pz-${style}`}>
      <div className="pz-sheet">
        {kicker && !(title && echoed) && <div className="pz-paper-kicker">{kicker}</div>}
        {style === "photo" && <PhotoPrint seed={title ?? "photo"} />}
        {title && <h3>{title}</h3>}
        {children}
      </div>
    </article>
  );
}

export function evidenceDef(id: string): EvidenceDef {
  for (const chapter of Object.values(CHAPTERS)) {
    const def = chapter.evidence[id];
    if (def) return def;
  }
  return { name: id, text: "" };
}

/** Everything collected so far, newest first, plus the anomalies that have surfaced. */
export function CaseFile({ onClose }: { onClose: () => void }) {
  const evidence = useGame((s) => s.evidence);
  const anomalies = useGame((s) => s.anomalies);
  const entries = [
    ...anomalies.map((a) => ({ key: a, name: "Ami nem illik a képbe", text: ANOMALIES[a], odd: true })),
    ...evidence.toReversed().map((id) => ({ key: id, ...evidenceDef(id), odd: false })),
  ];
  const [selected, setSelected] = useState(0);
  const entry = entries[selected];
  return (
    <div className="pz-file" role="dialog" aria-label="Az akta">
      <div className="pz-file-list pz-scroll">
        {entries.map((e, i) => (
          <button
            key={e.key}
            className={`pz-item${e.odd ? " odd" : ""}${i === selected ? " on" : ""}`}
            data-autofocus={i === 0 || undefined}
            autoFocus={i === 0}
            onFocus={() => setSelected(i)}
            onClick={() => setSelected(i)}
          >
            {e.name}
          </button>
        ))}
      </div>
      <Paper style="paper" title={entry?.name ?? "Az akta"}>
        <p className="pz-file-text">{entry?.text ?? "Még nincs benne semmi."}</p>
      </Paper>
      <button className="pz-btn pz-file-close" autoFocus={!entries.length} onClick={onClose}>
        Vissza a rejtvényhez <kbd>Esc</kbd>
      </button>
    </div>
  );
}
