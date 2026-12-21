import { memo, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { Icon } from '../../Icon'
import { play } from '../../sound'
import friends from '../../art/customers.webp'
import { fresh, place, size, target, type Game, type Piece, type Point, type Tool } from './game'
import './blocks.css'

let saved: Game | undefined
const past: Game[] = []
const colors = { blue: 'あお', red: 'あか', green: 'みどり', yellow: 'きいろ' }
const cellArea = (i: number) => (Math.floor(i / size) + 1) + '/' + (i % size + 1) + '/span 1/span 1'
type Drag = { id: number, tool: Tool, start: Point, fromBoard: boolean, moved: boolean }
type Reaction = { text: string, happy: boolean, cleared?: number[] }

function Shape({ piece }: { piece: Piece }) {
  return <span className={'block-shape' + (Math.max(piece.width, piece.height) === 4 ? ' long' : '')} aria-hidden="true"
    style={{ gridTemplateColumns: 'repeat(' + piece.width + ', 1fr)', width: piece.width + 'em' }}>
    {piece.cells.map(({ x, y }, i) =>
      <span key={i} className={'block-tile ' + piece.color} style={{ gridArea: (y + 1) + '/' + (x + 1) }}/>)}
  </span>
}

const Cells = memo(function Cells({ board }: { board: Game['board'] }) {
  return board.map((color, i) => <span key={i} className={'block-tile ' + (color ?? 'empty')}/>)
})

function Friends({ face }: { face: number }) {
  const [failed, setFailed] = useState(false)
  const center = [277, 766, 1256][face]
  return <div className="block-friends" role="img" aria-label={face === 2 ? 'よろこぶ プリンと マフィン' : 'プリンと マフィン'}>
    {failed ? 'プリンと マフィン' : ['purin', 'muffin'].map((name, i) =>
      <svg key={name} className={'block-' + name} aria-hidden="true"
        viewBox={i ? [center - 210, 550, 420, 420].join(' ') : [center - 230, 30, 460, 460].join(' ')}>
        <image href={friends} width="1536" height="1024" onError={() => setFailed(true)}/>
      </svg>)}
  </div>
}

function limit(point: Point, piece?: Piece) {
  return {
    x: Math.max(0, Math.min(size - (piece?.width ?? 1), point.x)),
    y: Math.max(0, Math.min(size - (piece?.height ?? 1), point.y)),
  }
}

export function Blocks() {
  const [game, setGame] = useState(() => saved ?? fresh())
  const [selected, select] = useState<Tool>()
  const [cursor, setCursor] = useState<Point>()
  const [ghost, setGhost] = useState<Point>()
  const [reaction, setReaction] = useState<Reaction>()
  const board = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const drag = useRef<Drag | null>(null)
  const preview = selected !== undefined && cursor ? target(game, selected, cursor) : undefined
  const piece = typeof selected === 'number' ? game.pieces[selected] : undefined

  useEffect(() => { saved = game }, [game])

  useEffect(() => {
    if (!reaction) return
    const timer = window.setTimeout(() => setReaction(undefined), reaction.cleared?.length ? 1800 : 1300)
    return () => window.clearTimeout(timer)
  }, [reaction])

  function cancel() {
    drag.current = null
    setGhost(undefined)
    setCursor(undefined)
    select(undefined)
  }

  function update(next: Game) {
    cancel()
    setGame(next)
    setReaction(undefined)
  }

  function commit(tool: Tool, point: Point) {
    const result = place(game, tool, point)
    if (!result) {
      setReaction({ text: tool === 'star' ? 'うえに のせてね' : 'あいてる ところに！', happy: false })
      return
    }
    past.push(game)
    if (past.length > 12) past.shift()
    update(result.game)
    const gift = !game.star && result.game.star
    const clear = result.cleared.length > 0
    play(clear ? 'win' : gift ? 'bell' : 'pat')
    setReaction({
      text: gift ? 'ほしを どうぞ！' : clear ? 'きえたね！' : 'おけたね！',
      happy: true, cleared: result.cleared,
    })
  }

  function choose(tool: Tool, keyboard = false) {
    setReaction(undefined)
    select(tool)
    play('press')
    if (keyboard) {
      setCursor({ x: 0, y: 0 })
      board.current?.focus({ preventScroll: true })
    }
  }

  function position(e: PointerEvent, tool: Tool) {
    const rect = board.current!.getBoundingClientRect()
    const x = (e.clientX - rect.left) * size / rect.width
    const y = (e.clientY - rect.top) * size / rect.height
    if (x < 0 || x >= size || y < 0 || y >= size) return
    const shape = tool === 'star' ? undefined : game.pieces[tool]
    return limit({
      x: Math.round(x - (shape?.width ?? 1) / 2),
      y: Math.round(y - (shape?.height ?? 1) / 2),
    }, shape)
  }

  function start(e: PointerEvent<HTMLButtonElement>, tool?: Tool) {
    if (drag.current || !e.isPrimary || e.button !== 0) return
    const fromBoard = tool === undefined
    tool ??= selected
    if (tool === undefined) {
      setReaction({ text: 'かたちを えらんでね', happy: false })
      return
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, start: { x: e.clientX, y: e.clientY }, tool, fromBoard, moved: false }
    if (fromBoard) setCursor(position(e, tool))
    else {
      setCursor(undefined)
      choose(tool)
    }
  }

  function move(e: PointerEvent) {
    const active = drag.current
    if (!active || active.id !== e.pointerId) return
    const { clientX: x, clientY: y } = e
    if (!active.moved && Math.hypot(x - active.start.x, y - active.start.y) < 6) return
    active.moved = true
    const point = position(e, active.tool)
    setCursor(point)
    setGhost(point ? undefined : { x, y })
  }

  function end(e: PointerEvent) {
    const active = drag.current
    if (!active || active.id !== e.pointerId) return
    drag.current = null
    setGhost(undefined)
    setCursor(undefined)
    const point = position(e, active.tool)
    if (point) commit(active.tool, point)
    else if (active.moved || active.fromBoard) cancel()
  }

  function keyboard(e: KeyboardEvent) {
    if (drag.current || selected === undefined) return
    const { x, y } = cursor ?? { x: 0, y: 0 }
    switch (e.key) {
      case 'ArrowLeft': setCursor(limit({ x: x - 1, y }, piece)); break
      case 'ArrowRight': setCursor(limit({ x: x + 1, y }, piece)); break
      case 'ArrowUp': setCursor(limit({ x, y: y - 1 }, piece)); break
      case 'ArrowDown': setCursor(limit({ x, y: y + 1 }, piece)); break
      case 'Escape': cancel(); break
      default: return
    }
    e.preventDefault()
  }

  const hint = reaction?.text ?? (selected === 'star' ? 'ここを けそう！'
    : selected !== undefined ? 'どこに おく？' : past.length ? 'いちれつ ならべよう' : 'ここに おこう！')
  const active = selected !== undefined
  return <main className="blocks" tabIndex={-1} aria-label="ぶろっく"
    style={{ '--board-size': size } as CSSProperties}
    onPointerMove={move} onPointerUp={end}
    onPointerCancel={e => { if (drag.current?.id === e.pointerId) cancel() }}
    onLostPointerCapture={e => { if (drag.current?.id === e.pointerId) cancel() }}>
    <a className="round home" href="#/" aria-label="ホーム" onClick={() => play('press')}><Icon name="home"/></a>
    <h1>ぶろっく</h1>
    <button className="round reset" aria-label="やりなおす" onClick={() => {
      cancel()
      dialog.current?.showModal()
    }}><Icon name="reset"/></button>
    <div className="block-play">
      <div className="block-frame">
        <button className="block-board" ref={board} onPointerDown={e => start(e)} onKeyDown={keyboard}
          aria-label={`${size}かける${size}の ばん。やじるしで うごかして エンターで おく`}
          onClick={e => {
            if (e.detail === 0 && !drag.current && selected !== undefined) commit(selected, cursor ?? { x: 0, y: 0 })
          }}>
          <Cells board={game.board}/>
          {preview?.cells.map(i => <span key={i}
            style={{ gridArea: cellArea(i) }}
            className={'block-mark ' + (!preview.valid ? 'blocked' : piece ? 'block-tile ' + piece.color : 'erase')}/>)}
          {reaction?.cleared?.map(i => <span key={i} className="block-pop"
            style={{ gridArea: cellArea(i) }}/>)}
        </button>
      </div>
      <div className={'block-company' + (reaction?.happy ? ' happy' : '')}>
        <div className="block-hint" role="status">{hint}</div>
        <Friends face={reaction?.happy ? 2 : active ? 1 : 0}/>
      </div>
      <div className="block-tray">
        {([0, 1] as const).map(i => <button key={i} aria-pressed={selected === i}
          aria-label={colors[game.pieces[i].color] + 'の ' + game.pieces[i].name}
          onPointerDown={e => start(e, i)} onClick={e => { if (e.detail === 0) choose(i, true) }}>
          <Shape piece={game.pieces[i]}/>
        </button>)}
      </div>
      <div className="block-actions">
        {game.star && <button className="block-gift" aria-label="おほしさま まわりを けす"
          aria-pressed={selected === 'star'} onPointerDown={e => start(e, 'star')}
          onClick={e => { if (e.detail === 0) choose('star', true) }}><span>★</span></button>}
        <button className="block-undo" disabled={!past.length} aria-label="ひとつ もどす"
          onClick={() => { update(past.pop()!); play('press') }}><Icon name="undo"/>もどす</button>
      </div>
    </div>
    {ghost && <span className="block-ghost" style={{ left: ghost.x, top: ghost.y }}>
      {piece ? <Shape piece={piece}/> : <span className="block-gift"/>}
    </span>}
    <dialog ref={dialog} aria-labelledby="reset-blocks">
      <h2 id="reset-blocks">あたらしく はじめる？</h2>
      <form method="dialog">
        <button autoFocus>つづける</button>
        <button onClick={() => { past.length = 0; update(fresh()) }}>はじめから</button>
      </form>
    </dialog>
  </main>
}
