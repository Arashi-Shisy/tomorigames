import { Marks } from '../../room/Marks'
import { memo } from 'react'
import friends from '../../art/customers.webp'
import { art, capacity, colors, surface, toyPoint, type Bath, type Point, type Tool, type Toy } from './bath'

export function Sprite({ id, x, y, size }: Point & { id: string, size: number }) {
  return <image href={art(id)} x={x - size / 2} y={y - size / 2} width={size} height={size}/>
}

export const Mirror = memo(function Mirror({ paths }: { paths: string[] }) {
  return <>
    <image href={art('mirror')} x="631" y="95" width="339" height="242" preserveAspectRatio="none"/>
    <mask id="bath-marks">
      <rect x="644" y="110" width="315" height="212" fill="black"/>
      {paths.map((path, i) => <path key={i} d={path} fill="none" stroke="white"
        strokeWidth="15" strokeLinecap="round" strokeLinejoin="round"/>)}
    </mask>
    <ellipse cx="800" cy="216" rx="139" ry="96" fill="#448297" mask="url(#bath-marks)"/>
    <path d="M681 191Q699 148 762 139M891 272Q911 260 921 231" fill="none"
      stroke="white" opacity=".57" strokeWidth="8" strokeLinecap="round"/>
    <path d="M712 258q-13 20 0 20t0-20M898 171q-10 15 0 15t0-15"
      fill="#badde6" stroke="white" strokeWidth="2"/>
  </>
})

function Friend({ small, happy }: { small?: boolean, happy: boolean }) {
  const size = small ? 218 : 334
  const center = happy ? 1256 : 766
  const crop = small ? 430 : 460
  return <svg x={small ? 425 : 146} y={small ? 235 : 147} width={size} height={size}
    viewBox={[center - crop / 2, small ? 548 : 30, crop, crop].join(' ')} overflow="hidden">
    <image href={friends} width="1536" height="1024"/>
    <svg x={center - crop / 2} y={small ? 548 : 30} width={crop} height={crop}>
      <Marks who={small ? 'muffin' : 'purin'}/>
    </svg>
  </svg>
}

export function Tub({ bath, joy }: { bath: Bath, joy?: number }) {
  const { level, color } = bath
  const y = surface(level)
  const width = 345 + level * 9
  const height = 28 + 5.8 * level
  const middle = 525 - height + level * .9
  const water = level > 0
  return <>
    <defs>
      <clipPath id="inner-tub">
        <path d="M49 426C60 311 264 293 490 293S943 305 950 426Q960 531 500 531T49 426Z"/>
      </clipPath>
      <clipPath id="water-line">
        <ellipse cx="500" cy={middle} rx={width} ry={height}/>
      </clipPath>
      <linearGradient id="bath-water" x2="0" y2="1">
        <stop stopColor={colors[color]}/>
        <stop offset=".68" stopColor={colors[color]}/>
        <stop offset="1" stopColor={colors[color]} stopOpacity=".57"/>
      </linearGradient>
    </defs>
    <image href={art('tub')} x="0" y="249" width="1000" height="430" preserveAspectRatio="none"/>
    {water && <g clipPath="url(#inner-tub)">
      <ellipse cx="500" cy={middle} rx={width} ry={height} fill={colors[color]} opacity=".79"
        stroke="#ffffff" strokeWidth="5"/>
    </g>}
    <Friend happy={joy === 0}/>
    <Friend small happy={joy === 1}/>
    {water && <g clipPath="url(#inner-tub)">
      <g clipPath="url(#water-line)">
        <path d={`M0 ${y+10} Q140 ${y - 9} 224 ${y}T407 ${y}T599 ${y}T1000 ${y}V545H0Z`}
          fill="url(#bath-water)" opacity=".93"/>
        {level > 4 && <path d={`M212 ${y-6}q-28 24 94 23t94-22M455 ${y+1}q27 23 116 11t32-16`}
          stroke="#f2ffff" fill="none" strokeLinecap="round" strokeWidth="6"/>}
        <g className="bath-ripples" fill="none" stroke="white" strokeLinecap="round" opacity=".8">
          {Array.from({ length: 24 }, (_, i) => {
            const x = 104 + (i * 179) % 622
            const top = y + 19 + ((i * 41) % 107) / 107 * (502 - y)
            return <path key={i} strokeWidth={3 + i % 4}
              d={`M${x} ${top}q7 ${i % 3 ? 5 : -7} ${i % 2 ? 15 : 30} ${i % 5 - 3}`}/>
          })}
        </g>
      </g>
    </g>}
  </>
}

export function Plumbing({ bath, pull, turn }: { bath: Bath, pull?: Point, turn: number }) {
  const { flowing, draining, level } = bath
  const y = surface(level) + 14
  const plug = pull ?? (draining ? { x: 72, y: 545 } : { x: 125, y: 469 })
  return <>
    {flowing && <g strokeLinecap="round" fill="none">
      <path d={`M142 345Q148 353 148 ${y}`} stroke="#43bdee" strokeWidth="23"/>
      <path className="bath-running" d={`M137 346L145 ${y}`} stroke="#dffbff" strokeWidth="6" strokeDasharray="13 17"/>
      <ellipse cx="148" cy={y} rx="32" ry="10" stroke="white" strokeWidth="4"/>
      <Sprite id="drops" x={157} y={y-14} size={46}/>
    </g>}
    <clipPath id="tap-neck"><rect x="12" y="282" width="161" height="91"/></clipPath>
    <clipPath id="tap-knob"><rect x="12" y="214" width="161" height="69"/></clipPath>
    <g clipPath="url(#tap-neck)"><Sprite id="tap" x={92} y={290} size={150}/></g>
    <g className="bath-valve" style={{ transform: 'rotate(' + (turn || (flowing ? 90 : 0)) + 'deg)' }}>
      <g clipPath="url(#tap-knob)"><Sprite id="tap" x={92} y={290} size={150}/></g>
    </g>
    <Sprite id="drain" x={125} y={484} size={76}/>
    <path d={`M61 436 Q40 ${Math.max(plug.y + 40, 456)} ${plug.x} ${plug.y - 22}`}
      stroke="#5c483d" strokeWidth="9" strokeDasharray="1 11" strokeLinecap="round" fill="none"/>
    {draining && level > 0 && <path className="bath-eddy" d="M85 484c0-30 88-31 78 1s-79 18-56-3q8-10 30 0"
      fill="none" stroke="white" strokeWidth="6" strokeLinecap="round"/>}
    <Sprite id="plug" {...plug} size={86}/>
    {level === capacity && flowing && <Sprite id="drops" x={209} y={535} size={55}/>}
  </>
}

export const Toys = memo(function Toys({ toys, level, lifted }: { toys: Toy[], level: number, lifted?: number }) {
  return toys.map((toy, i) => {
    if (lifted === i) return null
    const p = toyPoint(toy, level)
    const floats = level > 0 && toy.head === undefined
    return <g key={i} className={floats ? 'bath-float' : ''} style={{ animationDelay: -i * .27 + 's' }}>
      {floats && <ellipse cx={p.x} cy={p.y+24} rx="52" ry="10" stroke="#efffff" strokeWidth="4" fill="none"/>}
      <Sprite id={toy.kind} {...p} size={toy.head === undefined ? 86 : 74}/>
    </g>
  })
})

export function Spray({ tool, at }: { tool: Tool, at: Point }) {
  const { x, y } = at
  const gun = tool === 'gun'
  const drying = tool === 'dryer'
  const from = gun ? { x: 174, y: 527 } : { x: 611, y: 189 }
  const angle = Math.atan2(y - from.y, x - from.x) * 180 / Math.PI
  const reach = Math.hypot(x - from.x, y - from.y)
  const water = gun || tool === 'shower'
  return <>
    <g transform={`translate(${from.x} ${from.y}) rotate(${angle})`}>
      {(gun || drying ? [0] : [-32,-16,0,16,32]).map(offset =>
        <path key={offset} className="bath-running" d={`M32 ${offset/2}Q${reach * .54} ${offset - (gun ? 60 : 0)} ${reach} ${offset}`}
          fill="none" stroke={drying ? 'white' : '#38b9ff'} strokeWidth={gun ? 10 : 6}
          strokeDasharray={gun ? '44 5' : '12 13'} strokeLinecap="round"/>)}
      <g transform={tool === 'shower' ? 'rotate(47)' : undefined}>
        <Sprite id={tool} x={0} y={0} size={107}/>
      </g>
    </g>
    {water && <Sprite id="drops" x={x} y={y} size={53}/>}
    {drying && <path d={`M${x-40} ${y-32}q46 17 80 0m-80 29q46 16 80 0m-70 28q30 12 57 0`}
      fill="none" stroke="white" strokeWidth="7" strokeLinecap="round"/>}
  </>
}
