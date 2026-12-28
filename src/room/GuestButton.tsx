import { useRef } from 'react'
import { CareSigns } from './CareSigns'
import { Avatar } from './Art'
import { residents } from './model'
import { useRoom } from './store'
import { guestRoom, neighbors, type Guest } from './guests'
import type { Household } from './useGuests'
import { play } from '../sound'
import './guests.css'

export function GuestButton({ house, onInvite }: { house: Household, onInvite: (who: Guest) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { room } = useRoom()
  return <>
    <button className="room-action" onClick={() => { play('press'); dialog.current?.showModal() }}>
      <Avatar who="purin" pose="smile"/>よぶ
    </button>
    <dialog ref={dialog} className="room-panel album guest-book" aria-label="おうちに よぶ">
      <header><h2>だれを よぶ？</h2><button onClick={() => dialog.current?.close()}>とじる</button></header>
      <div className="guest-list">
        {neighbors.map(who => {
          const area = guestRoom(house.groups, who)
          return <button key={who} onClick={() => {
            play('giggle')
            onInvite(who)
            dialog.current?.close()
          }}>
            <Avatar who={who} pose={area ? 'smile' : 'wait'} outfit={room.outfits?.[who]}/>
            {residents[who].name}
            <CareSigns room={room} who={who}/>
            <span>{area === house.area ? 'ここに いるよ' : area ? 'ここに よぶ' : 'よぶ'}</span>
          </button>
        })}
      </div>
    </dialog>
  </>
}
