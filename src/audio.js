import { shoreline } from '../levels/coast.js'

let ctx,
  master,
  motor,
  rumble,
  gravel,
  passing,
  waves,
  nextBird = 0,
  tire,
  filter,
  enabled = true
export function audio(on) {
  enabled = on
  if (!on && !ctx) return
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)()
      master = ctx.createGain()
      master.connect(ctx.destination)
      motor = ctx.createGain()
      motor.gain.value = 0
      filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 500
      motor.connect(filter)
      filter.connect(master)
      rumble = [1, 0.501, 2.013, 3.01].map((rate, i) => {
        const osc = ctx.createOscillator(),
          g = ctx.createGain()
        osc.type = i === 1 ? 'sawtooth' : 'triangle'
        osc.connect(g)
        g.connect(motor)
        g.gain.value = [0.6, 0.37, 0.18, 0.08][i]
        osc.start()
        return [osc, rate]
      })
      const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      let samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      function layer(hz, q, crunch = false) {
        const source = ctx.createBufferSource()
        if (crunch) {
          const grit = ctx.createBuffer(1, samples.length, ctx.sampleRate)
          const data = grit.getChannelData(0)
          let envelope = 0
          for (let i = 0; i < samples.length; i++) {
            if (Math.random() < 0.004) envelope = 1
            data[i] = samples[i] * (0.12 + envelope)
            envelope *= 0.994
          }
          source.buffer = grit
        } else source.buffer = noise
        source.loop = true
        const band = ctx.createBiquadFilter(),
          gain = ctx.createGain()
        band.type = 'bandpass'
        band.frequency.value = hz
        band.Q.value = q
        gain.gain.value = 0
        source.connect(band).connect(gain).connect(master)
        source.start(0, Math.random())
        return { source, gain: gain.gain, frequency: band.frequency }
      }
      tire = layer(1550, 1.7)
      gravel = layer(850, 0.65, true)
      passing = layer(1150, 1.1)
      waves = layer(410, 0.54)
    }
    if (ctx.state !== 'running') ctx.resume()
    master.gain.value = on ? 0.6 : 0
  } catch {
    enabled = false
  }
}
export function note(hz = 600, len = 0.09, delay = 0, end = hz * 0.74, type = 'triangle', vol = 0.18) {
  if (!ctx || !enabled) return
  let o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime + delay
  o.connect(g)
  g.connect(master)
  o.type = type
  o.frequency.setValueAtTime(hz, t)
  o.frequency.exponentialRampToValueAtTime(end, t + len)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.start(t)
  o.stop(t + len + 0.01)
}
export function chime(big = false) {
  ;(big ? [392, 523, 659, 784, 1047, 1319] : [660, 988]).forEach((f, i) => note(f, 0.4, 0.082 * i, f))
}
export function recordingAudio() {
  if (!master || !enabled || !ctx.createMediaStreamDestination) return
  const output = ctx.createMediaStreamDestination()
  master.connect(output)
  return { track: output.stream.getAudioTracks()[0], disconnect: () => master.disconnect(output) }
}

export function engine(p, gas, traffic = []) {
  if (!ctx || !motor) return
  const t = ctx.currentTime
  const set = (param, x) => param.setTargetAtTime(x, t, 0.045)
  if (!p || !enabled) {
    for (const node of [motor, tire, gravel, passing, waves]) set(node.gain, 0)
    return
  }
  const rev = p.rpm * (p.shift > 0 ? 0.76 : 1)
  const { cyl, pitch, treble } = p.spec
  const hz = (23 + rev * 165 * (cyl / 4) ** 0.56) * pitch
  const pulse = Math.max(0, 1 - pitch) * Math.sin(t * (43 + 51 * rev))
  for (const [o, r] of rumble) set(o.frequency, hz * r * (1 + 0.07 * pulse))
  set(filter.frequency, (190 + rev * (gas ? 880 : 580)) * treble)
  set(motor.gain, (gas ? 0.28 : 0.14) * (p.shift > 0 ? 0.64 : 1) * (1 + pulse))

  const speed = Math.min(1, p.speed / 32)
  set(tire.frequency, 680 + 530 * speed + 880 * p.skid)
  set(tire.gain, p.skid * 0.23 + speed * (p.offRoad ? 0.09 : 0.055))
  set(gravel.gain, p.gravel ? Math.sqrt(speed) * 0.53 : 0)
  set(gravel.source.playbackRate, 0.6 + speed)
  const nearby = (x, y, radius) => Math.max(0, 1 - Math.hypot(x - p.x, y - p.y) / radius)
  const tires = traffic.reduce((sum, v) => sum + nearby(v.x, v.y, 32) ** 2 * v.speed, 0)
  set(passing.gain, Math.min(0.19, tires * 0.014))
  const swell = (1 + Math.sin(t * 1.16 + 0.5 * Math.sin(t * 0.53))) / 2
  set(waves.gain, Math.max(0, 1 - (shoreline(p.x) - p.y) / 80) * (0.05 + 0.14 * swell))
  set(waves.frequency, 310 + swell * 480)
  const farm = nearby(122, 608, 105)
  if (t > nextBird && farm > 0.08) {
    const f = 2150 + Math.random() * 850
    note(f, 0.19, 0, f * 1.6, 'sine', 0.055 * farm)
    note(f * 1.25, 0.24, 0.15, f * 0.8, 'sine', 0.041 * farm)
    nextBird = t + 1.3 + Math.random() * 3
  }
}
