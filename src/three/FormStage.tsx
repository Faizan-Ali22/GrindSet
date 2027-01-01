// The 3D form demo. Loaded on its own (React.lazy) so three.js never slows the first screen, and it only
// draws while it's on screen and the tab is visible, to save battery.
import { useEffect, useRef } from 'react'
import { DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three'
import { build, type Scene3 } from './figure'
import { placeAt } from './motion'
import { fetchDemo } from './coach'
import { musclesOf, sideOf } from '../data/muscles'
import type { Phase } from '../lib/tempo'

export type CamName = 'hero' | 'front' | 'side' | 'back' | 'top'

export interface FrameInfo {
  phase: Phase
  left: number
  progress: number
  kind: 'rep' | 'loop' | 'hold'
}

interface Props {
  anim: string
  cam: CamName
  /** the muscle to show alone, or null for all */
  muscle: string | null
  playing: boolean
  speed: number
  /** 'low' draws at 1x pixel density and 30 fps */
  quality: 'auto' | 'low'
  /** called every frame with where the rep is, for the tempo readout */
  onFrame?: (f: FrameInfo) => void
  /** called once the first frame of an exercise is drawn */
  onReady?: () => void
  /** called if WebGL isn't available, or the exercise's files can't be loaded (no connection and not saved yet) */
  onFail?: (why: 'webgl' | 'files') => void
}

/** a long lens, so arms and legs keep their proportions */
const FOV = 12
const RAD = Math.PI / 180

/** off once a phone couldn't keep up at the lowest resolution: smoothed edges double the work, so the next demo goes without */
let smooth = true

interface Stage {
  readonly quality: Props['quality']
  readonly smooth: boolean
  /** puts the picture on the page and answers to `live`; a stage that isn't on the page draws nothing */
  enter: (el: HTMLElement, live: { current: Live }) => void
  leave: () => void
  lost: () => boolean
  show: (anim: string, muscle: string | null) => void
  setCam: (c: CamName) => void
  light: (muscle: string | null) => void
  kick: () => void
  dispose: () => void
}

type Live = Pick<Props, 'playing' | 'speed' | 'cam' | 'onFrame' | 'onReady' | 'onFail'>

/** One stage is kept while no demo is open. Making the picture and the graphics card's programs takes longer than everything
 *  else, so the next demo takes this one and shows at once. */
let parked: Stage | null = null
/** whether a demo is open */
let open = false
function takeStage(quality: Props['quality']): Stage {
  const kept = parked
  parked = null
  if (kept && kept.quality === quality && kept.smooth === smooth && !kept.lost()) return kept
  kept?.dispose()
  return makeStage(quality)
}
function park(stage: Stage) {
  stage.leave()
  parked?.dispose()
  parked = stage
}

/** gets ready for the demos of the day while the app is idle: the first on a waiting stage, the files of the others */
export async function warm(anims: string[], quality: Props['quality']) {
  try {
    if (!open) {
      if (!parked) park(makeStage(quality))
      parked!.show(anims[0], null)
    }
  } catch {
    return // no WebGL
  }
  for (const a of anims) await fetchDemo(a)
}

function makeStage(quality: Props['quality']): Stage {
  let live: { current: Live } | null = null
  const sharp = smooth
  const renderer = new WebGLRenderer({ antialias: quality !== 'low' && smooth, alpha: true, powerPreference: 'low-power' })
  let dpr = quality === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)
  renderer.setPixelRatio(dpr)
  renderer.setClearColor(0x000000, 0)
  const canvas = renderer.domElement
  canvas.style.cssText = 'width:100%;height:100%;display:block;touch-action:none'

  const scene = new Scene()
  const camera = new PerspectiveCamera(FOV, 1, 1, 60)
  // soft light from everywhere, a key from above the left shoulder and a rim from behind. Two directional lights only:
  // each one adds work to every pixel
  scene.add(new HemisphereLight('#ffffff', '#b4bfcc', 1.7))
  const key = new DirectionalLight('#ffffff', 2.1)
  key.position.set(-2.5, 5, 3.5)
  const rim = new DirectionalLight('#ffffff', 1.1)
  rim.position.set(2, 2, -3)
  scene.add(key, rim)

  let now: { anim: string; scene: Scene3 } | null = null
  let wanted = ''
  let gone = false
  let fresh = false

  // ----- camera: angles we ease toward, so preset changes glide instead of jumping -----
  const home = { az: 38, el: 12 }
  const view = { az: 38, el: 12, zoom: 1 }
  const goal = { ...view }
  const target = new Vector3()
  const box = { lo: [-0.5, 0, -0.5], hi: [0.5, 1.8, 0.5] }

  const angles = (c: CamName) =>
    c === 'hero' ? home : c === 'front' ? { az: 0, el: 6 } : c === 'side' ? { az: home.az < 0 ? -90 : 90, el: 5 } : c === 'back' ? { az: 180 * (home.az < 0 ? -1 : 1), el: 12 } : { az: home.az, el: 62 }
  const setCam = (c: CamName) => {
    Object.assign(goal, angles(c), { zoom: 1 })
    // take the short way round
    while (goal.az - view.az > 180) goal.az -= 360
    while (goal.az - view.az < -180) goal.az += 360
  }

  /** how far away the camera has to be to see the whole box from this direction */
  const distance = (az: number, elv: number) => {
    const right = [Math.cos(az), 0, -Math.sin(az)]
    const up = [-Math.sin(az) * Math.sin(elv), Math.cos(elv), -Math.cos(az) * Math.sin(elv)]
    const half = (d: number[]) => d.reduce((sum, x, i) => sum + Math.abs(x) * (box.hi[i] - box.lo[i]), 0) / 2
    return (1.04 * Math.max(half(up), half(right) / camera.aspect)) / Math.tan((FOV * RAD) / 2)
  }

  const resize = () => {
    const w = canvas.clientWidth || 2, h = canvas.clientHeight || 2
    renderer.setSize(w, h, false)
    camera.aspect = w / h
  }

  // ----- fingers -----
  let lastInput = -1e9
  const pointers = new Map<number, { x: number; y: number }>()
  let pinch = 0
  const zoomTo = (z: number) => (goal.zoom = Math.min(1.8, Math.max(0.4, z)))
  const onDown = (e: PointerEvent) => {
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  const onMove = (e: PointerEvent) => {
    const p = pointers.get(e.pointerId)
    if (!p) return
    const gap = () => {
      const [a, b] = [...pointers.values()]
      return Math.hypot(a.x - b.x, a.y - b.y)
    }
    if (pointers.size === 2) {
      const before = gap()
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      const after = gap()
      if (pinch && before > 0) zoomTo(goal.zoom * (before / after))
      pinch = after
      kick()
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
    zoomTo(goal.zoom * (1 + e.deltaY * 0.001))
    kick()
  }
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointercancel', onUp)
  canvas.addEventListener('wheel', onWheel, { passive: false })

  // ----- frames -----
  let visible = true
  let raf = 0
  let t = 0
  let prev = performance.now()
  let lastDraw = 0
  const minGap = quality === 'low' ? 1000 / 30 : 0
  // a phone that can't keep up draws fewer pixels instead of dropping frames:
  // watch the average time between frames and step the resolution down (never below 0.75x) until it fits
  let avg = 16.7
  let since = 0

  function frame(time: number) {
    raf = 0
    if (!now || !live || !visible || document.visibilityState !== 'visible') return
    const gap = time - prev
    const dt = Math.min(0.1, gap / 1000)
    prev = time
    if (gap > 0 && gap < 500) {
      avg += (gap - avg) * 0.05
      if (++since > 45 && avg > 21 && dpr > 0.75 && !minGap) {
        dpr = Math.max(0.75, dpr - 0.25)
        renderer.setPixelRatio(dpr)
        resize()
        since = 0
        avg = 16.7
      } else if (since > 45 && avg > 30 && dpr <= 0.75) smooth = false
    }
    const s = live.current
    if (s.playing) t += dt * s.speed
    if (time - lastDraw >= minGap) {
      lastDraw = time
      const k = 1 - Math.exp(-dt * 7)
      view.az += (goal.az - view.az) * k
      view.el += (goal.el - view.el) * k
      view.zoom += (goal.zoom - view.zoom) * k
      const az = view.az * RAD, elv = view.el * RAD
      const dist = distance(az, elv) * view.zoom
      camera.position.set(target.x + dist * Math.sin(az) * Math.cos(elv), target.y + dist * Math.sin(elv), target.z + dist * Math.cos(az) * Math.cos(elv))
      camera.near = Math.max(0.5, dist - 4)
      camera.far = dist + 4
      camera.updateProjectionMatrix()
      camera.lookAt(target)

      const { clip } = now.scene
      const { at, rep } = placeAt(clip, t)
      now.scene.set(at)
      renderer.render(scene, camera)
      s.onFrame?.({ phase: rep.phase, left: rep.left, progress: rep.progress, kind: clip.kind })
      if (fresh) {
        fresh = false
        s.onReady?.()
      }
    }
    // keep drawing while playing, moving the camera, or easing toward a preset
    const moving = Math.abs(goal.az - view.az) + Math.abs(goal.el - view.el) + 10 * Math.abs(goal.zoom - view.zoom) > 0.01
    // carry on from this frame's time (kick() restarts the clock, which would hide how long frames really take
    // and make the reps run slow on a busy phone)
    if (s.playing || moving || time - lastInput < 300) raf = requestAnimationFrame(frame)
  }
  function kick() {
    if (!raf && !gone && live) {
      prev = performance.now()
      raf = requestAnimationFrame(frame)
    }
  }

  const ro = new ResizeObserver(() => {
    resize()
    kick()
  })
  ro.observe(canvas)
  resize()
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible) kick()
  })
  io.observe(canvas)
  const onVis = () => document.visibilityState === 'visible' && kick()
  document.addEventListener('visibilitychange', onVis)

  const light = (muscle: string | null) => {
    if (!now) return
    now.scene.light(musclesOf(now.anim), muscle, sideOf(now.anim))
    // a muscle picked on the far side of the body: walk round to it
    if (muscle && live) {
      setCam(live.current.cam)
      const { x, z } = now.scene.facing(muscle)
      const to = Math.atan2(x, z) / RAD
      const off = ((((goal.az - to) % 360) + 540) % 360) - 180
      if (Math.hypot(x, z) > 0.45 && Math.abs(off) > 70) goal.az -= off - 15 * Math.sign(off)
    }
    kick()
  }

  const restart = () => {
    setCam(live?.current.cam ?? 'hero')
    Object.assign(view, goal)
    t = 0
    fresh = true
  }

  return {
    kick,
    quality,
    smooth: sharp,
    lost: () => renderer.getContext().isContextLost(),
    enter: (el, l) => {
      live = l
      open = true
      el.appendChild(canvas)
      resize()
    },
    leave: () => {
      live = null
      open = false
      cancelAnimationFrame(raf)
      raf = 0
      canvas.remove()
    },
    setCam: (c) => {
      setCam(c)
      kick()
    },
    light,
    show: (anim, muscle) => {
      wanted = anim
      if (now?.anim === anim) {
        restart()
        return light(muscle)
      }
      // an empty stage while the next one loads, so the old movement never stands under the new name
      if (now && now.anim !== anim) {
        scene.remove(now.scene.root)
        now.scene.dispose()
        now = null
        renderer.clear()
      }
      build(anim).then(
        (next) => {
          // another exercise was opened while this one was loading
          if (gone || wanted !== anim) return next.dispose()
          if (now) {
            scene.remove(now.scene.root)
            now.scene.dispose()
          }
          now = { anim, scene: next }
          const { view: from, bounds } = next.clip
          home.az = Math.atan2(from[0], from[2]) / RAD
          home.el = Math.asin(from[1] / Math.hypot(...from)) / RAD
          ;[box.lo, box.hi] = bounds
          target.set((box.lo[0] + box.hi[0]) / 2, (box.lo[1] + box.hi[1]) / 2, (box.lo[2] + box.hi[2]) / 2)
          restart()
          scene.add(next.root)
          light(muscle)
          // not on the page yet: have the programs built now, then draw once out of sight, which sends the body to the
          // graphics card. Both are slow the first time, and nobody is waiting yet
          if (!live)
            void renderer
              .compileAsync(scene, camera)
              .then(() => {
                if (live || gone || now?.anim !== anim) return
                next.set(0)
                renderer.render(scene, camera)
              })
              .catch(() => {})
        },
        () => !gone && wanted === anim && live?.current.onFail?.('files'),
      )
    },
    dispose: () => {
      gone = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      now?.scene.dispose()
      renderer.dispose()
      canvas.remove()
    },
  }
}

export default function FormStage({ anim, cam, muscle, playing, speed, quality, onFrame, onReady, onFail }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const live = useRef<Live>({ playing, speed, cam, onFrame, onReady, onFail })
  live.current = { playing, speed, cam, onFrame, onReady, onFail }
  const lit = useRef(muscle)
  lit.current = muscle
  const stage = useRef<Stage | null>(null)

  // one stage for as long as the sheet is open: a new exercise only swaps what stands on it
  useEffect(() => {
    try {
      stage.current = takeStage(quality)
      stage.current.enter(host.current!, live)
    } catch {
      live.current.onFail?.('webgl')
      return
    }
    return () => {
      if (stage.current) park(stage.current)
      stage.current = null
    }
  }, [quality])
  useEffect(() => stage.current?.show(anim, lit.current), [anim, quality])
  useEffect(() => stage.current?.setCam(cam), [cam])
  useEffect(() => {
    stage.current?.light(muscle)
    // all of them again: back to the chosen view
    if (!muscle) stage.current?.setCam(live.current.cam)
  }, [muscle])
  useEffect(() => stage.current?.kick(), [playing, speed])

  return <div ref={host} className="absolute inset-0" />
}
