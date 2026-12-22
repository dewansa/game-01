import { sketches } from './sketches.js'
import { cars, paints } from './cars.js'
export const ink = '#1c2534'
export function canvas(w, h = w) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  return el
}
export function rng(s) {
  return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296
}
export function pen(c, seed = 12) {
  const r = rng(seed)
  c.lineJoin = c.lineCap = 'round'
  function draw(d, fill, line = 2, color = ink) {
    let p = typeof d === 'string' ? new Path2D(d) : d
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (line) {
      c.strokeStyle = color
      c.lineWidth = line
      c.stroke(p)
      c.save()
      c.globalAlpha *= 0.54
      c.translate((r() - 0.5) * 3, (r() - 0.5) * 3)
      c.lineWidth = line * 0.52
      c.stroke(p)
      c.restore()
    }
    return p
  }
  function oval(x, y, a, b, ...args) {
    let p = new Path2D()
    p.ellipse(x, y, a, b, 0, 0, 7)
    return draw(p, ...args)
  }
  function hatch(p, x, y, w, h, gap = 5, col = '#19213b60', slope = -0.55) {
    c.save()
    c.clip(p)
    c.beginPath()
    for (let i = -Math.abs(slope * h); i < w + Math.abs(slope * h); i += gap * (0.63 + r() * 0.76)) {
      let t = r() * h * 0.25
      c.moveTo(x + i + slope * t, y + t)
      c.lineTo(x + i + h * slope + r() * 3, y + h)
      c.moveTo(x + i, y)
      c.lineTo(x + i + h * slope * 0.56 + r() * 2, y + h * 0.56)
    }
    c.strokeStyle = col
    c.lineWidth = 1.35
    c.stroke()
    c.restore()
  }
  return { draw, oval, hatch, r }
}
const sprites = new Map()
export function car(id, paint = cars[id].paint) {
  const key = id + '/' + paint
  if (sprites.has(key)) return sprites.get(key)
  const el = canvas(1200, 600),
    c = el.getContext('2d')
  const { draw, oval, hatch } = pen(c, id + 19)
  const sketch = sketches[id]
  const [x, y, end, height] = sketch.bounds
  const width = end - x
  c.translate(600, 300)
  c.scale(1160 / width, 289 / height)
  c.translate(-(end + x) / 2, -y)
  const paintColor = typeof paint === 'string' ? paint : paints[paint]
  const half = new Path2D(sketch.body)
  const shell = new Path2D(half)
  shell.addPath(half, new DOMMatrix([1, 0, 0, -1, 0, 2 * y]))
  const shade = c.createLinearGradient(0, y - height, 0, y + height)
  shade.addColorStop(0, '#fffeeb59')
  shade.addColorStop(0.45, '#fff0')
  shade.addColorStop(0.9, '#131c3421')
  shade.addColorStop(1, '#10192a60')
  draw(shell, paintColor, 2.2)
  draw(shell, shade, 0)
  hatch(shell, x, y - height, width, height * 2, 2.8, '#4b40351b', 0.15)
  for (const side of [1, -1]) {
    c.save()
    c.translate(0, y)
    c.scale(1, side)
    c.translate(0, -y)
    draw(sketch.seams, null, 1.28)
    const glass = draw(sketch.glass, '#bfc3c2', 2.6)
    hatch(glass, x, y - height, width, height, 2.2, '#26263060', 0.05)
    hatch(glass, x, y - height, width, height, 4.8, '#f9f6e982', -0.42)
    draw(sketch.details, null, 1.5)
    draw(sketch.lamps, '#e34a39', 1.3)
    if (id === 7) {
      draw('M570 946L583 914Q616 928 602 941Z', '#4d4c4b')
      for (let i = 0; i < 3; i++) oval(583 + i * 4, 899 - i * 3, 1.9, 3, '#fff9e7', 1)
    }
    if (id === 8) draw('M132 1140L174 1124L157 1138Z M467 1159L502 1176H470Z', '#555452', 1)
    if (id === 2) draw('M170 273L169 253L178 257L182 273', '#464344', 1)
    if (id === 4) draw('M884 655Q916 658 916 711H901L893 677L821 660L821 650Z', '#545354', 1)
    const [mx, my] = sketch.mirror
    c.translate(mx, my)
    draw('M-2 1L9 -16Q18 -26 16 -13L8 4Z', paintColor, 1.7)
    draw('M2 1L13 -15', null, 1, '#faf7eaad')
    c.restore()
  }
  oval(x + 9, y, id === 1 ? 5 : 2, id === 1 ? 10 : 5, id === 1 ? '#34577d' : ink, 1)
  // Limit backing stores on Safari, including after many paint previews.
  if (sprites.size >= 12) {
    let oldest = sprites.keys().next().value
    sprites.get(oldest).width = 0
    sprites.delete(oldest)
  }
  sprites.set(key, el)
  return el
}

export function stand(el) {
  el.width = 1600
  el.height = 1400
  let c = el.getContext('2d')
  c.scale(2, 2)
  const { draw: d, oval: o, hatch: h, r } = pen(c)
  c.save()
  c.translate(400, 350)
  c.scale(0.91, 0.91)
  // Concentric pencil rings, four join lines and three inset lamps.
  const shade = c.createRadialGradient(-10, 0, 20, 0, 0, 336)
  shade.addColorStop(0, '#e3ddd2')
  shade.addColorStop(0.66, '#aba49b')
  shade.addColorStop(0.83, '#4e4948')
  shade.addColorStop(0.94, '#191919')
  shade.addColorStop(1, '#08080800')
  o(0, 0, 336, 336, shade, 0)
  for (const radius of [286, 280, 244, 238]) o(0, 0, radius, radius, null, 2)
  for (let i = 0; i < 510; i++) {
    const a = r() * 6.28,
      radius = r() * 319,
      path = new Path2D()
    path.ellipse(r() * 10 - 5, r() * 10 - 5, radius, radius * (0.96 + r() * 0.08), 0, a, a + r() * 3)
    d(path, null, 0.5 + 1.6 * r(), '#30272024')
  }
  for (const angle of [0.65, 2.32, 3.97, 5.42]) {
    c.save()
    c.rotate(angle)
    d('M238 0L305 2', null, 2)
    c.restore()
  }
  for (const angle of [0.24, 2.18, 3.52]) {
    c.save()
    c.rotate(angle)
    h(d('M-15 -217Q0 -250 15 -217L16 -200H-16Z', '#4d4948', 2), -17, -237, 35, 37, 3)
    d('M-11 -210Q0 -237 11 -210Z', '#fff3c4', 1)
    c.restore()
  }
  c.restore()
}
export function box(t) {
  const el = canvas(700, 480),
    c = el.getContext('2d')
  c.scale(2, 2)
  const { draw: d, oval: o } = pen(c)
  const col = ['#db8346', '#b2c4d7', '#ffca35', '#cbcaca', '#bbb'][t]
  o(178, 193, 159, 18, '#24273716', 0)
  c.translate(31, 28)
  d('M0 34L167 1L291 26L130 65Z', col, 2)
  d('M0 34L167 1L291 26L130 65Z', '#ffffff45', 0)
  d('M130 65L291 26L291 141L130 179Z', col, 2)
  d('M130 65L291 26L291 141L130 179Z', '#32203135', 1)
  for (let i = 0; i < 11; i++) {
    c.save()
    c.translate(138 + i * 13.8, 68 - i * 3.3)
    d('M0 102V0L7 -2V100Z', '#321c122c', 1.4)
    d('M7 98V0', null, 1, 'white')
    c.restore()
  }
  c.save()
  c.transform(1, -0.24, 0, 1, 156, 107)
  d('M0 0H107V37H0Z', '#fffcee', 2)
  c.fillStyle = ink
  c.font = 'bold 26px sans-serif'
  c.fillText('PGR', 29, 28)
  d('M7 28L14 9H26L19 28Z', '#2c56a5', 1)
  c.restore()
  c.transform(1, 0.235, 0, 1, 0, 34)
  d('M0 0H130V114H0Z', col, 2)
  for (let x of [7, 68]) {
    c.save()
    c.translate(x, 7)
    d('M0 0H56V100H0Z', null, 2)
    for (let j = 0; j < 5; j++) d(`M5 ${6 + 19 * j}h46v10H5Z`, '#4f251d33', 1)
    d('M29 -3v106', null, 7)
    d('M29 -3v106', null, 3, '#fffce8')
    d('M23 62h26v6H23Z', '#ece7cf', 1.5)
    c.restore()
  }
  return el.toDataURL()
}
