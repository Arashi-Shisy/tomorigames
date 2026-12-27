import { trick } from '../../tricks'
import { reward } from '../../room/store'
import { memo, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { Icon } from '../../Icon'
import { TapButton } from '../../TapButton'
import { play } from '../../sound'
import friends from '../../art/customers.webp'
import lights from '../../art/blocks/lights.webp'
import { fresh, openGift, place, size, target, type Game, type Piece, type Point, type Tool } from './game'
import { GiftHint, gifts, Holding } from './Gifts'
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

function Friends({ face, costumes, children }: {
  face: number, costumes?: { purin: string, muffin: string } | null, children?: ReactNode
}) {
  const [failed, setFailed] = useState(false)
  const [failedCostume, setFailedCostume] = useState<string>()
  const center = [277, 766, 1256][face]
  function friend(muffin: boolean) {
    const name = muffin ? 'マフィン' : 'プリン'
    const costume = muffin ? costumes?.muffin : costumes?.purin
    if (costume && failedCostume !== costumes?.purin) {
      return <img className={muffin ? 'block-muffin' : 'block-purin'} src={costume}
        alt={name} draggable={false} onError={() => setFailedCostume(costumes?.purin)}/>
    }
    if (failed) return <span>{name}</span>
    return <svg className={muffin ? 'block-muffin' : 'block-purin'} role="img"
      aria-label={face === 2 ? 'よろこぶ ' + name : name}
      viewBox={muffin ? [center - 210, 550, 420, 420].join(' ') : [center - 230, 30, 460, 460].join(' ')}>
      <image href={friends} width="1536" height="1024" onError={() => setFailed(true)}/>
    </svg>
  }
  return <div className="block-friends">
    {children ?? friend(false)}
    {friend(true)}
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
  const piece = selected === undefined ? undefined : game.pieces[selected]
  const gift = game.effect ? null : game.gift
  const theme = game.effect && gifts[game.effect.gift]
  const upcoming = gifts[game.gift ?? game.nextGift]

  useEffect(() => { saved = game }, [game])

  useEffect(() => {
    for (const src of [lights, upcoming.held, upcoming.icon, upcoming.scene, ...Object.values(upcoming.costumes ?? {})]) {
      if (!src) continue
      const image = new Image()
      image.src = src
    }
  }, [upcoming])

  useEffect(() => {
    const effect = game.effect
    if (!effect) return
    const timer = window.setTimeout(() => {
      setGame(current => current.effect === effect ? { ...current, effect: null } : current)
    }, Math.max(0, effect.until - Date.now()))
    return () => window.clearTimeout(timer)
  }, [game.effect])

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
      setReaction({ text: 'あいてる ところに！', happy: false })
      return
    }
    past.push(game)
    if (past.length > 12) past.shift()
    if (result.lineCount > 1) trick('blocks')
    if (result.lineCount) reward('blocks')
    update(result.game)
    const present = !game.effect && !game.gift && result.game.gift
    play(result.points ? 'win' : present ? 'bell' : 'pat')
    setReaction({
      text: result.points ? `${result.lineCount}れつ！ +${result.points}てん` : 'おけたね！',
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
    const shape = game.pieces[tool]
    return limit({
      x: Math.round(x - shape.width / 2),
      y: Math.round(y - shape.height / 2),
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
    if (fromBoard) {
      setReaction(undefined)
      setCursor(position(e, tool))
    }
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

  function celebrate() {
    if (!gift || drag.current) return
    setGame(openGift(game, Date.now()))
    setReaction({ text: gifts[gift].effect + '！', happy: true })
    play('win')
  }

  const active = selected !== undefined
  const hint = reaction?.text ?? (active ? 'どこに おく？' : theme ? theme.effect + '！'
    : past.length ? 'いちれつ ならべよう' : 'ここに おこう！')
  return <main className="blocks" data-effect={game.effect?.gift} tabIndex={-1} aria-label="ぶろっく"
    style={{ '--board-size': size, '--lights': 'url(' + lights + ')' } as CSSProperties}
    onPointerMove={move} onPointerUp={end}
    onPointerCancel={e => { if (drag.current?.id === e.pointerId) cancel() }}
    onLostPointerCapture={e => { if (drag.current?.id === e.pointerId) cancel() }}>
    {theme?.scene && <div className="block-scenery" aria-hidden="true"
      style={{ backgroundImage: 'url(' + theme.scene + ')' }}/>}
    <TapButton className="round home" aria-label="ホーム" onTap={() => {
      play('press')
      location.hash = '#/'
    }}><Icon name="home"/></TapButton>
    <output className="block-score" aria-label="ごうけい" aria-atomic="true">
      <span key={game.score}>{game.score}<small>てん</small></span>
      {game.effect?.gift === 'star' && <b>2ばい</b>}
    </output>
    <h1>ぶろっく</h1>
    <TapButton className="round reset" aria-label="やりなおす" onTap={() => {
      cancel()
      dialog.current?.showModal()
    }}><Icon name="reset"/></TapButton>
    <div className="block-play">
      <div className="block-frame">
        <button className="block-board" ref={board} onPointerDown={e => start(e)} onKeyDown={keyboard}
          aria-label={`${size}かける${size}の ばん。やじるしで うごかして エンターで おく`}
          onClick={e => {
            if (e.detail === 0 && !drag.current && selected !== undefined) commit(selected, cursor ?? { x: 0, y: 0 })
          }}>
          <Cells board={game.board}/>
          {piece && preview?.cells.map(i => <span key={i}
            style={{ gridArea: cellArea(i) }}
            className={'block-mark ' + (preview.valid ? 'block-tile ' + piece.color : 'blocked')}/>)}
          {reaction?.cleared?.map(i => <span key={i} className="block-pop"
            style={{ gridArea: cellArea(i), animationDelay: (i % size + Math.floor(i / size)) * 18 + 'ms' }}/>)}
        </button>
      </div>
      <div className={'block-company' + (reaction?.happy ? ' happy' : '')}>
        <div className="block-hint" role="status" aria-atomic="true">
          {gift && !active && !reaction?.cleared?.length ? <GiftHint gift={gift}/> : hint}
        </div>
        <Friends face={reaction?.happy ? 2 : active ? 1 : 0} costumes={theme?.costumes}>
          {gift && <TapButton className="block-purin block-gift" onTap={celebrate}
            aria-label={`プリンの ${gifts[gift].name}。タッチで ${gifts[gift].effect}`}>
            <Holding key={gift} gift={gift}/>
          </TapButton>}
        </Friends>
      </div>
      <div className="block-tray">
        {([0, 1] as const).map(i => <button key={i} aria-pressed={selected === i}
          aria-label={colors[game.pieces[i].color] + 'の ' + game.pieces[i].name}
          onPointerDown={e => start(e, i)} onClick={e => { if (e.detail === 0) choose(i, true) }}>
          <Shape piece={game.pieces[i]}/>
        </button>)}
      </div>
      <div className="block-actions">
        <TapButton className="block-undo" disabled={!past.length} aria-label="ひとつ もどす"
          onTap={() => { update(past.pop()!); play('press') }}><Icon name="undo"/>もどす</TapButton>
      </div>
    </div>
    {ghost && piece && <span className="block-ghost" style={{ left: ghost.x, top: ghost.y }}>
      <Shape piece={piece}/>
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
