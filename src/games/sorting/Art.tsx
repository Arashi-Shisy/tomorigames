import { useId } from 'react'
import { options, type Parcel, type Value } from './rules'

const paints = { あお: '#167aff', あか: '#ff3939', きいろ: '#ffcd1a', みどり: '#22c87a',
  むらさき:'#8746d4', ぴんく:'#ff85bc', おれんじ:'#ff861a', くろ:'#292837', ちゃいろ:'#965431' }
const shapes = {
  ひしがた:'M50 4 96 50 50 96 4 50Z',
  たまご:'M50 4C88 4 112 96 50 96S12 4 50 4Z',
  しずく:'M50 3Q59 20 81 43A38 38 0 1 1 19 43Q41 20 50 3Z',
  まる: 'M50 6a44 44 0 1 1 0 88 44 44 0 1 1 0-88',
  しかく: 'M17 8H83Q92 8 92 17V83Q92 92 83 92H17Q8 92 8 83V17Q8 8 17 8',
  さんかく: 'M44 9Q50 -1 56 9L96 81Q101 92 89 92H11Q-1 92 4 81Z',
}
const marks = {
  つき:'M63 5A45 45 0 1 0 94 66A38 38 0 0 1 63 5Z',
  かみなり:'M48 4H82L58 39H88L29 96 43 55H14Z',
  おんぷ:'M48 5Q62 16 81 20Q98 27 89 50Q76 35 62 36V75A23 18 0 1 1 48 58Z',
  ほし: 'M50 6 64 34 95 39 72 61 78 93 50 78 22 93 28 61 5 39 36 34Z',
  はあと: 'M50 91C-42 30 26 -16 50 27C74 -16 142 30 50 91Z',
  はな: 'M50 19C71 -11 99 21 80 39C115 48 94 86 69 73C75 105 25 105 31 73C6 86 -15 48 20 39C1 21 29 -11 50 19Z',
}

type Sticker = NonNullable<Parcel['しるし' | 'かず' | 'むき' | 'かお']>

const directions = { うえ:0, した:180, ひだり:-90, みぎ:90 }
const counts = { ひとつ:1, ふたつ:2, みっつ:3, よっつ:4, いつつ:5 }
const faces = { おこる:'M19 29L39 41M61 41L81 29M36 76Q50 52 64 76',
  びっくり:'M26 34v7M74 34v7M50 55a10 13 0 1 0 .1 0',
  ねむい:'M18 41q10 11 20 0M62 41q10 11 20 0M44 67h12' }

function has<T extends object>(map:T, value:PropertyKey): value is keyof T {
  return Object.hasOwn(map,value)
}

function SymbolMark({ value }: { value: Sticker }) {
  if (has(directions,value)) {
    return <path d="M50 4 96 51H68V95H32V51H4Z" strokeLinejoin="round"
      transform={'rotate('+directions[value]+' 50 50)'}/>
  }
  if (has(counts,value)) {
    const points = [[[50,50]],[[24,50],[76,50]],[[24,23],[76,23],[50,77]],
      [[24,24],[76,24],[24,76],[76,76]],[[18,18],[82,18],[50,50],[18,82],[82,82]]]
    return points[counts[value]-1].map(([cx,cy],i) =>
      <circle key={i} cx={cx} cy={cy} r={counts[value] === 5 ? 14 : 19} fill="#ffe36e" strokeWidth="6"/>)
  }
  if (has(faces,value)) return <g stroke="#542816" strokeWidth="7" strokeLinecap="round">
    <circle cx="50" cy="50" r="45" fill={value === 'おこる' ? '#ff866d' : '#ffdf60'}/>
    <path d={faces[value]} fill="none"/>
  </g>
  if (value === 'えがお' || value === 'なきがお') {
    const happy = value === 'えがお'
    return <g stroke="#542816" strokeWidth="7" strokeLinecap="round">
      <circle cx="50" cy="50" r="45" fill="#ffdf60"/>
      <path fill="none" d={happy
        ? 'M22 40Q31 22 40 40M60 40Q69 22 78 40M32 59Q50 83 68 59'
        : 'M20 39 38 33M62 33 80 39M36 73Q50 52 64 73'}/>
      {!happy && <path d="M24 46V62M76 46V62" stroke="#138fee" strokeWidth="12"/>}
    </g>
  }
  return <>
    <path d={marks[value]} strokeLinejoin="round"/>
    {value === 'はな' && <circle cx="50" cy="51" r="13" fill="#ffce46"/>}
  </>
}

function Pattern({ value, shape }: { value: Parcel['もよう'], shape: string }) {
  const id = useId()
  return <>
    <defs>
      <pattern id={id} width="26" height="26" patternUnits="userSpaceOnUse">
        {value === 'こうし' ? <path d="M0 0H26V8H8V26H0Z" fill="white"/>
          : value === 'なみなみ' ? <path d="M0 13Q6.5 0 13 13T26 13" stroke="white" fill="none" strokeWidth="7"/>
          : value === 'ぎざぎざ' ? <path d="M-2 22L13 5L28 22" stroke="white" fill="none" strokeWidth="6"/>
          : value === 'みずたま' ? <circle cx="13" cy="13" r="7" fill="white"/>
          : <path d="M0 0H10V26H0Z" fill="white"/>}
      </pattern>
    </defs>
    <path d={shape} fill={`url(#${id})`} stroke="#55280e" strokeWidth="6"/>
  </>
}

function isPattern(value: Value): value is typeof options.もよう[number] {
  return options.もよう.some(pattern => pattern === value)
}

function Illustration({ value }: { value: Value }) {
  if (value === 'ちいさい' || value === 'おおきい' || value === 'ふつう') {
    const small = value === 'ちいさい'
    return <g stroke="#694126" strokeWidth="4" strokeLinejoin="round">
      <rect x="5" y="5" width="90" height="90" rx="11" fill="none" strokeDasharray="7 6" stroke="#c39970"/>
      <g transform={small ? 'translate(29 29) scale(.42)' : value === 'ふつう' ? 'translate(15 15) scale(.7)' : undefined}>
        <rect x="9" y="9" width="82" height="82" rx="9" fill="#e6a55f"/>
        <path d="M40 10H60V37L50 31L40 37Z" fill="#fff2c9"/>
      </g>
    </g>
  }
  if (isPattern(value)) {
    return <>
      <path d={shapes.しかく} fill="#9b65c6"/>
      <Pattern value={value} shape={shapes.しかく}/>
    </>
  }
  if (has(shapes,value)) {
    return <path d={shapes[value]} fill="#fffdf7" stroke="#63341d" strokeWidth="8"/>
  }
  if (!has(paints,value)) {
    return <g stroke="#673129" strokeWidth="5" fill="#ff9cb0"><SymbolMark value={value}/></g>
  }
  return <g fill={paints[value]} transform="translate(-9 0) scale(1.18 1)">
    <path d="M17 34Q33 35 36 20C42 -3 68 2 66 22Q65 33 77 29C99 21 101 48 84 51Q74 54 81 64C93 89 63 99 56 81Q51 71 43 85C27 108 3 87 20 68Q29 58 14 57C-1 55 0 33 17 34"/>
    <ellipse cx="87" cy="13" rx="5" ry="8" transform="rotate(40 87 13)"/>
    <circle cx="95" cy="62" r="4"/>
    <path d="M18 40Q35 42 41 23" fill="none" stroke="#fff9" strokeLinecap="round" strokeWidth="5"/>
  </g>
}

export function Sign({ side, value }: { side: number, value: Value }) {
  return <svg className="sort-sign" data-side={side} viewBox="-12 -2 124 104" role="img"
    aria-label={(side ? 'みぎ' : 'ひだり') + 'の はこ、' + value}>
    <Illustration value={value}/>
  </svg>
}

export function Package({ parcel }: { parcel: Parcel }) {
  const { かたち: shape = 'しかく', いろ: color = 'あお', おおきさ: size = 'おおきい', もよう: pattern } = parcel
  const mark = parcel.しるし ?? parcel.かず ?? parcel.むき ?? parcel.かお
  return <svg className="sort-parcel" data-size={size} viewBox="-4 -4 108 112"
    role="img" aria-label={Object.values(parcel).join('、')}>
    <path d={shapes[shape]} fill="#955d3e" stroke="#55280e" strokeWidth="6" transform="translate(0 6)"/>
    <path d={shapes[shape]} fill={paints[color]} stroke="#55280e" strokeWidth="6"/>
    {pattern && <Pattern value={pattern} shape={shapes[shape]}/>}
    <path d={shapes[shape]} fill="none" stroke="#fff7" strokeWidth="4" transform="translate(5 5) scale(.9)"/>
    {mark && <g transform={shape === 'さんかく' || shape === 'しずく' ? 'translate(24 37) scale(.52)' : shape === 'ひしがた' ? 'translate(24 24) scale(.52)' : 'translate(15 15) scale(.7)'}
      fill="white" stroke="#582a16" strokeWidth="6">
      <SymbolMark value={mark}/>
    </g>}
  </svg>
}

export function Branch() {
  const path = 'M150 1V9Q150 24 136 24H55Q32 24 32 47M150 9Q150 24 164 24H245Q268 24 268 47M20 37L32 49 44 37M256 37L268 49 280 37'
  return <svg className="sort-branch" aria-hidden="true" viewBox="0 0 300 56" fill="none"
    strokeLinecap="round" strokeLinejoin="round" preserveAspectRatio="none">
    <path d={path} stroke="#fffcf2" strokeWidth="22"/>
    <path d={path} stroke="#59270e" strokeWidth="11"/>
  </svg>
}
