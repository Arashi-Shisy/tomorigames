import { condition, household, isFood, residents, type Gift, type Resident, type Room } from './model.ts'

// Personal wishes are separate from shop orders: food, a toy/animal/flower,
// and the existing shared care meters. A gift of any kind still works.
export const wishInterval=3*60*60*1000
const tastes={
  purin:{food:['flan','omelet','pancake','sushi','parfait','rice','partyCake'],gift:['bear','duck','sunflower','dog','boat','rabbit']},
  muffin:{food:['donut','berryMilk','friedRice','macaron','parfait','cake','waffle'],gift:['star','rabbit','cat','plane','tulip','squirrel']},
  elephant:{food:['banana','soup','friedRice','melon','omelet','bakedApple','pancake'],gift:['robot','bear','rocket','elephant','sunflower','car']},
  zebra:{food:['carrot','omelet','sushi','apple','soup','friedRice','juice'],gift:['car','boat','rocket','giraffe','bird','plane']},
  koala:{food:['apple','bakedApple','berryMilk','parfait','rice','cookie','soup'],gift:['bear','rabbit','dog','tulip','squirrel','sunflower']},
  tomori:{food:['berry','cake','omelet','pancake','sushi','parfait','friedRice'],gift:['star','rabbit','dog','plane','tulip','robot']},
} as const satisfies Record<Resident,{food:readonly Gift[],gift:readonly Gift[]}>
const offset:Record<Resident,number>={purin:0,muffin:2,elephant:4,zebra:1,koala:3,tomori:5}
export const hungerAlert=70, happinessAlert=35
export function careWishes(room:Room,who:Resident){
  const date=room.care_at?Date.parse(room.care_at):0
  const slot=Number.isFinite(date)?Math.max(0,Math.floor(date/wishInterval)):0
  const t=tastes[who], shift=offset[who]
  return {food:t.food[(slot+shift)%t.food.length] as Gift,gift:t.gift[(slot+shift)%t.gift.length] as Gift}
}
export function careNeeds(room:Room,who:Resident){
  const {hunger,happiness}=condition(room,who)
  return {hungry:hunger>=hungerAlert,lonely:happiness<=happinessAlert,hunger,happiness,...careWishes(room,who)}
}
export function residentsNeedingCare(room:Room){return household.filter(who=>{const {hungry,lonely}=careNeeds(room,who);return hungry||lonely})}
export function giftResponse(room:Room,who:Resident,item:Gift){
  const wants=careWishes(room,who)
  if(item===wants.food)return 'たべたかったの！ おいしい！'
  if(item===wants.gift)return 'ほしかったの！ ありがとう！'
  return item===residents[who].food?residents[who].yum:isFood(item)?'おいしい！':residents[who].thanks
}
