import { trailerFrame } from './trailer.js'
import { recording, startRecording, stopRecording } from './capture.js'
import { dailyOffer } from './rewards.js'
import { car, stand, box, canvas } from './art.js'
import { icon, orion, logo } from './ui.js'
import { cars, tiers, prices, paints, parts, grades, costs, stats } from './cars.js'
import { session } from './game.js'
import { map, courses, roads, level } from './world.js'
import { color, mapBox, drawGame } from './render.js'
import { audio, note, chime } from './audio.js'

// Menus, garage and local save
const app = document.querySelector('#app')
const state = {
  cr: 0,
  id: 2,
  garage: {},
  sound: true,
  manual: false,
  zoom: 1,
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  quality: true,
  bests: {},
  discovered: [],
}
try {
  Object.assign(state, JSON.parse(localStorage.getItem('orion-paper-v1')))
} catch {}
// Translate v1 best laps with their sections. Existing paint, credits and records stay intact.
if (!state.coastVersion) {
  for (const [name, ghost] of Object.entries(state.ghosts || {})) {
    for (const frame of ghost.frames) {
      if (name === 'Hairpin Hero') frame[0] -= 11500
      else frame[1] += 32000
    }
  }
  delete state.found
  state.coastVersion = 2
}
let normalSave
let screen = '',
  preview = state.id
const owned = (id) => state.garage[id]
const num = (n) => n.toLocaleString('en-US')
const btn = (a, label, cls = 'btn', extra = '') =>
  `<button class="${cls}" data-do="${a}" ${extra}>${label}</button>`
const ico = (a, i, label, cls = 'round') => btn(a, icon(i), cls, `aria-label="${label}" title="${label}"`)
const balance = () => `<div class="money"><b>CR</b>${num(state.cr)}</div>`
const header = (title, back = 'home') =>
  `<header>${title ? ico(back, 'back', 'Back') + '<strong>' + title + '</strong>' : orion}<div class="spacer"></div>${balance()}${ico('sound', state.sound ? 'sound' : 'mute', 'Toggle sound')}${title ? '' : ico('settings', 'gear', 'Settings')}</header>`
function sprite(id, paint = owned(id)?.paint ?? cars[id].paint) {
  let el = car(id, paint)
  return `<img class="auto" draggable="false" src="${(el.url ??= el.toDataURL())}" alt="${cars[id].fullName}">`
}
const base = canvas(1)
stand(base)
function display(name, html) {
  screen = name
  app.className = name
  app.innerHTML = html
}
function home() {
  display(
    'lobby',
    header() +
      `<div class="home">${logo}<div class="hero"></div>
 <nav class="menu">${btn('play', icon('play') + 'Play' + icon('next'), 'primary')}${btn('boxes', icon('crate') + 'Containers' + icon('right'), '')}${btn('garage', icon('car') + 'My cars' + icon('right'), '')}</nav>
 ${owned(state.id) ? '' : `<div class="gift"><svg viewBox="0 0 50 40"><path d="M48 5Q40 33 6 26L18 15M6 26L17 36" fill="none" stroke="currentColor" stroke-width="3"/></svg>Free!</div>`}
 <div class="caption"></div></div><footer>${btn('help', icon('help') + 'How to play', '')}</footer>`,
  )
  showCar()
}
function showCar() {
  let v = cars[preview],
    hero = app.querySelector('.hero')
  hero.innerHTML = sprite(preview)
  hero.prepend(base)
  const play = app.querySelector('.menu button')
  if (owned(state.id) && preview !== state.id) {
    play.dataset.do = owned(preview) ? 'pick' : 'inspect'
    play.innerHTML =
      icon(owned(preview) ? 'car' : 'crate') +
      (owned(preview) ? 'Select' : tiers[Math.floor(preview / 3)]) +
      icon('next')
  } else {
    play.dataset.do = 'play'
    play.innerHTML = icon('play') + 'Play' + icon('next')
  }
  app.querySelector('.caption').innerHTML =
    ico('prev', 'left', 'Previous car', '') +
    `<div><small>${v.year} ${v.make}</small>${v.name}</div>` +
    ico('next', 'right', 'Next car', '')
}
let timer,
  selected,
  category = 'Paint',
  back = 'home',
  mutedWarning = false,
  opened,
  launching = false
const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
const game = session(state, save, result)
function save() {
  if (normalSave) return
  try {
    localStorage.setItem('orion-paper-v1', JSON.stringify(state))
  } catch {
    if (!mutedWarning) {
      toast('Storage unavailable. Progress lasts this session.')
      mutedWarning = true
    }
  }
}
function toast(msg) {
  clearTimeout(timer)
  let t = document.querySelector('#toast')
  t.textContent = msg
  timer = setTimeout(() => (t.textContent = ''), 2350)
}
const action = (s, l) => btn(s, l + icon('next'), 'primary')
const price = (n) => (n ? num(n) + ' CR' : 'Free')
const tag = (n, cls = '') => `<span class="tag ${cls}">${n}</span>`
const sheet = (title, body, f = 'home') => display('page', header(title, f) + '<main>' + body + '</main>')
const paper = (title, body) => `<section class="sheet"><h1>${title}</h1>${body}</section>`
const row = (s, html) => `<div class="row"><span>${s}</span>${html}</div>`
const boxArts = []
const crate = (i) => `<img class="crate" alt="${tiers[i]} container" src="${(boxArts[i] ??= box(i))}">`
const pool = (i) => cars.map((_, id) => id).filter((id) => Math.floor(id / 3) === i && !owned(id))
function confetti() {
  const burst = document.createElement('div')
  burst.className = 'confetti'
  for (let i = 0; i < 46; i++) {
    const piece = document.createElement('i')
    piece.style.cssText =
      '--x:' +
      (Math.random() * 112 - 56) +
      'vw;--y:' +
      (-10 - Math.random() * 48) +
      'vh;--delay:' +
      Math.random() * 0.28 +
      's'
    burst.append(piece)
  }
  app.append(burst)
  setTimeout(() => burst.remove(), 2100)
}
function daily() {
  return dailyOffer(pool(0), pool(1))
}
function dailyButton() {
  const { date, bronzeChance, complete } = daily()
  const status = complete
    ? 'Collection complete'
    : state.daily === date
      ? 'Claimed today · resets 00:00 UTC'
      : bronzeChance + '% Bronze · ' + (100 - bronzeChance) + '% Silver'
  return btn(
    'daily',
    '<b>Daily wheelspin</b><small>' + status + '</small>',
    'daily',
    complete || state.daily === date ? 'disabled' : '',
  )
}
function dailySpin() {
  const { date, bronzeChance, complete } = daily()
  if (complete || state.daily === date) return boxes()
  selected = Math.random() * 100 < bronzeChance ? 0 : 1
  // Stop the pointer in the middle of the winning sector after four turns.
  const middle = (bronzeChance + selected * 100) * 1.8
  const wheel = `<div class="wheel" style="--stop:${bronzeChance}%;--angle:${1440 - middle}deg"><div></div></div>`
  state.daily = date
  buy(wheel)
}
function boxes() {
  const first = !owned(state.id)
  if (first) return offer(0)
  sheet(
    'Containers',
    `<section class="shop">${dailyButton()}<div class="cards">${tiers
      .slice(0, 3)
      .map((t, i) => {
        let n = pool(i).length
        return btn(
          'offer' + i,
          crate(i) +
            '<b>' +
            t +
            '</b>' +
            tag(n ? price(prices[i]) : 'Collected') +
            '<small>' +
            n +
            ' cars left</small>',
          'card',
          n ? '' : 'disabled',
        )
      })
      .join(
        '',
      )}</div><p>One random car per container. No duplicates.</p><div class="soon">${crate(3)}Platinum &amp; Drift &nbsp; / &nbsp; Coming soon</div></section>`,
  )
}
function offer(i) {
  selected = i
  let first = !owned(state.id),
    cost = first ? 0 : prices[i]
  sheet(
    first ? 'First delivery' : 'Containers',
    paper(
      first ? 'Your first ride!' : tiers[i] + ' container',
      `<div class="offer">${crate(i)}<div><h2>${first ? 'Free Bronze container' : 'Inside the container'}</h2>
 <p>One of these cars is yours</p>
 ${pool(i)
   .map((id) => row(cars[id].fullName, tag(cars[id].rarity, 't' + id)))
   .join('')}
 <div class="actions">${action('buy', cost ? 'Open · ' + price(cost) : 'Open free')}</div></div></div>`,
    ),
    first ? 'home' : 'boxes',
  )
}
function buy(wheel = '') {
  let first = !owned(state.id),
    cost = first || wheel ? 0 : prices[selected]
  if (state.cr < cost) return toast('You need ' + price(cost - state.cr) + ' more')
  const choices = pool(selected).flatMap((id) => (id % 3 === 2 ? [id] : [id, id]))
  if (!choices.length) return
  const id = choices[Math.floor(Math.random() * choices.length)]
  state.id = preview = id
  state.cr -= cost
  state.garage[id] = { paint: cars[id].paint, levels: [0, 0, 0, 0] }
  save()
  display('opening', wheel || `<div class="burst">${crate(selected)}</div>`)
  for (let i = 0; i < 8; i++) note(140 + i * 39, 0.13, 0.116 * i, 70)
  setTimeout(
    () => {
      const v = cars[id]
      chime(true)
      display(
        'opening',
        paper(
          wheel ? tiers[selected] + ' · Daily delivery' : 'New car!',
          `<div class="reveal">${sprite(id)}</div><h2>${v.year} ${v.make} ${v.name}</h2>${tag(v.rarity, 't' + id)}<div class="actions">${btn('garage', 'My cars')}${action('play', 'Drive')}</div>`,
        ),
      )
      confetti()
    },
    wheel ? 2650 : 1100,
  )
}
function spec(id) {
  let v = stats(id, owned(id)?.levels)
  return `<div class="spec"><b>${v.year} ${v.make}</b><h2>${v.name}</h2>${tag(v.rarity, 't' + id)}<p>${v.power} kW &nbsp; / &nbsp; ${num(v.mass)} kg &nbsp; / &nbsp; ${v.drive}</p></div>`
}
function garage() {
  if (!owned(state.id)) return offer(0)
  const id = state.id
  sheet(
    'My cars',
    `<div class="garage"><div class="current">${sprite(id)}${spec(id)}<div class="actions">${btn('tune', 'Tune')}${action('play', 'Drive')}</div></div>
 <div class="collection"><h2>Collection &nbsp; ${Object.keys(state.garage).length} / 9</h2><div class="grid">${cars.map((v, i) => btn('car' + i, sprite(i) + '<small>' + v.fullName + '</small>', (i === id ? 'chosen ' : '') + (owned(i) ? '' : 'locked'), owned(i) ? '' : `title="${tiers[Math.floor(i / 3)]} container"`)).join('')}</div></div></div>`,
  )
}
function tune() {
  const id = state.id,
    o = owned(id),
    part = parts.indexOf(category),
    installed = o.levels[part]
  sheet(
    'Tuning',
    `<div class="garage"><div class="current" id="preview">${sprite(id)}${spec(id)}</div><div class="collection"><nav class="tabs">${['Paint', ...parts].map((a, i) => btn('tab' + i, a, category === a ? 'active' : '')).join('')}</nav>
 ${
   part < 0
     ? `<p>Preview a color on your car</p><div class="swatches">${paints.map((c, i) => btn('swatch' + i, o.paint === i ? '✓' : '', selected === i ? 'chosen' : '', `style="background:${c};color:${i > 3 ? 'white' : 'black'}" aria-label="Paint ${i + 1}"`)).join('')}</div><div class="actions">${selected === o.paint ? tag('Current paint') : action('paint', selected === cars[id].paint ? 'Factory paint' : selected ? 'Repaint · 1,000 CR' : 'White')}</div>`
     : `<p>${['Higher power output', 'More cornering grip', 'Faster shifts and acceleration', 'Shorter stopping distance'][part]}</p>${grades.map((n, i) => row(n, i <= installed ? tag(i === installed ? 'Installed' : 'Included') : btn('upgrade' + i, price(costs[i]), 'btn'))).join('')}`
 }
 </div></div>`,
    'garage',
  )
  if (part === -1) app.querySelector('#preview img').src = car(id, selected).toDataURL()
}
function settings() {
  const option = (name, key, a, b) => row(name, btn('set-' + key, state[key] ? a : b, 'btn'))
  sheet(
    'Settings',
    paper(
      'Driver setup',
      option('Gearbox', 'manual', 'Manual', 'Automatic') +
        option('Graphics', 'quality', 'Fine pencil', 'Performance') +
        row('Camera distance', btn('zoom', ['Close', 'Normal', 'Far'][state.zoom], 'btn')) +
        option('Camera shake', 'motion', 'On', 'Off') +
        row('Developer settings', btn('developer', normalSave ? 'Enabled' : 'Open')) +
        row('Sound', btn('sound', state.sound ? 'On' : 'Off', 'btn')) +
        `<div class="actions">${action(back, 'Done')}</div>`,
    ),
    back,
  )
}
function developer() {
  const body = normalSave
    ? '<p>All cars are available for this session. Your regular save is untouched. Press R while driving to start or stop a clean recording.</p>' +
      '<div class="actions">' +
      btn('overview', 'Trailer map') +
      btn('exitDev', 'Leave developer mode') +
      action('garage', 'My cars') +
      '</div>'
    : '<p>Enter the developer code to unlock all cars and record footage.</p>' +
      '<input type="password" inputmode="numeric" maxlength="7" aria-label="Developer code" autocomplete="off">' +
      '<div class="actions">' +
      action('unlock', 'Unlock') +
      '</div>'
  sheet('Settings', paper('Developer settings', body), 'settings')
  app.querySelector('input')?.focus()
}
function unlock() {
  if (app.querySelector('input').value !== '1235369') return toast('Incorrect code')
  normalSave = structuredClone(state)
  cars.forEach((car, i) => {
    state.garage[i] ??= { paint: car.paint, levels: [0, 0, 0, 0] }
  })
  developer()
}
function help() {
  sheet(
    'How to play',
    paper(
      'Driver’s notes',
      `<div class="notes">
 <div><h2>Hit the road</h2><p>Open a free Bronze container. Win events to earn credits, tune your car and collect all nine.</p><p>Stop at a colored marker or pick an event on the map. Drive 5 m on each new road to earn 500 CR. Drifts, close calls, top speed and clean driving pay in free drive.</p><h2>Cornering</h2><p>Brake before turning. Ease off the gas if you slide. Above 25 km/h, tap the handbrake while turning to start a drift. Countersteer to catch it.</p></div>
 <div><h2>${touch ? 'Touch controls' : 'Keyboard'}</h2>
 ${
   touch
     ? '<p>Hold the arrows to steer with one thumb. Use the other for gas and brake. Hold brake at a stop to reverse. Tap the minimap to travel.</p>'
     : [
         ['Drive', 'W A S D / arrows'],
         ['Reverse', 'Hold brake'],
         ['Handbrake', 'Space'],
         ['Manual shift', 'Q / E'],
         ['Camera', 'C'],
         ['Event', 'Enter'],
         ['Map / ' + (normalSave ? 'record' : 'reset'), 'M / R'],
         ['Pause', 'Esc / Tab'],
       ]
         .map(([a, b]) => row(a, '<b>' + b + '</b>'))
         .join('')
 }</div></div><div class="actions">${action(back, 'Got it')}</div>`,
    ),
    back,
  )
}
const difficulty = ['Easy', 'Medium', 'Hard']
const record = (e) => (state.bests[e.name] ? state.bests[e.name] + (e.time ? ' pts' : ' s') : '—')
// Event selection, map and racing HUD
function eventInfo(id) {
  selected = id
  let e = courses[id],
    drift = e.kind === 'Drift'
  const tip = drift
    ? 'Turn and tap the handbrake to slide. Chain drifts to build a multiplier. ' +
      (e.length ? 'Pass every gate and hit the target.' : 'Stay near the start.')
    : 'Follow the colored arrows through every gate. ' +
      (e.kind === 'Race'
        ? 'Beat the red rival to the line.'
        : state.ghosts?.[e.name]
          ? 'Chase your translucent personal best.'
          : 'Beat the clock.')
  sheet(
    e.kind,
    paper(
      e.name,
      `${tag(difficulty[e.diff])}<p>${tip}</p>
 ${row('Goal', drift ? num(e.target) + ' pts in ' + e.time + ' s' : e.kind === 'Race' ? 'Finish 1st' : e.target + ' s')}${row('Personal best', record(e))}${row('Win', price([6400, 9900, 14800][e.diff]))}
 <div class="actions">${btn('map', 'Map')}${action('start', 'Enter')}</div>`,
    ),
    'resume',
  )
}
function result({ e, score, reward, won, record: best, old }) {
  stopRecording()
  selected = e.id
  sheet(
    e.kind,
    paper(
      won ? 'You did it!' : e.time ? 'Time’s up!' : e.kind === 'Race' ? 'Second place' : 'Out of time',
      `<h2>${e.name}</h2>${best ? tag(old ? 'New personal best' : 'First win!') : ''}<p>${score}${e.time ? ' pts' : ' s'}</p><h2>+${price(reward)}</h2><div class="actions">${btn('roam', 'Free drive')}${action('start', 'Retry')}</div>`,
    ),
    'roam',
  )
  if (won) confetti()
}
function worldMap() {
  sheet(
    'World map',
    `<div class="atlas"><div class="chart">${courses.map((e) => btn('event' + e.id, e.id + 1, 'pin', `title="${e.name}" style="left:${(e.pts[0][0] * 100) / level.bounds[0]}%;top:${(e.pts[0][1] * 100) / level.bounds[1]}%;background:${color(e)}"`)).join('')}<div class="you" style="left:${(game.p.x * 100) / level.bounds[0]}%;top:${(game.p.y * 100) / level.bounds[1]}%">▲</div></div>
 <section><h2>Events &nbsp; ${Object.keys(state.bests).length} / ${courses.length}</h2><small>Pick an event to travel there</small>
 ${courses.map((e) => btn('event' + e.id, `<b style="background:${color(e)}">${e.id + 1}</b>${e.name}<small>${state.bests[e.name] ? '✓ ' : ''}${e.kind}</small>`, 'eventRow')).join('')}
 <p>Roads discovered · ${state.discovered.length} / ${level.roadNames.length}</p>
 <small>Blue roads are unexplored · 500 CR each</small></section></div>`,
    'resume',
  )
  const el = canvas(1040, Math.round((1040 * level.bounds[1]) / level.bounds[0]))
  el.getContext('2d').drawImage(map, 0, 0, el.width, el.height)
  const chart = app.querySelector('.chart')
  chart.prepend(el)
  const ctx = el.getContext('2d')
  ctx.scale(el.width / level.bounds[0], el.height / level.bounds[1])
  ctx.strokeStyle = '#1757c7a8'
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  roads.forEach((road, i) => {
    if (!state.discovered.includes(level.roadNames[i])) ctx.stroke(road.path)
  })
}
function pause() {
  game.stop()
  const r = game.race
  sheet(
    'Pit stop',
    paper(
      'Paused',
      `<p>${r ? r.e.name : cars[state.id].name}</p><div class="options">${action('resume', 'Resume')}${r ? btn('start', 'Restart') + btn('roam', 'Leave event') : btn('map', 'World map') + btn('roam', 'Reset car')}${btn('settings', 'Settings')}${btn('help', 'How to play')}${btn('home', 'Quit to home')}</div>`,
    ),
    'resume',
  )
}
let hud, wait, quick, mini, tip, lastUpdate
function controls() {
  const hold = (a, label) =>
    `<button class="pad ${a}" data-hold="${a}" aria-label="${a}">${label}</button>`
  let r = game.race
  display(
    'driving',
    `<div class="tools">${ico('pause', 'pause', 'Pause')} ${ico('zoom', 'cam', 'Camera distance')} ${!r ? ico('map', 'map', 'World map') : ''}</div>
 ${normalSave ? btn('record', '● REC', 'record') : ''}
 <button id="mini" data-do="${r ? 'pause' : 'map'}" aria-label="Minimap"></button><div id="hud"></div>
 <div id="quick"></div><div id="tip"></div>
 ${touch ? `<div class="steering">${hold('left', icon('left'))}${hold('right', icon('right'))}</div><div class="pedals">${hold('hand', 'Handbrake')}${hold('brake', 'Brake')}${hold('gas', 'Gas')}</div>${state.manual ? `<div class="shift">${btn('down', '−', 'round')}${btn('up', '+', 'round')}</div>` : ''}` : ''}`,
  )
  hud = app.querySelector('#hud')
  quick = app.querySelector('#quick')
  mini = app.querySelector('#mini')
  tip = app.querySelector('#tip')
  if (!r && game.time < 0.5)
    tip.innerHTML = touch
      ? 'Tap the map to find events'
      : 'WASD / arrows &nbsp; · &nbsp; Space to drift &nbsp; · &nbsp; M for map'
  lastUpdate = -1
}
function resume() {
  game.ended = false
  game.setup()
  controls()
  frame(performance.now())
}
function frame(now) {
  if (screen !== 'driving') return
  game.tick(now, touch)
  if (screen !== 'driving') return
  if (now - lastUpdate > 74 || lastUpdate < 0) {
    const r = game.race,
      e = r?.e
    if (r) {
      let msg = r.drift
        ? r.outside
          ? 'Return to zone'
          : Math.floor(r.score) +
            ' / ' +
            e.target +
            ' pts &nbsp; ×' +
            r.combo.toFixed(1) +
            (e.length ? ' · ' + r.index + '/' + r.gates.length : '')
        : (r.ai ? (r.position === 1 ? '1st' : '2nd') + ' · ' : '') +
          r.index +
          ' / ' +
          r.gates.length +
          ' gates'
      hud.innerHTML = `<b>${msg}</b> &nbsp; ${(r.drift || !r.ai ? (e.time || e.target) - Math.max(0, r.elapsed) : Math.max(0, r.elapsed)).toFixed(1)} s`
    } else {
      let near = game.near
      if (near && quick.dataset.id !== String(near.id)) {
        quick.dataset.id = near.id
        quick.innerHTML = btn(
          'event' + near.id,
          `<div><small>${near.kind} · ${difficulty[near.diff]}</small><br>${near.name}</div> ${icon('next')}`,
          'primary',
        )
      } else if (!near && quick.childNodes.length) {
        quick.innerHTML = ''
        quick.dataset.id = ''
      }
      if ((game.time > 6 || near) && tip.childNodes.length) tip.innerHTML = ''
    }
    let { x, y, d } = mapBox(touch)
    Object.assign(mini.style, { left: x + 'px', top: y + 'px', width: d + 'px', height: d + 'px' })
    lastUpdate = now
  }
  wait = requestAnimationFrame(frame)
}
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function load() {
  if (!owned(state.id)) return offer(0)
  launching = true
  display('opening', `<div class="presents">${orion}<p>presents…</p></div>`)
  note(330, 0.32, 0, 330)
  note(440, 0.4, 0.22, 440)
  note(659, 0.45, 0.57, 659)
  await delay(900)
  display('opening', `<div class="load">${logo}</div>`)
  await delay(1000)
  display('opening', '<progress max="5" value="1" aria-label="Loading coast"></progress>')
  const bar = app.querySelector('progress')
  await delay(160)
  bar.value = 2
  game.setup()
  await delay(160)
  bar.value = 3
  game.place(level.start)
  await delay(160)
  bar.value = 4
  await delay(160)
  bar.value = 5
  await delay(220)
  launching = false
  resume()
}
function overview() {
  game.setup()
  display('overview', btn('developer', 'Back') + btn('record', '● REC', 'record'))
  const el = canvas(1280, 960)
  app.prepend(el)
  trailerFrame(el, Infinity)
  toast('Press R or REC for a 14-second map tour')
}
function toggleRecord() {
  const tour = screen === 'overview'
  const el = document.querySelector(tour ? '.overview canvas' : '#road')
  if (recording()) stopRecording()
  else {
    if (tour) trailerFrame(el, 0)
    else drawGame(game, state, 0, touch, true)
    startRecording(el, toast)
    if (tour && recording()) {
      const start = performance.now()
      function next(now) {
        if (screen !== 'overview' || !recording()) return
        if (trailerFrame(el, Math.max(0, now - start) / 1000)) wait = requestAnimationFrame(next)
        else toggleRecord()
      }
      wait = requestAnimationFrame(next)
    }
  }
  if (tour && !recording()) {
    cancelAnimationFrame(wait)
    trailerFrame(el, Infinity)
  }
  app.querySelector('.record').textContent = recording() ? '■ Stop' : '● REC'
}
// Input dispatch
function dispatch(a) {
  if (launching) return
  if (a === 'record' && normalSave) return toggleRecord()
  if (screen === 'overview') {
    cancelAnimationFrame(wait)
    stopRecording()
  }
  if (screen === 'driving' && !['zoom', 'up', 'down'].includes(a)) {
    stopRecording()
    cancelAnimationFrame(wait)
    game.stop()
  }
  audio(state.sound)
  note()
  if (a === 'sound') {
    state.sound = !state.sound
    audio(state.sound)
    save()
    if (app.querySelector('[data-do=developer]')) return settings()
    app.querySelector('[data-do=sound]').innerHTML = icon(state.sound ? 'sound' : 'mute')
    return
  }
  if (a === 'developer') return developer()
  if (a === 'unlock') return unlock()
  if (a === 'overview' && normalSave) return overview()
  if (a === 'exitDev' && normalSave) {
    for (const key of Object.keys(state)) delete state[key]
    Object.assign(state, normalSave)
    normalSave = null
    preview = state.id
    audio(state.sound)
    return home()
  }
  if (a === 'daily') return dailySpin()
  if (a === 'home') {
    preview = state.id
    return home()
  }
  if (a === 'next' || a === 'prev') {
    preview = (preview + (a === 'next' ? 1 : 8)) % 9
    return showCar()
  }
  if (a === 'help' || a === 'settings') {
    if (app.querySelector('header strong')?.textContent !== 'Settings')
      back = app.querySelector('header strong')?.textContent === 'Pit stop' ? 'pause' : 'home'
    return a === 'help' ? help() : settings()
  }
  if (a.startsWith('set-')) {
    let key = a.slice(4)
    state[key] = !state[key]
    save()
    return settings()
  }
  if (a === 'zoom') {
    state.zoom = (state.zoom + 1) % 3
    save()
    if (screen === 'driving') return game.flash(['Close', 'Normal', 'Far'][state.zoom], 0.7)
    return settings()
  }
  if (a === 'pick') {
    state.id = preview
    save()
    chime()
    return home()
  }
  if (a === 'inspect') return offer(Math.floor(preview / 3))
  if (a === 'play') return load()
  if (a === 'boxes') return boxes()
  if (a.startsWith('offer')) return offer(+a.slice(5))
  if (a === 'buy') return buy()
  if (a === 'garage') return garage()
  if (a.startsWith('car')) {
    let id = +a.slice(3)
    if (!owned(id)) return offer(Math.floor(id / 3))
    state.id = preview = id
    save()
    return garage()
  }
  if (a === 'tune' || a.startsWith('tab')) {
    category = a === 'tune' ? 'Paint' : ['Paint', ...parts][+a.slice(3)]
    selected = owned(state.id).paint
    return tune()
  }
  if (a.startsWith('swatch')) {
    selected = +a.slice(6)
    return tune()
  }
  if (a === 'paint' || a.startsWith('upgrade')) {
    let i = +a.slice(7),
      cost = a === 'paint' ? (selected && selected !== cars[state.id].paint ? 1000 : 0) : costs[i]
    if (state.cr < cost) return toast('You need ' + price(cost - state.cr) + ' more')
    state.cr -= cost
    if (a === 'paint') owned(state.id).paint = selected
    else owned(state.id).levels[parts.indexOf(category)] = i
    save()
    chime()
    return tune()
  }
  if (a === 'map') return worldMap()
  if (a === 'pause') return pause()
  if (a.startsWith('event')) return eventInfo(+a.slice(5))
  if (a === 'start') {
    game.begin(courses[selected])
    return resume()
  }
  if (a === 'roam') {
    game.place(game.race ? game.spawn : level.start)
    return resume()
  }
  if (a === 'resume') return resume()
  if (a === 'up' || a === 'down') game.shift(a === 'up' ? 1 : -1)
}
app.addEventListener('click', (e) => {
  let a = e.target.closest('[data-do]')?.dataset.do
  if (a) dispatch(a)
})
const inputs = {
  KeyW: 'gas',
  ArrowUp: 'gas',
  KeyS: 'brake',
  ArrowDown: 'brake',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'hand',
}
window.addEventListener('keydown', (e) => {
  let key = e.code
  if (screen === 'overview') {
    if (key === 'KeyR' && !e.repeat) toggleRecord()
    if (key === 'Escape') dispatch('developer')
    return
  }
  if (key === 'Enter' && e.target.matches('input')) return unlock()
  if (screen === 'driving') {
    e.preventDefault()
    if (inputs[key]) game.k[inputs[key]] = true
    if (e.repeat) return
    if (key === 'Escape' || key === 'Tab') dispatch('pause')
    if (key === 'KeyM' && !game.race) dispatch('map')
    if (key === 'KeyC') dispatch('zoom')
    if (key === 'KeyQ' || key === 'KeyE') game.shift(key === 'KeyQ' ? -1 : 1)
    if (key === 'KeyR') dispatch(normalSave ? 'record' : game.race ? 'start' : 'roam')
    if (key === 'Enter' && game.near) dispatch('event' + game.near.id)
  } else if (!e.repeat) {
    if (key === 'Escape') app.querySelector('header [data-do]')?.click()
    if (screen === 'lobby' && (key === 'ArrowLeft' || key === 'ArrowRight'))
      dispatch(key === 'ArrowLeft' ? 'prev' : 'next')
    if (key === 'Enter' && document.activeElement === document.body)
      app.querySelector('.primary')?.click()
  }
})
window.addEventListener('keyup', (e) => {
  if (inputs[e.code]) game.k[inputs[e.code]] = false
})
app.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-hold]')
  if (!b) return
  e.preventDefault()
  b.setPointerCapture(e.pointerId)
  game.k[b.dataset.hold] = true
  b.classList.add('held')
})
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  app.addEventListener(type, (e) => {
    const b = e.target.closest('[data-hold]')
    if (b) {
      game.k[b.dataset.hold] = false
      b.classList.remove('held')
    }
  })
window.addEventListener('blur', () => {
  if (screen === 'driving') dispatch('pause')
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'driving') dispatch('pause')
  if (document.hidden && screen === 'overview' && recording()) toggleRecord()
})
app.addEventListener('contextmenu', (e) => e.preventDefault())
home()
