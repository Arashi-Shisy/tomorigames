import { useRoom } from '../../room/store'
import { Marks } from '../../room/Marks'
import pajamasPurin from '../../art/room/outfits/pajamas-purin.webp'
import pajamasMuffin from '../../art/room/outfits/pajamas-muffin.webp'
import friends from '../../art/customers.webp'
import { stage, stages, wants, type Child } from './model'

const pictures = import.meta.glob<string>('../../art/bedtime/*.webp', { eager: true, import: 'default' })
export const art = (i: number) => pictures['../../art/bedtime/' + i + '.webp']

export function Sleeper({ child, small }: { child: Child, small: boolean }) {
  const who = small ? 'muffin' : 'purin'
  const pajamas = useRoom().room.outfits?.[who] === 'pajamas'
  const phase = stage(child)
  const r = child.reaction
  const happy = r === 'feet' || child.thank
  const closed = r === 'light' || r === 'uncover'
  const yawn = !happy && !closed && phase === 1
  const x = happy ? 1256 : yawn ? 766 : 279
  const y = small ? 697 : 202
  const eyes = small ? 70 : 62
  if (pajamas) return <svg className="bed-friend" viewBox={small ? '0 0 250 320' : '0 0 275 320'} aria-hidden="true">
    <image href={small ? pajamasMuffin : pajamasPurin} width={small ? 250 : 275} height="320"/>
    {!happy && (closed || phase > 0) && (small ? [60,149] : [99,172]).map(cx =>
      <g key={cx} transform={'translate('+cx+' 110)'}>
        <ellipse rx="13" ry="12" fill={small ? '#fffaf7' : '#ffefc0'}/>
        <path d={phase === 1 ? 'M-9 0h18' : 'M-9 0Q0 10 9 0'} stroke="#582511" strokeWidth="4" strokeLinecap="round" fill="none"/>
      </g>)}
    <svg x={small ? 4 : 25} y="31" width="215" height="215"><Marks who={who}/></svg>
  </svg>
  return <svg className="bed-friend" viewBox={small ? '65 539 430 440' : '46 16 466 480'} aria-hidden="true">
    <svg x={small ? 65 : 46} y={small ? 539 : 16} width={small ? 430 : 466} height={small ? 440 : 480}>
    <g transform={'translate(' + ((small ? 214 : 233)-x) + ' ' + (small ? -539 : -16) + ')'}>
      <image href={friends} width="1536" height="1024"/>
      {!happy && (closed || phase > 0) && [-1,1].map(sign =>
        <g key={sign} transform={'translate(' + (x+sign*eyes) + ' ' + y + ') scale(' + sign + ' 1)'}>
          <ellipse rx="23" ry="17" fill={small ? '#fffaf7' : '#ffefaa'}/>
          <path d={closed ? 'M14 -13 L-12 0 14 12' : phase === 2 ? 'M-15 0q15 6 30 0' : 'M-16 -5q16 21 32 0'}
            stroke="#582511" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
          <ellipse cx="17" cy="27" rx="19" ry="9" fill="#fa887994"/>
        </g>)}
    </g>
    <Marks who={who}/>
    </svg>
  </svg>
}

export function Speech({ child }: { child: Child }) {
  const r = child.reaction
  const reaction = child.thank ? 'ありがとう！' :
    r === 'surprise' ? 'まだ ねむくなーい！' : r === 'wake' ? 'おきちゃった！' :
    r === 'light' ? 'まぶしい〜' : r === 'uncover' ? 'さむいよ〜' :
    r === 'feet' ? 'くすぐったい！' : r === 'water' ? 'ごく ごく' :
    r === 'toy' ? 'ぎゅ〜っ' : r === 'cover' ? 'ぬくぬく〜' : ''
  const message = reaction || wants[child.request] || (stage(child) ? stages[stage(child)] :
    r === 'head' ? 'なで なで' : r === 'belly' ? 'とん とん' : '')
  const icon = !reaction && [0,3,6,8][child.request]
  return <div className="bed-speech" role="status">{message && <span>
    {typeof icon === 'number' && <img src={art(icon)} alt=""/>}{message}
  </span>}</div>
}
