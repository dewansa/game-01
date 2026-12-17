let ctx,
  master,
  motor,
  rumble,
  hiss,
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
      hiss = ctx.createBufferSource()
      hiss.buffer = noise
      hiss.loop = true
      tire = ctx.createGain()
      tire.gain.value = 0
      const band = ctx.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = 1550
      band.Q.value = 1.7
      hiss.connect(band)
      band.connect(tire)
      tire.connect(master)
      hiss.start()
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
export function engine(p, gas) {
  if (!ctx || !motor) return
  const set = (param, x) => param.setTargetAtTime(x, ctx.currentTime, 0.045)
  if (!p || !enabled) {
    set(motor.gain, 0)
    set(tire.gain, 0)
    return
  }
  const rev = p.rpm * (p.shift > 0 ? 0.76 : 1)
  const hz = 23 + rev * 165 * (p.spec.cyl / 4) ** 0.56
  for (let [o, r] of rumble) set(o.frequency, hz * r)
  set(filter.frequency, 190 + rev * (gas ? 880 : 580))
  set(motor.gain, (gas ? 0.28 : 0.14) * (p.shift > 0 ? 0.64 : 1))
  set(tire.gain, p.skid * 0.23 + Math.min(p.speed, 40) * (p.gravel ? 0.004 : 0.00065))
}
