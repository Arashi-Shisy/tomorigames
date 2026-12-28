import { Desk, useHide, type HidingSpot } from './Hide'
import type { Guest } from './guests'
import curtain from '../art/hide/0.webp'
import './hide.css'
import { kind, type Piece } from './copies'
import { GardenPot } from './Garden'
import { isPot, layout, type Area, type Pot } from './life'
import { Marks } from './Marks'
import { useEffect, useEffectEvent, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import wateringCan from '../art/kindergarten/can.webp'
import { play } from '../sound'
import { advanceVisit, occupied, relocate, settle, startVisit, type Locations, type Visit, type Visits } from './visits'
import { Avatar, Picture } from './Art'
import { condition, household, items, places, residents, slots, type Furniture, type Gift,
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
  pot: ['look', 'おにわで そだてよう'], plant: ['look', 'おおきくなあれ'], books: ['look', 'むかし むかし…'],
  berryChair: ['sit', 'いちごの いす！'], orangeSeat: ['sit', 'もっちもち〜'],
  bed: ['sleep', 'いい ゆめ…'], daisyMat: ['sit', 'おはなの うえ'],
  kitchen: ['play', 'やけたよ！'], fridge: ['look', 'ひえひえ〜'], teaTable: ['sit', 'おちゃに しよう'],
  vanity: ['look', 'かわいい？'], tub: ['sit', 'ぽかぽか〜'], tank: ['look', 'きんぎょさん！'],
  tulips: ['look', 'きれいに さいてね'], horse: ['sit', 'ぱっか ぱっか'],
  waterSlide: ['play', 'すいーっ！'], pool: ['play', 'ぷかぷか〜'], hideout: ['look', 'ここだよ！'],
  slide: ['play', 'しゅーっ！'], castle: ['play', 'ようこそ！'],
  tv: ['look', 'つぎは なあに？'], radio: ['play', 'ららら〜 ♪'], easel: ['look', 'おはな かけた！'],
  scope: ['look', 'ほし みつけた！'], train: ['play', 'しゅっぽっぽ'], drums: ['play', 'とん とん ♪'],
} as const

export function displayName(who: Resident, player: string) {
  return who === 'tomori' ? player : residents[who].name
}

export function Meters({ room, who }: { room: Room, who: Resident }) {
  const { hunger, happiness } = condition(room, who)
  return <span className="room-meters">
    <label>おなか<progress max="100" value={100 - hunger} aria-label="おなかの いっぱいぐあい"/></label>
    <label>しあわせ<progress max="100" value={happiness} aria-label="しあわせ"/></label>
  </span>
}

// A timer belongs to one character. Other characters keep their visit objects
// when someone moves, so their three-minute timers don't restart.
function VisitTimer({ who, visit, removed, reduced, setVisits, audible }: {
  audible: boolean
  who: Resident
  visit: Visit
  removed: boolean
  reduced: boolean
  setVisits: Dispatch<SetStateAction<Visits>>
}) {
  useEffect(() => {
    if (!audible || removed) return
    if (visit.phase === 'use') {
      if (visit.item === 'piano' || visit.item === 'drums' || visit.item === 'radio') play('music')
      if (visit.item === 'plant' || visit.item === 'tulips') play('pour')
      if (visit.item === 'balls') play('throw')
    }
  }, [visit, audible, removed])
  useEffect(() => {
    const advance = () => setVisits(current => advanceVisit(current, who, visit, reduced, removed))
    if (removed) {
      advance()
      return
    }
    const timer = window.setTimeout(advance, visit.phase === 'use' ? visitDuration : 1800)
    return () => clearTimeout(timer)
  }, [who, visit, removed, reduced, setVisits])
  return null
}

type Props = {
  invite: (who: Guest) => void
  home: Room
  area: Area
  groups: Locations
  onMove: (next: Locations) => void
  room: Room
  player: string
  selected: Resident
  busy: boolean
  paused: boolean
  present?: Gift
  placing?: Piece
  cheering?: Resident
  received?: Gift
  message: string
  onChoose: (who: Resident) => void
  onCook: () => void
  onGarden?: (pot: Pot) => void
  onPlace: (slot: Slot) => void
}

export function Stage({ invite, home, area, groups, onMove, room, player, selected, busy, paused, present, placing, cheering, received,
  message, onChoose, onPlace, onGarden, onCook }: Props) {
  const here = { ...groups, [area]: [...groups[area], 'tomori' as const] }
  const [allVisits, setVisits] = useState<Visits>(() => settle({}, home, here, true, true))
  const [previousArea, setPreviousArea] = useState(area)
  // A guest changing rooms also releases the furniture in their old room.
  const [previousGroups, setPreviousGroups] = useState(groups)
  if (previousGroups !== groups) setPreviousGroups(groups)
  const departed = household.filter(who => allVisits[who] && who !== 'tomori' &&
    (Object.keys(previousGroups) as Area[]).some(key => previousGroups[key].includes(who) && !groups[key].includes(who)))
  if (departed.length || previousArea !== area) {
    const remaining = { ...allVisits }
    for (const who of departed) delete remaining[who]
    if (previousArea !== area) {
      setPreviousArea(area)
      delete remaining.tomori
      setVisits(settle(remaining, home, here, true, true))
    } else setVisits(remaining)
  }
  const [left, right] = groups[area]
  const friends: Resident[] = [...groups[area]]
  friends.splice(1, 0, 'tomori')
  const visits: Visits = {}
  for (const who of friends) if (allVisits[who]) visits[who] = allVisits[who]
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const editing = !!(placing || present)
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  // Give idle residents a chance to switch rooms before they pick another seat.
  const movedAt = useRef(Date.now())
  const wander = useEffectEvent(() => {
    if (busy || document.querySelector('dialog[open]')) return
    if (Date.now() - movedAt.current >= 60_000) {
      const next = relocate(groups, allVisits, home)
      if (next !== groups) {
        movedAt.current = Date.now()
        onMove(next)
        setVisits(settle(allVisits, home, { ...next, [area]: [...next[area], 'tomori'] }, false, reduced))
        return
      }
    }
    setVisits(settle(allVisits, home, here, false, reduced))
  })
  const [playing, setPlaying] = useState(false)
  const available = friends.filter(who => !room.life?.looks?.[who]?.sleeping)
  const idle = available.filter(who => !visits[who])
  const hide = useHide(room, visits, groups[area], area === 'living', busy || paused || editing || !!cheering, invite)
  const round = hide.active
  const finding = round?.step === 'find'
  const found = round?.step === 'found'
  const spot = selected === 'tomori' ? visits.tomori?.slot : undefined
  const pair = !round && playing && idle.length >= 2 && !paused && !editing && !cheering ? [idle[0],idle.at(-1)!] : []
  useEffect(() => {
    let timer: number
    function cycle() {
      setPlaying(true)
      timer = window.setTimeout(() => {
        setPlaying(false)
      }, 7600)
    }
    const start = window.setTimeout(cycle, 3800)
    const repeat = window.setInterval(cycle, 90_000)
    return () => { clearTimeout(start); clearTimeout(timer); clearInterval(repeat) }
  }, [])
  const canWander = !round && !paused && !editing && !cheering
  useEffect(() => {
    if (!canWander) return
    const timer = window.setInterval(wander, 7_000)
    return () => clearInterval(timer)
  }, [canWander])

  return <>
    {household.map(who => {
      const trip = allVisits[who]
      if (!trip) return null
      const location = who === 'tomori' ? area : (Object.keys(groups) as Area[]).find(key => groups[key].includes(who))
      if (!location) return null
      return <VisitTimer key={who} audible={location === area} who={who} visit={trip} reduced={reduced} setVisits={setVisits}
        removed={layout(home, location)[trip.slot] !== trip.piece}/>
    })}
    <div key={area} className="room-stage" data-seeking={!!round}>
      {area === 'living' && <>
        <a className="room-spot fixed-furniture" href={editing ? undefined : '#/study'} data-at="desk"
          aria-label="がくしゅうづくえで おべんきょう" onClick={() => play('press')}>
          <Desk/><b>べんきょう</b>
        </a>
        <button className="room-spot fixed-furniture" data-at="curtain"
          disabled={busy || editing || (!finding && (!!round || !hide.canHide))}
          aria-label={finding ? 'カーテンを さがす' : 'カーテンに かくれる'}
          onClick={() => finding ? hide.check('curtain') : hide.hide('curtain')}>
          <img className="room-picture" src={curtain} alt=""/>
          <b>{finding ? 'ここ？' : 'かくれる'}</b>
        </button>
      </>}
      {area === 'kitchen' && <button className="room-spot kitchen-stove" aria-label="キッチンで りょうり"
        disabled={busy || !!present || !!placing} onClick={onCook}>
        <Picture item="kitchen"/>
        <svg viewBox="0 0 36 22" aria-hidden="true" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round">
          <path d="M9 19C16 12 3 10 9 4M18 17C25 10 12 9 18 2M27 19C34 12 21 10 27 4"/>
        </svg>
      </button>}
      {places.map(slot => {
        const item = room.furniture[slot]
        if (!placing && !item) return null
        if (!placing && onGarden && isPot(item)) return <GardenPot key={slot} slot={slot} pot={item}
          crop={room.life?.crops?.[item]} disabled={busy || !!present} open={onGarden}/>
        const taken = !placing && occupied(visits, slot)
        const using = taken && friends.some(who => visits[who]?.slot === slot && visits[who]?.phase === 'use')
        return <button key={slot} className="room-spot" data-at={slot} data-active={!!placing}
          data-using={using && item ? kind(item) : undefined} disabled={busy || !!present || (taken && !finding)}
          data-search={finding && hide.spots.includes(slot)}
          aria-label={slots[slot] + (placing ? 'に おく' : 'の ' + items[kind(item!)].name + (finding && hide.spots.includes(slot) ? 'を さがす' : 'を つかう'))}
          onClick={() => {
            if (placing) return onPlace(slot)
            if (finding && hide.spots.includes(slot)) return hide.check(slot)
            hide.cancel()
            if (item && kind(item) === 'kitchen') return onCook()
            play('press')
            const next = startVisit(visits, selected, slot, room.furniture, reduced)
            setVisits(current => ({ ...current, [selected]: next[selected] }))
          }}>
          {item && <Picture item={item}/>}
          {placing && <span aria-hidden="true">＋</span>}
        </button>
      })}
      {friends.map(who => {
        const hiding = round?.hider === who && !found
        const peek = hiding && finding
        const seeking = round?.guest === who && round.hider === 'tomori' && !found
        const participating = round && (round.guest === who || who === 'tomori')
        const at: HidingSpot | undefined = hiding || (seeking && round.step === 'near') ? round.spot
          : seeking ? (round.spot === 'curtain' ? 'sideB' : 'curtain') : undefined
        const trip = participating ? undefined : visits[who]
        const sleeping = room.life?.looks?.[who]?.sleeping
        const [action, words] = sleeping ? ['sleep', 'すやすや…'] : trip?.phase === 'use' ? activities[trip.item] : []
        const walking = seeking || (trip && !action)
        const name = displayName(who, player)
        const happy = cheering === who || (found && !!participating)
        const pose = walking ? 'walk' : pair.includes(who) || happy || action === 'play' ? 'smile'
          : action === 'sit' || action === 'sleep' ? 'sit' : 'wait'
        const { hunger, happiness } = condition(room, who)
        const wish = hunger >= 70 ? residents[who].food : happiness <= 35 ? 'bear' : undefined
        return <button key={who} className="room-actor" data-who={who} data-action={action} data-using={action && trip?.item}
          data-hiding={hiding} data-peek={peek} data-seeker={seeking}
          data-at={at ?? (trip && trip.phase !== 'return' ? trip.slot : who === left ? 'leftGuest' : who === right ? 'rightGuest' : 'tomori')} data-walking={!!walking}
          aria-pressed={selected === who} data-happy={happy}
          aria-label={peek ? name + 'を みつけた' : name + (present ? 'に わたす' : wish ? '、' + items[wish].name + ' ほしいな' : '')} disabled={busy || !!placing || (hiding && !peek) || seeking}
          onClick={() => {
            if (peek) return hide.check(round.spot)
            hide.cancel()
            onChoose(who)
          }}>
          <span className="room-body">
            <Avatar who={who} pose={pose} outfit={room.outfits?.[who]}/>
            {(who === 'tomori' || room.outfits?.[who]) && <Marks who={who}/>}
          </span>
          {cheering === who && received && <Picture item={received}/>}
          {!participating && !sleeping && !trip && !editing && !happy && wish && <span className="room-wish"><Picture item={wish}/></span>}
          {!sleeping && action && trip && <Activity item={trip.item}/>}
          {words && !editing && <span className="room-speech">{words}</span>}
          {!hiding && !seeking && (!trip || present) && !placing && <span className="room-tag">
            <span>{name}</span>
            {present && <Meters room={room} who={who}/>}
          </span>}
        </button>
      })}
      {!!pair.length && <span className="catch-ball" data-from={pair[0]} data-to={pair[1]} aria-label="ふたりで キャッチボール"><Activity item="balls"/></span>}
    </div>
    <div className="room-hint" role="status">
      {round ? <>{hide.text} <button className="hide-button" onClick={hide.cancel}>{found ? 'またね' : 'やめる'}</button></>
        : editing ? <><Picture item={present ?? placing!}/>{present ? 'だれに あげる？' : 'どこに おく？'}</>
        : hide.canHide && spot && hide.spots.includes(spot) && !cheering && !message
          ? <button className="hide-button" onClick={() => hide.hide(spot)}>{items[kind(room.furniture[spot]!)].name}に かくれる</button>
        : (!cheering && message) || <><Avatar who={selected} outfit={room.outfits?.[selected]}/>
          <span className="room-name">{cheering ? message : displayName(selected, player)}</span>
          <Meters room={room} who={selected}/></>}
    </div>
  </>
}
