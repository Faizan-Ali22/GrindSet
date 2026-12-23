// How each exercise moves in the 3D form demo. Pure data plus a little math, no three.js.
//
// A 'rep' blends from pose `a` (the stretched end, where the 3-second lowering finishes) to pose `b`
// (the contracted end). A 'loop' (cycling, walking) and a 'hold' (plank) are driven by time instead.
import { BODY, add, mix, plant, scale, shift, solve, sub, type Joints, type Pose, type V3 } from './skeleton'
import { repAt } from '../lib/tempo'
import { benchLegs, legTo, lying, seated } from './ik'
import { ALT_ANIMS } from './alt-anims'

export { legTo }

/** what the figure holds; drawn at the hands (or on the back, or at the hips) */
export type Grip =
  | 'barbell'
  | 'dumbbells'
  | 'hammer'
  | 'hammer-r'
  | 'dumbbell-r'
  | 'single-db'
  | 'cable-bar'
  | 'vbar'
  | 'rope'
  | 'handles'
  | 'back-bar'
  | 'hip-bar'
  | 'tbar'
  // the ones below are used by the alternatives
  | 'ez'
  | 'pull-bar'
  | 'handle-r'
  | 'lever'
  | 'band'
  | 'trap'
  | 'hip-db'
  | 'ankle-r'
  | 'none'

/** fixed equipment around the figure */
export type Prop =
  | { t: 'bench'; z0: number; z1: number; y?: number }
  | { t: 'incline'; deg: number; seatY?: number }
  | { t: 'cross-bench'; z: number; y?: number }
  | { t: 'seat'; y: number; z?: number; back?: number }
  | { t: 'mat' }
  | { t: 'step' }
  | { t: 'tower'; at: V3 }
  /** `rail` pins the uprights to the bar's path in a press or a row; without it they stand behind the neck, as in a squat */
  | { t: 'smith'; rail?: boolean }
  /** `toes`: only the balls of the feet are on the plate, and it stays still while the heels move (calf raise) */
  | { t: 'sled'; deg: number; toes?: boolean }
  | { t: 'roller'; at: 'shin' | 'heel' }
  | { t: 'knee-pad' }
  | { t: 'bike' }
  | { t: 'treadmill' }
  | { t: 'anchor'; at: V3 }
  | { t: 'footplate'; z: number }
  /** a slanted pad under the chest, for lying face down on an incline */
  | { t: 'front-pad' }
  /** an upright pad against the chest */
  | { t: 'chest-pad' }
  /** the slanted pad under the upper arms on a preacher bench */
  | { t: 'preacher' }
  /** a pad that slides with the back (hack squat) */
  | { t: 'back-pad' }
  /** a plain box: a step-up box, blocks under the plates, a wedge under the heels */
  | { t: 'box'; w: number; h: number; d: number; at: V3 }
  /** a stability ball under the heels */
  | { t: 'ball'; r: number }
  /** the knee support of an assisted pull-up machine */
  | { t: 'assist' }
  /** the pad on the thighs of a seated calf machine */
  | { t: 'thigh-pad' }
  /** pedals that follow the feet, for a cross-trainer or a stair climber */
  | { t: 'pedals'; post: number }
  /** a rowing machine's rail and seat */
  | { t: 'rail' }

/** body parts lit up as the target muscles */
export type Part = 'chest' | 'back' | 'shoulders' | 'arms' | 'forearms' | 'core' | 'hips' | 'thighs' | 'calves'

export interface Spec {
  kind: 'rep' | 'loop' | 'hold'
  a: Pose
  b: Pose
  /** 'feet': stands on the floor; 'toes': stands on the toes (calf raise on a step); 'fixed': pelvis where the pose says; 'hands': hangs from `at`; 'knees': kneels at `at` */
  ground: 'feet' | 'toes' | 'fixed' | 'hands' | 'knees'
  at?: V3
  floor?: number
  footZ?: number
  grip: Grip
  /** where a cable runs from, if there is one */
  pulley?: V3
  props: Prop[]
  hi: Part[]
  /** the camera the demo opens with */
  cam: 'side' | 'front' | 'hero'
  /** for loops: custom pose at phase 0..1 */
  loop?: (phase: number) => Pose
  /** seconds for one round of the loop */
  cycle?: number
  /** the exact pose at 0 (stretched) … 1 (squeezed), for moves where hands or feet must stay put; `a` and `b` are its ends */
  path?: (pos: number) => Pose
  /** where a machine's lever turns, on the figure's left (mirrored on the right) */
  pivot?: V3
}

const TAU = Math.PI * 2

/** an easy walk; `incline` tilts the body a little forward for the treadmill */
function walk(phase: number, lean: number): Pose {
  const s = Math.sin(phase * TAU)
  const lift = (p: number) => Math.max(0, Math.sin(p * TAU)) // knee bends as the leg swings forward
  return {
    lean,
    head: -lean / 2,
    legL: { hf: 22 * s, kn: 8 + 45 * lift(phase + 0.1), an: -8 * s },
    legR: { hf: -22 * s, kn: 8 + 45 * lift(phase + 0.6), an: 8 * s },
    armL: { sf: -20 * s, sa: 6, el: 25 + 10 * s },
    armR: { sf: 20 * s, sa: 6, el: 25 - 10 * s },
  }
}

const BIKE = { seat: [0, 0.82, -0.05] as V3, crank: [0, 0.3, 0.42] as V3, r: 0.17 }

function pedal(phase: number): Pose {
  const pitch = 12
  const base: Pose = { pitch, x: 0, y: BIKE.seat[1], z: BIKE.seat[2], lean: 20, head: -25, arm: { sf: 55, sa: 4, el: 25 } }
  const hipL = solve(base).side.L.hip
  const pedalAt = (p: number): V3 => [0, BIKE.crank[1] + BIKE.r * Math.sin(p * TAU), BIKE.crank[2] + BIKE.r * Math.cos(p * TAU)]
  // the ankle sits a little above and behind the pedal spindle
  const ankle = (p: number): V3 => {
    const q = pedalAt(p)
    return [0, q[1] + BODY.sole, q[2] - 0.04]
  }
  const l = legTo(hipL, ankle(phase), pitch)
  const r = legTo(hipL, ankle(phase + 0.5), pitch)
  return { ...base, legL: l, legR: r }
}


export const ANIMS: Record<string, Spec> = {
  // ---------- daily bookends ----------
  cycling: {
    kind: 'loop', a: pedal(0), b: pedal(0), ground: 'fixed', grip: 'none', loop: pedal,
    props: [{ t: 'bike' }], hi: ['thighs', 'calves'], cam: 'side',
  },
  treadmill: {
    kind: 'loop', a: walk(0, 8), b: walk(0, 8), ground: 'feet', floor: 0.16, grip: 'none', loop: (p) => walk(p, 8),
    props: [{ t: 'treadmill' }], hi: ['hips', 'thighs', 'calves'], cam: 'side',
  },
  rest_walk: {
    kind: 'loop', a: walk(0, 2), b: walk(0, 2), ground: 'feet', grip: 'none', loop: (p) => walk(p, 2),
    props: [], hi: ['thighs', 'calves'], cam: 'hero',
  },

  // ---------- push ----------
  incline_press: {
    kind: 'rep', ground: 'fixed', grip: 'barbell',
    a: { pitch: -60, y: 0.5, arm: { sf: -12, sa: 62, el: 100 }, leg: { hf: 30, kn: 90 } },
    b: { pitch: -60, y: 0.5, arm: { sf: 112, sa: 12, el: 4 }, leg: { hf: 30, kn: 90 } },
    props: [{ t: 'incline', deg: 30, seatY: 0.4 }], hi: ['chest', 'shoulders', 'arms'], cam: 'hero',
  },
  flat_press: {
    kind: 'rep', ground: 'fixed', grip: 'barbell',
    a: { ...lying(0.56), arm: { sf: -10, sa: 66, el: 96 }, leg: benchLegs },
    b: { ...lying(0.56), arm: { sf: 90, sa: 12, el: 4 }, leg: benchLegs },
    props: [{ t: 'bench', z0: -0.78, z1: 0.22 }], hi: ['chest', 'arms'], cam: 'hero',
  },
  flat_db_press: {
    kind: 'rep', ground: 'fixed', grip: 'dumbbells',
    a: { ...lying(0.56), arm: { sf: -16, sa: 62, el: 98 }, leg: benchLegs },
    b: { ...lying(0.56), arm: { sf: 90, sa: 6, el: 4 }, leg: benchLegs },
    props: [{ t: 'bench', z0: -0.78, z1: 0.22 }], hi: ['chest', 'arms'], cam: 'hero',
  },
  ohp: {
    kind: 'rep', ground: 'feet', grip: 'barbell',
    a: { lean: -2, arm: { sf: 62, sa: 30, el: 142 }, leg: { ha: 4 } },
    b: { lean: -3, head: 6, arm: { sf: 172, sa: 14, el: 4 }, leg: { ha: 4 } },
    props: [], hi: ['shoulders', 'arms'], cam: 'hero',
  },
  lateral_raise: {
    kind: 'rep', ground: 'feet', grip: 'dumbbells',
    a: { lean: 4, arm: { sf: 12, sa: 10, el: 14 }, leg: { ha: 3, kn: 4 } },
    b: { lean: 4, arm: { sf: 16, sa: 84, el: 14 }, leg: { ha: 3, kn: 4 } },
    props: [], hi: ['shoulders'], cam: 'front',
  },
  pec_fly: {
    kind: 'rep', ground: 'feet', grip: 'handles',
    a: { arm: { sf: 84, sy: 72, el: 22 }, leg: { ha: 3 } },
    b: { arm: { sf: 86, sy: 4, el: 22 }, leg: { ha: 3 } },
    props: [], hi: ['chest'], cam: 'front',
  },
  triceps_pushdown: {
    kind: 'rep', ground: 'feet', grip: 'cable-bar', pulley: [0, 2.05, 0.5],
    a: { lean: 10, arm: { sf: 8, sa: 4, el: 112 }, leg: { kn: 6 } },
    b: { lean: 10, arm: { sf: 4, sa: 4, el: 2 }, leg: { kn: 6 } },
    props: [{ t: 'tower', at: [0, 2.05, 0.5] }], hi: ['arms'], cam: 'side',
  },
  oh_triceps_ext: {
    kind: 'rep', ground: 'feet', grip: 'single-db',
    a: { lean: -2, arm: { sf: 162, sa: 8, el: 142 }, leg: { ha: 4 } },
    b: { lean: -2, arm: { sf: 170, sa: 8, el: 4 }, leg: { ha: 4 } },
    props: [], hi: ['arms'], cam: 'hero',
  },

  // ---------- pull ----------
  lat_pulldown: {
    kind: 'rep', ground: 'fixed', grip: 'cable-bar', pulley: [0, 2.3, 0.12],
    a: { y: 0.5, lean: -6, arm: { sf: 8, sa: 152, tw: 90, el: 6 }, leg: seated },
    b: { y: 0.5, lean: -15, head: 8, arm: { sf: 4, sa: 42, tw: 90, el: 122 }, leg: seated },
    props: [{ t: 'seat', y: 0.44 }, { t: 'knee-pad' }, { t: 'tower', at: [0, 2.3, 0.12] }], hi: ['back', 'arms'], cam: 'hero',
  },
  lat_pulldown_close: {
    kind: 'rep', ground: 'fixed', grip: 'vbar', pulley: [0, 2.3, 0.12],
    a: { y: 0.5, lean: -6, arm: { sf: 172, sa: 6, el: 6 }, leg: seated },
    b: { y: 0.5, lean: -16, head: 8, arm: { sf: -8, sa: 8, el: 128 }, leg: seated },
    props: [{ t: 'seat', y: 0.44 }, { t: 'knee-pad' }, { t: 'tower', at: [0, 2.3, 0.12] }], hi: ['back', 'arms'], cam: 'side',
  },
  seated_row: {
    kind: 'rep', ground: 'fixed', grip: 'vbar', pulley: [0, 0.42, 1.35],
    a: { y: 0.44, lean: 12, arm: { sf: 78, el: 4 }, leg: { hf: 80, kn: 22, an: -10 } },
    b: { y: 0.44, lean: -6, head: 4, arm: { sf: -32, sa: 6, el: 104 }, leg: { hf: 80, kn: 22, an: -10 } },
    props: [{ t: 'seat', y: 0.38, back: 0 }, { t: 'footplate', z: 0.82 }, { t: 'tower', at: [0, 0.42, 1.35] }], hi: ['back'], cam: 'side',
  },
  tbar_row: {
    kind: 'rep', ground: 'feet', grip: 'tbar',
    a: { pitch: 48, leg: { hf: 64, kn: 24, an: -8 }, head: -30, arm: { sf: 48, el: 4 } },
    b: { pitch: 48, leg: { hf: 64, kn: 24, an: -8 }, head: -30, arm: { sf: -6, sa: 12, el: 96 } },
    props: [{ t: 'anchor', at: [0, 0.03, -1.15] }], hi: ['back'], cam: 'side',
  },
  face_pull: {
    kind: 'rep', ground: 'feet', grip: 'rope', pulley: [0, 1.62, 1.25],
    a: { lean: -4, arm: { sf: 86, sy: 4, el: 4 }, legL: { hf: 10, kn: 10 }, legR: { hf: -12 } },
    b: { lean: -4, arm: { sf: 92, sy: 72, el: 108 }, legL: { hf: 10, kn: 10 }, legR: { hf: -12 } },
    props: [{ t: 'tower', at: [0, 1.62, 1.25] }], hi: ['shoulders', 'back'], cam: 'side',
  },
  incline_curl: {
    kind: 'rep', ground: 'fixed', grip: 'dumbbells',
    a: { pitch: -45, y: 0.52, arm: { sf: -42, sa: 8, el: 6 }, leg: { hf: 45, kn: 90 } },
    b: { pitch: -45, y: 0.52, arm: { sf: -38, sa: 8, el: 138 }, leg: { hf: 45, kn: 90 } },
    props: [{ t: 'incline', deg: 45, seatY: 0.42 }], hi: ['arms'], cam: 'side',
  },
  hammer_curl: {
    kind: 'rep', ground: 'feet', grip: 'hammer',
    a: { arm: { sf: 2, sa: 6, el: 6 }, leg: { ha: 3 } },
    b: { arm: { sf: 8, sa: 6, el: 136 }, leg: { ha: 3 } },
    props: [], hi: ['arms', 'forearms'], cam: 'side',
  },
  hammer_curl_single: {
    kind: 'rep', ground: 'feet', grip: 'hammer-r',
    a: { armL: { sf: 0, sa: 8, el: 8 }, armR: { sf: 2, sa: 6, el: 6 }, leg: { ha: 3 } },
    b: { armL: { sf: 0, sa: 8, el: 8 }, armR: { sf: 8, sa: 6, el: 136 }, leg: { ha: 3 } },
    props: [], hi: ['arms', 'forearms'], cam: 'hero',
  },
  single_arm_row: {
    kind: 'rep', ground: 'feet', grip: 'dumbbell-r',
    a: { pitch: 78, head: -40, armL: { sf: 78, el: 0 }, armR: { sf: 78, el: 2 }, legL: { hf: 78, kn: 90, an: 30 }, legR: { hf: 70, kn: 8, ha: -6 } },
    b: { pitch: 78, head: -40, armL: { sf: 78, el: 0 }, armR: { sf: 2, sa: 10, el: 98 }, legL: { hf: 78, kn: 90, an: 30 }, legR: { hf: 70, kn: 8, ha: -6 } },
    props: [{ t: 'bench', z0: -0.15, z1: 0.95, y: 0.45 }], hi: ['back'], cam: 'hero',
  },

  // ---------- legs ----------
  smith_squat: {
    kind: 'rep', ground: 'feet', grip: 'back-bar', footZ: 0.12,
    a: { lean: 28, head: -18, arm: { sf: -15, sa: 58, tw: 90, el: 112 }, leg: { hf: 102, kn: 112, ha: 8, an: -12 } },
    b: { lean: 4, arm: { sf: -15, sa: 58, tw: 90, el: 112 }, leg: { hf: 2, kn: 2, ha: 8, an: 0 } },
    props: [{ t: 'smith' }], hi: ['thighs', 'hips'], cam: 'hero',
  },
  leg_press_mid: {
    kind: 'rep', ground: 'fixed', grip: 'none',
    a: { pitch: -58, y: 0.5, arm: { sf: -10, sa: 18, el: 30 }, leg: { hf: 132, kn: 104, an: -28, ha: 8 } },
    b: { pitch: -58, y: 0.5, arm: { sf: -10, sa: 18, el: 30 }, leg: { hf: 80, kn: 6, an: -6, ha: 8 } },
    props: [{ t: 'incline', deg: 32, seatY: 0.42 }, { t: 'sled', deg: 45 }], hi: ['thighs'], cam: 'side',
  },
  leg_press_high: {
    kind: 'rep', ground: 'fixed', grip: 'none',
    a: { pitch: -58, y: 0.5, arm: { sf: -10, sa: 18, el: 30 }, leg: { hf: 140, kn: 96, an: -38, ha: 16 } },
    b: { pitch: -58, y: 0.5, arm: { sf: -10, sa: 18, el: 30 }, leg: { hf: 86, kn: 4, an: -4, ha: 16 } },
    props: [{ t: 'incline', deg: 32, seatY: 0.42 }, { t: 'sled', deg: 45 }], hi: ['hips', 'thighs'], cam: 'side',
  },
  leg_extension: {
    kind: 'rep', ground: 'fixed', grip: 'none',
    a: { y: 0.56, lean: -8, arm: { sf: 4, sa: 22, el: 20 }, leg: { hf: 92, kn: 92, an: -10 } },
    b: { y: 0.56, lean: -8, arm: { sf: 4, sa: 22, el: 20 }, leg: { hf: 92, kn: 4, an: -10 } },
    props: [{ t: 'seat', y: 0.5, back: -8 }, { t: 'roller', at: 'shin' }], hi: ['thighs'], cam: 'side',
  },
  hamstring_curl: {
    kind: 'rep', ground: 'fixed', grip: 'none',
    a: { pitch: 90, y: 0.62, z: 0.1, head: -20, arm: { sf: 150, sa: 22, el: 70 }, leg: { hf: -4, kn: 2, an: -10 } },
    b: { pitch: 90, y: 0.62, z: 0.1, head: -20, arm: { sf: 150, sa: 22, el: 70 }, leg: { hf: -4, kn: 112, an: -10 } },
    props: [{ t: 'bench', z0: -0.4, z1: 0.75, y: 0.5 }, { t: 'roller', at: 'heel' }], hi: ['thighs'], cam: 'side',
  },
  calf_raise: {
    kind: 'rep', ground: 'toes', floor: 0.1, grip: 'none',
    a: { arm: { sa: 10, el: 6 }, leg: { ha: 3, an: -22 } },
    b: { arm: { sa: 10, el: 6 }, leg: { ha: 3, an: 34 } },
    props: [{ t: 'step' }], hi: ['calves'], cam: 'side',
  },
  lying_leg_raise: {
    kind: 'rep', ground: 'fixed', grip: 'none',
    a: { ...lying(0.1), arm: { sa: 16 }, leg: { hf: 8, an: 25 } },
    b: { ...lying(0.1), arm: { sa: 16 }, leg: { hf: 92, an: 25 } },
    props: [{ t: 'mat' }], hi: ['core'], cam: 'side',
  },

  // ---------- lower ----------
  deadlift: {
    kind: 'rep', ground: 'feet', grip: 'barbell',
    a: { pitch: 56, head: -30, arm: { sf: 46, sa: 6 }, leg: { hf: 120, kn: 100, an: -40, ha: 5 } },
    b: { pitch: 0, head: 0, arm: { sf: 0, sa: 6 }, leg: { hf: 0, kn: 0, an: 0, ha: 5 } },
    props: [], hi: ['hips', 'thighs', 'back'], cam: 'side',
  },
  hip_thrust: {
    kind: 'rep', ground: 'fixed', grip: 'hip-bar',
    a: { pitch: -60, y: 0.26, z: -0.02, head: 20, arm: { sf: 16, sa: 20, el: 24 }, leg: { hf: 64, kn: 124, ha: 10 } },
    b: { pitch: -90, y: 0.5, z: 0.04, head: 40, arm: { sf: 16, sa: 20, el: 24 }, leg: { hf: 0, kn: 90, ha: 10 } },
    props: [{ t: 'cross-bench', z: -0.5, y: 0.42 }], hi: ['hips'], cam: 'side',
  },
  plank: {
    kind: 'hold', ground: 'fixed', grip: 'none',
    a: { pitch: 79, y: 0.3, z: 0, head: -10, arm: { sf: 79, sa: 6, el: 90 }, leg: { an: 72 } },
    b: { pitch: 80, y: 0.31, z: 0, head: -10, arm: { sf: 80, sa: 6, el: 90 }, leg: { an: 72 } },
    props: [{ t: 'mat' }], hi: ['core'], cam: 'side',
  },

  ...ALT_ANIMS,
  // the easy walk and the bike reuse the plan's own demos
  easy_treadmill: {
    kind: 'loop', a: walk(0, 4), b: walk(0, 4), ground: 'feet', floor: 0.16, grip: 'none', loop: (p) => walk(p, 4),
    props: [{ t: 'treadmill' }], hi: ['thighs', 'calves'], cam: 'side',
  },
  exercise_bike: {
    kind: 'loop', a: pedal(0), b: pedal(0), ground: 'fixed', grip: 'none', loop: pedal,
    props: [{ t: 'bike' }], hi: ['thighs', 'calves'], cam: 'side',
  },
}

/** the spec for a key, falling back to a standing figure so a new exercise never breaks the stage */
export const specFor = (key: string): Spec => ANIMS[key] ?? ANIMS.rest_walk

/** the pose at `t` seconds into the demo */
/** seconds the arms trail the hips and legs in a whole-body lift, as they do in a real squat or row */
export const ARM_LAG = 0.06

/** whether a lift moves the legs or the trunk, so the arms should follow a beat behind */
const wholeBody = new WeakMap<Spec, boolean>()
function movesTrunk(spec: Spec): boolean {
  let v = wholeBody.get(spec)
  if (v === undefined) {
    const k = (p: Pose) => JSON.stringify([p.lean, p.pitch, p.y, p.leg, p.legL, p.legR])
    // a bar resting on the back or the hips moves with the body, so the hands must stay on it
    v = k(spec.a) !== k(spec.b) && spec.grip !== 'back-bar' && spec.grip !== 'hip-bar'
    wholeBody.set(spec, v)
  }
  return v
}

export function poseAt(spec: Spec, t: number, speed = 1): { pose: Pose; rep: ReturnType<typeof repAt> } {
  const rep = repAt(t * speed)
  if (spec.kind === 'loop' && spec.loop) return { pose: spec.loop((t * speed * (spec.cycle ? 1 / spec.cycle : spec.ground === 'fixed' ? 1.1 : 0.85)) % 1), rep }
  if (spec.kind === 'hold') return { pose: mix(spec.a, spec.b, (Math.sin(t * 1.4) + 1) / 2), rep }
  if (spec.path) return { pose: spec.path(rep.pos), rep }
  const pose = mix(spec.a, spec.b, rep.pos)
  if (movesTrunk(spec)) {
    // the arms follow the trunk a moment later, so a big lift reads as one chain, not a puppet
    const late = mix(spec.a, spec.b, repAt(t * speed - ARM_LAG).pos)
    pose.armL = late.armL
    pose.armR = late.armR
  }
  return { pose, rep }
}

/** joints for a pose with the spec's floor contact applied */
export function place(spec: Spec, pose: Pose): Joints {
  const j = solve(pose)
  if (spec.ground === 'feet') return plant(j, spec.floor ?? 0, spec.footZ ?? 0)
  if (spec.ground === 'toes') {
    // stand on the balls of the feet on the step, heels free to drop below it
    const low = Math.min(j.side.L.toe[1], j.side.R.toe[1])
    const midX = (j.side.L.ankle[0] + j.side.R.ankle[0]) / 2
    const midZ = (j.side.L.ankle[2] + j.side.R.ankle[2]) / 2
    return shift(j, [-midX, (spec.floor ?? 0) - low, (spec.footZ ?? 0) - midZ])
  }
  if (spec.ground === 'hands') return shift(j, sub(spec.at ?? [0, 2.15, 0], scale(add(j.side.L.hand, j.side.R.hand), 0.5)))
  if (spec.ground === 'knees') return shift(j, sub(spec.at ?? [0, 0.07, 0], scale(add(j.side.L.knee, j.side.R.knee), 0.5)))
  return j
}
