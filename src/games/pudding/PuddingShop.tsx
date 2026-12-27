import { takeProject } from '../../room/projects'
import { remember, reward } from '../../room/store'
import { useCallback, useEffect, useReducer, useRef } from 'react'
import { TapButton } from '../../TapButton'
import { Icon } from '../../Icon'
import { play } from '../../sound'
import { Customer, Flan, Prop } from './Art'
import { Kitchen, description, type Station } from './Kitchen'
import { mixingTurns, initial, prices, update, type Action } from './shop'
import './shop.css'

// Retain the game only while navigating within this tab.
let current = initial

function Counter({ shop, act }: Station) {
  const { customer, plates, sale, selected } = shop
  const { step } = sale
  const waiting = step === 'waiting'
  const eating = step === 'eating'
  const bubble = waiting ? 'ください' : step === 'price' ? 'いくら？' :
    eating ? 'おいしい！' : step === 'paid' ? 'はらったよ' : 'はい！'
  return <section aria-label="おみせ" className={'counter buyer-' + customer}>
    {[0, 1].map(i => {
      const active = i === customer && selected >= 0
      return <div key={i} className={'customer customer-' + i + (active && eating ? ' delighted' : '')}
        role="img" aria-label={i ? 'マフィン' : 'ポムポムプリン'}>
        <Customer index={i} face={!active ? 0 : eating ? 2 : 1} />
      </div>
    })}
    <div role="status" className="order">
      {selected >= 0 && <span className="speech" key={step}>{bubble}</span>}
      {(step === 'paying' || step === 'paid') &&
        <span className={'coin ' + step} aria-label={sale.price + 'えん'}>{sale.price}</span>}
    </div>
    <div className="shop-plates">
      {plates.map((dish, i) => <TapButton key={i}
        className={'plate' + (selected === i && !eating ? ' chosen' : '')}
        aria-label={dish ? description(dish) + 'を えらぶ' : 'あいた おさら ' + (i + 1)}
        aria-pressed={i === selected} disabled={!dish || !waiting}
        onTap={() => act({ type: 'select', slot: i })}>
        <span className="saucer"><Prop index={5} /></span>
        {dish && !(eating && selected === i) && <span className="stock"><Flan dish={dish} /></span>}
      </TapButton>)}
    </div>
    {eating && <div className={'bite from-' + sale.slot}><Flan dish={plates[sale.slot]!} /></div>}
    <div className="checkout">
      {waiting && selected >= 0 &&
        <TapButton className="shop-button offer" onTap={() => act({ type: 'offer' })}>どうぞ</TapButton>}
      {step === 'price' && prices.map(price =>
        <TapButton key={price} className="shop-button price" onTap={() => act({ type: 'charge', price })}>
          {price}えん
        </TapButton>)}
      {step === 'paid' && <TapButton className="shop-button thanks"
        onTap={() => act({ type: 'thank' })}>ありがとうございました</TapButton>}
    </div>
  </section>
}

export function PuddingShop() {
  const [shop, dispatch] = useReducer(update, current, state => {
    const work = takeProject('flan')
    return work ? { ...state, recipe: work.dish, turns: mixingTurns, added: [0, 1, 2], viewing: null } : state
  })
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { current = shop }, [shop])
  const step = shop.sale.step
  useEffect(() => {
    if (step !== 'paying' && step !== 'eating') return
    const timer = window.setTimeout(() => {
      if (step === 'paying') {
        reward('pudding', shop.customer ? 'muffin' : 'purin')
        play('coin')
        dispatch({ type: 'paid' })
      } else {
        dispatch({ type: 'eaten' })
      }
    }, step === 'paying' ? 1050 : 1800)
    return () => window.clearTimeout(timer)
  }, [step])

  const act = useCallback((action: Action) => {
    if (action.type === 'finish' && shop.turns >= mixingTurns) void remember({ kind: 'flan', dish: shop.recipe })
    if (action.type !== 'stir') play(action.type === 'finish' || action.type === 'thank' ? 'win' : 'press')
    dispatch(action)
  }, [shop.turns, shop.recipe])

  return <main className="shop" tabIndex={-1}>
    <h1>プリンやさん<Flan dish={initial.recipe}/></h1>
    <Kitchen shop={shop} act={act}/>
    <Counter shop={shop} act={act}/>
    <TapButton className="round home" aria-label="ホーム" onTap={() => {
      play('press')
      location.hash = '#/'
    }}><Icon name="home"/></TapButton>
    <TapButton className="round reset" aria-label="やりなおす" onTap={() => dialog.current?.showModal()}>
      <Icon name="reset"/>
    </TapButton>
    <dialog ref={dialog} aria-labelledby="reset-shop">
      <h2 id="reset-shop">おみせを はじめから やる？</h2>
      <form method="dialog">
        <button autoFocus>つづける</button>
        <button onClick={() => act({ type: 'reset' })}>はじめから</button>
      </form>
    </dialog>
  </main>
}
