export const homes = [
  { mark: 'ハート', resident: 'うさぎさん', x: 20 },
  { mark: 'ほし', resident: 'くまさん', x: 50 },
  { mark: 'おはな', resident: 'ねこさん', x: 80 },
] as const
export const gifts = ['ケーキ', 'ひこうき', 'おはな', 'ぬいぐるみ', 'きしゃ', 'ボール']
export const addresses = [0, 1, 2] as const
export type Address = typeof addresses[number]

// Only the driver can ring the bell, and only a handover can open a box.
type Stop =
  | { stage: 'load' }
  | { stage: 'drive', cargo: Address, hint: boolean }
  | { stage: 'bell' | 'door', cargo: Address }
  | { stage: 'thanks', cargo: Address, gift: number }

export type Route = {
  stop: Stop
  parked: number
  facingLeft: boolean
  order: readonly Address[]
  lastGift: number
}
export const start: Route = {
  stop: { stage: 'load' }, parked: 27, facingLeft: false, order: addresses, lastGift: -1,
}

export type Action =
  | { type: 'load' | 'visit', address: Address }
  | { type: 'ring' | 'help' | 'reset' }
  | { type: 'give', random: number }

export function route(state: Route, action: Action): Route {
  const { stop } = state
  switch (action.type) {
    case 'reset':
      return start
    case 'load':
      if (stop.stage === 'door') return state
      return { ...state, stop: { stage: 'drive', cargo: action.address, hint: false } }
    case 'visit': {
      if (stop.stage === 'door' || stop.stage === 'thanks') return state
      const parked = homes[action.address].x
      const facingLeft = parked === state.parked ? state.facingLeft : parked < state.parked
      const next: Stop = stop.stage === 'load' ? stop :
        action.address === stop.cargo ? { stage: 'bell', cargo: stop.cargo } :
          { stage: 'drive', cargo: stop.cargo, hint: true }
      return { ...state, parked, facingLeft, stop: next }
    }
    case 'help':
      return stop.stage === 'drive' ? { ...state, stop: { ...stop, hint: true } } : state
    case 'ring':
      return stop.stage === 'bell' ? { ...state, stop: { ...stop, stage: 'door' } } : state
    case 'give': {
      if (stop.stage !== 'door') return state
      // Vary the contents even if the child always chooses the same house.
      const offset = Math.floor(action.random * (gifts.length - Number(state.lastGift >= 0)))
      const gift = state.lastGift >= 0 && offset >= state.lastGift ? offset + 1 : offset
      const [a,b,c] = state.order
      return { ...state, lastGift: gift, order: [b,c,a], stop: { ...stop, stage: 'thanks', gift } }
    }
  }
}
