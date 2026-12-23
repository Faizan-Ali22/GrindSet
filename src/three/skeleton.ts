// Forward kinematics for the 3D coach figure, in plain TypeScript with no three.js, so poses can be
// tested (feet on the floor, hands on the bar) without a browser.
//
// World axes: x to the figure's left, y up, z the way the figure faces when standing. Metres.
// Joint angles are in degrees. Positive values mean: shoulder/hip flexion (limb forward and up),
// abduction (limb out to the side), elbow flexion (forearm toward the front of the upper arm),
// knee flexion (shin back), ankle plantar flexion (toes down), spine lean (chest forward), pitch
// (whole body: -90 lies face up with the head toward -z, 90 lies face down with the head toward +z).

export type V3 = [number, number, number]
export type M3 = [number, number, number, number, number, number, number, number, number]

export interface Arm {
  /** shoulder flexion */
  sf?: number
  /** shoulder abduction */
  sa?: number
  /** horizontal swing: positive opens the arm out to the side when it points forward */
  sy?: number
  /** upper-arm twist: 90 turns the elbow's bend outward, so a wide pulldown's forearms point up */
  tw?: number
  /** elbow flexion */
  el?: number
}
export interface Leg {
  /** hip flexion */
  hf?: number
  /** hip abduction */
  ha?: number
  /** knee flexion */
  kn?: number
  /** ankle plantar flexion */
  an?: number
}

export interface Pose {
  pitch?: number
  yaw?: number
  /** turn about the body's own forward axis: 90 lies on the left side */
  roll?: number
  /** pelvis position; with ground 'feet' only y is ignored */
  x?: number
  y?: number
  z?: number
  lean?: number
  head?: number
  arm?: Arm
  armL?: Arm
  armR?: Arm
  leg?: Leg
  legL?: Leg
  legR?: Leg
}

export const BODY = {
  thigh: 0.44,
  shin: 0.43,
  upperArm: 0.29,
  forearm: 0.25,
  /** wrist to the middle of the grip */
  grip: 0.06,
  spine: 0.5,
  shoulderY: 0.46,
  shoulderX: 0.19,
  hipX: 0.095,
  /** ankle to sole */
  sole: 0.065,
  toe: 0.17,
  heel: 0.05,
  headR: 0.105,
} as const

const D = Math.PI / 180

const rx = (a: number): M3 => {
  const c = Math.cos(a * D), s = Math.sin(a * D)
  return [1, 0, 0, 0, c, -s, 0, s, c]
}
const ry = (a: number): M3 => {
  const c = Math.cos(a * D), s = Math.sin(a * D)
  return [c, 0, s, 0, 1, 0, -s, 0, c]
}
const rz = (a: number): M3 => {
  const c = Math.cos(a * D), s = Math.sin(a * D)
  return [c, -s, 0, s, c, 0, 0, 0, 1]
}
export function mul(a: M3, b: M3): M3 {
  const o = new Array(9).fill(0) as M3
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]
  return o
}
export const apply = (m: M3, v: V3): V3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
]
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2])

export interface Joints {
  pelvis: V3
  neck: V3
  head: V3
  /** body frames for the pelvis and the chest, for orienting the torso meshes */
  pelvisFrame: M3
  chestFrame: M3
  side: Record<'L' | 'R', { shoulder: V3; elbow: V3; wrist: V3; hand: V3; hip: V3; knee: V3; ankle: V3; toe: V3; heel: V3 }>
}

/** joint positions for a pose, before any floor contact is applied */
export function solve(p: Pose): Joints {
  const root = mul(ry(p.yaw ?? 0), mul(rz(p.roll ?? 0), rx(p.pitch ?? 0)))
  const pelvis: V3 = [p.x ?? 0, p.y ?? 0.93, p.z ?? 0]
  const chest = mul(root, rx(p.lean ?? 0))
  const neck = add(pelvis, apply(chest, [0, BODY.spine, 0]))
  const head = add(neck, apply(mul(chest, rx(p.head ?? 0)), [0, BODY.headR + 0.05, 0.01]))

  const sideOf = (s: 'L' | 'R') => {
    const k = s === 'L' ? 1 : -1
    const a: Arm = { ...p.arm, ...(s === 'L' ? p.armL : p.armR) }
    const l: Leg = { ...p.leg, ...(s === 'L' ? p.legL : p.legR) }
    const shoulder = add(pelvis, apply(chest, [k * BODY.shoulderX, BODY.shoulderY, 0]))
    const upper = mul(chest, mul(ry(k * (a.sy ?? 0)), mul(rz(k * (a.sa ?? 0)), mul(rx(-(a.sf ?? 0)), ry(k * (a.tw ?? 0))))))
    const elbow = add(shoulder, apply(upper, [0, -BODY.upperArm, 0]))
    const fore = mul(upper, rx(-(a.el ?? 0)))
    const wrist = add(elbow, apply(fore, [0, -BODY.forearm, 0]))
    const hand = add(elbow, apply(fore, [0, -(BODY.forearm + BODY.grip), 0]))
    const hip = add(pelvis, apply(root, [k * BODY.hipX, 0, 0]))
    const thigh = mul(root, mul(rz(k * (l.ha ?? 0)), rx(-(l.hf ?? 0))))
    const knee = add(hip, apply(thigh, [0, -BODY.thigh, 0]))
    const shin = mul(thigh, rx(l.kn ?? 0))
    const ankle = add(knee, apply(shin, [0, -BODY.shin, 0]))
    const foot = mul(shin, rx(l.an ?? 0))
    const toe = add(ankle, apply(foot, [0, -BODY.sole, BODY.toe]))
    const heel = add(ankle, apply(foot, [0, -BODY.sole, -BODY.heel]))
    return { shoulder, elbow, wrist, hand, hip, knee, ankle, toe, heel }
  }
  return { pelvis, neck, head, pelvisFrame: root, chestFrame: chest, side: { L: sideOf('L'), R: sideOf('R') } }
}

const num = (a: number | undefined, b: number | undefined, t: number, d = 0) => lerp(a ?? d, b ?? d, t)
const mixArm = (a: Arm = {}, b: Arm = {}, t: number): Arm => ({ sf: num(a.sf, b.sf, t), sa: num(a.sa, b.sa, t), sy: num(a.sy, b.sy, t), tw: num(a.tw, b.tw, t), el: num(a.el, b.el, t) })
const mixLeg = (a: Leg = {}, b: Leg = {}, t: number): Leg => ({ hf: num(a.hf, b.hf, t), ha: num(a.ha, b.ha, t), kn: num(a.kn, b.kn, t), an: num(a.an, b.an, t) })

/** blend two poses; t = 0 gives a, 1 gives b */
export function mix(a: Pose, b: Pose, t: number): Pose {
  return {
    pitch: num(a.pitch, b.pitch, t),
    yaw: num(a.yaw, b.yaw, t),
    roll: num(a.roll, b.roll, t),
    x: num(a.x, b.x, t),
    y: num(a.y, b.y, t, 0.93),
    z: num(a.z, b.z, t),
    lean: num(a.lean, b.lean, t),
    head: num(a.head, b.head, t),
    armL: mixArm({ ...a.arm, ...a.armL }, { ...b.arm, ...b.armL }, t),
    armR: mixArm({ ...a.arm, ...a.armR }, { ...b.arm, ...b.armR }, t),
    legL: mixLeg({ ...a.leg, ...a.legL }, { ...b.leg, ...b.legL }, t),
    legR: mixLeg({ ...a.leg, ...a.legR }, { ...b.leg, ...b.legR }, t),
  }
}

/** every point of the figure, for fitting it to the floor or the camera */
export function points(j: Joints): V3[] {
  return [j.pelvis, j.neck, j.head, ...(['L', 'R'] as const).flatMap((s) => Object.values(j.side[s]))]
}

/** moves the whole figure by `d` */
export function shift(j: Joints, d: V3): Joints {
  const m = (v: V3) => add(v, d)
  const side = (s: 'L' | 'R') => Object.fromEntries(Object.entries(j.side[s]).map(([k, v]) => [k, m(v)])) as Joints['side']['L']
  return { ...j, pelvis: m(j.pelvis), neck: m(j.neck), head: m(j.head), side: { L: side('L'), R: side('R') } }
}

/**
 * Stands the figure on the floor (y = `floor`) with its feet at z = `footZ`: the lowest heel or toe
 * touches the floor and the point between the ankles stays put, so a squat sits back instead of sliding.
 */
export function plant(j: Joints, floor = 0, footZ = 0, footX = 0): Joints {
  const soles = [j.side.L.toe, j.side.L.heel, j.side.R.toe, j.side.R.heel]
  const low = Math.min(...soles.map((v) => v[1]))
  const midX = (j.side.L.ankle[0] + j.side.R.ankle[0]) / 2
  const midZ = (j.side.L.ankle[2] + j.side.R.ankle[2]) / 2
  return shift(j, [footX - midX, floor - low, footZ - midZ])
}
