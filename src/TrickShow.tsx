import { useEffect, useState } from 'react'
import type { Trick } from './tricks'
import { Avatar, Picture } from './room/Art'
import { friends } from './room/model'
import { useRoom } from './room/store'
import foam from './art/bath/foam.webp'
import cream from './art/factory/cream.webp'
import { play } from './sound'
import './tricks.css'

type Surprise = { id: Trick, text: string }

export function TrickShow() {
  const [effect, show] = useState<Surprise>()
  const {room} = useRoom()
  useEffect(() => {
    let timer: number
    function start(event: Event) {
      show((event as CustomEvent<Surprise>).detail)
      play('giggle')
      clearTimeout(timer)
      timer = window.setTimeout(() => show(undefined), 3300)
    }
    window.addEventListener('tomori-trick', start)
    return () => { window.removeEventListener('tomori-trick', start); clearTimeout(timer) }
  }, [])
  if (!effect) return null
  const { id } = effect
  const many = id === 'bubbles' ? 50 : id === 'tower' ? 11 : 16
  const picture = id === 'photo' ? <div className="snap">{friends.map(who =>
    <Avatar key={who} who={who} pose="smile" outfit={room.outfits?.[who]}/>)}</div>
    : id === 'snowball' ? <div className="tumble"><Avatar who="purin" pose="smile"/></div>
    : id === 'sort' ? <svg className="robot-spin" viewBox="0 0 120 100" stroke="currentColor" strokeWidth="4">
      <path d="M60 25V10"/><circle cx="60" cy="10" r="7" fill="#fc8181"/>
      <rect x="9" y="23" width="102" height="72" rx="18" fill="#9edaff"/>
      <rect x="22" y="38" width="76" height="43" rx="16" fill="#fff9dc"/>
      <path d="M30 59q9-15 18 0m22 0q9-15 18 0M48 66q11 14 23 0" fill="none"/>
    </svg> : id === 'art' ? <div className="art-arc"/>
    : ['hide','laugh','bell','dance'].includes(id) ? <div className="peek">
      <Avatar who="purin" pose="smile"/><Avatar who="muffin" pose="smile"/></div>
    : id !== 'giant' && Array.from({length:many}, (_,i) => <i key={i} style={{
      left:id === 'tower' ? '50%' : (i * 37 % 101) + '%',
      top:id === 'tower' ? (86 - i * 8.5) + '%' : (i * 57 % 99) + '%',
      animationDelay: (i % 6) * .1 + 's',
    }}>{id === 'bubbles' || id === 'tower' ? <img src={id === 'bubbles' ? foam : cream} alt=""/>
      : id === 'study' ? <svg viewBox="0 0 60 60"><path fill="none" stroke="#fa5151" strokeWidth="4" d="M30 8C46-5 59 9 51 21Q65 37 49 45Q44 64 30 52Q10 65 10 44Q-5 37 8 21Q6 1 30 8ZM23 42C49 45 52 17 30 17S17 38 29 35Q40 33 30 27"/></svg> : <Picture item={id === 'meal' ? 'pancake' : id === 'shoot' && i%3 === 0 ? 'rocket' : 'star'}/>}</i>)
  return <div className="trick" data-trick={id} role="status">
    <div aria-hidden="true">{picture}</div><strong>{effect.text}</strong>
  </div>
}
