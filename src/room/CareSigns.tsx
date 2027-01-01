import { gifts, type Room, type Resident } from './model'
import { Picture } from './Art'
import { careNeeds } from './careWants'

export function careLabel(room: Room, who: Resident) {
  const { hungry,lonely,food,gift } = careNeeds(room,who)
  return (hungry ? '、おなか ぺこぺこ、'+gifts[food].name+'を たべたい' : '') + (lonely ? '、さみしい、'+gifts[gift].name+'が ほしい' : '')
}

export function CareSigns({room,who}: {room:Room,who:Resident}) {
  const { hungry,lonely,food,gift } = careNeeds(room,who)
  if (!hungry && !lonely) return null
  return <span className="care-signs">
    {hungry && <span><Picture item={food}/><span><small>ぺこぺこ</small>{gifts[food].name} たべたい</span></span>}
    {lonely && <span className="lonely"><Picture item={gift}/><span><small>さみしい</small>{gifts[gift].name} ほしい</span></span>}
  </span>
}

// The conversation shows the current wishes even before they turn into alerts.
export function CareWishes({room,who}:{room:Room,who:Resident}){
  const {food,gift}=careNeeds(room,who)
  return <div className="care-wishes" aria-label="いまの おねがい">
    <span><Picture item={food}/><span>{gifts[food].name}<small>たべたいな</small></span></span>
    <span><Picture item={gift}/><span>{gifts[gift].name}<small>ほしいな</small></span></span>
  </div>
}
