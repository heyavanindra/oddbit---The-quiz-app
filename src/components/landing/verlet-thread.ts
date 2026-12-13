/**
 * High-performance 2D Verlet rope + hanging charm physics solver.
 *
 * Tuned for 60–120fps on mid-range mobile phones:
 * - 5-segment (6-node) tension-only cotton rope with 6 constraint passes
 * - Real gravity drop-in, catenary sag when lifted, rubber-band stretch when tugged
 * - Interruptible drag, throw momentum, cursor brush impulses, and secondary eyelet tilt
 */

export interface RopeNode {
  x: number;
  y: number;
  oldX: number;
  oldY: number;
}

export interface RopePhysicsConfig {
  threadLength: number;
  segments?: number;
  gravity?: number;
  /** Air drag per substep (closer to 1 = longer, livelier swing) */
  damping?: number;
  /** Slight natural resting angle of the charm on its eyelet (deg) */
  restTilt: number;
  /** Initial side nudge on drop so charms settle organically */
  initialSwingDir: 1 | -1;
  /** Ambient studio air-draft tuning */
  breezeAmp: number;
  breezeSpeed: number;
  breezePhase: number;
}

export interface RopeState {
  nodes: RopeNode[];
  segLen: number;
  /** Charm rotation around its eyelet ring (deg) */
  charmAngle: number;
  charmAngVel: number;
  /** Subtle horizontal 3D card twist caused by sideways motion (deg) */
  twistY: number;
  twistVel: number;
  /** Dragging state in local coordinates relative to ceiling anchor (0, 0) */
  dragging: boolean;
  dragX: number;
  dragY: number;
  /** Smoothed throw velocity (px/s) accumulated during pointer drag */
  throwVx: number;
  throwVy: number;
  /** Whether the charm has been released from above the ceiling */
  dropped: boolean;
}

const FIXED_DT = 1 / 90;
const CONSTRAINT_ITERS = 6;

export function createRopeState(
  config: RopePhysicsConfig,
  startAtRest: boolean
): RopeState {
  const count = (config.segments ?? 5) + 1;
  const segLen = config.threadLength / (count - 1);
  const nodes: RopeNode[] = [];

  for (let i = 0; i < count; i++) {
    if (startAtRest) {
      const y = i * segLen;
      nodes.push({ x: 0, y, oldX: 0, oldY: y });
    } else {
      // Tucked cleanly above the top rail; drops out seamlessly at entryDelay
      const t = i / (count - 1);
      const startY = i === 0 ? 0 : -54 * t;
      const startX = i === 0 ? 0 : config.initialSwingDir * (12 * t);
      const initVy = i === 0 ? 0 : 210 * t;
      const initVx = i === 0 ? 0 : config.initialSwingDir * (54 * t);
      nodes.push({
        x: startX,
        y: startY,
        oldX: startX - initVx * FIXED_DT,
        oldY: startY - initVy * FIXED_DT,
      });
    }
  }

  return {
    nodes,
    segLen,
    charmAngle: config.restTilt,
    charmAngVel: 0,
    twistY: 0,
    twistVel: 0,
    dragging: false,
    dragX: 0,
    dragY: config.threadLength,
    throwVx: 0,
    throwVy: 0,
    dropped: startAtRest,
  };
}

/**
 * Applies soft rubber-band resistance once pulled beyond the taut thread length
 * so tugging feels elastic and physical instead of hitting a rigid wall.
 */
export function applyElasticPull(
  rawX: number,
  rawY: number,
  threadLength: number
): { x: number; y: number } {
  const clampedY = rawY < 16 ? 16 : rawY;
  const dist = Math.hypot(rawX, clampedY);
  if (dist <= threadLength || dist === 0) {
    return { x: rawX, y: clampedY };
  }

  const extra = dist - threadLength;
  const maxExtra = Math.min(72, threadLength * 0.28 + 26);
  const resisted = maxExtra * (1 - Math.exp(-extra / (maxExtra * 1.15)));
  const scale = (threadLength + resisted) / dist;

  return {
    x: rawX * scale,
    y: clampedY * scale,
  };
}

/**
 * Advances the Verlet rope + secondary charm inertia by `dtSec` seconds.
 */
export function stepRopePhysics(
  state: RopeState,
  config: RopePhysicsConfig,
  dtSec: number,
  timeSec: number,
  mouseBreeze: number
) {
  if (!state.dropped) return;

  const clampedDt = dtSec > 0.032 ? 0.032 : dtSec;
  const steps = clampedDt > 0.018 ? 2 : 1;
  const dt = clampedDt / steps;
  const dtSq = dt * dt;

  const gravity = config.gravity ?? 2150;
  const damping = config.damping ?? 0.993;
  const nodes = state.nodes;
  const lastIdx = nodes.length - 1;
  const segLen = state.segLen;

  // Gentle studio air draft + subtle mouse breeze across the room
  const airDraft =
    Math.sin(timeSec * config.breezeSpeed + config.breezePhase) *
      config.breezeAmp *
      92 +
    Math.sin(timeSec * config.breezeSpeed * 0.53 + config.breezePhase * 1.7) *
      config.breezeAmp *
      34 -
    mouseBreeze * 85;

  for (let s = 0; s < steps; s++) {
    // 1. Verlet velocity + gravity integration
    for (let i = 1; i <= lastIdx; i++) {
      const n = nodes[i];
      if (state.dragging && i === lastIdx) {
        n.oldX = n.x;
        n.oldY = n.y;
        n.x = state.dragX;
        n.y = state.dragY;
        continue;
      }

      const vx = (n.x - n.oldX) * damping;
      const vy = (n.y - n.oldY) * damping;
      n.oldX = n.x;
      n.oldY = n.y;

      const isCharm = i === lastIdx;
      const nodeGravity = isCharm ? gravity : gravity * 0.45;
      const nodeWind = isCharm ? airDraft : airDraft * 0.25;

      n.x += vx + nodeWind * dtSq;
      n.y += vy + nodeGravity * dtSq;
    }

    // 2. Tension-only distance constraint relaxation
    for (let iter = 0; iter < CONSTRAINT_ITERS; iter++) {
      nodes[0].x = 0;
      nodes[0].y = 0;

      if (state.dragging) {
        nodes[lastIdx].x = state.dragX;
        nodes[lastIdx].y = state.dragY;
      }

      for (let i = 0; i < lastIdx; i++) {
        const a = nodes[i];
        const b = nodes[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = dx * dx + dy * dy;

        // Tension-only cotton rope: fast squared check avoids Math.sqrt when slack
        if (distSq <= segLen * segLen || distSq === 0) continue;

        const dist = Math.sqrt(distSq);
        const diff = ((dist - segLen) / dist) * 0.94;

        const aPinned = i === 0;
        const bPinned = state.dragging && i + 1 === lastIdx;

        const bIsCharm = i + 1 === lastIdx;
        const weightA = aPinned ? 0 : bPinned ? 1 : bIsCharm ? 0.86 : 0.5;
        const weightB = bPinned ? 0 : aPinned ? 1 : 1 - weightA;

        if (!aPinned) {
          a.x += dx * diff * weightA;
          a.y += dy * diff * weightA;
        }
        if (!bPinned) {
          b.x -= dx * diff * weightB;
          b.y -= dy * diff * weightB;
        }
      }
    }

    nodes[0].x = 0;
    nodes[0].y = 0;
  }

  // 3. Secondary eyelet pendulum tilt (charm lags & overshoots the bottom rope tangent)
  const tip = nodes[lastIdx];
  const prev = nodes[lastIdx - 1];
  const tipVx = (tip.x - tip.oldX) / dt;

  const ropeTangentDeg =
    (-Math.atan2(tip.x - prev.x, Math.max(8, tip.y - prev.y)) * 180) / Math.PI;
  const dragTorqueDeg = Math.max(-18, Math.min(18, -tipVx * 0.022));
  const targetAngle =
    ropeTangentDeg * 0.85 + config.restTilt + dragTorqueDeg;

  const angAcc =
    (targetAngle - state.charmAngle) * 105 - state.charmAngVel * 9.2;
  state.charmAngVel += angAcc * clampedDt;
  state.charmAngle += state.charmAngVel * clampedDt;

  // 4. Subtle 3D card twist around vertical thread axis
  const targetTwist = Math.max(-20, Math.min(20, tipVx * 0.03));
  const twistAcc =
    (targetTwist - state.twistY) * 68 - state.twistVel * 8.4;
  state.twistVel += twistAcc * clampedDt;
  state.twistY += state.twistVel * clampedDt;
}

/**
 * Injects an immediate physical velocity kick into the hanging charm.
 */
export function impulseCharm(state: RopeState, vx: number, vy = 0) {
  if (!state.dropped || state.dragging) return;
  const last = state.nodes[state.nodes.length - 1];
  const clampedVx = Math.max(-680, Math.min(680, vx));
  const clampedVy = Math.max(-420, Math.min(420, vy));
  last.oldX -= clampedVx * FIXED_DT;
  last.oldY -= clampedVy * FIXED_DT;
  state.twistVel += clampedVx * 0.22;
}

/**
 * Releases a dragged charm with smoothed throw momentum.
 */
export function releaseDraggedCharm(state: RopeState) {
  const last = state.nodes[state.nodes.length - 1];
  const vx = Math.max(-880, Math.min(880, state.throwVx));
  const vy = Math.max(-680, Math.min(680, state.throwVy));
  last.oldX = last.x - vx * FIXED_DT;
  last.oldY = last.y - vy * FIXED_DT;
  state.twistVel += vx * 0.24;
  state.dragging = false;
  state.throwVx = 0;
  state.throwVy = 0;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Builds a silky quadratic Bézier SVG path through all Verlet rope nodes.
 */
export function buildSmoothRopePath(nodes: RopeNode[]): string {
  const len = nodes.length;
  if (len < 2) return "";
  let d = `M${r1(nodes[0].x)} ${r1(nodes[0].y)}`;

  for (let i = 1; i < len - 1; i++) {
    const curr = nodes[i];
    const next = nodes[i + 1];
    d += `Q${r1(curr.x)} ${r1(curr.y)} ${r1((curr.x + next.x) * 0.5)} ${r1((curr.y + next.y) * 0.5)}`;
  }

  const last = nodes[len - 1];
  d += `L${r1(last.x)} ${r1(last.y)}`;
  return d;
}
