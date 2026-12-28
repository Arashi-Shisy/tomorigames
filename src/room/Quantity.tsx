export function Quantity({ value, max, change, busy }: {
  value:number, max:number, change:(value:number) => void, busy:boolean
}) {
  return <div className="shop-quantity">
    <button type="button" aria-label="ひとつ へらす" disabled={busy || value <= 1} onClick={() => change(value-1)}>−</button>
    <output aria-live="polite">{value}こ</output>
    <button type="button" aria-label="ひとつ ふやす" disabled={busy || value >= max} onClick={() => change(value+1)}>＋</button>
  </div>
}
