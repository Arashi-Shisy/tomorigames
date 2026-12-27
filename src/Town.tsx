import { useEffect, useState } from 'react'
import { Icon } from './Icon'
import { Avatar, Picture, StoreIcon } from './room/Art'
import { useRoom } from './room/store'
import { play } from './sound'
import './town.css'

const destinations = [
  ['snow','ゆきやま','winter',16,12],
  ['kindergarten','ようちえん','easel',39,10],
  ['study','がっこう','books',61,10],
  ['shoot','うちゅうセンター','rocket',84,12],
  ['hide','こうえん','slide',11,36],
  ['doctor','びょういん','doctor',31,35],
  ['workshop','かぐこうじょう','horse',50,35],
  ['delivery','ゆうびんきょく','plane',69,35],
  ['sorting','しわけセンター','robot',89,36],
  ['dance','ダンスホール','piano',11,60],
  ['blocks','つみきひろば','blocks',30,61],
  ['room','おうち','house',50,61],
  ['shop','おみせ','house',70,61],
  ['factory','おかしこうじょう','cake',89,60],
  ['bath','おふろやさん','duck',17,85],
  ['bedtime','おひるねのもり','bed',39,86],
  ['meal','しょくどう','rice',61,86],
  ['pudding','プリンやさん','flan',83,85],
] as const

function Cottage({ id }: { id: string }) {
  const shop = ['shop','pudding','meal','factory'].includes(id)
  const outdoors = ['snow','hide','blocks','bedtime'].includes(id)
  return <svg viewBox="0 0 140 96" aria-hidden="true" stroke="#723d20" strokeWidth="3.5" strokeLinejoin="round">
    <ellipse cx="70" cy="85" rx="64" ry="10" stroke="none" fill="#54733755"/>
    {outdoors ? <g fill={id === 'snow' ? '#fff' : '#88ca68'}>
      <path d="M4 84 41 9 83 84Z"/><path d="M53 84 99 3 137 84Z"/>
      <path d="M2 84Q22 51 52 74Q59 59 85 71Q117 46 138 84Z" fill={id === 'snow' ? '#d1f4ff' : '#bbdf69'}/>
    </g> : <>
      <path fill="#ffe9ab" d="M20 40h100v47H20z"/>
      {shop ? <>
        <path fill="var(--roof)" d="M24 9h92l15 32H9Z"/>
        <path fill="#fff6de" stroke="none" d="M32 11h17l-4 29H21ZM65 11h13l4 29H60ZM96 11h13l10 29h-17Z"/>
        <path fill="var(--roof)" d="M9 41h122q0 22-20 9-10 11-20 0-12 11-22 0-10 11-20 0-10 11-20 0Q9 64 9 41Z"/>
      </> : <>
        <path d="M96 30V7h15v30Z" fill="#e8815f"/>
        <path d="M7 42 69 3l64 39-6 8L69 20 13 50Z" fill="var(--roof)"/>
        <path d="M37 38 69 21l33 17" fill="#ffe9ab" stroke="none"/>
      </>}
      <path d="M26 59h15v16H26zM99 59h15v16H99z" fill="#a5e4f4"/>
      <path d="M26 66h15m58 0h15" fill="none"/>
    </>}
  </svg>
}

export function Town() {
  const { room } = useRoom()
  const [stop, travel] = useState<typeof destinations[number]>()
  useEffect(() => {
    if (!stop) return
    const timer = window.setTimeout(() => {
      location.hash = '#/' + stop[0]
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 80 : 1050)
    return () => clearTimeout(timer)
  }, [stop])
  return <main className="town" tabIndex={-1}>
    <a className="round home" href="#/" aria-label="ホーム"><Icon name="home"/></a>
    <h1>みんなの まち</h1>
    <div className="town-map">
      <svg className="paths" viewBox="0 0 1000 800" preserveAspectRatio="none" aria-hidden="true">
        <path strokeLinecap="round" d="M-40 350Q260 397 500 320T1040 350M160 86Q504 40 840 86Q970 345 827 680Q570 756 173 680Q40 334 160 86ZM395 74 300 285 300 488 390 681M610 74 690 285 700 488 610 685M102 487H888M500 62V704"
          stroke="#ffe7a0" fill="none" strokeWidth="54" strokeLinejoin="round"/>
        {[[52,165],[268,179],[744,189],[930,187],[212,377],[784,424],[100,612],[883,605],[510,725]].map(([x,y]) =>
          <g key={x} transform={'translate('+x+' '+y+')'} stroke="#6f9a49" strokeWidth="3">
            <path fill="#8acc5b" d="M-24 9Q-38-19-8-16Q0-42 17-19Q43-20 32 9Z"/>
            <path stroke="#fff8d7" strokeWidth="10" strokeLinecap="round" d="M-12-2h1M5-12h1M16 1h1"/>
          </g>)}
        <circle cx="500" cy="286" r="78" fill="#fff0b8" stroke="#efc36c" strokeWidth="6"/>
      </svg>
      {destinations.map(place => {
        const [id,title,item,x,y] = place
        return <button key={id} className="facility" style={{left:x+'%',top:y+'%'}}
          data-place={id} aria-pressed={stop === place} onClick={() => {
            if (!stop) { play('press'); travel(place) }
          }}>
          <span><Cottage id={id}/>
            {id === 'shop' ? <StoreIcon/> : <Picture item={item} who="muffin"/>}
          </span>
          <b>{title}</b>
        </button>
      })}
      <div className="traveler" data-travel={!!stop} style={{left:(stop?.[3] ?? 40)+'%',top:(stop?.[4] ?? 47)+'%'}}>
        <Avatar who="purin" pose={stop ? 'walk' : 'smile'} outfit={room.outfits?.purin}/>
      </div>
    </div>
  </main>
}
