import { trick } from '../../tricks'
import { remember } from '../../room/store'
import { useRef, useState, type PointerEvent } from 'react'
import { Icon } from '../../Icon'
import { TapButton } from '../../TapButton'
import { play } from '../../sound'
import { Pupils, Room, type Lesson } from './Classroom'
import { names, type Stroke, type Pupil } from './day'

const chalk = {
  しろ: '#fffdf4', きいろ: '#ffe467', ピンク: '#ff9eac', みずいろ: '#8ee9ff', みどり: '#aeff85',
}
const width = 600, height = 400
const within = (v: number, high: number) => Math.max(0, Math.min(high, Math.round(v)))
type Point = { x: number, y: number }
function point(e: PointerEvent) {
  const rect = e.currentTarget.getBoundingClientRect()
  return { x: within((e.clientX - rect.left) * width / rect.width, width),
    y: within((e.clientY - rect.top) * height / rect.height, height) }
}
const dot = ({ x, y }: Point) => 'M' + x + ' ' + y + 'l.1 0'
const line = ({ x, y }: Point) => 'L' + x + ' ' + y

export function Art({ strokes, cursor }: { strokes: Stroke[], cursor?: Point }) {
  return <svg viewBox="0 0 600 400" preserveAspectRatio="none" aria-hidden="true" className="kg-art">
    <g fill="none" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round">
      {strokes.map((stroke, i) => <path key={i} d={stroke.path} stroke={stroke.color}/>)}
      {cursor && <circle cx={cursor.x} cy={cursor.y} r="14" stroke="white" strokeWidth="4"/>}
    </g>
  </svg>
}

export function Drawing(lesson: Lesson) {
  const { day, change } = lesson
  const [color, choose] = useState(chalk.しろ)
  const [path, draw] = useState('')
  const [cursor, move] = useState<Point>()
  const pen = useRef<number | undefined>(undefined)
  const art = day.art
  const [saved, setSaved] = useState<Stroke[]>()
  function add(stroke: Stroke, id?: Pupil) {
    const used = new Set(art.map(s => s.color))
    if (used.size === 4 && !used.has(stroke.color)) trick('art')
    change({ art: [...art, stroke] }, id ? { who: id, text: names[id] + 'も かいたよ！', sound: 'coin' }
      : !art.length ? { text: 'せんせい、じょうず！', who: 'both', sound: 'pat' } : undefined)
  }
  function help(id: Pupil) {
    const x = Math.round(80 + Math.random() * 430), y = Math.round(80 + Math.random() * 240)
    const mark = id === 'purin' ? 'm0 54 l-52 -54 c-36 -50 22 -81 52 -36 c32 -44 84 -14 52 36 z'
      : 'm0 -62 l18 39 44 5 -32 31 8 44 -38 -21 -38 21 8 -44 -32 -31 44 -5z'
    add({ color: id === 'purin' ? chalk.ピンク : chalk.きいろ, path: 'M' + x + ' ' + y + mark }, id)
  }
  function stop(e: PointerEvent) {
    if (pen.current !== e.pointerId) return
    pen.current = undefined
    draw('')
  }
  return <Room lesson={lesson} hint="ゆびで かこう！ ふたりも かくよ"
    tools={<>
      {Object.entries(chalk).map(([name, ink]) => <TapButton key={ink} className="kg-chalk"
        aria-label={name} aria-pressed={ink === color} onTap={() => { choose(ink); play('press') }}>
        <span style={{ backgroundColor: ink }}/>
      </TapButton>)}
      <TapButton className="kg-action" disabled={!art.length || saved === art}
        onTap={async () => {
          if (await remember({ kind: 'drawing', strokes: art })) { setSaved(art); play('win') }
        }}>{saved === art ? 'のこしたよ' : 'のこす'}</TapButton>
      <TapButton className="kg-action" aria-label="ひとつ もどす" disabled={!art.length}
        onTap={() => { change({ art: art.slice(0, -1) }); play('pat') }}><Icon name="undo"/>もどす</TapButton>
    </>}>
    <Pupils lesson={lesson} onTap={help} label={() => 'に かいてもらう'}>
      <div className="kg-board">
        <button aria-label="こくばん。やじるしで うごかして、エンターで かく"
          onPointerDown={e => {
            if (e.button !== 0 || !e.isPrimary || pen.current !== undefined) return
            e.currentTarget.setPointerCapture(e.pointerId)
            move(undefined)
            pen.current = e.pointerId
            draw(dot(point(e)))
          }}
          onPointerMove={e => {
            if (e.pointerId !== pen.current) return
            const next = point(e)
            draw(current => current + line(next))
          }}
          onPointerUp={e => {
            if (pen.current !== e.pointerId) return
            add({ color, path: path + line(point(e)) })
            stop(e)
          }}
          onPointerCancel={stop} onLostPointerCapture={stop}
          onBlur={() => { move(undefined); if (pen.current === undefined) draw('') }}
          onKeyDown={e => {
            if (pen.current !== undefined) return
            const here = cursor ?? { x: 300, y: 200 }
            if (e.key === 'Escape') { draw(''); move(undefined); return }
            if (!e.key.startsWith('Arrow')) return
            e.preventDefault()
            const next = { x: within(here.x + (e.key === 'ArrowLeft' ? -16 : e.key === 'ArrowRight' ? 16 : 0), width),
              y: within(here.y + (e.key === 'ArrowUp' ? -16 : e.key === 'ArrowDown' ? 16 : 0), height) }
            move(next)
            if (path) draw(path + line(next))
          }}
          onClick={e => {
            if (e.detail || pen.current !== undefined) return
            const here = cursor ?? { x: 300, y: 200 }
            move(here)
            if (path) { add({ color, path }); draw('') }
            else draw(dot(here))
          }}>
          <Art strokes={path ? [...art, { color, path }] : art} cursor={cursor}/>
        </button>
      </div>
    </Pupils>
  </Room>
}
