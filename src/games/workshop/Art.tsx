import { paints, type Material } from './recipes'

export function PaintDefs() {
  return <svg width="0" height="0" style={{position:'absolute'}} aria-hidden="true">
    <defs>{Object.entries(paints).map(([id,[,color]]) => {
      const [r,g,b] = [1,3,5].map(i => parseInt(color.slice(i,i+2),16)/255)
      const shades = (v: number) => [0.09,v*.45,v*.84,v,1].join(' ')
      return <filter key={id} id={'finish-'+id} colorInterpolationFilters="sRGB">
        <feColorMatrix type="saturate" values="0"/>
        <feComponentTransfer>
          <feFuncR type="table" tableValues={shades(r)}/>
          <feFuncG type="table" tableValues={shades(g)}/>
          <feFuncB type="table" tableValues={shades(b)}/>
        </feComponentTransfer>
      </filter>
    })}</defs>
  </svg>
}

export function Part({ id }: { id: Material }) {
  return <svg viewBox="0 0 64 64" stroke="#633519" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    {id === 'W' && <><path fill="#eeaa58" d="M5 24 40 7l18 10v22L24 57 5 47Z"/>
      <path fill="#ffda8b" d="M5 24 40 7l18 10-34 18Z"/><path fill="#cc7940" d="M24 35 58 17v22L24 57Z"/>
      <path stroke="#984619" strokeWidth="2" fill="none" d="m14 24 20-10m0 23 17-9M10 34q10 3 7 11l-6-4"/></>}
    {id === 'F' && <><path fill="#fa8493" d="M6 39 24 9l34 12-15 34-31-6Q4 47 6 39Z"/>
      <path fill="#ffc2c6" d="M53 31 40 54 12 49Q1 46 8 37L24 9l34 12-15 25-29-5"/>
      <path stroke="#b33953" strokeDasharray="3 5" d="M20 33 45 38M25 22l24 6"/></>}
    {id === 'C' && <path fill="#fffef8" d="M13 46C0 44 3 23 16 24 14 9 32 4 39 17 51 11 60 24 54 33 68 49 44 59 37 50 31 60 12 56 13 46Z"/>}
    {id === 'M' && <><path fill="#99aabd" d="M5 39 12 22 43 10 54 17 60 34 27 53Z"/>
      <path fill="#edfaff" d="M12 22 43 10 54 17 26 31Z"/><path fill="#697c95" d="M26 31 54 17 60 34 27 53Z"/></>}
    {id === 'B' && <><path fill="#59cbff" d="M32 5C23 19 11 28 12 40a20 20 0 0 0 40 0C53 28 41 19 32 5Z"/>
      <path stroke="white" strokeWidth="6" d="M21 40q0-5 4-9"/></>}
    {id === 'D' && <><path fill="#bc7747" d="M4 48Q7 32 17 31 26 8 42 23L59 47Q42 57 4 48Z"/>
      <path stroke="#844324" strokeWidth="5" d="M19 41h1m12-11h1m6 12h3"/>
      <path fill="#91c851" d="M32 20Q18 21 17 9 32 8 32 20 35 5 48 7 47 20 32 20Z"/></>}
  </svg>
}

export function Outdoor({ item }: { item: 'pool' | 'waterSlide' | 'hideout' }) {
  const slide = item === 'waterSlide'
  return <svg className="room-picture" viewBox="0 0 180 150" stroke="#693418" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    {item === 'hideout' ? <g fill="#cf8a51">
      <path fill="#ff795a" d="M87 52V6l39 12-39 10"/>
      <path d="M15 130 26 44h19v13h16V43h19v14h20V43h19v14h16V44h19l11 86Z"/>
      {[12,119].map(x=><g key={x} transform={'translate('+x+' 0)'}>
        <path fill="#eda95d" d="M0 130 5 68 0 58V30h13v12h8V30h12v12h8V30h12v28l-5 10 5 62Z"/>
        <path fill="#704020" d="M20 94V79a7 7 0 0 1 14 0v15Z"/><path d="M6 67h41"/>
        <path stroke="#af622f" d="M10 108h9m14 10h7"/>
      </g>)}
      <path fill="#744625" d="M69 130v-27a21 21 0 0 1 42 0v27Z"/>
      <path fill="#9eca64" d="M4 134q-2-22 16-15 12-17 23 2 14-5 17 13Zm126 0q0-18 14-13 8-17 20-4 13-2 12 17Z"/>
    </g> : <>
      <g transform={slide ? 'translate(52 53) scale(.7)' : 'translate(0 -13)'}>
        {[24,12,0].map((y,i)=><ellipse key={y} cx="90" cy={84+y} rx="82" ry="34" fill={['#ff9277','#ffe879','#67d8c4'][i]}/>)}
        <ellipse cx="90" cy="85" rx="65" ry="22" fill="#68d8ff"/>
        <path stroke="white" fill="none" d="M46 84q8 5 16 0t16 0m23 9q9 5 19-2m-8-12h12"/>
      </g>
      {slide && <>
        <path fill="#ffb64f" d="M9 123 29 27h38l-9 96H47l7-85H38l-18 85Z"/>
        <path d="M29 63h22M24 87h24M20 109h27"/>
        <path fill="#ff825f" d="M30 35Q30 8 52 9h21c33 0 10 77 78 86l-28 22C65 109 79 37 48 36Z"/>
        <path fill="#70e2ff" d="M46 26h24c20 0 9 67 74 73l-16 11C69 99 91 28 46 26Z"/>
        <path stroke="white" fill="none" d="M92 69q6 17 22 23m23 12 8-5m-4 13 12 1"/>
      </>}
    </>}
  </svg>
}
