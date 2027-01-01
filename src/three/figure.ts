// Draws the coach with three.js: the anatomical body with its working muscles in red, and the equipment.
// The graphics card bends the skin (a few small sums per frame for the processor), which is what keeps a 43,000-triangle
// body smooth on a phone. How a joint bends the skin follows web/src/player/skin.ts of talktofit-3d-exercises (MIT).
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  MeshStandardMaterial, PlaneGeometry, Quaternion, SphereGeometry, SRGBColorSpace, Texture, TextureLoader, Vector3, Vector4,
} from 'three'
import { BODY, SKIN, UNIT, coachUrl, load, needs, type BodyHead, type ClipHead, type MeshHead, type Pack, type RigHead, clipFile } from './coach'
import { Motion } from './motion'
import { paint, type Areas } from './paint'
import type { Worked } from '../data/muscles'

/** the red of a working muscle, and the grey of the rest of the body */
export const RED = '#ff5a4e'
const FLESH = '#cad5e1'
const MOST_JOINTS = 21

const color = new Color()
const q = new Quaternion()
const v = new Vector3()
const w = new Vector3()
const UP = new Vector3(0, 1, 0)

// ---------- the body ----------

interface Shared {
  weld: Uint16Array
  uv: Uint16Array
  index: Uint16Array
  areas: Omit<Areas, 'x'>
}
let shared: Promise<Shared> | undefined

function body(): Promise<Shared> {
  shared ??= load<BodyHead>(BODY).then((p) => {
    const weld = p.steps<Uint16Array>('weld', 1, new Uint16Array(p.head.layout.weld[1]))
    const index = p.steps<Uint16Array>('index', 1, new Uint16Array(p.head.layout.index[1]))
    const uv = p.get<Uint16Array>('uv')
    const list = p.get<Uint16Array>('faces')
    const faces = new Map<string, Uint16Array>()
    let at = 0
    p.head.muscles.forEach((name, m) => {
      const own = new Uint16Array(p.head.counts[m])
      for (let i = 0, f = 0; i < own.length; i++) own[i] = f += list[at + i]
      at += own.length
      faces.set(name, own)
    })
    return { weld, uv, index, areas: { tri: index.map((i) => weld[i]), faces } }
  })
  shared.catch(() => (shared = undefined))
  return shared
}

let skin: Promise<Texture> | undefined
function skinTexture(): Promise<Texture> {
  skin ??= new TextureLoader().loadAsync(coachUrl(SKIN)).then((t) => {
    t.colorSpace = SRGBColorSpace
    t.flipY = false
    t.anisotropy = 4
    t.needsUpdate = true
    return t
  })
  skin.catch(() => (skin = undefined))
  return skin
}

/** one value per drawn point from one per point of the seamless skin; stored number by number, read point by point */
function spread<T extends Int16Array | Int8Array | Uint8Array>(from: T, weld: Uint16Array, parts: number, size: number, out: T): T {
  const n = from.length / parts
  for (let i = 0; i < weld.length; i++) for (let c = 0; c < parts; c++) out[i * size + c] = from[c * n + weld[i]]
  return out
}

const BEND = /* glsl */ `
attribute vec4 joint;
attribute vec4 pull;
attribute vec4 mark;
uniform vec4 rows[${3 * MOST_JOINTS}];
uniform vec4 real[${MOST_JOINTS}];
uniform vec4 dual[${MOST_JOINTS}];
varying float vMark;
vec3 rotate(vec4 q, vec3 p) { return p + 2.0 * cross(q.xyz, cross(q.xyz, p) + q.w * p); }
void bend(inout vec3 p, inout vec3 n) {
  if (mark.y > 0.5) {
    // shoulders, elbows and forearms: dual quaternions keep them round
    vec4 first = real[int(joint.x)], q = vec4(0.0), d = vec4(0.0);
    for (int i = 0; i < 4; i++) {
      int j = int(joint[i]);
      float w = dot(first, real[j]) < 0.0 ? -pull[i] : pull[i];
      q += w * real[j];
      d += w * dual[j];
    }
    float s = 1.0 / max(length(q), 1e-6);
    q *= s;
    d *= s;
    p = rotate(q, p) + 2.0 * (q.w * d.xyz - d.w * q.xyz + cross(q.xyz, d.xyz));
    n = rotate(q, n);
  } else {
    vec4 x = vec4(0.0), y = vec4(0.0), z = vec4(0.0);
    for (int i = 0; i < 4; i++) {
      int j = 3 * int(joint[i]);
      x += pull[i] * rows[j];
      y += pull[i] * rows[j + 1];
      z += pull[i] * rows[j + 2];
    }
    vec4 h = vec4(p, 1.0);
    p = vec3(dot(x, h), dot(y, h), dot(z, h));
    n = normalize(vec3(dot(x.xyz, n), dot(y.xyz, n), dot(z.xyz, n)));
  }
}
`

/** the joints of the body on the stage; there is one body at a time */
const rows = Array.from({ length: 3 * MOST_JOINTS }, () => new Vector4())
const real = Array.from({ length: MOST_JOINTS }, () => new Vector4())
const dual = Array.from({ length: MOST_JOINTS }, () => new Vector4())

// The materials are made once and never thrown away: the graphics card then builds their programs once too, which is the
// slowest part of showing a demo on a phone.
let flesh: MeshStandardMaterial | undefined
function fleshMaterial(map: Texture): MeshStandardMaterial {
  if (flesh) return flesh
  const red = new Color(RED)
  flesh = new MeshStandardMaterial({ map, color: FLESH, roughness: 0.6 })
  flesh.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { rows: { value: rows }, real: { value: real }, dual: { value: dual }, red: { value: red } })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${BEND}`)
      .replace('#include <beginnormal_vertex>', `vec3 bent = position * ${UNIT};\nvec3 objectNormal = normal;\nbend(bent, objectNormal);\nvMark = mark.x;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = bent;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vMark;\nuniform vec3 red;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, red, 0.82 * smoothstep(0.0, 1.0, vMark));')
  }
  return flesh
}
// matte shading: far cheaper per pixel than the body's, and machines look the same with it
const metal = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })
const paints = new Map<number, MeshLambertMaterial>()

class Body {
  readonly mesh: Mesh<BufferGeometry, MeshStandardMaterial>
  private readonly areas: Areas

  constructor(
    private readonly all: Shared,
    private readonly rig: Pack<RigHead>,
    map: Texture,
  ) {
    const { weld, uv, index } = all
    const n = weld.length
    const rest = rig.get<Int16Array>('rest')
    this.areas = { ...all.areas, x: rest.subarray(0, rest.length / 3) }
    const geometry = new BufferGeometry()
    // four numbers each, because graphics cards read groups of four bytes fastest
    geometry.setAttribute('position', new BufferAttribute(spread(rest, weld, 3, 4, new Int16Array(4 * n)), 4))
    geometry.setAttribute('normal', new BufferAttribute(spread(rig.get<Int8Array>('normal'), weld, 3, 4, new Int8Array(4 * n)), 4, true))
    geometry.setAttribute('joint', new BufferAttribute(spread(rig.get<Uint8Array>('joint'), weld, 4, 4, new Uint8Array(4 * n)), 4))
    geometry.setAttribute('pull', new BufferAttribute(spread(rig.get<Uint8Array>('weight'), weld, 4, 4, new Uint8Array(4 * n)), 4, true))
    const mark = new Uint8Array(4 * n)
    const arm = rig.get<Uint8Array>('arm')
    for (let i = 0; i < n; i++) mark[4 * i + 1] = arm[weld[i]] ? 255 : 0
    geometry.setAttribute('mark', new BufferAttribute(mark, 4, true))
    const places = new Uint16Array(2 * n)
    for (let i = 0; i < n; i++) {
      places[2 * i] = uv[i]
      places[2 * i + 1] = uv[n + i]
    }
    geometry.setAttribute('uv', new BufferAttribute(places, 2, true))
    geometry.setIndex(new BufferAttribute(index, 1))

    this.mesh = new Mesh(geometry, fleshMaterial(map))
    // the points move in the shader, so three.js can't know where the body is
    this.mesh.frustumCulled = false
  }

  light(worked: Worked, only: string | null, side: -1 | 0 | 1) {
    const strength = paint(this.areas, worked, only, side)
    const mark = this.mesh.geometry.getAttribute('mark') as BufferAttribute
    for (let i = 0; i < this.all.weld.length; i++) mark.array[4 * i] = strength[this.all.weld[i]]
    mark.needsUpdate = true
  }

  /** the way a muscle faces as the body stands now, both sides together; short when its parts face different ways */
  facing(name: string): Vector3 {
    const normal = this.rig.get<Int8Array>('normal'), joint = this.rig.get<Uint8Array>('joint'), weight = this.rig.get<Uint8Array>('weight')
    const { tri, faces } = this.areas
    const { joints } = this.rig.head
    const n = normal.length / 3
    const sum = new Vector3()
    let count = 0
    for (const f of faces.get(name) ?? []) {
      const i = tri[3 * f]
      let most = 0
      for (let c = 1; c < 4; c++) if (weight[c * n + i] > weight[most * n + i]) most = c
      // a thigh turns with the squat; where its muscles are seen from goes by the hips
      const j = joint[most * n + i]
      const r = real[joints[j].startsWith('thigh') ? joints.indexOf('pelvis') : j]
      sum.add(v.set(normal[i], normal[n + i], normal[2 * n + i]).applyQuaternion(q.set(r.x, r.y, r.z, r.w)))
      count++
    }
    return sum.divideScalar(127 * Math.max(1, count))
  }

  pose(turn: Float32Array, at: Float32Array) {
    const { pivots } = this.rig.head
    for (let j = 0; j < pivots.length; j++) {
      const x = turn[4 * j], y = turn[4 * j + 1], z = turn[4 * j + 2], s = turn[4 * j + 3]
      q.set(x, y, z, s)
      // from "turn about the joint's centre" to "turn about the origin, then move"
      v.fromArray(pivots[j]).applyQuaternion(q)
      const tx = at[3 * j] - v.x, ty = at[3 * j + 1] - v.y, tz = at[3 * j + 2] - v.z
      rows[3 * j].set(1 - 2 * (y * y + z * z), 2 * (x * y - z * s), 2 * (x * z + y * s), tx)
      rows[3 * j + 1].set(2 * (x * y + z * s), 1 - 2 * (x * x + z * z), 2 * (y * z - x * s), ty)
      rows[3 * j + 2].set(2 * (x * z - y * s), 2 * (y * z + x * s), 1 - 2 * (x * x + y * y), tz)
      real[j].set(x, y, z, s)
      dual[j].set((tx * s + ty * z - tz * y) / 2, (ty * s + tz * x - tx * z) / 2, (tz * s + tx * y - ty * x) / 2, -(tx * x + ty * y + tz * z) / 2)
    }
  }

  dispose() {
    this.mesh.geometry.dispose()
  }
}

// ---------- the equipment ----------

function equipment(p: Pack<MeshHead>): BufferGeometry {
  const { lo, size } = p.head
  const at = p.steps<Int16Array>('at', 3)
  const normal = p.get<Int8Array>('normal')
  const tint = p.get<Uint8Array>('color')
  const n = at.length / 3
  const position = new Float32Array(3 * n)
  const normals = new Int8Array(4 * n)
  const colors = new Float32Array(3 * n)
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) {
      position[3 * i + c] = lo[c] + (at[c * n + i] / 32767) * size[c]
      normals[4 * i + c] = normal[c * n + i]
    }
    color.setRGB(tint[i] / 255, tint[n + i] / 255, tint[2 * n + i] / 255, SRGBColorSpace).toArray(colors, 3 * i)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('normal', new BufferAttribute(normals, 4, true))
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
  geometry.setIndex(new BufferAttribute(p.steps('index', 1, new Uint16Array(p.head.layout.index[1])), 1))
  return geometry
}

const put = (m: Mesh, a: ArrayLike<number>, i: number) => {
  m.position.set(a[i], a[i + 1], a[i + 2])
  m.quaternion.set(a[i + 3], a[i + 4], a[i + 5], a[i + 6])
}

/** a shape between two points */
function stretch(m: Mesh, a: ArrayLike<number>, i: number) {
  v.set(a[i], a[i + 1], a[i + 2])
  w.set(a[i + 3], a[i + 4], a[i + 5])
  const length = v.distanceTo(w)
  m.visible = length > 1e-4
  if (!m.visible) return
  m.position.lerpVectors(v, w, 0.5)
  m.scale.y = length
  m.quaternion.setFromUnitVectors(UP, w.sub(v).divideScalar(length))
}

/** soft spots on the floor where the body and the equipment stand */
function shadow(spots: ClipHead['shadows']): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  for (const [x, z, radius, opacity] of spots) {
    const [cx, cy, r] = [(x + 1.25) * 102.4, (z + 1.25) * 102.4, radius * 102.4]
    const fade = g.createRadialGradient(cx, cy, 0, cx, cy, r)
    fade.addColorStop(0, `rgba(0,0,0,${Math.min(1, 1.6 * opacity)})`)
    fade.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = fade
    g.fillRect(0, 0, 256, 256)
  }
  const m = new Mesh(new PlaneGeometry(2.5, 2.5), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false }))
  m.rotation.x = -Math.PI / 2
  m.position.y = 0.002
  m.renderOrder = 1
  return m
}

// ---------- one exercise ----------

export interface Scene3 {
  clip: ClipHead
  root: Group
  /** moves everything to a place on the loop, 0..1 */
  set: (at: number) => void
  light: (worked: Worked, only: string | null, side: -1 | 0 | 1) => void
  /** the way a muscle faces now */
  facing: (muscle: string) => Vector3
  dispose: () => void
}

/** fetches what an exercise needs and builds it; rejects when a file can't be had */
export async function build(anim: string): Promise<Scene3> {
  const file = clipFile(anim)
  if (!file) throw new Error(`no demo for ${anim}`)
  // the body and its picture don't depend on the exercise: start them together with the movement
  const [common, map, clip] = await Promise.all([body(), skinTexture(), load<ClipHead>(file)])
  const head = clip.head
  const files = needs(head).filter((f) => f !== BODY && f !== head.rig)
  const [rig, ...packs] = await Promise.all([load<RigHead>(head.rig), ...files.map((f) => load<MeshHead>(f))])

  const root = new Group()
  const coach = new Body(common, rig as Pack<RigHead>, map)
  root.add(coach.mesh)

  const shapes = new Map(files.map((f, i) => [f, equipment(packs[i] as Pack<MeshHead>)]))
  const thing = (f: string) => {
    const m = new Mesh(shapes.get(f), metal)
    root.add(m)
    return m
  }
  for (const [f, ...at] of head.pieces) put(thing(f), at, 0)
  const held = head.prop ? Array.from({ length: head.held ?? 1 }, () => thing(head.prop!)) : []
  const rigid = (head.rigid ?? []).map(thing)

  const unit = [new CylinderGeometry(0.5, 0.5, 1, 20), new BoxGeometry(), new SphereGeometry(0.5, 20, 14)]
  const simple = ([shape, width, depth, tint]: number[]) => {
    let m = paints.get(tint)
    if (!m) paints.set(tint, (m = new MeshLambertMaterial({ color: tint })))
    const mesh = new Mesh(unit[shape], m)
    mesh.scale.set(width, 1, depth)
    root.add(mesh)
    return mesh
  }
  for (const part of head.fixed) stretch(simple(part), part, 4)
  const moving = head.moving.map((p) => simple(p))
  const ground = shadow(head.shadows)
  root.add(ground)

  const motion = new Motion(clip)
  return {
    clip: head,
    root,
    set: (at) => {
      motion.set(at)
      coach.pose(motion.turn.now, motion.at.now)
      held.forEach((m, i) => put(m, motion.held!.now, 7 * i))
      rigid.forEach((m, i) => put(m, motion.rigid!.now, 7 * i))
      moving.forEach((m, i) => stretch(m, motion.ends!.now, 6 * i))
    },
    light: (worked, only, side) => coach.light(worked, only, side),
    facing: (muscle) => coach.facing(muscle),
    dispose: () => {
      coach.dispose()
      shapes.forEach((s) => s.dispose())
      unit.forEach((g) => g.dispose())
      ground.material.map?.dispose()
      ground.material.dispose()
      ground.geometry.dispose()
    },
  }
}
