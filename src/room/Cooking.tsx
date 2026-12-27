import { useEffect, useRef, useState } from 'react'
import { play } from '../sound'
import { Coin, GiftIcon, Picture, Wallet } from './Art'
import { dishes, items, type CookingStep, type Dish, type Ingredient } from './balance'
import type { Room } from './model'
import { life, move } from './store'
import { Cookware } from './Cookware'
import './cooking.css'

const menu = Object.keys(dishes) as Dish[]
const actions = {
  cut: ['きる', 'トントン きろう！'],
  mix: ['まぜる', 'ぐるぐる まぜよう！'],
  bake: ['やく', 'じゅうじゅう やこう！'],
  fry: ['いためる', 'パラパラ いためよう！'],
  simmer: ['にこむ', 'ぐつぐつ にこもう！'],
  layer: ['もりつける', 'ひとつずつ のせよう！'],
} as const

export function Cooking({ room, close, give }: {
  room: Room, close: () => void, give: (dish: Dish) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [dish, select] = useState<Dish>()
  const [busy, setBusy] = useState(false)
  useEffect(() => { dialog.current?.showModal() }, [])
  useEffect(() => { dialog.current?.scrollTo(0, 0) }, [dish])
  return <dialog ref={dialog} className="room-panel cooking" aria-labelledby="cook-title"
    onCancel={event => { if (busy) event.preventDefault() }} onClose={close}>
    <header>
      <Wallet/>
      <h2 id="cook-title">{dish ? dishes[dish].name : 'なにを つくる？'}</h2>
      <button className="round" disabled={busy} aria-label="とじる" onClick={close}>
        <svg viewBox="0 0 36 36" aria-hidden="true" stroke="currentColor" strokeWidth="6" strokeLinecap="round">
          <path d="M7 7 29 29M29 7 7 29"/>
        </svg>
      </button>
    </header>
    {dish ? <Recipe dish={dish} room={room} busy={busy} setBusy={setBusy}
      back={() => select(undefined)} give={() => give(dish)}/> :
      <div className="cook-menu">
        {menu.map(id => {
          const { name, ingredients } = dishes[id]
          return <button key={id} onClick={() => { play('press'); select(id) }}>
            <Picture item={id}/>{name}
            <span>{ingredients.map(item => <span key={item} data-have={!!room.bag[item]}
              aria-label={items[item].name + ' ' + (room.bag[item] ?? 0) + 'こ'}><Picture item={item}/></span>)}</span>
          </button>
        })}
      </div>}
  </dialog>
}

function Recipe({ dish, room, busy, setBusy, back, give }: {
  dish: Dish, room: Room, busy: boolean, setBusy: (value: boolean) => void, back: () => void, give: () => void
}) {
  const { ingredients, steps } = dishes[dish]
  const [added, setAdded] = useState<Ingredient[]>([])
  const [completed, setCompleted] = useState<CookingStep[]>([])
  const [count, setCount] = useState(0)
  const [buy, setBuy] = useState<Ingredient>()
  const [error, setError] = useState('')
  const step = steps[completed.length]
  const ready = ingredients.every(item => added.includes(item) && room.bag[item])
  const missing = ingredients.filter(item => !room.bag[item])
  const cost = missing.reduce((sum, item) => sum + items[item].price, 0)
  const drag = useRef<{ x: number, y: number, moved: boolean }>(undefined)

  async function purchase(item: Ingredient) {
    if (busy) return
    setBusy(true)
    const ok = await move({ action: 'buy', item, target: String(items[item].price) })
    setBusy(false)
    setBuy(undefined)
    setError(ok ? '' : 'もういちど えらんでね')
    if (ok) play('coin')
  }

  async function advance() {
    if (busy || !ready || !step) return
    play(step === 'mix' || step === 'simmer' ? 'pour' : 'pat')
    if (count < 2) {
      setCount(count + 1)
      return
    }
    const next = [...completed, step]
    if (next.length === steps.length) {
      setBusy(true)
      const ok = await life({ op: 'cook', dish, steps: next })
      setBusy(false)
      if (!ok) {
        setError('ざいりょうを たしかめてね')
        setCompleted([])
        setAdded([])
        setCount(0)
        return
      }
      play('win')
    } else play('bell')
    setCount(0)
    setCompleted(next)
  }

  if (!step) return <div className="cook-finished">
    <div role="status">できた！ もちものに はいったよ</div>
    <Picture item={dish}/>
    <div className="room-actions">
      <button className="room-action mint" onClick={back}>レシピへ</button>
      <button className="room-action pink" onClick={give}><GiftIcon/>プレゼント</button>
      <a className="room-action" href="#/delivery">はいたつ</a>
    </div>
  </div>

  if (buy) return <div className="room-confirm">
    <Picture item={buy}/>
    <div>{items[buy].name}</div>
    <div><Coin/>{items[buy].price} で かう？</div>
    <div className="room-actions">
      <button className="room-action mint" disabled={busy} onClick={() => setBuy(undefined)}>やめる</button>
      <button className="room-action" disabled={busy || !!room.bag[buy] || room.coins < items[buy].price}
        onClick={() => purchase(buy)}>かう</button>
    </div>
  </div>

  return <div className="cook-recipe">
    <div className="cook-guide">
      <Picture item={dish}/>
      {['ざいりょう', ...steps.map(s => actions[s][0])].map((label, i) =>
        <span key={label} aria-current={i === (ready ? completed.length + 1 : 0) ? 'step' : undefined}>
          {i + 1}　{label}
        </span>)}
      <button className="room-action mint" disabled={busy} onClick={back}>えらびなおす</button>
    </div>
    {!ready ? <div className="cook-prep">
      <div role="status">{error || (cost > room.coins ? 'あと ' + (cost - room.coins) + ' コイン いるよ' : 'ざいりょうを いれよう！')}</div>
      {ingredients.map(item => {
        const have = room.bag[item] ?? 0
        const used = have > 0 && added.includes(item)
        return <button key={item} disabled={busy || (!have && room.coins < items[item].price)}
          aria-pressed={used} onClick={() => {
            setError('')
            if (!have) return setBuy(item)
            play('press')
            setAdded(used ? added.filter(i => i !== item) : [...added, item])
          }}>
          <Picture item={item}/><span>{items[item].name} × {have}</span>
          <strong>{used ? 'いれたよ' : have ? 'いれる' : <><Coin/>{items[item].price} かう</>}</strong>
        </button>
      })}
      {cost > room.coins && <small>ゲームで コインを あつめよう！</small>}
    </div> : <button key={step} className="cook-work" disabled={busy} data-step={step}
      onPointerDown={e => {
        if (!e.isPrimary) return
        drag.current = undefined
        if (step !== 'mix') return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { x: e.clientX, y: e.clientY, moved: false }
      }}
      onPointerCancel={e => { if (e.isPrimary) drag.current = undefined }}
      onPointerMove={e => {
        const start = drag.current
        if (!start || !e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < e.currentTarget.clientWidth * .2) return
        drag.current = { x: e.clientX, y: e.clientY, moved: true }
        void advance()
      }}
      onClick={event => { if (!event.detail || !drag.current?.moved) void advance() }}>
      <span aria-live="polite">{actions[step][1]}</span>
      <Cookware dish={dish} step={step} count={count}/>
      <span className="cook-taps" aria-label={'あと ' + (3 - count) + 'かい'}>{step === 'mix' ? 'なぞるか タッチ' : 'タッチ'}
        {[0, 1, 2].map(i => <i key={i} data-done={i < count}/>)}
      </span>
    </button>}
  </div>
}
