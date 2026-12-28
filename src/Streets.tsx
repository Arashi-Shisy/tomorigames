import { memo } from 'react'
import { height, places, route, street, turns, width } from './streetsMap'
export { height, places, street, width } from './streetsMap'
import apple from './art/hide/6.webp'
import bench from './art/hide/7.webp'
import bush from './art/hide/8.webp'

const art = import.meta.glob<string>('./art/town/*.webp', { eager: true, import: 'default' })
export function drawing(id: string) {
  return art['./art/town/' + id + '.webp']
}

const lanes = turns.map(x => 'M' + x + ' ' + street(x,0) + 'c-55 128 65 202 0 ' + (street(x,1)-street(x,0))).join('')
const roads = [route(0,-90,width+90), route(1,-90,width+90)].join('')
const doors = places.map(({x,y}) => 'M' + x + ' ' + y + 'v100').join('')

function Prop({ name, x, y, size }: { name: string, x: number, y: number, size: number }) {
  const src = name === 'apple' ? apple : name === 'bench' ? bench : name === 'bush' ? bush : drawing(name)
  return <img alt="" src={src} draggable={false} style={{left:x,top:y,width:size}}/>
}

export const Streets = memo(function Streets() {
  return <div className="streets" aria-hidden="true">
    <div className="hills"/><div className="hills"/><div className="hills"/>
    <svg viewBox={`0 0 ${width} ${height}`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <pattern id="town-stones" width="152" height="63" patternUnits="userSpaceOnUse">
          <path fill="#ffe1a1" d="M0 0h152v63H0z"/>
          <path d="M12 8h13M95 27h10M50 48h18M124 56h6M143 6h3" stroke="#f3c17e" strokeWidth="4"/>
          <path d="M8 24h7M60 5h17M104 44h10M30 56h3" stroke="#fff1c9" strokeWidth="5"/>
        </pattern>
      </defs>
      {([['#99bf58',12],['#dba455',7],['#fff1c4',4],['url(#town-stones)',0]] as const).map(([stroke,extra]) =>
        <g key={stroke} stroke={stroke}>
          <path d={doors} strokeWidth={48 + extra}/>
          <path d={lanes} strokeWidth={88 + extra}/>
          <path d={roads} strokeWidth={112 + extra}/>
        </g>)}
    </svg>
    {[0,1,2,3,4,5,6,7,8,9,10,11].map(i => {
      const x = i * 360
      const y = street(x,0) - 105
      const corner = turns.includes(x)
      const tree = ['tree','cherry','apple','firs','cherry','tree','apple','cherry','tree','firs','apple','tree'][i]
      return <div key={x}>
        <Prop name={tree} x={x-32} y={y-30} size={157}/>
        <Prop name={i % 2 ? 'bush' : 'fence'} x={x-24} y={y+20} size={112}/>
        <Prop name="lamp" x={x+60} y={y+42} size={73}/>
        {!corner && i !== 0 && i !== 11 && <>
          <Prop name={i % 3 ? 'tree' : 'apple'} x={x-20} y={y+291} size={109}/>
          <Prop name={i === 5 ? 'fountain' : i === 1 || i === 7 ? 'pond' : 'bench'} x={x-4} y={y+355} size={148}/>
        </>}
        <Prop name="flowers" x={x-93} y={y+356} size={69}/>
        <Prop name={i % 3 ? 'bush' : 'flowers'} x={x+83} y={y+379} size={68}/>
        <Prop name={i % 2 ? 'cherry' : 'tree'} x={x+58} y={939} size={148}/>
        <Prop name="fence" x={x-65} y={868} size={124}/>
      </div>
    })}
    {[322,1450,2310,2940].map(x => <Prop key={x} name="balloon" x={x} y={90} size={48}/>)}
  </div>
})
