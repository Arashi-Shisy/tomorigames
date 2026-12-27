import { useId } from 'react'
import type { Parcel, Value } from './rules'

const paints = { あお: '#167aff', あか: '#ff3939', きいろ: '#ffcd1a', みどり: '#22c87a' }
const shapes = {
  まる: 'M50 6a44 44 0 1 1 0 88 44 44 0 1 1 0-88',
  しかく: 'M17 8H83Q92 8 92 17V83Q92 92 83 92H17Q8 92 8 83V17Q8 8 17 8',
  さんかく: 'M44 9Q50 -1 56 9L96 81Q101 92 89 92H11Q-1 92 4 81Z',
}
const marks = {
  ほし: 'M50 6 64 34 95 39 72 61 78 93 50 78 22 93 28 61 5 39 36 34Z',
  はあと: 'M50 91C-42 30 26 -16 50 27C74 -16 142 30 50 91Z',
  はな: 'M50 19C71 -11 99 21 80 39C115 48 94 86 69 73C75 105 25 105 31 73C6 86 -15 48 20 39C1 21 29 -11 50 19Z',
}

type Sticker = NonNullable<Parcel['しるし' | 'かず' | 'むき' | 'かお']>

function SymbolMark({ value }: { value: Sticker }) {
  if (value === 'うえ' || value === 'した') {
    return <path d="M50 4 96 51H68V95H32V51H4Z" strokeLinejoin="round"
      transform={value === 'した' ? 'rotate(180 50 50)' : undefined}/>
  }
  if (value === 'ひとつ' || value === 'ふたつ') {
    return <g strokeLinejoin="round" strokeWidth="8">
      {value === 'ひとつ' ? <path d={marks.ほし}/> : <>
        <path d={marks.ほし} transform="translate(-4 23) scale(.54)"/>
        <path d={marks.ほし} transform="translate(50 23) scale(.54)"/>
      </>}
    </g>
  }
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
        {value === 'みずたま' ? <circle cx="13" cy="13" r="7" fill="white"/>
          : <path d="M0 0H10V26H0Z" fill="white"/>}
      </pattern>
    </defs>
    <path d={shape} fill={`url(#${id})`} stroke="#55280e" strokeWidth="6"/>
  </>
}

function Illustration({ value }: { value: Value }) {
  if (value === 'ちいさい' || value === 'おおきい') {
    const small = value === 'ちいさい'
    return <g stroke="#694126" strokeWidth="4" strokeLinejoin="round">
      <rect x="5" y="5" width="90" height="90" rx="11" fill="none" strokeDasharray="7 6" stroke="#c39970"/>
      <g transform={small ? 'translate(29 29) scale(.42)' : undefined}>
        <rect x="9" y="9" width="82" height="82" rx="9" fill="#e6a55f"/>
        <path d="M40 10H60V37L50 31L40 37Z" fill="#fff2c9"/>
      </g>
    </g>
  }
  if (value === 'しましま' || value === 'みずたま') {
    return <>
      <path d={shapes.しかく} fill="#9b65c6"/>
      <Pattern value={value} shape={shapes.しかく}/>
    </>
  }
  if (value === 'まる' || value === 'しかく' || value === 'さんかく') {
    return <path d={shapes[value]} fill="#fffdf7" stroke="#63341d" strokeWidth="8"/>
  }
  if (value !== 'あお' && value !== 'あか' && value !== 'きいろ' && value !== 'みどり') {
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
    {mark && <g transform={shape === 'さんかく' ? 'translate(24 37) scale(.52)' : 'translate(15 15) scale(.7)'}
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
