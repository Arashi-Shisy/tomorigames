import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Picture, Avatar, GiftIcon } from './Art'
import { items } from './model'
import { life, useRoom } from './store'
import { surprises, today, tokyoDay, type Occasion } from './calendar'
import { play } from '../sound'
import './daily.css'

export function Shower({ event }: { event: Occasion }) {
  const icon = event === 'shower' ? '●' : event === 'winter' ? '❄' :
    event === 'flowers' ? '✿' : event === 'beans' ? '●' : event === 'costume' ? '☾' : '★'
  return <div className="festive" data-event={event} aria-hidden="true">
    {Array.from({length:26},(_,i) => <i key={i} style={{
      left:i*31%100+'%',top:i*23%100+'%',animationDelay: -(i%13)*.3+'s',
    }}>{icon}</i>)}
  </div>
}

export function Treasure({ found, seed }: { found: () => void, seed: string }) {
  const x = [...seed].reduce((n,c) => n + c.charCodeAt(0),0)
  return <button className="hidden-gift" style={{ left:[19,39,59,79][x%4]+'%', top:x%3 ? '65%' : '40%' }}
    onClick={found} aria-label="たからもの"><Picture item="star"/></button>
}

export function Daily({ close }: { close: () => void }) {
  const { room, name } = useRoom()
  const [date, setDate] = useState(() => tokyoDay())
  const [search, hunt] = useState(false)
  const [show, announce] = useState(true)
  const [busy, lock] = useState(false)
  const [invalid, warn] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const birthday = room.life?.birthday
  const event = today(date,name,birthday)
  const [title,item,action] = surprises[event]
  const done = room.life?.daily === date
  useEffect(() => {
    const timer = window.setInterval(() => setDate(tokyoDay()), 30000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    announce(true)
    hunt(false)
    const timer = window.setTimeout(() => announce(false), 9400)
    return () => clearTimeout(timer)
  }, [date])
  function open() {
    close()
    play('press')
    announce(false)
    dialog.current?.showModal()
  }
  async function collect() {
    lock(true)
    if (await life({ op:'daily', date, event })) play('win')
    lock(false)
    hunt(false)
    if (!dialog.current?.open) open()
  }
  return <>
    <button onClick={open}><GiftIcon/>きょうの おたのしみ</button>
    {createPortal(<>
      {show && !done && <><Shower event={event}/><button className="today-call" onClick={open}>
        <Picture item={item}/>{title}</button></>}
      {search && !done && <Treasure seed={date} found={() => { if (!busy) void collect() }}/>}
      <dialog className="room-panel album daily" ref={dialog} aria-label="きょうの おたのしみ">
        <Shower event={event}/>
        <header><h2>{title}</h2><button onClick={() => dialog.current?.close()}>とじる</button></header>
        <div className="daily-art">
          {event === 'chef' && <Avatar who="purin" outfit="chef"/>}
          {event === 'festival' && <Avatar who="muffin" outfit="yukata"/>}
          {event === 'costume' && <Avatar who="purin" outfit="wizard"/>}
          {event === 'birthday' && <Avatar who="muffin" pose="smile"/>}
          {!done && ['winter','parcel'].includes(event) ? <GiftIcon/> : <Picture item={item}/>}
        </div>
        <div className="album-tools">
          {done ? <strong>{items[item].name}を もらったよ！</strong> :
            <button disabled={busy} onClick={() => {
              if (event === 'treasure') { dialog.current?.close(); hunt(true) }
              else void collect()
            }}>{event === 'treasure' ? 'さがす' : action}</button>}
        </div>
        <details><summary>おたんじょうび {birthday?.replace('-', ' / ')}</summary>
          <form className="album-tools" onSubmit={e => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            const date = data.get('month') + '-' + data.get('day')
            const valid = new Date('2000-' + date).toISOString().slice(5,10) === date
            warn(!valid)
            if (!valid) return
            void life({ op:'birthday', date })
            play('press')
          }}>
            {['month','day'].map((field,i) => <label key={field}>
              <select name={field} defaultValue={birthday?.split('-')[i]}>
                {Array.from({length:i ? 31 : 12}, (_,j) => <option value={String(j+1).padStart(2,'0')} key={j}>{j+1}</option>)}
              </select>{i ? 'にち' : 'がつ'}</label>)}
            <button>きめる</button><button type="button" onClick={() => void life({op:'birthday',date:''})}>けす</button>
          </form>
          {invalid && <p role="alert">ひにちを たしかめてね</p>}
        </details>
      </dialog>
    </>,document.body)}
  </>
}
