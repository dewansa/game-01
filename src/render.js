import { level, map, courses, clamp } from './world.js'
import { cars } from './cars.js'
import { canvas, car, ink } from './art.js'
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const road = document.querySelector('#road'),
  c = road?.getContext('2d', { alpha: false })
const [W, H] = level.bounds,
  pi = Math.PI
let w,
  h,
  scale,
  cx,
  cy,
  z,
  mini,
  backing,
  panX,
  panY,
  safeX = 0,
  safeY = 0
const cache = new Map()
export const colors = ['#2159ac', '#e44b39', '#198163']
export const kinds = ['Time attack', 'Race', 'Drift']
export const color = (e) => colors[kinds.indexOf(e.kind)]
export function resize(detail) {
  w = innerWidth
  h = innerHeight
  let css = getComputedStyle(document.body)
  safeX = parseFloat(css.getPropertyValue('--safeX')) || 0
  safeY = parseFloat(css.getPropertyValue('--safeY')) || 0
  if (backing) backing.width = 0
  scale = detail ? Math.min(devicePixelRatio, 2) : 1
  road.width = w * scale
  road.height = h * scale
  mini = Math.min(166, Math.max(92, Math.min(w, h) * 0.215))
  backing = canvas(720, Math.round((720 * H) / W))
  const b = backing.getContext('2d')
  b.drawImage(map, 0, 0, backing.width, backing.height)
}
function dot(x, y, r, fill, stroke = ink, width = 2) {
  c.beginPath()
  c.arc(x, y, r, 0, pi * 2)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (width) {
    c.lineWidth = width
    c.strokeStyle = stroke
    c.stroke()
  }
}
function line(points, width = 2, col = ink) {
  c.beginPath()
  points.forEach(([x, y]) => c.lineTo(x, y))
  c.lineWidth = width
  c.strokeStyle = col
  c.stroke()
}
function label(text, x, y, size, col = ink, font = 'Hand', outline = 0) {
  c.fillStyle = col
  c.font = (font === 'Hand' ? 'bold ' : '') + size + 'px ' + font
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  if (outline) {
    c.strokeStyle = '#fffbef'
    c.lineWidth = outline
    c.strokeText(text, x, y)
  }
  c.fillText(text, x, y)
}
function local(x, y, a, f) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  f()
  c.restore()
}
function carSprite(id, paint) {
  const k = id + '-' + paint
  if (!cache.has(k)) {
    const s = canvas(256, 128)
    s.getContext('2d').drawImage(car(id, paint), 0, 0, 256, 128)
    cache.set(k, s)
  }
  return cache.get(k)
}
function drawCar(v, id, paint, l, player = false) {
  l *= 1.1
  local(v.x, v.y, v.a + pi, () => {
    c.fillStyle = '#17203365'
    c.beginPath()
    c.ellipse(-0.1, -0.19, l * 0.56, l * 0.249, 0, 0, 7)
    c.fill()
    c.drawImage(carSprite(id, paint), -l * 0.5, -l * 0.25, l, l * 0.5)
    if (player && v.brake)
      for (let i of [-1, 1]) dot(l * 0.455, i * l * 0.136, 0.18, '#ff2917', '#ff351758', 0.34)
  })
}
function pointer(x, y, a, size, col = ink) {
  local(x, y, a, () => {
    c.scale(size, size)
    c.beginPath()
    c.moveTo(1, 0)
    c.lineTo(-0.8, -0.73)
    c.lineTo(-0.45, 0)
    c.lineTo(-0.8, 0.73)
    c.closePath()
    c.fillStyle = col
    c.fill()
    c.lineWidth = 0.18
    c.strokeStyle = 'white'
    c.stroke()
  })
}
function badge(e, x, y, r) {
  dot(x, y + 2, r, ink)
  dot(x, y, r, color(e), '#fffbef', 2.5)
  local(x, y, -0.1, () => {
    c.scale(r / 18, r / 18)
    if (e.kind === 'Race') {
      line(
        [
          [-7, 10],
          [-7, -9],
        ],
        2,
        'white',
      )
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++)
          if ((i + j) % 2 === 0) {
            c.fillStyle = 'white'
            c.fillRect(-6 + i * 4, -9 + j * 4, 4, 4)
          }
    } else if (e.kind === 'Drift') {
      for (let j of [-4, 3])
        line(
          [
            [j - 6, 9],
            [j + 2, 6],
            [j + 4, 3],
            [j, 0],
          ],
          1.6,
          'white',
        )
      c.fillStyle = 'white'
      c.rotate(0.51)
      c.fillRect(-6, -10, 11, 7)
    } else {
      dot(0, 1, 8, null, 'white')
      line(
        [
          [0, -4],
          [0, 1],
          [4, 4],
        ],
        2,
        'white',
      )
      line(
        [
          [-2, -10],
          [2, -10],
        ],
        2,
        'white',
      )
    }
  })
}
function gauge(p, touch) {
  const r = clamp(Math.min(w, h) * 0.097, 41, 82)
  local(w - r - Math.max(safeX, touch ? 18 : 26), r + Math.max(safeY, touch ? 13 : 24), 0, () => {
    c.scale(r / 70, r / 70)
    dot(1, 3, 70, ink)
    dot(0, 0, 70, '#fffbee')
    dot(0, 0, 64, null, '#666c73', 1)
    for (let i = 0; i <= 32; i++)
      local(0, 0, -2.25 + (i * 4.5) / 32, () => {
        line(
          [
            [0, -60],
            [0, i % 4 ? -55 : -50],
          ],
          i % 4 ? 1.4 : 3,
          i >= 27 ? '#ed3927' : ink,
        )
      })
    local(0, 0, -2.25 + p.rpm * 4.5, () =>
      line(
        [
          [0, -42],
          [0, -63],
        ],
        4,
        '#e43424',
      ),
    )
    label(Math.round(p.speed * 3.6), 0, -8, 43, ink, 'Marker')
    label('KM/H', 0, 19, 15, ink, 'Block')
    dot(0, 48, 15, ink)
    label(p.back ? 'R' : p.gear, 0, 48, 19, 'white', 'Block')
  })
}
export function mapBox(touch) {
  let x = touch ? 14 : 26,
    y = touch ? 65 : h - mini - 24
  if (touch && w > h) y = 60
  return { x: Math.max(x, safeX), y: touch ? y + Math.max(0, safeY - 10) : y, d: mini }
}
function minimap(g, touch) {
  const { x, y, d } = mapBox(touch),
    s = d / 174,
    p = g.p
  local(x + d / 2, y + d / 2, 0, () => {
    dot(2, 3, d * 0.5, ink)
    dot(0, 0, d * 0.5, '#faf3df')
    c.save()
    dot(0, 0, d * 0.47, null, ink, 1)
    c.clip()
    c.drawImage(backing, -p.x * s, -p.y * s, W * s, H * s)
    if (g.race)
      line(
        g.race.e.samples.map((q) => [(q.x - p.x) * s, (q.y - p.y) * s]),
        3,
        color(g.race.e),
      )
    else
      courses.forEach((e) => {
        let dx = (e.pts[0][0] - p.x) * s,
          dy = (e.pts[0][1] - p.y) * s
        if (Math.hypot(dx, dy) < d * 0.5) dot(dx, dy, d * 0.041, color(e), 'white', 1)
      })
    pointer(0, 0, p.a, 10)
    c.restore()
    label('N', 0, -d * 0.43, 14, ink, 'Block', 3)
  })
}
export function resetCamera() {
  cx = null
}
export function drawGame(g, state, dt, touch) {
  const { p, time, race } = g
  if (!g.capture && (innerWidth !== w || innerHeight !== h)) resize(state.quality)
  c.setTransform(scale, 0, 0, scale, 0, 0)
  c.lineCap = c.lineJoin = 'round'
  // Keep north up. Lead the motion, so a spinning car cannot swing the view.
  const lookSeconds = Math.min(0.43, 19 / Math.max(p.speed, 1))
  let track = Math.min(1, dt * 7)
  let target =
    (Math.max(w / 156, h / 105, Math.min(w, h) / 31) * (1.25 - state.zoom * 0.2)) /
    (1 + Math.min(1.18, p.speed * 0.032))
  let X = p.x + p.vx * lookSeconds,
    Y = p.y + p.vy * lookSeconds
  if (cx == null) {
    cx = X
    cy = Y
    z = target
  }
  cx += (X - cx) * track
  cy += (Y - cy) * track
  z += (target - z) * track
  const shake = reduceMotion.matches
    ? 0
    : p.hit * 10 + clamp((p.speed - 34) / 18, 0, 1) * 3 + (p.slip > 0.17 ? p.skid * 0.85 : 0)
  panX = w * 0.5 + shake * Math.sin(time * 115)
  panY = h * (touch && w < h ? 0.49 : 0.5) + shake * Math.cos(time * 72)
  function project(x, y) {
    return [panX + (x - cx) * z, panY + (y - cy) * z]
  }
  c.fillStyle = '#111'
  c.fillRect(0, 0, w, h)
  c.save()
  c.translate(panX, panY)
  c.scale(z, z)
  c.translate(-cx, -cy)
  c.drawImage(map, 0, 0, W, H)
  for (let mark of g.marks) {
    let [x, y, a, t] = mark
    c.globalAlpha = clamp(1 - (time - t) / 9, 0, 0.57)
    local(x, y, a, () => {
      for (let b of [-0.78, 0.78])
        line(
          [
            [-1.6, b],
            [-0.56, b],
          ],
          0.22,
          '#423c39',
        )
    })
  }
  c.globalAlpha = 1
  for (let v of g.traffic) drawCar(v, v.id, v.paint, cars[v.id].length)
  let goal
  if (race) {
    let { e, index } = race
    goal = race.gates[index]
    if (goal && !g.capture) {
      const hint = e.samples.filter(
        (v, i) => i % 3 === 0 && v.s >= race.progress - 1 && v.s < race.progress + 85,
      )
      c.globalAlpha = 0.48
      c.setLineDash([1.2, 1.6])
      line(
        hint.map((v) => [v.x, v.y]),
        0.48,
        color(e),
      )
      c.setLineDash([])
      c.globalAlpha = 1
      local(goal.x, goal.y, goal.a, () => {
        let end = index === race.gates.length - 1
        for (let i of [-1, 1]) {
          line(
            [
              [0, i * 4.8],
              [0, i * 7.7],
            ],
            0.49,
            color(e),
          )
          line(
            [
              [-1.3, i * 5],
              [0, i * 4.2],
              [1.3, i * 5],
            ],
            0.36,
            'white',
          )
        }
        if (end)
          for (let i = -8; i < 8; i++)
            for (let j = 0; j < 2; j++) {
              c.fillStyle = (i + j) % 2 ? 'white' : ink
              c.fillRect(j * 0.62, i * 0.62, 0.65, 0.65)
            }
        else {
          c.setLineDash([0.6, 0.6])
          line(
            [
              [0, -4],
              [0, 4],
            ],
            0.2,
            '#fffceb',
          )
          c.setLineDash([])
        }
      })
    }
    if (race.shadow && !g.capture) {
      c.globalAlpha = 0.39
      drawCar(race.shadow, race.ghost.id, race.ghost.paint, cars[race.ghost.id].length)
      c.globalAlpha = 1
    }
    if (race.ai) {
      drawCar(race.ai, 3, 2, 4.8)
    }
    if (race.drift && !g.capture) {
      const mid = e.at(race.progress)
      c.setLineDash([1.4, 1.6])
      dot(mid.x, mid.y, e.length ? 41 : e.diff ? 33 : 24, null, color(e), 0.22)
      c.setLineDash([])
    }
  } else if (!g.capture) {
    for (let e of courses) {
      const [x, y] = e.pts[0]
      dot(x, y, 4 + Math.sin(time * 3) * 0.24, color(e) + '21', color(e), 0.16)
    }
    level.secrets.forEach(([x, y], i) => {
      if (state.found.includes(i)) return
      local(x, y, 0.2 * Math.sin(time * 3), () => {
        const sign = new Path2D('M0 -2.35L2.35 0L0 2.35L-2.35 0Z')
        c.fillStyle = '#ffd43e'
        c.fill(sign)
        c.lineWidth = 0.17
        c.strokeStyle = ink
        c.stroke(sign)
        line(
          [
            [-0.88, 0.81],
            [-0.53, 0.1],
            [-0.53, -0.88],
          ],
          0.23,
        )
        line(
          [
            [0.88, 0.81],
            [0.53, 0.1],
            [0.53, -0.88],
          ],
          0.23,
        )
        line(
          [
            [0, 0.25],
            [0, 0.8],
          ],
          0.14,
        )
        line(
          [
            [0, -0.25],
            [0, -0.82],
          ],
          0.14,
        )
      })
    })
  }
  drawCar(p, state.id, state.garage[state.id].paint, p.spec.length, true)
  for (let [x, y, t] of g.smoke) {
    const age = time - t
    dot(x, y, 0.35 + age * 1.6, 'rgba(255,250,235,' + (1 - age) * 0.4 + ')', ink, 0)
  }
  c.restore()
  if (g.capture) return
  if (!race) {
    const [px, py] = project(p.x, p.y)
    for (let e of courses) {
      let [x, y] = project(...e.pts[0])
      if (x < -50 || x > w + 50 || y < -50 || y > h + 55) continue
      const badgeY = y - 34 + Math.sin(time * 3) * 3
      // Fade the floating marker before it crosses the car. Keep the road ring visible.
      const clearance = Math.hypot(x - px, badgeY - py) - p.spec.length * z * 0.55 - 18
      c.globalAlpha = clamp(clearance / 20, 0, 1)
      badge(e, x, badgeY, 17)
      c.globalAlpha = 1
    }
  } else if (goal) {
    let [x, y] = project(goal.x, goal.y),
      [px, py] = project(p.x, p.y)
    let a = Math.atan2(y - py, x - px),
      l = Math.min(Math.hypot(y - py, x - px), Math.min(w, h) * 0.207)
    pointer(px + Math.cos(a) * l, py + Math.sin(a) * l, a, 15, color(race.e))
    if (race.shadow && !g.capture) {
      let [u, v] = project(race.shadow.x, race.shadow.y)
      label('BEST', u, v - 35, 16, '#2557ab', 'Block', 3)
    }
    if (race.ai) {
      let [u, v] = project(race.ai.x, race.ai.y)
      label('RIVAL', u, v - 35, 16, '#b02d26', 'Block', 3)
    }
  }
  minimap(g, touch)
  gauge(p, touch)
  if (race?.slow && g.flash <= 0) label('BRAKE', w * 0.5, h * 0.32, 21, '#d93e26', 'Marker', 4)
  if (g.flash > 0) label(g.message, w / 2, h * 0.35, clamp(w * 0.04, 21, 43), ink, 'Marker', 6)
}
