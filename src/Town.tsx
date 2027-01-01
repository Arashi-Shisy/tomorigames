import { giftResponse } from './room/careWants'
import { type Building } from './room/economy'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Icon } from './Icon'
import { Avatar, GiftIcon, Picture, Wallet } from './room/Art'
import { StockPicture } from './room/Album'
import { CareSigns, CareWishes, careLabel } from './room/CareSigns'
import { Meters } from './room/Stage'
import { PlayerButton } from './room/Login'
import { move as saveMove, useRoom } from './room/store'
import { gifts, residents, type Gift } from './room/model'
import { guestRoom, neighbors, type Guest } from './room/guests'
import type { Household } from './room/useGuests'
import { play } from './sound'
import logo from './art/logo.webp'
import { activity, advanceDay, type Routine } from './room/townLife'
import { doorstep } from './streetsMap'
import { drawing, height, places, street, Streets, width } from './Streets'
import './town.css'

type Point = { x: number, y: number }
// Re-enter the street outside the last destination, including after a mini-game.
let pendingVisit: { who: Guest, gift: boolean } | undefined
let riding = false

function Car() {
  return <svg viewBox="0 0 160 88" aria-hidden="true" stroke="#713821" strokeWidth="4.5" strokeLinejoin="round">
    <path fill="#a0edff" d="M108 38 96 6q15 2 27 30Z"/>
    <path fill="#ff7864" d="M7 56V35q0-13 13-13h12l12 11h77q29 0 31 21v6q0 8-12 8H19Q7 68 7 56Z"/>
    <path stroke="#ffc6a5" fill="none" strokeLinecap="round" d="M21 42h102"/>
    <rect x="4" y="55" width="152" height="12" rx="6" fill="#ffd766"/>
    <ellipse cx="146" cy="47" rx="7" ry="9" fill="#ffface"/>
    {[36,120].map(x => <g key={x}><circle cx={x} cy="65" r="19" fill="#624a52"/><circle cx={x} cy="65" r="9" fill="#fff7de"/></g>)}
  </svg>
}

let position = { x: 1980, y: street(1980,0) + 44 }
function travelStyle(person:Routine, reduced:boolean, mounted:number):CSSProperties {
  const {walk,stop,until} = person
  if (walk && !reduced) return {
    offsetPath:'path("'+walk.path+'")',
    animationDuration:walk.duration+'ms',
    animationDelay:Math.min(0,until-walk.duration-mounted)+'ms',
  }
  const {x,row} = doorstep(stop)
  return { left:x,top:street(x,row)+40,translate:'-50% -100%' }
}

const clamp = (value: number, low: number, high: number) => Math.max(low,Math.min(high,value))
const motion = matchMedia('(prefers-reduced-motion: reduce)')

export function Town({ house, day, updateDay }: {
  house: Household, day:Routine[], updateDay:(day:Routine[]) => void
}) {
  const { room, name } = useRoom()
  const viewport = useRef<HTMLDivElement>(null)
  const map = useRef<HTMLDivElement>(null)
  const invite = useRef<HTMLDialogElement>(null)
  const [reduced, reduce] = useState(motion.matches)
  const [chatOpen, chat] = useState(false)
  const [mounted] = useState(Date.now)
  const visible = day.filter(person => !guestRoom(house.groups,person.who))
  useEffect(() => {
    if (chatOpen) return
    const due = Math.min(...day.map(person => person.until))
    const timer = window.setTimeout(() => updateDay(advanceDay(day,room,Math.max(due,Date.now()))),Math.max(0,due-Date.now()))
    return () => clearTimeout(timer)
  }, [day,room,updateDay,chatOpen])
  const [guest, select] = useState<Guest>(pendingVisit?.who ?? 'purin')
  const [giving, give] = useState(false)
  const [busy, lock] = useState(false)
  const [reply, say] = useState('')
  useEffect(() => {
    if (!pendingVisit) return
    const { gift } = pendingVisit
    pendingVisit = undefined
    if (name) {
      chat(true)
      give(gift)
      invite.current?.showModal()
    }
  }, [name])
  const [{scale, viewWidth}, resize] = useState({scale:1, viewWidth:0})
  const [tomori, move] = useState(position)
  const [driving, drive] = useState(riding)
  const [leftward, turn] = useState(false)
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
    setAway(x < 32 || x > node.clientWidth - 32)
  }
  useLayoutEffect(() => {
    const node = viewport.current!
    const observer = new ResizeObserver(() => {
      resize({scale:node.clientHeight / height, viewWidth:node.clientWidth})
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
    node.scrollTo(position.x * scale - node.clientWidth / 2, 0)
    limits()
  }, [scale, viewWidth])

  function pan(delta: number) {
    const node = viewport.current!
    if (driving) {
      const x = clamp(position.x + delta * node.clientWidth * .78 / scale,84,width-84)
      const row = position.y < (street(position.x,0) + street(position.x,1)) / 2 ? 0 : 1
      walk(!reduced)
      go({ x, y:street(x,row)+44 })
      locate()
      return
    }
    node.scrollBy({ left: delta * node.clientWidth * .78, behavior: motion.matches ? 'instant' : 'smooth' })
  }
  function locate() {
    const node = viewport.current!
    node.scrollTo({ left:position.x*scale - node.clientWidth/2,
      behavior:reduced ? 'instant' : 'smooth' })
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
    const margin = driving ? 84 : 65
    if (Math.abs(x - position.x) > 1) turn(x < position.x)
    position = { x:clamp(x,margin,width-margin), y:clamp(y,174,height-22) }
    move(position)
    limits()
  }
  function ride(on: boolean) {
    invite.current?.close()
    play('press')
    riding = on
    drive(on)
    walk(false)
    showHint(false)
    locate()
  }
  function enter(id: string) {
    if (id === 'hide') house.call(guest,'living')
    const place = places.find(p => p.id === (id === 'hide' ? 'room' : id))!

    position = { x:place.x, y:street(place.x,place.row)+44 }
    play('press')
    const building=id.startsWith('built/')?id.slice(6) as Building:undefined
    location.hash = building && !room.life?.economy?.buildings[building] ? '#/economy/'+building : id === 'hide' ? '#/hide/' + guest : '#/' + id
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
        node.scrollLeft += edge * Math.min(32,now-last) * (driving ? .95 : .45)
        if (node.scrollLeft !== before) placeHeld()
      }
      last = now
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [dragging, scale, driving])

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
  const visiting = day.find(person => person.who === guest)!
  const current = activity(visiting,visible,room)
  const bag = (Object.keys(gifts) as Gift[]).filter(item => room.bag[item])
  async function present(item: Gift) {
    if (busy) return
    lock(true)
    const ok = await saveMove({ action:'give', item, target:guest })
    lock(false)
    give(false)
    if (ok) play('win')
    say(ok ? giftResponse(room,guest,item) : 'もういちど えらんでね')
  }
  return <main className="town" tabIndex={-1} aria-label="みんなの まち">
    <div ref={viewport} className="town-scroll" onScroll={limits}>
      <div style={{width:width*scale,height:'100%',marginInline:'auto',overflow:'clip'}}>
        <div ref={map} className="town-map" style={{width,height,'--map-scale':scale} as CSSProperties}
          onClick={event => {
            if (event.target !== event.currentTarget) return
            const target = point(event)
            if (target.y < 165) return
            showHint(false)
            walk(!reduced)
            go(target)
          }}>
          <Streets/>
          {places.map(({id,title,x,y}) => {
            const building=id.startsWith('built/')?id.slice(6) as Building:undefined
            // A vacant lot is a planning sign until the player funds it.
            const vacant=building && !room.life?.economy?.buildings[building]
            const resident = neighbors.find(who => id === 'visit/' + who)
            return <button key={id} className="facility" style={{left:x,top:y}} data-place={id} data-vacant={!!vacant} data-arriving={id === arrival}
              onClick={() => enter(id)}>
              {building?<Picture item={building==='picnic'?'bench':building==='splash'?'pool':'tank'}/>:<img src={drawing(resident ? 'room' : id === 'market' ? 'shop' : id === 'park' ? 'hide' : id)} alt="" draggable={false}/>}
              {resident && <i className="town-portrait"><Avatar who={resident}/></i>}
              {id === 'market' && <i className="town-portrait"><Picture item="flan"/></i>}
              <span>{vacant?'つくる：':''}{title}</span>
            </button>
          })}
          {visible.map(person => {
            const {who,stop,walk} = person
            const {text,item,talking} = activity(person,visible,room)
            const rest = stop.id.startsWith('visit/') || stop.id === 'bedtime'
            return <button key={who} data-who={who} className="neighbor" data-place-kind={stop.id}
              data-walking={!!walk && !reduced} data-side={stop.side}
              aria-label={residents[who].name + 'を よぶ' + careLabel(room,who) + '、' + text}
              style={travelStyle(person,reduced,mounted)}
              onClick={() => { play('giggle'); select(who); chat(true); invite.current?.showModal() }}>
              <CareSigns room={room} who={who}/>
              <Avatar who={who} pose={walk ? reduced ? 'wait' : 'walk' : rest ? 'sit' : 'smile'} outfit={room.outfits?.[who]}/>
              {!walk && <span className="town-activity" aria-hidden="true">
                {rest ? 'Zzz' : <StockPicture item={item}/>}
              </span>}
              {talking && <span className="town-chat" aria-hidden="true">
                <i/><i/><i/>
              </span>}
            </button>
          })}
          <button className="traveler" data-driving={driving} data-left={leftward} data-dragging={dragging} data-walking={walking}
            style={{left:tomori.x,top:tomori.y}} aria-label={(driving ? 'くるまを うごかす' : 'ともりを うごかす') + careLabel(room,'tomori')}
            onClick={event => { if (event.detail === 0) showHint(true) }}
            onTransitionEnd={() => walk(false)}
            onPointerDown={begin} onPointerMove={follow} onPointerUp={finish} onPointerCancel={finish}
            onLostPointerCapture={finish}
            onKeyDown={event => {
              if (!event.key.startsWith('Arrow')) return
              event.preventDefault()
              const step = driving ? 120 : 50
              go({ x:tomori.x + (event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0),
                y:tomori.y + (event.key === 'ArrowDown' ? step : event.key === 'ArrowUp' ? -step : 0) })
              const traveler = event.currentTarget
              requestAnimationFrame(() => traveler.scrollIntoView({block:'nearest',inline:'nearest'}))
            }}>
            {hint && <span className="drag-hint">{name && <Meters room={room} who="tomori"/>}ひっぱってね！</span>}
            <Avatar who="tomori" pose={driving ? 'smile' : dragging || walking ? 'walk' : 'wait'} outfit={room.outfits?.tomori}/>
            {driving && <Car/>}
            <CareSigns room={room} who="tomori"/>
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
    <button className="town-ride" aria-label={driving ? 'くるまから おりる' : 'くるまに のる'} aria-pressed={driving} disabled={dragging} onClick={() => ride(!driving)}>
      <Car/>{driving ? 'おりる' : 'のる'}
    </button>
    {name && <a className="town-economy" href="#/economy">まちの けいかく</a>}
    <a href="#/games" className="town-games"><Icon name="play"/>ゲーム</a>
    {[-1,1].map(delta =>
      <button key={delta} className={'round town-pan ' + (delta < 0 ? 'prev' : 'next')}
        disabled={driving ? (delta < 0 ? tomori.x <= 84 : tomori.x >= width-84) : (delta < 0 ? ends.left : ends.right)} onClick={() => pan(delta)}
        aria-label={delta < 0 ? 'ひだりへ' : 'みぎへ'}><Icon name="next"/></button>)}
    <dialog ref={invite} onClose={() => { chat(false); give(false); say('') }}
      onCancel={event => { if (busy) event.preventDefault() }} className="room-panel album town-invite" aria-label={friend.name + 'と あそぶ'}>
      <header><h2>{friend.name}</h2><button disabled={busy} onClick={() => invite.current?.close()}>とじる</button></header>
      {name ? <><Meters room={room} who={guest}/><CareWishes room={room} who={guest}/></> : <a className="meter-login" href="#/login"
        onClick={() => { pendingVisit = { who:guest, gift:false } }}>おなまえを えらんで ようすを みる</a>}
      {giving ? <>
        <p>{bag.length ? friend.name + 'に なにを あげる？' : 'プレゼントが ないよ'}</p>
        <div className="street-gifts">
          {bag.map(item => <button key={item} disabled={busy} onClick={() => present(item)}>
            <StockPicture item={item}/>{gifts[item].name} × {room.bag[item]}
          </button>)}
        </div>
        <div className="album-tools">
          <button disabled={busy} onClick={() => give(false)}>もどる</button>
          {!bag.length && <button onClick={() => enter('shop')}>おみせへ</button>}
        </div>
      </> : <>
      <Avatar who={guest} pose="smile" outfit={room.outfits?.[guest]}/>
      <p role="status">{reply || current.text}</p>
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
        <button onClick={() => enter('visit/' + guest)}>おとどけ</button>
        {!visiting.walk && !visiting.stop.id.startsWith('visit/') && visiting.stop.id !== friend.game &&
          <button onClick={() => enter(visiting.stop.id)}>{current.title}へ</button>}
        <button onClick={() => enter(friend.game)}><Icon name="play"/>{friend.ask}</button>
      </div>
      </>}
    </dialog>
  </main>
}
