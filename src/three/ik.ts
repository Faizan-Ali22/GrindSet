// Small helpers that work out joint angles from where a hand or foot has to be. Plain math, no three.js.
import { BODY, len, scale, solve, sub, type Arm, type Pose, type V3 } from './skeleton'

const D = 180 / Math.PI

/** two-bone leg IK in the side plane: hip flexion and knee flexion that put the ankle on `target` */
export function legTo(hip: V3, target: V3, pitch: number): { hf: number; kn: number; an: number } {
  const A = BODY.thigh, B = BODY.shin
  const dy = target[1] - hip[1], dz = target[2] - hip[2]
  const d = Math.min(Math.hypot(dy, dz), A + B - 1e-4)
  const toTarget = Math.atan2(-dz, -dy) * D
  const atHip = Math.acos((A * A + d * d - B * B) / (2 * A * d)) * D
  const atKnee = Math.acos((A * A + B * B - d * d) / (2 * A * B)) * D
  const thigh = toTarget - atHip
  const kn = 180 - atKnee
  return { hf: pitch - thigh, kn, an: -(thigh + kn) }
}

/** where the hand ends up relative to the shoulder, in the chest's frame, on the left side */
function reach(a: Arm): V3 {
  const j = solve({ y: 0, armL: a })
  return sub(j.side.L.hand, j.side.L.shoulder)
}

/**
 * Arm angles that put the left hand on `target` (world) for a pose. `hint` holds the angles to start from; its `sy`, `tw`
 * and elbow side are kept, so the elbow points where the exercise wants it. The right arm mirrors it.
 */
export function armTo(pose: Pose, target: V3, hint: Arm): Arm {
  const j = solve(pose)
  const f = j.chestFrame
  const d = sub(target, j.side.L.shoulder)
  // the chest frame's inverse is its transpose
  let v: V3 = [f[0] * d[0] + f[3] * d[1] + f[6] * d[2], f[1] * d[0] + f[4] * d[1] + f[7] * d[2], f[2] * d[0] + f[5] * d[1] + f[8] * d[2]]
  const A = BODY.upperArm, B = BODY.forearm + BODY.grip
  const dist = len(v)
  if (dist > A + B - 0.002) v = scale(v, (A + B - 0.002) / dist)
  const L = len(v)
  const el = 180 - Math.acos(Math.max(-1, Math.min(1, (A * A + B * B - L * L) / (2 * A * B)))) * D
  // two angles left (flexion and abduction) for one direction: a few Newton steps
  let sf = hint.sf ?? 0, sa = hint.sa ?? 0
  for (let i = 0; i < 25; i++) {
    const at = (x: number, y: number) => reach({ ...hint, el, sf: x, sa: y })
    const e = sub(at(sf, sa), v)
    if (len(e) < 1e-4) break
    const h = 0.05
    const p = scale(sub(at(sf + h, sa), at(sf, sa)), 1 / h), q = scale(sub(at(sf, sa + h), at(sf, sa)), 1 / h)
    const pp = p[0] * p[0] + p[1] * p[1] + p[2] * p[2] + 1e-9, qq = q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + 1e-9
    const pq = p[0] * q[0] + p[1] * q[1] + p[2] * q[2]
    const pe = p[0] * e[0] + p[1] * e[1] + p[2] * e[2], qe = q[0] * e[0] + q[1] * e[1] + q[2] * e[2]
    const det = pp * qq - pq * pq + 1e-12
    const cap = (x: number) => Math.max(-20, Math.min(20, x))
    sf -= cap((pe * qq - qe * pq) / det)
    sa -= cap((qe * pp - pe * pq) / det)
  }
  return { ...hint, sf, sa, el }
}

/**
 * Turns an exact pose function into one that is cheap to call every frame: it's worked out at a few points the first
 * time the demo plays, then blended between them.
 */
export function sampled(fn: (pos: number) => Pose, blend: (a: Pose, b: Pose, t: number) => Pose, n = 16): (pos: number) => Pose {
  let table: Pose[] | null = null
  return (pos) => {
    table ??= Array.from({ length: n + 1 }, (_, i) => fn(i / n))
    const x = Math.max(0, Math.min(1, pos)) * n
    const i = Math.min(n - 1, Math.floor(x))
    return blend(table[i], table[i + 1], x - i)
  }
}

export const lying = (y: number, z = 0): Pose => ({ pitch: -90, y, z })
export const benchLegs = { hf: -15, kn: 75 }
export const seated = { hf: 90, kn: 90 }
