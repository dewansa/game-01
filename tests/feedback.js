import { dailyOffer, freeDriveRewards } from '../src/rewards.js'
import { level, roads, roadAt } from '../src/world.js'
import { cars } from '../src/cars.js'
import { session } from '../src/game.js'

function check(ok, message) {
  if (!ok) throw Error(message)
}

// Uses the same in-memory world as the driving tests. Never reads the garage.
export function checkFeedback() {
  check(dailyOffer([0], [3]).bronzeChance === 80, 'Daily odds changed')
  check(dailyOffer([], [3]).bronzeChance === 0, 'Bronze already collected')
  check(dailyOffer([0], []).bronzeChance === 100, 'Silver already collected')
  check(dailyOffer([], []).complete, 'Daily collection should be complete')
  check(cars.map((c) => c.paint).join() === '7,8,0,2,9,1,2,10,11', 'Factory paint changed')
  check(new Set(level.roadNames).size === roads.length, 'Give every road a unique discovery key')
  for (const [i, road] of roads.entries()) {
    const name = level.roadNames[i]
    let run = 0
    check(
      road.samples.some(({ x, y }) => {
        run = roadAt(x, y) === name ? run + 1 : 0
        return run > 6
      }),
      'Cannot discover ' + name,
    )
  }
  const state = { id: 0, cr: 0, garage: { 0: {} } }
  const g = session(
    state,
    () => {},
    () => {},
  )
  for (let attempt = 0; attempt < 2; attempt++) {
    g.place(level.start)
    for (let j = 0; j < 10; j++) g.step()
    check(state.cr === attempt * 500, 'Spawn should not pay')
    g.k.gas = true
    for (let j = 0; j < 220; j++) g.step()
    check(state.cr === 500 && state.discovered.length === 1, 'Pay once per new road')
  }
  const results = []
  const rewards = freeDriveRewards((label) => results.push(label))
  const player = { x: 0, y: 0, speed: 32, slip: 0.3 }
  const npc = { x: 3, y: 0 }
  rewards(player, [npc], 0.1, true)
  check(!results.length, 'Do not pay skills in event zones')
  rewards(player, [npc], 0.1, false)
  player.hit = 0.3
  rewards(player, [npc], 0.1, false)
  player.hit = 0
  npc.x = 20
  for (let i = 0; i < 85; i++) rewards(player, [npc], 0.1, false)
  check(results.join() === 'Top speed,Drift,Clean driving', 'Unexpected skill awards')
  npc.x = 3
  rewards(player, [npc], 0.1, false)
  npc.x = 9
  rewards(player, [npc], 0.1, false)
  check(results.at(-1) === 'Close call', 'Missing close call')
}
