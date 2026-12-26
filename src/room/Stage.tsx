import { useEffect, useEffectEvent, useState, type Dispatch, type SetStateAction } from 'react'
import wateringCan from '../art/kindergarten/can.webp'
import { play } from '../sound'
import { advanceVisit, occupied, startIdleVisit, startVisit, type Visit, type Visits } from './visits'
import { Avatar, Picture } from './Art'
import { condition, friends, items, places, residents, slots, type Furniture, type Gift,
  type Resident, type Room, type Slot } from './model'

const props: Partial<Record<Furniture, Gift>> = {
  chest: 'bear', kitchen: 'pancake', fridge: 'milk', teaTable: 'macaron', tub: 'duck', scope: 'star',
}

function Activity({ item }: { item: Furniture }) {
  if (item === 'plant' || item === 'tulips') return <img className="room-prop" src={wateringCan} alt=""/>
  const prop = props[item]
  if (prop) return <span className="room-prop"><Picture item={prop}/></span>
  if (item === 'balls') return <svg className="room-prop" viewBox="0 0 50 50" aria-hidden="true">
    <circle cx="25" cy="25" r="22" fill="#ff7f7a" stroke="currentColor" strokeWidth="3"/>
    <path d="M6 16Q32 6 45 32Q20 24 6 16" fill="#fff4c6"/>
  </svg>
  if (item === 'books') return <svg className="room-prop" viewBox="0 0 64 48" aria-hidden="true">
    <path d="M3 5Q18 1 32 10Q46 1 61 5V39Q46 35 32 44Q18 35 3 39ZM32 10V44"
      fill="#a6eaff" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/>
  </svg>
  if (item === 'piano' || item === 'drums' || item === 'radio') return <span className="room-prop" aria-hidden="true">♫</span>
  return null
}

const visitDuration = 3 * 60_000
const activities = {
  sofa: ['sit', 'ふかふか〜'], bench: ['sit', 'ひとやすみ'], cushion: ['sit', 'ぽよん！'],
  futon: ['sleep', 'すやすや…'], tent: ['sleep', 'おひるね…'],
  piano: ['play', 'ド レ ミ ♪'], balls: ['play', 'ぽーん！'], blocks: ['play', 'つめたよ！'],
  chest: ['play', 'なにがでるかな？'], house: ['play', 'ただいま！'],
  plant: ['look', 'おおきくなあれ'], books: ['look', 'むかし むかし…'],
  berryChair: ['sit', 'いちごの いす！'], orangeSeat: ['sit', 'もっちもち〜'],
  bed: ['sleep', 'いい ゆめ…'], daisyMat: ['sit', 'おはなの うえ'],
  kitchen: ['play', 'やけたよ！'], fridge: ['look', 'ひえひえ〜'], teaTable: ['sit', 'おちゃに しよう'],
  vanity: ['look', 'かわいい？'], tub: ['sit', 'ぽかぽか〜'], tank: ['look', 'きんぎょさん！'],
  tulips: ['look', 'きれいに さいてね'], horse: ['sit', 'ぱっか ぱっか'],
  slide: ['play', 'しゅーっ！'], castle: ['play', 'ようこそ！'],
  tv: ['look', 'つぎは なあに？'], radio: ['play', 'ららら〜 ♪'], easel: ['look', 'おはな かけた！'],
  scope: ['look', 'ほし みつけた！'], train: ['play', 'しゅっぽっぽ'], drums: ['play', 'とん とん ♪'],
} as const

export function displayName(who: Resident, player: string) {
  return who === 'tomori' ? player : residents[who].name
}

function Meters({ room, who }: { room: Room, who: Resident }) {
  const { hunger, happiness } = condition(room, who)
  return <span className="room-meters">
    <label>おなか<progress max="100" value={100 - hunger} aria-label="おなかの いっぱいぐあい"/></label>
    <label>しあわせ<progress max="100" value={happiness} aria-label="しあわせ"/></label>
  </span>
}

// A timer belongs to one character. Other characters keep their visit objects
// when someone moves, so their three-minute timers don't restart.
function VisitTimer({ who, visit, removed, reduced, setVisits }: {
  who: Resident
  visit: Visit
  removed: boolean
  reduced: boolean
  setVisits: Dispatch<SetStateAction<Visits>>
}) {
  useEffect(() => {
    const advance = () => setVisits(current => advanceVisit(current, who, visit, reduced, removed))
    if (removed) {
      advance()
      return
    }
    if (visit.phase === 'use') {
      if (visit.item === 'piano' || visit.item === 'drums' || visit.item === 'radio') play('music')
      if (visit.item === 'plant' || visit.item === 'tulips') play('pour')
      if (visit.item === 'balls') play('throw')
    }
    const timer = window.setTimeout(advance, visit.phase === 'use' ? visitDuration : 1800)
    return () => clearTimeout(timer)
  }, [who, visit, removed, reduced, setVisits])
  return null
}

type Props = {
  room: Room
  player: string
  selected: Resident
  busy: boolean
  paused: boolean
  present?: Gift
  placing?: Furniture
  cheering?: Resident
  received?: Gift
  message: string
  onChoose: (who: Resident) => void
  onPlace: (slot: Slot) => void
}

export function Stage({ room, player, selected, busy, paused, present, placing, cheering, received,
  message, onChoose, onPlace }: Props) {
  const [visits, setVisits] = useState<Visits>({})
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const editing = !!(placing || present)
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  const wander = useEffectEvent(() => {
    setVisits(current => startIdleVisit(current, room.furniture))
  })
  const canWander = !paused && !editing && !reduced && !cheering
  useEffect(() => {
    if (!canWander) return
    const timer = window.setInterval(wander, 12_000)
    return () => clearInterval(timer)
  }, [canWander])

  return <>
    <div className="room-stage">
      {places.map(slot => {
        const item = room.furniture[slot]
        if (!placing && !item) return null
        const taken = !placing && occupied(visits, slot)
        const using = taken && friends.some(who => visits[who]?.slot === slot && visits[who]?.phase === 'use')
        return <button key={slot} className="room-spot" data-at={slot} data-active={!!placing}
          data-using={using ? item : undefined} disabled={busy || !!present || taken}
          aria-label={slots[slot] + (placing ? 'に おく' : 'の ' + items[item!].name + 'を つかう')}
          onClick={() => {
            if (placing) return onPlace(slot)
            play('press')
            setVisits(current => startVisit(current, selected, slot, room.furniture, reduced))
          }}>
          {item && <Picture item={item}/>}
          {placing && <span aria-hidden="true">＋</span>}
        </button>
      })}
      {friends.map(who => {
        const trip = visits[who]
        const [action, words] = trip?.phase === 'use' ? activities[trip.item] : []
        const walking = trip && !action
        const name = displayName(who, player)
        const happy = cheering === who
        const pose = walking ? 'walk' : happy || action === 'play' ? 'smile'
          : action === 'sit' || action === 'sleep' ? 'sit' : 'wait'
        const { hunger, happiness } = condition(room, who)
        const wish = hunger >= 70 ? 'flan' : happiness <= 35 ? 'bear' : undefined
        return <button key={who} className="room-actor" data-who={who} data-action={action} data-using={action && trip?.item}
          data-at={trip && trip.phase !== 'return' ? trip.slot : who} data-walking={!!walking}
          aria-pressed={selected === who} data-happy={happy}
          aria-label={name + (present ? 'に わたす' : wish ? '、' + items[wish].name + ' ほしいな' : '')} disabled={busy || !!placing}
          onClick={() => onChoose(who)}>
          {trip && <VisitTimer who={who} visit={trip} reduced={reduced} setVisits={setVisits}
            removed={room.furniture[trip.slot] !== trip.item}/>}
          <span className="room-body">
            <Avatar who={who} pose={pose} outfit={room.outfits?.[who]}/>
          </span>
          {happy && received && <Picture item={received}/>}
          {!trip && !editing && !happy && wish && <span className="room-wish"><Picture item={wish}/></span>}
          {action && trip && <Activity item={trip.item}/>}
          {words && !editing && <span className="room-speech">{words}</span>}
          {(!trip || present) && !placing && <span className="room-tag">
            <span>{name}</span>
            {present && <Meters room={room} who={who}/>}
          </span>}
        </button>
      })}
    </div>
    <div className="room-hint" role="status">
      {editing ? <><Picture item={present ?? placing!}/>{present ? 'だれに あげる？' : 'どこに おく？'}</>
        : (!cheering && message) || <><Avatar who={selected} outfit={room.outfits?.[selected]}/>
          <span className="room-name">{cheering ? message : displayName(selected, player)}</span>
          <Meters room={room} who={selected}/></>}
    </div>
  </>
}
