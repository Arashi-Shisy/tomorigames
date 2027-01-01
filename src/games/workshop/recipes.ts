import { furniturePrices, type furniture } from '../../room/balance.ts'

export const materials = { W:'き', F:'ぬの', C:'わた', M:'てつ', B:'みず', D:'つち' }
export type Material = keyof typeof materials
export const recipes = {
  bench: '.... WWWW W..W W..W',
  cushion: '.... .FF. FCCF .FF.',
  sofa: '.... .FF. FCCF WWWW',
  chest: '.... WWWW WMMW WWWW',
  books: 'WWWW W..W WWWW W..W',
  bed: '.... WC.. WFFF W..W',
  tent: '.FF. FWWF F..F W..W',
  horse: '..WW .W.W FWW. W..W',
  slide: 'WW.. W.M. W..M W..W',
  castle: 'W..W WWWW WMMW W..W',
  waterSlide: 'BB.. WBB. W.BB WBBB',
  pool: '.... F..F FBBF FFFF',
  hideout: 'D..D DDDD DWWD D..D',
  tank: '.... MBBM .B.. W.CW',
  piano: 'WWWW WMMW MMMW W.B.',
} as const satisfies Partial<Record<keyof typeof furniture, string>>
export type Product = keyof typeof recipes
export const products = Object.keys(recipes) as Product[]
export const paints = {
  plain: ['そのまま', '#fff7d9'], red: ['あか','#ee6357'], yellow: ['きいろ','#ffc736'],
  green: ['みどり','#68c96d'], blue: ['あお','#47a5f6'], pink: ['ピンク','#f994bf'],
} as const
export type Paint = keyof typeof paints
export const empty = '.'.repeat(16)
export function pattern(item: Product) {
  return recipes[item].replaceAll(' ', '')
}
export function assemble(board: string) {
  return products.find(item => pattern(item) === board)
}
export function cost(item: Product) {
  return [...pattern(item)].reduce((sum,key) => sum + (key === '.' ? 0 : furniturePrices[key as Material]),0)
}
export function place(board: string, index: number, selected: Material | number | '.') {
  const cells = [...board]
  if (typeof selected === 'number') {
    const held = cells[selected]
    cells[selected] = cells[index]
    cells[index] = held
  } else cells[index] = selected
  return cells.join('')
}
