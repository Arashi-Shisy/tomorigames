import { Marks } from '../../room/Marks'
import { useState } from 'react'
import customers from '../../art/customers.webp'
import dance from '../../art/danceA.webp'
import gifts from '../../art/villageFriends.webp'
import { friends } from './round'

const art = import.meta.glob<string>('../../art/hide/*.webp', { eager: true, import: 'default' })
export const picture = (id: string | number) => art['../../art/hide/' + id + '.webp']

export function Prop({ id, name }: { id: number, name: string }) {
  const [failed, setFailed] = useState(false)
  return failed ? <span className="hs-label">{name}</span> :
    <img className="hs-object" src={picture(id)} alt={name} draggable={false} onError={() => setFailed(true)}/>
}

type Pose = 'wait' | 'look' | 'smile' | 'walk'
const frames = {
  wait: [[47, 31, 460], [67, 551, 420]],
  smile: [[1026, 31, 460], [1045, 551, 420]],
  look: [[846, 575, 393], [1200, 652, 316]],
  walk: [[37, 560, 410], [427, 674, 294]],
}

export function Friend({ who, pose = 'wait' }: { who: number, pose?: Pose }) {
  const [x, y, size] = frames[pose][who]
  const [failed, setFailed] = useState(false)
  return failed ? <span className="hs-label">{friends[who]}</span> :
    <svg className="hs-friend" viewBox={[x, y, size, size].join(' ')} aria-hidden="true"
      style={pose === 'look' || pose === 'walk' ? { clipPath: who ? 'inset(0 0 0 9%)' : 'inset(0 3% 0 0)' } : undefined}>
      <image href={pose === 'look' || pose === 'walk' ? dance : customers}
        width="1536" height="1024" onError={() => setFailed(true)}/>
      <svg x={x} y={y} width={size} height={size}><Marks who={who ? 'muffin' : 'purin'}/></svg>
    </svg>
}

export function Surprise({ index }: { index: number }) {
  const i = index + 3
  return <span className="hs-toy" style={{
    backgroundImage: 'url(' + gifts + ')',
    backgroundPosition: (i % 3) * 50 + '% ' + Math.floor(i / 3) * 50 + '%',
  }}/>
}

export function SearchIcon() {
  return <svg viewBox="0 0 40 40" aria-hidden="true" stroke="currentColor" strokeWidth="3.5">
    <path d="M24 20L37 33Q39 39 33 37L20 24Z" fill="#e69455"/>
    <circle cx="16" cy="16" r="13" fill="#b9ebff"/>
    <path d="M9 15Q10 10 15 9" stroke="white" fill="none" strokeLinecap="round"/>
  </svg>
}
