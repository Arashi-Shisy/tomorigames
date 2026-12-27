import { repeat } from '../../tricks'
import { reward } from '../../room/store'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../Icon'
import { TapButton } from '../../TapButton'
import { play, speak, stopVoice } from '../../sound'
import { Dial, Picker } from './Dial'
import { captions, cue, minute, poseAt, randomLine, remaining, toggle, type Line, type Timer } from './timer'
import wait from '../../art/meal/wait.webp'
import bite from '../../art/meal/bite.webp'
import chew from '../../art/meal/chew.webp'
import thanks from '../../art/meal/thanks.webp'
import full from '../../art/meal/full.webp'
import half from '../../art/meal/half.webp'
import empty from '../../art/meal/empty.webp'
import './meal.css'

const poses = { wait, bite, chew, thanks }
const clips = import.meta.glob<string>('./voice/*.mp3', { eager: true, import: 'default' })
let saved: Timer = { mode: 'setup', minutes: 20 }

// Keep the timer visible while eating, where the device permits it.
function useScreenAwake(active: boolean) {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return
    let lock: WakeLockSentinel | undefined
    let disposed = false
    async function request() {
      if (document.hidden || (lock && !lock.released)) return
      try {
        const granted = await navigator.wakeLock.request('screen')
        if (disposed) void granted.release()
        else lock = granted
      } catch {
        // Battery saver or a browser policy may prevent the request.
      }
    }
    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [active])
}

export function MealTimer() {
  const [timer, setTimer] = useState(saved)
  const [now, setNow] = useState(Date.now)
  const [message, show] = useState<Line>()
  const dialog = useRef<HTMLDialogElement>(null)
  const last = useRef<Line | undefined>(undefined)
  const { mode, minutes } = timer
  const left = remaining(timer, now)
  const previous = useRef(left)
  const done = mode === 'done'
  const running = mode === 'running'
  const paused = mode === 'paused'
  const elapsed = minutes * minute - left
  const pose = done ? 'thanks' : running && left ? poseAt(elapsed) : 'wait'

  useScreenAwake(running && left > 0)
  useEffect(() => { saved = timer }, [timer])
  useEffect(() => {
    for (const src of [wait, bite, chew, thanks, full, half, empty]) new Image().src = src
    return stopVoice
  }, [])

  function say(line: Line) {
    show(line)
    void speak(clips['./voice/' + line + '.mp3'])
  }

  useEffect(() => {
    if (!running || !message || message === 'zero') return
    const id = window.setTimeout(() => show(undefined), 6500)
    return () => clearTimeout(id)
  }, [running, message])

  useEffect(() => {
    if (!running || !left) return
    const tick = () => setNow(Date.now())
    const handle = window.setInterval(tick, 250)
    function visibility() {
      if (document.hidden) stopVoice()
      else tick()
    }
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.clearInterval(handle)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [running, left > 0])

  useEffect(() => {
    const line = cue(previous.current, left)
    previous.current = left
    if (running && line && !dialog.current?.open) say(line)
  }, [running, left])

  useEffect(() => {
    if (!done || message !== 'thanks') return
    const id = window.setTimeout(() => say('bravo'), 3300)
    return () => clearTimeout(id)
  }, [done, message])

  function setup() {
    stopVoice()
    show(undefined)
    setTimer({ mode: 'setup', minutes })
  }
  function startOrPause() {
    const time = Date.now()
    const next = toggle(timer, time)
    setNow(time)
    setTimer(next)
    if (mode === 'setup') say('start')
    else {
      stopVoice()
      show(undefined)
      play('press')
    }
  }
  const surprise = useRef(repeat('meal', 4, 4000))
  function chat() {
    surprise.current()
    if (done) say(message === 'proud' ? 'bravo' : 'proud')
    else {
      const line = randomLine(last.current)
      last.current = line
      say(line)
    }
  }
  function finish() {
    reward('meal')
    setTimer({ mode: 'done', minutes })
    play('win')
    say('thanks')
  }

  const caption = message ? captions[message] : done ? captions.bravo
    : paused ? 'ひとやすみ しよう' : !left ? captions.zero : 'ぼくを タッチしてね！'
  return <main className="meal" tabIndex={-1} data-mode={mode} aria-label="ごはんタイマー">
    <TapButton className="round home" aria-label="ホーム" onTap={() => {
      stopVoice()
      play('press')
      location.hash = '#/'
    }}><Icon name="home"/></TapButton>
    {mode === 'setup' ? <div className="meal-setup">
      <h1>ごはんタイマー</h1>
      <Picker minutes={minutes} select={n => setTimer({ mode: 'setup', minutes: n })}/>
      <p>スワイプで 5ふんずつ</p>
      <TapButton className="meal-primary" onTap={startOrPause}><Icon name="play"/>スタート</TapButton>
    </div> : <>
      {!done && <TapButton className="round reset" aria-label="じかんを えらびなおす"
        onTap={() => { stopVoice(); dialog.current?.showModal() }}><Icon name="reset"/></TapButton>}
      <div className="meal-friend">
        <div className="meal-bubble" role="status" aria-atomic="true">{caption}</div>
        <TapButton className="meal-purin" aria-label="プリンと おはなし" onTap={chat}>
          <img className={'meal-face meal-' + pose} src={poses[pose]} alt="プリン" draggable={false}/>
        </TapButton>
        <img className="meal-plate" src={done ? empty : elapsed >= minutes * minute / 2 ? half : full}
          alt={done ? 'からの おさら' : 'オムライス'} draggable={false}/>
      </div>
      <div className="meal-controls">
        {done ? <>
          <div className="meal-medal"><strong>はなまる！</strong><span>よく がんばったね</span></div>
          <TapButton className="meal-primary" onTap={setup}><Icon name="reset"/>もういちど</TapButton>
        </> : <>
          <Dial minutes={minutes} left={left} paused={paused}/>
          {left > 0 && <TapButton className="meal-pause" onTap={startOrPause}>
            {paused ? <Icon name="play"/> : <i aria-hidden="true"/>}
            {paused ? 'つづける' : 'とめる'}
          </TapButton>}
          <TapButton className="meal-primary" onTap={finish}>ごちそうさま</TapButton>
        </>}
      </div>
    </>}
    <dialog ref={dialog} aria-labelledby="meal-restart">
      <h2 id="meal-restart">じかんを えらびなおす？</h2>
      <form method="dialog">
        <button autoFocus>つづける</button>
        <button onClick={setup}>えらびなおす</button>
      </form>
    </dialog>
  </main>
}
