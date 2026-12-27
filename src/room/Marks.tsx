import plasters from '../art/plasters.webp'
import type { Resident } from './model'
import { useRoom } from './store'

// A 100 × 100 overlay follows the existing character sprite.
export function Marks({ who }: { who: Resident }) {
  const look = useRoom().room.life?.looks?.[who]
  if (!look) return null
  const p = look.plaster
  return <svg className="life-marks" viewBox="0 0 100 100" aria-hidden="true" pointerEvents="none">
    {who !== 'tomori' && look.dirty && <g fill="#713513" stroke="#fff0ce" strokeWidth=".6">
      <circle cx="60" cy="45" r="5"/><circle cx="67" cy="41" r="2.6"/><circle cx="43" cy="46" r="3"/>
    </g>}
    {p != null && <svg x="20" y="24" width="28" height="15" overflow="hidden"
      transform="rotate(-14 34 32)" viewBox={[(p%3)*260, Math.floor(p/3)*132,260,132].join(' ')}>
      <image href={plasters} width="780" height="528" preserveAspectRatio="none"/>
    </svg>}
    {look.clean && <g fill="#fff37c" stroke="#b67915" strokeWidth="1.5">
      <path d="M87 0 91 10 99 14 91 18 87 28 83 18 75 14 83 10Z"/>
      <path d="M12 44 15 51 21 54 15 57 12 64 9 57 3 54 9 51Z"/>
    </g>}
  </svg>
}
