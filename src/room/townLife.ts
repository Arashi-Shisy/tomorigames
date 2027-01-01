import { journey, places, type Stop } from '../streetsMap.ts'
import { kind } from './copies.ts'
import { food } from './balance.ts'
import { condition, residents, type Gift, type Room } from './model.ts'
import { neighbors, type Guest } from './guests.ts'

const favorites = {
  purin:['pudding','market','bath','park'],
  muffin:['factory','park','shop','pudding'],
  koala:['market','shop','park','bedtime'],
  elephant:['blocks','bath','market','shop'],
  zebra:['park','sorting','dance','workshop'],
} satisfies Record<Guest,string[]>

const activities: Record<string,[string,Gift]> = {
  pudding:['プリンづくり','flan'], factory:['おかしづくり','donut'],
  bath:['おふろで ぽかぽか','duck'], blocks:['つみきあそび','robot'],
  park:['こうえんで あそんでるよ','plane'], shop:['おかいもの','apple'],
  market:['おきゃくさんだよ','cake'], meal:['ごはんの じかん','rice'],
  bedtime:['おひるね','bear'], dance:['ダンスの れんしゅう','star'],
  sorting:['おにもつしわけ','car'], workshop:['かぐづくり','boat'],
}

export type Routine = {
  who:Guest, stop:Stop, turn:number, until:number,
  walk?: { path:string, duration:number }
}

const firstWait = { elephant:3500, zebra:26500, koala:8500, purin:15500, muffin:5500 }

export function orderFor(room:Room, who:Guest) {
  const shelf = Object.values(room.life?.stall ?? {})
  if(room.life?.economy) return shelf.find(item=>kind(item)===room.life?.economy?.visits[who])
  const favorite = residents[who].food
  return shelf.find(item => item === favorite) ?? shelf.find(item => item in food)
}

export function startDay(now:number):Routine[] {
  return neighbors.map(who => ({
    who, stop:{id:favorites[who][0],side:who === 'purin' ? 1 : -1},
    turn:0, until:now+firstWait[who],
  }))
}

export function nextStop(person:Routine, day:Routine[], room:Room, hour:number) {
  const { who, turn, stop } = person
  const { hunger, happiness } = condition(room,who)
  const home = 'visit/'+who
  const likes = favorites[who]
  const options:string[] = []
  const built=Object.keys(room.life?.economy?.buildings??{}).map(id=>'built/'+id)
  if(built.length && turn%3===1)options.push(built[turn%built.length])
  const hungry = hunger >= 70
  const lunch = hour === 12 || hour === 18
  const order = orderFor(room,who)
  if (order && (hungry || order === residents[who].food)) options.push('market')
  if (hungry && !['meal','market','shop'].includes(stop.id)) options.push('meal','shop')
  if (happiness <= 35 && stop.id !== 'park') options.push('park')
  if (turn % 3 === 0) {
    if (hour >= 20 || hour < 6) options.push(home)
    else if (lunch) options.push('meal')
    else if (hour < 10) options.push('shop')
    else if (hour === 15) options.push('market')
  }
  if (turn % 5 === 3) options.push(home)
  for (let i=1;i<=likes.length;i++) options.push(likes[(turn+i)%likes.length])
  options.push(home)
  for (const id of options) {
    if (id === stop.id) continue
    const taken = day.filter(p => p.who !== who && p.stop.id === id)
    if (taken.length < 2) return {id,side:taken.length ? -taken[0].stop.side : 1}
  }
  return {id:home,side:1}
}

// Only update at a departure or arrival. The browser moves each walker between stops.
export function advanceDay(day:Routine[],room:Room,now:number) {
  // Resume on returning from another screen. Limit catch-up after a long absence.
  let current = day
  for (let i=0;i<60;i++) {
    const due = Math.min(...current.map(person => person.until))
    if (due > now) return current
    current = step(current,room,due)
  }
  return step(current,room,now)
}

function step(day:Routine[],room:Room,now:number) {
  const next = [...day]
  for (const [i,person] of day.entries()) {
    if (person.until > now) continue
    const {who,turn,stop} = person
    if (person.walk) {
      next[i] = {who,turn,stop,until:now+14000+(turn+i)%4*3000}
    } else {
      const destination = nextStop(person,next,room,new Date(now).getHours())
      const {path,distance} = journey(stop,destination)
      const duration = Math.round(distance * (who === 'muffin' ? 9 : who === 'purin' ? 14 : 11))
      next[i] = {who,turn:turn+1,stop:destination,walk:{path,duration},until:now+duration}
    }
  }
  return next
}

export function activity(person:Routine, visible:Routine[], room:Room) {
  const {who,stop,walk} = person
  const title = places.find(place => place.id === stop.id)!.title
  const home = stop.id.startsWith('visit/')
  const [text,item] = activities[stop.id] ?? ['おうちで ひとやすみ','bear']
  const friend = visible.find(p => !p.walk && p.who !== who && p.stop.id === stop.id)
  const order = stop.id === 'market' ? orderFor(room,who) : undefined
  const together = friend && !walk
  return { title, item:order ?? (stop.id === 'market' ? residents[who].food : item),
    talking:!!together && stop.side === -1,
    text:walk ? (home ? 'おうちに かえるよ' : title+'に いくよ')
      : together ? residents[friend.who].name+'と おしゃべり'
      : order ? 'おいしそう！ これ ください！' : text }
}
