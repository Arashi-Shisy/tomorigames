import { useEconomyRefresh } from './EconomyBoard'
import { saleAllowed } from './economy'
import { useRef, useState } from 'react'
import { Icon } from '../Icon'
import { play } from '../sound'
import { Avatar, Coin, Wallet } from './Art'
import { StockPicture } from './Album'
import { kind, type Owned } from './copies'
import { neighbors, type Guest } from './guests'
import { shippingList, stockWork, type Shelf } from './market'
import { furniture, items, residents } from './model'
import { orderFor } from './townLife'
import { life, move, useRoom } from './store'
import './market.css'

const baseShelves: Shelf[] = ['left','middle','right']
const label = (item: Owned) => items[kind(item)]

export function Market({ recipient, visitors }: { recipient?: Guest, visitors:Guest[] }) {
  const { room } = useRoom()
  useEconomyRefresh()
  const shelves:Shelf[]=room.life?.economy?.equipment.store?[...baseShelves,'extraLeft','extraRight']:baseShelves
  const picker = useRef<HTMLDialogElement>(null)
  const [slot, choose] = useState<Shelf>(() => {
    const order = visitors[0] && orderFor(room,visitors[0])
    return (order && shelves.find(place => room.life?.stall?.[place] === order)) || 'left'
  })
  const [parcel, pack] = useState<Owned>()
  const [customer, next] = useState(0)
  const [busy, lock] = useState(false)
  const [receipt, show] = useState('')
  const [error, warn] = useState('')
  const first: Guest[] = visitors.length ? visitors : ['purin']
  const line = [...first, ...neighbors.filter(who => !first.includes(who))]
  const guest = recipient ?? line[customer % line.length]
  const name = residents[guest].name
  const stall = room.life?.stall ?? {}
  const available = shippingList(room)
  const choices = available.filter(item => recipient || !Object.values(stall).includes(item))
  const selected = recipient ? (parcel && available.includes(parcel) ? parcel : undefined) : stall[slot]
  const order=room.life?.economy?.orders[guest]
  const allowed=!!selected && saleAllowed(room,selected,guest,recipient?'order':'shop')
  const title = recipient ? name + 'の いえ' : 'じぶんの おみせ'

  function tap(place: Shelf) {
    if (busy) return
    play('press')
    choose(place)
    warn('')
    show('')
    if (recipient || !stall[place]) {
      picker.current?.showModal()
      picker.current?.scrollTo(0,0)
    }
  }

  async function arrange(item: Owned, remove = false) {
    if (busy) return
    lock(true)
    if (recipient) pack(item)
    else if (!await life({ op:'list', slot, item, remove })) warn('もういちど えらんでね')
    picker.current?.close()
    play('pat')
    lock(false)
  }

  async function handOver(item: Owned) {
    if (busy || !saleAllowed(room,item,guest,recipient?'order':'shop')) return
    lock(true)
    const { price, name } = label(item)
    const ok = await move({ action:'ship', item, target:String(price), workId:stockWork(room,item)?.id,buyer:guest,mode:recipient?'order':'shop' })
    lock(false)
    if (!ok) return warn('もちものを たしかめてね')
    play('coin')
    pack(undefined)
    show(name + ' ＋' + price + ' まい')
  }

  return <main className="market" data-visit={!!recipient} aria-label={title} tabIndex={-1}>
    <a className="round home" aria-label="まちへ もどる" href="#/"><Icon name="home"/></a>
    <Wallet/>
    <h1>{title}</h1>
    <div className="market-guest">
      <Avatar who={guest} pose={receipt ? 'smile' : 'wait'} outfit={room.outfits?.[guest]}/>
      <div role="status">
        {error || (receipt ? <>ありがとう！<br/>{receipt}</> : selected ? <>
          {label(selected).name}<br/>{allowed?'ください！':'いまは いらないよ'}
        </> : recipient ? order ? 'ほしいもの：'+items[order.item].name : 'いまは だいじょうぶ'  : Object.keys(stall).length ? 'どれに しよう？' : 'なにを ならべる？')}
      </div>
    </div>
    <div className="market-counter" data-large={shelves.length>3}>
      {(recipient ? [slot] : shelves).map(place => {
        const item = recipient ? selected : stall[place]
        return <button key={place} disabled={busy} aria-pressed={!!item && place === slot && !receipt}
          aria-label={item ? label(item).name + ' ' + label(item).price + ' コイン' : recipient ? 'とどける ものを えらぶ' : 'あきばしょに ならべる ' + (shelves.indexOf(place)+1)}
          onClick={() => tap(place)}>
          {item ? <><StockPicture item={item}/><b><Coin/>{label(item).price}</b></> : <><strong>＋</strong>{recipient ? 'もちもの' : 'ならべる'}</>}
        </button>
      })}
    </div>
    <div className="market-actions">
      {receipt ? <button onClick={() => { show(''); next(customer+1) }}>{recipient ? 'もうひとつ' : 'つぎの おきゃくさん'}</button>
        : selected ? <>
          <button disabled={busy} onClick={() => recipient ? pack(undefined) : arrange(selected,true)}>{recipient ? 'やめる' : 'しまう'}</button>
          {recipient && order && !order.accepted && <button disabled={busy} onClick={()=>void life({op:'economyAccept',who:guest,item:order.item})}>ひきうける</button>}
          <button disabled={busy||!allowed} onClick={() => handOver(selected)}>{recipient ? 'とどける' : 'どうぞ'} <Coin/>＋{label(selected).price}</button>
        </> : <button onClick={() => tap(shelves.find(s => !stall[s]) ?? 'left')}>{recipient ? 'えらぶ' : 'もちものから ならべる'}</button>}
      {!recipient&&!receipt&&<button disabled={busy} onClick={()=>next(customer+1)}>つぎの おきゃくさん</button>}
      <a href="#/economy">おねがい</a>
    </div>
    <dialog className="room-panel market-picker" ref={picker} aria-label="もちもの">
      <header><h2>もちもの</h2>
        <button className="round" disabled={busy} aria-label="とじる" onClick={() => picker.current?.close()}>×</button>
      </header>
      <p>{choices.length ? recipient ? name + 'に なにを とどける？' : 'なにを ならべる？' : 'うれる ものを つくろう！'}</p>
      <div className="room-catalog">
        {choices.map(item => <button className="room-item" key={item} disabled={busy} onClick={() => arrange(item)}>
          <StockPicture item={item}/>{label(item).name}{!(kind(item) in furniture) && ' × ' + room.bag[kind(item)]}
          <span><Coin/>{label(item).price}</span>
        </button>)}
      </div>
      {!choices.length && <div className="market-actions"><a href="#/pudding">プリンこうじょう</a><a href="#/factory">おかしこうじょう</a></div>}
    </dialog>
  </main>
}
