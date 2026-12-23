// The 3D form demos for the alternatives (src/data/moves.ts), in the same shape as the plan's own in anims.ts.
// `path` moves use leg and arm IK so hands stay on a fixed bar and feet stay on the floor, a box or a pedal.
import type { Spec } from './anims'
import { BODY, mix, type Arm, type Leg, type Pose, type V3 } from './skeleton'
import { armTo, benchLegs, legTo, lying, sampled, seated } from './ik'

const TAU = Math.PI * 2
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** a rep given as an exact pose function */
const path = (fn: (pos: number) => Pose, n?: number) => {
  const p = sampled(fn, mix, n)
  // the ends are only read when a demo is on screen, so nothing is worked out at start-up
  return {
    path: p,
    get a() { return p(0) },
    get b() { return p(1) },
  }
}
/**
 * Both legs reaching the same spot. `stance` is how far the feet are apart, as the hip angle when standing: the feet
 * keep that width while the hips drop, so the knees open on the way down, as in a real squat.
 */
function legsAt(pose: Pose, ankle: V3, stance = 0): Leg {
  const hip: V3 = [0, pose.y!, pose.z ?? 0]
  const out = (BODY.thigh + BODY.shin) * Math.sin((stance * Math.PI) / 180)
  if (pose.pitch) {
    // a tipped trunk opens the legs about its own axis: use the leg's length along that axis
    const l = legTo(hip, ankle, pose.pitch)
    const along = BODY.thigh * Math.cos((l.hf * Math.PI) / 180) + BODY.shin * Math.cos(((l.hf - l.kn) * Math.PI) / 180)
    return { ...l, ha: (Math.asin(Math.min(0.5, out / Math.max(along, 0.1))) * 180) / Math.PI }
  }
  const down = hip[1] - ankle[1]
  // the leg works in a plane tilted out by `ha`, where the drop to the foot is a little longer
  return { ...legTo(hip, [0, hip[1] - Math.hypot(down, out), ankle[2]], 0), ha: (Math.atan2(out, down) * 180) / Math.PI }
}

// ---------- shared starting positions ----------
const INCLINE = { pitch: -60, y: 0.5, leg: { hf: 30, kn: 90 } }
const UPRIGHT = { pitch: -10, y: 0.5, leg: { hf: 80, kn: 90 } }
const FLAT_BENCH: Spec['props'] = [{ t: 'bench', z0: -0.78, z1: 0.22 }]
const STAND: Leg = { ha: 4 }
const HINGE = { pitch: 48, leg: { hf: 64, kn: 24, an: -8 }, head: -30 }
const LOW_FRONT: V3 = [0, 0.15, 0.7]
const RESTING: Arm = { sf: 0, sa: 8, el: 10 }

/** a straight body tipped over its toes, for push-ups; hands on the floor at a fixed spot */
function pushUp(feet: number, low: number, high: number) {
  const toe: V3 = [0, feet + 0.15, -0.95]
  // shoulder height at the bottom and the top decides how far the body tips
  const at = (shoulder: number): Pose => {
    const hipToToe = BODY.thigh + BODY.shin
    const L = hipToToe + BODY.shoulderY
    const rise = Math.asin((shoulder - toe[1]) / L)
    const pitch = 90 - (rise * 180) / Math.PI
    return { pitch, y: toe[1] + hipToToe * Math.sin(rise), z: toe[2] + hipToToe * Math.cos(rise), head: feet ? -24 : -12, leg: { an: 0 } }
  }
  const top = at(high)
  const hands: V3 = [0.27, 0.03, top.z! + BODY.shoulderY * Math.sin((top.pitch! * Math.PI) / 180) - 0.02]
  return path((pos) => {
    const p = at(lerp(low, high, pos))
    return { ...p, arm: armTo(p, hands, { sf: lerp(20, 75, pos), sa: lerp(50, 15, pos), sy: 0 }) }
  })
}

/** a squat with the feet planted: the pelvis goes from `lo` to standing while the trunk leans */
function squat(o: { lo: V3; lean: number; ha?: number; ankle?: number; arm: Arm | ((pos: number) => Arm) }) {
  const ankle: V3 = [0, o.ankle ?? BODY.sole, 0]
  const hi = (BODY.thigh + BODY.shin) * Math.cos(((o.ha ?? 6) * Math.PI) / 180) + ankle[1] - 0.004
  return path((pos) => {
    const s = 1 - pos
    const p: Pose = { y: lerp(hi, o.lo[1], s), z: lerp(0, o.lo[2], s), lean: lerp(3, o.lean, s), head: lerp(0, -o.lean * 0.6, s) }
    return { ...p, arm: typeof o.arm === 'function' ? o.arm(pos) : o.arm, leg: legsAt(p, ankle, o.ha ?? 6) }
  })
}

/** a hip hinge with the feet planted: hips go back as the trunk comes down */
function hinge(o: { pitch: number; back: number; drop: number; arm: (pitch: number) => Arm; ha?: number }) {
  const hi = BODY.thigh + BODY.shin + BODY.sole - 0.003
  return path((pos) => {
    const s = 1 - pos
    const p: Pose = { pitch: o.pitch * s, y: hi - o.drop * s, z: -o.back * s, head: -o.pitch * 0.45 * s }
    return { ...p, arm: o.arm(p.pitch!), leg: legsAt(p, [0, BODY.sole, 0], o.ha ?? 3) }
  })
}

/** hanging arms: straight down in the world whatever the trunk does */
const hang = (sa = 6) => (pitch: number): Arm => ({ sf: pitch, sa, el: 3 })

/** one foot forward, one back: a split stance that lowers and stands up; the right leg works */
function split(o: { front: number; back: V3; low: number; stand: number; lean: number; together?: boolean }) {
  return path((pos) => {
    const s = 1 - pos
    // on a reverse lunge the back foot travels from beside the front foot to behind it
    const step = o.together ? Math.min(1, s * 1.15) : 1
    const y = lerp(o.stand, o.low, o.together ? s * s : s)
    const p: Pose = { y, z: o.together ? lerp(0.04, -0.22, s) : -0.08, lean: lerp(2, o.lean, s), head: -4 * s }
    const hip: V3 = [0, y, p.z!]
    const back: V3 = [0, lerp(BODY.sole, o.back[1], step) + (o.together ? 0.1 * Math.sin(Math.PI * step) : 0), lerp(o.front, o.back[2], step)]
    const l = legTo(hip, back, 0)
    return {
      ...p,
      arm: { sf: p.lean, sa: 8, el: 4 },
      legR: legTo(hip, [0, BODY.sole, o.front], 0),
      legL: { ...l, an: l.an + (o.back[1] > 0.3 ? 70 : 48) * step },
    }
  })
}

const HANDS_ON_DB: Arm = { sf: 36, sa: 0, sy: -24, el: 126 }

/** arms and legs of someone on a cross-trainer at phase p */
function stride(p: number): Pose {
  const c = Math.cos(p * TAU), s = Math.sin(p * TAU)
  const base: Pose = { y: 1.06, z: 0, lean: 6, head: -4 }
  const foot = (k: number): V3 => [0, 0.27 + 0.07 * k * s, 0.02 + 0.2 * k * c]
  return {
    ...base,
    legL: legTo([0, 1.06, 0], foot(1), 0),
    legR: legTo([0, 1.06, 0], foot(-1), 0),
    armL: { sf: 48 - 20 * c, sa: 6, el: 62 + 18 * c },
    armR: { sf: 48 + 20 * c, sa: 6, el: 62 - 18 * c },
  }
}

function climb(p: number): Pose {
  const s = Math.sin(p * TAU)
  const base: Pose = { y: 1.14, z: 0, lean: 10, head: -8 }
  const foot = (k: number): V3 => [0, 0.42 + 0.13 * k * s, 0.12 + 0.05 * k * s]
  return { ...base, legL: legTo([0, 1.14, 0], foot(1), 0), legR: legTo([0, 1.14, 0], foot(-1), 0), arm: { sf: 48, sa: 10, el: 42 } }
}

/** one rowing stroke: legs, then back, then arms, and back again in the opposite order */
function rowStroke(p: number): Pose {
  // drive takes a third of the stroke, the glide back two thirds
  const u = p < 0.36 ? p / 0.36 : 1 - (p - 0.36) / 0.64
  const part = (from: number, to: number) => {
    const x = Math.max(0, Math.min(1, (u - from) / (to - from)))
    return x * x * (3 - 2 * x)
  }
  const legs = part(0, 0.72), body = part(0.35, 0.9), arms = part(0.62, 1)
  const pose: Pose = { y: 0.38, z: lerp(0.16, -0.3, legs), lean: lerp(24, -16, body), head: lerp(-12, 6, body) }
  return {
    ...pose,
    leg: { ...legTo([0, 0.38, pose.z!], [0, 0.24, 0.52], 0), an: lerp(12, -8, legs), ha: 3 },
    arm: { sf: lerp(76, -26, arms) - lerp(0, 8, body), sa: 8, el: lerp(4, 100, arms) },
  }
}

const deadBug = (p: number): Pose => {
  const s = Math.sin(p * TAU)
  // one side reaches while the other waits, then they change
  const l = Math.max(0, s), r = Math.max(0, -s)
  const arm = (x: number): Arm => ({ sf: 90 + 78 * x, sa: 4, el: 4 })
  const leg = (x: number): Leg => ({ hf: 90 - 76 * x, kn: 90 - 82 * x, an: 10 })
  return { ...lying(0.1), armL: arm(l), armR: arm(r), legL: leg(r), legR: leg(l) }
}

/** kneeling with a straight body tipped by `tip` degrees (forward is positive); the shins stay on the floor */
const kneel = (tip: number, extra: Partial<Pose> = {}): Pose => ({ pitch: tip, leg: { kn: 90 - tip, an: 78, ha: 4 }, ...extra })

const rep = (s: Omit<Spec, 'kind'>): Spec => ({ kind: 'rep', ...s })
/** keeps the lazy ends of `path` when a spec is built from it */
const repPath = (p: ReturnType<typeof path>, s: Omit<Spec, 'kind' | 'a' | 'b' | 'path'>): Spec => Object.defineProperties({ kind: 'rep', ...s } as Spec, Object.getOwnPropertyDescriptors(p))
const loop = (fn: (p: number) => Pose, cycle: number, s: Omit<Spec, 'kind' | 'a' | 'b' | 'loop' | 'ground' | 'cam'> & { cam?: Spec['cam'] }): Spec => ({
  kind: 'loop', a: fn(0), b: fn(0.5), loop: fn, cycle, ground: 'fixed', cam: 'side', ...s,
})

export const ALT_ANIMS: Record<string, Spec> = {
  // ---------- chest ----------
  smith_incline_press: rep({
    ground: 'fixed', grip: 'barbell',
    a: { ...INCLINE, arm: { sf: -6, sa: 60, el: 98 } },
    b: { ...INCLINE, arm: { sf: 108, sa: 12, el: 6 } },
    props: [{ t: 'incline', deg: 30, seatY: 0.4 }, { t: 'smith', rail: true }], hi: ['chest', 'shoulders', 'arms'], cam: 'hero',
  }),
  incline_db_press: rep({
    ground: 'fixed', grip: 'dumbbells',
    a: { ...INCLINE, arm: { sf: -14, sa: 60, el: 100 } },
    b: { ...INCLINE, arm: { sf: 112, sa: 6, el: 4 } },
    props: [{ t: 'incline', deg: 30, seatY: 0.4 }], hi: ['chest', 'shoulders', 'arms'], cam: 'hero',
  }),
  machine_incline_press: rep({
    ground: 'fixed', grip: 'lever', pivot: [0.42, 1.45, -0.75],
    a: { pitch: -32, y: 0.5, arm: { sf: 6, sa: 56, el: 112 }, leg: { hf: 58, kn: 90 } },
    b: { pitch: -32, y: 0.5, arm: { sf: 112, sa: 10, el: 6 }, leg: { hf: 58, kn: 90 } },
    props: [{ t: 'incline', deg: 58, seatY: 0.4 }], hi: ['chest', 'shoulders', 'arms'], cam: 'hero',
  }),
  feet_up_push_up: repPath(pushUp(0.43, 0.23, 0.58), {
    ground: 'fixed', grip: 'none',
    props: [{ t: 'cross-bench', z: -0.98, y: 0.42 }], hi: ['chest', 'shoulders', 'arms'], cam: 'side',
  }),
  smith_flat_press: rep({
    ground: 'fixed', grip: 'barbell',
    a: { ...lying(0.56), arm: { sf: -4, sa: 66, el: 96 }, leg: benchLegs },
    b: { ...lying(0.56), arm: { sf: 88, sa: 12, el: 4 }, leg: benchLegs },
    props: [...FLAT_BENCH, { t: 'smith', rail: true }], hi: ['chest', 'arms'], cam: 'hero',
  }),
  machine_chest_press: rep({
    ground: 'fixed', grip: 'lever', pivot: [0.42, 1.75, 0.12],
    a: { y: 0.5, lean: -6, arm: { sf: 0, sa: 62, el: 104 }, leg: seated },
    b: { y: 0.5, lean: -6, arm: { sf: 84, sa: 10, el: 6 }, leg: seated },
    props: [{ t: 'seat', y: 0.44, back: -6 }], hi: ['chest', 'arms'], cam: 'hero',
  }),
  push_up: repPath(pushUp(0, 0.14, 0.6), {
    ground: 'fixed', grip: 'none',
    props: [{ t: 'mat' }], hi: ['chest', 'arms'], cam: 'side',
  }),
  pec_deck: rep({
    ground: 'fixed', grip: 'lever', pivot: [0.2, 1.75, -0.04],
    a: { y: 0.5, lean: -3, arm: { sf: 84, sy: 74, el: 24 }, leg: seated },
    b: { y: 0.5, lean: -3, arm: { sf: 84, sy: -8, el: 24 }, leg: seated },
    props: [{ t: 'seat', y: 0.44, back: -3 }], hi: ['chest'], cam: 'front',
  }),
  flat_db_fly: rep({
    ground: 'fixed', grip: 'hammer',
    a: { ...lying(0.56), arm: { sf: 86, sy: 80, el: 26 }, leg: benchLegs },
    b: { ...lying(0.56), arm: { sf: 90, sy: -6, el: 22 }, leg: benchLegs },
    props: FLAT_BENCH, hi: ['chest'], cam: 'hero',
  }),
  incline_db_fly: rep({
    ground: 'fixed', grip: 'hammer',
    a: { ...INCLINE, arm: { sf: 96, sy: 78, el: 26 } },
    b: { ...INCLINE, arm: { sf: 108, sy: -6, el: 22 } },
    props: [{ t: 'incline', deg: 30, seatY: 0.4 }], hi: ['chest', 'shoulders'], cam: 'hero',
  }),

  // ---------- shoulders ----------
  seated_db_press: rep({
    ground: 'fixed', grip: 'dumbbells',
    a: { ...UPRIGHT, arm: { sf: 8, sa: 80, tw: 90, el: 98 } },
    b: { ...UPRIGHT, arm: { sf: 8, sa: 166, tw: 90, el: 10 } },
    props: [{ t: 'incline', deg: 80, seatY: 0.42 }], hi: ['shoulders', 'arms'], cam: 'hero',
  }),
  smith_shoulder_press: rep({
    ground: 'fixed', grip: 'barbell',
    a: { ...UPRIGHT, arm: { sf: 62, sa: 34, el: 132 } },
    b: { ...UPRIGHT, arm: { sf: 164, sa: 14, el: 6 } },
    props: [{ t: 'incline', deg: 80, seatY: 0.42 }, { t: 'smith', rail: true }], hi: ['shoulders', 'arms'], cam: 'hero',
  }),
  machine_shoulder_press: rep({
    ground: 'fixed', grip: 'lever', pivot: [0.42, 1.2, -0.7],
    a: { ...UPRIGHT, arm: { sf: 40, sa: 52, tw: 40, el: 122 } },
    b: { ...UPRIGHT, arm: { sf: 158, sa: 14, el: 8 } },
    props: [{ t: 'incline', deg: 80, seatY: 0.42 }], hi: ['shoulders', 'arms'], cam: 'hero',
  }),
  cable_lateral_raise: rep({
    ground: 'feet', grip: 'handle-r', pulley: [0.75, 0.15, 0.1],
    a: { armL: { sa: 30, el: 60 }, armR: { sf: 16, sa: -8, el: 10 }, leg: STAND },
    b: { armL: { sa: 30, el: 60 }, armR: { sf: 16, sa: 84, el: 14 }, leg: STAND },
    props: [{ t: 'tower', at: [0.75, 0.15, 0.1] }], hi: ['shoulders'], cam: 'front',
  }),
  machine_lateral_raise: rep({
    ground: 'fixed', grip: 'lever', pivot: [0.2, 0.96, -0.3],
    a: { y: 0.5, lean: 0, arm: { sf: 0, sa: 14, el: 88 }, leg: seated },
    b: { y: 0.5, lean: 0, arm: { sf: 0, sa: 86, el: 88 }, leg: seated },
    props: [{ t: 'seat', y: 0.44, back: 0 }], hi: ['shoulders'], cam: 'front',
  }),
  seated_lateral_raise: rep({
    ground: 'fixed', grip: 'dumbbells',
    a: { y: 0.5, lean: 4, arm: { sf: 6, sa: 14, el: 14 }, leg: seated },
    b: { y: 0.5, lean: 4, arm: { sf: 14, sa: 84, el: 14 }, leg: seated },
    props: [{ t: 'bench', z0: -0.75, z1: 0.2, y: 0.44 }], hi: ['shoulders'], cam: 'front',
  }),
  reverse_pec_deck: rep({
    ground: 'fixed', grip: 'lever', pivot: [0.2, 1.75, 0.04],
    a: { y: 0.5, lean: 6, arm: { sf: 88, sy: 0, el: 16 }, leg: { hf: 87, kn: 94, ha: 16 } },
    b: { y: 0.5, lean: 6, arm: { sf: 88, sy: 88, el: 16 }, leg: { hf: 87, kn: 94, ha: 16 } },
    props: [{ t: 'seat', y: 0.44 }, { t: 'chest-pad' }], hi: ['shoulders', 'back'], cam: 'hero',
  }),
  rear_delt_raise: rep({
    ground: 'feet', grip: 'dumbbells',
    a: { pitch: 68, head: -30, arm: { sf: 68, sy: 4, el: 14 }, leg: { hf: 82, kn: 24, an: -8 } },
    b: { pitch: 68, head: -30, arm: { sf: 76, sy: 82, el: 14 }, leg: { hf: 82, kn: 24, an: -8 } },
    props: [], hi: ['shoulders', 'back'], cam: 'hero',
  }),
  band_pull_apart: rep({
    ground: 'feet', grip: 'band',
    a: { arm: { sf: 86, sy: 4, el: 6 }, leg: STAND },
    b: { arm: { sf: 86, sy: 82, el: 6 }, leg: STAND },
    props: [], hi: ['shoulders', 'back'], cam: 'hero',
  }),

  // ---------- triceps ----------
  rope_pushdown: rep({
    ground: 'feet', grip: 'rope', pulley: [0, 2.05, 0.5],
    a: { lean: 10, arm: { sf: 8, sa: 4, sy: -8, el: 112 }, leg: { kn: 6 } },
    b: { lean: 10, arm: { sf: 4, sa: 10, el: 4 }, leg: { kn: 6 } },
    props: [{ t: 'tower', at: [0, 2.05, 0.5] }], hi: ['arms'], cam: 'side',
  }),
  close_grip_press: rep({
    ground: 'fixed', grip: 'barbell',
    a: { ...lying(0.56), arm: { sf: -26, sa: 14, el: 108 }, leg: benchLegs },
    b: { ...lying(0.56), arm: { sf: 86, sa: 0, el: 4 }, leg: benchLegs },
    props: FLAT_BENCH, hi: ['arms', 'chest'], cam: 'hero',
  }),
  db_kickback: rep({
    ground: 'feet', grip: 'hammer',
    a: { pitch: 62, head: -30, arm: { sf: -4, sa: 8, el: 88 }, leg: { hf: 76, kn: 22, an: -8 } },
    b: { pitch: 62, head: -30, arm: { sf: -10, sa: 8, el: 4 }, leg: { hf: 76, kn: 22, an: -8 } },
    props: [], hi: ['arms'], cam: 'side',
  }),
  oh_cable_ext: rep({
    ground: 'feet', grip: 'rope', pulley: [0, 1.15, -0.95],
    a: { lean: 16, head: -8, arm: { sf: 158, sa: 6, el: 128 }, legL: { hf: 24, kn: 14, an: 4 }, legR: { hf: -20, kn: 6, an: 10 } },
    b: { lean: 16, head: -8, arm: { sf: 150, sa: 8, el: 6 }, legL: { hf: 24, kn: 14, an: 4 }, legR: { hf: -20, kn: 6, an: 10 } },
    props: [{ t: 'tower', at: [0, 1.15, -0.95] }], hi: ['arms'], cam: 'side',
  }),
  seated_ez_oh_ext: rep({
    ground: 'fixed', grip: 'ez',
    a: { ...UPRIGHT, arm: { sf: 160, sa: 4, el: 132 } },
    b: { ...UPRIGHT, arm: { sf: 170, sa: 4, el: 6 } },
    props: [{ t: 'incline', deg: 80, seatY: 0.42 }], hi: ['arms'], cam: 'side',
  }),
  lying_tri_ext: rep({
    ground: 'fixed', grip: 'ez',
    a: { ...lying(0.56), arm: { sf: 112, sa: 0, el: 112 }, leg: benchLegs },
    b: { ...lying(0.56), arm: { sf: 104, sa: 0, el: 4 }, leg: benchLegs },
    props: FLAT_BENCH, hi: ['arms'], cam: 'side',
  }),

  // ---------- back ----------
  assisted_pull_up: rep({
    ground: 'hands', at: [0, 2.2, 0], grip: 'pull-bar',
    a: { lean: 0, arm: { sf: 6, sa: 156, tw: 90, el: 6 }, leg: { hf: 12, kn: 90, an: 40 } },
    b: { lean: -8, head: 6, arm: { sf: 4, sa: 40, tw: 90, el: 128 }, leg: { hf: 18, kn: 90, an: 40 } },
    props: [{ t: 'assist' }], hi: ['back', 'arms'], cam: 'hero',
  }),
  one_arm_pulldown: rep({
    ground: 'fixed', grip: 'handle-r', pulley: [-0.19, 2.3, 0.14],
    a: { y: 0.5, lean: -4, armL: { sf: 30, sa: 6, el: 50 }, armR: { sf: 170, sa: 4, el: 4 }, leg: seated },
    b: { y: 0.5, lean: -8, armL: { sf: 30, sa: 6, el: 50 }, armR: { sf: -10, sa: 14, el: 126 }, leg: seated },
    props: [{ t: 'seat', y: 0.44 }, { t: 'knee-pad' }, { t: 'tower', at: [-0.19, 2.3, 0.14] }], hi: ['back'], cam: 'hero',
  }),
  straight_arm_pulldown: rep({
    ground: 'feet', grip: 'cable-bar', pulley: [0, 2.1, 0.85],
    a: { pitch: 22, head: -10, arm: { sf: 150, sa: 4, el: 10 }, leg: { hf: 30, kn: 14, an: -6 } },
    b: { pitch: 14, head: -6, arm: { sf: 26, sa: 4, el: 10 }, leg: { hf: 22, kn: 14, an: -6 } },
    props: [{ t: 'tower', at: [0, 2.1, 0.85] }], hi: ['back'], cam: 'side',
  }),
  chest_supported_row: rep({
    ground: 'feet', grip: 'dumbbells',
    a: { pitch: 45, head: -24, arm: { sf: 45, sa: 6, el: 4 }, leg: { hf: 26, kn: 10, an: 28, ha: 10 } },
    b: { pitch: 45, head: -24, arm: { sf: -22, sa: 26, el: 82 }, leg: { hf: 26, kn: 10, an: 28, ha: 10 } },
    props: [{ t: 'front-pad' }], hi: ['back'], cam: 'side',
  }),
  machine_row: rep({
    ground: 'fixed', grip: 'lever', pivot: [0.22, 0.12, 0.42],
    a: { y: 0.5, lean: 6, arm: { sf: 76, sa: 4, el: 6 }, leg: { hf: 82, kn: 80, ha: 14 } },
    b: { y: 0.5, lean: 4, arm: { sf: -28, sa: 14, el: 106 }, leg: { hf: 82, kn: 80, ha: 14 } },
    props: [{ t: 'seat', y: 0.44 }, { t: 'chest-pad' }], hi: ['back'], cam: 'side',
  }),
  one_arm_cable_row: rep({
    ground: 'fixed', grip: 'handle-r', pulley: [-0.1, 0.42, 1.35],
    a: { y: 0.44, lean: 10, armL: { sf: 28, sa: 4, el: 40 }, armR: { sf: 78, el: 4 }, leg: { hf: 80, kn: 22, an: -10 } },
    b: { y: 0.44, lean: -4, head: 3, armL: { sf: 28, sa: 4, el: 40 }, armR: { sf: -32, sa: 8, el: 104 }, leg: { hf: 80, kn: 22, an: -10 } },
    props: [{ t: 'seat', y: 0.38, back: 0 }, { t: 'footplate', z: 0.82 }, { t: 'tower', at: [-0.1, 0.42, 1.35] }], hi: ['back'], cam: 'side',
  }),
  barbell_row: rep({
    ground: 'feet', grip: 'barbell',
    a: { ...HINGE, arm: { sf: 48, sa: 10, el: 4 } },
    b: { ...HINGE, arm: { sf: -16, sa: 26, el: 92 } },
    props: [], hi: ['back'], cam: 'side',
  }),
  smith_row: rep({
    ground: 'feet', grip: 'barbell',
    a: { ...HINGE, arm: { sf: 48, sa: 10, el: 4 } },
    b: { ...HINGE, arm: { sf: -10, sa: 26, el: 88 } },
    props: [{ t: 'smith', rail: true }], hi: ['back'], cam: 'hero',
  }),
  inverted_row: repPath(
    path((pos) => {
      // a straight body turning about the heels, with the hands fixed on a bar over the lower chest
      const heel: V3 = [0, 0.05, 0.98]
      const rise = lerp(12, 28, pos)
      const r = (rise * Math.PI) / 180
      const L = BODY.thigh + BODY.shin + BODY.sole
      const p: Pose = { pitch: -90 + rise, y: heel[1] + L * Math.sin(r), z: heel[2] - L * Math.cos(r), leg: { ha: 3 } }
      return { ...p, arm: armTo(p, [0.3, 0.86, -0.18], { sf: lerp(80, 10, pos), sa: lerp(10, 50, pos) }) }
    }),
    { ground: 'fixed', grip: 'pull-bar', props: [], hi: ['back', 'arms'], cam: 'side' },
  ),

  // ---------- biceps and forearms ----------
  barbell_curl: rep({
    ground: 'feet', grip: 'ez',
    a: { arm: { sf: 2, sa: 8, el: 8 }, leg: STAND },
    b: { arm: { sf: 10, sa: 6, el: 132 }, leg: STAND },
    props: [], hi: ['arms'], cam: 'hero',
  }),
  cable_curl: rep({
    ground: 'feet', grip: 'handle-r', pulley: [-0.24, 0.15, -0.95],
    a: { lean: 6, armL: RESTING, armR: { sf: -42, sa: 6, el: 8 }, legL: { hf: 20, kn: 12, an: 4 }, legR: { hf: -16, kn: 6, an: 8 } },
    b: { lean: 6, armL: RESTING, armR: { sf: -34, sa: 6, el: 128 }, legL: { hf: 20, kn: 12, an: 4 }, legR: { hf: -16, kn: 6, an: 8 } },
    props: [{ t: 'tower', at: [-0.24, 0.15, -0.95] }], hi: ['arms'], cam: 'side',
  }),
  preacher_curl: rep({
    ground: 'fixed', grip: 'ez',
    a: { y: 0.56, lean: 10, arm: { sf: 56, sa: 2, el: 14 }, leg: { hf: 80, kn: 86, ha: 12 } },
    b: { y: 0.56, lean: 10, arm: { sf: 56, sa: 2, el: 124 }, leg: { hf: 80, kn: 86, ha: 12 } },
    props: [{ t: 'seat', y: 0.5 }, { t: 'preacher' }], hi: ['arms'], cam: 'side',
  }),
  rope_hammer_curl: rep({
    ground: 'feet', grip: 'rope', pulley: LOW_FRONT,
    a: { arm: { sf: 6, sa: 4, el: 12 }, leg: STAND },
    b: { arm: { sf: 12, sa: 2, el: 128 }, leg: STAND },
    props: [{ t: 'tower', at: LOW_FRONT }], hi: ['arms', 'forearms'], cam: 'side',
  }),
  cross_body_curl: rep({
    ground: 'feet', grip: 'hammer-r',
    a: { armL: RESTING, armR: { sf: 4, sa: 4, el: 8 }, leg: STAND },
    b: { armL: RESTING, armR: { sf: 22, sa: 2, sy: -26, tw: -34, el: 124 }, leg: STAND },
    props: [], hi: ['arms', 'forearms'], cam: 'front',
  }),
  reverse_curl: rep({
    ground: 'feet', grip: 'ez',
    a: { arm: { sf: 2, sa: 6, el: 8 }, leg: STAND },
    b: { arm: { sf: 8, sa: 6, el: 118 }, leg: STAND },
    props: [], hi: ['forearms', 'arms'], cam: 'side',
  }),

  // ---------- quads and glutes ----------
  back_squat: repPath(squat({ lo: [0, 0.44, -0.24], lean: 34, ha: 8, arm: { sf: -15, sa: 58, tw: 90, el: 112 } }), {
    ground: 'feet', grip: 'back-bar', props: [], hi: ['thighs', 'hips'], cam: 'hero',
  }),
  hack_squat: repPath(
    path((pos) => {
      // the back slides along a pad that leans 32 degrees, the feet stay on the plate
      const tilt = (32 * Math.PI) / 180
      const d = lerp(0.44, 0.865, pos)
      const foot: V3 = [0, 0.3, 0.38]
      const p: Pose = { pitch: -32, y: foot[1] + d * Math.cos(tilt), z: foot[2] - d * Math.sin(tilt) - 0.05, arm: { sf: 20, sa: 40, el: 118 } }
      const l = legTo([0, p.y!, p.z!], foot, -32)
      return { ...p, leg: { ...l, ha: 6 } }
    }),
    { ground: 'fixed', grip: 'none', props: [{ t: 'back-pad' }, { t: 'box', w: 0.7, h: 0.05, d: 0.5, at: [0, 0.23, 0.44] }], hi: ['thighs', 'hips'], cam: 'side' },
  ),
  goblet_squat: repPath(squat({ lo: [0, 0.4, -0.2], lean: 18, ha: 14, arm: HANDS_ON_DB }), {
    ground: 'feet', grip: 'single-db', props: [], hi: ['thighs', 'hips'], cam: 'hero',
  }),
  bulgarian_split_squat: repPath(split({ front: 0.3, back: [0, 0.5, -0.68], low: 0.5, stand: 0.84, lean: 14 }), {
    ground: 'fixed', grip: 'hammer', props: [{ t: 'cross-bench', z: -0.78, y: 0.42 }], hi: ['thighs', 'hips'], cam: 'side',
  }),
  step_up: repPath(
    path((pos) => {
      const box = 0.38
      const top = box + BODY.sole + BODY.thigh + BODY.shin - 0.01
      const y = lerp(0.9, top, pos), z = lerp(-0.16, 0.26, pos)
      const p: Pose = { y, z, lean: lerp(22, 2, pos), head: lerp(-10, 0, pos) }
      const hip: V3 = [0, y, z]
      // the back leg trails up beside the box and hangs there
      const l = legTo(hip, [0, lerp(BODY.sole + 0.05, box + 0.16, pos), lerp(-0.26, 0.14, pos)], 0)
      return { ...p, arm: { sf: p.lean, sa: 8, el: 4 }, legR: legTo(hip, [0, box + BODY.sole, 0.28], 0), legL: { ...l, an: l.an + lerp(34, 20, pos) } }
    }),
    { ground: 'fixed', grip: 'hammer', props: [{ t: 'box', w: 0.6, h: 0.38, d: 0.42, at: [0, 0.19, 0.34] }], hi: ['thighs', 'hips'], cam: 'side' },
  ),
  reverse_lunge: repPath(split({ front: 0.06, back: [0, 0.15, -0.8], low: 0.5, stand: 0.925, lean: 10, together: true }), {
    ground: 'fixed', grip: 'hammer', props: [], hi: ['thighs', 'hips'], cam: 'side',
  }),
  cable_leg_ext: rep({
    ground: 'fixed', grip: 'ankle-r', pulley: [-0.1, 0.12, -0.85],
    a: { y: 0.52, lean: -8, arm: { sf: -20, sa: 14, el: 6 }, legL: { hf: 88, kn: 90 }, legR: { hf: 92, kn: 96, an: -8 } },
    b: { y: 0.52, lean: -8, arm: { sf: -20, sa: 14, el: 6 }, legL: { hf: 88, kn: 90 }, legR: { hf: 92, kn: 4, an: -8 } },
    props: [{ t: 'seat', y: 0.46 }, { t: 'tower', at: [-0.1, 0.12, -0.85] }], hi: ['thighs'], cam: 'side',
  }),
  reverse_nordic: rep({
    ground: 'knees', at: [0, 0.07, 0.1], grip: 'none',
    a: kneel(-52, { head: 14, arm: { sf: 44, sa: -6, sy: -30, el: 110 } }),
    b: kneel(0, { arm: { sf: 44, sa: -6, sy: -30, el: 110 } }),
    props: [{ t: 'mat' }], hi: ['thighs'], cam: 'side',
  }),
  heels_up_squat: repPath(squat({ lo: [0, 0.42, -0.1], lean: 10, ha: 8, ankle: BODY.sole + 0.05, arm: HANDS_ON_DB }), {
    ground: 'feet', grip: 'single-db', props: [{ t: 'box', w: 0.4, h: 0.045, d: 0.14, at: [0, 0.022, -0.06] }], hi: ['thighs'], cam: 'side',
  }),
  sumo_squat: repPath(squat({ lo: [0, 0.52, -0.12], lean: 16, ha: 30, arm: (pos) => ({ sf: lerp(16, 6, pos), sa: -14, el: 6 }) }), {
    ground: 'feet', grip: 'single-db', props: [], hi: ['hips', 'thighs'], cam: 'front',
  }),

  // ---------- hamstrings and hinge ----------
  seated_leg_curl: rep({
    ground: 'fixed', grip: 'none',
    a: { y: 0.6, lean: -10, arm: { sf: 4, sa: 22, el: 20 }, leg: { hf: 90, kn: 8, an: -8 } },
    b: { y: 0.6, lean: -10, arm: { sf: 4, sa: 22, el: 20 }, leg: { hf: 90, kn: 112, an: -8 } },
    props: [{ t: 'seat', y: 0.54, back: -10 }, { t: 'knee-pad' }, { t: 'roller', at: 'heel' }], hi: ['thighs'], cam: 'side',
  }),
  ball_leg_curl: repPath(
    path((pos) => {
      // shoulders stay on the mat, the hips stay in line between shoulders and knees while the ball rolls in
      const r = 0.26
      const ankle: V3 = [0, 2 * r + 0.05, lerp(1.3, 0.86, pos)]
      const shoulder: V3 = [0, 0.12, 0]
      const tip = (lerp(17, 41, pos) * Math.PI) / 180
      const p: Pose = { pitch: -90 - (tip * 180) / Math.PI, y: shoulder[1] + BODY.shoulderY * Math.sin(tip), z: BODY.shoulderY * Math.cos(tip), head: (tip * 180) / Math.PI + 4 }
      const l = legTo([0, p.y!, p.z!], ankle, p.pitch!)
      return { ...p, arm: { sf: -(tip * 180) / Math.PI, sa: 24, el: 2 }, leg: { ...l, an: 0, ha: 2 } }
    }),
    { ground: 'fixed', grip: 'none', props: [{ t: 'mat' }, { t: 'ball', r: 0.26 }], hi: ['thighs', 'hips'], cam: 'side' },
  ),
  nordic_curl: rep({
    ground: 'knees', at: [0, 0.07, -0.1], grip: 'none',
    a: kneel(62, { head: -16, arm: { sf: 60, sa: 14, el: 78 } }),
    b: kneel(4, { arm: { sf: 44, sa: 6, el: 100 } }),
    props: [{ t: 'mat' }, { t: 'roller', at: 'heel' }], hi: ['thighs'], cam: 'side',
  }),
  trap_bar_deadlift: repPath(hinge({ pitch: 44, back: 0.24, drop: 0.36, arm: hang(9) }), {
    ground: 'feet', grip: 'trap', props: [], hi: ['hips', 'thighs', 'back'], cam: 'hero',
  }),
  romanian_deadlift: repPath(hinge({ pitch: 64, back: 0.24, drop: 0.06, arm: hang(7) }), {
    ground: 'feet', grip: 'barbell', props: [], hi: ['thighs', 'hips'], cam: 'side',
  }),
  block_pull: repPath(hinge({ pitch: 50, back: 0.27, drop: 0.21, arm: hang(8) }), {
    ground: 'feet', grip: 'barbell', props: [{ t: 'box', w: 0.22, h: 0.18, d: 0.42, at: [0.66, 0.09, 0.14] }, { t: 'box', w: 0.22, h: 0.18, d: 0.42, at: [-0.66, 0.09, 0.14] }], hi: ['hips', 'thighs', 'back'], cam: 'side',
  }),
  smith_hip_thrust: rep({
    ground: 'fixed', grip: 'hip-bar',
    a: { pitch: -60, y: 0.26, z: -0.02, head: 20, arm: { sf: 16, sa: 20, el: 24 }, leg: { hf: 64, kn: 124, ha: 10 } },
    b: { pitch: -90, y: 0.5, z: 0.04, head: 40, arm: { sf: 16, sa: 20, el: 24 }, leg: { hf: 0, kn: 90, ha: 10 } },
    props: [{ t: 'cross-bench', z: -0.5, y: 0.42 }, { t: 'smith', rail: true }], hi: ['hips'], cam: 'hero',
  }),
  glute_bridge: repPath(
    path((pos) => {
      const tip = (lerp(2, 32, pos) * Math.PI) / 180
      const p: Pose = { pitch: -90 - (tip * 180) / Math.PI, y: 0.115 + BODY.shoulderY * Math.sin(tip), z: BODY.shoulderY * Math.cos(tip), head: (tip * 180) / Math.PI + 4 }
      return { ...p, arm: { sf: lerp(12, 2, pos), sa: 10, el: 14 }, leg: legsAt(p, [0, BODY.sole, 0.86], 6) }
    }),
    { ground: 'fixed', grip: 'hip-db', props: [{ t: 'mat' }], hi: ['hips'], cam: 'side' },
  ),
  cable_pull_through: repPath(hinge({ pitch: 56, back: 0.24, drop: 0.09, ha: 6, arm: (pitch) => ({ sf: lerp(12, 34, pitch / 56), sa: -10, el: 6 }) }), {
    ground: 'feet', grip: 'rope', pulley: [0, 0.35, -1.25], props: [{ t: 'tower', at: [0, 0.35, -1.25] }], hi: ['hips', 'thighs'], cam: 'side',
  }),

  // ---------- calves ----------
  smith_calf_raise: rep({
    ground: 'toes', floor: 0.1, grip: 'back-bar',
    a: { arm: { sf: -15, sa: 58, tw: 90, el: 112 }, leg: { ha: 3, an: -22 } },
    b: { arm: { sf: -15, sa: 58, tw: 90, el: 112 }, leg: { ha: 3, an: 34 } },
    props: [{ t: 'step' }, { t: 'smith' }], hi: ['calves'], cam: 'side',
  }),
  leg_press_calf: rep({
    ground: 'fixed', grip: 'none',
    a: { pitch: -58, y: 0.5, arm: { sf: -10, sa: 18, el: 30 }, leg: { hf: 80, kn: 6, an: -24, ha: 5 } },
    b: { pitch: -58, y: 0.5, arm: { sf: -10, sa: 18, el: 30 }, leg: { hf: 80, kn: 6, an: 28, ha: 5 } },
    props: [{ t: 'incline', deg: 32, seatY: 0.42 }, { t: 'sled', deg: 45, toes: true }], hi: ['calves'], cam: 'side',
  }),
  one_leg_calf_raise: rep({
    ground: 'toes', floor: 0.1, footZ: -0.2, grip: 'dumbbell-r',
    a: { armL: { sf: 40, sa: 12, el: 30 }, armR: { sa: 10, el: 4 }, legL: { hf: 4, kn: 74, an: 30 }, legR: { an: -22 } },
    b: { armL: { sf: 40, sa: 12, el: 30 }, armR: { sa: 10, el: 4 }, legL: { hf: 4, kn: 74, an: 30 }, legR: { an: 34 } },
    props: [{ t: 'step' }], hi: ['calves'], cam: 'side',
  }),
  seated_calf_raise: repPath(
    path((pos) => {
      // the ball of the foot stays on the plate while the heel moves, so the knee rises and falls with it
      const an = (lerp(-18, 30, pos) * Math.PI) / 180
      const ball: V3 = [0, 0.12, 0.6]
      const ankle: V3 = [0, ball[1] + BODY.sole * Math.cos(an) + BODY.toe * Math.sin(an), ball[2] - BODY.toe * Math.cos(an) + BODY.sole * Math.sin(an)]
      const p: Pose = { y: 0.52, z: 0, lean: 4, arm: { sf: 34, sa: 8, el: 44 } }
      const l = legTo([0, 0.52, 0], ankle, 0)
      return { ...p, leg: { ...l, an: l.an + (an * 180) / Math.PI, ha: 4 } }
    }),
    { ground: 'fixed', grip: 'none', props: [{ t: 'seat', y: 0.46 }, { t: 'box', w: 0.6, h: 0.1, d: 0.16, at: [0, 0.06, 0.6] }, { t: 'thigh-pad' }], hi: ['calves'], cam: 'side' },
  ),

  // ---------- core ----------
  hanging_knee_raise: rep({
    ground: 'hands', at: [0, 2.2, 0], grip: 'pull-bar',
    a: { arm: { sf: 172, sa: 12, el: 3 }, leg: { hf: 4, kn: 10, an: 30 } },
    b: { pitch: -16, lean: 14, head: 8, arm: { sf: 172, sa: 12, el: 3 }, leg: { hf: 112, kn: 104, an: 20 } },
    props: [], hi: ['core'], cam: 'side',
  }),
  reverse_crunch: rep({
    ground: 'fixed', grip: 'none',
    a: { ...lying(0.1), arm: { sa: 18 }, leg: { hf: 88, kn: 90, an: 20 } },
    b: { pitch: -124, lean: 21, y: 0.24, z: -0.06, arm: { sa: 18, sf: -4 }, leg: { hf: 106, kn: 104, an: 20 } },
    props: [{ t: 'mat' }], hi: ['core'], cam: 'side',
  }),
  cable_crunch: rep({
    ground: 'knees', at: [0, 0.07, 0], grip: 'rope', pulley: [0, 2.05, 0.62],
    a: { pitch: 0, lean: 14, head: 6, arm: { sf: 128, sa: 6, el: 118 }, leg: { hf: 24, kn: 114, an: 72, ha: 4 } },
    b: { pitch: 12, lean: 66, head: 24, arm: { sf: 128, sa: 6, el: 118 }, leg: { hf: 40, kn: 118, an: 72, ha: 4 } },
    props: [{ t: 'mat' }, { t: 'tower', at: [0, 2.05, 0.62] }], hi: ['core'], cam: 'side',
  }),
  bench_plank: {
    kind: 'hold', ground: 'fixed', grip: 'none',
    a: { pitch: 60, y: 0.59, z: 0, head: -10, arm: { sf: 60, sa: 6, el: 90 }, leg: { an: 8 } },
    b: { pitch: 60.6, y: 0.596, z: 0, head: -10, arm: { sf: 60.6, sa: 6, el: 90 }, leg: { an: 8 } },
    props: [{ t: 'cross-bench', z: 0.52, y: 0.48 }], hi: ['core'], cam: 'side',
  },
  dead_bug: loop(deadBug, 7, { grip: 'none', props: [{ t: 'mat' }], hi: ['core'] }),
  side_plank: {
    kind: 'hold', ground: 'fixed', grip: 'none',
    a: { roll: 71, y: 0.32, head: 0, armR: { sa: 71, el: 90 }, armL: { sa: 4, sf: 4, el: 6 }, leg: { an: 10, ha: -3 } },
    b: { roll: 71.6, y: 0.33, head: 0, armR: { sa: 71.6, el: 90 }, armL: { sa: 4, sf: 4, el: 6 }, leg: { an: 10, ha: -3 } },
    props: [], hi: ['core'], cam: 'front',
  },

  // ---------- cardio ----------
  rower: loop(rowStroke, 2.7, { grip: 'cable-bar', pulley: [0, 0.5, 0.95], props: [{ t: 'rail' }], hi: ['thighs', 'back', 'arms'] }),
  cross_trainer: loop(stride, 1.35, { grip: 'none', props: [{ t: 'pedals', post: 0.62 }], hi: ['thighs', 'hips', 'arms'] }),
  stair_climber: loop(climb, 1.5, { grip: 'none', props: [{ t: 'pedals', post: 0.6 }], hi: ['hips', 'thighs', 'calves'] }),
}
