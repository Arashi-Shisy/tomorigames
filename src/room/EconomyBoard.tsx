import { useEffect, useRef, useState } from 'react'
import { Icon } from '../Icon'
import { Avatar, Coin, Picture, Wallet } from './Art'
import { buyers, buildings, buildPieces, demandRound, equipment, type Building, type Equipment } from './economy'
import { items, residents, type Furniture } from './model'
import { life, useRoom } from './store'
import { shippingList } from './market'
import { kind } from './copies'
import { play } from '../sound'
import './economy.css'

export function useEconomyRefresh() {
  const {room,name}=useRoom()
  const round=demandRound(room), current=room.life?.economy?.round
  useEffect(()=>{if(name && current!==round) void life({op:'economyRefresh'})},[name,round,current])
}
export function EconomyBoard({initial}:{initial?:string}){
  const {room}=useRoom(), e=room.life?.economy
  useEconomyRefresh()
  const [tab,setTab]=useState<'orders'|'tools'|'town'>(initial&&Object.hasOwn(buildings,initial)?'town':'orders')
  const [busy,setBusy]=useState(false), [status,setStatus]=useState(''), [selected,select]=useState<Equipment|Building|undefined>(initial&&Object.hasOwn(buildings,initial)?initial as Building:undefined)
  const detail=useRef<HTMLElement>(null)
  useEffect(()=>{if(selected)detail.current?.scrollIntoView({block:'nearest'})},[selected])
  const goal=e?.goal
  const entry=selected && (selected in equipment?equipment[selected as Equipment]:buildings[selected as Building])
  const isBuild=!!selected && selected in buildings
  const complete=selected && (isBuild?e?.buildings[selected as Building]:e?.equipment[selected as Equipment])
  const enough=entry && room.coins>=entry.price && (!isBuild||!!buildPieces(room,selected as Building))
  async function commit(command:Parameters<typeof life>[0]){if(busy)return;setBusy(true);const ok=await life(command);setBusy(false);setStatus(ok?'できたよ！':'もちものを たしかめてね');if(ok)play('coin');return ok}
  function goalEntry(id:Equipment|Building){return id in equipment?equipment[id as Equipment]:buildings[id as Building]}
  return <main className="economy-board" tabIndex={-1} aria-label="まちの けいかく">
    <header><a className="round" href="#/town" aria-label="まちへ もどる"><Icon name="home"/></a><h1>まちの けいかく</h1><Wallet/></header>
    <div className="eco-goal"><span>つくりたい もの</span>{goal?<><b>{goalEntry(goal).name}</b><Coin/>{Math.min(room.coins,goalEntry(goal).price)} / {goalEntry(goal).price}</>:<span>すきな ものを えらぼう</span>}</div>
    <nav aria-label="けいかくの しゅるい">{([['orders','おねがい'],['tools','どうぐ・おみせ'],['town','まちづくり']] as const).map(([id,text])=><button key={id} aria-pressed={tab===id} onClick={()=>{setTab(id);select(undefined)}}>{text}</button>)}<a className="investment-link" href="#/investments"><Coin/>コインと おたから</a></nav>
    <p className="eco-status" role="status">{status||(!e?'よみこみちゅう':tab==='orders'?'だれが なにを ほしいかな？':tab==='tools'?'できることを ふやそう！':'みんなの まちを つくろう！')}</p>
    <section className="eco-list" data-tab={tab}>
      {tab==='orders' && buyers.map(who=>{const order=e?.orders[who];return <article key={who} className="eco-order"><Avatar who={who}/><div><h2>{residents[who].name}</h2>{order?<><Picture item={order.item}/><span>{items[order.item].name} 1こ</span><b><Coin/>{items[order.item].price}</b></>:<span>いまは だいじょうぶ</span>}</div>{order&&(order.accepted?<a href={'#/visit/'+who}>とどけに いく</a>:<button disabled={busy} onClick={()=>void commit({op:'economyAccept',who,item:order.item})}>ひきうける</button>)}</article>})}
      {tab!=='orders' && (tab==='tools'?Object.keys(equipment):Object.keys(buildings)).map(key=>{const id=key as Equipment|Building, data=goalEntry(id), done=id in equipment?e?.equipment[id as Equipment]:e?.buildings[id as Building];return <button className="eco-project" aria-pressed={selected===id} key={id} onClick={()=>select(id)}><span className="eco-object"><ProjectPicture id={id}/></span><span><b>{data.name}</b><small>{data.effect}</small></span><b>{done?'できた！':<><Coin/>{data.price}</>}</b></button>})}
    </section>
    {entry && selected && <section ref={detail} className="eco-detail" aria-label="えらんだ けいかく"><h2>{entry.name}</h2><p>{entry.effect}</p>{complete?<p>できあがり！</p>:<div><Coin/>{room.coins} / {entry.price}</div>}{isBuild&&!complete&&Object.entries(buildings[selected as Building].goods).map(([key,n])=>{const count=shippingList(room).filter(id=>kind(id)===key&&Object.hasOwn(room.life?.paints??{},id)).length;return <div key={key}><Picture item={key as Furniture}/>{items[key as Furniture].name} {Math.min(count,n)} / {n}</div>})}<footer><button disabled={busy||!e||goal===selected||!!complete} onClick={()=>void commit({op:'economyGoal',id:selected})}>めざす</button>{complete?isBuild?<a href={'#/built/'+selected}>あそぶ</a>:<a href={selected==='machine'?'#/factory':selected==='store'?'#/market':'#/workshop'}>つかう</a>:<button disabled={busy||!e||!enough} onClick={()=>void commit(isBuild?{op:'economyBuild',id:selected as Building,price:entry.price}:{op:'economyBuy',id:selected as Equipment,price:entry.price})}>{isBuild?'つくる':'かう'} <Coin/>{entry.price}</button>}</footer></section>}
  </main>
}
function ProjectPicture({id}:{id:Equipment|Building}){
  if(id==='picnic')return <Picture item="bench"/>
  if(id==='splash')return <Picture item="pool"/>
  if(id==='aquarium')return <Picture item="tank"/>
  if(id==='machine')return <Picture item="cake"/>
  if(id==='tools')return <Picture item="piano"/>
  if(id==='bench')return <Picture item="books"/>
  return <Picture item="chest"/>
}
