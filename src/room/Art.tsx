import { kind, type Owned, type Piece } from './copies'
import { Outdoor } from '../games/workshop/Art'
import { recipes, type Paint } from '../games/workshop/recipes'
import { residents as personalities } from './model'
import { Friend, picture } from '../games/hide/Art'
import { seeds } from './balance'
import type { Seed } from './life'
import pot from '../art/kindergarten/pot.webp'
import sunflower from '../art/kindergarten/yellow.webp'
import tulip from '../art/kindergarten/pink.webp'
import bear from '../art/kindergarten/bear.webp'
import flan from '../art/kindergarten/pudding.webp'
import star from '../art/blocks/gift-star.webp'
import duck from '../art/bath/duck.webp'
import plane from '../art/blocks/gift-plane.webp'
import donut from '../art/factory/donut.webp'
import rocket from '../art/blocks/gift-rocket.webp'
import cake from '../art/restaurant/cake.webp'
import cookie from '../art/factory/cookie.webp'
import waffle from '../art/factory/waffle.webp'
import macaron from '../art/factory/macaron.webp'
import ice from '../art/factory/ice.webp'
import pancake from '../art/factory/pancake.webp'
import omelet from '../art/cooking/omelet.webp'
import friedRice from '../art/cooking/friedRice.webp'
import soup from '../art/cooking/soup.webp'
import berryMilk from '../art/cooking/berryMilk.webp'
import parfait from '../art/cooking/parfait.webp'
import bakedApple from '../art/cooking/bakedApple.webp'
import apple from '../art/study/apple.webp'
import melon from '../art/study/melon.webp'
import banana from '../art/study/banana.webp'
import berry from '../art/kindergarten/berry.webp'
import peach from '../art/study/peach.webp'
import pear from '../art/study/pear.webp'
import persimmon from '../art/study/persimmon.webp'
import cherry from '../art/factory/cherry.webp'
import rice from '../art/kindergarten/rice.webp'
import milk from '../art/kindergarten/milk.webp'
import juice from '../art/restaurant/juice.webp'
import shrimp from '../art/kindergarten/shrimp.webp'
import sushi from '../art/study/sushi.webp'
import egg from '../art/study/egg.webp'
import carrot from '../art/study/carrot.webp'
import tomato from '../art/study/tomato.webp'
import boat from '../art/bath/boat.webp'
import car from '../art/study/car.webp'
import robot from '../art/restaurant/robot.webp'
import dog from '../art/study/dog.webp'
import cat from '../art/study/cat.webp'
import rabbit from '../art/study/rabbit.webp'
import squirrel from '../art/study/squirrel.webp'
import elephant from '../art/study/elephant.webp'
import giraffe from '../art/study/giraffe.webp'
import tanuki from '../art/study/tanuki.webp'
import bird from '../art/study/bird.webp'
import { clothes, items, rewards, type Item, type Gift, type Furniture, type Resident, type Clothing } from './model'
import { useRoom } from './store'

const sprites = import.meta.glob<string>([
  '../art/room/**/*.webp', '../art/room/*.png',
  '../art/blocks/{pilot,royal,space}-{purin,muffin}.webp',
  '../art/kindergarten/{purin,muffin}.webp',
], { eager: true, import: 'default' })

type Pose = 'wait' | 'walk' | 'smile' | 'sit'
export function Avatar({ who, outfit, pose = 'wait' }: { who: Resident, outfit?: Clothing, pose?: Pose }) {
  if (who === 'elephant' || who === 'zebra' || who === 'koala') {
    const suffix = pose === 'smile' ? '-happy' : ''
    return <img className="room-picture" draggable={false} alt="" src={sprites['../art/room/' + who + suffix + '.png']}/>
  }
  if (who !== 'tomori' && !outfit) {
    return <Friend who={who === 'purin' ? 0 : 1} pose={pose === 'sit' ? 'wait' : pose}/>
  }
  const costume = outfit && sprites[`../art/room/outfits/${outfit}-${who}.webp`]
  if (costume) return <img className="room-picture" draggable={false} alt="" src={costume}/>
  const path = who === 'tomori' ? 'room/' + (outfit ?? pose)
    : outfit === 'school' ? 'kindergarten/' + who : 'blocks/' + outfit + '-' + who
  return <img className="room-picture" draggable={false} alt="" src={sprites['../art/' + path + '.webp']}/>
}

const images: Record<Gift, string> & Partial<Record<Furniture, string>> = {
  pot, sunflower, tulip, bear, flan, star, duck, plane, donut, rocket, cake,
  cookie, waffle, macaron, ice, pancake, partyCake:cake,
  omelet, friedRice, soup, berryMilk, parfait, bakedApple,
  apple, melon, banana, berry, peach, pear, persimmon, cherry,
  rice, milk, juice, shrimp, sushi, egg, carrot, tomato,
  boat, car, robot,
  dog, cat, rabbit, squirrel, elephant, giraffe, tanuki, bird,
  chest: picture(3), bench: picture(7), futon: picture(4),
  sofa: picture(1), plant: picture(2), books: picture(12), piano: picture(13),
  blocks: picture(14), balls: picture(15), house: picture(11), tent: picture(10),
}

function isSeed(item: Item): item is Seed {
  return item in seeds
}

function isClothing(item: Item): item is Clothing {
  return item in clothes
}

type PictureProps = { item: Owned, who?: Resident, paint?: Paint }

export function Picture(props: PictureProps) {
  if (Object.hasOwn(recipes, kind(props.item))) return <Finished {...props}/>
  return <Original {...props} item={kind(props.item)}/>
}

function Finished({ item, paint }: PictureProps) {
  const { room } = useRoom()
  const color = paint ?? room.life?.paints?.[item as Piece]
  if (!color || color === 'plain') return <Original item={kind(item)}/>
  return <span className="room-picture finish" style={{ filter: 'url(#finish-' + color + ')' }}>
    <Original item={kind(item)}/>
  </span>
}

function Original({ item, who = 'tomori' }: { item: Item, who?: Resident }) {
  if (item === 'waterSlide' || item === 'pool' || item === 'hideout') return <Outdoor item={item}/>
  if (isSeed(item)) return <svg className="room-picture" viewBox="0 0 100 100" aria-hidden="true">
    <rect x="14" y="5" width="72" height="90" rx="8" stroke="currentColor" strokeWidth="4" fill="#ffe196"/>
    <path d="M15 17H85M15 82H85" stroke="currentColor" strokeDasharray="5 3" strokeWidth="2"/>
    <image x="21" y="19" width="58" height="58" href={images[seeds[item].crop]}/>
    <g fill="#995833" stroke="currentColor" strokeWidth="2">
      <ellipse cx="77" cy="82" rx="6" ry="9" transform="rotate(35 77 82)"/>
      <ellipse cx="90" cy="89" rx="6" ry="9" transform="rotate(65 90 89)"/>
    </g>
  </svg>
  if (isClothing(item)) return <Avatar who={who} outfit={item}/>
  if (item === 'cushion') return <svg className="room-picture" viewBox="0 0 140 110" aria-hidden="true"
    stroke="#8b4625" strokeWidth="4" strokeLinejoin="round">
    <path d="M9 40Q1 22 21 27Q65 4 119 26Q138 20 130 41Q142 62 129 80Q140 99 117 92Q72 107 22 92Q2 98 11 79Q-1 58 9 40Z" fill="#ff9590"/>
    <path d="M10 41Q13 77 70 78T130 42" fill="#ffb9b0"/>
    <path d="M70 30C45 9 29 40 70 61C111 40 95 9 70 30" fill="#ffe7ad"/>
  </svg>
  const src = images[item] ?? sprites[`../art/room/furniture/${item}.webp`]
  return <img className="room-picture" draggable={false} src={src} alt=""/>
}

export function ShirtIcon() {
  return <svg viewBox="0 0 72 72" aria-hidden="true" fill="#ff98ab" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
    <path d="M24 7Q36 23 48 7L69 21 60 36 53 32V64H19V32L12 36 3 21Z"/>
    <path d="M36 32C23 22 18 39 36 47C54 39 49 22 36 32Z" fill="#fff8c4" strokeWidth="3"/>
  </svg>
}

export function Coin() {
  return <svg viewBox="0 0 48 48" className="room-coin" aria-label="コイン" role="img">
    <circle cx="24" cy="24" r="22" fill="#ffac21" stroke="currentColor" strokeWidth="3"/>
    <circle cx="24" cy="23" r="18" fill="#ffdc39" stroke="#ffed84" strokeWidth="2"/>
    <path d="M24 9 29 18 40 20 32 28 33 38 24 33 15 38 16 28 8 20 19 18Z"
      strokeLinejoin="round" stroke="#e7870a" strokeWidth="2.5" fill="#fff687"/>
  </svg>
}

export function StoreIcon() {
  return <svg viewBox="0 0 80 72" aria-hidden="true" fill="#fff3c9" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
    <rect x="10" y="22" width="60" height="44" rx="5"/>
    <path d="M19 66V46a8 8 0 0 1 16 0v20Z" fill="#eaa25b"/>
    <rect x="44" y="40" width="18" height="14" rx="3" fill="#a5e7fa"/>
    <path d="M4 25 16 6H64L76 25Q76 40 62 30Q55 39 47 30Q40 39 33 30Q25 39 18 30Q4 40 4 25Z" fill="#ff817b"/>
    <path stroke="none" d="M26 8H34L31 29Q25 35 20 29ZM46 8H54L60 29Q55 35 49 29Z"/>
  </svg>
}

export function GiftIcon() {
  return <svg viewBox="0 0 72 72" aria-hidden="true" fill="#ff8290" stroke="currentColor" strokeWidth="4">
    <rect x="10" y="30" width="52" height="36" rx="5"/>
    <rect x="5" y="21" width="62" height="15" rx="5"/>
    <path fill="#ffcd26" d="M30 22H42V66H30ZM36 21C2 21 12 -12 36 16C60 -12 70 21 36 21Z"/>
    <path stroke="#ffced0" strokeLinecap="round" d="M18 44h.5M23 56h.5M53 45h.5M50 59h.5"/>
  </svg>
}

export function Wallet() {
  const { room, status } = useRoom()
  return <span className="room-wallet" aria-label={room.coins + ' コイン'}>
    <Coin/>{status === 'loading' ? '…' : room.coins}
  </span>
}

export function RoomLink() {
  return <>
    <Wallet/>
    <a className="room-action room-link" href="#/room" aria-label="おうち">
      <Picture item="house"/>おうち
    </a>
    <a className="room-action room-link town-link" href="#/town" aria-label="まち">
      <Picture item="castle"/>まち
    </a>
  </>
}

export function RewardNotice({ playing }: { playing: boolean }) {
  const { reward, bonus, status, room, conflict, issue } = useRoom()
  const cheer = Object.values(personalities).find(person => person.game === reward)
  const prize = reward && rewards[reward]
  return <div className="room-notice" role="status">
    {status === 'error' ? 'ほぞん できないよ' : conflict ? 'ほかの ききで つかったよ' : issue || playing && prize &&
      <span key={room.revision}>{cheer && cheer.joy} <Coin/>+{prize.coins} {bonus && <><Picture item={prize.item}/>{items[prize.item].name}</>}</span>}
  </div>
}
