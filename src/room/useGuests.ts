import { useEffect, useState } from 'react'
import { emptyHouse, invite, leave, type Guest } from './guests'
import type { Area } from './life'
import type { Locations } from './visits'

// Keep visits alive across hash navigation, separately from saved inventory.
export function useGuests() {
  const [area, travel] = useState<Area>('living')
  const [guests, setGuests] = useState(emptyHouse)
  const next = Math.min(...Object.values(guests.until))

  useEffect(() => {
    if (!Number.isFinite(next)) return
    let timer: number
    function check() {
      clearTimeout(timer)
      const now = Date.now()
      if (now >= next) setGuests(current => leave(current, now))
      else timer = window.setTimeout(check, next - now)
    }
    check()
    document.addEventListener('visibilitychange', check)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [next])

  function call(who: Guest, destination = area) {
    const result = invite(guests, who, destination, Date.now())
    setGuests(result.guests)
    travel(result.area)
  }
  function move(groups: Locations) {
    setGuests(current => ({ ...current, groups }))
  }
  return { groups: guests.groups, area, travel, call, move }
}

export type Household = ReturnType<typeof useGuests>
