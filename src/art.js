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
  let key = id + '/' + paint
  if (sprites.has(key)) return sprites.get(key)
  const el = canvas(1200, 600),
    c = el.getContext('2d')
  c.scale(2, 2)
  c.translate(0, 10)
  const { draw: d, oval: o, hatch: h, r } = pen(c, id + 19)
  const body = typeof paint === 'string' ? paint : paints[paint],
    red = '#ee382e',
    dark = '#212735',
    hatchback = id === 0 || id === 2,
    mid = id >= 6,
    wing = id === 2 || id === 7
  const [front, rear, screen, , roof, tail] = [
    [66, 539, 157, 509, 247, 482],
    [94, 526, 181, 522, 269, 410],
    [88, 529, 149, 544, 259, 451],
    [66, 550, 211, 508, 303, 397],
    [74, 538, 213, 536, 304, 428],
    [97, 508, 216, 543, 291, 422],
    [105, 497, 149, 536, 266, 393],
    [91, 498, 139, 514, 261, 371],
    [113, 496, 135, 548, 247, 355],
  ][id]
  function both(f) {
    c.save()
    f()
    c.translate(0, 280)
    c.scale(1, -1)
    f()
    c.restore()
  }
  function grad(y, stops) {
    let g = c.createLinearGradient(0, y, 0, 280 - y)
    stops.forEach(([t, col]) => g.addColorStop(t, col))
    return g
  }
  const shade = grad(21, [
    [0, '#152c4e81'],
    [0.11, '#25324c27'],
    [0.28, '#fff0'],
    [0.78, '#fff0'],
    [0.89, '#62769732'],
    [0.96, '#29375477'],
    [1, '#1b213785'],
  ])
  function glass(path, x, y, w, H) {
    let p = d(
      path,
      grad(46, [
        [0, '#253445'],
        [0.26, '#58738c'],
        [0.38, '#7794a9'],
        [0.72, '#455874'],
        [1, '#1d2d48'],
      ]),
      5,
    )
    c.save()
    c.clip(p)
    for (let [i, l] of [
      [0.24, 0.19],
      [0.47, 0.05],
      [0.8, 0.09],
    ]) {
      let a = x + i * w,
        b = a + w * l
      d('M' + a + ' ' + y + 'H' + b + 'l-74 ' + H + 'h-' + w * l + 'Z', '#d8f3ff53', 0)
    }
    c.restore()
    h(p, x, y, w, H, 3, '#12182d44', -0.36)
  }
  both(() => {
    d('M65 43L73 22H153L157 40M441 40L448 22H523L534 47', dark, 4)
  })
  let outline =
    'M11 140 Q10 80 ' +
    (front - 46) +
    ' 50 Q' +
    (front - 33) +
    ' 25 ' +
    front +
    ' 23 Q149 17 208 29 L387 30 Q464 17 ' +
    rear +
    ' 24 Q580 30 585 74 Q593 140 585 206 Q580 250 ' +
    rear +
    ' 256 Q451 263 387 250 L208 251 Q149 263 ' +
    front +
    ' 257 Q' +
    (front - 33) +
    ' 255 ' +
    (front - 46) +
    ' 230 Q10 200 11 140Z'
  if (id === 3 || id === 0)
    outline =
      'M14 140Q14 45 49 33Q84 19 181 27L467 26 Q555 17 577 50Q599 140 577 230 Q555 263 467 254 L181 253Q84 261 49 247Q14 235 14 140Z'
  c.save()
  c.translate(2, 6)
  d(outline, dark, 5)
  c.restore()
  const shell = d(outline, body, 4)
  d(shell, shade, 0)
  h(shell, 0, 15, 600, 248, 4, '#29355917')
  h(shell, 0, 202, 600, 58, 3, '#1e294f4d')
  both(() => {
    d('M60 38Q114 26 166 34L209 37H400Q500 20 547 37', null, 1.6)
    d('M79 30Q124 25 183 34L367 35L470 27', null, 2.2, '#fffefa')
    d('M156 29L176 34L419 34L443 26L419 25L178 25Z', dark, 1)
    d('M181 27L421 26', null, 2, id === 2 || id === 4 ? red : '#b2bbc3')
    d('M38 62 Q20 87 22 140L14 140Q9 91 38 62', dark)
    d('M14 139 Q11 79 50 48', null, 3, id === 2 || id === 4 ? red : ink)
    d('M27 92 Q36 49 81 40 L111 41 Q51 54 41 101L28 106Z', dark)
    d('M31 92 Q42 48 91 44 Q47 62 41 91Z', '#d6e6ec', 1.4)
    for (let i = 0; i < 4; i++) o(39 + i * 5, 84 - i * 8, 3, 3, '#fffef6', 1)
    d('M48 65L66 49', null, 2.5, 'white')
    d('M559 41 Q582 55 581 109L567 90L549 64L511 48Z', dark)
    d('M567 52 Q577 61 577 99L570 87L559 64L526 48Z', red, 1)
    d('M569 57L574 81', null, 2, '#ffb28a')
    d('M581 92 Q585 126 583 140 M574 95L574 140', null, 1.5)
    d(
      `M44 104 Q66 55 ${front + 12} 53 L${screen + 41} 52 Q${screen} 78 ${screen} 140 M37 139L37 110Q38 101 45 97`,
      null,
      2,
    )
    d(`M65 88Q84 65 ${screen + 14} 62L${screen + 5} 76 Q100 73 65 88`, '#7d8fa344', 0.8)
    d(`M78 80Q121 65 ${screen + 11} 65`, null, 2, '#ffffffb8')
    if (mid) {
      d('M69 108Q91 80 143 93L118 105Z', dark, 1)
      h(d('M74 108Q91 86 128 95L90 103Z', '#637184', 1), 70, 87, 70, 25, 4)
    }
    if (id === 3) d('M53 99L222 91M40 127L215 124', null, 1.5)
  })
  if (id === 2 || id === 7) {
    d('M91 140L102 118L134 116Q125 140 134 164L102 162Z', '#a6b0ba', 2)
    h(d('M105 140L110 122L129 120Q124 140 129 160L110 158Z', dark), 100, 117, 33, 47, 4, '#fff7')
  }
  o(
    24,
    140,
    id === 2 ? 6 : 5,
    id === 2 ? 11 : 8,
    id === 2 ? red : [0, 1, 3, 7].includes(id) ? '#2255b3' : id === 6 ? '#ffcf39' : dark,
    1.2,
  )
  if (id !== 2) d('M23 136Q27 140 23 144', null, 1.4, '#efede5')
  else d('M21 135L27 135M21 145L27 145M24 135V145', null, 1.2, 'white')
  const F = screen,
    B = tail,
    R = roof
  glass(
    `M${R + 9} 66 Q${R - 8} 140 ${R + 9} 214 L${F + 38} 227 Q${F - 26} 199 ${F + 7} 86 Q${F + 13} 66 ${F + 38} 53Z`,
    F,
    51,
    R - F + 10,
    180,
  )
  d(
    `M${F + 30} 59 Q${F - 11} 109 ${F + 25} 212 M${F + 12} 158L${F + 22} 203 M${F + 20} 85L${F + 9} 142`,
    null,
    2.3,
  )
  d(`M${F + 37} 61Q${F - 9} 89 ${F + 26} 212`, null, 2, '#fffa')
  glass(
    `M${B} 72 Q${B + 25} 140 ${B} 208 L${rear} 202 Q${rear + 27} 140 ${rear} 78Z`,
    B,
    62,
    rear - B + 28,
    156,
  )
  if (mid) {
    d(`M${B + 2} 84L${rear - 7} 106L${rear + 31} 140 L${rear - 7} 174L${B + 2} 196Z`, '#2533469c', 2)
    for (let i = 0; i < 7; i++) d(`M${B + 19 + i * 9} ${101 + i * 3}v${78 - i * 6}`, null, 3, '#abb8c6')
  }
  if (id === 3) {
    both(() => {
      d('M540 59L568 65L578 105H560Z', dark)
      for (let j = 0; j < 3; j++) d(`M${552 + j * 4} ${66 + j * 13}l14 4`, null, 5, red)
      d('M135 93L186 103V110L129 98Z', '#9ea1ac', 1)
    })
  }
  if (id === 5) both(() => d('M320 66L402 62L435 78L364 72Z', '#8b94a02e', 1))
  if (id === 7)
    both(() => {
      d('M276 60L408 29L486 43L377 71Z', dark)
      d('M260 60L411 28L436 35L332 62Z', body)
      d('M368 57L419 43', null, 2, '#939eac')
      d('M36 60L57 42L117 45L60 69Z', body)
      for (let i = 0; i < 3; i++) o(58 + i * 12, 54, 4, 4, '#bec7cf', 1)
    })
  if (id === 8 || id === 4) glass(`M${R} 63L${B} 72L${B} 208L${R} 217Z`, R, 56, B - R, 167)
  both(() => {
    let end = hatchback ? B + 18 : mid ? B + 46 : B + 82
    let window = d(`M${F + 12} 44Q${F + 32} 36 ${R} 37L${end} 38L${B} 61L${R} 60Z`, dark, 2.4)
    d(
      `M${F + 33} 44Q${R - 30} 38 ${R + 36} 41L${R + 39} 54H${R}Z M${R + 47} 41L${end - 19} 42L${B - 4} 54L${R + 51} 54Z`,
      '#788e9e',
      1,
    )
    h(window, F, 36, 280, 25, 3)
    d(`M${R} 65 Q${B} 64 ${B + 8} 71 M${R + 41} 59L${R + 36} 27 M${F + 8} 46L${F - 2} 32`, null, 1.6)
    o(R + 18, 32, 10, 2.8, body, 1.2)
    if (hatchback) o(B - 19, 32, 10, 2, body, 1)
    if (mid) d(`M${B} 63Q450 25 507 40L${B + 9} 81Z`, dark, 2)
    c.save()
    c.translate(F + 47, 0)
    d('M0 44L-9 16Q-8 2 2 4L20 30L17 45Z', dark, 2.4)
    d('M1 39Q-8 18 -5 7Q7 6 15 36Z', body, 2)
    d('M-4 9L8 34', null, 2, '#8595a5')
    c.restore()
    if (wing) d('M494 49L561 30L569 55L503 83Z', '#d6d7d7', 2.6)
  })
  if (wing) {
    h(d('M535 45L557 39Q578 140 557 241L535 235Q549 140 535 45Z', body, 3), 525, 42, 56, 202, 4)
    d('M553 45Q572 140 553 235', null, 5)
  }
  if (id === 8)
    both(() => {
      d('M270 134L275 91Q310 71 348 87L338 112L307 112L301 134Z', '#39404c')
      d('M284 105L291 88L321 90L318 103Z', body)
      d('M380 76L490 105L543 140L498 140L411 109Z', body, 3)
    })
  if (id === 0) {
    d('M520 60Q548 140 520 220L546 224Q574 140 545 57Z', body, 2)
    d('M29 102L30 178', null, 2, red)
  }
  if (hatchback) o(410, 140, 10, 3, dark)
  for (let i = 0; i < 130; i++) {
    let x = 40 + r() * 524,
      y = 35 + r() * 206
    d(`M${x} ${y}l${r() * 17} -8`, null, 1, r() > 0.55 ? '#fff3' : '#18253527')
  }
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
  const blue = '#2855a4',
    yellow = '#ffca30'
  // checkered pennant
  c.save()
  c.translate(554, 100)
  c.rotate(0.28)
  d('M0 209V0', null, 6)
  o(0, 0, 4, 4, ink)
  function pt(i, j) {
    return [i * 21 + 3 * Math.sin(j + i * 0.6), j * 20 - 12 * Math.sin(i * 1.18) + 3]
  }
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 4; j++) {
      let path = 'M' + pt(i, j) + 'L' + pt(i + 1, j) + 'L' + pt(i + 1, j + 1) + 'L' + pt(i, j + 1) + 'Z'
      let p = d(path, (i + j) % 2 ? '#fffef3' : ink, 1.5)
      h(p, i * 21 - 6, j * 20 - 10, 35, 42, 3, '#65758567')
    }
  d('M15 -20Q31 -34 54 -28M99 107Q132 102 141 82', null, 2.3)
  c.restore()
  // pen stars, lines, highlights
  function star(x, y, s, col) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    d('M0 -19L5 -6L21 -6L9 4L12 18L0 10L-14 19L-9 3L-20 -7L-4 -6Z', col, 2.7)
    c.restore()
  }
  star(152, 158, 0.93, yellow)
  star(178, 118, 0.46, yellow)
  star(679, 495, 0.76, yellow)
  for (let [x, y, k] of [
    [95, 255, 8],
    [645, 204, 7],
    [712, 444, 7],
    [116, 562, 10],
    [227, 69, 6],
    [679, 530, 5],
  ])
    d(`M${x - k} ${y}h${k * 2}m-${k} -${k}v${k * 2}`, null, 2.7, blue)
  c.save()
  c.translate(400, 355)
  for (let i = 0; i < 40; i++) {
    let y = r() * 233 - 98,
      x = r() * 106 - 65
    d(`M${x - 301} ${y + 155}l${650 + x} -327`, null, r() * 4, r() < 0.3 ? '#5c89c9aa' : '#4a7ac54d')
  }
  h(o(7, 26, 293, 281, '#334b6540', 0), -300, -260, 610, 575, 3, '#1e2d4f51')
  h(o(0, 13, 286, 278, '#7c8794', 3), -300, -270, 610, 570, 4)
  o(0, 5, 286, 276, '#a7b3bf', 3)
  h(o(0, 0, 286, 275, '#e4e7e6', 3.5), -300, -278, 600, 555, 3, '#22375d40')
  o(0, 0, 276, 265, null, 1.7)
  o(0, 0, 259, 249, '#fbf8eb', 4)
  h(o(0, 0, 251, 241, '#c5cdd1', 2.7), -260, -248, 524, 498, 3.7, '#263a5247', -0.78)
  let grad = c.createRadialGradient(-56, -66, 5, 0, 0, 260)
  grad.addColorStop(0, '#f6f6ee')
  grad.addColorStop(0.77, '#e3e4df9c')
  grad.addColorStop(1, '#37415786')
  h(o(0, 0, 249, 240, grad, 1), -258, -242, 520, 491, 3, '#52637c29', 0.45)
  for (let i = 0; i < 61; i++) {
    let a = r() * 6.28,
      p = new Path2D(),
      l = 235 + r() * 60
    p.ellipse(0, 0, l, l * 0.96, 0.02, a, a + r() * 1.5)
    d(p, null, r() * 1.4, '#25293580')
  }
  c.scale(1, 0.96)
  for (let i = 0; i < 4; i++) {
    c.save()
    c.rotate(0.62)
    d('M0 259V286M-5 259V286M76 250L84 273', null, 2)
    for (let j = 0; j < 4; j++) {
      d('M13 259l8 22h8L21 259Z', ink, 1)
      c.rotate(-0.055)
    }
    c.restore()
    for (let j = 0; j < 4; j++) {
      c.rotate(Math.PI / 8)
      o(0, 268, 3, 3, ink, 1)
    }
    c.save()
    c.rotate(0.18)
    d('M-16 230L-11 211Q0 203 12 211L16 230Q0 236 -16 230Z', ink)
    d('M-10 227L-7 214H7L10 227Z', yellow, 1)
    d('M-6 217H6', null, 2, 'white')
    c.restore()
  }
  c.restore()
  d('M130 303L81 279M140 285L113 254M130 324L100 322M659 420L704 429M652 443L685 464', null, 4, blue)
}
export function box(t) {
  const el = canvas(700, 480),
    c = el.getContext('2d')
  c.scale(2, 2)
  const { draw: d, oval: o, hatch: h } = pen(c)
  const col = ['#db8346', '#b2c4d7', '#ffca35', '#cbcaca', '#bbb'][t]
  h(o(178, 193, 159, 18, '#24273726', 0), 10, 170, 324, 45, 3)
  c.translate(31, 28)
  h(d('M0 34L167 1L291 26L130 65Z', col, 3), 0, 0, 300, 75, 4)
  h(d('M130 65L291 26L291 141L130 179Z', col, 3), 124, 24, 177, 160, 4)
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
  c.font = '26px Marker'
  c.fillText('PGR', 29, 28)
  d('M7 28L14 9H26L19 28Z', '#2c56a5', 1)
  c.restore()
  c.transform(1, 0.235, 0, 1, 0, 34)
  h(d('M0 0H130V114H0Z', col, 3), 0, 0, 130, 117, 5, '#6741214c')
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
