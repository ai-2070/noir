/** Canvas, keyboard, mouse and overlay wiring. */
import { Canvas } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { CHAPTERS } from "../content/registry";
import { useGame } from "../core/game";
import { isBusy, type Fx } from "../core/store";
import type { ChapterId } from "../core/types";
import { getSet } from "../sets/registry";
import { Overlay } from "../ui/Overlay";
import { useUi } from "../ui/state";
import { Npcs, Player } from "./Actors";
import { setAmbience, setMuted, unlockAudio } from "./audio";
import { held } from "./input";
import { loadModels } from "./models";
import { PixelRenderer } from "./PixelRenderer";
import { Pointer } from "./Pointer";
import { rig } from "./rig";
import { World } from "./World";

const FX_KEYS: Record<string, keyof Fx> = { Digit1: "pixel", Digit2: "outline", Digit3: "palette", Digit4: "dither" };
/** A number key this soon after something that takes numbers has closed was still meant for it. */
const FX_SETTLE_MS = 1500;

/** Movement, examine and view toggles. Dialogue, choices and puzzles listen for themselves. */
function useKeyboard() {
  useEffect(() => {
    let closedAt = -Infinity;
    const stop = useGame.subscribe((s, prev) => {
      if ((prev.choice && !s.choice) || (prev.puzzle && !s.puzzle)) closedAt = performance.now();
    });
    const down = (e: KeyboardEvent) => {
      unlockAudio();
      held.add(e.code);
      if (e.repeat || e.target instanceof HTMLInputElement) return;
      const g = useGame.getState();
      // zoom by the printed + and −: on a Hungarian keyboard [ ] are the Ő and Ú keys, and + is Shift+3
      if (!g.puzzle && (e.key === "+" || e.key === "-")) return g.nudgeScale(e.key === "+" ? 1 : -1);
      // Number keys pick dialogue answers and type lock codes: a press meant for those, or a
      // moment early for them, must not change the picture. The help card tries them out.
      if (FX_KEYS[e.code]) {
        const free = g.phase === "play" && !isBusy(g) && performance.now() - closedAt > FX_SETTLE_MS;
        if (useUi.getState().help || free) g.toggleFx(FX_KEYS[e.code]);
        return;
      }
      if (e.code === "BracketLeft") return g.nudgeScale(-1);
      if (e.code === "BracketRight") return g.nudgeScale(1);
      if (e.code === "KeyM" && !g.puzzle) return g.toggleMute();
      if (g.phase === "play" && !g.puzzle && (e.code === "KeyJ" || e.code === "Tab")) {
        e.preventDefault();
        return g.toggleJournal();
      }
      if (e.code === "Escape" && g.journalOpen) return g.toggleJournal(false);
      if (e.code === "KeyE" && g.phase === "play" && !isBusy(g) && g.nearby) g.interact(g.nearby);
    };
    const up = (e: KeyboardEvent) => held.delete(e.code);
    const blur = () => held.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    window.addEventListener("pointerdown", unlockAudio);
    return () => {
      stop();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      window.removeEventListener("pointerdown", unlockAudio);
    };
  }, []);
}

function Scene() {
  const setId = useGame((s) => s.set);
  const variant = useGame((s) => s.variant);
  const chapterId = useGame((s) => s.chapter);
  const view = useGame((s) => s.view);
  const chapter = CHAPTERS[chapterId];
  const def = getSet(setId, variant);
  const key = `${setId}:${variant}`;
  // the frame loop reads these; assigning during render keeps the first frame correct
  rig.set = def;
  rig.view = view ? (def.views?.[view] ?? null) : null;
  return (
    <>
      <World key={key} def={def} />
      <Player key={`player:${key}:${chapterId}`} def={def} chapter={chapter} who={chapter.player} />
      <Npcs key={`npcs:${key}:${chapterId}`} def={def} chapter={chapter} />
      <Pointer key={`mouse:${key}:${chapterId}`} def={def} chapter={chapter} />
    </>
  );
}

function useAudio() {
  const setId = useGame((s) => s.set);
  const variant = useGame((s) => s.variant);
  const phase = useGame((s) => s.phase);
  const muted = useGame((s) => s.muted);
  useEffect(() => {
    setAmbience(phase === "title" ? "title" : getSet(setId, variant).ambience);
  }, [setId, variant, phase]);
  useEffect(() => setMuted(muted), [muted]);
}

/** Console and test handle, on when the page is opened with #dev. */
function useDevHandle() {
  useEffect(() => {
    if (!location.hash.startsWith("#dev")) return;
    const jump = (id: ChapterId) => useGame.getState().jump(id);
    (window as unknown as { __noir: unknown }).__noir = { rig, game: useGame, jump, getSet, chapters: CHAPTERS };
    // #dev=ch05 starts that chapter straight away
    const id = location.hash.split("=")[1] as ChapterId | undefined;
    if (id && id in CHAPTERS) jump(id);
  }, []);
}

function Playing() {
  useKeyboard();
  useAudio();
  useDevHandle();
  return (
    <div className="game-root">
      <Canvas
        className="game-canvas"
        shadows="basic"
        dpr={[1, 2]}
        flat
        gl={{ antialias: false, powerPreference: "high-performance" }}
      >
        <PixelRenderer />
        <Scene />
      </Canvas>
      <Overlay />
    </div>
  );
}

/** Models parse asynchronously; nothing is built before they are in. */
export default function Game() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void loadModels().then(() => setReady(true));
  }, []);
  return ready ? <Playing /> : <div className="game-loading">Előhívás…</div>;
}
