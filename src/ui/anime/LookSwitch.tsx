/** The choice of look on the title screen, over the key hints; the same row is in the help card. */
import { LOOKS, useLook } from "../../engine/look";
import { T } from "../text";
import { switchLook } from "./look";

export function LookSwitch() {
  const look = useLook((s) => s.look);
  return (
    <div className="corner-keys look-switch" role="group" aria-label={T.look}>
      <span>{T.look}</span>
      {LOOKS.map((l) => (
        <button
          key={l}
          tabIndex={-1}
          className={l === look ? "on" : ""}
          aria-pressed={l === look}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => switchLook(l)}
        >
          {T.looks[l]}
        </button>
      ))}
    </div>
  );
}
