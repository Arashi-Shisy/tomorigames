import { trick } from '../../tricks'
import { useRef, useState, type PointerEvent } from 'react'
import { TapButton } from '../../TapButton'
import { Icon } from '../../Icon'
import { Flan, Prop } from './Art'
import { colors, ingredients, shapes, mixingTurns, type Shop, type Action, type Pudding } from './shop'

export type Station = { shop: Shop, act: (action: Action) => void }

export function description(dish: Pudding) {
  return (dish.extra === 4 ? 'おおきな ' : '') + colors[dish.color] + 'の ' + shapes[dish.shape] + 'プリン'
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
      <TapButton className="shop-button" onTap={() => act({ type: 'cook' })}>
        {shop.added.length ? 'つづきを つくる' : 'つぎを つくる'}
      </TapButton>
    </div>
  </>
}

function Recipe({ shop, act }: Station) {
  const { recipe } = shop
  return <>
    <div className="recipe">
      <div role="group" aria-label="いろを えらぶ">
        {colors.map((color, i) => <TapButton key={color} aria-label={color} aria-pressed={i === recipe.color}
          onTap={() => act({ type: 'color', index: i })}><span className={'dye dye-' + i}/></TapButton>)}
      </div>
      <div role="group" aria-label="かたを えらぶ">
        {shapes.map((shape, i) => <TapButton key={shape} aria-label={shape} aria-pressed={i === recipe.shape}
          onTap={() => act({ type: 'shape', index: i })}><Flan dish={{...recipe, shape: i}} /></TapButton>)}
      </div>
    </div>
    <TapButton className="sample" data-giant={recipe.extra === 4} aria-label="もっと まぜる"
      onTap={() => {
        if (recipe.extra === 3) trick('giant')
        act({ type:'more' })
      }}>
      <Flan dish={recipe}/>
      <span>{recipe.extra === 4 ? 'どっかーん！' : 'もっと まぜる'}</span>
    </TapButton>
    <div className="kitchen-action">
      <TapButton className="shop-button" onTap={() => act({ type: 'finish' })}>できあがり</TapButton>
    </div>
  </>
}

type StirEvent = PointerEvent<HTMLButtonElement>

function angle(e: StirEvent) {
  const box = e.currentTarget.getBoundingClientRect()
  const x = e.clientX - box.left - box.width / 2
  const y = e.clientY - box.top - box.height / 2
  // Ignore the centre, where crossing a few pixels could count as half a turn.
  return Math.hypot(x,y) < box.width * .085 ? null : Math.atan2(y,x)
}

function Stir({ shop, act }: Station) {
  const finger = useRef<{ id: number, x: number, y: number, angle: number | null, moved: boolean } | null>(null)
  const [direction, setDirection] = useState(-Math.PI / 2)
  const progress = shop.turns / mixingTurns
  function move(e: StirEvent) {
    const point = finger.current
    if (!point || point.id !== e.pointerId) return
    if (Math.hypot(e.clientX-point.x,e.clientY-point.y) > 10) point.moved = true
    const previous = point.angle
    point.angle = angle(e)
    if (point.angle === null || !point.moved) return
    setDirection(point.angle)
    if (previous === null) return
    const delta = point.angle - previous
    const arc = Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta)))
    // Allow a small gap where the finger starts or lifts.
    if (arc > 0 && arc < Math.PI / 2) act({ type: 'stir', turns: arc / (1.98 * Math.PI) })
  }
  function tap() {
    setDirection(value => value + Math.PI / 2)
    act({ type: 'stir', turns: .25 })
  }
  return <>
    <button className="stir" aria-label="ボウルで ぐるぐる まぜる"
      onPointerDown={e => {
        if (!e.isPrimary || e.button !== 0 || finger.current) return
        finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY, angle: angle(e), moved: false }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={move}
      onPointerUp={e => {
        if (finger.current?.id !== e.pointerId) return
        move(e)
        if (!finger.current.moved) tap()
        finger.current = null
      }}
      onLostPointerCapture={e => { if (finger.current?.id === e.pointerId) finger.current = null }}
      onClick={e => { if (e.detail === 0) tap() }}>
      <span className="batter"><i style={{ rotate: direction + 'rad' }}/></span>
      <svg className="stir-track" viewBox="0 0 100 100" aria-hidden="true" fill="none" strokeLinecap="round">
        <g transform={'translate(' + (50 + 13*Math.cos(direction)) + ' ' + (50 + 13*Math.sin(direction)) + ') rotate(43)'}>
          <path d="M0 -11C-31 17 31 17 0 -11ZM0 -11C-13 16 13 16 0 -11Z" stroke="#675755" strokeWidth="3"/>
          <path d="M0 -11C-31 17 31 17 0 -11ZM0 -11C-13 16 13 16 0 -11Z" stroke="#fff8ec" strokeWidth="1.5"/>
          <rect x="-4" y="-30" width="8" height="21" rx="3" fill="#fc8491" stroke="#9b4145" strokeWidth="1.7"/>
          <path d="M-1.5 -25V-14" stroke="#ffd8c8" strokeWidth="1.5"/>
        </g>
        <circle cx="50" cy="50" r="44" stroke="#fff9e6" strokeWidth="8"/>
        <circle cx="50" cy="50" r="44" stroke="#a95d23" strokeWidth="2" strokeDasharray="1 5"/>
        <circle cx="50" cy="50" r="44" transform="rotate(-90 50 50)" pathLength="1"
          stroke="#29906a" strokeWidth="5" strokeDasharray={progress + ' 1'}/>
        <path transform={'rotate(' + progress*360 + ' 50 50)'} d="M45 1L55 6L45 11Z"
          stroke="#783a19" strokeLinejoin="round" strokeWidth="1.5" fill="#ffcf27"/>
      </svg>
    </button>
    <div className="kitchen-action mixing-action">
      <p>ぐるぐる まぜてね</p>
      <div className="mixing-gauge" role="progressbar" aria-label="まざりぐあい"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
        <span style={{ width: progress * 100 + '%' }}/>
      </div>
    </div>
  </>
}

function Mixing({ shop, act }: Station) {
  const { added } = shop
  if (added.length === ingredients.length) return <Stir shop={shop} act={act}/>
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
    <div className="bowl">
      <Prop index={added.length ? 4 : 3}/>
      {added.length > 0 && <span className="pour" key={added.length}><Prop index={added.at(-1)!}/></span>}
    </div>
    <div className="kitchen-action">
      <p>ざいりょうを いれてね</p>
    </div>
  </>
}

export function Kitchen({ shop, act }: Station) {
  return <section className="kitchen" aria-label="プリンづくり">
    {shop.viewing !== null ? <Tray shop={shop} act={act} /> : <>
      {shop.tray.length > 0 && <TapButton className="saved" aria-label="できた プリンを みる"
        onTap={() => act({ type: 'view', index: shop.tray.length - 1 })}>
        <Flan dish={shop.tray.at(-1)!}/> {shop.tray.length}
      </TapButton>}
      {shop.turns >= mixingTurns ? <Recipe shop={shop} act={act} /> : <Mixing shop={shop} act={act} />}
    </>}
  </section>
}
