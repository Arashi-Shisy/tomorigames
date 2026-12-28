import { takeProject } from '../../room/projects'
import { bake } from '../../room/store'
import { MaterialsDialog } from '../../room/MaterialsDialog'
import { useEffect, useReducer, useRef, useState } from 'react'
import { Icon } from '../../Icon'
import { play } from '../../sound'
import { Flan } from './Art'
import { Kitchen } from './Kitchen'
import { mixingTurns, initial, update, type Pudding } from './shop'
import './shop.css'

let current = initial

export function PuddingFactory() {
  const [shop, dispatch] = useReducer(update, current, state => {
    const work = takeProject('flan')
    return work ? { recipe:work.dish, turns:mixingTurns, added:[0,1,2] } : state
  })
  const dialog = useRef<HTMLDialogElement>(null)
  const [check, setCheck] = useState(false)
  const [done, finish] = useState<Pudding>()
  useEffect(() => { current = shop }, [shop])
  const plan = { kind:'flan', dish:shop.recipe } as const
  return <main className="shop" tabIndex={-1}>
    <h1>プリンこうじょう</h1>
    {done ? <div className="flan-ready">
      <Flan dish={done}/><p>もちものに はいったよ！</p>
      <button className="shop-button" onClick={() => finish(undefined)}>もうひとつ</button>
      <a className="shop-button" href="#/market">おみせに ならべる</a>
    </div> : <Kitchen shop={shop} act={action => {
      if (action.type === 'finish') return setCheck(true)
      if (action.type !== 'stir') play('press')
      dispatch(action)
    }}/>}
    {check && <MaterialsDialog plan={plan} close={() => setCheck(false)} start={async () => {
      if (await bake(plan)) {
        play('win')
        finish(shop.recipe)
        dispatch({type:'finish'})
      }
    }}/>}
    <a href="#/" className="round home" aria-label="ホーム"><Icon name="home"/></a>
    <button className="round reset" aria-label="やりなおす" onClick={() => dialog.current?.showModal()}>
      <Icon name="reset"/>
    </button>
    <dialog ref={dialog} aria-labelledby="reset-shop">
      <h2 id="reset-shop">はじめから やる？</h2>
      <form method="dialog">
        <button autoFocus>つづける</button>
        <button onClick={() => { finish(undefined); dispatch({type:'reset'}) }}>はじめから</button>
      </form>
    </dialog>
  </main>
}
