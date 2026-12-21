// Draws the app icons (public/icons/*.png) from simple rectangles, with no image tools needed.
// Run: npm run icons
import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const BG = [11, 12, 14], VOLT = [200, 240, 60], DIM = [143, 174, 37]
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const c = Buffer.alloc(4)
  c.writeUInt32BE(crc(td))
  return Buffer.concat([len, td, c])
}

/** the barbell mark on a dark square; `inset` shrinks the mark for maskable icons */
function icon(size, inset = 0) {
  const px = Buffer.alloc(size * size * 3)
  for (let i = 0; i < size * size; i++) BG.forEach((v, k) => (px[i * 3 + k] = v))
  const u = (size * (1 - inset * 2)) / 64
  const o = size * inset
  const rect = (x, y, w, h, c) => {
    for (let yy = Math.round(o + y * u); yy < Math.round(o + (y + h) * u); yy++)
      for (let xx = Math.round(o + x * u); xx < Math.round(o + (x + w) * u); xx++) c.forEach((v, k) => (px[(yy * size + xx) * 3 + k] = v))
  }
  rect(8, 29, 48, 6, VOLT)
  rect(13, 18, 7, 28, VOLT)
  rect(44, 18, 7, 28, VOLT)
  rect(22, 22, 4, 20, DIM)
  rect(38, 22, 4, 20, DIM)
  const raw = Buffer.alloc((size * 3 + 1) * size)
  for (let y = 0; y < size; y++) px.copy(raw, y * (size * 3 + 1) + 1, y * size * 3, (y + 1) * size * 3)
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

mkdirSync('public/icons', { recursive: true })
writeFileSync('public/icons/icon-192.png', icon(192, 0.06))
writeFileSync('public/icons/icon-512.png', icon(512, 0.06))
writeFileSync('public/icons/maskable-512.png', icon(512, 0.16))
writeFileSync('public/icons/apple-touch-icon.png', icon(180, 0.08))
console.log('icons written')
