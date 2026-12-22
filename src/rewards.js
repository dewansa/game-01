// One award per maneuver. Use simulated time so frame rate and pauses do not matter.
export function freeDriveRewards(award) {
  let clean = 0,
    drift = 0,
    fast = false,
    close = null
  return (p, traffic, dt, inZone) => {
    if (p.hit || inZone || p.offRoad || p.back) {
      clean = drift = 0
      close = null
      return
    }
    if (p.speed > 7) clean += p.speed * dt
    if (clean >= 250) {
      clean -= 250
      award('Clean driving', 125)
    }
    if (p.speed > 7 && p.slip > 0.17 && p.slip < 1.35) {
      drift += dt
      if (drift >= 0.55 && drift - dt < 0.55) award('Drift', 85)
    } else drift = 0
    if (p.speed < 21) fast = false
    if (!fast && p.speed >= 30) {
      fast = true
      award('Top speed', 100)
    }
    // Wait for the pass to finish. An impact cancels the pending award.
    const gap = (q) => Math.hypot(q.x - p.x, q.y - p.y)
    if (close !== null) {
      if (gap(traffic[close]) > 7) {
        award('Close call', 110)
        close = null
      }
    } else if (p.speed > 12) {
      const i = traffic.findIndex((q) => gap(q) < 4.2)
      if (i >= 0) close = i
    }
  }
}

export function dailyOffer(bronze, silver, day = new Date()) {
  const date = day.toISOString().slice(0, 10)
  const bronzeChance = !bronze.length ? 0 : silver.length ? 80 : 100
  return { date, bronzeChance, complete: !bronze.length && !silver.length }
}
