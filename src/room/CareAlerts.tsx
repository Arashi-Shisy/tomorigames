import { useEffect, useRef, useState } from 'react'
import { Avatar, Coin, Picture } from './Art'
import { Meters, displayName } from './Stage'
import { careNeeds, giftResponse, residentsNeedingCare } from './careWants'
import { gifts, type Gift, type Resident } from './model'
import { move, useRoom } from './store'
import { play } from '../sound'
import './care-alerts.css'

export function CareAlerts({route}:{route:string}){
  const {room,name}=useRoom(), people=residentsNeedingCare(room)
  const hungryCount=people.filter(who=>careNeeds(room,who).hungry).length, lonelyCount=people.filter(who=>careNeeds(room,who).lonely).length
  const firstHungry=people.find(who=>careNeeds(room,who).hungry)
  const dialog=useRef<HTMLDialogElement>(null)
  const [open,show]=useState(false),[busy,lock]=useState(false),[status,say]=useState('')
  // A route change closes only this panel. It never forces the child out of a game.
  useEffect(()=>{if(dialog.current?.open)dialog.current.close();show(false);say('')},[route,name])
  if(!name||route==='#/parent'||route==='#/login'||(!people.length&&!open))return null
  async function act(who:Resident,item:Gift){
    if(busy)return
    lock(true)
    const owned=!!room.bag[item]
    const ok=await move(owned?{action:'give',item,target:who}:{action:'buy',item,target:String(gifts[item].price)})
    if(ok){play(owned?'win':'coin');say(owned?displayName(who,name)+'：'+giftResponse(room,who,item):gifts[item].name+'を かったよ！')}
    else say('もちものと コインを たしかめてね')
    lock(false)
  }
  return <>
    {!!people.length&&<button className="care-alert-button" aria-label={'おせわが ひつような おともだち '+people.length+'にん、ぺこぺこ '+hungryCount+'にん、さみしい '+lonelyCount+'にん'} onClick={()=>{say('');show(true);dialog.current?.showModal();play('press')}}>
      <span>おせわ <b>{people.length}</b></span><span className="care-alert-counts">
        {firstHungry&&<span title="ぺこぺこ"><Picture item={careNeeds(room,firstHungry).food}/>{hungryCount}</span>}
        {!!lonelyCount&&<span title="さみしい"><svg viewBox="0 0 48 40" aria-hidden="true"><path d="M24 35C13 29 3 22 3 12 3 2 18 0 24 10 30 0 45 2 45 12 45 22 35 29 24 35Z" fill="#ed8d9f" stroke="currentColor" strokeWidth="3"/></svg>{lonelyCount}</span>}
      </span>
    </button>}
    <dialog ref={dialog} className="care-alert-panel" aria-label="みんなの おせわ" onClose={()=>{show(false);say('')}} onCancel={e=>{if(busy)e.preventDefault()}}>
      <header><h2>みんなの おせわ</h2><span aria-label={'コイン '+room.coins+'まい'}><Coin/>{room.coins}</span><button disabled={busy} onClick={()=>dialog.current?.close()}>とじる</button></header>
      <p role="status" className="care-alert-feedback">{status||(!people.length?'みんな ごきげん！':'なにを ほしがっているかな？')}</p>
      {people.map(who=>{const need=careNeeds(room,who);return <article className="care-person" key={who}>
        <div className="care-person-name"><Avatar who={who}/><h3>{displayName(who,name)}</h3><Meters room={room} who={who}/></div>
        <div className="care-requests">{([...(need.hungry?[['ぺこぺこ',need.food,'たべたい'] as const]:[]),...(need.lonely?[['さみしい',need.gift,'ほしい'] as const]:[])]).map(([reason,item,wish])=>{
          const owned=room.bag[item]??0,price=gifts[item].price
          return <section key={reason} className="care-request" data-reason={reason}>
            <Picture item={item}/><div><small>{reason}</small><b>{gifts[item].name}</b><span>{wish}</span></div>
            <button disabled={busy||(!owned&&room.coins<price)} aria-label={gifts[item].name+(owned?'を わたす':'を '+price+' コインで かう')} onClick={()=>void act(who,item)}>{owned?<>わたす<br/><small>もちもの {owned}</small></>:<>かう <Coin/>{price}</>}</button>
          </section>
        })}</div>
      </article>})}
      <p className="care-note">ほかの ごはんや プレゼントでも よろこぶよ。</p>
    </dialog>
  </>
}
