import { trick } from '../../tricks'
import { life, reward, useRoom } from '../../room/store'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Icon } from '../../Icon'
import { TapButton } from '../../TapButton'
import { play } from '../../sound'
import { art, capacity, clamp, colors, cupCenters, distance, freshBath, inTub, putToy, surface,
  tools, toyPoint, transfer, wash, type Cup, type Point, type Tool, type Transfer } from './bath'
import { Cups } from './Cups'
import { Mirror, Plumbing, Spray, Sprite, Toys, Tub } from './Scene'
import './bath.css'

let saved = freshBath()
type Input = {
  pointer: number, start: Point, last: Point, target: string, moved: boolean,
  tool?: Tool, cup?: Cup, toy?: number
}
type Effect = { at: Point, tool?: Tool, joy?: number, message: string }
const cupNames = ['ピンクの カップ', 'きいろの カップ']
const message = 'おふろで あそぼう'
const onBoard = (p: Point) => p.x >= 0 && p.x <= 1000 && p.y >= 0 && p.y <= 640
const cupAt = (p: Point) => cupCenters.findIndex(c => Math.abs(p.x - c.x) < 84 && Math.abs(p.y - c.y) < 87)
const isToy = (tool?: Tool) => tool === 'duck' || tool === 'boat'

export function BathPlay() {
  const board = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<Input | null>(null)
  const [bath, setBath] = useState(saved)
  const [tool, setTool] = useState<Tool>()
  const looks = useRoom().room.life?.looks
  const washed = useRef(new Set<string>())
  const [selected, setSelected] = useState<Cup | null>(null)
  const [pour, setPour] = useState<Transfer>()
  const [drag, setDrag] = useState<Point>()
  const [effect, setEffect] = useState<Effect>()
  const [cursor, setCursor] = useState<Point>()
  const [pen, setPen] = useState<Point>()
  const [paused, setPaused] = useState(false)
  const [hint, setHint] = useState(message)
  const action = input.current
  const cupDrag = drag && action?.cup !== undefined ? { id: action.cup, at: drag } : undefined
  const lifting = drag && action?.toy !== undefined ? action.toy : undefined
  const held = lifting !== undefined ? bath.toys[lifting]?.kind : action?.tool
  const status = effect?.message ?? hint

  const overflowing = bath.foam.length >= 18
  useEffect(() => { if (overflowing) trick('bubbles') }, [overflowing])
  useEffect(() => { saved = bath }, [bath])
  useEffect(() => {
    if (!effect) return
    const timer = window.setTimeout(() => setEffect(undefined), 950)
    return () => window.clearTimeout(timer)
  }, [effect])
  useEffect(() => {
    if (paused || (!bath.flowing && !bath.draining)) return
    const timer = window.setInterval(() => {
      if (document.hidden) return
      setBath(b => {
        const level = clamp(b.level + (b.flowing ? .22 : 0) - (b.draining ? .34 : 0), 0, capacity)
        return level === b.level ? b : { ...b, level, color: level === 0 ? 0 : b.color }
      })
    }, 66)
    return () => window.clearInterval(timer)
  }, [bath.flowing, bath.draining, paused])

  function cancel() {
    input.current = null
    setDrag(undefined)
  }

  function moveWater(from: Cup, to: Transfer['to'], release?: Point) {
    setSelected(null)
    setTool(undefined)
    setEffect(undefined)
    if (to === 'scoop' && !bath.level) {
      setHint('じゃぐちを ひねって')
      return
    }
    const next = transfer(bath, from, to)
    if (to !== 'scoop' && bath.cups[from].amount > 0) reward('bath')
    setPour({ from, to, before: bath.cups, after: next.cups, release })
    setBath(next)
    setHint(to === 'scoop' ? 'すくえた！' : 'とぽ とぽ とぽ')
    play('pour')
  }

  function cupTap(id: Cup) {
    setTool(undefined)
    setEffect(undefined)
    setPour(undefined)
    if (selected !== null) moveWater(selected, selected === id ? 'tub' : id)
    else if (!bath.cups[id].amount) moveWater(id, 'scoop')
    else {
      setSelected(id)
      setHint('どこに そそぐ？')
      play('press')
    }
  }

  function plumbing(target: string) {
    setEffect(undefined)
    setSelected(null)
    if (target === 'tap') {
      setBath(b => ({ ...b, flowing: !b.flowing }))
      setHint(bath.flowing ? 'とまった！' : 'じゃーっ')
    } else {
      setBath(b => ({ ...b, draining: !b.draining }))
      setHint(bath.draining ? 'せんを したよ' : 'ぐるぐる〜')
    }
    play('splash')
  }

  function addToy(kind: 'boat' | 'duck', at?: Point, moving = -1) {
    const next = putToy(bath, kind, at, moving)
    const toy = next.toys[next.toys.length - 1]
    if (toy.head !== undefined && bath.toys[moving]?.head !== toy.head) reward('bath', toy.head ? 'muffin' : 'purin')
    setBath(next)
    setEffect({ joy: toy.head, at: toyPoint(toy, bath.level), message: toy.head !== undefined ? 'のった！' : 'ぷかぷか〜' })
    play('splash')
  }

  function choose(id: Tool, at?: Point) {
    setSelected(null)
    setEffect(undefined)
    setTool(id === 'bomb' ? undefined : id)
    setHint(tools.find(([key]) => key === id)![2])
    if (id === 'bomb') {
      setBath(b => ({ ...b, color: (b.color + 1) % colors.length }))
      setEffect({ at: { x: 440, y: surface(bath.level) }, tool: id, joy: 1, message: 'しゅわ しゅわ〜' })
      play('pour')
    } else if (id === 'duck' || id === 'boat') addToy(id, at)
    else if (at) apply(id, at)
    else play('press')
  }

  function apply(id: Tool, at: Point, previous?: Point) {
    if (!onBoard(at)) return
    const wet = id === 'gun' || id === 'shower'
    if (!previous) play(wet || id === 'soap' ? 'splash' : 'press')
    setBath(b => {
      const steps = previous ? Math.max(1, Math.ceil(distance(previous, at) / 22)) : 1
      let next = b
      for (let i = 1; i <= steps; i++) {
        const p = previous ? { x: previous.x + (at.x - previous.x) * i / steps,
          y: previous.y + (at.y - previous.y) * i / steps } : at
        next = wash(next, id, p)
      }
      return next
    })
    const joy = at.x > 170 && at.x < 640 && at.y > 111 && at.y < 476 ? at.x < 436 ? 0 : 1 : undefined
    if (joy !== undefined && (wet || id === 'towel')) {
      const who = joy ? 'muffin' : 'purin'
      if (!washed.current.has(who) || looks?.[who]?.dirty) {
        washed.current.add(who)
        void life({ op:'look', who, look:{ dirty:false, clean:true } })
      }
    }
    setEffect({ tool: id, at, joy, message: id === 'soap' ? 'あわ あわ！' :
      id === 'dryer' ? 'ふわふわ〜' : id === 'towel' ? 'ふき ふき！' : 'ぴゅーっ！' })
  }

  function touch(at: Point) {
    if (selected !== null) {
      moveWater(selected, 'tub')
      return
    }
    if (tool === 'boat' || tool === 'duck') addToy(tool, at)
    else if (tool) apply(tool, at)
    else {
      setEffect({ at, joy: at.x < 430 ? 0 : 1, message: 'ぱしゃ ぱしゃ！' })
      play('splash')
    }
  }

  function draw(p: Point, first = false) {
    const xy = Math.round(p.x) + ' ' + Math.round(p.y)
    setBath(b => {
      const drawing = [...b.drawing]
      if (first) drawing.push('M' + xy + 'l.01 .01')
      else drawing[drawing.length - 1] += 'L' + xy
      return { ...b, drawing }
    })
  }

  function point(e: PointerEvent): Point {
    const r = board.current!.getBoundingClientRect()
    return { x: 1000 * (e.clientX - r.left) / r.width, y: 640 * (e.clientY - r.top) / r.height }
  }

  function down(e: PointerEvent<HTMLElement>) {
    const button = (e.target as Element).closest<HTMLElement>('[data-bath]')
    const target = button?.dataset.bath
    if (!target || !button || input.current || !e.isPrimary || e.button !== 0 || paused) return
    const p = point(e)
    const g: Input = { pointer: e.pointerId, target, start: p, last: p, moved: false }
    button.setPointerCapture(e.pointerId)
    input.current = g
    setCursor(undefined)
    if (target === 'cup0' || target === 'cup1') {
      g.cup = target === 'cup0' ? 0 : 1
      setPour(undefined)
    } else if (target === 'mirror') {
      setHint('かがみに おえかき')
      draw(p, true)
    } else if (target === 'pool') {
      if (selected !== null) return
      let toy = bath.toys.length - 1
      while (toy >= 0 && distance(p, toyPoint(bath.toys[toy], bath.level)) >= 48) toy--
      if (toy >= 0 && (!tool || isToy(tool))) g.toy = toy
      else if (tool && !isToy(tool)) {
        g.tool = tool
        apply(tool, p)
      }
    } else if (target.startsWith('tool-')) g.tool = target.slice(5) as Tool
  }

  function move(e: PointerEvent) {
    const g = input.current
    if (!g || g.pointer !== e.pointerId) return
    const p = point(e)
    if (!g.moved && distance(g.start, p) < 5) return
    g.moved = true
    if (g.target === 'mirror') draw(p)
    else if (g.tool && !isToy(g.tool) && g.tool !== 'bomb' && onBoard(p)) {
      apply(g.tool, p, onBoard(g.last) ? g.last : undefined)
    } else if (g.cup !== undefined || g.toy !== undefined || g.tool || g.target === 'plug' || g.target === 'tap') setDrag(p)
    g.last = p
  }

  function up(e: PointerEvent) {
    const g = input.current
    if (!g || g.pointer !== e.pointerId) return
    const p = point(e)
    cancel()
    if (g.target === 'tap' || g.target === 'plug') plumbing(g.target)
    else if (g.cup !== undefined) {
      const id = g.cup
      const dest = cupAt(p)
      if (!g.moved || dest === id) cupTap(id)
      else if (dest === 0 || dest === 1) {
        if (bath.cups[id].amount) moveWater(id, dest, p)
        else if (bath.cups[dest].amount) moveWater(dest, id)
      } else if (inTub(p)) moveWater(id, bath.cups[id].amount ? 'tub' : 'scoop', p)
    } else if (g.target.startsWith('tool-') && g.tool) {
      choose(g.tool, g.moved && onBoard(p) ? p : undefined)
    } else if (g.toy !== undefined) {
      const toy = bath.toys[g.toy]
      if (!g.moved && toy.kind === 'duck' && toy.head === undefined) addToy('duck', { x: 314, y: 154 }, g.toy)
      else if (p.y > 565 || p.x < 20 || p.x > 980) {
        setBath(b => ({ ...b, toys: b.toys.filter((_, i) => i !== g.toy) }))
        play('press')
      } else addToy(toy.kind, p, g.toy)
    } else if (g.target === 'pool' && !g.tool && onBoard(p)) touch(p)
  }

  function reset() {
    cancel()
    setBath(freshBath())
    setTool(undefined)
    setEffect(undefined)
    setSelected(null)
    setPour(undefined)
    setHint(message)
  }

  return <main className="bath" tabIndex={-1} aria-label="おふろあそび"
    onPointerDown={down} onPointerMove={move} onPointerUp={up}
    onPointerCancel={e => { if (input.current?.pointer === e.pointerId) cancel() }}
    onLostPointerCapture={e => { if (input.current?.pointer === e.pointerId) cancel() }}>
    <div className="bath-room">
      <div ref={board} className="bath-board">
        <svg viewBox="0 0 1000 640" className="bath-scene" aria-hidden="true">
          <Tub bath={bath} joy={effect?.joy}/>
          <Mirror paths={bath.drawing}/>
          <Plumbing bath={bath} pull={action?.target === 'plug' ? drag : undefined}
            turn={action?.target === 'tap' && drag ? (drag.x - action.start.x + drag.y - action.start.y) * 1.4 : 0}/>
          <Toys toys={bath.toys} level={bath.level} lifted={lifting}/>
          {bath.drops.map((p, i) => <Sprite key={i} id="drops" {...p} size={41}/>)}
          {bath.foam.map((p, i) => <Sprite key={i} id="foam" {...p} size={52 + (i % 4) * 7}/>)}
          <image href={art('bridge')} x="627" y="405" width="355" height="147" preserveAspectRatio="none"/>
          <Cups liquids={bath.cups} selected={selected} drag={cupDrag} pour={pour} level={surface(bath.level)}/>
          {effect?.tool && ['shower', 'gun', 'dryer'].includes(effect.tool) &&
            <Spray tool={effect.tool} at={effect.at}/>}
          {effect?.tool === 'towel' && <Sprite id="towel" {...effect.at} size={108}/>}
          {effect?.tool === 'bomb' && <g className="bath-fizz">
            <Sprite id="bomb" {...effect.at} size={78}/>
            {[-1, 0, 1].map(i => <Sprite key={i} id="bubble" x={effect.at.x + 55 * i} y={effect.at.y - 46 + i * 27} size={46}/>)}
          </g>}
          {drag && held && <Sprite id={held} {...drag} size={96}/>}
          {cursor && <circle cx={cursor.x} cy={cursor.y} r="20" fill="none" stroke="#164abe" strokeWidth="5"/>}
        </svg>
        <button data-bath="pool" className="bath-pool" aria-label="プリンと マフィンの おふろ"
          onClick={e => { if (!e.detail) touch(cursor ?? { x: 313, y: 301 }) }}
          onBlur={() => setCursor(undefined)}
          onKeyDown={e => {
            if (!e.key.startsWith('Arrow')) return
            e.preventDefault()
            const p = cursor ?? { x: 313, y: 301 }
            setCursor({ x: clamp(p.x + (e.key === 'ArrowLeft' ? -24 : e.key === 'ArrowRight' ? 24 : 0), 50, 935),
              y: clamp(p.y + (e.key === 'ArrowUp' ? -24 : e.key === 'ArrowDown' ? 24 : 0), 120, 535) })
          }}/>
        <button className="bath-tap" data-bath="tap" aria-pressed={bath.flowing} aria-label="じゃぐち"
          onClick={e => { if (!e.detail) plumbing('tap') }}/>
        <button className="bath-plug" data-bath="plug" aria-pressed={bath.draining} aria-label="せん"
          onClick={e => { if (!e.detail) plumbing('plug') }}/>
        <button className="bath-mirror" data-bath="mirror" aria-label="かがみに おえかき"
          aria-description="やじるしで かく。スペースで ゆびを はなす"
          onBlur={() => setPen(undefined)}
          onKeyDown={e => {
            if (!e.key.startsWith('Arrow')) return
            e.preventDefault()
            const p = pen ?? { x: 800, y: 216 }
            if (!pen) draw(p, true)
            const next = {
              x: clamp(p.x + (e.key === 'ArrowLeft' ? -12 : e.key === 'ArrowRight' ? 12 : 0), 697, 903),
              y: clamp(p.y + (e.key === 'ArrowUp' ? -12 : e.key === 'ArrowDown' ? 12 : 0), 156, 276),
            }
            draw(next)
            setPen(next)
          }}
          onClick={e => { if (!e.detail) setPen(undefined) }}/>
        {bath.drawing.length > 0 && <TapButton className="bath-fog" aria-label="かがみを くもらせる"
          onTap={() => { setBath(b => ({ ...b, drawing: [] })); play('press') }}><Icon name="undo"/></TapButton>}
        {([0, 1] as const).map(id => <button key={id} className="bath-cup" data-bath={'cup' + id}
          aria-label={cupNames[id]} aria-description={bath.cups[id].amount ? 'おゆが はいっている' : 'からっぽ'}
          aria-pressed={selected === id} onClick={e => { if (!e.detail) cupTap(id) }}/>)}
      </div>
      <h1 className="bath-call" aria-live="polite">{status}</h1>
    </div>
    <div className="bath-tools" role="group" aria-label="おふろの どうぐ">
      {tools.map(([id, label]) => <button key={id} data-bath={'tool-' + id} aria-pressed={id === tool}
        onClick={e => { if (!e.detail) choose(id) }}>
        <img src={art(id)} alt="" draggable={false}/><span>{label}</span>
      </button>)}
    </div>
    <a className="round home" href="#/" aria-label="ホーム" onClick={() => play('press')}><Icon name="home"/></a>
    <TapButton className="round reset" aria-label="やりなおす"
      onTap={() => { cancel(); setPaused(true); dialog.current?.showModal() }}><Icon name="reset"/></TapButton>
    <dialog ref={dialog} aria-labelledby="reset-bath" onClose={() => setPaused(false)}>
      <h2 id="reset-bath">あたらしく はじめる？</h2>
      <form method="dialog"><button autoFocus>つづける</button><button onClick={reset}>はじめから</button></form>
    </dialog>
  </main>
}
