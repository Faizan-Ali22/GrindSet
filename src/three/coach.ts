// Loads the 3D coach: the anatomical body, one movement per exercise and the equipment, from public/coach/.
// The files are made by tools/coach/convert.py from talktofit-3d-exercises (MIT, see public/licenses.txt). Each is gzipped and named after
// its content, so the service worker can keep it for good.
import FILES from './files.json'

export interface Head {
  layout: Record<string, [offset: number, count: number, type: string]>
}

export interface RigHead extends Head {
  joints: string[]
  /** the point each joint turns about, in the rest pose */
  pivots: [number, number, number][]
}

export interface BodyHead extends Head {
  muscles: string[]
  counts: number[]
}

export interface MeshHead extends Head {
  lo: number[]
  size: number[]
}

export interface ClipHead extends Head {
  rig: string
  kind: 'rep' | 'loop' | 'hold'
  /** how long one round of the loop takes at the pace it was made for */
  seconds: number
  keys: number
  /** for reps: 17 places on the loop for every way from one stop to the next, at equal shares of the way */
  warp?: number[][]
  /** which end of the rep the loop starts with */
  first?: 'squeeze' | 'stretch'
  /** the direction the demo is best seen from */
  view: [number, number, number]
  /** the box the movement needs */
  bounds: [number[], number[]]
  prop?: string
  /** how many copies of the prop are held: 1 for a bar, 2 for a pair of dumbbells */
  held?: number
  /** equipment that stands still: file, place and turn */
  pieces: [string, number, number, number, number, number, number, number][]
  /** machine parts that move */
  rigid?: string[]
  /** simple shapes (0 cylinder, 1 box, 2 ball) whose two ends move: cables, handles, levers */
  moving: [shape: number, width: number, depth: number, color: number][]
  /** the same, standing still: with six more numbers for the two ends */
  fixed: number[][]
  shadows: [x: number, z: number, radius: number, opacity: number][]
}

type Numbers = Int8Array | Uint8Array | Int16Array | Uint16Array | Int32Array
const TYPES = { i1: Int8Array, u1: Uint8Array, i2: Int16Array, u2: Uint16Array, i4: Int32Array } as const

/** metres per step in the 16-bit places */
export const UNIT = 1 / 8192

export class Pack<H extends Head> {
  constructor(
    readonly head: H,
    private readonly bytes: ArrayBuffer,
    private readonly start: number,
  ) {}

  get<T extends Numbers>(key: string): T {
    const [offset, count, type] = this.head.layout[key]
    return new TYPES[type as keyof typeof TYPES](this.bytes, this.start + offset, count) as T
  }

  /** numbers stored as steps from the one before, in `runs` runs of equal length */
  steps<T extends Int16Array | Uint16Array | Int32Array>(key: string, runs = 1, into?: T): T {
    const from = this.get<T>(key)
    const out = into ?? (from.slice() as T)
    const n = from.length / runs
    for (let r = 0; r < runs; r++) {
      let sum = 0
      for (let i = r * n; i < (r + 1) * n; i++) out[i] = sum += from[i]
    }
    return out
  }
}

/** unpacks one file */
export async function unpack<H extends Head>(zipped: ArrayBuffer | Uint8Array): Promise<Pack<H>> {
  const stream = new Blob([zipped as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))
  const bytes = await new Response(stream).arrayBuffer()
  const size = new DataView(bytes).getUint32(0, true)
  return new Pack(JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, size))) as H, bytes, 4 + size)
}

export const coachUrl = (file: string) => `${import.meta.env.BASE_URL}coach/${file}`
export const hasClip = (anim: string) => anim in FILES.clips
export const clipFile = (anim: string) => FILES.clips[anim as keyof typeof FILES.clips]
export const SKIN = FILES.skin
export const BODY = FILES.body

const kept = new Map<string, Promise<Pack<Head>>>()

/** fetches a file once; a failed download may be tried again */
export function load<H extends Head>(file: string): Promise<Pack<H>> {
  let pack = kept.get(file)
  if (!pack) {
    pack = fetch(coachUrl(file)).then(async (r) => {
      if (!r.ok) throw new Error(`${r.status} for ${file}`)
      return unpack(await r.arrayBuffer())
    })
    pack.catch(() => kept.delete(file))
    kept.set(file, pack)
  }
  return pack as Promise<Pack<H>>
}

/** fetches and unpacks all an exercise's demo needs, so it opens at once; a failure is left for when it's really opened */
export async function fetchDemo(anim: string): Promise<void> {
  try {
    const clip = await load<ClipHead>(clipFile(anim))
    await Promise.all(needs(clip.head).map((f) => load(f)))
  } catch {
    /* offline: the demo says so itself when it's opened */
  }
}

/** every file an exercise's demo needs */
export function needs(clip: ClipHead): string[] {
  return [...new Set([BODY, clip.rig, ...(clip.prop ? [clip.prop] : []), ...clip.pieces.map((p) => p[0]), ...(clip.rigid ?? [])])]
}
