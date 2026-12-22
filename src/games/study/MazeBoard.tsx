import { useRef, useSyncExternalStore, type PointerEvent } from 'react'
import purin from '../../art/kindergarten/purin.webp'
import muffin from '../../art/kindergarten/muffin-hi.webp'
import { route, walk, type Maze } from './maze'
import { play } from '../../sound'

// Transpose the display only, keeping the path and hint valid across rotations.
const narrow = window.matchMedia('(max-width: 736px), (orientation: portrait)')
function subscribe(update: () => void) {
  narrow.addEventListener('change', update)
  return () => narrow.removeEventListener('change', update)
}

type Props = {
  maze: Maze, trail: number[], hint: boolean, solved: boolean,
  onMove: (trail: number[]) => void, blocked: () => void
}
export function MazeBoard({ maze, trail, hint, solved, onMove, blocked }: Props) {
  const pointer = useRef<number | null>(null)
  const board = useRef<HTMLDivElement>(null)
  const { rows, cols, paths } = maze
  const vertical = useSyncExternalStore(subscribe, () => narrow.matches)
  const width = vertical ? rows : cols
  const height = vertical ? cols : rows
  const right = vertical ? cols : 1
  const down = vertical ? 1 : cols
  const current = trail[trail.length - 1]
  const goal = paths.length - 1
  const next = hint ? route(maze, current)[1] : undefined

  function move(i: number, warn: boolean) {
    if (solved || i === current) return
    const result = walk(maze, trail, i)
    if (result === trail) {
      if (warn) blocked()
    } else {
      play('pat')
      onMove(result)
    }
  }
  function point(e: PointerEvent, warn: boolean) {
    const rect = e.currentTarget.getBoundingClientRect()
    const col = Math.floor((e.clientX - rect.left) * width / rect.width)
    const row = Math.floor((e.clientY - rect.top) * height / rect.height)
    if (col >= 0 && col < width && row >= 0 && row < height) move(row * down + col * right, warn)
  }
  function stop(e: PointerEvent) {
    if (e.pointerId === pointer.current) pointer.current = null
  }

  return <div className={'learn-maze' + (vertical && cols === 11 ? ' tall' : '')} ref={board}
    style={{ gridTemplateColumns: 'repeat(' + width + ', 1fr)', gridTemplateRows: 'repeat(' + height + ', 1fr)',
      gridAutoFlow: vertical ? 'column' : 'row' }}
    role="group" aria-label="めいろ。やじるしでも うごくよ"
    onPointerDown={e => {
      if (!e.isPrimary || e.button !== 0 || pointer.current !== null) return
      pointer.current = e.pointerId
      e.currentTarget.setPointerCapture(e.pointerId)
      point(e, true)
    }}
    onPointerMove={e => { if (e.pointerId === pointer.current) point(e, false) }}
    onLostPointerCapture={stop} onPointerUp={stop} onPointerCancel={stop}
    onKeyDown={e => {
      const delta: Record<string, number> = { ArrowUp: -down, ArrowDown: down, ArrowLeft: -right, ArrowRight: right }
      const step = delta[e.key]
      if (!step || solved) return
      e.preventDefault()
      if (!paths[current].includes(current + step)) { blocked(); return }
      move(current + step, true)
      board.current?.querySelectorAll('button')[current + step].focus({ preventScroll: true })
    }}>
    {paths.map((links, i) => {
      const row = vertical ? i % cols : Math.floor(i / cols)
      const col = vertical ? Math.floor(i / cols) : i % cols
      const wallRight = col !== width - 1 && !links.includes(i + right)
      const wallBottom = row !== height - 1 && !links.includes(i + down)
      const text = i === current ? 'プリン' : i === goal ? 'マフィン' : (row + 1) + 'だんめ ' + (col + 1) + 'ばん'
      return <button key={i} tabIndex={i === current ? 0 : -1} aria-label={text}
        className={i === next ? 'learn-step' : trail.includes(i) ? 'learn-visited' : ''}
        onClick={e => { if (e.detail === 0) move(i, true) }}>
        {i === current && <img src={purin} alt="プリン" draggable={false}/>}
        {i === goal && <img src={muffin} alt="マフィン" draggable={false}/>}
        {wallRight && <i className="wall-right"/>}
        {wallBottom && <i className="wall-bottom"/>}
      </button>
    })}
  </div>
}
