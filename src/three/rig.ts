// Builds the 3D coach figure and the gym equipment with three.js, and moves them to a set of joints each frame.
// Low-poly on purpose: a phone has to draw this at 60 frames a second next to the rest of the app.
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  TorusGeometry,
  Vector3,
  type Material,
  type Object3D,
} from 'three'
import { BODY, add, apply, len, scale, sub, type Joints, type M3, type V3 } from './skeleton'
import { place, type Part, type Spec } from './anims'
import { bodyShapes, limb } from './body'

const UP = new Vector3(0, 1, 0)
const tmpV = new Vector3()
const tmpQ = new Quaternion()

/** points a mesh built along +y from `a` to `b` */
function span(m: Object3D, a: V3, b: V3, stretch = false) {
  const d = sub(b, a)
  const l = len(d) || 1e-6
  m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
  m.quaternion.setFromUnitVectors(UP, tmpV.set(d[0] / l, d[1] / l, d[2] / l))
  if (stretch) m.scale.set(1, l, 1)
}

function frameQuat(m: M3): Quaternion {
  const mat = new Matrix4().set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1)
  return tmpQ.setFromRotationMatrix(mat).clone()
}

export interface Rig {
  root: Group
  update: (j: Joints, glow: number, breath?: number) => void
  dispose: () => void
}

/** the materials, made once per stage; `accent` is the theme's highlight colour */
export function materials(accent = '#c8f03c') {
  return {
    skin: new MeshStandardMaterial({ color: '#c9b9aa', roughness: 0.68, metalness: 0 }),
    hair: new MeshStandardMaterial({ color: '#23201e', roughness: 0.9, metalness: 0 }),
    shirt: new MeshStandardMaterial({ color: '#30353d', roughness: 0.92, metalness: 0 }),
    shorts: new MeshStandardMaterial({ color: '#1c1f24', roughness: 0.95, metalness: 0 }),
    shoe: new MeshStandardMaterial({ color: '#e9e9e6', roughness: 0.6, metalness: 0 }),
    sole: new MeshStandardMaterial({ color: '#3a3d42', roughness: 0.8, metalness: 0 }),
    hi: new MeshStandardMaterial({ color: accent, roughness: 0.5, metalness: 0.05, emissive: new Color(accent), emissiveIntensity: 0.2 }),
    dark: new MeshStandardMaterial({ color: '#2a2e35', roughness: 0.7, metalness: 0.2 }),
    steel: new MeshStandardMaterial({ color: '#8d949c', roughness: 0.35, metalness: 0.8 }),
    plate: new MeshStandardMaterial({ color: '#1b1e22', roughness: 0.5, metalness: 0.3 }),
    pad: new MeshStandardMaterial({ color: '#3a3f47', roughness: 0.85 }),
    cable: new MeshBasicMaterial({ color: '#6b7280' }),
  }
}
export type Mats = ReturnType<typeof materials>

/**
 * The figure: a person in a T-shirt, shorts and trainers, shaped from smooth muscle profiles (see body.ts).
 * Segments keep their real lengths so nothing stretches; the target muscles glow in the theme's colour.
 */
export function buildFigure(mats: Mats, hi: Part[]): Rig {
  const root = new Group()
  const shapes = bodyShapes()
  const geos: { dispose(): void }[] = Object.values(shapes)
  const on = (...parts: Part[]) => parts.some((p) => hi.includes(p))
  const mesh = (g: BufferGeometry, base: Material, lit: boolean, parent: Object3D = root) => {
    const m = new Mesh(g, lit ? mats.hi : base)
    parent.add(m)
    return m
  }

  // chest: torso shell with pecs and traps, all in the chest frame with its origin at the pelvis
  const chest = new Group()
  root.add(chest)
  const shirtLit = on('chest', 'back', 'core')
  const torso = mesh(shapes.torso, mats.shirt, shirtLit, chest)
  for (const k of [1, -1]) {
    const pec = mesh(shapes.pec, mats.shirt, on('chest') || shirtLit, chest)
    pec.position.set(k * 0.062, 0.375, 0.068)
    pec.scale.set(1.15, 0.78, 0.5)
    const trap = mesh(shapes.trap, mats.shirt, on('back', 'shoulders'), chest)
    trap.position.set(k * 0.075, 0.485, -0.025)
    trap.scale.set(1.25, 0.62, 0.85)
  }

  // pelvis: hips and glutes in shorts, in the pelvis frame
  const hips = new Group()
  root.add(hips)
  mesh(shapes.pelvis, mats.shorts, on('core', 'hips'), hips)
  for (const k of [1, -1]) {
    const g = mesh(shapes.glute, mats.shorts, on('hips'), hips)
    g.position.set(k * 0.056, -0.04, -0.058)
    g.scale.set(1.02, 1.05, 0.86)
  }

  const neck = mesh(shapes.neck, mats.skin, false)
  const head = new Group()
  root.add(head)
  const skull = mesh(shapes.head, mats.skin, false, head)
  skull.scale.set(0.9, 1.06, 1.0)
  const jaw = mesh(shapes.jaw, mats.skin, false, head)
  jaw.position.set(0, -0.05, 0.028)
  jaw.scale.set(0.86, 0.78, 0.92)
  const nose = mesh(shapes.nose, mats.skin, false, head)
  nose.position.set(0, -0.005, 0.098)
  nose.scale.set(0.9, 1.4, 1)
  const hair = mesh(shapes.head, mats.hair, false, head)
  hair.scale.set(0.93, 0.98, 1.0)
  hair.position.set(0, 0.022, -0.012)

  // a short sleeve and a shorts leg: the clothed top of the arm and thigh, slightly wider than the limb
  const sleeve = limb(BODY.upperArm * 0.36, [[0, 0.058], [1, 0.054]], 14, 2)
  const shortsLeg = limb(BODY.thigh * 0.42, [[0, 0.094], [1, 0.087]], 16, 2)
  geos.push(sleeve, shortsLeg)

  const side = (s: 'L' | 'R') => ({
    s,
    k: s === 'L' ? 1 : -1,
    delt: mesh(shapes.delt, mats.shirt, on('shoulders')),
    upper: mesh(shapes.upperArm, mats.skin, on('shoulders', 'arms')),
    sleeve: mesh(sleeve, mats.shirt, on('shoulders')),
    elbow: mesh(shapes.elbow, mats.skin, on('arms')),
    fore: mesh(shapes.forearm, mats.skin, on('arms', 'forearms')),
    hand: mesh(shapes.hand, mats.skin, on('forearms')),
    thigh: mesh(shapes.thigh, mats.skin, on('thighs', 'hips')),
    shorts: mesh(shortsLeg, mats.shorts, on('hips')),
    knee: mesh(shapes.knee, mats.skin, on('thighs')),
    shin: mesh(shapes.shin, mats.skin, on('calves')),
    shoe: mesh(shapes.shoe, mats.shoe, false),
    sole: mesh(shapes.sole, mats.sole, false),
  })
  const sides = [side('L'), side('R')]
  const up = new Vector3()
  const dir = new Vector3()
  const bend = new Quaternion()

  const update = (j: Joints, glow: number, breath = 0) => {
    const chestQ = frameQuat(j.chestFrame)
    chest.position.set(...j.pelvis)
    chest.quaternion.copy(chestQ)
    // breathing: the ribcage fills a little front to back and side to side
    torso.scale.set(1 + breath * 0.012, 1, 1 + breath * 0.035)
    hips.position.set(...j.pelvis)
    hips.quaternion.copy(frameQuat(j.pelvisFrame))

    // neck from the top of the chest toward the head; the head keeps the chest's facing, tipped to the neck
    const base = add(j.pelvis, apply(j.chestFrame, [0, 0.47, -0.005]))
    const toHead = sub(j.head, base)
    const l = len(toHead) || 1
    span(neck, base, add(base, scale(toHead, 0.09 / l)))
    up.set(...apply(j.chestFrame, [0, 1, 0]))
    dir.set(toHead[0] / l, toHead[1] / l, toHead[2] / l)
    head.position.set(...j.head)
    head.quaternion.copy(bend.setFromUnitVectors(up, dir)).multiply(chestQ)

    for (const x of sides) {
      const d = j.side[x.s]
      x.delt.position.set(...add(d.shoulder, apply(j.chestFrame, [x.k * 0.012, 0.012, 0])))
      x.delt.quaternion.copy(chestQ)
      x.delt.scale.set(1.05, 0.95, 1)
      span(x.upper, d.shoulder, d.elbow)
      span(x.sleeve, d.shoulder, add(d.shoulder, scale(sub(d.elbow, d.shoulder), 0.36)))
      x.elbow.position.set(...d.elbow)
      span(x.fore, d.elbow, d.wrist)
      const fwd = sub(d.wrist, d.elbow)
      span(x.hand, d.wrist, add(d.wrist, scale(fwd, 0.085 / (len(fwd) || 1))))
      span(x.thigh, d.hip, d.knee)
      span(x.shorts, d.hip, add(d.hip, scale(sub(d.knee, d.hip), 0.42)))
      x.knee.position.set(...d.knee)
      span(x.shin, d.knee, d.ankle)
      const foot = sub(d.toe, d.heel)
      const mid = scale(add(d.toe, d.heel), 0.5)
      x.shoe.position.set(mid[0], mid[1] + 0.035, mid[2])
      x.shoe.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), tmpV.set(...foot).normalize())
      x.sole.position.set(mid[0], mid[1] + 0.012, mid[2])
      x.sole.quaternion.copy(x.shoe.quaternion)
    }
    mats.hi.emissiveIntensity = 0.12 + 0.38 * glow
  }

  return { root, update, dispose: () => geos.forEach((g) => g.dispose()) }
}

/** a soft round shadow texture, drawn once */
export function blobTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64)
  grad.addColorStop(0, 'rgba(0,0,0,0.55)')
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  return new CanvasTexture(c)
}

/** the floor: a dark disc with a faint grid in the theme's colour that fades out at the edge */
export function floorMesh(accent = '#c8f03c'): Mesh {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')!
  const fade = g.createRadialGradient(256, 256, 40, 256, 256, 256)
  fade.addColorStop(0, 'rgba(255,255,255,1)')
  fade.addColorStop(1, 'rgba(255,255,255,0)')
  g.strokeStyle = accent
  g.globalAlpha = 0.16
  g.lineWidth = 1
  for (let i = 0; i <= 512; i += 32) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke()
    g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke()
  }
  g.globalAlpha = 1
  g.globalCompositeOperation = 'destination-in'
  g.fillStyle = fade
  g.fillRect(0, 0, 512, 512)
  const tex = new CanvasTexture(c)
  const m = new Mesh(new PlaneGeometry(5, 5), new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }))
  m.rotation.x = -Math.PI / 2
  return m
}

export interface Kit {
  root: Group
  update: (j: Joints) => void
  dispose: () => void
}

/** the equipment for an exercise: fixed pieces placed once, held pieces moved with the hands each frame */
export function buildKit(spec: Spec, mats: Mats): Kit {
  const root = new Group()
  const geos: { dispose(): void }[] = []
  const add3 = (geo: BufferGeometry, m: Material, at?: V3) => {
    geos.push(geo)
    const mesh = new Mesh(geo, m)
    if (at) mesh.position.set(...at)
    root.add(mesh)
    return mesh
  }
  const box = (w: number, h: number, d: number, at: V3, m: Material = mats.pad) => add3(new BoxGeometry(w, h, d), m, at)
  const rod = (r: number, m: Material = mats.steel) => add3(new CylinderGeometry(r, r, 1, 10), m)
  const rest = place(spec, spec.a)
  let lastJ: Joints = rest

  // ----- fixed pieces -----
  for (const p of spec.props) {
    if (p.t === 'bench') {
      const y = p.y ?? 0.45
      box(0.3, 0.08, p.z1 - p.z0, [0, y - 0.04, (p.z0 + p.z1) / 2])
      box(0.06, y - 0.08, 0.06, [0, (y - 0.08) / 2, p.z0 + 0.12], mats.dark)
      box(0.06, y - 0.08, 0.06, [0, (y - 0.08) / 2, p.z1 - 0.12], mats.dark)
    } else if (p.t === 'incline') {
      const seatY = p.seatY ?? 0.42
      box(0.32, 0.08, 0.4, [0, seatY - 0.04, 0.08])
      box(0.06, seatY - 0.08, 0.06, [0, (seatY - 0.08) / 2, 0.08], mats.dark)
      const back = new Group()
      const pad = box(0.32, 0.08, 0.95, [0, 0, 0])
      root.remove(pad)
      back.add(pad)
      // lies along the back, behind the torso
      const along = apply(rest.chestFrame, [0, 0.48, -0.15])
      back.position.set(...add(rest.pelvis, along))
      back.quaternion.copy(frameQuat(rest.chestFrame)).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2))
      root.add(back)
      box(0.05, seatY, 0.05, [0, seatY / 2, -0.35], mats.dark)
    } else if (p.t === 'cross-bench') {
      const y = p.y ?? 0.42
      box(1.1, 0.08, 0.3, [0, y - 0.04, p.z])
      box(0.06, y - 0.08, 0.06, [0.4, (y - 0.08) / 2, p.z], mats.dark)
      box(0.06, y - 0.08, 0.06, [-0.4, (y - 0.08) / 2, p.z], mats.dark)
    } else if (p.t === 'seat') {
      box(0.36, 0.07, 0.4, [0, p.y - 0.035, (p.z ?? 0) + 0.06])
      box(0.06, p.y - 0.07, 0.06, [0, (p.y - 0.07) / 2, (p.z ?? 0) + 0.06], mats.dark)
      if (p.back !== undefined) {
        const b = box(0.34, 0.65, 0.07, [0, p.y + 0.34, (p.z ?? 0) - 0.19])
        b.rotation.x = (-p.back * Math.PI) / 180
      }
    } else if (p.t === 'mat') {
      box(0.62, 0.015, 1.9, [0, 0.008, -0.2], mats.dark)
    } else if (p.t === 'step') {
      box(0.6, 0.1, 0.22, [0, 0.05, 0.1], mats.dark)
    } else if (p.t === 'tower') {
      const [x, y, z] = p.at
      box(0.12, y + 0.25, 0.12, [x, (y + 0.25) / 2, z + 0.16], mats.dark)
      box(0.12, 0.12, 0.2, [x, y, z + 0.08], mats.dark)
      add3(new TorusGeometry(0.05, 0.012, 6, 16), mats.steel, [x, y, z]).rotation.y = Math.PI / 2
    } else if (p.t === 'smith') {
      const z = place(spec, spec.b).neck[2] - 0.1
      for (const x of [-0.78, 0.78]) box(0.07, 2.2, 0.07, [x, 1.1, z], mats.dark)
      box(1.7, 0.06, 0.07, [0, 2.2, z], mats.dark)
    } else if (p.t === 'sled') {
      const rad = (p.deg * Math.PI) / 180
      const r = rod(0.025, mats.dark)
      span(r, [0, 0.3, 0.2], [0, 0.3 + Math.sin(rad) * 1.9, 0.2 + Math.cos(rad) * 1.9], true)
    } else if (p.t === 'knee-pad') {
      const k = rest.side.L.knee
      const pad = add3(new CylinderGeometry(0.055, 0.055, 0.5, 12), mats.pad, [0, k[1] + 0.13, k[2] - 0.02])
      pad.rotation.z = Math.PI / 2
    } else if (p.t === 'bike') {
      const r = rest
      box(0.14, 0.05, 0.26, [0, 0.82, -0.05], mats.pad)
      const post = rod(0.022, mats.dark)
      span(post, [0, 0.8, -0.05], [0, 0.3, 0.38], true)
      const front = rod(0.022, mats.dark)
      span(front, [0, 0.3, 0.42], [0, 1.0, 0.62], true)
      const bar = rod(0.018, mats.dark)
      const h = r.side.L.hand
      span(bar, [0.24, h[1], h[2]], [-0.24, h[1], h[2]], true)
      const fly = add3(new CylinderGeometry(0.26, 0.26, 0.05, 28), mats.plate, [0, 0.3, 0.42])
      fly.rotation.z = Math.PI / 2
      box(0.5, 0.05, 0.9, [0, 0.025, 0.2], mats.dark)
    } else if (p.t === 'treadmill') {
      const f = spec.floor ?? 0.16
      box(0.75, f, 1.7, [0, f / 2, 0.15], mats.dark)
      box(0.65, 0.01, 1.5, [0, f + 0.005, 0.15], mats.plate)
      for (const x of [-0.36, 0.36]) {
        const up = rod(0.02, mats.dark)
        span(up, [x, f, 0.85], [x, 1.15, 0.75], true)
      }
      box(0.76, 0.18, 0.08, [0, 1.15, 0.78], mats.dark)
    } else if (p.t === 'anchor') {
      box(0.12, 0.06, 0.12, p.at, mats.dark)
    } else if (p.t === 'footplate') {
      box(0.5, 0.36, 0.04, [0, 0.2, p.z], mats.dark).rotation.x = -0.25
    }
  }

  // ----- held pieces -----
  const parts: ((j: Joints) => void)[] = []
  const bar = (len_: number, plates: number, plateR: number) => {
    const g = new Group()
    const shaft = new Mesh(new CylinderGeometry(0.014, 0.014, len_, 8), mats.steel)
    shaft.rotation.z = Math.PI / 2
    g.add(shaft)
    geos.push(shaft.geometry)
    for (const s of [-1, 1]) {
      for (let i = 0; i < plates; i++) {
        const pl = new Mesh(new CylinderGeometry(plateR, plateR, 0.045, 24), mats.plate)
        geos.push(pl.geometry)
        pl.rotation.z = Math.PI / 2
        pl.position.x = s * (len_ / 2 - 0.2 - i * 0.05)
        g.add(pl)
      }
    }
    root.add(g)
    return g
  }
  const dumbbell = () => {
    const g = new Group()
    const h = new Mesh(new CylinderGeometry(0.016, 0.016, 0.16, 8), mats.steel)
    geos.push(h.geometry)
    g.add(h)
    for (const s of [-1, 1]) {
      const bell = new Mesh(new CylinderGeometry(0.055, 0.055, 0.07, 6), mats.plate)
      geos.push(bell.geometry)
      bell.position.y = s * 0.11
      g.add(bell)
    }
    root.add(g)
    return g
  }
  const cable = (from: () => V3, to: V3) => {
    const c = rod(0.006, mats.cable)
    parts.push(() => span(c, from(), to, true))
  }
  const mid = (j: Joints): V3 => scale(add(j.side.L.hand, j.side.R.hand), 0.5)
  const forearm = (j: Joints, s: 'L' | 'R') => {
    const d = sub(j.side[s].hand, j.side[s].elbow)
    return scale(d, 1 / (len(d) || 1))
  }
  const along = (g: Object3D, dir: V3) => g.quaternion.setFromUnitVectors(UP, tmpV.set(...dir).normalize())
  const X: V3 = [1, 0, 0]

  switch (spec.grip) {
    case 'barbell': {
      const b = bar(1.7, spec.props.length ? 2 : 1, spec.ground === 'feet' && spec.a.pitch ? 0.2 : 0.17)
      parts.push((j) => b.position.set(...mid(j)))
      break
    }
    case 'back-bar': {
      const b = bar(1.7, 2, 0.17)
      parts.push((j) => b.position.set(...add(j.neck, apply(j.chestFrame, [0, -0.05, -0.1]))))
      break
    }
    case 'hip-bar': {
      const b = bar(1.7, 1, 0.2)
      parts.push((j) => b.position.set(...add(j.pelvis, apply(j.pelvisFrame, [0, -0.02, 0.2]))))
      break
    }
    case 'dumbbells':
    case 'hammer':
    case 'hammer-r':
    case 'dumbbell-r': {
      const sides: ('L' | 'R')[] = spec.grip.endsWith('-r') ? ['R'] : ['L', 'R']
      for (const s of sides) {
        const d = dumbbell()
        const hammer = spec.grip.startsWith('hammer')
        parts.push((j) => {
          d.position.set(...j.side[s].hand)
          const f = forearm(j, s)
          // across the palm: sideways for a normal grip, thumb-up for a hammer grip
          const axis: V3 = hammer ? [0, -f[2], f[1]] : X
          along(d, len(axis) > 0.1 ? axis : X)
        })
      }
      break
    }
    case 'single-db': {
      const d = dumbbell()
      parts.push((j) => {
        d.position.set(...mid(j))
        along(d, forearm(j, 'L'))
      })
      break
    }
    case 'cable-bar':
    case 'vbar': {
      const b = rod(0.014)
      const w = spec.grip === 'vbar' ? 0.12 : 0.36
      parts.push((j) => {
        const m = mid(j)
        span(b, [m[0] - w, m[1], m[2]], [m[0] + w, m[1], m[2]], true)
      })
      if (spec.pulley) cable(() => mid(lastJ), spec.pulley)
      break
    }
    case 'rope': {
      for (const s of ['L', 'R'] as const) {
        const r = rod(0.016, mats.dark)
        parts.push((j) => span(r, j.side[s].hand, add(j.side[s].hand, [0, -0.1, 0]), true))
        if (spec.pulley) cable(() => lastJ.side[s].hand, spec.pulley)
      }
      break
    }
    case 'handles': {
      for (const s of ['L', 'R'] as const) {
        const k = s === 'L' ? 1 : -1
        const t = rod(0.05, mats.dark)
        t.scale.set(1, 1, 1)
        parts.push((j) => span(t, add(j.side[s].hand, [0, -0.05, 0]), add(j.side[s].hand, [0, 0.05, 0]), true))
        cable(() => lastJ.side[s].hand, [k * 1.05, 1.55, -0.35])
        box(0.1, 2.0, 0.1, [k * 1.1, 1.0, -0.45], mats.dark)
      }
      break
    }
    case 'tbar': {
      const anchor = spec.props.find((p) => p.t === 'anchor')
      const a: V3 = anchor && anchor.t === 'anchor' ? anchor.at : [0, 0.03, -1.1]
      const shaft = rod(0.02)
      const plate = add3(new CylinderGeometry(0.2, 0.2, 0.05, 24), mats.plate)
      const handle = rod(0.016)
      parts.push((j) => {
        const m = mid(j)
        const dir = sub(m, a)
        const end = add(m, scale(dir, 0.18 / (len(dir) || 1)))
        span(shaft, a, end, true)
        plate.position.set(...add(m, scale(dir, -0.12 / (len(dir) || 1))))
        plate.quaternion.setFromUnitVectors(UP, tmpV.set(...dir).normalize())
        span(handle, [m[0] - 0.12, m[1], m[2]], [m[0] + 0.12, m[1], m[2]], true)
      })
      break
    }
  }

  // things that follow the feet and shins
  for (const p of spec.props) {
    if (p.t === 'sled') {
      const plate = box(0.62, 0.04, 0.42, [0, 0, 0], mats.dark)
      const rad = (p.deg * Math.PI) / 180
      parts.push((j) => {
        const f = scale(add(add(j.side.L.toe, j.side.R.toe), add(j.side.L.heel, j.side.R.heel)), 0.25)
        plate.position.set(f[0], f[1] - 0.03 * Math.cos(rad), f[2] + 0.03 * Math.sin(rad))
        plate.rotation.x = -rad
      })
    } else if (p.t === 'roller') {
      const r = add3(new CylinderGeometry(0.055, 0.055, 0.42, 14), mats.pad)
      r.rotation.z = Math.PI / 2
      parts.push((j) => {
        const k = j.side.L.knee, a = j.side.L.ankle
        const d = sub(a, k)
        const l = len(d) || 1
        const n: V3 = [0, d[2] / l, -d[1] / l]
        const s = p.at === 'shin' ? 0.1 : -0.1
        r.position.set(0, a[1] + n[1] * s - (d[1] / l) * -0.02, a[2] + n[2] * s)
      })
    }
  }

  return {
    root,
    update: (j) => {
      lastJ = j
      for (const f of parts) f(j)
    },
    dispose: () => geos.forEach((g) => g.dispose()),
  }
}
