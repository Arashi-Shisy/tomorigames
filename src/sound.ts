let context: AudioContext | undefined
let enabled = true

export function setSound(value: boolean) {
  enabled = value
  if (!enabled) void context?.suspend()
}

export function play(effect: 'press' | 'snow' | 'win' | 'throw' | 'coin' | 'bell' | 'horn' | 'heartbeat' | 'beep') {
  if (!enabled || !window.AudioContext) return
  const ctx = context ??= new AudioContext()
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  const now = ctx.currentTime
  if (effect === 'heartbeat' || effect === 'beep') {
    const heart = effect === 'heartbeat'
    const times = heart ? [0, .19, .76, .95] : [0, .15]
    times.forEach((offset, i) => {
      const at = now + offset
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.setValueAtTime(heart ? (i % 2 ? 155 : 185) : 1480, at)
      if (heart) osc.frequency.exponentialRampToValueAtTime(62, at + .12)
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(heart ? .28 : .05, at + .012)
      gain.gain.exponentialRampToValueAtTime(.0001, at + (heart ? .22 : .09))
      osc.connect(gain).connect(ctx.destination)
      osc.start(at)
      osc.stop(at + .23)
    })
    return
  }
  if (effect === 'snow' || effect === 'throw') {
    const duration = effect === 'snow' ? 0.18 : 0.38
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.frequency.setValueAtTime(effect === 'snow' ? 3600 : 400, now)
    filter.frequency.exponentialRampToValueAtTime(effect === 'snow' ? 280 : 3000, now + duration)
    const volume = ctx.createGain()
    volume.gain.setValueAtTime(0.001, now)
    volume.gain.linearRampToValueAtTime(0.14, now + 0.025)
    volume.gain.exponentialRampToValueAtTime(0.001, now + duration)
    source.connect(filter).connect(volume).connect(ctx.destination)
    source.start()
    return
  }
  const notes = {
    win: [523, 659, 784, 1047], coin: [988, 1319], press: [660, 880],
    bell: [784, 622], horn: [330, 392],
  }[effect]
  notes.forEach((hz, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const at = now + i * (effect === 'bell' ? .29 : .085)
    const duration = effect === 'bell' ? .85 : .38
    if (effect === 'horn') osc.type = 'triangle'
    osc.frequency.value = hz
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(0.08, at + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    osc.connect(gain).connect(ctx.destination)
    osc.start(at)
    osc.stop(at + duration + .02)
  })
}
