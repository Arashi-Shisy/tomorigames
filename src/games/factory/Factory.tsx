import { trick } from '../../tricks'
import { takeProject } from '../../room/projects'
import { MaterialsDialog } from '../../room/MaterialsDialog'
import { bake, useRoom } from '../../room/store'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../Icon'
import { play } from '../../sound'
import { Dessert, SymbolPicture } from './Dessert'
import { matches, names, orders, parts, product, sequence, shuffleOrders, slots, swap, type Line } from './line'
import { useDrag, type Source } from './useDrag'
import './factory.css'

const empty = (): Line => Array(slots).fill(null)
let saved = { line: empty(), deck: shuffleOrders(), free: false, done: false }

function ModeMark({ free }: { free: boolean }) {
  return <svg viewBox="0 0 48 48" aria-hidden="true" stroke="currentColor" strokeWidth="3" strokeLinejoin="round">
    {free
      ? <path fill="#ffda44" d="M21 6q3-6 6 0l5 10 11 2q5 1 1 5l-8 8 2 11q1 5-5 2l-9-5-10 5q-5 2-4-3l2-10-8-8q-4-5 2-5l10-2Z"/>
      : <path fill="#ff8492" d="M24 43C-22 15 16-7 24 12 33-7 69 15 24 43Z"/>}
  </svg>
}

function Conveyor() {
  return <div className="factory-belt" aria-hidden="true">
    <div>{Array.from({ length: slots + 1 }, (_, i) => <span key={i}><Icon name="next"/><Icon name="next"/></span>)}</div>
    <i/>
  </div>
}

export function Factory() {
  const {room}=useRoom()
  const [check, setCheck] = useState(false)
  const [project] = useState(() => takeProject('sweet'))
  const [line, setLine] = useState(project?.line ?? saved.line)
  const [deck, setDeck] = useState(saved.deck)
  const [free, setFree] = useState(project ? true : saved.free)
  const [done, setDone] = useState(project ? false : saved.done)
  const [selected, select] = useState<Source | null>(null)
  const [hint, setHint] = useState(false)
  const [step, setStep] = useState(-1)
  const [paused, setPaused] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const request = orders[deck[0]]
  const steps = sequence(line)
  const active = steps[step]
  const running = !!active
  const stopped = paused || resetOpen
  const dish = product(line)
  const result = done && (free || matches(dish, request.recipe))
  const plate = active ? product(line, active.slot - (active.phase === 'show' ? 0 : 1)) : []
  const remove = typeof selected === 'number' && line[selected] != null
  const { controls, ghost, clear } = useDrag(tap, drop)
  const held = ghost && (typeof ghost.source === 'number' ? line[ghost.source] : ghost.source)

  useEffect(() => {
    saved = { line, deck, free, done }
  }, [line, deck, free, done])

  useEffect(() => {
    if (!active || stopped) return
    const timer = window.setTimeout(() => {
      if (step + 1 === steps.length) {
        setStep(-1)
        setDone(true)
        if (line.filter(part => part === 'cream').length >= 4) trick('tower')
        const success = free || matches(product(line), request.recipe)
        if (success && product(line).length) void bake({ kind:'sweet', line }).then(ok => {
          if (!ok) setDone(false)
        })
        play(success ? 'win' : 'bell')
      } else {
        if (active.phase === 'dispense') play('music', 392 + active.slot * 66)
        setStep(step + 1)
      }
    }, active.duration)
    return () => window.clearTimeout(timer)
  }, [step, active?.duration, active?.phase, active?.slot, stopped, steps.length, free, line, request])

  function edit(next: Line) {
    play('pat')
    setLine(next)
    select(null)
    setDone(false)
  }

  function drop(source: Source, slot: number) {
    if (running) return
    if (typeof source === 'number') {
      if (!line[source] || source === slot) return
      edit(swap(line, source, slot))
    } else {
      const next = line.slice()
      next[slot] = source
      edit(next)
    }
  }

  function tap(source: Source) {
    if (running) return
    if (typeof source === 'string') {
      const slot = typeof selected === 'number' ? selected : line.indexOf(null)
      if (slot >= 0) return drop(source, slot)
    } else if (selected !== null && selected !== source) {
      if (typeof selected === 'string' || line[selected]) return drop(selected, source)
      if (line[source]) return drop(source, selected)
    }
    play('press')
    select(selected === source ? null : source)
  }

  function start() {
    clear()
    play('press')
    if (running) {
      setPaused(!paused)
      return
    }
    if (!dish.length) {
      select(0)
      setHint(!free)
      return
    }
    select(null)
    setHint(false)
    setDone(false)
    setCheck(true)
  }

  function changeRequest(nextFree: boolean, nextDeck = deck) {
    clear()
    play('press')
    select(null)
    setDone(false)
    setHint(false)
    setFree(nextFree)
    setDeck(nextDeck)
  }

  const face = result ? 2 : running || done ? 1 : 0
  const label = active && line[active.slot]
  return <main className={'factory' + (running ? ' running' : '') + (stopped ? ' stopped' : '')}
    aria-label="おかしこうじょう" tabIndex={-1}>
    <a className="round home" href="#/" aria-label="ホーム" onClick={() => play('press')}><Icon name="home"/></a>
    <button className="round reset" aria-label="やりなおす" onClick={() => {
      clear()
      setResetOpen(true)
      dialog.current?.showModal()
    }}><Icon name="reset"/></button>

    <div className="factory-modes">
      {room.life?.economy?.equipment.machine && <button disabled={running} onClick={()=>{changeRequest(true);edit(['sponge','cream','sponge','cream','star',null])}}>ほしの ケーキ</button>}
      {[false, true].map(value => <button key={String(value)} disabled={running} aria-pressed={value === free}
        onClick={() => { if (value !== free) changeRequest(value) }}>
        <ModeMark free={value}/>{value ? 'じゆう' : 'おねがい'}
      </button>)}

    </div>

    <section className="factory-counter" aria-label="おきゃくさん">
      <div className={'factory-friends face-' + face}>
        <div className="factory-purin" role="img" aria-label="プリン"/>
        <button className="factory-muffin" disabled={running} aria-pressed={hint}
          aria-label="マフィンの ヒント" onClick={() => { play('press'); setHint(!hint) }}>
          <span>？</span>
        </button>
      </div>
      <div className={'factory-bubble' + (free ? ' free' : '')}>
        {hint ? <div className="factory-hint">
          {free ? 'すきな じゅんに ならべよう！' : request.recipe.map((part, i) =>
            <span key={i}><SymbolPicture part={part}/>{i < request.recipe.length - 1 && <Icon name="next"/>}</span>)}
        </div> : <>
          {!free && <div className="factory-goal" role="group" aria-label={'おてほん ' + request.name}>
            <Dessert dish={request.recipe}/>
          </div>}
          {done && <div className="factory-result" role="group" aria-label="できあがり"><Dessert dish={dish} wobble/></div>}
          {free && !done && <span>{running ? 'なにが できるかな？' : 'なにを つくろう？'}</span>}
        </>}
        {!free && <button className="factory-more" disabled={running} aria-label="つぎの おねがい"
          onClick={() => changeRequest(false, deck.length > 1 ? deck.slice(1) : shuffleOrders(deck[0]))}><Icon name="next"/></button>}
      </div>
      {remove ? <button className="factory-go remove" onClick={() => {
        const next = line.slice()
        next[selected] = null
        edit(next)
      }}><svg viewBox="0 0 40 40" stroke="currentColor" strokeLinecap="round" strokeWidth="4" fill="none" aria-hidden="true">
        <path d="M6 10h28M15 5h10M10 15l2 20h16l2-20M20 16v12"/>
      </svg>はずす</button> :
        <button className="factory-go" onClick={start}>
          {running && !paused ? <svg viewBox="0 0 40 40" aria-hidden="true" stroke="currentColor" strokeWidth="9"><path d="M12 4v32M28 4v32"/></svg>
            : <Icon name="play"/>}
          {!running ? 'スタート' : paused ? 'つづき' : 'とめる'}
        </button>}
    </section>

    <div className="factory-line" role="group" aria-label="きかいを ならべる">
      <div className="factory-pipe" aria-hidden="true"/>
      {line.map((part, slot) => <button key={slot} {...controls(slot)} disabled={running}
        data-station={slot} aria-label={`${slot + 1}ばんめ ${part ? names[part] : 'あき'}`}
        aria-pressed={selected === slot}
        className={'factory-station' + (active?.slot === slot && part ? ' ' + active.phase : '') +
          (ghost?.over === String(slot) ? ' over' : '')}>
        {part ? <SymbolPicture part={part}/> : <span aria-hidden="true">+</span>}
        {part && active?.slot === slot && active.phase === 'dispense' &&
          <div className="factory-drop" aria-hidden="true"><SymbolPicture part={part}/></div>}
      </button>)}
    </div>
    <div className="factory-track">
      <div className="factory-plate" style={{ left: ((active?.slot ?? 0) + .5) * 100 / slots + '%' }}>
        <Dessert dish={plate} wobble/>
      </div>
    </div>
    <Conveyor/>
    <div className="factory-shelf" role="group" aria-label="きかいを えらぶ">
      {parts.map(part => <button key={part} {...controls(part)} disabled={running}
        aria-pressed={selected === part} aria-label={names[part] + 'マシン'}>
        <SymbolPicture part={part}/>
      </button>)}
    </div>
    {ghost && held && <div className="factory-ghost" style={{ left: ghost.x, top: ghost.y }}>
      <SymbolPicture part={held}/>
    </div>}
    <div className="factory-announce" role="status">
      {running ? paused ? 'おやすみ' : label && names[label] : done
        ? (result && !free ? 'おねがいと おなじ！' : 'できたよ！') + dish.map(p => names[p]).join('、')
        : product(line).map(p => names[p]).join('、')}
    </div>
    {check && <MaterialsDialog plan={{kind:'sweet',line}} close={() => setCheck(false)} start={() => setStep(0)}/>}
    <dialog ref={dialog} aria-labelledby="factory-reset" onClose={() => setResetOpen(false)}>
      <h2 id="factory-reset">きかいを ぜんぶ はずす？</h2>
      <form method="dialog">
        <button autoFocus>つづける</button>
        <button onClick={() => {
          setStep(-1)
          setPaused(false)
          setHint(false)
          edit(empty())
        }}>はずす</button>
      </form>
    </dialog>
  </main>
}
