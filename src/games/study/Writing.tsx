import { useRef, useState, type PointerEvent } from 'react'
import { TapButton } from '../../TapButton'
import { Icon } from '../../Icon'
import { words, type Picture } from './questions'
import { Listen } from './Materials'

type Point = { x: number, y: number }
export type Stroke = { box: number, points: Point[] }
export function filled(strokes: Stroke[], box: number) {
  return strokes.some(s => s.box === box && s.points.some(p =>
    Math.hypot(p.x - s.points[0].x, p.y - s.points[0].y) >= 12))
}

function point(e: PointerEvent): Point {
  const r = e.currentTarget.getBoundingClientRect()
  const clip = (v: number) => Math.max(0, Math.min(200, Math.round(v)))
  return { x: clip((e.clientX - r.left) * 200 / r.width), y: clip((e.clientY - r.top) * 200 / r.height) }
}
type Props = {
  picture: Picture
  hidden: boolean
  toggle: () => void
  strokes: Stroke[]
  update: (next: Stroke[]) => void
  solved: boolean
  check: () => void
  missing?: number
}

export function Writing({ picture, hidden, toggle, strokes, update, solved, check, missing }: Props) {
  const pen = useRef<{ id: number, stroke: Stroke } | null>(null)
  const [preview, show] = useState<Stroke>()
  const [cursor, move] = useState<{ box: number, point: Point }>()
  const word = words[picture]
  function cancel(e: PointerEvent) {
    if (pen.current?.id !== e.pointerId) return
    pen.current = null
    show(undefined)
  }
  function append(e: PointerEvent) {
    if (pen.current?.id !== e.pointerId) return
    const { points } = pen.current.stroke
    const last = points[points.length - 1]
    const p = point(e)
    if (p.x !== last.x || p.y !== last.y) points.push(p)
    show({ ...pen.current.stroke })
  }
  return <div className="learn-write">
    <div className="learn-sample">
      <Listen picture={picture}/>
      <strong>{word}</strong>
    </div>
    <div className="learn-boxes">
      {[...word].map((letter, box) => {
        const art = strokes.filter(s => s.box === box)
        if (preview?.box === box) art.push(preview)
        return <button key={box} className={missing === box ? 'learn-empty' : ''}
          aria-disabled={solved} aria-label={letter + 'を かく'}
          onPointerDown={e => {
            if (solved || !e.isPrimary || e.button !== 0 || pen.current) return
            e.currentTarget.setPointerCapture(e.pointerId)
            move(undefined)
            const stroke = { box, points: [point(e)] }
            pen.current = { id: e.pointerId, stroke }
            show(stroke)
          }}
          onPointerMove={append}
          onPointerUp={e => {
            if (pen.current?.id !== e.pointerId) return
            append(e)
            update([...strokes, pen.current.stroke])
            cancel(e)
          }}
          onLostPointerCapture={cancel} onPointerCancel={cancel}
          onBlur={() => { move(undefined); if (!pen.current) show(undefined) }}
          onKeyDown={e => {
            if (solved || pen.current) return
            const p = cursor?.point ?? { x: 100, y: 100 }
            if (e.key === 'Escape') { show(undefined); move(undefined); return }
            if (!e.key.startsWith('Arrow')) return
            e.preventDefault()
            const dx = e.key === 'ArrowRight' ? 8 : e.key === 'ArrowLeft' ? -8 : 0
            const dy = e.key === 'ArrowDown' ? 8 : e.key === 'ArrowUp' ? -8 : 0
            const here = { x: Math.min(200, Math.max(0, p.x + dx)), y: Math.min(200, Math.max(0, p.y + dy)) }
            move({ box, point: here })
            if (preview) show({ box, points: [...preview.points, here] })
          }}
          onClick={e => {
            if (e.detail || solved || pen.current) return
            if (preview) { update([...strokes, preview]); show(undefined) }
            else show({ box, points: [cursor?.point ?? { x: 100, y: 100 }] })
          }}>
          {!hidden && <span>{letter}</span>}
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <g stroke="#215eac" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round">
              {art.map(({ points }, i) => <path key={i}
                d={'M' + points.map(p => p.x + ' ' + p.y).join('L') + 'l0.01 0'}/>)}
            </g>
            {cursor?.box === box && <circle cx={cursor.point.x} cy={cursor.point.y} r="5" fill="#bb401b"/>}
          </svg>
        </button>
      })}
    </div>
    <div className="learn-tools">
      <TapButton className="learn-small" onTap={toggle} aria-pressed={!hidden}>
        {hidden ? 'なぞる' : <><span>おてほんを</span>かくす</>}
      </TapButton>
      <TapButton className="learn-small" disabled={!strokes.length || solved} onTap={() => update(strokes.slice(0, -1))}>
        <Icon name="undo"/>もどす
      </TapButton>
      <TapButton className="learn-small primary" disabled={solved} onTap={check}>できた！</TapButton>
    </div>
  </div>
}
