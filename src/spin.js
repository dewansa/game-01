import { cars } from './cars.js'
import { car, canvas } from './art.js'

// The pointer lands in the same weighted sectors the player sees.
export function sectors(ids, daily) {
  const both = daily && ids.some((i) => i < 3) && ids.some((i) => i >= 3)
  const weights = ids.map((i) => {
    if (!daily) return i % 3 === 2 ? 1 : 2
    const count = ids.filter((j) => i < 3 === j < 3).length
    return (both && i < 3 ? 4 : 1) / count
  })
  const total = weights.reduce((a, b) => a + b, 0)
  let edge = 0
  return ids.map((id, i) => {
    const start = edge
    edge += weights[i] / total
    return { id, start, end: edge }
  })
}

export function wheel(slices, pick) {
  const el = canvas(840)
  el.className = 'wheel'
  const c = el.getContext('2d')
  c.translate(420, 420)
  const tau = 2 * Math.PI
  for (const { id, start, end } of slices) {
    c.save()
    c.rotate((tau * (start + end)) / 2)
    const half = (end - start) * Math.PI
    c.beginPath()
    c.moveTo(0, 0)
    c.arc(0, 0, 400, -Math.PI / 2 - half, -Math.PI / 2 + half)
    c.closePath()
    c.fillStyle = [
      '#edb788',
      '#bd794a',
      '#ffdaae',
      '#c9d7ea',
      '#8ca3c3',
      '#edf3fc',
      '#ffc242',
      '#ffdf7d',
      '#ffb122',
    ][id]
    c.fill()
    c.strokeStyle = '#142339'
    c.lineWidth = 6
    c.stroke()
    const width = Math.min(235, (end - start) * 1250)
    c.drawImage(car(id), -width / 2, -260 - width / 4, width, width / 2)
    c.fillStyle = '#142339'
    c.textAlign = 'center'
    c.font = 'bold 26px system-ui'
    c.fillText(cars[id].name, 0, -338, width * 1.35)
    c.restore()
  }
  c.beginPath()
  c.arc(0, 0, 66, 0, tau)
  c.fillStyle = '#142339'
  c.fill()
  c.fillStyle = '#fff'
  c.font = 'italic bold 38px Block'
  c.textAlign = 'center'
  c.fillText('PGR', 0, 13)
  el.style.setProperty('--turn', 5 - (pick.start + pick.end) / 2 + 'turn')
  return el
}
