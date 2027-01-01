import { useEffect, useRef, useState } from 'react'
import { names, type Part as Sweet } from '../games/factory/line'
import { SymbolPicture } from '../games/factory/Dessert'
import { Prop } from '../games/pudding/Art'
import { Part } from '../games/workshop/Art'
import { materials, type Material } from '../games/workshop/recipes'
import { Quantity } from './Quantity'
import { bakedItem } from './market'
import { items } from './balance'
import { Coin, GiftIcon, Wallet } from './Art'
import { divisible, labels, portions, puddingParts, requirements, restock, unitPrice, type Plan, type Resource } from './materials'
import { life, useRoom } from './store'
import './materials.css'

function Art({ id }: { id: Resource }) {
  if (id === 'box') return <GiftIcon/>
  if (id in materials) return <Part id={id as Material}/>
  if (id in names) return <SymbolPicture part={id as Sweet}/>
  return <Prop index={Object.keys(puddingParts).indexOf(id)}/>
}

const catalogs = { プリン:puddingParts, おかし:{box:labels.box,...names}, かぐ:materials }
type Catalog = keyof typeof catalogs

export function MaterialsDialog({ plan, close, start }: {
  close: () => void
} & ({ plan: Plan, start: () => void | Promise<void> } | { plan?: never, start?: never })) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { room } = useRoom()
  const [busy, lock] = useState(false)
  const [error, warn] = useState(false)
  const [quantity, count] = useState(1)
  const [category, select] = useState<Catalog>('プリン')
  const needs = plan ? requirements(plan) : {}
  const product = plan?.kind === 'furniture' ? plan.product : plan && bakedItem(plan,!!room.life?.economy?.equipment.machine)
  const cost = restock({},needs).price
  const stock = room.life?.materials
  const { order, price } = restock(stock, needs)
  useEffect(() => { dialog.current?.showModal() }, [])

  async function commit(action: () => Promise<boolean>, proceed = false) {
    if (busy) return
    lock(true)
    const ok = await action()
    warn(!ok)
    if (ok && proceed && start) {
      await start()
      close()
    }
    lock(false)
  }

  return <dialog className="materials-panel" aria-label="ざいりょう" ref={dialog}
    onCancel={e => { e.preventDefault(); if (!busy) close() }}>
    <header><Wallet/><h2>ざいりょう</h2>
      {product && <p>ざいりょう {cost}まい　うると {items[product].price*(plan?.kind==='furniture'?plan.quantity??1:1)}まい</p>}
      {!plan && <div className="material-tabs">{(Object.keys(catalogs) as Catalog[]).map(tab =>
        <button key={tab} aria-pressed={category === tab} onClick={() => select(tab)}>{tab}</button>)}</div>}
    </header>
    <div className="material-lines" key={category}>
      {(Object.keys(plan ? needs : catalogs[category]) as Resource[]).map(id => {
        const whole = divisible.find(key => key === id && room.bag[key])
        const unit = unitPrice(id) * quantity
        return <div key={id}>
          <Art id={id}/>
          <span>{labels[id]}{plan && ' × ' + needs[id]}<small>もちもの {stock?.[id] ?? 0}</small></span>
          {whole && <button disabled={busy} onClick={() => commit(() => life({op:'divide',item:whole}))}>
            1こを {portions(whole)}かいぶんに わける</button>}
          <button disabled={busy || room.coins < unit} aria-label={labels[id] + 'を ' + quantity + 'こ かう'}
            onClick={() => commit(() => life({op:'stock',order:{[id]:quantity},price:unit}))}>
            ＋{quantity} <Coin/>{unit}</button>
        </div>
      })}
    </div>
    <footer>
      {plan ? <>
        <p role="status">{error ? 'もちものを たしかめてね' : price > room.coins ? 'あと ' + (price-room.coins) + 'まい ひつようだよ'
          : price ? 'たりない ぶんを かう？' : 'そろったよ！'}</p>
        <button disabled={busy} onClick={close}>やめる</button>
        <button disabled={busy || room.coins < price} onClick={() => commit(async () =>
          !price || life({op:'stock', order, price}), true)}>
          {price ? <><Coin/>{price} で かって </> : null}つくる
        </button>
      </> : <div className="material-amount">
        <Quantity value={quantity} change={count} max={16} busy={busy}/>
        {error && <p role="status">もちものを たしかめてね</p>}
        <button disabled={busy} onClick={close}>とじる</button>
      </div>}
    </footer>
  </dialog>
}
