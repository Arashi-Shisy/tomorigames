import { repeat } from '../../tricks'
import { kind, type Owned, type Piece } from '../../room/copies'
import { shippingList, items, furniture } from '../../room/model'
import { Avatar, Coin, Picture as RoomItem, Wallet } from '../../room/Art'
import { move, useRoom } from '../../room/store'
import { useEffect, useId, useReducer, useRef, useState, type PointerEvent } from 'react'
import { Icon } from '../../Icon'
import { TapButton } from '../../TapButton'
import { play } from '../../sound'
import boxes from '../../art/parcels.webp'
import friends from '../../art/villageFriends.webp'
import van from '../../art/van.webp'
import { addresses, homes, route, start, type Address, type Route } from './route'
import './delivery.css'

// Progress is private to the current tab. A reload starts a new day.
const trips = new Map<string, Route>()

function Resident({ address, happy = false }: { address: Address, happy?: boolean }) {
  return address < 3 ? <Picture village index={address}/>
    : <Avatar who={address === 3 ? 'elephant' : address === 4 ? 'zebra' : 'koala'} pose={happy ? 'smile' : 'wait'}/>
}

function Box({ address }: { address: Address }) {
  return <span className="parcel-box">
    <Picture index={address % 3}/>
    <span><Resident address={address}/></span>
  </span>
}

function Picture({ index, village = false }: { index: number, village?: boolean }) {
  const id = useId()
  const n = village ? 3 : 2
  const side = 1254 / n
  const x = index % n * side
  const y = Math.floor(index / n) * side
  const padding = village ? 0 : 42
  const size = side - padding * 2
  return <svg className="delivery-art" viewBox={[x+padding,y+padding,size,size].join(' ')} aria-hidden="true">
    <clipPath id={id}><rect x={x+padding} y={y+padding} width={size} height={size}/></clipPath>
    <image href={village ? friends : boxes} width="1254" height="1254" clipPath={'url(#'+id+')'}/>
  </svg>
}

type Touch = PointerEvent<HTMLButtonElement>
type Point = { x: number, y: number }

function point(e: Touch): Point { return { x: e.clientX, y: e.clientY } }

// Capture only the object being moved. Taps also work without precision dragging.
function useMove(onTap: () => void, onDrop: (end: Point) => void) {
  const origin = useRef<(Point & { id: number }) | null>(null)
  const [drag, setDrag] = useState<Point | null>(null)
  function cancel() {
    origin.current = null
    setDrag(null)
  }
  function moved(e: Touch) {
    const p = origin.current
    return p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 12
  }
  const handlers = {
    onPointerDown(e: Touch) {
      if (!e.isPrimary || e.button !== 0) return
      origin.current = { ...point(e), id: e.pointerId }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove(e: Touch) {
      if (origin.current?.id === e.pointerId && (drag || moved(e))) setDrag(point(e))
    },
    onPointerUp(e: Touch) {
      if (origin.current?.id !== e.pointerId) return
      const dropping = drag || moved(e)
      cancel()
      if (dropping) onDrop(point(e))
      else onTap()
    },
    onPointerCancel: cancel, onLostPointerCapture: cancel,
    onClick(e: {detail: number}) { if (e.detail === 0) onTap() },
  }
  return { drag, handlers }
}

type Target = { current: HTMLElement | null }

function Parcel({ address, target, give, onSend }: {
  address: Address, target: Target, give?: boolean, onSend: () => void
}) {
  const { drag, handlers } = useMove(onSend, p => {
    const rect = target.current?.getBoundingClientRect()
    if (rect && p.x >= rect.left-34 && p.x <= rect.right+34 &&
        p.y >= rect.top-34 && p.y <= rect.bottom+34) onSend()
  })
  return <button className={'parcel' + (drag ? ' lifted' : '')} {...handlers}
    aria-label={homes[address].name + 'の にもつを ' + (give ? 'わたす' : 'のせる')}>
    <Box address={address}/>
    {drag && <span className="held-box" style={{ left: drag.x, top: drag.y }}>
      <Box address={address}/>
    </span>}
  </button>
}

function Street({ state, truck, visit }: {
  state: Route, truck: React.RefObject<HTMLButtonElement | null>, visit: (house: Address) => void
}) {
  const { stop, parked, facingLeft } = state
  const { drag, handlers } = useMove(() => {
    play('horn')
    if (stop.stage === 'drive') visit(stop.cargo)
  }, p => {
    const x = p.x * 100 / innerWidth
    visit(addresses.reduce((a,b) => Math.abs(homes[a].x-x) < Math.abs(homes[b].x-x) ? a : b))
  })
  const x = drag ? Math.max(13,Math.min(87,drag.x*100/innerWidth)) : Math.max(13,Math.min(87,parked))
  const left = drag ? x < parked : facingLeft
  return <>
    <h1>おにもつやさん</h1>
    {addresses.map(i => {
      const show = stop.stage === 'drive' && state.hint && stop.cargo === i
      return <TapButton key={i} className={'cottage' + (show ? ' here' : '')}
        style={{ left: homes[i].x + '%' }} aria-label={homes[i].name + 'の おうちへ'}
        onTap={() => visit(i)}>
        <svg viewBox="0 0 144 135" aria-hidden="true" stroke="#713918" strokeWidth="4" strokeLinejoin="round">
          <rect x="17" y="48" width="110" height="81" rx="8" fill="#fff0bf"/>
          <path fill={homes[i].roof} d="M4 56 62 9Q72 1 82 9L140 56Q137 70 122 64L72 24 22 64Q7 70 4 56Z"/>
          <path fill="#f3ba75" d="M35 129V84a37 35 0 0 1 74 0v45Z"/>
        </svg>
        <span><Resident address={i}/></span>
        <b>{homes[i].name}</b>
      </TapButton>
    })}
    <button ref={truck} className={'delivery-van' + (drag ? ' driving' : '')}
      aria-label={stop.stage === 'drive' ? 'おうちまで はしる' : 'クラクションを ならす'}
      style={{ left: x + '%' }} {...handlers}>
      <span className={left ? 'van-body leftward' : 'van-body'}>
        <img src={van} alt="" draggable={false}/>
        {stop.stage !== 'load' && stop.stage !== 'pack' && <span className="cargo" key={stop.cargo}><Box address={stop.cargo}/></span>}
      </span>
    </button>
  </>
}

function instructions({ stop }: Route) {
  switch (stop.stage) {
    case 'load': return <>どれを<br/>はこぶ？</>
    case 'pack': return <>くるまに<br/>のせよう</>
    case 'drive': return <>{homes[stop.cargo].name}の<br/>おうちへ</>
    case 'bell': return <>ベルを<br/>おしてね</>
    case 'door': return <>どうぞ<br/>してね</>
    case 'thanks': return <>つぎは<br/>どれにする？</>
  }
}

export function Delivery() {
  const { room, name } = useRoom()
  const [state, send] = useReducer(route, trips.get(name) ?? start)
  const pending = shippingList(room)
  const [error, warn] = useState(false)
  const handing = useRef(false)
  const { stop } = state
  const truck = useRef<HTMLButtonElement>(null)
  const recipient = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const cargo = useRef<HTMLDialogElement>(null)
  const porch = stop.stage === 'door' || stop.stage === 'thanks'
  useEffect(() => { trips.set(name,state) }, [name,state])
  function pack(item: Owned) {
    const choices = addresses.filter(i => stop.stage === 'load' || i !== stop.cargo)
    const address = choices[Math.floor(Math.random()*choices.length)]
    send({type:'pack', cargo:address, item, paint:room.life?.paints?.[item as Piece]})
    warn(false)
    play('press')
    cargo.current?.close()
  }
  async function give() {
    if (stop.stage !== 'door' || handing.current) return
    handing.current = true
    const ok = await move({ action:'ship', item:stop.item, target:String(items[kind(stop.item)].price) })
    handing.current = false
    if (!ok) {
      warn(true)
      send({type:'reset'})
      return
    }
    // Keep the completed handover even if the player left during the local save.
    trips.set(name,route(state,{type:'give'}))
    play('win')
    send({type:'give'})
  }
  function visit(address: Address) {
    play('press')
    send({type:'visit', address})
  }
  const ringing = useRef(repeat('bell', 4, 3000))
  function ring() {
    ringing.current()
    play('bell')
    if (stop.stage === 'bell') send({type:'ring'})
  }

  return <main className={'delivery' + (porch ? ' porch' : '')} tabIndex={-1} aria-label="おにもつやさん">
    {porch ? <>
      <div className="door-friend" ref={recipient}>
        <div className="hello" role="status">
          {stop.stage === 'thanks' ? 'ありがとう！' : 'はーい！'}
        </div>
        <div className="resident" role="img" aria-label={homes[stop.cargo].name}>
          <Resident address={stop.cargo} happy={stop.stage === 'thanks'}/>
        </div>
        {stop.stage === 'thanks' && <>
          <div className="delivered" role="img" aria-label={items[kind(stop.item)].name}>
            <RoomItem item={stop.item} paint={stop.paint}/>
          </div>
          <div className="parcel-arrival" aria-hidden="true"><Box address={stop.cargo}/></div>
        </>}
      </div>
      {stop.stage === 'thanks' && <button ref={truck} className="delivery-van parked"
        aria-label="クラクションを ならす" onClick={() => play('horn')}>
        <span className="van-body"><img src={van} alt="" draggable={false}/></span>
      </button>}
    </> : <Street state={state} truck={truck} visit={visit}/>}

    <div className="dispatch">
      <TapButton className="courier-helper" aria-label="マフィンに きく" onTap={() => {
        play('press')
        send({type:'help'})
      }}>
        <Picture index={3}/>
        <span className="directions" role="status">{instructions(state)}</span>
      </TapButton>
      <div className="loading-bench">
        {stop.stage !== 'door' && stop.stage !== 'bell' &&
          <TapButton className="delivery-action choose-cargo" onTap={() => cargo.current?.showModal()}>
            {stop.stage === 'drive' || stop.stage === 'pack' ? 'かえる' : <><RoomItem item="chest"/>もちもの</>}</TapButton>}
        {(stop.stage === 'bell' || stop.stage === 'door') && <TapButton className="delivery-action bell" onTap={ring}>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <g stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
              <circle cx="24" cy="7" r="4" fill="#f19526"/>
              <circle cx="24" cy="38" r="6" fill="#f19526"/>
              <path d="M6 36Q12 30 12 20a12 12 0 0 1 24 0Q36 30 42 36Z" fill="#ff9e28"/>
              <path d="M18 21q0-5 4-7" stroke="white"/>
            </g>
          </svg>ピンポーン
        </TapButton>}
        {stop.stage === 'pack' && <Parcel address={stop.cargo} target={truck}
          onSend={() => { play('press'); send({type:'load'}) }}/>}
        {stop.stage === 'door' && <>
          <Parcel address={stop.cargo} give target={recipient} onSend={give}/>
          <TapButton className="delivery-action" onTap={give}>どうぞ</TapButton>
        </>}
        {stop.stage !== 'load' && stop.stage !== 'door' && <div className="ship-label" role="status">
          <RoomItem item={stop.item} paint={stop.paint}/>
          <span>{stop.stage !== 'pack' && <>{stop.stage === 'thanks' ? 'とどいたよ！' : homes[stop.cargo].name + 'の おうち'}<br/></>}
            <Coin/>+{items[kind(stop.item)].price}</span>
        </div>}
        {error && <span role="status">えらびなおしてね</span>}
      </div>
    </div>
    {stop.stage === 'door' && <div className="ship-label hand-price">
      <RoomItem item={stop.item} paint={stop.paint}/>１つ わたすと <Coin/>+{items[kind(stop.item)].price}</div>}
    <dialog ref={cargo} className="room-panel ship-panel" aria-label="もちもの">
      <header><Wallet/><h2>もちもの</h2><button className="round" aria-label="とじる" onClick={() => cargo.current?.close()}>×</button></header>
      <p>とどけると １つ へって コインが もらえるよ</p>
      <div className="room-catalog">{pending.map(item => <button className="room-item" key={item} onClick={() => pack(item)}>
        <RoomItem item={item}/><span>{items[kind(item)].name}{kind(item) in furniture ? ' ' + (item.split('#')[1] ?? '1') : ' × ' + room.bag[kind(item)]}</span><span><Coin/>+{items[kind(item)].price}</span>
      </button>)}</div>
      {!pending.length && <p>はこべる ものが ないよ</p>}
      <p>つかっている ものは しまってね</p>
      <nav><a href="#/room">おうちへ</a><a href="#/workshop">かぐこうじょうへ</a></nav>
    </dialog>
    <a className="round home" href="#/" aria-label="ホーム" onClick={() => play('press')}><Icon name="home"/></a>
    <TapButton className="round reset" aria-label="やりなおす" onTap={() => dialog.current?.showModal()}>
      <Icon name="reset"/>
    </TapButton>
    <dialog ref={dialog} aria-labelledby="delivery-reset">
      <h2 id="delivery-reset">はいたつを はじめから やる？</h2>
      <form method="dialog">
        <button autoFocus>つづける</button>
        <button onClick={() => { warn(false); send({type:'reset'}) }}>はじめから</button>
      </form>
    </dialog>
  </main>
}
