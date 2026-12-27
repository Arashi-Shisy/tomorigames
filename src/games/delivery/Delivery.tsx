import { repeat } from '../../tricks'
import { furniture, type Furniture } from '../../room/model'
import { Picture as RoomItem } from '../../room/Art'
import { life, reward, useRoom } from '../../room/store'
import { useEffect, useId, useReducer, useRef, useState, type PointerEvent } from 'react'
import { Icon } from '../../Icon'
import { TapButton } from '../../TapButton'
import { play } from '../../sound'
import boxes from '../../art/parcels.webp'
import friends from '../../art/villageFriends.webp'
import van from '../../art/van.webp'
import { addresses, gifts, homes, route, start, type Address, type Route } from './route'
import './delivery.css'

// Progress is private to the current tab. A reload starts a new day.
let today = start
let shipment: Furniture | undefined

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
    aria-label={homes[address].mark + 'の にもつを ' + (give ? 'わたす' : 'のせる')}>
    <Picture index={address}/>
    {drag && <span className="held-box" style={{ left: drag.x, top: drag.y }}>
      <Picture index={address}/>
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
  }, p => visit(p.x < innerWidth*.35 ? 0 : p.x > innerWidth*.65 ? 2 : 1))
  const x = drag ? Math.max(17,Math.min(83,drag.x*100/innerWidth)) : parked
  const left = drag ? x < parked : facingLeft
  return <>
    <h1>おにもつやさん</h1>
    {addresses.map(i => {
      const show = stop.stage === 'drive' && stop.hint && stop.cargo === i
      return <TapButton key={i} className={'cottage' + (show ? ' here' : '')}
        style={{ left: homes[i].x + '%' }} aria-label={homes[i].mark + 'の おうちへ'}
        onTap={() => visit(i)}/>
    })}
    <button ref={truck} className={'delivery-van' + (drag ? ' driving' : '')}
      aria-label={stop.stage === 'drive' ? 'おうちまで はしる' : 'クラクションを ならす'}
      style={{ left: x + '%' }} {...handlers}>
      <span className={left ? 'van-body leftward' : 'van-body'}>
        <img src={van} alt="" draggable={false}/>
        {stop.stage !== 'load' && <span className="cargo" key={stop.cargo}><Picture index={stop.cargo}/></span>}
      </span>
    </button>
  </>
}

function instructions({ stop }: Route) {
  switch (stop.stage) {
    case 'load': return <>どれを<br/>はこぶ？</>
    case 'drive': return <>{homes[stop.cargo].mark}の<br/>おうちへ</>
    case 'bell': return <>ベルを<br/>おしてね</>
    case 'door': return <>どうぞ<br/>してね</>
    case 'thanks': return <>つぎは<br/>どれにする？</>
  }
}

export function Delivery() {
  const [state, send] = useReducer(route, today)
  const { room } = useRoom()
  const pending = (Object.keys(furniture) as Furniture[]).filter(item => room.bag[item] && !room.life?.delivered?.[item])
  const { stop } = state
  const truck = useRef<HTMLButtonElement>(null)
  const recipient = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const cargo = useRef<HTMLDialogElement>(null)
  const porch = stop.stage === 'door' || stop.stage === 'thanks'
  useEffect(() => { today = state }, [state])
  function give() {
    if (stop.stage !== 'door') return
    if (shipment) void life({ op:'deliver', furniture:shipment })
    reward('delivery')
    play('win')
    send({type:'give', random: Math.random()})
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
        <div className="resident" role="img" aria-label={homes[stop.cargo].resident}>
          <Picture village index={stop.cargo}/>
        </div>
        {stop.stage === 'thanks' && <>
          <div className="delivered" role="img" aria-label={shipment ? furniture[shipment].name : gifts[stop.gift]}>
            {shipment ? <RoomItem item={shipment}/> : <Picture village index={stop.gift+3}/>}
          </div>
          <div className="parcel-arrival" aria-hidden="true"><Picture index={stop.cargo}/></div>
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
        {pending.length > 0 && (stop.stage === 'load' || stop.stage === 'thanks') &&
          <TapButton className="ship-item" onTap={() => cargo.current?.showModal()}>
            <RoomItem item={pending[0]}/>かぐ</TapButton>}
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
        {stop.stage === 'bell' ? null : stop.stage === 'door' ? <>
          <Parcel address={stop.cargo} give target={recipient} onSend={give}/>
          <TapButton className="delivery-action" onTap={give}>どうぞ</TapButton>
        </> : state.order.map(i =>
          stop.stage === 'drive' && stop.cargo === i
            ? <span key={i} className="loaded-space" aria-hidden="true"/>
            : <Parcel key={i} address={i} target={truck}
              onSend={() => { shipment = undefined; play('press'); send({ type:'load', address:i }) }}/>)}
      </div>
    </div>
    {shipment && (stop.stage === 'drive' || porch) &&
      <span className="ship-label"><RoomItem item={shipment}/>{stop.stage === 'thanks' ? 'とどいたよ！' : 'ハートの おうちへ'}</span>}
    <dialog ref={cargo} className="room-panel album" aria-label="かぐを はこぶ">
      <header><h2>かぐ</h2><button onClick={() => cargo.current?.close()}>とじる</button></header>
      <div className="album-tools">{pending.map(item => <button key={item} onClick={() => {
        shipment = item
        send({ type:'load', address:0 })
        cargo.current?.close()
      }}><RoomItem item={item}/>{furniture[item].name}</button>)}</div>
    </dialog>
    <a className="round home" href="#/" aria-label="ホーム" onClick={() => play('press')}><Icon name="home"/></a>
    <TapButton className="round reset" aria-label="やりなおす" onTap={() => dialog.current?.showModal()}>
      <Icon name="reset"/>
    </TapButton>
    <dialog ref={dialog} aria-labelledby="delivery-reset">
      <h2 id="delivery-reset">はいたつを はじめから やる？</h2>
      <form method="dialog">
        <button autoFocus>つづける</button>
        <button onClick={() => { shipment = undefined; send({type:'reset'}) }}>はじめから</button>
      </form>
    </dialog>
  </main>
}
