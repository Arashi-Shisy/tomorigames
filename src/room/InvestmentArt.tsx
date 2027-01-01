import type { Treasure } from './investments'

export function InvestmentArt({id}:{id:Treasure|'vending'}) {
  const outline={stroke:'#61432e',strokeWidth:3,strokeLinejoin:'round' as const,strokeLinecap:'round' as const}
  return <svg viewBox="0 0 140 140" aria-hidden="true" className="investment-art">
    {id==='vending'?<g {...outline}>
      <rect x="32" y="11" width="76" height="121" rx="9" fill="#da8d79"/>
      <rect x="39" y="19" width="62" height="14" rx="4" fill="#fff3bd"/>
      <rect x="40" y="40" width="60" height="53" rx="5" fill="#fff9e6"/>
      {[0,1,2].map(i=><g key={i}><rect x={44+i*18} y="48" width="12" height="19" rx="3" fill={['#e8b84d','#a6c69a','#de9a82'][i]}/><path d={`M${47+i*18} 53h6`} strokeWidth="2"/><rect x={44+i*18} y="74" width="12" height="12" rx="2" fill="#f5df9e"/></g>)}
      <path d="M45 101h32v19H45z" fill="#74543b"/><rect x="85" y="102" width="12" height="5" rx="2" fill="#fff3bd"/>
      <path d="M42 132v5m56-5v5" strokeWidth="5"/>
    </g>:id==='jewel'?<g {...outline}><path d="M25 54 45 30h50l20 24-45 59z" fill="#83c6d4"/><path d="M25 54h90M45 30l12 24 13 59 13-59 12-24M57 54l13-24 13 24" fill="none"/><path d="M18 29v16m-8-8h16m97-15v18m-9-9h18" stroke="#b47d26"/></g>:id==='painting'?<g {...outline}><rect x="17" y="24" width="106" height="91" rx="4" fill="#b58957"/><rect x="27" y="34" width="86" height="71" fill="#f9ebcb"/><circle cx="88" cy="49" r="10" fill="#f5cf62"/><path d="m28 87 29-35 25 35 16-22 15 23v16H28z" fill="#a7c895"/></g>:<g {...outline}><path d="m20 40 25 25 25-38 25 38 25-25-12 66H32z" fill="#f7cd65"/><path d="M32 91h76v16H32z" fill="#e2a744"/><circle cx="70" cy="76" r="9" fill="#d78085"/><circle cx="20" cy="40" r="5" fill="#fff7dc"/><circle cx="70" cy="27" r="5" fill="#fff7dc"/><circle cx="120" cy="40" r="5" fill="#fff7dc"/></g>}
  </svg>
}
