import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { TapButton } from '../../TapButton'
import { Icon } from '../../Icon'
import { Flan, Prop } from './Art'
import { colors, ingredients, shapes, type Shop, type Action, type Pudding } from './shop'

export type Station = { shop: Shop, act: (action: Action) => void }

export function description(dish: Pudding) {
  return colors[dish.color] + 'の ' + shapes[dish.shape] + 'プリン'
}

function Tray({ shop, act }: Station) {
  const { tray, plates } = shop
  const index = shop.viewing!
  const dish = tray[index]
  const empty = plates.indexOf(null)
  const start = useRef<{ id: number, x: number, y: number } | null>(null)
  const [drag, setDrag] = useState<{ x: number, y: number } | null>(null)

  function move(e: PointerEvent<HTMLButtonElement>) {
    const origin = start.current
    if (!origin || e.pointerId !== origin.id) return
    if (drag || Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 10)
      setDrag({ x: e.clientX, y: e.clientY })
  }

  function cancel() {
    start.current = null
    setDrag(null)
  }

  function release(e: PointerEvent<HTMLButtonElement>) {
    const origin = start.current
    if (!origin || e.pointerId !== origin.id) return
    cancel()
    const { clientX: x, clientY: y } = e
    if (!drag && Math.hypot(x - origin.x, y - origin.y) <= 10) {
      act({ type: 'place', slot: empty })
      return
    }
    const counter = document.querySelector('.shop-plates')!.getBoundingClientRect()
    if (x < counter.left - 12 || x > counter.right + 12 ||
        y < counter.top - 32 || y > counter.bottom + 32) return
    // Snap to the nearest free plate, even when the child's finger covers the target.
    const position = (x - counter.left) * plates.length / counter.width - .5
    let slot = empty
    plates.forEach((plate, i) => {
      if (!plate && Math.abs(position - i) < Math.abs(position - slot)) slot = i
    })
    act({ type: 'place', slot })
  }

  return <>
    <p className="tray-hint">{empty < 0 ? 'おさらが いっぱい' : 'おさらに のせてね'}</p>
    <div className="tray">
      {tray.length > 1 && [-1, 1].map(direction =>
        <button className={'round browse ' + (direction < 0 ? 'prev' : 'next')} key={direction}
          aria-label={direction < 0 ? 'まえの プリン' : 'つぎの プリン'}
          onClick={() => act({ type: 'view', index: (index + direction + tray.length) % tray.length })}>
          <Icon name="next" />
        </button>)}
      <button className="fresh" aria-label={description(dish) + 'を ならべる'} disabled={empty < 0}
        onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          start.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
        }}
        onPointerMove={move} onPointerUp={release} onLostPointerCapture={cancel} onPointerCancel={cancel}
        onClick={e => { if (e.detail === 0) act({ type: 'place', slot: empty }) }}>
        <span className={drag ? 'lifting' : ''}><Flan dish={dish} /></span>
      </button>
      {drag && <span className="in-hand" style={{ left: drag.x, top: drag.y }}><Flan dish={dish} /></span>}
      {tray.length > 1 && <span className="tray-count">{index + 1} / {tray.length}</span>}
    </div>
    <div className="kitchen-action">
      <button className="shop-button" onClick={() => act({ type: 'cook' })}>
        {shop.added.length ? 'つづきを つくる' : 'つぎを つくる'}
      </button>
    </div>
  </>
}

function Recipe({ shop, act }: Station) {
  const { recipe } = shop
  return <>
    <div className="recipe">
      <div role="group" aria-label="いろを えらぶ">
        {colors.map((color, i) => <button key={color} aria-label={color} aria-pressed={i === recipe.color}
          onClick={() => act({ type: 'color', index: i })}><span className={'dye dye-' + i}/></button>)}
      </div>
      <div role="group" aria-label="かたを えらぶ">
        {shapes.map((shape, i) => <button key={shape} aria-label={shape} aria-pressed={i === recipe.shape}
          onClick={() => act({ type: 'shape', index: i })}><Flan dish={{...recipe, shape: i}} /></button>)}
      </div>
    </div>
    <div className="sample" role="img" aria-label={description(recipe)} key={description(recipe)}>
      <Flan dish={recipe}/>
    </div>
    <div className="kitchen-action">
      <button className="shop-button" onClick={() => act({ type: 'finish' })}>できあがり</button>
    </div>
  </>
}

function Mixing({ shop, act }: Station) {
  const { added } = shop
  const ready = added.length === ingredients.length
  const [stirring, setStirring] = useState(false)
  const origin = useRef<number | null>(null)
  const mix = () => {
    if (ready && !stirring) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) act({ type: 'mix' })
      else setStirring(true)
    }
  }
  useEffect(() => {
    if (!stirring) return
    const timer = window.setTimeout(() => act({ type: 'mix' }), 640)
    return () => window.clearTimeout(timer)
  }, [stirring, act])
  return <>
    <div className="ingredients">
      {ingredients.map((name, i) => <TapButton key={name} disabled={added.includes(i)}
        onTap={() => act({ type: 'add', ingredient: i })}>
        <Prop index={i} /><span>{name}</span>
        {added.includes(i) && <i aria-label="いれた"><svg viewBox="0 0 32 32">
          <path d="M6 17l7 7L26 8" stroke="white" strokeWidth="5" strokeLinecap="round" fill="none"/>
        </svg></i>}
      </TapButton>)}
    </div>
    <button className={'bowl' + (stirring ? ' stirring' : '')} disabled={!ready}
      aria-label="ボウルで まぜる" onClick={mix}
      onPointerDown={e => {
        origin.current = e.clientX
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={e => {
        if (origin.current !== null && Math.abs(e.clientX - origin.current) > 18) mix()
      }}
      onLostPointerCapture={() => { origin.current = null }}>
      <Prop index={added.length ? 4 : 3}/>
      {added.length > 0 && <span className="pour" key={added.length}><Prop index={added.at(-1)!}/></span>}
    </button>
    <div className="kitchen-action">
      {ready ? <button className="shop-button" onClick={mix}>まぜる</button> :
        <p>ざいりょうを いれてね</p>}
    </div>
  </>
}

export function Kitchen({ shop, act }: Station) {
  return <section className="kitchen" aria-label="プリンづくり">
    {shop.viewing !== null ? <Tray shop={shop} act={act} /> : <>
      {shop.tray.length > 0 && <button className="saved" aria-label="できた プリンを みる"
        onClick={() => act({ type: 'view', index: shop.tray.length - 1 })}>
        <Flan dish={shop.tray.at(-1)!}/> {shop.tray.length}
      </button>}
      {shop.mixed ? <Recipe shop={shop} act={act} /> : <Mixing shop={shop} act={act} />}
    </>}
  </section>
}
