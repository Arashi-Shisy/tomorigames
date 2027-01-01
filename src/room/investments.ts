import { buyers, demandRound } from './economy.ts'
import type { Room } from './model.ts'

export const vendingPrice = 500
export const vendingLimit = 24
export const treasures = {
  jewel: { name:'ほうせき', base:100 },
  painting: { name:'え', base:150 },
  crown: { name:'おうかん', base:200 },
} as const
export type Treasure = keyof typeof treasures
export type TreasureHolding = { paid:number, round:number }
export type Investments = {
  vending?: { through:number, earned:number },
  treasures?: Partial<Record<Treasure,TreasureHolding>>,
}
export type InvestmentChange =
  | { op:'vendingInstall', price:number }
  | { op:'vendingCollect', through:number, amount:number }
  | { op:'treasureBuy', id:Treasure, price:number }
  | { op:'treasureSell', id:Treasure, price:number, boughtRound:number, paid:number }

// Resident interests cycle together over seven market rounds. One resident wants
// at most one treasure per round. Need/health and the player's holdings do not
// influence demand; a fixed supply of one copy of each treasure is available.
const preferences = [
  ['crown','jewel','painting','painting','crown','crown','jewel'],
  ['jewel','painting','jewel','crown','crown','painting','jewel'],
  ['painting','jewel','painting','jewel','jewel','crown','crown'],
  ['crown','jewel','painting','crown','jewel','painting','painting'],
  ['crown','painting','jewel','crown','painting','jewel','crown'],
] as const
export function treasureDemand(round:number,id:Treasure) {
  return buyers.filter((_,i)=>preferences[i][round%7]===id)
}
export function treasurePrice(round:number,id:Treasure) {
  return treasures[id].base - 40 + 20*treasureDemand(round,id).length
}
export function vendingVisitors(round:number) {
  // Each hour / three rewarded plays brings a new set of 0–5 voluntary visitors.
  return round%6
}
export function vendingPending(round:number, state:Investments['vending']) {
  if (!state) return {through:round,amount:0}
  const through=Math.max(state.through,Math.min(round,state.through+vendingLimit))
  let amount=0
  for(let r=state.through+1;r<=through;r++) amount+=vendingVisitors(r)*4
  return {through,amount}
}
export function treasureValue(room:Room) {
  const round=demandRound(room)
  return (Object.keys(treasures) as Treasure[]).reduce((sum,id)=>sum+(room.life?.investments?.treasures?.[id]?treasurePrice(round,id):0),0)
}
export function changeInvestment(room:Room,change:InvestmentChange):Room {
  // The existing, server-synchronized economy clock drives both features.
  if (!room.life?.economy) return room
  const old=room.life.investments??{}, round=demandRound(room)
  let investments:Investments={...old}
  let coins=room.coins
  switch(change.op) {
    case 'vendingInstall':
      if(old.vending||change.price!==vendingPrice||coins<vendingPrice)return room
      coins-=vendingPrice;investments.vending={through:round,earned:0};break
    case 'vendingCollect': {
      const vending=old.vending,pending=vendingPending(round,vending)
      if(!vending||pending.amount<=0||pending.amount!==change.amount||pending.through!==change.through)return room
      coins+=pending.amount
      // Discard any rounds past the unattended limit: no repeat collection of an old backlog.
      investments.vending={through:round,earned:vending.earned+pending.amount};break
    }
    case 'treasureBuy': {
      if(!Object.hasOwn(treasures,change.id)||old.treasures?.[change.id])return room
      const price=treasurePrice(round,change.id)
      if(change.price!==price||coins<price)return room
      coins-=price;investments.treasures={...old.treasures,[change.id]:{paid:price,round}};break
    }
    case 'treasureSell': {
      if(!Object.hasOwn(treasures,change.id))return room
      const held=old.treasures?.[change.id],price=treasurePrice(round,change.id)
      if(!held||held.paid!==change.paid||held.round!==change.boughtRound||change.price!==price)return room
      coins+=price;const remaining={...old.treasures};delete remaining[change.id];investments.treasures=remaining;break
    }
  }
  return {...room,coins,revision:room.revision+1,life:{...room.life,investments}}
}
