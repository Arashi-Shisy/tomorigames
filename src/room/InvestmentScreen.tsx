import { useEffect, useRef, useState } from 'react'
import { Icon } from '../Icon'
import { Avatar, Coin } from './Art'
import { useEconomyRefresh } from './EconomyBoard'
import { InvestmentArt } from './InvestmentArt'
import { demandRound } from './economy'
import { treasures, treasureDemand, treasurePrice, treasureValue, vendingPending, vendingPrice, vendingVisitors, type Treasure, type InvestmentChange } from './investments'
import { life, useRoom } from './store'
import { play } from '../sound'
import './investments.css'

export function InvestmentScreen(){
  const {room,status:syncStatus,conflict}=useRoom()
  useEconomyRefresh()
  const [tab,setTab]=useState<'vending'|'treasures'>('vending')
  const [busy,setBusy]=useState(false), gate=useRef(false)
  const [message,setMessage]=useState('')
  useEffect(()=>{if(conflict)setMessage('ねだんや コインが かわったよ。もういちど えらんでね')},[conflict])
  const round=demandRound(room), state=room.life?.investments
  const vending=state?.vending,pending=vendingPending(round,vending)
  const disabled=busy||syncStatus!=='saved'||!room.life?.economy
  async function commit(change:InvestmentChange,success:string) {
    if(gate.current||disabled)return
    gate.current=true;setBusy(true)
    try { const ok=await life(change);setMessage(ok?success:'ねだんや コインを たしかめてね');if(ok)play('coin') }
    catch { setMessage('もういちど ためしてね') }
    finally {gate.current=false;setBusy(false)}
  }
  return <main className="economy-board investment-board" tabIndex={-1} aria-label="コインと おたから">
    <header><a className="round" href="#/economy" aria-label="まちの けいかくへ もどる"><Icon name="home"/></a><h1>コインと おたから</h1></header>
    <div className="investment-wallet">
      <div><span>おさいふ</span><strong><Coin/>{room.coins}</strong><small>すぐに つかえる</small></div>
      <div><span>もっている おたから</span><strong><Coin/>{treasureValue(room)}</strong><small>いま うると いくら？</small></div>
    </div>
    <nav aria-label="えらぶ">{(['vending','treasures'] as const).map(id=><button key={id} aria-pressed={tab===id} onClick={()=>{setTab(id);setMessage('')}}>{id==='vending'?'じどうはんばいき':'おたからいちば'}</button>)}</nav>
    <p className="investment-status" role="status">{conflict?'ねだんや コインが かわったよ。もういちど えらんでね':syncStatus!=='saved'?'コインを かくにんちゅう…':message||(tab==='vending'?'おいておくと おきゃくさんが くるよ':'ほしい ひとが ふえると ↑ へると ↓')}</p>
    {tab==='vending'?<section className="vending-stall">
      <InvestmentArt id="vending"/>
      <div className="vending-details"><h2>じどうはんばいき</h2>
      {!vending?<><p>おかねを はらって おくと、あそんでいる あいだも ジュースが うれるよ。</p><button className="investment-primary" disabled={disabled||room.coins<vendingPrice} onClick={()=>void commit({op:'vendingInstall',price:vendingPrice},'じどうはんばいきを おいたよ！')}>おく <Coin/>{vendingPrice}</button></>:<>
        <p>いまの おきゃくさん：{vendingVisitors(round)}にん</p>
        <div className="vending-progress"><span>これまでの もうけ</span><strong><Coin/>{vending.earned} / {vendingPrice}</strong><progress value={Math.min(vending.earned,vendingPrice)} max={vendingPrice} aria-label="かった ときの コインを とりもどす"/></div>
        <p>たまった コイン <strong><Coin/>{pending.amount}</strong></p>
        <button className="investment-primary" disabled={disabled||pending.amount===0} onClick={()=>void commit({op:'vendingCollect',...pending},'コインを うけとったよ！')}>うけとる <Coin/>{pending.amount}</button>
        <small>1にん 4コイン。じかんが たつか、あそぶと たまるよ。</small>
      </>}
      </div>
    </section>:<section className="treasure-stalls" aria-label="おたから">
      {(Object.keys(treasures) as Treasure[]).map(id=>{
        const item=treasures[id],held=state?.treasures?.[id],price=treasurePrice(round,id),demand=treasureDemand(round,id)
        const prev=treasurePrice(Math.max(0,round-1),id)
        return <article key={id} className="treasure-stall">
          <InvestmentArt id={id}/><h2>{item.name}</h2>
          <div className="treasure-demand" aria-label={demand.length+'にんが ほしい'}>{demand.length?demand.map(who=><Avatar key={who} who={who}/>):<span>いまは いないよ</span>}</div>
          <span>ほしい ひと {demand.length}にん</span>
          <strong><Coin/>{price} <small className={price>prev?'price-up':price<prev?'price-down':''}>{price>prev?'↑':price<prev?'↓':'→'}</small></strong>
          {held?<><small>かった とき <Coin/>{held.paid}</small><button disabled={disabled} onClick={()=>void commit({op:'treasureSell',id,price,boughtRound:held.round,paid:held.paid},'おたからが コインに なったよ！')}>うる <Coin/>{price}</button></>:<><small>まだ もっていないよ</small><button className="investment-primary" disabled={disabled||room.coins<price} onClick={()=>void commit({op:'treasureBuy',id,price},'おたからを かったよ！')}>かう <Coin/>{price}</button></>}
        </article>
      })}
    </section>}
  </main>
}
