import { fancyFurniture } from '../../room/economy'
import { useRef, useState } from 'react'
import { Icon } from '../../Icon'
import { play } from '../../sound'
import { MaterialsDialog } from '../../room/MaterialsDialog'
import { Avatar, Picture, Wallet } from '../../room/Art'
import { furniture } from '../../room/model'
import { life, useRoom } from '../../room/store'
import { Part } from './Art'
import { assemble, empty, materials, paints, pattern, place, products,
  type Material, type Paint, type Product } from './recipes'
import './workshop.css'

function Diagram({ product, board }: { product: Product, board?: string }) {
  return <div className="ws-diagram" role="img" aria-label={[...pattern(product)].map(id => id === '.' ? 'から' : materials[id as Material]).join('、')}>{[...pattern(product)].map((id,i) =>
    <span key={i} data-done={id !== '.' && board?.[i] === id}>
      {id !== '.' && <Part id={id as Material}/>}
    </span>)}</div>
}

export function Workshop() {
  const {room}=useRoom()
  const [quantity,setQuantity]=useState<1|2>(1)
  const available=products.filter(item=>!fancyFurniture.includes(item as typeof fancyFurniture[number])||room.life?.economy?.equipment.tools)
  const [checking, setChecking] = useState(false)
  const [recipe, setRecipe] = useState<Product>('bench')
  const [board, setBoard] = useState(empty)
  const [tool, select] = useState<Material | '.'>('W')
  const [held, hold] = useState<number>()
  const [result, finish] = useState<Product>()
  const [paint, tint] = useState<Paint>('plain')
  const [check, mark] = useState(false)
  const [busy, lock] = useState(false)
  const [materialBusy,setMaterialBusy]=useState(false)
  const finishing=useRef(false)
  const [notice, tell] = useState('')
  const book = useRef<HTMLDialogElement>(null)
  const goal = pattern(recipe)
  const [bought, setBought] = useState(false)
  const hint = notice || (result ? 'いろを えらぼう！' : held !== undefined ? 'どこに うごかす？'
    : check ? 'しるしの ところを みてね' : board === goal ? 'くみたてよう！'
    : tool === '.' ? 'けしたい ところを タップ' : 'おてほんと おなじに しよう')

  function update(next: string) {
    setBoard(next)
    hold(undefined)
    setBought(false)
    finish(undefined)
    tell('')
    if (next === empty) mark(false)
    play('press')
  }
  function tap(i: number) {
    if (held !== undefined) {
      update(place(board, i, held === i ? '.' : held))
    } else if (board[i] !== '.' && tool !== '.') {
      hold(i)
      play('press')
    } else update(place(board,i,tool))
  }
  function build() {
    const product = assemble(board)
    hold(undefined)
    mark(!product)
    if (product && available.includes(product)) {
      finish(product)
      setRecipe(product)
      tint('plain')
      play('win')
    } else play('press')
  }
  async function buy() {
    if (!result || bought || finishing.current) return false
    finishing.current=true
    lock(true)
    try {
      const ok = await life({ op:'build', board, product:result, paint,quantity })
      tell(ok ? 'もようがえで おけるよ！' : 'もういちど たしかめてね')
      if (ok) { setBought(true); play('coin') }
      return ok
    } catch {
      tell('もういちど たしかめてね')
      return false
    } finally {
      finishing.current=false
      lock(false)
    }
  }

  return <main className="workshop" aria-label="かぐこうじょう" tabIndex={-1}>
    <a className="round home" href="#/" aria-label="ホーム"><Icon name="home"/></a>
    <Wallet/>
    <header role="status"><Avatar who={result ? 'purin' : 'muffin'} pose={result ? 'smile' : 'wait'}/>{hint}</header>
    <div className="ws-table">
      <section className="ws-page">
        <button className="ws-book" disabled={busy||materialBusy} onClick={() => { book.current?.showModal(); book.current?.scrollTo(0,0) }}>
          <svg viewBox="0 0 56 46" aria-hidden="true" stroke="currentColor" strokeWidth="3" fill="var(--paper)">
            <path d="M3 6Q17 1 28 9Q39 1 53 6V39Q40 35 28 43Q16 35 3 39ZM28 9V42"/>
            <path d="M9 15l12 2M9 23l12 2M35 17l12-2M35 25l12-2"/>
          </svg>レシピちょう</button>
        <Picture item={recipe} paint="plain"/>
        <h2>{recipe === 'waterSlide' ? <>ウォーター<wbr/>スライダー</> : furniture[recipe].name}</h2>
        <Diagram product={recipe} board={board}/>
      </section>
      <section className="ws-center">
        <div className="ws-board" aria-label="さぎょうだい">
          {[...board].map((id,i) => <button key={i} aria-pressed={held === i}
            aria-label={Math.floor(i/4)+1+'だんめ '+(i%4+1)+'ばん '+(id === '.' ? 'から' : materials[id as Material])}
            data-miss={check && goal[i] !== id} disabled={!!result||busy||materialBusy} onClick={() => tap(i)}>
            {id !== '.' && <Part id={id as Material}/>}
          </button>)}
        </div>
        <button className="ws-build" disabled={busy||materialBusy} onClick={() => result ? update(empty) : build()}>
          {result ? 'もうひとつ つくる' : 'くみたてる'}</button>
      </section>
      <section className="ws-supply">
        {result ? <>
          <h2>{furniture[result].name}</h2>
          <Picture item={result} paint={paint}/>
          <div className="ws-palette">{(Object.keys(paints) as Paint[]).map(id =>
            <button key={id} disabled={busy||materialBusy} aria-label={paints[id][0]} aria-pressed={paint === id}
              style={{backgroundColor:paints[id][1]}} onClick={() => { tint(id); play('press') }}>
              {paint === id && '✓'}</button>)}</div>
          {room.life?.economy?.equipment.bench && !bought && <button disabled={busy||materialBusy} onClick={()=>setQuantity(quantity===1?2:1)}>{quantity}こ つくる</button>}
          {bought ? <a className="ws-buy" href="#/room">おうちへ</a>
            : <button className="ws-buy" disabled={busy||materialBusy} onClick={() => setChecking(true)}>しあげる</button>}
        </> : <>
          <h2>ざいりょう</h2>
          <div className="ws-parts">{(Object.keys(materials) as Material[]).map(id =>
            <button key={id} aria-pressed={tool === id && held === undefined}
              onClick={() => { hold(undefined); select(id); play('press') }}>
              <Part id={id}/>{materials[id]}</button>)}</div>
          <div className="ws-clear">
            <button aria-pressed={tool === '.'} onClick={() => {
              if (held !== undefined) update(place(board,held,'.'))
              else select(tool === '.' ? 'W' : '.')
            }}>けす</button>
            <button disabled={board === empty} onClick={() => update(empty)}>ぜんぶ<br/>けす</button>
          </div>
        </>}
      </section>
    </div>
    <dialog ref={book} aria-label="レシピちょう">
      <header><h2>レシピちょう</h2><button onClick={() => book.current?.close()}>とじる</button></header>
      <div className="ws-list">{available.map(item =>
        <button key={item} aria-label={furniture[item].name} aria-pressed={recipe === item} onClick={() => {
          setRecipe(item)
          if (item !== recipe || result) update(empty)
          select(pattern(item).replaceAll('.','')[0] as Material)
          book.current?.close()
        }}>
          <Picture item={item} paint="plain"/><Diagram product={item}/>
          <span>{furniture[item].name}</span>
        </button>)}</div>
    </dialog>
    {result && checking && <MaterialsDialog plan={{kind:'furniture',product:result,quantity}} close={() => setChecking(false)} start={buy} onBusyChange={setMaterialBusy}/>}
  </main>
}
