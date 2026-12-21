import { useState } from 'react'
import type { Gift } from './game'
import holdStar from '../../art/blocks/hold-star.webp'
import holdPlane from '../../art/blocks/hold-plane.webp'
import holdRocket from '../../art/blocks/hold-rocket.webp'
import holdRainbow from '../../art/blocks/hold-rainbow.webp'
import star from '../../art/blocks/gift-star.webp'
import plane from '../../art/blocks/gift-plane.webp'
import rocket from '../../art/blocks/gift-rocket.webp'
import rainbow from '../../art/blocks/gift-rainbow.webp'
import sunburst from '../../art/blocks/sunburst.webp'
import sky from '../../art/blocks/sky.webp'
import cosmos from '../../art/blocks/cosmos.webp'
import castle from '../../art/blocks/castle.webp'
import pilotPurin from '../../art/blocks/pilot-purin.webp'
import pilotMuffin from '../../art/blocks/pilot-muffin.webp'
import spacePurin from '../../art/blocks/space-purin.webp'
import spaceMuffin from '../../art/blocks/space-muffin.webp'
import royalPurin from '../../art/blocks/royal-purin.webp'
import royalMuffin from '../../art/blocks/royal-muffin.webp'

export const gifts = {
  star: { name: 'ほし', effect: 'とくてん 2ばい', held: holdStar, icon: star,
    scene: sunburst, costumes: null },
  plane: { name: 'ひこうき', effect: 'パイロットに へんしん', held: holdPlane, icon: plane,
    scene: sky, costumes: { purin: pilotPurin, muffin: pilotMuffin } },
  rocket: { name: 'ロケット', effect: 'うちゅうふくに へんしん', held: holdRocket, icon: rocket,
    scene: cosmos, costumes: { purin: spacePurin, muffin: spaceMuffin } },
  rainbow: { name: 'にじ', effect: 'おうかんと マント', held: holdRainbow, icon: rainbow,
    scene: castle, costumes: { purin: royalPurin, muffin: royalMuffin } },
}

export function GiftHint({ gift }: { gift: Gift }) {
  const item = gifts[gift]
  return <>
    <img className="block-gift-icon" src={item.icon} alt="" draggable={false}/>
    <span><strong>{item.effect}</strong>プリンを タッチ！</span>
  </>
}

export function Holding({ gift }: { gift: Gift }) {
  const [failed, setFailed] = useState(false)
  const item = gifts[gift]
  return failed ? <span>プリンの<br/>{item.name}</span> :
    <img src={item.held} draggable={false} alt="" onError={() => setFailed(true)}/>
}
