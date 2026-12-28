import { condition, residents, type Room, type Resident } from './model'
import { Picture } from './Art'

export function careLabel(room: Room, who: Resident) {
  const { hunger, happiness } = condition(room,who)
  return (hunger >= 70 ? '、おなか ぺこぺこ' : '') + (happiness <= 35 ? '、さみしい' : '')
}

export function CareSigns({room,who}: {room:Room,who:Resident}) {
  const { hunger, happiness } = condition(room,who)
  if (hunger < 70 && happiness > 35) return null
  return <span className="care-signs">
    {hunger >= 70 && <span><Picture item={residents[who].food}/>ぺこぺこ</span>}
    {happiness <= 35 && <span className="lonely">
      <svg viewBox="0 0 32 32" aria-hidden="true" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        <circle cx="16" cy="16" r="14" fill="#ffda70"/>
        <path d="M11 13v2m10-2v2M11 23q5-6 10 0" fill="none"/>
        <path d="M24 15q-7 10 0 10t0-10" fill="#66caff" strokeWidth="1.5"/>
      </svg>さみしい</span>}
  </span>
}
