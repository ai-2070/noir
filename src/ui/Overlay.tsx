/**
 * OWNER: the UI lane. Everything drawn over the canvas. Keyboard handling is
 * routed through ./keys so only one layer ever answers a key press.
 */
import { useEffect } from "react";
import { CasePanel, Journal } from "./CaseFile";
import { Corner, Help, Hotspots, Notices } from "./Hud";
import { Choices, Dialogue } from "./Narration";
import { StampSlam } from "./Passport";
import { PuzzleHost } from "./puzzles/PuzzleHost";
import { Curtain, End, Title } from "./Screens";

/**
 * `--ui` is the art pixel the interface is laid out in. It follows the window
 * only, so the zoom keys (which change `--px`) never push text off the screen.
 */
function useUnit() {
  useEffect(() => {
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      const lines = Math.min(window.innerHeight / 270, window.innerWidth / 440);
      const u = Math.max(2, Math.round(lines * dpr)) / dpr;
      document.documentElement.style.setProperty("--ui", `${u}px`);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
}

export function Overlay() {
  useUnit();
  return (
    <>
      <Hotspots />
      <CasePanel />
      <Dialogue />
      <Choices />
      <PuzzleHost />
      <Corner />
      <Title />
      <End />
      <Curtain />
      <Notices />
      <StampSlam />
      <Journal />
      <Help />
    </>
  );
}
