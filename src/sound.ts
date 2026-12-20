let context: AudioContext | undefined
let enabled = true

export function setSound(value: boolean) {
  enabled = value
  if (!enabled) void context?.suspend()
}

export function play(effect: 'press' | 'snow' | 'win' | 'throw') {
  if (!enabled || !window.AudioContext) return
  const ctx = context ??= new AudioContext()
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  const now = ctx.currentTime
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
  const notes = effect === 'win' ? [523, 659, 784, 1047] : [660, 880]
  notes.forEach((hz, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const at = now + i * 0.085
    osc.frequency.value = hz
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(0.08, at + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.38)
    osc.connect(gain).connect(ctx.destination)
    osc.start(at)
    osc.stop(at + 0.4)
  })
}
