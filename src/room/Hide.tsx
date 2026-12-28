import { useEffect, useEffectEvent, useState } from 'react'
import { play } from '../sound'
import { kind } from './copies'
import { type Guest, neighbors } from './guests'
import { places, residents, type Resident, type Room, type Slot } from './model'
import { reward } from './store'
import type { Visits } from './visits'

export type HidingSpot = Slot | 'curtain'
type Round = {
  guest: Guest
  spot: HidingSpot
  hider: Resident
  step: 'look' | 'near' | 'find' | 'found'
  wrong?: HidingSpot
}

const covers = new Set(['sofa','futon','tent','house','chest','hideout','bed','castle','books','piano','bench','teaTable'])

export function useHide(room: Room, visits: Visits, guests: Resident[], living: boolean, paused: boolean,
  invite: (guest: Guest) => void) {
  const [round, set] = useState<Round | undefined>(() => {
    const guest = neighbors.find(who => location.hash === '#/hide/' + who && guests.includes(who))
    return guest ? { guest, spot:'curtain', hider:guest, step:'find' } : undefined
  })
  useEffect(() => {
    if (location.hash.startsWith('#/hide')) history.replaceState(null,'','#/room')
  }, [])
  const spots = places.filter(slot => room.furniture[slot] && covers.has(kind(room.furniture[slot]!)))
  const awake = (who: Resident) => !room.life?.looks?.[who]?.sleeping
  const here = neighbors.filter(who => guests.includes(who) && awake(who))
  const active = living && !paused && round && here.includes(round.guest) && awake('tomori') &&
    (round.spot === 'curtain' || spots.includes(round.spot)) ? round : undefined
  if (round && !active) set(undefined)

  function hide(spot: HidingSpot) {
    const guest = here[0] ?? (['muffin','purin','koala'] as const).find(awake)
    if (!guest || !awake('tomori')) return
    if (!here.length) invite(guest)
    play('giggle')
    set({ guest, spot, hider:'tomori', step:'look' })
  }

  const surprise = useEffectEvent(() => {
    if (document.hidden || document.querySelector('dialog[open]') || !here.length || !awake('tomori')) return
    const guest = here[Math.floor(Math.random()*here.length)]
    const choices: HidingSpot[] = ['curtain', ...spots.filter(slot =>
      !guests.some(who => who !== guest && visits[who]?.slot === slot) && visits.tomori?.slot !== slot)]
    const spot = choices[Math.floor(Math.random()*choices.length)]
    set({ guest, spot, hider:guest, step:'find' })
    play('giggle')
  })
  const canStart = living && !paused && !active && here.length > 0
  useEffect(() => {
    if (!canStart) return
    const timer = window.setInterval(surprise, 40000 + Math.random()*35000)
    return () => clearInterval(timer)
  }, [canStart])

  function found(r: Round) {
    set({ ...r, step:'found' })
    play('win')
    void reward('hide', r.guest === 'muffin' || r.guest === 'purin' ? r.guest : 'solo')
  }

  useEffect(() => {
    if (!active || active.step === 'find') return
    const timer = window.setTimeout(() => {
      if (active.step === 'look') set({ ...active, step:'near' })
      else if (active.step === 'near') found(active)
      else set(undefined)
    }, active.step === 'found' ? 2600 : 1800)
    return () => clearTimeout(timer)
  }, [active])

  function check(spot: HidingSpot) {
    if (!active || active.step !== 'find') return
    if (active.spot === spot) found(active)
    else {
      play('press')
      set({ ...active, wrong:spot })
    }
  }
  const text = !active ? '' : active.step === 'found' ? 'みーつけた！'
    : active.step === 'find' ? active.wrong ? 'あれれ？ どこかな？' : residents[active.guest].name + 'は どこ？'
    : active.step === 'look' ? 'もう いいよ！' : 'ここかな？'
  return { active, text, hide, check, cancel:() => set(undefined), spots,
    canHide:living && awake('tomori') && (!!here.length || guests.length < 2) }
}

export function Desk() {
  return <svg className="room-picture" viewBox="0 0 180 150" fill="#efb767" stroke="#73391b" strokeWidth="4"
    strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    <rect x="16" y="19" width="148" height="121" rx="6"/>
    <path d="M24 27H156V69H24Z" fill="#a26238"/>
    <path fill="#fff4ce" d="M30 139V91H98V139"/>
    <rect x="106" y="94" width="48" height="36" rx="3" fill="#ffdc91"/>
    <path d="M125 104h11M106 114h48M125 122h11"/>
    <rect x="31" y="37" width="12" height="30" rx="2" fill="#ff7360"/>
    <rect x="43" y="33" width="13" height="34" rx="2" fill="#78d1b0"/>
    <path d="M56 39L69 35L78 64L65 67Z" fill="#ffdc51"/>
    <path d="M16 68H164L177 84V92H3V84Z" fill="#ffc579"/>
    <path d="M4 84H174"/>
    <path d="M103 67H148M130 67L150 36L131 14L121 21" fill="none" strokeWidth="6"/>
    <path d="M97 20Q108 -8 129 14L134 29L89 34Z" fill="#68ccc0"/>
    <path d="M46 54Q69 46 88 56Q107 46 130 54L137 78Q117 72 88 82Q59 72 39 78ZM88 56V82" fill="#fffdf4"/>
    <path d="M55 61H76M53 68H70M102 61H120M103 68H115" stroke="#aa7862" strokeWidth="2.7"/>
    <rect x="41" y="107" width="45" height="18" rx="6" fill="#ffaf68"/>
    <path d="M46 128v15M80 128v15" strokeWidth="8"/>
    <rect x="37" y="96" width="53" height="22" rx="7" fill="#fc8260"/>
  </svg>
}
