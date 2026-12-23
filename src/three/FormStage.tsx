// The 3D form demo. Loaded on its own (React.lazy) so three.js never slows the first screen, and it only
// draws while it's on screen and the tab is visible, to save battery.
import { cssColor } from '../lib/themes'
import { useEffect, useRef } from 'react'
import { AmbientLight, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, Vector3, WebGLRenderer, ACESFilmicToneMapping } from 'three'
import { buildFigure, buildKit, blobTexture, floorMesh, materials } from './rig'
import { place, poseAt, specFor, type Spec } from './anims'
import { add, points, scale, type V3 } from './skeleton'
import type { Phase } from '../lib/tempo'

export type CamName = 'hero' | 'front' | 'side' | 'back' | 'top'

export interface FrameInfo {
  phase: Phase
  left: number
  progress: number
  kind: Spec['kind']
}

interface Props {
  anim: string
  cam: CamName
  playing: boolean
  speed: number
  /** 'low' draws at 1x pixel density and 30 fps */
  quality: 'auto' | 'low'
  /** called every frame with where the rep is, for the tempo readout */
  onFrame?: (f: FrameInfo) => void
  /** called once the first frame is drawn */
  onReady?: () => void
  /** called if WebGL isn't available */
  onFail?: () => void
}

const ANGLES: Record<CamName, { az: number; el: number }> = {
  hero: { az: 38, el: 14 },
  front: { az: 0, el: 6 },
  side: { az: 90, el: 4 },
  back: { az: 180, el: 10 },
  top: { az: 30, el: 62 },
}

export default function FormStage({ anim, cam, playing, speed, quality, onFrame, onReady, onFail }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const state = useRef({ playing, speed, cam, onFrame, onReady })
  state.current = { playing, speed, cam, onFrame, onReady }
  const api = useRef<{ setCam: (c: CamName) => void; kick: () => void } | null>(null)

  useEffect(() => {
    api.current?.setCam(cam)
    api.current?.kick()
  }, [cam])
  useEffect(() => {
    api.current?.kick()
  }, [playing, speed])

  useEffect(() => {
    const el = host.current
    if (!el) return
    let renderer: WebGLRenderer
    try {
      renderer = new WebGLRenderer({ antialias: quality !== 'low', alpha: true, powerPreference: 'low-power' })
    } catch {
      onFail?.()
      return
    }
    let dpr = quality === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)
    renderer.setPixelRatio(dpr)
    renderer.setClearColor(0x000000, 0)
    el.appendChild(renderer.domElement)
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none'

    const scene = new Scene()
    const camera = new PerspectiveCamera(30, 1, 0.1, 50)
    // studio lighting: a warm key from above front, cool sky and dark floor bounce for the fill, and a rim in the theme's colour.
    // Two directional lights only: each one adds work to every pixel of the figure
    renderer.toneMapping = ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    scene.add(new HemisphereLight('#dfe8f6', '#1a1c20', 1.15))
    scene.add(new AmbientLight('#ffffff', 0.12))
    const key = new DirectionalLight('#fff4e8', 2.1)
    key.position.set(2.2, 4.2, 3)
    scene.add(key)
    const accent = cssColor('--color-volt') || '#c8f03c'
    const rim = new DirectionalLight(accent, 1.2)
    rim.position.set(-2.5, 2.6, -3)
    scene.add(rim)

    const spec = specFor(anim)
    const mats = materials(accent)
    const figure = buildFigure(mats, spec.hi)
    const kit = buildKit(spec, mats)
    const floor = floorMesh(accent)
    const blobTex = blobTexture()
    const blob = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }))
    blob.rotation.x = -Math.PI / 2
    blob.position.y = 0.002
    const world = new Group()
    world.add(floor, blob, kit.root, figure.root)
    scene.add(world)

    // frame the whole movement: the figure at both ends of the rep, plus the floor under it
    const all = [0, 1.3, 2.6].flatMap((t) => {
      const j = place(spec, poseAt(spec, t).pose)
      const extra: V3[] = []
      // a barbell sticks out well past the hands, so keep its plates in the picture
      if (spec.grip === 'barbell' || spec.grip === 'back-bar' || spec.grip === 'hip-bar' || spec.grip === 'ez' || spec.grip === 'trap') {
        const c = !spec.grip.endsWith('-bar') ? scale(add(j.side.L.hand, j.side.R.hand), 0.5) : spec.grip === 'back-bar' ? j.neck : j.pelvis
        const w = spec.grip === 'ez' ? 0.55 : 0.85
        extra.push(add(c, [w, 0.2, 0]), add(c, [-w, 0.2, 0]))
      }
      if (spec.pulley) extra.push(spec.pulley)
      return [...points(j), ...extra]
    })
    const lo = [0, 1, 2].map((i) => Math.min(...all.map((p) => p[i])))
    const hi = [0, 1, 2].map((i) => Math.max(...all.map((p) => p[i])))
    const target = new Vector3((lo[0] + hi[0]) / 2, Math.max(0.45, (Math.min(lo[1], 0) + hi[1]) / 2), (lo[2] + hi[2]) / 2)
    const radius = Math.max(0.75, Math.hypot(hi[0] - lo[0], hi[1] - Math.min(lo[1], 0), hi[2] - lo[2]) / 2 + 0.15)
    floor.position.set(target.x, 0, target.z)

    // orbit: angles we ease toward, so preset changes glide instead of jumping
    const view = { az: ANGLES[cam].az, el: ANGLES[cam].el, zoom: 1 }
    const goal = { ...view }
    let lastInput = -1e9
    api.current = {
      kick: () => kick(),
      setCam: (c) => {
        goal.az = ANGLES[c].az
        goal.el = ANGLES[c].el
        goal.zoom = 1
        // take the short way round
        while (goal.az - view.az > 180) goal.az -= 360
        while (goal.az - view.az < -180) goal.az += 360
      },
    }

    const pointers = new Map<number, { x: number; y: number }>()
    let pinch = 0
    const canvas = renderer.domElement
    const onDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    }
    const onMove = (e: PointerEvent) => {
      const p = pointers.get(e.pointerId)
      if (!p) return
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        const d0 = Math.hypot(a.x - b.x, a.y - b.y)
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
        const [c, d] = [...pointers.values()]
        const d1 = Math.hypot(c.x - d.x, c.y - d.y)
        if (pinch && d0 > 0) goal.zoom = Math.min(1.8, Math.max(0.55, goal.zoom * (d0 / d1)))
        kick()
        pinch = d1
        return
      }
      goal.az -= (e.clientX - p.x) * 0.45
      goal.el = Math.min(75, Math.max(-5, goal.el + (e.clientY - p.y) * 0.3))
      view.az = goal.az
      view.el = goal.el
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      lastInput = performance.now()
      kick()
    }
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId)
      pinch = 0
    }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      goal.zoom = Math.min(1.8, Math.max(0.55, goal.zoom * (1 + e.deltaY * 0.001)))
      kick()
    }
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)
    canvas.addEventListener('wheel', onWheel, { passive: false })

    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(() => {
      resize()
      kick()
    })
    ro.observe(el)
    resize()

    let visible = true
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible) kick()
    })
    io.observe(el)
    const onVis = () => document.visibilityState === 'visible' && kick()
    document.addEventListener('visibilitychange', onVis)

    let raf = 0
    let t = 0
    let prev = performance.now()
    let lastDraw = 0
    let first = true
    const minGap = quality === 'low' ? 1000 / 30 : 0
    // a phone that can't keep up draws fewer pixels instead of dropping frames:
    // watch the average time between frames and step the resolution down (never below 0.75x) until it fits
    let avg = 16.7
    let since = 0

    function frame(now: number) {
      raf = 0
      if (!visible || document.visibilityState !== 'visible') return
      const gap = now - prev
      const dt = Math.min(0.1, gap / 1000)
      prev = now
      if (gap > 0 && gap < 200) {
        avg += (gap - avg) * 0.05
        if (++since > 45 && avg > 21 && dpr > 0.75 && !minGap) {
          dpr = Math.max(0.75, dpr - 0.25)
          renderer.setPixelRatio(dpr)
          resize()
          since = 0
          avg = 16.7
        }
      }
      const s = state.current
      if (s.playing) t += dt
      if (now - lastDraw >= minGap) {
        lastDraw = now
        const k = 1 - Math.exp(-dt * 7)
        view.az += (goal.az - view.az) * k
        view.el += (goal.el - view.el) * k
        view.zoom += (goal.zoom - view.zoom) * k
        const az = (view.az * Math.PI) / 180, elv = (view.el * Math.PI) / 180
        const dist = (radius / Math.sin((camera.fov * Math.PI) / 360)) * view.zoom * (camera.aspect < 1 ? 1.15 / Math.max(camera.aspect, 0.6) : 1)
        camera.position.set(target.x + dist * Math.sin(az) * Math.cos(elv), target.y + dist * Math.sin(elv), target.z + dist * Math.cos(az) * Math.cos(elv))
        camera.lookAt(target)

        const { pose, rep } = poseAt(spec, t, s.speed)
        const j = place(spec, pose)
        figure.update(j, spec.kind === 'rep' ? (rep.phase === 'squeeze' ? 1 : rep.pos * 0.7) : 0.5 + 0.3 * Math.sin(t * 3), (Math.sin(now / 640) + 1) / 2)
        kit.update(j)
        blob.position.x = j.pelvis[0]
        blob.position.z = (j.side.L.ankle[2] + j.side.R.ankle[2] + j.pelvis[2] * 2) / 4
        const spread = Math.max(0.7, Math.abs(j.head[2] - j.side.L.ankle[2]) + 0.5)
        blob.scale.set(0.9, spread, 1)
        renderer.render(scene, camera)
        s.onFrame?.({ phase: rep.phase, left: rep.left, progress: rep.progress, kind: spec.kind })
        if (first) {
          first = false
          s.onReady?.()
        }
      }
      // keep drawing while playing, moving the camera, or easing toward a preset
      const moving = Math.abs(goal.az - view.az) + Math.abs(goal.el - view.el) + Math.abs(goal.zoom - view.zoom) > 0.01
      // carry on from this frame's time (kick() restarts the clock, which would hide how long frames really take
      // and make the reps run slow on a busy phone)
      if (s.playing || moving || now - lastInput < 300) raf = requestAnimationFrame(frame)
    }
    function kick() {
      if (!raf) {
        prev = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }
    kick()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('wheel', onWheel)
      figure.dispose()
      kit.dispose()
      floor.geometry.dispose()
      ;(floor.material as MeshBasicMaterial).map?.dispose()
      blob.geometry.dispose()
      blobTex.dispose()
      Object.values(mats).forEach((m) => m.dispose())
      renderer.dispose()
      renderer.domElement.remove()
      api.current = null
    }
    // the stage is rebuilt only for a new exercise or quality; camera, speed and play state change live
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anim, quality])

  return <div ref={host} className="absolute inset-0" />
}
