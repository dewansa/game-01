// Browser simulation for the actual 120 Hz physics and scoring code.
// A simple look-ahead controller only uses the same digital inputs as a player.
export async function run() {
  const { courses, makeWorld, clamp, wrap } = await import('../src/world.js')
  const { session } = await import('../src/game.js')
  const state = { id: 0, bests: {}, garage: { 0: { paint: 0, levels: [0, 0, 0, 0] } }, cr: 0 }
  let result,
    seenGhost = false
  makeWorld(true)
  let g = session(
    state,
    () => {},
    (r) => (result = r),
  )
  function lap(e) {
    result = null
    g.ended = false
    g.begin(e)
    let s = 0
    for (let i = 0; i < 140 * 120 && !result; i++) {
      let p = g.p,
        r = g.race
      if (i % 4 === 0) {
        let best = Infinity,
          nearest = s
        for (let q = s; q < s + 5; q += 0.2) {
          const point = e.at(q),
            d = Math.hypot(p.x - point.x, p.y - point.y)
          if (d < best) {
            best = d
            nearest = q
          }
        }
        s = nearest
        let goal = e.at(s + clamp(p.speed * 0.67, 5, 15)),
          steer = wrap(Math.atan2(goal.y - p.y, goal.x - p.x) - p.a)
        let target = e.time ? 23 : 28
        for (let j = 0; j < 49; j += 4) {
          let k = Math.abs(wrap(e.at(s + j + 6).a - e.at(s + j).a)) / 6
          target = Math.min(target, Math.sqrt(8 / (0.001 + k) + Math.max(j - 6, 0) * 14))
        }
        g.k = {
          right: steer > 0.052,
          left: steer < -0.052,
          gas: p.speed < target,
          brake: p.speed > target + 1,
        }
        // Brief handbrake pulses on corner approach, countersteer with the path.
        if (e.time && e.length && p.speed > 8 && r.elapsed % 1.6 < 0.45 && r.index < r.gates.length) {
          g.k.hand = true
          const turn = wrap(e.at(s + 21).a - p.a)
          if (Math.abs(turn) > 0.04) {
            g.k.left = turn < 0
            g.k.right = !g.k.left
          }
        }
        if (e.time && r.index === r.gates.length)
          g.k = { gas: true, left: true, hand: r.elapsed % 2 < 0.4 }
      }
      g.step()
      if (r.shadow) seenGhost = true
    }
    return [e.name, result?.won, result?.score, g.race.index, g.race.gates.length]
  }
  let runs = courses.map(lap)
  const before = state.cr
  runs.push(lap(courses[0]))
  if (!g.race.ghost || !seenGhost || state.cr === before) throw Error('Replay or rewards missing')
  const { checkFeedback } = await import('./feedback.js')
  checkFeedback(g, state)
  return runs
}
