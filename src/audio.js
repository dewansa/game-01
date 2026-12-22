import { farm, shoreline } from '../levels/coast.js'
let ctx,
  master,
  motor,
  rumble,
  output,
  gravel,
  passing,
  surf,
  birdAt = 0,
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
      function noiseBand(hz, q) {
        const source = ctx.createBufferSource()
        source.buffer = noise
        source.loop = true
        const volume = ctx.createGain()
        volume.gain.value = 0
        const band = ctx.createBiquadFilter()
        band.type = 'bandpass'
        band.frequency.value = hz
        band.Q.value = q
        source.connect(band).connect(volume).connect(master)
        source.start(0, Math.random())
        return volume
      }
      tire = noiseBand(1550, 1.7)
      gravel = noiseBand(480, 0.55)
      passing = noiseBand(920, 1.1)
      surf = noiseBand(360, 0.65)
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
export function soundtrack() {
  if (!ctx?.createMediaStreamDestination) return
  if (!output) {
    output = ctx.createMediaStreamDestination()
    master.connect(output)
  }
  return output.stream.getAudioTracks()[0].clone()
}
export function engine(p, gas, traffic = []) {
  if (!ctx || !motor) return
  const set = (param, x) => param.setTargetAtTime(x, ctx.currentTime, 0.045)
  if (!p || !enabled) {
    set(motor.gain, 0)
    for (const node of [tire, gravel, passing, surf]) set(node.gain, 0)
    return
  }
  const rev = p.rpm * (p.shift > 0 ? 0.76 : 1)
  const t = ctx.currentTime
  const { pitch, pulse } = p.spec
  const hz = (23 + rev * 165 * (p.spec.cyl / 4) ** 0.56) * pitch
  const beat = 1 + pulse * Math.sin(t * (43 + 28 * rev))
  for (let [o, r] of rumble) set(o.frequency, hz * r)
  set(filter.frequency, (190 + rev * (gas ? 880 : 580)) * pitch)
  set(motor.gain, beat * (gas ? 0.28 : 0.14) * (p.shift > 0 ? 0.64 : 1))
  const speed = Math.min(p.speed / 30, 1)
  set(tire.gain, p.skid * 0.24 + speed * 0.052)
  set(gravel.gain, p.gravel ? speed * (0.21 + Math.random() * 0.22) : 0)
  let nearby = 0
  for (const v of traffic) {
    const d = Math.hypot(p.x - v.x, p.y - v.y)
    nearby += (v.speed / 11) * Math.max(0, 1 - d / 24) ** 2
  }
  set(passing.gain, Math.min(0.26, nearby * 0.21))
  const coast = Math.max(0, Math.min(1, 1 - (shoreline(p.x) - p.y) / 82))
  set(surf.gain, coast * (0.12 + 0.08 * Math.sin(t * 1.35)))
  if (p.x > farm[0] && p.x < farm[2] && p.y > farm[1] && p.y < farm[3] && t > birdAt) {
    const f = 1900 + Math.random() * 800
    note(f, 0.17, 0, f * 1.55, 'sine', 0.045)
    note(f * 1.3, 0.22, 0.18, f * 0.82, 'sine', 0.036)
    birdAt = t + 2 + Math.random() * 4
  }
}
