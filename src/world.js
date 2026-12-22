import * as level from '../levels/coast.js'
import { canvas, rng, ink } from './art.js'
export { level }
export const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
export const clamp = (x, l, h) => Math.min(h, Math.max(l, x))
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
// Smooth a hand-plotted line, with about one sample per metre.
export function route(points) {
  if (!points.length) return { samples: [], length: 0 }
  const path = [],
    n = points.length,
    loop = !dist(points[0], points[n - 1])
  for (let i = 0; i < n - 1; i++) {
    let a = points[i - 1] || (loop ? points[n - 2] : points[i]),
      b = points[i],
      c = points[i + 1],
      d = points[i + 2] || (loop ? points[1] : c)
    let count = Math.ceil(dist(b, c))
    const before = Math.min(1, (2 * count) / (dist(a, b) + count)),
      after = Math.min(1, (2 * count) / (dist(c, d) + count))
    for (let j = 0; j < count; j++) {
      const t = j / count,
        s = t * t
      path.push(
        b.map(
          (v, k) =>
            v +
            (c[k] - v) * (3 * s - 2 * t * s) +
            0.5 * (before * (c[k] - a[k]) * (t - 2 * s + t * s) + after * (d[k] - v) * (t * s - s)),
        ),
      )
    }
  }
  path.push(points[n - 1])
  let length = 0
  const samples = path.map(([x, y], i) => {
    if (i) length += dist(path[i - 1], path[i])
    let [u, v] = path[i + 1] || path[i]
    let a = i === path.length - 1 ? 0 : Math.atan2(v - y, u - x)
    return { x, y, a, s: length }
  })
  samples.at(-1).a = samples.at(-2)?.a ?? 0
  function at(s, offset = 0) {
    s = clamp(s, 0, length)
    let l = 0,
      h = samples.length - 1
    while (h > l + 1) {
      let m = (l + h) >> 1
      if (samples[m].s > s) h = m
      else l = m
    }
    const p = samples[l],
      q = samples[h],
      t = (s - p.s) / (q.s - p.s || 1)
    return {
      x: p.x + t * (q.x - p.x) - Math.sin(p.a) * offset,
      y: p.y + t * (q.y - p.y) + Math.cos(p.a) * offset,
      a: p.a,
    }
  }
  return { samples, length, at }
}
const [W, H] = level.bounds
export const courses = level.events.map(([name, kind, diff, pts, target, time], id) => ({
  name,
  kind,
  diff,
  pts,
  target,
  time,
  id,
  ...route(pts),
}))
export const lanes = level.traffic.map(route)
export const roads = level.roads.map(([pts, w, type]) => ({ ...route(pts), w, type }))
export const solids = [],
  trees = []
let terrain
export function surface(x, y) {
  if (x >= level.cutout[0] && y <= level.cutout[1]) return 3
  if (x < 3 || x >= W - 3 || y < 3 || y > H - 3 || y > shore(x)) return 3
  return terrain[Math.floor(y * 2) * W * 2 + Math.floor(x * 2)]
}
const shore = level.shoreline
export let map
export function makeWorld(quality) {
  solids.length = trees.length = 0
  // Stay within the 16 megapixel canvas budget on mobile.
  const scale = Math.min(quality ? 8 : 5, Math.sqrt(15500000 / (W * H)), 8192 / Math.max(W, H))
  if (map) map.width = 0
  map = canvas(W * scale, H * scale)
  let c = map.getContext('2d'),
    mask = canvas(W * 2, H * 2).getContext('2d', { willReadFrequently: true })
  c.scale(scale, scale)
  mask.scale(2, 2)
  const rnd = rng(920),
    edge = '#413d3d'
  c.lineJoin = c.lineCap = mask.lineJoin = mask.lineCap = 'round'
  function texture(base, shade, slope = 0.38, density = 1) {
    let t = canvas(192),
      p = t.getContext('2d')
    p.fillStyle = base
    p.fillRect(0, 0, 192, 192)
    for (let j = 0; j < 1350 * density; j++) {
      let x = rnd() * 192,
        y = rnd() * 192,
        w = 4 + rnd() * 47
      const dy = w * (slope + rnd() * 0.16)
      p.strokeStyle = shade
      p.lineWidth = 0.4 + 1.55 * rnd()
      for (let u = x; u + w >= -2; u -= 192)
        for (let v = y; v - dy <= 194; v += 192) {
          p.beginPath()
          p.moveTo(u, v)
          p.lineTo(u + w, v - dy)
          p.stroke()
        }
    }
    let pattern = c.createPattern(t, 'repeat')
    pattern.setTransform(new DOMMatrix().scale(1 / scale))
    return pattern
  }
  const lawn = texture('#d7dda8', '#70944431'),
    road = texture('#c4c3c4', '#52566a15', 0.13),
    brick = texture('#eac0a5', '#b75d4738', 0.03),
    water = texture('#a6c8e3', '#345eaf50', 0.01),
    dirt = texture('#dcc0a2', '#a9683f33', 0.12),
    paving = texture('#ebe3d6', '#8675661a'),
    greens = [texture('#91ac68', '#35582c46'), texture('#adc771', '#3c65294c')],
    tiles = [
      texture('#e6b684', '#af623c52'),
      texture('#d28c73', '#7737343c'),
      texture('#adb9bf', '#57687938'),
    ]
  function line(path, w, col, dash = [], ctx = c) {
    ctx.strokeStyle = col
    ctx.lineWidth = w
    ctx.setLineDash(dash)
    ctx.stroke(path)
    ctx.setLineDash([])
  }
  function fill(p, border, w = 0.21, stroke = edge) {
    if (border) {
      c.fillStyle = border
      c.fill(p)
    }
    if (w) line(p, w, stroke)
  }
  function rect(x, y, w, h, ...params) {
    let p = new Path2D()
    p.rect(x, y, w, h)
    fill(p, ...params)
  }
  function circle(x, y, r, ...params) {
    let p = new Path2D()
    p.arc(x, y, r, 0, Math.PI * 2)
    fill(p, ...params)
  }
  function at(x, y, a, f) {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    f()
    c.restore()
  }
  function pave(x, y, w, h) {
    mask.fillStyle = '#010000'
    mask.fillRect(x, y, w, h)
  }
  rect(0, 0, W, H, lawn, 0)
  for (let [x, y, w, h, k] of level.plazas) {
    rect(x, y, w, h, k === 'brick' ? brick : k === 'city' ? paving : road, 0.18)
    pave(x, y, w, h)
  }
  const waves = new Path2D()
  for (let x = 0; x <= W; x++) waves.lineTo(x, shore(x))
  line(waves, 7, edge)
  line(waves, 6.7, dirt)
  line(waves, 0.35, edge)
  waves.lineTo(W, H)
  waves.lineTo(0, H)
  fill(waves, water)
  for (let i = 0; i < 230; i++) {
    let x = rnd() * W,
      y = shore(x) + rnd() * 29
    line(new Path2D(`M${x} ${y}q2 1 4 0t5 0`), 0.16, '#faf7deaa')
  }
  function strokePath(pts) {
    let p = new Path2D()
    for (let { x, y } of pts) p.lineTo(x, y)
    return p
  }
  for (let item of roads) {
    let { samples, w, type } = item,
      p = (item.path = strokePath(samples))
    if (type !== 'dirt' && type !== 'pit') line(p, w + 2.8, paving)
    line(p, w + 0.5, edge)
    line(p, w, type === 'dirt' ? '#020000' : '#010000', [], mask)
  }
  for (let { path, w, type } of roads) line(path, w, type === 'dirt' ? dirt : road)
  for (let { path, type, w, samples, at: get, length } of roads) {
    if (type === 'pit') {
      line(path, w, '#4c48425e', [0.2, 3.4])
      line(path, 0.16, edge)
      continue
    }
    if (type === 'circuit') {
      for (let s = 0; s < length; s += 2) {
        let a = wrap(get(s + 5).a - get(s - 5).a)
        if (Math.abs(a) < 0.19) continue
        const side = Math.sign(a) * w * 0.48
        line(strokePath([get(s, side), get(s + 2, side)]), 1.04, s % 4 ? '#e05643' : '#fff7ea')
      }
    }
    if (w > 12) {
      line(path, 0.42, '#fff2d1')
      line(path, 0.29, type === 'circuit' ? '#ffd157' : '#e69a2d')
    }
    if (w >= 16 && !type) {
      for (let side of [-1, 1]) {
        let sidepath = strokePath(
          samples.map(({ x, y, a }) => ({
            x: x + Math.sin(a) * w * 0.44 * side,
            y: y - Math.cos(a) * w * 0.44 * side,
          })),
        )
        line(sidepath, 0.19, '#fffcedcf', [3, 2])
      }
    }
  }
  const [lotX, lotY, count, spacing, depth] = level.parking
  for (let i = 0; i < count; i++) rect(lotX + i * spacing, lotY, 0.22, depth, edge, 0)
  for (let [x, y, w, h] of level.crossings)
    for (let i = 0; i < w; i += 1.5) rect(x + i, y, 0.85, h, '#fffcecce', 0)
  terrain = new Uint8Array(W * H * 4)
  let pixels = mask.getImageData(0, 0, W * 2, H * 2).data
  for (let i = 0; i < terrain.length; i++) terrain[i] = pixels[i * 4]
  function bush(x, y, r = 2, solid = true) {
    circle(x + 0.5, y + 0.7, r * 1.14, '#39412544', 0)
    let p = new Path2D()
    for (let i = 0; i <= 44; i++) {
      let a = (i * Math.PI) / 22,
        k = r * (0.97 + 0.08 * Math.sin(a * 9) + 0.1 * rnd())
      p.lineTo(x + k * Math.cos(a), y + k * Math.sin(a))
    }
    fill(p, greens[rnd() > 0.5 ? 1 : 0], 0.18, '#42512a')
    for (let i = 0; i < 7; i++) {
      let u = x + (rnd() - 0.5) * r * 1.3,
        v = y + (rnd() - 0.5) * r * 1.3
      line(new Path2D(`M${u} ${v}l.45 -.38l.25 .4l.4 -.53`), 0.13, i % 2 ? '#526538ad' : '#fff8b1ad')
    }
    if (solid) trees.push([x, y, r * 0.66])
  }
  for (let i = 0; i < 1640; i++) {
    let x = rnd() * W,
      y = rnd() * (H - 30),
      r = 1 + rnd() * 3
    if (
      surface(x, y) ||
      level.signs.some(([a, b]) => Math.hypot(x - a, y - b) < 15) ||
      level.roofs.some(([a, b, w, h]) => x > a - 4 && x < a + w + 4 && y > b - 4 && y < b + h + 4) ||
      (x > level.farm[0] && x < level.farm[2] && y > level.farm[1] && y < level.farm[3])
    )
      continue
    if (
      [0, 1, 2, 3, 4, 5, 6, 7].every(
        (j) => !surface(x + Math.cos(j * 0.785) * (r + 2), y + Math.sin(j * 0.785) * (r + 2)),
      )
    )
      bush(x, y, r)
  }
  for (let [x, y, n] of level.orchards) {
    for (let j = 0; j < n; j++) {
      bush(x + rnd(), y + 5 * j, 2.8)
      for (let k = 0; k < 4; k++)
        circle(x + 4 * rnd() - 1.5, y + 5 * j + rnd() * 3 - 1, 0.28, '#c5532b', 0.06)
    }
  }
  for (let x = 304; x < 436; x += 6) {
    bush(x, 432, 1.55)
    if (Math.abs(x - 371) > 8) bush(x, 498, 1.55)
  }
  for (let y = 436; y < 497; y += 5) {
    bush(301, y, 1.6)
    bush(439, y, 1.6)
  }
  for (let [x, y, w, h, t = 0] of level.roofs) {
    solids.push([x, y, w, h])
    rect(x + 1, y + 1.5, w + 0.45, h + 0.32, '#392d2859', 0)
    rect(x, y, w, h, tiles[t], 0.28)
    let k = Math.min(w, h) * 0.41
    let p = new Path2D(
      `M${x} ${y}l${k} ${k}h${w - 2 * k}l${k} -${k}M${x} ${y + h}l${k} -${k}h${w - 2 * k}l${k} ${k}`,
    )
    line(p, 0.18, edge)
    fill(
      new Path2D(`M${x} ${y + h}l${k} -${k}h${w - 2 * k}v-${h - 2 * k}l${k} -${k}v${h}Z`),
      '#4a393832',
      0.14,
    )
    rect(x + k, y + k, w - k * 2, h - k * 2, null, 0.15)
    rect(x + 1.8, y + 3, 2.5, 2.7, '#ede4d7')
    rect(x + 2.25, y + 3.4, 1.6, 1.8, '#63585b', 0)
    for (let i = 1; i < w; i += 1.65) rect(x + i, y + 0.2, 0.08, k * 0.71, '#49333239', 0)
  }
  for (let [x, y, r] of level.fountains) {
    trees.push([x, y, r])
    circle(x + 0.45, y + 0.6, r, '#24294056', 0)
    circle(x, y, r, paving)
    circle(x, y, r - 0.8, water)
    circle(x, y, r * 0.26, paving)
    for (let j = 0; j < 7; j++)
      at(x, y, j * 0.898, () => line(new Path2D(`M0 0Q1 1 0 ${r * 0.7}`), 0.21, 'white'))
  }
  for (let [x, y, a] of level.signs)
    at(x, y, a, () => {
      rect(-9, -3, 18, 6, '#fffbec')
      c.fillStyle = '#2e569d'
      c.font = '4.4px Marker'
      c.fillText('PGR', -1.6, 1.5)
      fill(new Path2D('M-8 1.5L-7 -1.5H-5L-6 1.5ZM-5 1.5L-4 -1.5H-2L-3 1.5Z'), c.fillStyle, 0)
    })
  // Small graphite marks and coastal furniture
  for (let i = 0; i < 4300; i++) {
    let x = rnd() * W,
      y = rnd() * (H - 33)
    if (!surface(x, y) && !solids.some(([a, b, w, h]) => x > a && x < a + w && y > b && y < b + h)) {
      line(new Path2D(`M${x} ${y}l.43 .52l.2 -.64l.2 .55l.37 -.44`), 0.1, '#58713d91')
    }
  }
  for (let x = 44; x < 492; x += 12) {
    const y = shore(x)
    at(x, y - 2.5, Math.atan(shore(x + 1) - shore(x)), () => {
      rect(-3.3, -0.4, 6.6, 0.8, '#c4a67c', 0.14)
      for (let i of [-3, 3]) {
        circle(i, 0, 0.59, '#8b634c', 0.13)
        circle(i, 0, 0.31, '#cbad85', 0.1)
      }
    })
  }
  for (let x of level.boats)
    at(x, shore(x) + 10, rnd() * 0.7 - 0.3, () => {
      const hull = new Path2D('M-5 -2Q2 -3 6 0Q2 3 -5 2Z')
      c.translate(0, 0.5)
      fill(hull, '#284e7d', 0)
      c.translate(0, -0.5)
      fill(hull, '#fff8eb')
      rect(-4, -1.4, 3, 2.8, '#d98161')
      fill(new Path2D('M-1 -1.4L1 -1.2Q2 0 1 1.2L-1 1.4Q0 0 -1 -1.4'), '#6589ac')
      line(new Path2D('M2 0H4'), 0.29, '#e66238')
    })
  for (let [start, end, height] of level.curbs)
    for (let x = start; x < end; x += 8) {
      let y = height + (x - start) * 0.014
      rect(x, y, 7, 0.8, '#fff9e3', 0.13)
      for (let i = 0; i < 7; i += 2) rect(x + i, y, 1, 0.8, '#e65b40', 0)
    }
  for (let [x, y, a] of level.roadArrows) {
    at(x, y, a, () =>
      fill(new Path2D('M-3.6 -.35H.7L.5 -1.4L3.5 0L.5 1.4L.7 .35H-3.6Z'), '#fff9e8ce', 0.075),
    )
  }
  // Unfinished exits taper into black without drawing a connecting road.
  for (const [x, y, a, width, length] of level.fades) {
    at(x, y, a, () => {
      const fade = c.createLinearGradient(0, 0, length + width / 2, 0)
      fade.addColorStop(0, 'transparent')
      fade.addColorStop(1, '#000')
      const end = new Path2D()
      end.moveTo(0, 0)
      end.lineTo(length, 0)
      line(end, width, fade)
    })
  }
  const [east, south] = level.cutout
  const edgeX = c.createLinearGradient(east - 24, 0, east, 0)
  edgeX.addColorStop(0, 'transparent')
  edgeX.addColorStop(1, 'black')
  const blank = canvas(W, H)
  const b = blank.getContext('2d')
  b.fillStyle = edgeX
  b.fillRect(east - 24, 0, W, south + 24)
  const edgeY = b.createLinearGradient(0, south, 0, south + 24)
  edgeY.addColorStop(0, 'black')
  edgeY.addColorStop(1, 'transparent')
  b.globalCompositeOperation = 'destination-in'
  b.fillStyle = edgeY
  b.fillRect(0, 0, W, H)
  c.drawImage(blank, 0, 0, W, H)
  blank.width = 0
  return map
}
