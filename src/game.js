import { stats } from './cars.js'
import { engine, note, chime } from './audio.js'
import { makeWorld, level, map, courses, wrap, clamp } from './world.js'
import { drive, vehicle, shift, trafficAt } from './physics.js'
import { drawGame, resize, resetCamera } from './render.js'

export const distance = (p, q) => Math.hypot(p.x - q.x, p.y - q.y)
export function session(state, save, onResult) {
  let dt = 1 / 120,
    acc = 0,
    last = 0,
    quality
  const g = {
    time: 0,
    marks: [],
    smoke: [],
    traffic: [],
    race: null,
    flash: 0,
    k: {},
    spawn: level.start,
    odometer: 0,
  }
  function flash(message, duration = 1.25) {
    g.message = message
    g.flash = duration
  }
  function setup() {
    if (!map || quality !== state.quality) {
      quality = state.quality
      makeWorld(quality)
    }
    resize(quality)
  }
  function place(pos) {
    g.spawn = pos
    g.p = vehicle(pos, stats(state.id, state.garage[state.id].levels))
    g.race = null
    g.near = null
    g.traffic = trafficAt(g.time)
    g.marks = []
    g.smoke = []
    g.flash = 0
    g.k = {}
    g.clean = g.slide = g.bonusDelay = 0
    g.fast = false
    g.passes = new Set()
    resetCamera()
  }
  function begin(e) {
    const drift = e.kind === 'Drift',
      ai = e.kind === 'Race',
      a = e.at(0, ai ? -2.4 : 0)
    place([a.x, a.y, a.a])
    const gates = []
    const count = Math.ceil(e.length / 27)
    for (let i = 1; i <= count; i++)
      gates.push({ ...e.at((i * e.length) / count), s: (i * e.length) / count })
    g.race = {
      e,
      gates,
      index: 0,
      elapsed: -3,
      progress: 0,
      score: 0,
      combo: 1,
      delay: 0,
      drift,
      ai: ai ? e.at(0, 2) : null,
      rival: 0,
    }
    g.traffic = ai ? trafficAt(0, true) : []
    if (ai) {
      // Weight tight sections more heavily to meet the author's approximate finish time.
      let weighted = e.length
      for (let i = 0; i < e.length; i++) weighted += 1.18 * Math.abs(wrap(e.at(i + 11).a - e.at(i).a))
      g.race.pace = weighted / Math.max(1, e.target - 1.4)
    }
    if (e.kind === 'Time attack') {
      g.race.recording = { id: state.id, paint: state.garage[state.id].paint, frames: [] }
      g.race.ghost = state.ghosts?.[e.name]
    }
    flash('3', 0.93)
    note(440, 0.17)
  }
  function finish(won) {
    let r = g.race,
      e = r.e,
      score = r.drift ? Math.floor(r.score) : +r.elapsed.toFixed(2)
    let old = state.bests[e.name],
      record = won && (!old || (r.drift ? old < score : old > score))
    let reward = won
      ? [6400, 9900, 14800][e.diff] + (!old ? 3200 : record ? 1500 : 0)
      : Math.floor(1800 * Math.min(1, r.drift ? r.score / e.target : r.progress / e.length))
    state.cr += reward
    if (record) {
      state.bests[e.name] = score
      if (r.recording) {
        state.ghosts ??= {}
        state.ghosts[e.name] = r.recording
      }
    }
    save()
    engine(null)
    if (won) chime(true)
    else note(290, 0.7, 0, 85)
    g.p.vx = g.p.vy = g.p.speed = 0
    g.ended = true
    onResult({ e, score, reward, won, record, old })
  }
  function drivingAwards(p) {
    g.bonusDelay -= dt
    if (p.hit || !p.road || p.back) {
      g.clean = g.slide = 0
      g.passes.clear()
      return
    }
    function award(title, amount) {
      state.cr += amount
      flash(title + '  +' + amount + ' CR')
      g.bonusDelay = 1.5
      save()
    }
    g.clean += p.speed * dt
    g.slide = p.speed > 7 && p.slip > 0.18 && p.slip < 1.35 ? g.slide + dt : 0
    if (p.speed < 22) g.fast = false
    for (const v of g.traffic) {
      const d = distance(p, v)
      if (p.speed > 12 && d < 5.2) g.passes.add(v.key)
      if (d > 7 && g.passes.delete(v.key) && g.bonusDelay <= 0) award('Close call', 100)
    }
    if (g.bonusDelay > 0) return
    if (!g.fast && p.speed >= 30) {
      g.fast = true
      award('Top speed', 150)
    } else if (g.slide > 0.45) {
      g.slide = 0
      award('Drift', 75)
    } else if (g.clean >= 200) {
      g.clean -= 200
      award('Clean driving', 125)
    }
  }
  function step() {
    const { p, k, race: r } = g
    g.flash -= dt
    g.time += dt
    if (r && r.elapsed < 0) {
      const last = Math.ceil(-r.elapsed)
      r.elapsed += dt
      if (Math.ceil(-r.elapsed) !== last) {
        flash(last === 1 ? 'GO!' : String(last - 1), 0.82)
        note(last === 1 ? 890 : 440, 0.29)
      }
      return
    }
    const gear = p.gear,
      hit = p.hit
    if ((!r || r.ai) && Math.floor(g.time * 40) !== Math.floor((g.time - dt) * 40))
      g.traffic = r ? trafficAt(r.elapsed, true) : trafficAt(g.time)
    drive(p, k, dt, g.traffic, state.manual)
    if (gear !== p.gear) note(100, 0.13, 0, 40)
    if (p.hit > hit) note(132, 0.28, 0, 31, 'sawtooth', 0.23)
    if (p.skid > 0.14 && g.time - (g.markTime || 0) > 0.027) {
      g.marks.push([p.x, p.y, p.a, g.time])
      g.markTime = g.time
      if (quality && p.skid > 0.4)
        g.smoke.push([p.x - Math.cos(p.a) * 1.6, p.y - Math.sin(p.a) * 1.6, g.time])
    }
    while (g.marks.length && (g.marks.length > 155 || g.marks[0][3] < g.time - 9)) g.marks.shift()
    while (g.smoke.length && g.smoke[0][2] < g.time - 1) g.smoke.shift()
    if (!r) {
      drivingAwards(p)
      g.odometer += p.speed * dt
      if (g.odometer >= 500) {
        g.odometer -= 500
        state.cr += 750
        flash('500 m  +750 CR')
        save()
        chime()
      }
      g.near = courses.find((e) => distance(p, e.samples[0]) < 10 && p.speed < 12)
      level.secrets.forEach(([x, y], i) => {
        if (!state.found.includes(i) && distance(p, { x, y }) < 3.25) {
          state.found.push(i)
          state.cr += 2500
          flash('Road expansion ' + state.found.length + '/' + level.secrets.length + '  +2,500 CR')
          chime()
          save()
        }
      })
      return
    }
    r.elapsed += dt
    let { e } = r,
      next = r.gates[r.index]
    // Store compact 10 Hz samples, independent of render frame rate.
    if (r.recording && r.recording.frames.length <= r.elapsed * 10) {
      r.recording.frames.push([Math.round(p.x * 100), Math.round(p.y * 100), Math.round(p.a * 1000)])
    }
    if (r.ghost) {
      let t = r.elapsed * 10,
        i = Math.floor(t),
        f = t - i,
        a = r.ghost.frames[i],
        b = r.ghost.frames[i + 1]
      r.shadow = b
        ? {
            x: (a[0] + (b[0] - a[0]) * f) / 100,
            y: (a[1] + (b[1] - a[1]) * f) / 100,
            a: a[2] / 1000 + wrap((b[2] - a[2]) / 1000) * f,
          }
        : null
    }
    if (r.ai) {
      let bend = Math.abs(wrap(e.at(r.rival + 11).a - e.at(r.rival).a))
      r.rival += dt * Math.min(4 + r.elapsed * 4.4, r.pace / (1 + bend * 1.18))
      r.ai = e.at(r.rival, 1.95)
    }
    if (next) {
      let l = distance(p, next)
      // Estimate a safe entry speed using the next 55 m of road curvature.
      r.slow = false
      let along = next.s - l
      r.position = along >= r.rival ? 1 : 2
      if (!r.drift && p.speed > 13) {
        for (let m = 3; m < 56; m += 4) {
          const curvature = Math.abs(wrap(e.at(along + m + 6).a - e.at(along + m).a)) / 6
          if (
            curvature > 0.011 &&
            p.speed ** 2 > (9 * p.spec.grip) / curvature + Math.max(0, m - 5) * 15
          ) {
            r.slow = true
            break
          }
        }
      }
      if (l < (r.index === r.gates.length - 1 ? 6 : 11)) {
        r.progress = next.s
        r.index++
        if (r.index % 3 === 0) note(720, 0.11, 0, 980, 'sine', 0.095)
        if (r.index >= r.gates.length && !r.drift)
          return finish(r.ai ? r.rival < e.length : r.elapsed < e.target)
      }
    }
    if (r.drift) {
      let inZone = e.length
        ? distance(p, e.at(r.progress)) < 41
        : distance(p, e.samples[0]) < (e.diff ? 33 : 24)
      r.outside = !inZone
      if (inZone && p.speed > 5 && p.slip > 0.17 && p.slip < 1.35 && !p.hit) {
        r.delay = 1.35
        r.combo = Math.min(4, r.combo + dt * 0.35)
        r.score += dt * 20 * p.speed * Math.min(0.85, p.slip) * r.combo
      } else {
        r.delay -= dt
        if (r.delay < 0 || p.hit) r.combo = 1
      }
      const complete = r.index === r.gates.length
      if ((e.length && complete && r.score >= e.target) || r.elapsed >= e.time)
        return finish(complete && r.score >= e.target)
    } else if (r.ai ? r.rival >= e.length : r.elapsed >= e.target) return finish(false)
  }
  function tick(now, touch) {
    let elapsed = last ? clamp((now - last) * 0.001, 0, 0.1) : 0
    last = now
    acc += elapsed
    while (acc >= dt && !g.ended) {
      step()
      acc -= dt
    }
    if (g.ended) return
    drawGame(g, state, elapsed, touch)
    engine(g.p, g.k.gas, g.traffic)
  }
  function stop() {
    last = 0
    acc = 0
    g.k = {}
    engine(null)
  }
  return Object.assign(g, {
    setup,
    place,
    begin,
    tick,
    step,
    stop,
    flash,
    shift: (d) => {
      if (state.manual) shift(g.p, d)
    },
  })
}
