import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import type { SetDef } from "../core/types";
import { sfx } from "./audio";
import { buildEffect, dropEffect, puffs, tick } from "./effects";
import { blow } from "./weather";

/** The set's wind and everything it moves. */
export function WorldEffects({ def }: { def: SetDef }) {
  const list = useMemo(() => (def.fx ?? []).map((d) => buildEffect(d, () => sfx("wings"))), [def]);
  useEffect(() => () => list.forEach(dropEffect), [list]);
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    blow(def.wind, t, dt);
    tick(t);
    for (const e of list) e.update?.(t, dt);
  });
  return (
    <>
      {list.map((e, i) => (
        <primitive key={i} object={e.object} />
      ))}
      <primitive object={puffs} />
    </>
  );
}
