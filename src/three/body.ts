// The shapes of the 3D coach's body: smooth lathe-turned limbs with muscle bellies, a ribcage-and-waist
// torso, a pelvis with glutes, hands and shoes. Built once per stage, shared by both sides of the body.
// About 9,000 triangles in all, so a mid-range phone still draws it at 60 frames a second.
import { CapsuleGeometry, LatheGeometry, SphereGeometry, Vector2, type BufferGeometry } from 'three'
import { BODY } from './skeleton'

/** radius along a segment: [t from the near joint (0) to the far one (1), radius in metres] */
export type Profile = [number, number][]

/**
 * A smooth limb along +y, from the near joint at -len/2 to the far joint at +len/2, with rounded ends.
 * Meant to be placed with span(), which points +y from the near joint to the far one.
 */
export function limb(length: number, prof: Profile, radial = 14, capRows = 4): BufferGeometry {
  const pts: Vector2[] = []
  const r0 = prof[0][1], r1 = prof[prof.length - 1][1]
  for (let i = 0; i <= capRows; i++) {
    const a = (i / capRows) * (Math.PI / 2)
    pts.push(new Vector2(r0 * Math.sin(a), -length / 2 - r0 * 0.55 * Math.cos(a)))
  }
  for (const [t, r] of prof.slice(1, -1)) pts.push(new Vector2(r, -length / 2 + t * length))
  for (let i = capRows; i >= 0; i--) {
    const a = (i / capRows) * (Math.PI / 2)
    pts.push(new Vector2(r1 * Math.sin(a), length / 2 + r1 * 0.55 * Math.cos(a)))
  }
  return new LatheGeometry(pts, radial)
}

/** a body of revolution in its own frame: [height, radius] from bottom to top, squashed to an oval */
function shell(prof: [number, number][], sx: number, sz: number, radial = 22): BufferGeometry {
  const g = new LatheGeometry(prof.map(([y, r]) => new Vector2(r, y)), radial)
  g.scale(sx, 1, sz)
  return g
}

// Muscle shapes, as radius profiles. Bellies sit where the real muscle is thickest.
const UPPER_ARM: Profile = [[0, 0.056], [0.2, 0.058], [0.45, 0.056], [0.7, 0.047], [1, 0.039]]
const FOREARM: Profile = [[0, 0.043], [0.18, 0.049], [0.45, 0.042], [0.8, 0.032], [1, 0.028]]
const THIGH: Profile = [[0, 0.094], [0.15, 0.097], [0.45, 0.087], [0.75, 0.069], [1, 0.055]]
const SHIN: Profile = [[0, 0.053], [0.18, 0.061], [0.35, 0.056], [0.65, 0.04], [1, 0.031]]
const HAND: Profile = [[0, 0.026], [0.35, 0.031], [0.75, 0.029], [1, 0.022]]
const NECK: Profile = [[0, 0.05], [0.5, 0.044], [1, 0.042]]

/** every shape the figure needs, made once */
export function bodyShapes() {
  return {
    upperArm: limb(BODY.upperArm, UPPER_ARM),
    forearm: limb(BODY.forearm, FOREARM),
    thigh: limb(BODY.thigh, THIGH, 16),
    shin: limb(BODY.shin, SHIN),
    hand: limb(0.085, HAND, 10, 3),
    neck: limb(0.09, NECK, 12, 2),
    // chest frame: y from the pelvis up the spine; wide ribcage, narrower waist, sloping into the shoulders
    torso: shell(
      [
        [0.03, 0],
        [0.05, 0.07],
        [0.09, 0.097],
        [0.16, 0.094],
        [0.25, 0.108],
        [0.33, 0.124],
        [0.4, 0.131],
        [0.45, 0.124],
        [0.49, 0.094],
        [0.515, 0.05],
        [0.525, 0],
      ],
      1.5,
      0.74,
    ),
    // pelvis frame: hips and lower belly around the pelvis point
    pelvis: shell(
      [
        [-0.11, 0],
        [-0.095, 0.06],
        [-0.055, 0.098],
        [0.0, 0.106],
        [0.06, 0.098],
        [0.1, 0.07],
        [0.115, 0],
      ],
      1.34,
      0.86,
    ),
    glute: new SphereGeometry(0.072, 14, 10),
    pec: new SphereGeometry(0.068, 14, 10),
    delt: new SphereGeometry(0.07, 14, 10),
    trap: new SphereGeometry(0.06, 12, 8),
    knee: new SphereGeometry(0.056, 12, 8),
    elbow: new SphereGeometry(0.04, 10, 8),
    head: new SphereGeometry(BODY.headR, 20, 16),
    jaw: new SphereGeometry(0.06, 14, 10),
    nose: new SphereGeometry(0.014, 8, 6),
    // a trainer: a flattened capsule lying heel to toe
    shoe: (() => {
      const g = new CapsuleGeometry(0.045, BODY.toe + BODY.heel - 0.04, 4, 12)
      g.rotateX(Math.PI / 2)
      g.scale(0.95, 0.62, 1)
      return g
    })(),
    sole: (() => {
      const g = new CapsuleGeometry(0.047, BODY.toe + BODY.heel - 0.035, 3, 12)
      g.rotateX(Math.PI / 2)
      g.scale(1, 0.25, 1.02)
      return g
    })(),
  }
}
export type Shapes = ReturnType<typeof bodyShapes>
