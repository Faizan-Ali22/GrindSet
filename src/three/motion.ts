// Where everything of a movement is at a moment: the joints, what the hands hold, and the moving parts of a machine.
// No three.js here, so it can be tested without a browser.
import { UNIT, type ClipHead, type Pack } from './coach'
import { REP_SECONDS, repAt } from '../lib/tempo'

export type Rep = ReturnType<typeof repAt>

/** where on the loop (0..1) a movement is, `t` seconds after it began, in GrindSet's rhythm: 1 s up, 3 s down */
export function placeAt(clip: Pick<ClipHead, 'kind' | 'seconds' | 'warp' | 'first'>, t: number): { at: number; rep: Rep } {
  const rep = repAt(t)
  if (clip.kind !== 'rep' || !clip.warp) return { at: (t / clip.seconds) % 1, rep }
  const ways = clip.warp
  // alternating moves take the other arm every second rep
  const turn = (2 * Math.floor(t / REP_SECONDS)) % ways.length
  const up = rep.phase === 'lift' || rep.phase === 'squeeze'
  const way = ways[turn + (up === (clip.first === 'stretch') ? 0 : 1)]
  const x = (up ? rep.pos : 1 - rep.pos) * (way.length - 1)
  const i = Math.min(Math.floor(x), way.length - 2)
  return { at: way[i] + (x - i) * (way[i + 1] - way[i]), rep }
}

/** a run of places and turns over the keys of a loop: 7 numbers each (x, y, z and a quaternion), or 3 for places alone */
export class Track {
  readonly count: number
  readonly now: Float32Array

  /** `turn` and `at` are stored number by number, each with all its keys */
  constructor(
    private readonly data: Int16Array,
    private readonly keys: number,
    private readonly size: 3 | 4 | 7,
  ) {
    this.count = data.length / keys / size
    this.now = new Float32Array(this.count * size)
  }

  set(u: number) {
    const { data, keys, size, now } = this
    const x = Math.min(Math.max(u, 0), 1) * (keys - 1)
    const k = Math.min(Math.floor(x), keys - 2)
    const t = x - k
    for (let i = 0; i < now.length; i++) {
      const a = data[i * keys + k]
      now[i] = a + t * (data[i * keys + k + 1] - a)
    }
    // places in metres, turns one unit long again
    const from = size === 4 ? 0 : 3
    for (let i = 0; i < now.length; i += size) {
      for (let c = 0; c < from; c++) now[i + c] *= UNIT
      if (size === 3) continue
      const q = i + from
      const l = Math.hypot(now[q], now[q + 1], now[q + 2], now[q + 3]) || 1
      for (let c = 0; c < 4; c++) now[q + c] /= l
    }
    return now
  }
}

export class Motion {
  /** joint turns as quaternions, and the places of the joint centres */
  readonly turn: Track
  readonly at: Track
  readonly held: Track | null
  readonly rigid: Track | null
  /** both ends of every moving shape: two places each */
  readonly ends: Track | null

  constructor(clip: Pack<ClipHead>) {
    const { keys, prop, rigid, moving } = clip.head
    const track = (key: string, size: 3 | 4 | 7) => new Track(clip.steps<Int16Array>(key, clip.head.layout[key][1] / keys), keys, size)
    this.turn = track('turn', 4)
    this.at = track('at', 3)
    this.held = prop ? track('held', 7) : null
    this.rigid = rigid?.length ? track('rigid', 7) : null
    this.ends = moving.length ? track('ends', 3) : null
  }

  set(u: number) {
    for (const t of [this.turn, this.at, this.held, this.rigid, this.ends]) t?.set(u)
  }
}
