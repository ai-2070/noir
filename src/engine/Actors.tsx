/** The player and everyone else: moving, posing and animating the character rigs. */
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { activeActors, activeHotspots } from "../core/conditions";
import { useGame } from "../core/game";
import { nearestHotspot } from "../core/select";
import { isBusy, type GameState } from "../core/store";
import type { ActorPlacement, Chapter, CharacterId, SetDef } from "../core/types";
import { advanceThrough } from "../ui/transition";
import { animateFace, onTwos } from "./anime/face";
import { castMaterial } from "./anime/surface";
import { isAnime } from "./look";
import { applyFrame, basePose, climb, idle, makeFrame, STRIDE, talk, walk } from "./animate";
import { breathe, tread } from "./effects";
import { sfx } from "./audio";
import { floorAt } from "./audio-floors";
import { resolve } from "./collision";
import { cuesFor, speaking, type Cues } from "./cues";
import { axis, mouse } from "./input";
import type { AABB } from "./kit";
import { toon } from "./materials";
import { makeCharacter, type ModelId } from "./models";
import { actorBox, approach, findPath, keyStep, RADIUS, type Point } from "./nav";
import { C } from "./palette";
import { NO_OUTLINE } from "./layers";
import { showThrough } from "./ghost";
import { rig } from "./rig";
import { TALL, type Subject } from "./staging";

const damp = (a: number, b: number, lambda: number, dt: number) =>
  THREE.MathUtils.lerp(a, b, 1 - Math.exp(-lambda * dt));
const WALK = 5.2;
const RUN = 9;
/** A click a long way off is walked briskly. */
const BRISK = 6.8;
/** A way across a whole square is taken at a run. */
const LONG = 26;
/** Rungs climbed: enough to put a man's eye level with the top shelf. */
const RUNGS = 5;
const RUNG = 0.41;
/** How far a face tips up toward the camera, so it can be seen from above. */
const CHIN = 0.2;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function turnToward(a: number, b: number, maxStep: number) {
  return a + THREE.MathUtils.clamp(wrap(b - a), -maxStep, maxStep);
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

/** How much of its own ink the player's body gives off, so no corner swallows him. */
const LIFT = 0.12;

function liftFromTheDark(root: THREE.Object3D) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const m = mesh.material as THREE.MeshToonMaterial;
    if (!m.isMeshToonMaterial) return;
    if (m.userData.limb) {
      mesh.material = castMaterial(m.side, true);
      return;
    }
    const ink = `#${m.color.getHexString()}`;
    mesh.material = toon(ink, { side: m.side, emissive: ink, emissiveIntensity: LIFT });
  });
}

/** Walls, furniture and everybody standing about. */
function blockers(def: SetDef, chapter: Chapter, g: GameState) {
  const boxes: AABB[] = def.colliders.slice();
  for (const p of activeActors(chapter, g.set, g)) {
    const spot = def.spots[p.at];
    if (spot) boxes.push(actorBox(spot, p.pose));
  }
  return boxes;
}

// ---------------------------------------------------------------------------
// Player
// ---------------------------------------------------------------------------

interface Walk {
  points: Point[];
  /** World units per second. */
  speed: number;
  /** Examine this on arrival. */
  hotspot?: string;
  stuck: number;
}

/** A click becomes a walk. */
function plan(def: SetDef, chapter: Chapter, g: GameState, from: Point): Walk | null {
  const order = mouse.order;
  mouse.order = null;
  mouse.heading = null;
  if (!order) return null;
  const boxes = blockers(def, chapter, g);
  let hotspot: string | undefined;
  let path;
  if ("hotspot" in order) {
    const h = activeHotspots(chapter, g.set, g).find((x) => x.id === order.hotspot);
    const spot = h && def.spots[h.at];
    if (!spot) return null;
    path = approach(boxes, from, spot);
    if (path.reached) hotspot = order.hotspot;
  } else {
    path = findPath(boxes, from, order);
  }
  let length = 0;
  let prev = from;
  for (const p of path.points) {
    length += Math.hypot(p.x - prev.x, p.z - prev.z);
    prev = p;
  }
  if (!("hotspot" in order)) mouse.heading = path.points.at(-1) ?? null;
  return {
    points: path.points,
    speed: order.run || length > LONG ? RUN : length > 11 ? BRISK : WALK,
    hotspot,
    stuck: 0,
  };
}

/** Where the ladder stands, which way up it faces and where its foot is. */
function ladderOf(def: SetDef) {
  const ladder = def.spots.ladder?.pos;
  const shelf = def.spots.shelf_top?.pos;
  if (!ladder || !shelf) return null;
  const yaw = Math.atan2(shelf.x - ladder.x, shelf.z - ladder.z);
  /** A point `out` in front of the ladder, on the side one climbs. */
  const at = (out: number) => ({ x: ladder.x - Math.sin(yaw) * out, z: ladder.z - Math.cos(yaw) * out });
  return { yaw, at, foot: at(1.15) };
}

/** Everyone the running script is about, and what it is looking at, for the camera to keep in sight. */
function castOf(def: SetDef, chapter: Chapter, g: GameState, cues: Cues, at: THREE.Vector3): Subject[] {
  const cast: Subject[] = [];
  const see = (id: string, tall: number) => {
    const p = def.spots[id]?.pos;
    // somebody across the square is heard, not looked at
    if (p && Math.hypot(p.x - at.x, p.z - at.z) < 14) cast.push({ x: p.x, z: p.z, tall });
  };
  const actors = activeActors(chapter, g.set, g);
  for (const spot of cues.spots) see(spot, TALL / 2);
  for (const a of actors) if (cues.speakers.has(a.who) && a.who !== g.dialogue?.who) see(a.at, TALL);
  cast.push({ x: at.x, z: at.z, tall: TALL });
  const speaker = actors.find((a) => a.who === g.dialogue?.who);
  if (speaker) see(speaker.at, TALL);
  return cast;
}

const face = new THREE.Vector3();

/** On a cold day a little cloud leaves the mouth with each breath out. */
function exhale(c: ReturnType<typeof makeCharacter>, t: number, yaw: number, s: { breath: number }) {
  const n = Math.floor(t / 3.4);
  if (n === s.breath || !c.joints.head) return;
  s.breath = n;
  c.joints.head.getWorldPosition(face);
  face.y += 0.12;
  breathe(face, yaw);
}

export function Player({ def, chapter, who }: { def: SetDef; chapter: Chapter; who: CharacterId }) {
  const character = useMemo(() => {
    const c = makeCharacter(who);
    const f = makeFrame();
    basePose(f, "stand");
    applyFrame(c, f, 1);
    liftFromTheDark(c.root);
    return c;
  }, [who]);
  useEffect(() => showThrough(character.root), [character]);
  const root = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Group>(null);
  const st = useRef({
    pos: new THREE.Vector3(),
    yaw: Math.PI,
    yawTarget: Math.PI,
    dir: new THREE.Vector2(0, -1),
    speed: 0,
    phase: 0,
    spawnSeq: -1,
    lastStep: 0,
    breath: 0,
    /** When the last drawing was made (anime look). */
    drawn: 0,
    path: null as Walk | null,
    /** Rungs off the floor. */
    rung: 0,
    frame: makeFrame(),
  });

  // a click made in another room, or before this body existed, means nothing here
  useEffect(() => {
    mouse.order = mouse.heading = null;
  }, [def]);

  useFrame(({ clock }, delta) => {
    let g = useGame.getState();
    const dt = Math.min(delta, 1 / 20);
    const t = clock.elapsedTime;
    const s = st.current;
    if (s.spawnSeq !== g.spawnSeq) {
      const sp = def.spawns[g.spawn] ?? def.spawns.default;
      s.spawnSeq = g.spawnSeq;
      s.pos.set(sp.x, def.heightAt?.(sp.x, sp.z) ?? 0, sp.z);
      s.yaw = s.yawTarget = sp.yaw ?? Math.PI;
      s.speed = s.rung = 0;
      s.path = null;
      mouse.order = mouse.heading = null;
      rig.target.copy(s.pos);
      rig.snap = true;
    }
    if (rig.warp) {
      s.pos.copy(rig.warp);
      rig.warp = null;
      s.path = null;
      rig.target.copy(s.pos);
      rig.snap = true;
    }

    const busy = isBusy(g);
    const cues = cuesFor(chapter, g.set, g.current, g.queue);
    const ladder = ladderOf(def);
    // up while the script has him up there, then down again in his own time
    const up = !!ladder && cues.climbing && !g.card;
    const onLadder = !!ladder && (up || s.rung > 0);
    const idleHands = g.phase === "play" && !busy && !g.journalOpen && !g.view;
    const free = idleHands && !onLadder;

    const a = free ? axis() : { x: 0, z: 0, run: false };
    const len = Math.hypot(a.x, a.z);
    // the keys take over from the mouse
    if (!free || len > 0) {
      s.path = null;
      mouse.heading = null;
      // a click made on the way down the ladder is kept until he is on the floor
      if (!(onLadder && idleHands)) mouse.order = null;
    }
    if (free && mouse.order) s.path = plan(def, chapter, g, { x: s.pos.x, z: s.pos.z });

    let climbing = 0;
    let moved = 0;
    if (onLadder) {
      const dx = ladder.foot.x - s.pos.x;
      const dz = ladder.foot.z - s.pos.z;
      const d = Math.hypot(dx, dz);
      if (s.rung === 0 && d > 0.05 && d < 5) {
        // to the foot of the ladder first
        moved = Math.min(d, WALK * 0.7 * dt);
        s.pos.x += (dx / d) * moved;
        s.pos.z += (dz / d) * moved;
        s.yawTarget = Math.atan2(dx, dz);
        s.speed = moved / dt;
      } else {
        const before = s.rung;
        s.rung = THREE.MathUtils.clamp(s.rung + (up ? 1 : -1) * 2.4 * dt, 0, RUNGS);
        climbing = s.rung === before ? 0 : 1;
        if (Math.floor(s.rung) !== Math.floor(before)) sfx("footstep", "parquet");
        const out = THREE.MathUtils.lerp(1.15, 0.85 - 0.066 * s.rung, Math.min(1, s.rung));
        const p = ladder.at(out);
        s.pos.set(p.x, s.rung * RUNG, p.z);
        s.yawTarget = ladder.yaw;
        s.speed = 0;
        // back on the floor, he steps clear
        if (s.rung === 0 && !up) s.pos.y = def.heightAt?.(p.x, p.z) ?? 0;
      }
    } else {
      const walkTo = s.path;
      let want = len > 0 ? (a.run ? RUN : WALK) : 0;
      if (len > 0) {
        s.dir.set(a.x / len, a.z / len);
        s.yawTarget = Math.atan2(s.dir.x, s.dir.y);
      } else if (walkTo?.points.length) want = walkTo.speed;
      s.speed = damp(s.speed, want, 12, dt);
      const step = s.speed * dt;
      let x = s.pos.x;
      let z = s.pos.z;
      if (walkTo) {
        let left = step;
        while (left > 0 && walkTo.points.length) {
          const p = walkTo.points[0]!;
          const d = Math.hypot(p.x - x, p.z - z);
          if (d > 1e-4) {
            s.dir.set((p.x - x) / d, (p.z - z) / d);
            s.yawTarget = Math.atan2(s.dir.x, s.dir.y);
          }
          if (d <= left) {
            x = p.x;
            z = p.z;
            left -= d;
            walkTo.points.shift();
          } else {
            x += s.dir.x * left;
            z += s.dir.y * left;
            left = 0;
          }
        }
      }
      const boxes = blockers(def, chapter, g);
      // by the keys he edges round furniture met square on; a route already goes round it
      const [nx, nz] = walkTo
        ? resolve(x, z, RADIUS, boxes)
        : keyStep(x, z, s.dir.x, s.dir.y, step, boxes, boxes.slice(def.colliders.length));
      moved = Math.hypot(nx - s.pos.x, nz - s.pos.z);
      s.pos.set(nx, damp(s.pos.y, def.heightAt?.(nx, nz) ?? 0, 18, dt), nz);

      if (walkTo) {
        // something got in the way that was not there when the route was drawn
        walkTo.stuck = moved < step * 0.3 ? walkTo.stuck + dt : 0;
        if (!walkTo.points.length || walkTo.stuck > 0.4) {
          s.path = null;
          mouse.heading = null;
          s.speed = 0;
          const h = activeHotspots(chapter, g.set, g).find((x) => x.id === walkTo.hotspot);
          const spot = h && def.spots[h.at];
          if (h && spot && Math.hypot(spot.pos.x - nx, spot.pos.z - nz) <= spot.reach) {
            s.yawTarget = Math.atan2(spot.pos.x - nx, spot.pos.z - nz);
            advanceThrough(h.steps, () => useGame.getState().interact(h.id));
            g = useGame.getState();
          }
        }
      } else if (busy && moved < 0.01) {
        // in conversation he turns to whoever is speaking, or to what he is looking at
        const actors = activeActors(chapter, g.set, g);
        const partner =
          actors.find((p) => p.who === g.dialogue?.who) ?? actors.find((p) => cues.spots.has(p.at)) ?? undefined;
        const spot = def.spots[partner?.at ?? [...cues.spots][0] ?? ""];
        if (spot && Math.hypot(spot.pos.x - nx, spot.pos.z - nz) > 0.4) {
          s.yawTarget = Math.atan2(spot.pos.x - nx, spot.pos.z - nz);
        }
      }
    }
    s.yaw = turnToward(s.yaw, s.yawTarget, 11 * dt);

    // --- pose -------------------------------------------------------------
    const f = s.frame;
    basePose(f, "stand");
    // walk cycle, driven by distance so feet don't skate
    s.phase += (moved / STRIDE) * Math.PI * 2;
    const k = Math.min(1, s.speed / WALK);
    if (s.rung > 0) {
      climb(f, s.rung, climbing);
      if (!climbing && cues.spots.has("shelf_top")) {
        // reaching into the gap on the top shelf
        f.upperArmR[0] = -2.55;
        f.foreArmR[0] = -0.3;
        f.head[0] = -0.25;
      }
    } else {
      if (k < 0.99) idle(f, who, t, false, busy ? 0 : 1 - k);
      if (k > 0.01) walk(f, s.phase, k, THREE.MathUtils.clamp((s.speed - WALK) / (RUN - WALK), 0, 1));
      else f.head[0] += Math.sin(t * 0.6) * 0.02;
      if (g.dialogue?.who === who && speaking(g.dialogue, t)) talk(f, who, t, false);
      f.head[0] -= CHIN * Math.max(0, Math.cos(s.yaw));
    }
    // a run is drawn on ones, everything slower on twos
    const drawn = onTwos(t);
    if (!isAnime() || s.speed > WALK * 1.15) applyFrame(character, f, 1 - Math.exp(-18 * dt));
    else if (drawn !== s.drawn) applyFrame(character, f, 1 - Math.exp(-18 / 12));
    s.drawn = drawn;
    animateFace(character, t, 3, g.dialogue?.who === who && speaking(g.dialogue, t));
    const torso = character.joints.torso;
    if (torso) torso.scale.y = 1 + Math.sin(t * 1.6) * 0.008 * (1 - k);
    if (def.cold && !g.view) exhale(character, t, s.yaw, s);
    // one footfall each time the stride crosses over
    const foot = Math.sign(Math.sin(s.phase));
    if (k > 0.5 && s.rung === 0 && foot !== s.lastStep) {
      s.lastStep = foot;
      sfx("footstep", floorAt(def, g.set, g.variant, s.pos.x, s.pos.z));
      const ground = typeof def.tread === "function" ? def.tread(s.pos.x, s.pos.z) : def.tread;
      if (ground) tread(ground, s.pos);
    }

    if (root.current) {
      root.current.visible = !g.view;
      root.current.position.copy(s.pos);
      rig.body = root.current;
      root.current.rotation.y = s.yaw;
    }
    // the contact shadow stays on the boards while he climbs
    if (shadow.current) shadow.current.position.y = s.rung > 0 ? -s.pos.y : 0;
    rig.target.copy(s.pos);
    rig.cast = g.phase === "play" && (g.dialogue || g.choice) && !g.view ? castOf(def, chapter, g, cues, s.pos) : [];

    g.setNearby(free ? nearestHotspot(activeHotspots(chapter, g.set, g), def.spots, s.pos.x, s.pos.z, s.yaw) : null);
  });

  return (
    <group ref={root}>
      {/* a dim personal key light, so the lead never dissolves into the dark */}
      <pointLight position={[0.6, 4.2, 1.6]} color="#c9b48f" intensity={3.2} distance={5.5} decay={1.4} />
      <group ref={shadow}>
        <BlobShadow radius={0.7} />
      </group>
      <primitive object={character.root} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Everyone else
// ---------------------------------------------------------------------------

/** The body someone wears here, where it is not their usual one. */
function bodyOf({ who, set }: ActorPlacement): ModelId {
  // the duty-officer part is played in Tokyo by a young officer of the police box
  if (who === "policeman" && set === "tokyo_street") return "kobanOfficer";
  return who;
}

function Npc({ def, chapter, placement }: { def: SetDef; chapter: Chapter; placement: ActorPlacement }) {
  const pose = placement.pose ?? "stand";
  const spot = def.spots[placement.at];
  const who = placement.who;
  const look = bodyOf(placement);
  const character = useMemo(() => {
    const c = makeCharacter(look);
    const f = makeFrame();
    basePose(f, pose);
    applyFrame(c, f, 1);
    if (pose === "lie") {
      c.root.rotation.set(-Math.PI / 2, 0, 0);
      c.root.position.set(0, 0.32, 1.5);
    }
    return c;
  }, [look, pose]);
  const st = useRef({
    frame: makeFrame(),
    /** Whole-body turn away from the spot's own facing. */
    turn: 0,
    /** 1 when going about their own business. */
    calm: 1,
    breath: 0,
    drawn: 0,
  });
  // nobody moves in step with anybody else
  // (kept positive: the habit timers count up from it)
  const offset = spot ? Math.abs(spot.pos.x * 2.3 + spot.pos.z * 1.7) + who.length : 0;

  useFrame(({ clock }, delta) => {
    if (!spot || pose === "lie") return;
    const g = useGame.getState();
    if (pose === "climb") {
      // the ladder-top view is this climber's own eyes, so the body must not be in it
      character.root.visible = !g.view;
      climb(st.current.frame, 3, 0);
      applyFrame(character, st.current.frame, 1);
      return;
    }
    const t = clock.elapsedTime + offset;
    const dt = Math.min(delta, 0.05);
    const s = st.current;
    const seated = pose === "sit" || pose === "desk";

    const cues = cuesFor(chapter, g.set, g.current, g.queue);
    const engaged = isBusy(g) && (cues.speakers.has(who) || cues.spots.has(placement.at) || g.dialogue?.who === who);
    s.calm = damp(s.calm, engaged ? 0 : 1, 6, dt);

    const p = rig.target;
    const near = Math.hypot(p.x - spot.pos.x, p.z - spot.pos.z) < 6;
    const toPlayer = wrap(Math.atan2(p.x - spot.pos.x, p.z - spot.pos.z) - spot.face);

    const f = s.frame;
    basePose(f, pose);
    idle(f, look, t, seated, s.calm);

    // spoken to: the body comes round; sitting people manage it from the waist
    const bodyTurn = engaged && !seated && pose !== "lean" ? THREE.MathUtils.clamp(toPlayer, -2.4, 2.4) : 0;
    s.turn = damp(s.turn, bodyTurn, 5, dt);
    const twist = engaged && (seated || pose === "lean") ? THREE.MathUtils.clamp(toPlayer * 0.45, -0.45, 0.45) : 0;
    f.torso[1] += twist;
    const yaw = spot.face + s.turn + twist;
    if (engaged || near) {
      const rest = THREE.MathUtils.clamp(wrap(toPlayer - s.turn - twist), -0.9, 0.9);
      // watching him go by should not stop their own glances altogether
      f.head[1] = engaged ? rest : f.head[1] * 0.4 + rest * 0.8;
    }
    f.head[0] -= CHIN * Math.max(0, Math.cos(yaw + f.head[1]));
    if (g.dialogue?.who === who && speaking(g.dialogue, clock.elapsedTime)) talk(f, who, t, seated);

    const drawn = onTwos(t);
    if (!isAnime()) applyFrame(character, f, 1 - Math.exp(-9 * dt));
    else if (drawn !== s.drawn) applyFrame(character, f, 1 - Math.exp(-9 / 12));
    s.drawn = drawn;
    animateFace(character, t, offset, g.dialogue?.who === who && speaking(g.dialogue, clock.elapsedTime));
    if (def.cold) exhale(character, t, yaw + f.head[1], s);
    character.root.rotation.y = s.turn;
    const torso = character.joints.torso;
    if (torso) torso.scale.y = 1 + Math.sin(t * 1.5) * 0.008;
  });

  if (!spot) return null;
  // lying bodies and climbers take their height from the spot, everyone else from the floor
  const raised = pose === "lie" || pose === "climb";
  const lift = raised ? spot.pos.y : (def.heightAt?.(spot.pos.x, spot.pos.z) ?? 0);
  return (
    <group position={[spot.pos.x, lift, spot.pos.z]} rotation-y={spot.face}>
      {!raised && <BlobShadow radius={0.6} />}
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
        <Npc key={`${p.who}:${p.at}:${p.pose ?? ""}`} def={def} chapter={chapter} placement={p} />
      ))}
    </>
  );
}
