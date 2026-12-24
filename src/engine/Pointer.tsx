/**
 * The mouse. Click the floor to walk there, click a person or a thing to walk
 * up and examine it; hovering names what can be clicked. The keys keep working
 * beside it.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type Ref } from "react";
import * as THREE from "three";
import { activeActors, activeHotspots } from "../core/conditions";
import { useGame } from "../core/game";
import { clickTargets, pickTarget, type Target } from "../core/select";
import { isBusy } from "../core/store";
import type { Chapter, Hotspot, SetDef } from "../core/types";
import { useUi } from "../ui/state";
import { mouse } from "./input";
import { floorBounds } from "./nav";
import { C } from "./palette";
import { NO_OUTLINE } from "./PixelRenderer";
import { rig, worldToScreen } from "./rig";

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

/** The ray under a canvas position (CSS px), matching what the composite shows there. */
export function screenRay(x: number, y: number) {
  const qx = (x * rig.dpr) / rig.rtScale + rig.margin + rig.sub.x;
  const qy = ((rig.cssHeight - y) * rig.dpr) / rig.rtScale + rig.margin + rig.sub.y;
  ndc.set((qx / rig.rtSize.x) * 2 - 1, (qy / rig.rtSize.y) * 2 - 1);
  raycaster.setFromCamera(ndc, rig.camera);
  return raycaster.ray;
}

/** The floor point under the pointer, or null out in the void. */
function floorAt(def: SetDef, x: number, y: number) {
  const { origin, direction } = screenRay(x, y);
  if (direction.y >= 0) return null;
  const on = (h: number) => {
    const d = (h - origin.y) / direction.y;
    return { x: origin.x + direction.x * d, z: origin.z + direction.z * d };
  };
  let p = on(0);
  const h = def.heightAt?.(p.x, p.z);
  if (h) p = on(h);
  const b = floorBounds(def.colliders);
  return p.x > b.minX && p.x < b.maxX && p.z > b.minZ && p.z < b.maxZ ? p : null;
}

/** Nothing on screen is waiting for the player. */
function free() {
  const g = useGame.getState();
  const ui = useUi.getState();
  return g.phase === "play" && !isBusy(g) && !g.journalOpen && !g.view && !ui.help && !ui.fading;
}

/** What is under the pointer. */
function hit(def: SetDef, chapter: Chapter, x: number, y: number): { target: Target; hotspot: Hotspot } | null {
  const g = useGame.getState();
  const hotspots = activeHotspots(chapter, g.set, g);
  const { origin, direction } = screenRay(x, y);
  const target = pickTarget(
    clickTargets(hotspots, def.spots, activeActors(chapter, g.set, g)),
    origin.toArray(),
    direction.toArray(),
  );
  const hotspot = target && hotspots.find((h) => h.id === target.id);
  return target && hotspot ? { target, hotspot } : null;
}

/** The "E" prompt is a button too. */
function onPrompt(x: number, y: number) {
  const el = document.querySelector(".prompt:not([data-hover]) .prompt-inner");
  if (!el || getComputedStyle(el).visibility === "hidden") return false;
  const r = el.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

const DOUBLE_MS = 350;

/** A ring of pixels lying on the floor. */
function Ring({ color, inner, outer, mesh }: { color: string; inner: number; outer: number; mesh: Ref<THREE.Mesh> }) {
  return (
    <mesh ref={mesh} rotation-x={-Math.PI / 2} visible={false} renderOrder={2}>
      <ringGeometry args={[inner, outer, 16]} />
      <meshBasicMaterial color={color} transparent opacity={0.85} depthWrite={false} />
    </mesh>
  );
}

export function Pointer({ def, chapter }: { def: SetDef; chapter: Chapter }) {
  const canvas = useThree((s) => s.gl.domElement);
  const at = useRef<{ x: number; y: number } | null>(null);
  const label = useRef<HTMLDivElement | null>(null);
  const goal = useRef<THREE.Mesh>(null);
  const under = useRef<THREE.Mesh>(null);

  useEffect(() => {
    goal.current?.layers.set(NO_OUTLINE);
    under.current?.layers.set(NO_OUTLINE);
    // the hover name, in the same frame as the E prompt
    const el = document.createElement("div");
    el.className = "prompt";
    el.dataset.hover = "";
    const inner = document.createElement("div");
    inner.className = "prompt-inner";
    el.append(inner);
    canvas.closest(".game-root")?.append(el);
    label.current = el;
    return () => {
      el.remove();
      canvas.style.cursor = "";
    };
  }, [canvas]);

  useEffect(() => {
    let lastClick = 0;
    const move = (e: PointerEvent) => {
      at.current = { x: e.offsetX, y: e.offsetY };
    };
    const leave = () => {
      at.current = null;
    };
    const down = (e: PointerEvent) => {
      move(e);
      if (e.button !== 0 || !free()) return;
      const run = e.timeStamp - lastClick < DOUBLE_MS;
      lastClick = e.timeStamp;
      const nearby = useGame.getState().nearby;
      if (nearby && onPrompt(e.clientX, e.clientY)) {
        mouse.order = { hotspot: nearby, run };
        return;
      }
      const found = hit(def, chapter, e.offsetX, e.offsetY);
      if (found) mouse.order = { hotspot: found.hotspot.id, run };
      else {
        const p = floorAt(def, e.offsetX, e.offsetY);
        if (p) mouse.order = { x: p.x, z: p.z, run };
      }
    };
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointerleave", leave);
    return () => {
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, [canvas, def, chapter]);

  const screen = useRef(new THREE.Vector3());
  const point = useRef({ x: 0, y: 0 }).current;

  useFrame(({ clock }) => {
    const p = at.current;
    const open = free();
    const found = p && open ? hit(def, chapter, p.x, p.y) : null;
    const nearby = useGame.getState().nearby;
    const onE = !!p && open && !!nearby && onPrompt(p.x, p.y);
    canvas.style.cursor = found || onE ? "pointer" : "";

    // a ring under the person or thing on the floor that would be picked
    const ring = under.current;
    if (ring) {
      const spot = found && def.spots[found.hotspot.at];
      const g = useGame.getState();
      const person = found && activeActors(chapter, g.set, g).find((a) => a.at === found.hotspot.at);
      ring.visible = !!spot && !!person && person.pose !== "lie" && person.pose !== "climb";
      if (spot) ring.position.set(spot.pos.x, (def.heightAt?.(spot.pos.x, spot.pos.z) ?? 0) + 0.05, spot.pos.z);
    }

    const mark = goal.current;
    if (mark) {
      const to = mouse.heading;
      mark.visible = !!to;
      if (to) {
        mark.position.set(to.x, (def.heightAt?.(to.x, to.z) ?? 0) + 0.06, to.z);
        mark.scale.setScalar(clock.elapsedTime % 0.6 < 0.3 ? 1 : 0.8);
      }
    }

    const el = label.current;
    if (!el) return;
    // the thing already in reach has its own prompt
    if (!found || found.hotspot.id === nearby) {
      el.style.visibility = "hidden";
      return;
    }
    const inner = el.firstElementChild as HTMLElement;
    if (inner.textContent !== found.hotspot.label) inner.textContent = found.hotspot.label;
    worldToScreen(screen.current.set(...found.target.label), point);
    const { x, y } = point;
    const px = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--px")) || 1;
    el.style.transform = `translate(${Math.round(x / px) * px}px, ${Math.round(y / px) * px}px)`;
    el.style.visibility = "visible";
  });

  return (
    <>
      <Ring mesh={goal} color={C.brass3} inner={0.22} outer={0.36} />
      <Ring mesh={under} color={C.brass2} inner={0.62} outer={0.76} />
    </>
  );
}
