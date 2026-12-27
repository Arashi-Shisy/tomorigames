import { repeat } from '../../tricks'
import { reward } from '../../room/store'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Icon } from '../../Icon'
import { TapButton } from '../../TapButton'
import { play } from '../../sound'
import { Friend, picture, Prop, SearchIcon, Surprise } from './Art'
import { advance, call, lookFor, stages, start, type Mode, type Place, type Point, type Round } from './round'
import './hide.css'

const first: Round = { ...start('seek', 0, 0), place: 0 }
let saved = first
const hidingPlaces = [
  { x: 16, y: 56 }, { x: 50, y: 56 }, { x: 84, y: 56 },
  { x: 33, y: 84 }, { x: 72, y: 84 },
]
const surprises = ['ケーキだ！', 'びゅーん！', 'おはなだ！', 'くまさん！', 'しゅっぽっぽ！', 'ぽーん！']
const pointOf = (place: Place) => typeof place === 'number' ? hidingPlaces[place] : place
const position = ({ x, y }: Point) => ({ left: x + '%', top: y + '%' })
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))

function beside(place: Place): Point {
  const { x, y } = pointOf(place)
  return { x: x + (x > 50 ? -14 : 14), y: Math.min(y + 3, 84) }
}

type Touch = PointerEvent<HTMLDivElement>
function locationInBoard(e: Touch) {
  const box = e.currentTarget.getBoundingClientRect()
  const x = (e.clientX - box.left) * 100 / box.width
  const y = (e.clientY - box.top) * 100 / box.height
  return { x: clamp(x, 10, 90), y: clamp(y, 39, 84) }
}

export function HideAndSeek() {
  const [round, setRound] = useState(saved)
  const { stage, mode, hider, place, phase, route, step } = round
  const [miss, setMiss] = useState<{ at: Place, item: number }>()
  const [laughing, setLaughing] = useState(false)
  const [paused, setPaused] = useState(false)
  const [walking, setWalking] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [drag, setDrag] = useState<Point>()
  const pointer = useRef<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const looking = phase === 'looking'
  const found = phase === 'found'
  const placing = phase === 'placing'
  const searching = phase === 'seeking'
  const target = pointOf(place)
  const checking = route[step]
  const seeker = found ? beside(place) : looking ? beside(checking) :
    miss ? beside(miss.at) : { x: 11, y: 83 }

  useEffect(() => { saved = round }, [round])

  useEffect(() => {
    if (!looking || paused || confirming) return
    const last = step === route.length - 1
    setWalking(true)
    if (typeof checking !== 'number' && !last) play('giggle')
    const stop = window.setTimeout(() => setWalking(false), 640)
    const timer = window.setTimeout(() => {
      play(last ? 'win' : 'press')
      if (last) reward('hide')
      setRound(advance)
    }, last ? 1150 : 1850)
    return () => {
      window.clearTimeout(timer)
      window.clearTimeout(stop)
      setWalking(false)
    }
  }, [looking, paused, step, route, confirming, checking])

  useEffect(() => {
    if (!searching || confirming) return
    let end: number
    const interval = window.setInterval(() => {
      if (document.hidden) return
      play('giggle')
      setLaughing(true)
      end = window.setTimeout(() => setLaughing(false), 1300)
    }, 6300)
    return () => {
      window.clearInterval(interval)
      window.clearTimeout(end)
      setLaughing(false)
    }
  }, [round, searching, confirming])

  useEffect(() => {
    if (!miss) return
    const timer = window.setTimeout(() => setMiss(undefined), 1550)
    return () => window.clearTimeout(timer)
  }, [miss])

  function cancelDrag() {
    pointer.current = null
    setDrag(undefined)
  }

  function change(next: Round) {
    cancelDrag()
    setMiss(undefined)
    setPaused(false)
    setRound(next)
    play(next.phase === 'found' ? 'win' : 'press')
  }

  const surprise = useRef(repeat('hide', 3, 4500))
  function choose(at: Place) {
    if (placing) {
      change({ ...round, place: typeof at === 'number' ? at : { x: at.x, y: Math.max(58, at.y) } })
    } else if (searching) {
      if (at === place) {
        reward('hide')
        change({ ...round, phase: 'found' })
      } else {
        const item = (miss ? miss.item + 1 : Math.floor(Math.random() * surprises.length)) % surprises.length
        surprise.current()
        play(item === 4 ? 'horn' : 'bell')
        setMiss({ at, item })
      }
    }
  }

  function release(e: Touch) {
    if (pointer.current !== e.pointerId) return
    cancelDrag()
    const { clientX, clientY, currentTarget } = e
    const rect = currentTarget.getBoundingClientRect()
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return
    const spot = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('[data-spot]')
    choose(spot ? Number(spot.dataset.spot) : locationInBoard(e))
  }

  function switchMode(next: Mode) {
    if (next !== mode || found || looking) change(start(next, stage, hider, place))
  }

  function action() {
    if (found) change(start(mode, stage, 1 - hider, place))
    else if (placing) change(lookFor(round))
    else if (looking) setPaused(!paused)
  }

  return <main className="hide-game" aria-label="かくれんぼ" tabIndex={-1}
    style={{ '--scene': 'url(' + picture('scene' + stage) + ')' } as CSSProperties}>
    <div className={'hs-board' + (placing ? ' hs-placing' : '')}
      onPointerDown={e => {
        if ((!placing && !searching) || !e.isPrimary || e.button !== 0 || pointer.current !== null) return
        pointer.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={e => {
        if (placing && pointer.current === e.pointerId) setDrag(locationInBoard(e))
      }}
      onPointerUp={release}
      onPointerCancel={e => { if (pointer.current === e.pointerId) cancelDrag() }}
      onLostPointerCapture={e => { if (pointer.current === e.pointerId) cancelDrag() }}>
      {placing && <button className="hs-floor" aria-label="まんなかに かくれる"
        onClick={e => { if (!e.detail) choose({ x: 50, y: 77 }) }}
        onKeyDown={e => {
          if (!e.key.startsWith('Arrow')) return
          e.preventDefault()
          choose({
            x: clamp(target.x + (e.key === 'ArrowLeft' ? -6 : e.key === 'ArrowRight' ? 6 : 0), 10, 90),
            y: clamp(target.y + (e.key === 'ArrowUp' ? -6 : e.key === 'ArrowDown' ? 6 : 0), 39, 84),
          })
        }}/>}
      {stages[stage].props.map((name, i) => {
        const hidden = !drag && !found && i === place
        const active = looking && !paused && checking === i
        const id = stage === 0 ? i === 4 && hidden ? 5 : i : stage * 5 + i + 1
        const clue = stage === 0 ? ['feet', 'ear', 'tail', 'shake', 'bump'][i] :
          ['ear', 'feet', 'tail', 'shake', 'peek'][i]
        return <button key={stage + '-' + i} data-spot={i} disabled={found || looking}
          className={'hs-spot' + (active ? ' hs-check' : '')}
          style={position(hidingPlaces[i])} onClick={e => { if (!e.detail) choose(i) }}
          aria-label={name} aria-pressed={placing ? hidden : undefined}
          data-clue={hidden ? clue : undefined} data-art={id}>
          {hidden && <span className="hs-clue" data-who={hider}><Friend who={hider}/></span>}
          <Prop key={id} id={id} name={name}/>
          {hidden && laughing && <span className="hs-giggle">くすっ</span>}
        </button>
      })}
      {(drag || typeof place !== 'number' || found) &&
        <div className={'hs-actor hs-hider' + (drag ? ' hs-held' : '')}
          style={position(drag ?? target)} data-who={hider}>
          <Friend who={hider} pose={found ? 'smile' : 'wait'}/>
          {looking && checking === place && step + 1 < route.length && <span className="hs-giggle">くすっ</span>}
        </div>}
      {!placing && <div className="hs-actor hs-seeker" style={position(seeker)} data-who={1 - hider} data-walking={walking}>
        <Friend who={1 - hider} pose={found ? 'smile' : walking ? 'walk' : looking || miss ? 'look' : 'wait'}/>
        {(found || searching && !miss) && <span className="hs-sparks" aria-hidden="true"/>}
      </div>}
      {miss && <div className="hs-pop" style={position(pointOf(miss.at))}><Surprise index={miss.item}/></div>}
    </div>
    <h1 className="hs-call" aria-live="polite">
      <svg viewBox="0 0 420 110" preserveAspectRatio="none" aria-hidden="true">
        <path d="M46 88 C-9 87 -8 17 47 14 Q76 1 114 10 Q150 1 197 9 Q237 0 278 9 Q320 1 361 10 C428 10 436 87 370 89 Q330 98 287 89 Q242 98 193 89 Q143 97 98 89 L61 105 L65 89Z"
          fill="#fffef9" stroke="currentColor" strokeWidth="4"/>
      </svg>
      {placing ? <TapButton aria-label="かくれる こを こうたい" onTap={() => change({ ...round, hider: 1 - hider })}>
        {call(round)}<Icon name="reset"/></TapButton> : miss ? surprises[miss.item] : call(round)}
    </h1>
    <div className="hs-controls">
      <div className="hs-modes">
        <TapButton aria-pressed={mode === 'seek'} onTap={() => switchMode('seek')}><SearchIcon/>さがす</TapButton>
        <TapButton aria-pressed={mode === 'hide'} onTap={() => switchMode('hide')}>
          <span className="hs-peep"><Friend who={0}/></span>かくれる
        </TapButton>
      </div>
      {!searching && <TapButton className="hs-action" onTap={action}>
        {found ? 'もういっかい' : placing ? 'もういいよ' : paused ? 'つづける' : 'ひとやすみ'}
      </TapButton>}
      <TapButton className="hs-stage" onTap={() => change(start(mode, (stage + 1) % stages.length, hider, place))}>
        {stage === 0 ? <Icon name="home"/> : <img src={picture(stage === 1 ? 6 : 11)} alt=""/>}
        {stages[stage].name}<Icon name="next"/>
      </TapButton>
    </div>
    <a className="round home" href="#/" aria-label="ホーム" onClick={() => play('press')}><Icon name="home"/></a>
    <button className="round reset" aria-label="やりなおす"
      onClick={() => { cancelDrag(); setConfirming(true); dialog.current?.showModal() }}><Icon name="reset"/></button>
    <dialog ref={dialog} aria-labelledby="reset-hide" onClose={() => setConfirming(false)}>
      <h2 id="reset-hide">あたらしく はじめる？</h2>
      <form method="dialog">
        <button autoFocus>つづける</button>
        <button onClick={() => change(first)}>はじめから</button>
      </form>
    </dialog>
  </main>
}
