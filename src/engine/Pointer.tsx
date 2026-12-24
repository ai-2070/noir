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
import { doubled, mouse, type Click, type Order } from "./input";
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

/** Is the point (page px) on this piece of the overlay, and can it be seen? */
function over(el: Element | null, x: number, y: number) {
  if (!el || getComputedStyle(el).visibility === "hidden") return false;
  const r = el.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

/** The "E" prompt and the "what now?" arrow are buttons too. Which hotspot they stand for. */
function marked(x: number, y: number) {
  const nearby = useGame.getState().nearby;
  if (nearby && over(document.querySelector(".prompt:not([data-hover]) .prompt-inner"), x, y)) return nearby;
  const arrow = document.querySelector<HTMLElement>(".way:not(.gone)");
  return arrow && over(arrow.firstElementChild, x, y) ? (arrow.dataset.hotspot ?? null) : null;
}

/** A click this soon after the screen was busy is the tail of the click that closed it. */
const SETTLE_MS = 350;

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
  /** When something on screen last wanted the mouse. */
  const taken = useRef(-Infinity);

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
    let last: Click | null = null;
    const move = (e: PointerEvent) => {
      at.current = { x: e.offsetX, y: e.offsetY };
    };
    const leave = () => {
      at.current = null;
    };
    const ask = (x: number, y: number, pageX: number, pageY: number): Order | null => {
      const id = marked(pageX, pageY) ?? hit(def, chapter, x, y)?.hotspot.id;
      if (id) return { hotspot: id, run: false };
      const p = floorAt(def, x, y);
      return p && { x: p.x, z: p.z, run: false };
    };
    const down = (e: PointerEvent) => {
      move(e);
      if (e.button !== 0 || !free() || e.timeStamp - taken.current < SETTLE_MS) return;
      const again = doubled(last, e.timeStamp, e.offsetX, e.offsetY);
      const order = again ?? ask(e.offsetX, e.offsetY, e.clientX, e.clientY);
      if (!order) return;
      last = { at: e.timeStamp, x: e.offsetX, y: e.offsetY, order };
      mouse.order = order;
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
    if (!open) taken.current = performance.now();
    const found = p && open ? hit(def, chapter, p.x, p.y) : null;
    const nearby = useGame.getState().nearby;
    const onMark = !!p && open && !!marked(p.x, p.y);
    canvas.style.cursor = found || onMark ? "pointer" : "";

    // a ring under the person who would be picked
    const ring = under.current;
    if (ring) {
      const feet = found?.target.feet;
      ring.visible = !!feet;
      if (feet) ring.position.set(feet[0], (def.heightAt?.(feet[0], feet[2]) ?? 0) + 0.05, feet[2]);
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
