/** The player and everyone else: posing and animating the character rigs. */
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { activeActors, activeHotspots } from "../core/conditions";
import { useGame } from "../core/game";
import { isBusy } from "../core/store";
import type { ActorPlacement, Chapter, CharacterId, Pose, SetDef } from "../core/types";
import { sfx } from "./audio";
import { resolve } from "./collision";
import { axis } from "./input";
import type { AABB } from "./kit";
import { makeCharacter, type CharacterRig, type Joint } from "./models";
import { C } from "./palette";
import { NO_OUTLINE } from "./PixelRenderer";
import { rig } from "./rig";

const damp = (a: number, b: number, lambda: number, dt: number) =>
  THREE.MathUtils.lerp(a, b, 1 - Math.exp(-lambda * dt));
const HIP = 1.45;
const WALK = 5.8;
const RUN = 9.5;

function turnToward(a: number, b: number, maxStep: number) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + THREE.MathUtils.clamp(d, -maxStep, maxStep);
}

/** Set one joint's rotation about X (negative swings the limb forward). */
function bend(c: CharacterRig, j: Joint, x: number, z = 0) {
  const node = c.joints[j];
  if (node) node.rotation.set(x, 0, z);
}

/** Soft contact shadow; dithered by the palette pass, never outlined. */
function BlobShadow({ radius = 0.6, opacity = 0.45 }: { radius?: number; opacity?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useEffect(() => ref.current?.layers.set(NO_OUTLINE), []);
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} position-y={0.03} renderOrder={1}>
      <circleGeometry args={[radius, 12]} />
      <meshBasicMaterial color={C.ink0} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Player
// ---------------------------------------------------------------------------

export function Player({ def, chapter, who }: { def: SetDef; chapter: Chapter; who: CharacterId }) {
  const character = useMemo(() => makeCharacter(who), [who]);
  const root = useRef<THREE.Group>(null);
  const st = useRef({
    pos: new THREE.Vector3(),
    yaw: Math.PI,
    yawTarget: Math.PI,
    dir: new THREE.Vector2(0, -1),
    speed: 0,
    phase: 0,
    spawnSeq: -1,
    lastStep: 0,
  });

  useFrame(({ clock }, delta) => {
    const g = useGame.getState();
    const dt = Math.min(delta, 1 / 20);
    const s = st.current;
    if (s.spawnSeq !== g.spawnSeq) {
      const sp = def.spawns[g.spawn] ?? def.spawns.default;
      s.spawnSeq = g.spawnSeq;
      s.pos.set(sp.x, def.heightAt?.(sp.x, sp.z) ?? 0, sp.z);
      s.yaw = s.yawTarget = sp.yaw ?? Math.PI;
      s.speed = 0;
      rig.target.copy(s.pos);
      rig.snap = true;
    }
    if (rig.warp) {
      s.pos.copy(rig.warp);
      rig.warp = null;
      rig.target.copy(s.pos);
      rig.snap = true;
    }

    const free = g.phase === "play" && !isBusy(g) && !g.journalOpen && !g.view;
    const a = free ? axis() : { x: 0, z: 0, run: false };
    const len = Math.hypot(a.x, a.z);
    if (len > 0) {
      s.dir.set(a.x / len, a.z / len);
      s.yawTarget = Math.atan2(s.dir.x, s.dir.y);
    }
    s.speed = damp(s.speed, len > 0 ? (a.run ? RUN : WALK) : 0, 12, dt);
    const step = s.speed * dt;

    const boxes: AABB[] = def.colliders.slice();
    for (const p of activeActors(chapter, g.set, g)) {
      const spot = def.spots[p.at];
      if (spot) {
        const r = p.pose === "lie" ? 0.9 : 0.45;
        boxes.push({ minX: spot.pos.x - r, maxX: spot.pos.x + r, minZ: spot.pos.z - 0.45, maxZ: spot.pos.z + 0.45 });
      }
    }
    const [nx, nz] = resolve(s.pos.x + s.dir.x * step, s.pos.z + s.dir.y * step, 0.45, boxes);
    s.pos.x = nx;
    s.pos.z = nz;
    s.pos.y = damp(s.pos.y, def.heightAt?.(nx, nz) ?? 0, 18, dt);
    s.yaw = turnToward(s.yaw, s.yawTarget, 11 * dt);

    // walk cycle, driven by distance so feet don't skate
    s.phase += step * 1.15;
    const k = Math.min(1, s.speed / WALK);
    const sw = Math.sin(s.phase);
    const cs = Math.cos(s.phase);
    bend(character, "thighL", -sw * 0.6 * k);
    bend(character, "thighR", sw * 0.6 * k);
    bend(character, "shinL", Math.max(0, cs) * 0.8 * k);
    bend(character, "shinR", Math.max(0, -cs) * 0.8 * k);
    bend(character, "upperArmL", sw * 0.45 * k);
    bend(character, "upperArmR", -sw * 0.45 * k);
    bend(character, "foreArmL", -(0.12 + Math.max(0, -sw) * 0.35 * k));
    bend(character, "foreArmR", -(0.12 + Math.max(0, sw) * 0.35 * k));
    bend(character, "tail", 0.08 * k + Math.sin(s.phase * 2) * 0.03 * k);
    const hips = character.joints.hips;
    const rest = character.rest.hips;
    if (hips && rest) {
      const breathe = Math.sin(clock.elapsedTime * 1.6) * 0.012 * (1 - k);
      hips.position.y = rest.y + Math.abs(cs) * 0.09 * k + breathe;
    }
    bend(character, "torso", 0.06 * k);
    // one footfall each time the stride crosses over
    if (k > 0.5 && Math.sign(sw) !== s.lastStep) {
      s.lastStep = Math.sign(sw);
      sfx("footstep");
    }

    if (root.current) {
      root.current.visible = !g.view;
      root.current.position.copy(s.pos);
      root.current.rotation.y = s.yaw;
    }
    rig.target.copy(s.pos);

    // nearest hotspot, biased toward what the player is facing
    let best: string | null = null;
    if (free) {
      let bestScore = Infinity;
      const fx = Math.sin(s.yaw);
      const fz = Math.cos(s.yaw);
      for (const h of activeHotspots(chapter, g.set, g)) {
        const spot = def.spots[h.at];
        if (!spot) continue;
        const dx = spot.pos.x - s.pos.x;
        const dz = spot.pos.z - s.pos.z;
        const d = Math.hypot(dx, dz);
        if (d > spot.reach) continue;
        const score = d - (0.9 * (dx * fx + dz * fz)) / Math.max(d, 0.001);
        if (score < bestScore) {
          bestScore = score;
          best = h.id;
        }
      }
    }
    g.setNearby(best);
  });

  return (
    <group ref={root}>
      {/* a dim personal key light, so the lead never dissolves into the dark */}
      <pointLight position={[0.6, 4.2, 1.6]} color="#c9b48f" intensity={3.2} distance={5.5} decay={1.4} />
      <BlobShadow radius={0.7} />
      <primitive object={character.root} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Everyone else
// ---------------------------------------------------------------------------

/** Static part of a pose; animation is layered on top every frame. */
function applyPose(c: CharacterRig, pose: Pose) {
  const hips = c.joints.hips;
  const rest = c.rest.hips;
  if (pose === "sit" || pose === "desk") {
    if (hips && rest) hips.position.y = rest.y - (HIP - 1.15);
    // thighs slope down to the knee so the feet reach the floor from a 1.0 seat
    bend(c, "thighL", -1.15);
    bend(c, "thighR", -1.15);
    bend(c, "shinL", 1.15);
    bend(c, "shinR", 1.15);
    const arm = pose === "desk" ? -0.55 : -0.2;
    bend(c, "upperArmL", arm);
    bend(c, "upperArmR", arm);
    bend(c, "foreArmL", pose === "desk" ? -1.05 : -0.9);
    bend(c, "foreArmR", pose === "desk" ? -1.05 : -0.9);
  } else if (pose === "lean") {
    bend(c, "torso", 0.16);
    bend(c, "upperArmL", -0.4);
    bend(c, "foreArmL", -0.8);
  } else if (pose === "lie") {
    c.root.rotation.set(-Math.PI / 2, 0, 0);
    c.root.position.set(0, 0.32, 1.5);
    bend(c, "upperArmL", 0, -0.5);
    bend(c, "upperArmR", 0, 0.9);
    bend(c, "thighL", -0.25);
    bend(c, "shinL", 0.5);
  }
}

function Npc({ def, placement }: { def: SetDef; placement: ActorPlacement }) {
  const pose = placement.pose ?? "stand";
  const spot = def.spots[placement.at];
  const character = useMemo(() => {
    const c = makeCharacter(placement.who);
    applyPose(c, pose);
    return c;
  }, [placement.who, pose]);
  const look = useRef(0);

  useFrame(({ clock }, delta) => {
    if (!spot || pose === "lie") return;
    const t = clock.elapsedTime + spot.pos.x;
    const dt = Math.min(delta, 0.05);
    const p = rig.target;
    const near = Math.hypot(p.x - spot.pos.x, p.z - spot.pos.z) < 6;
    const speaking = useGame.getState().dialogue?.who === placement.who;
    let want = Math.sin(t * 0.4) * 0.08;
    if (near || speaking) {
      let d = Math.atan2(p.x - spot.pos.x, p.z - spot.pos.z) - spot.face;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      want = THREE.MathUtils.clamp(d, -0.9, 0.9);
    }
    look.current = damp(look.current, want, 4, dt);
    const head = character.joints.head;
    if (head) head.rotation.set(speaking ? Math.sin(t * 7) * 0.05 : 0, look.current, 0);
    const torso = character.joints.torso;
    if (torso) torso.scale.y = 1 + Math.sin(t * 1.5) * 0.008;
    if (pose === "stand" && speaking) bend(character, "foreArmR", -0.55 + Math.sin(t * 3.1) * 0.25);
    else if (pose === "stand") bend(character, "foreArmR", -0.1);
  });

  if (!spot) return null;
  const lift = def.heightAt?.(spot.pos.x, spot.pos.z) ?? 0;
  return (
    <group position={[spot.pos.x, pose === "lie" ? spot.pos.y : lift, spot.pos.z]} rotation-y={spot.face}>
      {pose !== "lie" && <BlobShadow radius={0.6} />}
      <primitive object={character.root} />
    </group>
  );
}

export function Npcs({ def, chapter }: { def: SetDef; chapter: Chapter }) {
  const set = useGame((s) => s.set);
  const flags = useGame((s) => s.flags);
  const evidence = useGame((s) => s.evidence);
  const anomalies = useGame((s) => s.anomalies);
  const solved = useGame((s) => s.solved);
  const used = useGame((s) => s.used);
  const list = activeActors(chapter, set, { flags, evidence, anomalies, solved, used });
  return (
    <>
      {list.map((p) => (
        <Npc key={`${p.who}:${p.at}:${p.pose ?? ""}`} def={def} placement={p} />
      ))}
    </>
  );
}
