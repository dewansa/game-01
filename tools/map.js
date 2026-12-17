import { level, route, makeWorld, dist } from '../src/world.js'
const $ = (id) => document.getElementById(id)
const board = $('board'),
  c = board.getContext('2d')
const [W, H] = level.bounds
board.width = W * 3
board.height = H * 3
c.scale(3, 3)
$('size').value = W
let sketch,
  drag = -1,
  pts = [],
  history = []
const base = makeWorld(true)
function draw() {
  c.drawImage(base, 0, 0, W, H)
  if (sketch) {
    let width = +$('size').value
    c.globalAlpha = +$('alpha').value / 100
    c.drawImage(sketch, +$('x').value, +$('y').value, width, (width * sketch.height) / sketch.width)
    c.globalAlpha = 1
  }
  c.strokeStyle = '#19345b50'
  c.lineWidth = 0.4
  for (let x = 0; x < W; x += 20) for (let y = 0; y < H; y += 20) c.strokeRect(x, y, 20, 20)
  let kind = $('kind').value,
    road = kind === 'Road',
    drift = kind === 'Drift',
    width = +$('width').value
  $('street').hidden = !road
  $('challenge').hidden = road
  $('score').hidden = !drift
  let path = route(pts)
  c.lineJoin = c.lineCap = 'round'
  c.beginPath()
  for (let { x, y } of path.samples) c.lineTo(x, y)
  if (road) {
    c.strokeStyle = '#2463c467'
    c.lineWidth = width
    c.stroke()
  }
  c.strokeStyle = '#144496'
  c.lineWidth = 1.2
  c.stroke()
  function dot(x, y, r, color) {
    c.beginPath()
    c.arc(x, y, r, 0, 7)
    c.fillStyle = color
    c.fill()
    c.strokeStyle = '#1c2534'
    c.lineWidth = 0.6
    c.stroke()
  }
  const n = Math.ceil(path.length / 27)
  if (!road)
    for (let i = 1; i <= n; i++) {
      let q = path.at((i * path.length) / n)
      dot(q.x, q.y, 1.7, 'white')
    }
  pts.forEach(([x, y], i) => dot(x, y, 3.2, i ? '#ffca30' : '#ef4a3b'))
  const valid =
    pts.length >= (drift ? 1 : 2) &&
    (!road || width > 0) &&
    pts.every((p, i) => !i || dist(pts[i - 1], p) > 0)
  $('summary').textContent =
    pts.length + ' points · ' + Math.round(path.length) + ' m' + (road ? '' : ' · ' + n + ' gates')
  const seconds = +$('seconds').value,
    surface = $('surface').value
  const data = road
    ? [pts, width, ...(surface ? [surface] : [])]
    : [
        $('name').value,
        $('kind').value,
        $('diff').selectedIndex,
        pts,
        ...(drift ? [+$('points').value, seconds] : [seconds]),
      ]
  $('target').textContent = road ? 'roads' : 'events'
  $('data').value = valid ? JSON.stringify(data) + ',' : 'Add distinct points to create a line.'
  $('copy').disabled = !valid
  $('copy').textContent = 'Copy line'
}
function point(e) {
  const b = board.getBoundingClientRect()
  return [
    Math.round((W * (e.clientX - b.left)) / b.width),
    Math.round((H * (e.clientY - b.top)) / b.height),
  ]
}
function snapshot() {
  history.push(pts.map((p) => [...p]))
}
board.onpointerdown = (e) => {
  if (!e.isPrimary) return
  snapshot()
  board.setPointerCapture(e.pointerId)
  let p = point(e)
  drag = pts.findIndex((q) => dist(q, p) < 6)
  if (drag < 0) {
    drag = pts.length
    pts.push(p)
  }
  draw()
}
board.onpointermove = (e) => {
  if (!e.isPrimary) return
  let p = point(e)
  $('xy').textContent = 'X ' + p[0] + '   Y ' + p[1] + '   ·   Tap to add, drag to move'
  if (drag >= 0) {
    let loop = pts.length > 2 && !dist(pts[0], pts.at(-1))
    pts[drag] = p
    if (loop && drag === 0) pts[pts.length - 1] = p
    draw()
  }
}
board.onlostpointercapture = () => (drag = -1)
$('undo').onclick = () => {
  pts = history.pop() || pts
  draw()
}
$('close').onclick = () => {
  if (pts.length > 2 && dist(pts[0], pts.at(-1))) {
    snapshot()
    pts.push([...pts[0]])
    draw()
  }
}
$('clear').onclick = () => {
  snapshot()
  pts = []
  draw()
}
$('photo').onchange = () => {
  const file = $('photo').files[0]
  if (!file) {
    sketch = null
    return draw()
  }
  const img = new Image()
  img.onload = () => {
    URL.revokeObjectURL(img.src)
    sketch = img
    draw()
  }
  img.src = URL.createObjectURL(file)
}
level.events.forEach(([name], i) => $('reference').add(new Option(name, i)))
$('reference').onchange = () => {
  const r = level.events[$('reference').value]
  snapshot()
  pts = []
  if (r) {
    const [name, kind, diff, points, target, time] = r
    pts = points.map((q) => [...q])
    $('name').value = name
    $('kind').value = kind
    $('diff').selectedIndex = diff
    $('seconds').value = time || target
    if (time) $('points').value = target
  }
  draw()
}
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('data').value)
    $('copy').textContent = 'Copied!'
  } catch {
    $('data').select()
    $('copy').textContent = 'Copy the selected text'
  }
}
document.querySelector('aside').oninput = draw
draw()
