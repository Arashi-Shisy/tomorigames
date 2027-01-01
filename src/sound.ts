let context: AudioContext | undefined
let enabled = true

export function setSound(value: boolean) {
  enabled = value
  if (!enabled) {
    stopVoice()
    void context?.suspend()
  }
}

let voice: AudioBufferSourceNode | undefined
let pending: AbortController | undefined

export function stopVoice() {
  pending?.abort()
  pending = undefined
  voice?.stop()
  voice = undefined
}

export async function speak(url: string) {
  stopVoice()
  if (!enabled || !window.AudioContext || document.hidden) return
  const controller = pending = new AbortController()
  try {
    const ctx = context ??= new AudioContext()
    if (ctx.state !== 'running') void ctx.resume().catch(() => {})
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) return
    const clip = await ctx.decodeAudioData(await response.arrayBuffer())
    if (controller.signal.aborted || document.hidden) return
    const source = voice = ctx.createBufferSource()
    source.buffer = clip
    source.playbackRate.value = 1.14
    source.connect(ctx.destination)
    source.start()
  } catch {
    // Muting or changing the scene can cancel a download. The caption stays visible.
  }
}

type Effect = 'press' | 'snow' | 'win' | 'throw' | 'coin' | 'bell' | 'horn' | 'heartbeat' | 'beep' | 'giggle' | 'pour' | 'splash' | 'pat' | 'breath' | 'music'
export function play(effect: Effect, pitch = 660) {
  // Audio is optional. An interrupted AudioContext must never abort a purchase,
  // a reward, or a modal's cleanup after the saved transaction has completed.
  try { playSound(effect, pitch) } catch { /* visual feedback still works */ }
}

function playSound(effect: Effect, pitch: number) {
  if (!enabled || !window.AudioContext) return
  // A direct link may reach the first timed hint before any user gesture.
  if (effect === 'giggle' && !context) return
  const ctx = context ??= new AudioContext()
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  const now = ctx.currentTime
  if (effect === 'pat' || effect === 'breath' || effect === 'music') {
    const gain = ctx.createGain()
    const duration = effect === 'pat' ? .14 : effect === 'breath' ? 1.65 : 1.1
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(effect === 'pat' ? .2 : .055, now + (effect === 'breath' ? .68 : .01))
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration)
    gain.connect(ctx.destination)
    if (effect === 'breath') {
      const noise = ctx.createBufferSource()
      noise.buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate)
      const samples = noise.buffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      const filter = ctx.createBiquadFilter()
      filter.frequency.value = 850
      noise.connect(filter).connect(gain)
      noise.start()
    } else {
      const note = ctx.createOscillator()
      note.frequency.value = effect === 'pat' ? 205 : pitch
      if (effect === 'pat') note.frequency.exponentialRampToValueAtTime(80, now + duration)
      note.connect(gain)
      note.start()
      note.stop(now + duration)
    }
    return
  }
  if (effect === 'pour' || effect === 'splash') {
    const count = effect === 'pour' ? 10 : 3
    for (let i = 0; i < count; i++) {
      const at = now + .053 * i
      const drop = ctx.createOscillator()
      const gain = ctx.createGain()
      const pitch = 280 + i * 33 + Math.random() * 160
      drop.frequency.setValueAtTime(pitch, at)
      drop.frequency.exponentialRampToValueAtTime(pitch * 1.7, at + .083)
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(.066, at + .008)
      gain.gain.exponentialRampToValueAtTime(.0001, at + .13)
      drop.connect(gain).connect(ctx.destination)
      drop.start(at)
      drop.stop(at + .14)
    }
    return
  }
  if (effect === 'giggle') {
    // Three little voiced breaths with a sliding pitch and vowel resonances.
    const pitches = [410, 487, 390]
    pitches.forEach((pitch, i) => {
      const at = now + i * .16
      const voice = ctx.createOscillator()
      voice.type = 'sawtooth'
      voice.frequency.setValueAtTime(pitch * .77, at)
      voice.frequency.linearRampToValueAtTime(pitch, at + .036)
      voice.frequency.exponentialRampToValueAtTime(pitch * .65, at + .143)
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(.15, at + .023)
      gain.gain.exponentialRampToValueAtTime(.0001, at + .15)
      for (const hz of [620, 1800, 2800]) {
        const vowel = ctx.createBiquadFilter()
        vowel.type = 'bandpass'
        vowel.frequency.value = hz
        vowel.Q.value = 4
        voice.connect(vowel).connect(gain)
      }
      gain.connect(ctx.destination)
      voice.start(at)
      voice.stop(at + .16)
    })
    return
  }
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
