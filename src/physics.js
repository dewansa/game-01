import { surface, wrap, clamp, trees, solids, lanes } from './world.js'

export function vehicle([x, y, a], spec) {
  return {
    x,
    y,
    a,
    spec,
    vx: 0,
    vy: 0,
    yaw: 0,
    steer: 0,
    gear: 1,
    rpm: 0.12,
    speed: 0,
    shift: 0,
    reverse: 0,
    hit: 0,
    slip: 0,
    skid: 0,
  }
}
export function shift(p, step) {
  if (p.shift > 0) return
  const gear = clamp(p.gear + step, 1, 6)
  if (gear !== p.gear) {
    p.gear = gear
    p.shift = p.spec.shift
  }
}
export function trafficAt(time, race = false) {
  const list = []
  lanes.forEach((path, i) => {
    const n = race ? 1 : ([11, 8, 4, 6][i] ?? 4)
    for (let j = 0; j < n; j++) {
      const speed = i === 2 ? 8 : 11
      let t = (time * speed + (path.length * (j + 0.46)) / n) % path.length
      list.push({
        ...path.at(t, 4.4),
        key: i + '/' + j,
        speed,
        id: (j + i) % 2 ? 3 : 0,
        paint: ['#fffdf4', '#966947', '#83888b', '#264571'][(i + j) % 4],
      })
    }
  })
  return list
}
// Velocities in world space. Resolve forces in the body frame at a fixed 120 Hz.
export function drive(p, k, dt, traffic = [], manual = false) {
  const s = p.spec,
    cos = Math.cos(p.a),
    sin = Math.sin(p.a)
  let u = p.vx * cos + p.vy * sin,
    v = p.vy * cos - p.vx * sin
  let speed = Math.abs(u)
  p.hit = Math.max(0, p.hit - dt)
  p.shift -= dt
  const ground = surface(p.x, p.y),
    grass = !ground,
    dirt = ground === 2
  let mu = s.grip * (grass ? 0.52 : dirt ? 0.72 : 1)
  const brake = k.brake && u > 0,
    gas = k.gas && !k.brake
  p.reverse = k.brake && u < 0.35 ? p.reverse + dt : 0
  if (k.brake && p.reverse > 0.28 && u > -10) u -= 3.9 * dt
  const ratio = [0, 0.231, 0.371, 0.523, 0.688, 0.851, 1.03]
  let rev = (speed * 3.6) / (s.vmax * ratio[p.gear])
  p.rpm += (clamp(rev, gas ? 0.28 : 0.125, 1) - p.rpm) * dt * 12
  if (!manual && p.shift <= 0) {
    if (rev > 0.94) shift(p, 1)
    else if (rev < 0.51) shift(p, -1)
  }
  const hb = k.hand && speed > 4
  let acc = 0
  if (gas && p.shift <= 0 && rev < 1.025) {
    const power = (s.power * 870) / s.mass
    acc = Math.min(power / Math.max(9, speed), (power / 14) * 1.58 ** (1 - p.gear)) * s.gearing
    acc = Math.min(acc, mu * (s.drive === 'RWD' ? 8 : 6.5)) * (1 - 0.26 * (1 - p.rpm))
    if (u < 0) acc = 10
  }
  const drag =
    0.16 + speed * speed * 0.00038 + (gas ? 0 : 0.58) + (grass ? speed * 0.21 : dirt ? speed * 0.027 : 0)
  let stop = (drag + (brake ? mu * s.brake : 0) + (k.hand ? 4.5 : 0)) * dt
  u -= Math.sign(u) * Math.min(speed, stop)
  u += acc * dt
  if (speed > s.vmax / 3.6 && gas) u -= dt * 4
  // Speed-sensitive rack, lateral acceleration limited by the tire friction circle.
  let turn = (k.right ? 1 : 0) - (k.left ? 1 : 0)
  const rack = dt * (turn ? 3 : 5) * s.steering
  p.steer += clamp(turn - p.steer, -rack, rack)
  let lock = 0.57 / (1 + (speed / 9.2) ** 1.68)
  let demand = (Math.tan(p.steer * lock) * u) / (s.length * 0.58)
  let grip = mu * 10.8 * (brake ? 0.83 : 1) * (hb ? 0.38 : 1)
  let capacity = grip / Math.max(speed, 1)
  let yaw = clamp(demand, -capacity, capacity)
  let angle = Math.atan2(v, Math.abs(u) + 0.6)
  const over = s.breakaway
  if (hb) yaw = clamp(demand * 2.15, -2.3, 2.3)
  else if (speed > 15) {
    yaw += clamp(demand - yaw, -0.65, 0.65) * over * (brake ? 1.24 : 0.49)
    if (Math.abs(angle) > 0.41) yaw -= angle * over * (gas ? 1.36 : 0.7)
  }
  p.yaw += (yaw - p.yaw) * dt * (hb ? 7 : 10) * s.steering
  p.a = wrap(p.a + p.yaw * dt)
  const lat = clamp(v * (hb ? 1.1 : 10), -grip, grip)
  v -= lat * dt
  p.vx = u * cos - v * sin
  p.vy = u * sin + v * cos
  p.x += p.vx * dt
  p.y += p.vy * dt
  p.slip = Math.abs(angle)
  p.skid = clamp((p.slip - 0.092) * 3.5 + (hb ? 0.75 : 0) + (brake && speed > 22 ? 0.27 : 0), 0, 1)
  p.speed = Math.hypot(p.vx, p.vy)
  p.brake = k.brake || k.hand
  p.back = u < -0.3
  p.gravel = dirt
  p.road = ground === 1 || dirt
  // two contact circles let the nose and tail glance off kerbs independently
  function push(dx, dy, r) {
    if (Math.abs(dx) > r || Math.abs(dy) > r) return
    let d = Math.hypot(dx, dy)
    if (d >= r || !d) return
    dx /= d
    dy /= d
    p.x += dx * (r - d)
    p.y += dy * (r - d)
    let impact = dx * p.vx + dy * p.vy
    if (impact < 0) {
      p.vx = (p.vx - 1.28 * dx * impact) * 0.91
      p.vy = (p.vy - 1.28 * dy * impact) * 0.91
      if (impact < -2) {
        p.hit = 0.35
        p.yaw *= 0.25
      }
    }
  }
  for (let off of [-1, 1]) {
    let x = p.x + cos * off * s.length * 0.265,
      y = p.y + sin * off * s.length * 0.265
    for (let i = 0; i < solids.length; i++) {
      const [a, b, w, h] = solids[i]
      push(x - clamp(x, a, a + w), y - clamp(y, b, b + h), 1)
    }
    for (let i = 0; i < trees.length; i++) {
      const t = trees[i]
      if (Math.abs(x - t[0]) < 5) push(x - t[0], y - t[1], 1 + t[2])
    }
    for (let q of traffic) {
      if (Math.abs(q.x - x) > 5 || Math.abs(q.y - y) > 5) continue
      let dx = x - q.x,
        dy = y - q.y,
        n = Math.cos(q.a),
        m = Math.sin(q.a),
        l = clamp(dx * n + dy * m, -1.24, 1.24)
      push(dx - n * l, dy - m * l, 2)
    }
  }
  if (surface(p.x, p.y) === 3) {
    p.x -= p.vx * dt
    p.y -= p.vy * dt
    p.vx *= -0.4
    p.vy *= -0.4
    p.hit = 0.35
  }
}
