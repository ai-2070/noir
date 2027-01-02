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
import { setAmbience, setMuted, setTalking, unlockAudio } from "./audio";
import { held } from "./input";
import { loadModels } from "./models";
import { AnimeRenderer } from "./anime/AnimeRenderer";
import { fontsReady } from "./anime/letters";
import { isAnime, useLook } from "./look";
import { PixelRenderer } from "./PixelRenderer";
import { Pointer } from "./Pointer";
import { useQuality } from "./quality";
import { rig } from "./rig";
import { World } from "./World";

const FX_KEYS: Record<string, keyof Fx> = { Digit1: "pixel", Digit2: "outline", Digit3: "palette", Digit4: "dither" };

/** Movement, examine and view toggles. Dialogue, choices and puzzles listen for themselves. */
function useKeyboard() {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      unlockAudio();
      held.add(e.code);
      if (e.repeat || e.target instanceof HTMLInputElement) return;
      const g = useGame.getState();
      // zoom by the printed + and −: on a Hungarian keyboard [ ] are the Ő and Ú keys, and + is Shift+3
      if (!g.puzzle && !isAnime() && (e.key === "+" || e.key === "-")) return g.nudgeScale(e.key === "+" ? 1 : -1);
      // The picture switches answer only on the help card, which explains them: hit by
      // accident in play, or meant for a dialogue answer, they would just break the look.
      if (FX_KEYS[e.code]) {
        if (useUi.getState().help) g.toggleFx(FX_KEYS[e.code]);
        return;
      }
      // the size of the pixels, and there are none in the anime look
      if (/^Bracket(Left|Right)$/.test(e.code))
        return isAnime() ? undefined : g.nudgeScale(e.code === "BracketLeft" ? -1 : 1);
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
  const look = useLook((s) => s.look);
  const def = getSet(setId, variant, look);
  const key = `${look}:${setId}:${variant}`;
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
  const talk = useGame((s) => (s.dialogue?.who ? "voice" : s.dialogue || s.choice ? "text" : null));
  useEffect(() => setTalking(talk), [talk]);
  useEffect(() => {
    if (phase === "title") setAmbience("title");
    else setAmbience(getSet(setId, variant).ambience, `${setId}:${variant}`);
  }, [setId, variant, phase]);
  useEffect(() => setMuted(muted), [muted]);
}

/** Console and test handle, on when the page is opened with #dev. */
function useDevHandle() {
  useEffect(() => {
    if (!/^#(explore|dev)\b/.test(location.hash)) return;
    const jump = (id: ChapterId) => useGame.getState().jump(id);
    (window as unknown as { __noir: unknown }).__noir = {
      rig,
      quality: useQuality,
      look: useLook,
      game: useGame,
      jump,
      getSet,
      chapters: CHAPTERS,
    };
    // #dev=ch05 starts that chapter straight away
    const id = location.hash.split("=")[1] as ChapterId | undefined;
    if (id && id in CHAPTERS) jump(id);
  }, []);
}

function Playing() {
  useKeyboard();
  useAudio();
  useDevHandle();
  const look = useLook((s) => s.look);
  return (
    <div className="game-root">
      <Canvas
        className="game-canvas"
        shadows="basic"
        dpr={[1, 2]}
        flat
        gl={{ antialias: false, powerPreference: "high-performance" }}
      >
        {look === "anime" ? <AnimeRenderer /> : <PixelRenderer />}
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
    void Promise.all([loadModels(), fontsReady()]).then(() => setReady(true));
  }, []);
  return ready ? <Playing /> : <div className="game-loading">Előhívás…</div>;
}
