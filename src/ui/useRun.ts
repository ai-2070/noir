import { useEffect, useState } from "react";
import { reducedMotion } from "./keys";

/** 0 to 1 over `ms`, in coarse steps like the rest of the picture. */
export function useRun(ms: number) {
  const [t, setT] = useState(() => (reducedMotion() ? 1 : 0));
  useEffect(() => {
    if (reducedMotion()) return;
    const start = performance.now();
    const id = setInterval(() => {
      const n = Math.min(1, (performance.now() - start) / ms);
      setT(n);
      if (n >= 1) clearInterval(id);
    }, 50);
    return () => clearInterval(id);
  }, [ms]);
  return t;
}
