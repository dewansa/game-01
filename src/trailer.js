import { map, level } from './world.js'

// Source windows in metres, in the order marked on the four sheets.
// Fade between separate drawings to omit the unfinished connecting terrain.
const shots = [
  [202, 514, 310, 203],
  [7, 515, 223, 184],
  [105, 9, 252, 199],
  [19, 305, 264, 166],
]
const seconds = 3.5

export function trailerFrame(canvas, elapsed) {
  const ctx = canvas.getContext('2d')
  const [w, h] = level.bounds
  const index = Math.floor(elapsed / seconds)
  const t = index < shots.length ? elapsed / seconds - index : 0
  const [x, y, width, height] = shots[index] || [0, 0, w, h]
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const scale = Math.min(canvas.width / width, canvas.height / height)
  ctx.save()
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.scale(scale, scale)
  if (index < shots.length) {
    ctx.globalAlpha = Math.min(1, t * 7, (1 - t) * 7)
    const zoom = 1 + t * 0.055
    ctx.scale(zoom, zoom)
  }
  ctx.drawImage(map, -x - width / 2, -y - height / 2, w, h)
  // Feather all four crop edges, including any roads crossing a sheet boundary.
  for (const extent of [height, width, height, width]) {
    const edge = extent / 2
    const fade = ctx.createLinearGradient(0, edge * 0.73, 0, edge)
    fade.addColorStop(0, 'transparent')
    fade.addColorStop(1, '#000')
    ctx.fillStyle = fade
    ctx.fillRect(-w, 0, w * 2, h)
    ctx.rotate(Math.PI / 2)
  }
  ctx.restore()
  return index < shots.length
}
