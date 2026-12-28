import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { Icon } from './Icon'
import { Avatar, GiftIcon, Picture, Wallet } from './room/Art'
import { Meters } from './room/Stage'
import { PlayerButton } from './room/Login'
import { move as saveMove, useRoom } from './room/store'
import { gifts, isFood, residents, type Gift } from './room/model'
import { guestRoom, type Guest } from './room/guests'
import type { Household } from './room/useGuests'
import { play } from './sound'
import logo from './art/logo.webp'
import { drawing, height, places, route, street, Streets, width } from './Streets'
import './town.css'

type Point = { x: number, y: number }
// Re-enter the street outside the last destination, including after a mini-game.
let pendingVisit: { who: Guest, gift: boolean } | undefined
let position = { x: width / 2, y: street(width / 2,0) + 44 }
const walks: [Guest,number,number,number,number,number][] = [
  // Neighbor, street, endpoints, seconds per crossing, initial progress.
  ['purin',0,850,1500,32,.74], ['muffin',0,1750,2400,23,.18],
  ['elephant',1,150,1140,52,.59], ['koala',1,1240,2010,34,.28], ['zebra',1,2120,3090,41,.6],
]
const paths = walks.map(([who,row,from,to,seconds,progress]) => ({
  who, style: {
    offsetPath:'path("'+route(row,from,to)+'")', offsetDistance:progress*100+'%',
    animationDuration:seconds+'s', animationDelay:-progress*seconds+'s',
  },
}))

const clamp = (value: number, low: number, high: number) => Math.max(low,Math.min(high,value))
const motion = matchMedia('(prefers-reduced-motion: reduce)')

export function Town({ house }: { house: Household }) {
  const { room, name } = useRoom()
  const viewport = useRef<HTMLDivElement>(null)
  const map = useRef<HTMLDivElement>(null)
  const invite = useRef<HTMLDialogElement>(null)
  const [reduced, reduce] = useState(motion.matches)
  const [guest, select] = useState<Guest>(pendingVisit?.who ?? 'purin')
  const [giving, give] = useState(false)
  const [busy, lock] = useState(false)
  const [reply, say] = useState('')
  useEffect(() => {
    if (!pendingVisit) return
    const { gift } = pendingVisit
    pendingVisit = undefined
    if (name) {
      give(gift)
      invite.current?.showModal()
    }
  }, [name])
  const [scale, resize] = useState(1)
  const [tomori, move] = useState(position)
  const [dragging, drag] = useState(false)
  const [hint, showHint] = useState(false)
  useEffect(() => {
    if (!hint) return
    const timer = window.setTimeout(() => showHint(false), 2600)
    return () => clearTimeout(timer)
  }, [hint])
  const [arrival, aim] = useState<string>()
  const [walking, walk] = useState(false)
  const pointer = useRef<{ id: number, origin: Point, dx: number, dy: number, clientX: number, clientY: number } | null>(null)
  const [ends, setEnds] = useState({ left:false, right:false })
  const [away, setAway] = useState(false)

  function limits() {
    const node = viewport.current!
    const left = node.scrollLeft < 2
    const right = node.scrollWidth - node.clientWidth - node.scrollLeft < 2
    setEnds(old => old.left === left && old.right === right ? old : { left, right })
    const x = position.x * scale - node.scrollLeft
    const y = position.y * scale - node.scrollTop
    setAway(x < 32 || x > node.clientWidth - 32 || y < 32 || y > node.clientHeight + 32)
  }
  useLayoutEffect(() => {
    const node = viewport.current!
    const observer = new ResizeObserver(() => {
      resize(Math.max(.74, node.clientHeight / height, node.clientWidth / width))
    })
    const onMotion = () => reduce(motion.matches)
    observer.observe(node)
    motion.addEventListener('change', onMotion)
    return () => {
      observer.disconnect()
      motion.removeEventListener('change', onMotion)
    }
  }, [])
  useLayoutEffect(() => {
    const node = viewport.current!
    node.scrollTo(position.x * scale - node.clientWidth / 2, position.y * scale - node.clientHeight / 2)
    limits()
  }, [scale])

  function pan(delta: number) {
    const node = viewport.current!
    node.scrollBy({ left: delta * node.clientWidth * .78, behavior: motion.matches ? 'instant' : 'smooth' })
  }
  function locate() {
    const node = viewport.current!
    node.scrollTo({ left:position.x*scale - node.clientWidth/2,
      top:position.y*scale - node.clientHeight/2, behavior:reduced ? 'instant' : 'smooth' })
  }
  function point(event: {clientX:number,clientY:number}) {
    const rect = map.current!.getBoundingClientRect()
    return { x:(event.clientX - rect.left)/scale, y:(event.clientY - rect.top)/scale }
  }
  function doorway(event: {clientX:number,clientY:number}) {
    const target = document.elementsFromPoint(event.clientX,event.clientY)
      .find(node => node instanceof HTMLElement && node.dataset.place)
    return target instanceof HTMLElement ? target.dataset.place : undefined
  }
  function go({ x,y }: Point) {
    position = { x:clamp(x,65,width-65), y:clamp(y,174,height-22) }
    move(position)
    limits()
  }
  function enter(id: string) {
    const place = places.find(p => p.id === id)!
    position = { x:place.x, y:street(place.x,place.row)+44 }
    play('press')
    location.hash = '#/' + id
  }
  function begin(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0 || pointer.current) return
    const {x,y} = point(event)
    pointer.current = { id:event.pointerId, origin:tomori, dx:tomori.x-x, dy:tomori.y-y,
      clientX:event.clientX, clientY:event.clientY }
    event.currentTarget.setPointerCapture(event.pointerId)
    walk(false)
    showHint(false)
    drag(true)
  }
  function follow(event: PointerEvent<HTMLButtonElement>) {
    const held = pointer.current
    if (held?.id !== event.pointerId) return
    held.clientX = event.clientX
    held.clientY = event.clientY
    placeHeld()
  }
  function placeHeld() {
    const held = pointer.current
    if (!held) return
    const {x,y} = point(held)
    go({ x:x+held.dx, y:y+held.dy })
    aim(doorway(held))
  }
  // Continue panning even when the finger stops moving at the screen edge.
  useLayoutEffect(() => {
    if (!dragging) return
    const node = viewport.current!
    let frame: number
    let last = performance.now()
    function tick(now: number) {
      const held = pointer.current
      if (!held) return
      const edge = held.clientX < 42 ? -1 : held.clientX > node.clientWidth - 42 ? 1 : 0
      if (edge) {
        const before = node.scrollLeft
        node.scrollLeft += edge * Math.min(32,now-last) * .45
        if (node.scrollLeft !== before) placeHeld()
      }
      last = now
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [dragging, scale])

  function finish(event: PointerEvent<HTMLButtonElement>) {
    const held = pointer.current
    if (held?.id !== event.pointerId) return
    pointer.current = null
    drag(false)
    aim(undefined)
    const {x,y} = point(event)
    if (event.type !== 'pointerup') {
      go(held.origin)
      locate()
      return
    }
    if (Math.hypot(x + held.dx - held.origin.x, y + held.dy - held.origin.y) < 8) {
      go(held.origin)
      showHint(true)
      return
    }
    const id = doorway(event)
    if (id) return enter(id)
    go({ x:x+held.dx, y:y+held.dy })
    const screenX = position.x * scale - viewport.current!.scrollLeft
    if (screenX < 115 || screenX > viewport.current!.clientWidth - 115) locate()
  }

  const friend = residents[guest]
  const bag = (Object.keys(gifts) as Gift[]).filter(item => room.bag[item])
  async function present(item: Gift) {
    if (busy) return
    lock(true)
    const ok = await saveMove({ action:'give', item, target:guest })
    lock(false)
    give(false)
    if (ok) play('win')
    say(ok ? (item === friend.food ? friend.yum : isFood(item) ? 'おいしい！' : friend.thanks) : 'もういちど えらんでね')
  }
  return <main className="town" tabIndex={-1} aria-label="みんなの まち">
    <div ref={viewport} className="town-scroll" onScroll={limits}>
      <div style={{width:width*scale,height:height*scale,overflow:'clip'}}>
        <div ref={map} className="town-map" style={{width,height,transform:'scale('+scale+')'}}
          onClick={event => {
            if (event.target !== event.currentTarget) return
            const target = point(event)
            if (target.y < 165) return
            showHint(false)
            walk(!reduced)
            go(target)
          }}>
          <Streets/>
          {places.map(({id,title,x,y}) =>
            <button key={id} className="facility" style={{left:x,top:y}} data-place={id} data-arriving={id === arrival}
              onClick={() => enter(id)}>
              <img src={drawing(id)} alt="" draggable={false}/>
              <span>{title}</span>
            </button>)}
          {paths.map(({who,style}) => !guestRoom(house.groups,who) &&
            <button key={who} data-who={who} className="neighbor" aria-label={residents[who].name + 'を よぶ'}
              style={style}
              onClick={() => { play('giggle'); select(who); invite.current?.showModal() }}>
              <Avatar who={who} pose={reduced ? 'wait' : 'walk'} outfit={room.outfits?.[who]}/>
            </button>)}
          <button className="traveler" data-dragging={dragging} data-walking={walking}
            style={{left:tomori.x,top:tomori.y}} aria-label="ともりを うごかす"
            onClick={event => { if (event.detail === 0) showHint(true) }}
            onTransitionEnd={() => walk(false)}
            onPointerDown={begin} onPointerMove={follow} onPointerUp={finish} onPointerCancel={finish}
            onLostPointerCapture={finish}
            onKeyDown={event => {
              if (!event.key.startsWith('Arrow')) return
              event.preventDefault()
              go({ x:tomori.x + (event.key === 'ArrowRight' ? 50 : event.key === 'ArrowLeft' ? -50 : 0),
                y:tomori.y + (event.key === 'ArrowDown' ? 50 : event.key === 'ArrowUp' ? -50 : 0) })
              const traveler = event.currentTarget
              requestAnimationFrame(() => traveler.scrollIntoView({block:'nearest',inline:'nearest'}))
            }}>
            {hint && <span className="drag-hint">{name && <Meters room={room} who="tomori"/>}ひっぱってね！</span>}
            <Avatar who="tomori" pose={dragging || walking ? 'walk' : 'wait'} outfit={room.outfits?.tomori}/>
          </button>
        </div>
      </div>
    </div>
    <h1><img src={logo} alt="ともりGames"/></h1>
    <div className="town-account"><PlayerButton/>{name && <Wallet/>}</div>
    {away && !dragging && <button className="round town-locate" aria-label="ともりの ところへ"
      onClick={locate}>
      <Avatar who="tomori" outfit={room.outfits?.tomori}/>
    </button>}
    <a href="#/games" className="town-games"><Icon name="play"/>ゲーム</a>
    {[-1,1].map(delta =>
      <button key={delta} className={'round town-pan ' + (delta < 0 ? 'prev' : 'next')}
        disabled={delta < 0 ? ends.left : ends.right} onClick={() => pan(delta)}
        aria-label={delta < 0 ? 'ひだりへ' : 'みぎへ'}><Icon name="next"/></button>)}
    <dialog ref={invite} onClose={() => { give(false); say('') }}
      onCancel={event => { if (busy) event.preventDefault() }} className="room-panel album town-invite" aria-label={friend.name + 'と あそぶ'}>
      <header><h2>{friend.name}</h2><button disabled={busy} onClick={() => invite.current?.close()}>とじる</button></header>
      {name ? <Meters room={room} who={guest}/> : <a className="meter-login" href="#/login"
        onClick={() => { pendingVisit = { who:guest, gift:false } }}>おなまえを えらんで ようすを みる</a>}
      {giving ? <>
        <p>{bag.length ? friend.name + 'に なにを あげる？' : 'プレゼントが ないよ'}</p>
        <div className="street-gifts">
          {bag.map(item => <button key={item} disabled={busy} onClick={() => present(item)}>
            <Picture item={item}/>{gifts[item].name} × {room.bag[item]}
          </button>)}
        </div>
        <div className="album-tools">
          <button disabled={busy} onClick={() => give(false)}>もどる</button>
          {!bag.length && <button onClick={() => enter('shop')}>おみせへ</button>}
        </div>
      </> : <>
      <Avatar who={guest} pose="smile" outfit={room.outfits?.[guest]}/>
      <p role="status">{reply}</p>
      <div className="album-tools">
        <button onClick={() => {
          play('press')
          if (name) give(true)
          else {
            pendingVisit = { who:guest, gift:true }
            location.hash = '#/login'
          }
        }}><GiftIcon/>プレゼント</button>
        <button onClick={() => { house.call(guest); enter('room') }}>
          <Icon name="home"/>おうちに よぶ
        </button>
        <button onClick={() => enter(friend.game)}><Icon name="play"/>{friend.ask}</button>
      </div>
      </>}
    </dialog>
  </main>
}
