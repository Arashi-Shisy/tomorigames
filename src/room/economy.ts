import { food, furniture } from './balance.ts'
import { kind, changePieces, type Owned, type Piece } from './copies.ts'
import { shippingList } from './market.ts'
import type { Guest } from './guests.ts'
import type { Furniture, Item, Room } from './model.ts'

export const buyers = ['purin','muffin','elephant','zebra','koala'] as const satisfies readonly Guest[]
export const equipment = {
  tools:{name:'あたらしい どうぐ',price:100, effect:'すいそう・ピアノを つくれる'},
  bench:{name:'おおきな さぎょうだい',price:250,effect:'かぐを 2こ まとめて つくれる'},
  machine:{name:'おかしの きかい',price:300,effect:'ほしの パーティーケーキを つくれる'},
  store:{name:'おみせを ひろげる',price:500,effect:'5かしょに ならべられる'},
} as const
export type Equipment = keyof typeof equipment
export const buildings = {
  picnic:{name:'ピクニックひろば',price:400,goods:{bench:2},effect:'みんなで ピクニック'},
  splash:{name:'みずあそびひろば',price:800,goods:{pool:1,bench:2},effect:'みんなで みずあそび'},
  aquarium:{name:'すいぞくかん',price:1500,goods:{tank:3,bench:2},effect:'おさかなを みて あそぶ'},
} as const
export type Building = keyof typeof buildings
export type Demand = {item:Item, accepted:boolean}
export type Economy = {
  round:number, play:number, orders:Partial<Record<Guest,Demand>>, visits:Partial<Record<Guest,Item>>,
  owned:Partial<Record<Guest,Furniture[]>>, equipment:Partial<Record<Equipment,true>>, buildings:Partial<Record<Building,true>>,
  goal?:Equipment|Building,
}
export const fancyFurniture = ['tank','piano'] as const
export const initialEconomy: Economy = {round:-1,play:0,orders:{},visits:{},owned:{},equipment:{},buildings:{}}
const wants = [ ['sofa','bench','books','cushion','tank','piano'], ['slide','tent','chest','cushion','tank','piano'], ['bench','books','bed','pool','tank','piano'], ['horse','slide','castle','hideout','tank','piano'], ['cushion','bed','sofa','tent','tank','piano'] ] as const
const likes = ['flan','donut','banana','carrot','apple'] as const
export function demandRound(room:Room) { const t=room.care_at ? Date.parse(room.care_at) : 0; return Math.max(0,Math.floor(t/3600000)||0)+Math.floor((room.life?.economy?.play??0)/3) }
export function refreshedEconomy(room:Room):Economy {
  const old=room.life?.economy??initialEconomy, round=demandRound(room)
  if(old.round===round) return old
  const orders:Economy['orders']={}, visits:Economy['visits']={}
  buyers.forEach((who,i)=>{
    const possible=wants[i].filter(item=>!old.owned[who]?.includes(item) && (!fancyFurniture.includes(item as typeof fancyFurniture[number])||old.equipment.tools))
    const furn=possible.length ? possible[(round+i)%possible.length] : undefined
    const meal=likes[i], snack=old.equipment.machine && (round+i)%5===0 ? 'partyCake' : (round+i)%3===0 ? 'cake' : meal
    const hungry=(room.care?.[who]?.hunger??40)>=70
    const order=old.orders[who]?.accepted ? old.orders[who] : {item:!hungry && (round+i)%2===0 && furn ? furn : meal,accepted:false}
    orders[who]=order
    const remaining=possible.filter(item=>item!==order.item)
    visits[who]=!hungry && (round+i)%2===1 && remaining.length ? remaining[(round+i)%remaining.length] : snack
  })
  return {...old,round,orders,visits}
}
export function saleAllowed(room:Room,item:Owned,who:Guest,mode:'order'|'shop') {
  const econ=room.life?.economy
  if(!econ||!buyers.includes(who)||!shippingList(room).includes(item)) return false
  const base=kind(item)
  if(base in furniture && econ.owned[who]?.includes(base as Furniture)) return false
  if(mode==='order') return econ.orders[who]?.accepted===true && econ.orders[who]?.item===base
  return mode==='shop' && econ.visits[who]===base && Object.values(room.life?.stall??{}).includes(item)
}
export type EconomyChange =
  | {op:'economyRefresh'} | {op:'economyAccept',who:Guest,item:Item}
  | {op:'economyBuy',id:Equipment,price:number} | {op:'economyBuild',id:Building,price:number}
  | {op:'economyGoal',id:Equipment|Building}
export function buildPieces(room:Room,id:Building) {
  const avail=shippingList(room), chosen:Piece[]=[]
  for(const [key,count] of Object.entries(buildings[id].goods)) {
    const part=avail.filter(item=>kind(item)===key && Object.hasOwn(room.life?.paints??{},item)).slice(0,count) as Piece[]
    if(part.length<count) return undefined
    chosen.push(...part)
  }
  return chosen
}
export function changeEconomy(room:Room,change:EconomyChange):Room {
  const old=room.life?.economy
  if(!old && change.op!=='economyRefresh')return room
  let econ=old??initialEconomy
  let next:Room={...room,revision:room.revision+1,life:{...room.life}}
  switch(change.op) {
    case 'economyRefresh': econ=refreshedEconomy(room); if(econ===old)return room;break
    case 'economyAccept': {
      const order=econ.orders[change.who]; if(!order||order.accepted||order.item!==change.item)return room
      econ={...econ,orders:{...econ.orders,[change.who]:{...order,accepted:true}}};break
    }
    case 'economyBuy': {
      const entry=equipment[change.id];if(!entry||econ.equipment[change.id]||entry.price!==change.price||room.coins<entry.price)return room
      next.coins-=entry.price; econ={...econ,equipment:{...econ.equipment,[change.id]:true}};break
    }
    case 'economyBuild': {
      const entry=buildings[change.id];if(!entry||econ.buildings[change.id]||entry.price!==change.price||room.coins<entry.price)return room
      const pieces=buildPieces(room,change.id);if(!pieces)return room
      for(const item of pieces){const before=next;next={...before,life:{...before.life}};changePieces(before,next,item,false);if(next.life?.paints){const paints={...next.life.paints};delete paints[item];next.life={...next.life,paints}}}
      next.coins-=entry.price;econ={...econ,buildings:{...econ.buildings,[change.id]:true}};break
    }
    case 'economyGoal': if(!(change.id in equipment)&&!(change.id in buildings))return room;econ={...econ,goal:change.id};break
  }
  next.life={...next.life,economy:econ};return next
}
export function recordSale(room:Room,who:Guest,base:Item,mode:'order'|'shop'):Room {
  const current=room.life!.economy!, econ={...current,orders:{...current.orders},visits:{...current.visits},owned:{...current.owned}}
  if(mode==='order')delete econ.orders[who];else delete econ.visits[who]
  if(base in furniture){econ.owned[who]=[...(econ.owned[who]??[]),base as Furniture];if(econ.orders[who]?.item===base)delete econ.orders[who];if(econ.visits[who]===base)delete econ.visits[who]}
  const care=base in food ? {...room.care,[who]:{hunger:Math.max(0,(room.care?.[who]?.hunger??40)-50),happiness:Math.min(100,(room.care?.[who]?.happiness??60)+15)}} : room.care
  return {...room,care,life:{...room.life,economy:econ}}
}
