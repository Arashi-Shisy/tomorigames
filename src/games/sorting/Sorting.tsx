import { repeat } from '../../tricks'
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { Icon } from '../../Icon'
import { TapButton } from '../../TapButton'
import { play } from '../../sound'
import { reward } from '../../room/store'
import { Friend } from '../hide/Art'
import { Branch, Package, Sign } from './Art'
import { feedback, newRound, simulate, type Card, type Program, type Round } from './rules'
import './sorting.css'

type Game = { round: Round, program: Program, phase: 'edit' | 'run' | 'retry' | 'won' }
const ready = (round: Round): Game => ({ round, program: [null, null, null], phase: 'edit' })
let saved = ready(newRound())
const positions = ['うえ', 'ひだり', 'みぎ']

type Target = number | 'tray' | undefined
type Drag = { card: Card, x: number, y: number, slot: Target }

function dropTarget(x: number, y: number): Target {
  const element = document.elementFromPoint(x, y)
  const slot = element?.closest<HTMLElement>('[data-slot]')
  if (slot) return Number(slot.dataset.slot)
  return element?.closest('.sort-tray') ? 'tray' : undefined
}

export function Sorting() {
  const [game, setGame] = useState(saved)
  const { round, program, phase } = game
  const origin = useRef<{ id: number, card: Card, x: number, y: number } | null>(null)
  const firstSlot = useRef<HTMLButtonElement>(null)
  const [drag, setDrag] = useState<Drag>()
  const [keyboardCard, setKeyboardCard] = useState<Card>()
  const [scan, setScan] = useState(-1)
  const [landed, setLanded] = useState(0)
  const steps = useMemo(() => simulate(round, program), [round, program])
  const mistake = feedback(round, program)
  const running = phase === 'run'
  const won = phase === 'won'
  const retry = phase === 'retry'
  const complete = !program.includes(null)
  const locked = running || won

  // When zoomed in, the tray and the robot can be a screen apart.
  useEffect(() => {
    if (!drag || document.documentElement.scrollHeight <= window.innerHeight) return
    const dy = drag.y < 44 ? -8 : drag.y > window.innerHeight - 44 ? 8 : 0
    if (!dy) return
    const timer = window.setInterval(() => {
      window.scrollBy(0, dy)
      const slot = dropTarget(drag.x, drag.y)
      if (slot !== drag.slot) setDrag({ ...drag, slot })
    }, 16)
    return () => window.clearInterval(timer)
  }, [drag])

  // Leaving during a run returns to the same cards, without a background reward.
  useEffect(() => {
    saved = game.phase === 'run' ? { ...game, phase: 'edit' } : game
  }, [game])

  useEffect(() => {
    if (!running) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const timers: number[] = []
    steps.forEach(({ correct, side }, i) => {
      const start = i * (reduced ? 360 : 720)
      timers.push(window.setTimeout(() => {
        setScan(i)
        play('beep')
      }, start + (reduced ? 0 : 340)))
      timers.push(window.setTimeout(() => {
        if (correct) setLanded(i + 1)
        if (i < steps.length - 1) {
          play('pat')
          return
        }
        setGame(current => ({ ...current, phase: correct ? 'won' : 'retry' }))
        play(correct ? 'win' : 'bell')
        // Keep the existing sync key so older tablets can submit pending rewards.
        if (correct) void reward('restaurant')
      }, start + (reduced ? 320 : side === null ? 850 : 1680)))
    })
    return () => timers.forEach(window.clearTimeout)
  }, [running, steps])

  function restart(next: boolean) {
    play('press')
    setGame(ready(next ? newRound(round.index + 1) : round))
    cancelDrag()
    setKeyboardCard(undefined)
    setScan(-1)
    setLanded(0)
  }

  function edit(program: Program) {
    play('press')
    setGame({ round, program, phase: 'edit' })
    setKeyboardCard(undefined)
    setLanded(0)
    setScan(-1)
  }

  const surprise = useRef(repeat('sort', 3, 20000))
  function place(card: Card, slot: Target) {
    if (locked || slot === undefined) return
    const source = program.indexOf(card)
    if (source === slot || (source < 0 && slot === 'tray')) return
    if (source >= 0 && slot !== 'tray' && program[slot]) surprise.current()
    const next = program.slice()
    if (source >= 0) next[source] = slot === 'tray' ? null : program[slot]
    if (slot !== 'tray') next[slot] = card
    edit(next)
  }

  function cancelDrag() {
    origin.current = null
    setDrag(undefined)
  }

  function grab(event: PointerEvent<HTMLButtonElement>, card: Card | null) {
    if (!event.isPrimary || event.button !== 0 || locked || !card || origin.current) return
    event.currentTarget.setPointerCapture(event.pointerId)
    origin.current = { id: event.pointerId, card, x: event.clientX, y: event.clientY }
    setKeyboardCard(undefined)
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const start = origin.current
    if (!start || start.id !== event.pointerId) return
    const { clientX: x, clientY: y } = event
    const moved = !!drag || Math.hypot(x - start.x, y - start.y) >= 8
    if (event.type === 'pointermove') {
      if (moved) setDrag({ card: start.card, x, y, slot: dropTarget(x, y) })
      return
    }
    cancelDrag()
    if (moved) place(start.card, dropTarget(x, y))
    else if (program.includes(start.card)) place(start.card, 'tray')
  }

  function action() {
    if (won) return restart(true)
    if (retry) {
      const [top, left, right] = program
      if (top === round.by && left === round.signs[1] && right === round.signs[0]) {
        return edit([top, null, null])
      }
      return place(program[mistake.slot]!, 'tray')
    }
    if (!complete || running) return
    cancelDrag()
    setKeyboardCard(undefined)
    play('press')
    setGame({ ...game, phase: 'run' })
  }

  const hint = won ? 'せいこう！' : retry ? mistake.hint : running ? 'しわけちゅう…'
    : complete ? 'しわけて みよう！' : keyboardCard ? 'わくを えらんでね' : 'かーどを はこんでね'
  const last = steps[steps.length - 1]
  const active = running && scan >= 0 ? steps[scan].side : null
  const received = won ? steps : steps.slice(0, landed)

  return <main className="sorting" tabIndex={-1} aria-label="おにもつしわけ">
    <a className="round home" href="#/" aria-label="ホーム"><Icon name="home"/></a>
    <TapButton className="round reset" aria-label="やりなおす" onTap={() => restart(won)}><Icon name="reset"/></TapButton>
    <div className="sort-stage" data-phase={phase} onPointerMove={move} onPointerUp={move}
      onLostPointerCapture={event => { if (origin.current?.id === event.pointerId) cancelDrag() }}
      onPointerCancel={event => { if (origin.current?.id === event.pointerId) cancelDrag() }}
      onKeyDown={event => { if (event.key === 'Escape') { cancelDrag(); setKeyboardCard(undefined) } }}>
      <h1 role="status">{hint}</h1>
      {round.signs.map((value, side) => <Sign key={side} side={side} value={value}/>)}
      <div role="group" aria-label="しわけロボット">
        <Branch/>
        {program.map((card, slot) => <button key={slot} data-slot={slot} ref={slot === 0 ? firstSlot : undefined}
          className={'sort-slot' + (card ? ' sort-tile' : '')}
          aria-label={positions[slot] + 'の わく、' + (card ? card + 'を はずす' : 'からっぽ')}
          data-active={drag ? drag.slot === slot : retry && mistake.slot === slot}
          data-held={drag?.card === card}
          data-reading={running && scan >= 0 && (slot === 0 || active === slot - 1)}
          disabled={locked} onPointerDown={event => grab(event, card)}
          onClick={event => {
            if (event.detail !== 0) return
            if (keyboardCard) place(keyboardCard, slot)
            else if (card) place(card, 'tray')
          }}>
          {card ?? '＋'}
        </button>)}
      </div>
      <div className="sort-tray" role="group" aria-label="かーど">
        {round.cards.map(card => <div className="sort-pocket" key={card}>
          <button className="sort-tile" disabled={locked} hidden={program.includes(card)}
            onPointerDown={event => grab(event, card)} data-held={drag?.card === card}
            aria-pressed={keyboardCard === card}
            onClick={event => {
              if (event.detail !== 0) return
              setKeyboardCard(card)
              firstSlot.current?.focus()
            }}>
            {card}
          </button>
        </div>)}
      </div>
      {drag && <span aria-hidden="true" className="sort-tile sort-drag" style={{ left: drag.x, top: drag.y }}>
        {drag.card}
      </span>}
      <TapButton className="sort-go" disabled={!complete || running || !!drag} onTap={action}>
        <Icon name={won ? 'next' : retry ? 'undo' : 'play'}/>
        {won ? 'つぎへ' : retry ? 'なおす' : running ? 'しわけちゅう' : 'しわけ スタート'}
      </TapButton>
      {[0, 1].map(side => <div key={side} className="sort-helper" data-side={side}>
        <Friend who={side} pose={won || (running && received.at(-1)?.side === side) ? 'smile' : 'wait'}/>
      </div>)}
      {running && steps.map(({ parcel, side }, index) => <div key={index} className="sort-moving"
        data-path={side ?? 'stop'} style={{ animationDelay: index * 720 + 'ms' }}>
        <Package parcel={parcel}/>
      </div>)}
      {(running || won || retry) && [0, 1].map(side => <div key={side} className="sort-arrivals" data-side={side}>
        {received.filter(step => step.side === side).map(({ parcel }, i) => <Package key={i} parcel={parcel}/>)}
      </div>)}
      {retry && <div className="sort-stuck" data-path={last.side ?? 'stop'}>
        <Package parcel={last.parcel}/><span>？</span>
      </div>}
    </div>
  </main>
}
