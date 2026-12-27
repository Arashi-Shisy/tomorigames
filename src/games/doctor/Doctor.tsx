import { life, reward } from '../../room/store'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Icon } from '../../Icon'
import { TapButton } from '../../TapButton'
import { play } from '../../sound'
import kit from '../../art/doctorTools.webp'
import plasters from '../../art/plasters.webp'
import { Instrument, Layers, Symptom, Thorn } from './Art'
import { arrive, colors, distance, dress, inside, patients, patterns, place, silhouette, thorn, tools,
  type Dressing, type Point, type Tool } from './clinic'
import { symptoms } from './round'
import './doctor.css'

let saved = arrive()
type Gesture = {
  id: number, tool: Tool, fromDesk: boolean, start: Point, last: Point,
  moved: boolean, length: number, strips: Dressing[], pulling: boolean
}
type Reaction = { text: string, tool?: Tool, at?: Point }

export function Doctor() {
  const [visit, setVisit] = useState(saved)
  const { index, symptom, tool, pattern, color, dressings, pulled, cared } = visit
  const patient = patients[index]
  const partner = patient.name === 'プリン' ? 'purin' : patient.name === 'マフィン' ? 'muffin' : 'solo'
  const hasThorn = symptom === 4 && !pulled
  const [leaving, setLeaving] = useState(false)
  const [reaction, setReaction] = useState<Reaction>()
  const [ghost, setGhost] = useState<Point>()
  const [cursor, setCursor] = useState<Point>()
  const [wrapping, setWrapping] = useState<Dressing[]>([])
  const board = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const gesture = useRef<Gesture | null>(null)
  const [portrait, setPortrait] = useState<{ index: number, snap: ReturnType<typeof silhouette> }>()
  const [choiceArt, setChoiceArt] = useState<string>()
  const choiceSheet = tool === 'plaster' ? plasters : kit
  const snap = portrait?.index === index ? portrait.snap : undefined
  const choices = tool === 'plaster' ? patterns : tool === 'medicine' ? colors : []

  useEffect(() => {
    const next = leaving ? arrive(visit) : visit
    saved = next
    if (!leaving) return
    const timer = window.setTimeout(() => {
      setVisit(next)
      setLeaving(false)
    }, 1050)
    return () => window.clearTimeout(timer)
  }, [visit, leaving])

  useEffect(() => {
    if (!reaction) return
    const timer = window.setTimeout(() => setReaction(undefined), 2050)
    return () => window.clearTimeout(timer)
  }, [reaction])

  function cancel() {
    gesture.current = null
    setGhost(undefined)
    setWrapping([])
  }

  function choose(id: Tool, option?: number) {
    const hint = tools.find(t => t.id === id)!.hint
    play('press')
    setVisit({ ...visit, tool: id,
      pattern: id === 'plaster' ? option ?? pattern : pattern,
      color: id === 'medicine' ? option ?? color : color })
    setReaction({ text: id === 'tweezers' && !hasThorn ? 'とげは あるかな？' : hint })
  }

  function apply(at: Point, strips: Dressing[] = []) {
    switch (tool) {
      case 'plaster':
      case 'wrap': {
        if (tool === 'plaster' && partner !== 'solo') {
          void life({ op:'look', who:partner, look:{ plaster:pattern } })
        }
        const target = snap?.(at) ?? at
        setVisit(previous => {
          const additions = strips.length ? strips :
            [dress(target, previous.dressings.length, tool === 'plaster' ? pattern : undefined)]
          return { ...previous, dressings: [...previous.dressings, ...additions] }
        })
        setReaction({ tool, text: tool === 'wrap' ? 'ぐるぐる！' : 'かわいいね！' })
        play('press')
        return
      }
      case 'tweezers':
        if (!hasThorn || distance(at, thorn) > 22) {
          setReaction({ text: hasThorn ? 'おててに とげ！' : 'とげは ないよ！' })
          return
        }
        setVisit({ ...visit, pulled: true, cared: true })
        setReaction({ text: 'ぬけた！', tool, at: { x: 84, y: 51 } })
        play('win')
        return
      case 'scope':
        setReaction({ text: 'ドクドク！', tool, at: { x: 48, y: patient.chest } })
        play('heartbeat')
        break
      case 'thermometer':
        setReaction({ text: 'ピピッ！', tool, at: { x: at.x < 50 ? 32 : 68, y: patient.chest + 6 } })
        play('beep')
        break
      case 'medicine':
        setReaction({ text: 'ありがとう！', tool, at: { x: 64, y: patient.chest + 7 } })
        play('win')
        break
    }
    setVisit({ ...visit, cared: true })
  }

  function point(e: PointerEvent): Point {
    const r = board.current!.getBoundingClientRect()
    return { x: (e.clientX - r.left) * 100 / r.width, y: (e.clientY - r.top) * 100 / r.height }
  }

  function begin(e: PointerEvent<HTMLButtonElement>, id?: Tool, option?: number) {
    if (leaving || !e.isPrimary || e.button !== 0 || gesture.current) return
    e.currentTarget.setPointerCapture(e.pointerId)
    if (id) choose(id, option)
    setCursor(undefined)
    const start = point(e)
    gesture.current = { id: e.pointerId, tool: id ?? tool, fromDesk: !!id, start, last: start,
      moved: false, length: 0, strips: [],
      pulling: !id && tool === 'tweezers' && hasThorn && distance(start, thorn) <= 22 }
  }

  function move(e: PointerEvent) {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    const at = point(e)
    if (!g.moved && distance(g.start, at) < 2) return
    g.moved = true
    setGhost(at)
    if (g.tool === 'wrap' && inside(at)) {
      g.length += distance(at, g.last)
      if (!g.strips.length || g.length >= 24) {
        g.strips.push(dress({ ...at, y: Math.max(7, Math.min(94, at.y)) }, dressings.length + g.strips.length))
        g.length = 0
        setWrapping([...g.strips])
      }
    }
    if (g.tool === 'tweezers' && hasThorn && distance(at, thorn) <= 14) g.pulling = true
    g.last = at
  }

  function finish(e: PointerEvent) {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    const at = point(e)
    cancel()
    if (g.pulling) apply(thorn)
    else if (inside(at) && (!g.fromDesk || g.moved)) apply(at, g.strips)
    else if (g.strips.length) apply(g.last, g.strips)
  }

  function keyAction(id?: Tool, option?: number) {
    if (leaving || gesture.current) return
    if (id) choose(id, option)
    else apply(cursor ?? (tool === 'tweezers' ? thorn : { x: 50, y: patient.chest }))
  }

  const happy = leaving || cared || dressings.length > 0
  const [x, y] = happy ? patient.smile : patient.position
  const sprite = { '--patient': 'url(' + patient.sheet + ')', '--pose': x + '% ' + y + '%' } as CSSProperties
  const activeTool = tools.find(t => t.id === tool)!
  const mummy = dressings.filter(strip => strip.pattern === undefined).length >= 8
  const full = dressings.length >= 5 && (!reaction || reaction.tool === 'wrap' || reaction.tool === 'plaster')
  return <main className="doctor" tabIndex={-1} aria-label="おいしゃさん" data-tray={!!choices.length}
    onPointerMove={move} onPointerUp={finish}
    onLostPointerCapture={e => { if (gesture.current?.id === e.pointerId) cancel() }}
    onPointerCancel={e => { if (gesture.current?.id === e.pointerId) cancel() }}>
    <div className="dr-room">
      <h1 className="dr-bubble" aria-live="polite">
        <svg viewBox="0 0 400 112" preserveAspectRatio="none" aria-hidden="true">
          <path d="M48 91C-6 97-9 27 45 24Q69-3 115 14Q156-5 199 10Q243-4 280 13Q332-4 355 24C410 27 411 98 350 91Q316 105 281 92Q254 103 211 95L193 109L193 96Q143 104 114 92Q76 104 48 91Z" fill="#fffefa" stroke="#793f25" strokeWidth="4"/>
        </svg>
        {leaving ? 'ありがとう！' : mummy ? 'ミイラだぞ〜！' : full ? 'いっぱいだね！' : reaction?.text ?? symptoms[symptom]}
      </h1>
      <div className="dr-seat"/>
      <button key={index} ref={board} className={'dr-patient' + (leaving ? ' dr-leaving' : '')}
        disabled={leaving} style={sprite}
        aria-label={patient.name + 'に ' + activeTool.name + 'を つかう'}
        onPointerDown={e => begin(e)} onClick={e => { if (!e.detail) keyAction() }}
        onBlur={() => setCursor(undefined)}
        onKeyDown={e => {
          if (!e.key.startsWith('Arrow')) return
          e.preventDefault()
          const { x, y } = cursor ?? { x: 50, y: 50 }
          const clamp = (n: number) => Math.min(95, Math.max(5, n))
          setCursor({ x: clamp(x + (e.key === 'ArrowLeft' ? -7 : e.key === 'ArrowRight' ? 7 : 0)),
            y: clamp(y + (e.key === 'ArrowUp' ? -7 : e.key === 'ArrowDown' ? 7 : 0)) })
        }}>
        <img hidden src={patient.sheet} alt="" onLoad={e => {
          setPortrait({ index, snap: silhouette(e.currentTarget, patient.smile) })
        }}/>
        <span className="dr-body">{!snap && patient.name}</span>
        {!happy && <Symptom index={symptom}/>}
        {mummy ? <Layers items={[4,11,18,25,32,60,67,74,81,88,95].map((y,i) => dress({ x:50, y },i))}/> : <Layers items={dressings}/>}
        <Layers items={wrapping}/>
        {hasThorn && <Thorn at={gesture.current?.pulling ? ghost : undefined}/>}
        {!ghost && reaction?.at && reaction.tool &&
          <span className={'dr-action dr-do-' + reaction.tool} data-left={reaction.at.x < 50} style={place(reaction.at)}>
            <Instrument {...visit} tool={reaction.tool}/>
            {reaction.tool === 'tweezers' && <Thorn at={{ x: 8, y: 90 }}/>}
          </span>}
        {cursor && <span className="dr-cursor" style={place(cursor)}/>}
      </button>
      {ghost && <div className="dr-drag-area"><span className="dr-ghost" style={place(ghost)}>
        <Instrument {...visit}/>
      </span></div>}
      {!leaving && choices.length > 0 &&
        <div className={'dr-choices dr-choices-' + tool} role="group"
          aria-label={tool === 'plaster' ? 'がら' : 'いろ'}>
          <img hidden src={choiceSheet} alt="" onLoad={() => setChoiceArt(choiceSheet)}/>
          {choices.map((name, i) => <button key={name} aria-label={name}
            aria-pressed={(tool === 'plaster' ? pattern : color) === i}
            onPointerDown={e => begin(e, tool, i)}
            onClick={e => { if (!e.detail) keyAction(tool, i) }}>
            {choiceArt === choiceSheet ? <Instrument tool={tool} pattern={i} color={i}/> : name}
          </button>)}
        </div>}
      {dressings.length > 0 && !leaving && <TapButton className="round dr-undo" aria-label="ひとつ もどす"
        onTap={() => {
          cancel()
          const left = dressings.slice(0, -1)
          if (partner !== 'solo' && dressings.at(-1)?.pattern !== undefined) {
            const plaster = [...left].reverse().find(item => item.pattern !== undefined)?.pattern ?? null
            void life({ op:'look', who:partner, look:{plaster} })
          }
          setVisit({ ...visit, dressings:left })
          setReaction(undefined)
          play('press')
        }}><Icon name="undo"/></TapButton>}
      <TapButton className="dr-bye" disabled={leaving} onTap={() => {
        cancel()
        setReaction(undefined)
        play('win')
        if (cared || dressings.length) reward('doctor', partner)
        setLeaving(true)
      }}>おだいじに</TapButton>
    </div>
    <div className="dr-desk" role="group" aria-label="どうぐ">
      {tools.map(({ id, name }) => <button key={id} aria-pressed={tool === id} disabled={leaving}
        onPointerDown={e => begin(e, id)}
        onClick={e => { if (!e.detail) keyAction(id) }}>
        <Instrument {...visit} tool={id}/>
        {name}
      </button>)}
    </div>
    <a className="round home" href="#/" aria-label="ホーム" onClick={() => play('press')}><Icon name="home"/></a>
    <button className="round reset" aria-label="やりなおす"
      onClick={() => { cancel(); dialog.current?.showModal() }}><Icon name="reset"/></button>
    <dialog ref={dialog} aria-labelledby="reset-doctor">
      <h2 id="reset-doctor">あたらしく はじめる？</h2>
      <form method="dialog">
        <button autoFocus>つづける</button>
        <button onClick={() => {
          setLeaving(false)
          setVisit(arrive(visit, true))
          setReaction(undefined)
        }}>はじめから</button>
      </form>
    </dialog>
  </main>
}
