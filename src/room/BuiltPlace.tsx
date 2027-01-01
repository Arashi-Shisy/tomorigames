import { useState } from 'react'
import { Icon } from '../Icon'
import { play } from '../sound'
import { buildings,type Building } from './economy'
import { Avatar, Picture } from './Art'
import { Park } from './Park'
import { useRoom } from './store'
import { neighbors,type Guest } from './guests'
import './economy.css'

export function BuiltPlace({id,visitors=[]}:{id:string,visitors?:Guest[]}){
  const {room}=useRoom(), building=id as Building
  const [count,setCount]=useState(0), [fish,setFish]=useState<number>(), [guests,invite]=useState<Guest[]>(visitors)
  if(!Object.hasOwn(buildings,id)||!room.life?.economy?.buildings[building])return <main className="economy-board"><h1>まだ できていないよ</h1><a href="#/economy">まちの けいかくへ</a></main>
  if(building==='picnic')return <Park visitors={guests} built/>
  const water=building==='splash'
  return <main className={'built-place '+(water?'splash':'aquarium')} tabIndex={-1} aria-label={buildings[building].name}>
    <a className="round home" href="#/town" aria-label="まちへ もどる"><Icon name="home"/></a><h1>{buildings[building].name}</h1>
    <section className="built-play" aria-label={water?'みずあそび':'おさかな'}>
      {water?<button className="built-pool" onClick={()=>{setCount(count+1);play('pat')}} aria-label="みずを はねさせる"><Picture item="pool"/><span key={count} className={count?'splash-drops':''}>{count?'ぱしゃ！':'タップして あそぼう'}</span></button>:
        <div className="fish-tank">{[0,1,2,3,4].map(n=><button key={n} aria-label={'おさかな '+(n+1)} aria-pressed={fish===n} onClick={()=>{setFish(n);play('pat')}} style={{left:(10+(n*31)%70)+'%',top:(12+(n*23)%64)+'%'}}><svg viewBox="0 0 100 65" aria-hidden="true"><path fill={['#ffad3b','#f9cc66','#d98beb','#f47f7f','#fff0ae'][n]} stroke="#67452b" strokeWidth="3" d="M15 33 1 10 1 55Z M10 33Q43-16 89 33Q43 82 10 33Z"/><circle cx="69" cy="26" r="5" fill="#3b2b20"/><path d="M47 14Q34 33 47 51" fill="none" stroke="#67452b" strokeWidth="3"/></svg></button>)}<span role="status">{fish===undefined?'おさかなを みつけよう！':'こんにちは！'}</span></div>}
    </section>
    <section className="built-guests"><Avatar who="tomori" pose="smile"/>{guests.map(who=><Avatar key={who} who={who} pose="smile"/>)}</section>
    <footer><button onClick={()=>{const next=neighbors.find(who=>!guests.includes(who));if(next)invite([...guests,next]);play('giggle')}} disabled={guests.length===neighbors.length}>おともだちを よぶ</button><a href="#/economy">まちの けいかく</a></footer>
  </main>
}
