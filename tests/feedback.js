// Called after the normal event runs with the same terrain and an isolated save.
import { cars } from '../src/cars.js'
import { level } from '../src/world.js'
import { sectors } from '../src/spin.js'
import { trafficAt } from '../src/physics.js'

export function checkFeedback(g, state) {
  function check(ok, message) {
    if (!ok) throw Error(message)
  }
  check(cars.map((c) => c.paint).join() === '7,8,0,2,9,1,2,10,11', 'Factory paint')
  const spins = sectors([0, 1, 3, 4, 5], true)
  check(Math.abs(spins[1].end - 0.8) < 1e-8, 'Daily Bronze share')
  check(Math.abs(spins.at(-1).end - 1) < 1e-8, 'Daily coverage')
  check(sectors([4], true)[0].end === 1, 'Last daily car')
  check(trafficAt(0, true).length * 5 < trafficAt(0).length, 'Race traffic reduction')

  state.found = []
  function reset() {
    g.place(level.start)
    g.time = 0
    state.cr = 0
    g.odometer = 0
    g.traffic = []
  }
  reset()
  g.p.vx = 32
  g.step()
  g.step()
  check(state.cr === 150, 'Top speed double payout or missing')
  reset()
  g.clean = 199.98
  g.odometer = 499.98
  g.p.vx = 10
  g.step()
  check(state.cr === 875, 'Clean driving and distance')
  reset()
  g.slide = 0.45
  g.p.vx = 12
  g.p.vy = 5
  g.step()
  check(state.cr === 75, 'Free drift')
  reset()
  g.p.vx = 16
  const npc = { key: 'test', x: g.p.x, y: g.p.y - 4, a: 0 }
  g.traffic.push(npc)
  g.step()
  check(state.cr === 0, 'Close call awarded too early')
  npc.x -= 9
  g.step()
  check(state.cr === 100, 'Close call')
  reset()
  for (const point of level.secrets) {
    g.place([...point, 0])
    g.step()
    g.step()
  }
  check(state.cr === level.secrets.length * 2500, 'Road expansion payouts')
}
