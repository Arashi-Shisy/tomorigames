import { repeat } from '../../tricks'
import { reward } from '../../room/store'
import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { Icon } from '../../Icon'
import { TapButton } from '../../TapButton'
import { play } from '../../sound'
import purin from '../../art/blocks/space-purin.webp'
import muffin from '../../art/blocks/space-muffin.webp'
import { advance, duration, fresh, hit, resume } from './round'
import './shoot.css'

const saved = fresh()

export function Shoot() {
  const [game] = useState(() => saved)
  const [, refresh] = useReducer(n => n + 1, 0)
  const field = useRef<HTMLDivElement>(null)
  const restart = useRef<HTMLButtonElement>(null)
  const [grid, resize] = useState({ cols: 1, rows: 1 })
  const capacity = grid.cols * grid.rows
  const running = game.mode === 'running'
  const done = game.mode === 'done'
  const paused = game.mode === 'paused'
  const seconds = Math.ceil((duration - game.elapsed) / 1000)

  useLayoutEffect(() => {
    const board = field.current!
    function measure() {
      const size = Math.max(68, Math.min(board.clientWidth / 10, board.clientHeight / 5))
      resize({ cols: Math.max(1, Math.floor(board.clientWidth / size)),
        rows: Math.max(1, Math.floor(board.clientHeight / size)) })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(board)
    measure()
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!running) return
    function tick() {
      if (game.mode !== 'running') return
      advance(game, performance.now(), capacity)
      if (game.mode !== 'running') {
        if (game.score > 0) reward('shoot')
        play('win')
      }
      refresh()
    }
    function pauseHidden() {
      if (document.hidden && game.mode === 'running') {
        game.mode = 'paused'
        refresh()
      }
    }
    tick()
    const timer = window.setInterval(tick, 50)
    document.addEventListener('visibilitychange', pauseHidden)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', pauseHidden)
      if (game.mode === 'running' && !field.current) game.mode = 'paused'
    }
  }, [running, capacity, game])

  useEffect(() => {
    if (done || paused) restart.current?.focus({ preventScroll: true })
  }, [done, paused])

  function start() {
    if (!paused) Object.assign(game, fresh(game.best))
    resume(game, performance.now())
    advance(game, performance.now(), capacity)
    refresh()
    play('press')
  }
  const surprise = useRef(repeat('shoot', 4, 3500))
  function fire(index: number, id: number) {
    const points = hit(game, index, id, performance.now())
    if (!points) return
    surprise.current()
    play(points === 30 ? 'coin' : 'pat')
    refresh()
  }
  return <main className="shoot" tabIndex={-1} aria-label="うちゅうまとあて">
    <TapButton className="round home" aria-label="ホーム" onTap={() => {
      if (running) game.mode = 'paused'
      location.hash = '#/'
    }}><Icon name="home"/></TapButton>
    <header>
      <span role="timer">{seconds}びょう</span>
      <output aria-live="off">{game.score}てん</output>
      {running && <TapButton className="shoot-stop" aria-label="とめる" onTap={() => {
        game.mode = 'paused'
        refresh()
      }}><i/></TapButton>}
    </header>
    <div className="shoot-clock"><div style={{ width: seconds / 30 * 100 + '%' }}/></div>
    <div className="shoot-field" ref={field} style={{
      gridTemplateColumns: 'repeat(' + grid.cols + ',1fr)', gridTemplateRows: 'repeat(' + grid.rows + ',1fr)',
    }}>
      {running && Array.from(game.slots, ([index, target]) => {
        const area = { gridArea: (1 + Math.floor(index / grid.cols)) + '/' + (1 + index % grid.cols) }
        if (target.hit) return <b className="shoot-hit" style={area} key={target.id}>+{target.points}</b>
        return <button key={target.id} className={'shoot-disc' + (target.points === 30 ? ' gold' : '')}
          style={area} aria-label={target.points + 'てんの まと'}
          onPointerDown={e => {
            if (e.button !== 0) return
            e.preventDefault()
            fire(index, target.id)
          }}
          onClick={e => { if (!e.detail) fire(index, target.id) }}/>
      })}
      {!running && <section className="shoot-menu">
        <h1>{done ? 'やったね！' : paused ? 'ひとやすみ' : 'うちゅうまとあて'}</h1>
        {done ? <><strong>{game.score}てん</strong><span>さいこう {game.best}てん</span></> :
          <div className="shoot-guide">
            <i className="shoot-disc"/>10てん
            <i className="shoot-disc gold"/>30てん
          </div>}
        <button ref={restart} className="shoot-start" onClick={start}>
          <Icon name="play"/>{done ? 'もういちど' : paused ? 'つづける' : 'スタート'}
        </button>
        {paused && <TapButton className="shoot-again" onTap={() => {
          Object.assign(game, fresh(game.best))
          refresh()
        }}>はじめから</TapButton>}
      </section>}
    </div>
    <footer key={game.score}>
      <img src={purin} alt="プリン"/>
      <span>{done ? 'すごい！ がんばったね' : !running ? 'まとを タッチ！'
        : seconds <= 10 ? 'ラストスパート！' : seconds <= 20 ? 'どんどん いこう！' : 'いっぱい あてよう！'}</span>
      <img src={muffin} alt="マフィン"/>
    </footer>
  </main>
}
