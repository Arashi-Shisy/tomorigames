import type { Owned } from '../../room/copies.ts'
import type { Paint } from '../workshop/recipes.ts'

export const homes = [
  { name:'うさぎ', roof:'#ff9086', x:10 },
  { name:'くま', roof:'#ffbc4e', x:26 },
  { name:'ねこ', roof:'#86d9ad', x:42 },
  { name:'ゾウ', roof:'#80caff', x:58 },
  { name:'シマウマ', roof:'#ef9dcc', x:74 },
  { name:'コアラ', roof:'#b3adf2', x:90 },
] as const
export const addresses = [0,1,2,3,4,5] as const
export type Address = typeof addresses[number]
export type Shipment = { cargo: Address, item: Owned, paint?: Paint }

type Stop = { stage:'load' } | (Shipment & { stage:'pack' | 'drive' | 'bell' | 'door' | 'thanks' })
export type Route = { stop: Stop, parked: number, facingLeft: boolean, hint: boolean }
export const start: Route = { stop:{stage:'load'}, parked:27, facingLeft:false, hint:false }

export type Action =
  | ({ type:'pack' } & Shipment)
  | { type:'visit', address:Address }
  | { type:'load' | 'ring' | 'help' | 'reset' | 'give' }

export function route(state: Route, action: Action): Route {
  const { stop } = state
  switch (action.type) {
    case 'reset': return start
    case 'pack':
      return { ...state, hint:false, stop:{ stage:'pack', cargo:action.cargo, item:action.item, paint:action.paint } }
    case 'load':
      return stop.stage === 'pack' ? { ...state, stop:{ ...stop, stage:'drive' } } : state
    case 'visit': {
      if (stop.stage === 'door' || stop.stage === 'thanks') return state
      const parked = homes[action.address].x
      const facingLeft = parked === state.parked ? state.facingLeft : parked < state.parked
      if (stop.stage === 'load' || stop.stage === 'pack') return { ...state, parked, facingLeft }
      const correct = stop.cargo === action.address
      return { parked, facingLeft, hint:!correct, stop:{ ...stop, stage:correct ? 'bell' : 'drive' } }
    }
    case 'help': return stop.stage === 'drive' ? { ...state, hint:true } : state
    case 'ring': return stop.stage === 'bell' ? { ...state, stop:{ ...stop, stage:'door' } } : state
    case 'give': return stop.stage === 'door' ? { ...state, stop:{ ...stop, stage:'thanks' } } : state
  }
}
