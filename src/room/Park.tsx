import { useEffect, useRef, useState } from 'react'
import { Icon } from '../Icon'
import { play } from '../sound'
import { StockPicture } from './Album'
import { Avatar, Picture } from './Art'
import { food } from './balance'
import { CareSigns } from './CareSigns'
import { neighbors, type Guest } from './guests'
import { residents, type Resident } from './model'
import { picnicTable, type Snack, type Plates } from './picnic'
import { displayName } from './Stage'
import { picnic, useRoom } from './store'
import './park.css'

const foods = Object.keys(food) as Snack[]
type Point = { x:number, y:number }
const starts: Point[] = [{x:50,y:56},{x:27,y:52},{x:73,y:52},{x:15,y:76},{x:50,y:79},{x:85,y:76}]

export function Park({ visitors,built=false }: { visitors:Guest[],built?:boolean }) {
  const { room, name } = useRoom()
  const [friends, invite] = useState<Guest[]>(visitors)
  const group: Resident[] = ['tomori',...friends]
  const [spread, unfold] = useState(false)
  const [plates, serve] = useState<Plates>({})
  const [seat, select] = useState<Resident>('tomori')
  const [busy, lock] = useState(false)
  const [eating, celebrate] = useState<Plates>({})
  const [message, say] = useState('')
  const [positions, move] = useState<Partial<Record<Resident,Point>>>({})
  const [active, choose] = useState<Resident>('tomori')
  const [ball, kick] = useState({x:63,y:72})
  const guests = useRef<HTMLDialogElement>(null)
  const menu = useRef<HTMLDialogElement>(null)
  const { meals, remaining } = picnicTable(room.bag,group,plates)
  const available = foods.filter(item => remaining[item])
  const ready: Plates = Object.fromEntries(meals.map(m => [m.target,m.item]))
  const label = (who:Resident) => displayName(who,name)

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => { say(''); celebrate({}) },2200)
    return () => clearTimeout(timer)
  }, [message])

  function toggle(who:Guest) {
    if (friends.includes(who)) {
      invite(friends.filter(id => id !== who))
      serve({...ready,[who]:undefined})
      if (active === who) choose('tomori')
    } else invite([...friends,who])
    play('giggle')
    guests.current?.close()
  }

  function dish(who:Resident) {
    select(who)
    menu.current?.showModal()
    menu.current?.scrollTo(0,0)
    play('press')
  }
  function put(item?:Snack) {
    serve({...ready,[seat]:item})
    menu.current?.close()
    play('pat')
  }
  async function eat() {
    if (busy || !meals.length) return
    lock(true)
    const ok = await picnic(group,ready)
    lock(false)
    if (!ok) return say('もちものを たしかめてね')
    celebrate(ready)
    serve({})
    say(meals.length > 1 ? 'みんなで もぐもぐ！ おいしいね！' : 'もぐもぐ！ おいしい！')
    play('win')
  }
  function pass() {
    const next = group[(group.indexOf(active)+1)%group.length]
    const point = positions[next] ?? starts[group.indexOf(next)]
    kick(group.length === 1 ? {x:ball.x > 50 ? 24 : 76,y:62} : {x:point.x > 50 ? point.x-9 : point.x+9,y:point.y})
    choose(next)
    play('pat')
  }
  const waiting = busy || !!Object.keys(eating).length
  return <main className="park" tabIndex={-1} aria-label={built?'ピクニックひろば':'こうえん'}>
    <a href="#/town" className="round home" aria-label="まちへ もどる"><Icon name="home"/></a>
    <h1>{built?'ピクニックひろば':'こうえん'}</h1>
    {built&&[9,77].map(left=><div key={left} style={{position:'absolute',left:left+'%',top:'41%',width:'14%',pointerEvents:'none'}}><Picture item="bench"/></div>)}
    <div className="park-field" onClick={event => {
      if (spread || event.target !== event.currentTarget) return
      const rect = event.currentTarget.getBoundingClientRect()
      const x = Math.max(10,Math.min(90,100 * (event.clientX - rect.left) / rect.width))
      const y = Math.max(38,Math.min(79,100 * (event.clientY - rect.top) / rect.height))
      move({...positions,[active]:{x,y}})
      play('press')
    }}/>
    <div className={spread ? 'picnic' : 'playmates'} data-large={group.length > 3}>
      {group.map((who,index) => {
        const point = positions[who] ?? starts[index]
        const snack = eating[who] ?? ready[who]
        return <div className="park-seat" key={who} style={spread ? undefined : {left:point.x+'%',top:point.y+'%'}}>
          <button className="park-friend" disabled={waiting} aria-label={label(who)}
            aria-pressed={!spread && active === who} onClick={() => {
              if (spread) return dish(who)
              choose(who)
              play('giggle')
            }}>
            <Avatar who={who} pose={eating[who] ? 'smile' : spread ? 'sit' : active === who ? 'smile' : 'wait'} outfit={room.outfits?.[who]}/>
            {!eating[who] && <CareSigns room={room} who={who}/>}
          </button>
          {spread && <button className="picnic-plate" disabled={waiting} data-eating={!!eating[who]}
            aria-label={label(who)+'の おさら'+(snack ? ' '+food[snack].name : '')} onClick={() => dish(who)}>
            {snack ? <StockPicture item={snack}/> : '＋'}
          </button>}
        </div>
      })}
    </div>
    {!spread && <button className="park-ball" aria-label="ボールを ける" style={{left:ball.x+'%',top:ball.y+'%'}} onClick={pass}/>}
    <p role="status">{message || (spread ? meals.length ? 'おさらを おすと かえられるよ' : 'おさらに たべものを のせよう！' : 'すきな ところを おして おさんぽ！')}</p>
    <nav>
      <button className="room-action mint" disabled={waiting} onClick={() => guests.current?.showModal()}><Avatar who="purin" pose="smile"/>よぶ</button>
      <button className="room-action pink" disabled={waiting} onClick={() => {
        unfold(!spread)
        serve({})
        play('press')
      }}><i/>{spread ? 'たたむ' : 'シートを ひろげる'}</button>
      {spread && <button className="room-action" disabled={waiting || !meals.length} onClick={eat}>いただきます</button>}
    </nav>
    <dialog ref={guests} className="room-panel album guest-book">
      <header><h2>こうえんに よぶ</h2><button onClick={() => guests.current?.close()}>とじる</button></header>
      <div className="guest-list">{neighbors.map(who => <button key={who} onClick={() => toggle(who)}>
        <Avatar who={who} outfit={room.outfits?.[who]}/>{residents[who].name}
        <CareSigns room={room} who={who}/>
        <span>{friends.includes(who) ? 'またね' : 'よぶ'}</span>
      </button>)}</div>
    </dialog>
    <dialog ref={menu} className="room-panel park-menu">
      <header><h2>たべもの</h2><button className="round" aria-label="とじる" onClick={() => menu.current?.close()}>×</button></header>
      <p>{label(seat)}の おさら</p>
      <div className="room-catalog">
        {ready[seat] && <button className="room-item" onClick={() => put()}><StockPicture item={ready[seat]}/>しまう</button>}
        {available.map(item => <button key={item} className="room-item" onClick={() => put(item)}>
          <StockPicture item={item}/>{food[item].name} × {remaining[item]}
        </button>)}
      </div>
      {!available.length && !ready[seat] && (meals.length
        ? <p>たべものは ぜんぶ おさらに のってるよ</p>
        : <p>たべものを あつめよう！ <a href="#/shop">おみせへ</a></p>)}
    </dialog>
  </main>
}
