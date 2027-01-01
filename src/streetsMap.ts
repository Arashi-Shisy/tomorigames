export const width = 5040
export const height = 820
const upper = [
  ['shoot','うちゅうセンター'], ['snow','ゆきやま'], ['kindergarten','ようちえん'],
  ['visit/purin','プリンの いえ'], ['pudding','プリンこうじょう'], ['room','おうち'],
  ['factory','おかしこうじょう'], ['visit/muffin','マフィンの いえ'],
  ['park','こうえん'], ['sorting','しわけセンター'], ['visit/zebra','シマウマの いえ'],
  ['built/picnic','ピクニックひろば'],['built/splash','みずあそびひろば'],['built/aquarium','すいぞくかん'],
]
const lower = [
  ['bedtime','おひるねのもり'], ['blocks','つみきひろば'], ['visit/elephant','ゾウの いえ'],
  ['bath','おふろやさん'], ['market','じぶんの おみせ'], ['shop','おみせ'],
  ['visit/koala','コアラの いえ'], ['doctor','びょういん'],
  ['dance','ダンスホール'], ['meal','しょくどう'], ['workshop','かぐこうじょう'],
]

// Share the gentle bends between the ground, the doorways and the walking paths.
export function street(x: number, row: number) {
  return 394 + 330 * row + 17 * Math.cos(x * Math.PI / 540 + row * Math.PI)
}
export const places = [upper,lower].flatMap((line,row) => line.map(([id,title],i) => {
  const x = 180 + i * 360 + (row ? (i % 2 ? -26 : 24) : 0)
  return { id, title, x, y: street(x,row) - 92, row }
}))

export function route(row: number, from: number, to: number) {
  const line = []
  for (let x = from; x < to; x += 30) line.push(x + ' ' + street(x,row).toFixed(1))
  return 'M' + line.join('L') + 'L' + to + ' ' + street(to,row).toFixed(1)
}
export const turns = [52, 720, 1440, 2160, 2880, 3600, 4320, width - 52]

export type Stop = { id:string, side:number }

export function doorstep(stop:Stop) {
  const place = places.find(p => p.id === stop.id)!
  return { x:place.x + 80 * stop.side, row:place.row }
}

// Follow the same two winding roads and connecting lanes as the painted map.
export function journey(from:Stop, to:Stop) {
  const a = doorstep(from)
  const b = doorstep(to)
  const points = [[a.x,street(a.x,a.row)]]
  function along(x:number, end:number, row:number) {
    const step = Math.sign(end-x)*24
    while (Math.abs(end-x)>24) {
      x += step
      points.push([x,street(x,row)])
    }
    points.push([end,street(end,row)])
  }
  if (a.row === b.row) along(a.x,b.x,a.row)
  else {
    const middle = (a.x+b.x)/2
    const x = turns.reduce((best,v) => Math.abs(v-middle)<Math.abs(best-middle) ? v : best)
    along(a.x,x,a.row)
    for (let i=1;i<=16;i++) {
      const t = a.row ? 1-i/16 : i/16
      const u = 1-t
      const start = street(x,0)
      points.push([x-165*u*u*t+195*u*t*t,start+384*u*u*t+606*u*t*t+(street(x,1)-start)*t*t*t])
    }
    along(x,b.x,b.row)
  }
  const distance = points.reduce((d,[x,y],i) => i ? d+Math.hypot(x-points[i-1][0],y-points[i-1][1]) : 0,0)
  return { path:'M'+points.map(([x,y]) => Math.round(x)+' '+Math.round(y)).join('L'), distance }
}
