import { Picture } from './Art'
import { dishes, type CookingStep, type Dish } from './balance'

export function Cookware({ dish, step, count }: { dish: Dish, step: CookingStep, count: number }) {
  const hot = step === 'simmer' || step === 'bake' || step === 'fry'
  const pan = step === 'bake' || step === 'fry'
  const fill = dish === 'berryMilk' ? '#ff9daf' : dish === 'soup' ? '#ff8948' : '#ffda53'
  return <span className="cook-art" data-roast={step === 'bake' ? count : undefined} aria-hidden="true">
    <svg viewBox="0 0 300 200" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="150" cy="176" rx="110" ry="13" fill="#ae612932" stroke="none"/>
      {step === 'cut' ? <>
        <rect x="23" y="84" width="254" height="92" rx="20" fill="#dc9051"/>
        <rect x="23" y="70" width="254" height="92" rx="20" fill="#ffda8a"/>
        <path stroke="#eda960" d="M40 95h64m100 48h54M58 137h20"/>
        <circle cx="48" cy="115" r="9" fill="#fff9e4"/>
      </> : step === 'layer' ? <>
        <path fill="#b6e9f8" d="M135 137v27q-55 14 15 14t15-14v-27Z"/>
        <path fill="#fff" d="M65 82q85 23 170 0c-12 90-158 90-170 0Z"/>
        <path fill="#ff9999" d="M76 112q70 20 148 0c-28 45-123 45-148 0Z"/>
        <path stroke="#fbb450" strokeWidth="9" d="M110 136q40 18 80 0"/>
      </> : <>
        {hot && <>
          <rect x="51" y="146" width="190" height="33" rx="12" fill="#7292ac"/>
          {[88,125,162,199].map(x => <path key={x} transform={'translate(' + x + ' 159)'}
            fill={count ? '#ffbc29' : '#ffe480'} stroke="#f26b29" d="M0 0Q-20-4 0-34Q20-4 0 0Z"/>)}
          <g key={count} className="cook-steam" stroke="#ce8a64" strokeWidth="6">
            <path d="M90 53q14-7 4-17t4-18m40 26q14-7 4-17t4-18m40 45q14-7 4-17t4-18"/>
          </g>
        </>}
        {pan && <path fill="#de8457" d="m209 97 66-52q20-7 16 15l-68 58Z"/>}
        {step === 'simmer' && <rect x="15" y="82" width="270" height="23" rx="11" fill="#e85942"/>}
        <path fill={pan ? '#53657a' : hot ? '#ff8065' : '#67d4c2'}
          d={pan ? 'M39 94Q44 152 141 152T243 94Z' : 'M44 85Q46 169 150 169T256 85Z'}/>
        <ellipse cx={pan ? 141 : 150} cy="88" rx="106" ry="45" fill={pan ? '#798ba1' : '#fffcf0'}/>
        {dish !== 'bakedApple' && <ellipse cx={pan ? 141 : 150} cy="92" rx="88" ry="33"
          fill={pan && count === 2 ? '#ffa62f' : fill} stroke="none"/>}
        {step === 'mix' && <g transform={'rotate(' + (count * 45) + ' 150 90)'}>
          <path stroke="white" strokeWidth="7" d="M92 84q26-19 77-13m36 26q-23 19-71 13"/>
          <circle cx="109" cy="99" r="6" fill="#ff7960" stroke="none"/>
        </g>}
        {step === 'simmer' && Array.from({length: 3 + count * 3}, (_, i) =>
          <circle key={i} fill="#ffce77" stroke="#fff4bf" strokeWidth="3" cx={85 + (i * 57) % 135}
            cy={80 + (i * 17) % 33} r={5 + i % 4}/>)}
        {dish === 'friedRice' && <g className="cook-rice" key={count}>
          {Array.from({ length: 28 }, (_, i) => <ellipse key={i} cx={80 + (i * 57) % 128} cy={73 + (i * 19) % 39}
            fill={['#fffbed', '#ff8349', '#fffbed', '#95d950'][i % 4]} stroke="none" rx="7" ry="5"/>)}
        </g>}
        {step === 'mix' && <g key={count} className="cook-stir" transform={'translate(' + [0,28,-24][count] + ' 0)'}>
          <path strokeWidth="12" stroke="#956037" d="M154 92 215 15"/>
          <ellipse cx="151" cy="90" rx="26" ry="14" fill="#e7a262" transform="rotate(-20 151 90)"/>
        </g>}
      </>}
    </svg>
    {step === 'cut' && <>
      <Picture item={dishes[dish].ingredients[0]}/>
      <svg viewBox="0 0 300 200">
        {Array.from({ length: count }, (_, i) =>
          <ellipse key={i} cx={90 + 21 * i} cy={122 - 9 * i} rx="10" ry="14" stroke="currentColor" strokeWidth="3"
            fill={dish === 'friedRice' ? '#ffa639' : dish === 'soup' || dish === 'berryMilk' ? '#ff7451' : '#fff3ad'}/>)}
      </svg>
      <svg viewBox="0 0 300 200" key={count} className="cook-knife" fill="#e6f6ff" stroke="currentColor" strokeWidth="4">
        <g transform={'translate(' + count * 16 + ' 0)'}>
          <path d="M75 26h94v40H96Q72 66 75 26Z"/>
          <rect x="165" y="22" width="70" height="23" rx="11" fill="#f58e75"/>
        </g>
      </svg>
    </>}
    {step === 'layer' && dishes[dish].ingredients.slice(0, count + 1).map(item =>
      <span className="cook-layer" key={item}><Picture item={item}/></span>)}
    {dish === 'bakedApple' && step === 'bake' && <Picture item="apple"/>}
    {step === 'bake' && dish === 'omelet' && <svg viewBox="0 0 300 200" key={count}>
      <ellipse cx="141" cy="92" rx="88" ry="33" fill="#ec8822" opacity={count * .32}/>
      {Array.from({length: count * 4}, (_, i) =>
        <circle key={i} cx={85 + (i * 49) % 117} cy={77 + (i * 13) % 32} r={4 + i % 4} fill="#fff2ac"/>)}
    </svg>}
  </span>
}
