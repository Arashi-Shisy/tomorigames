import objects from '../../art/objects.webp'
import { SnowWorld, limit, type Point } from './world'

export const sheet = new Image()
sheet.src = objects
// Suppress low-alpha bleed between neighboring sprites, including at large scales.
let atlas: HTMLCanvasElement | undefined
function texture() {
  if (atlas) return atlas
  atlas = document.createElement('canvas')
  atlas.width = sheet.naturalWidth
  atlas.height = sheet.naturalHeight
  const ctx = atlas.getContext('2d')!
  ctx.drawImage(sheet,0,0)
  const pixels = ctx.getImageData(0,0,atlas.width,atlas.height)
  for (let i=3; i<pixels.data.length; i+=4) {
    pixels.data[i] = (pixels.data[i]-143)*2.5
  }
  ctx.putImageData(pixels,0,0)
  return atlas
}
export const frames = [
  [56, 8, 370, 433], [506, 86, 312, 304], [875, 65, 437, 335], [1335, 103, 414, 279],
  [36, 487, 379, 351], [480, 479, 365, 339], [927, 474, 345, 335], [1334, 527, 405, 280],
]
const turn = Math.PI*2

export function drawField(canvas: HTMLCanvasElement, world: SnowWorld, now: number, reduced: boolean, cursor?: Point) {
  const ctx = canvas.getContext('2d')!
  const w = canvas.width, h = canvas.height
  const sx = w/1000, sy = h/600, u = Math.min(sx,sy)
  const X = (p: Point) => p.x*sx, Y = (p: Point) => p.y*sy
  ctx.clearRect(0,0,w,h)
  world.terrain.render(ctx,w,h)

  function oval(x: number,y: number,rx: number,ry: number,color: string) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(x,y,rx,ry,0,0,turn)
    ctx.fill()
  }
  function sprite(id: number,x: number,y: number,width: number) {
    if (!sheet.naturalWidth) return
    const [a,b,c,d] = frames[id]
    const height = width*d/c
    ctx.drawImage(texture(),a,b,c,d,x-width/2,y-height/2,width,height)
  }
  function shadow(x:number,y:number,r:number) {
    const shade = ctx.createRadialGradient(0,0,0,0,0,1)
    shade.addColorStop(0,'#5486cd88')
    shade.addColorStop(1,'#639de100')
    ctx.save()
    ctx.translate(x+r*.07,y)
    ctx.scale(r*1.15,r*.26)
    ctx.fillStyle = shade
    ctx.fillRect(-1,-1,2,2)
    ctx.restore()
  }
  function glint(x: number,y: number,r: number) {
    ctx.beginPath()
    ctx.moveTo(x,y-r)
    for (let i=0; i<4; i++) {
      const angle = i*Math.PI/2
      ctx.quadraticCurveTo(x,y,x+r*Math.cos(angle),y+r*Math.sin(angle))
    }
    ctx.strokeStyle = '#ffac12'
    ctx.lineWidth = 3*u
    ctx.fillStyle = '#fff68a'
    ctx.fill()
    ctx.stroke()
  }

  for (const a of [...world.pieces].sort((a,b)=>a.y-b.y)) {
    const age = now-a.born
    const x = X(a), y = Y(a)
    const unit = u*(.8+a.y/1400)
    const pop = reduced || age>380 ? 1 : 1+.09*Math.sin(age/380*Math.PI)
    const size = a.size
    const base = y + 33*unit
    if (size<3 && a.kind===0) {
      const r = unit*(29+Math.min(size,2)*8)
      shadow(x,base,r)
      sprite(1,x,base-r*.9,2*r)
      if (size>=2) sprite(1,x,base-r*2.25,r*1.36)
    } else if (a.kind===0 || (a.kind===2 && size>=3)) {
      const width = (a.kind===0 ? 167 : 210)*unit*pop
      const height = width*frames[a.kind][3]/frames[a.kind][2]
      shadow(x,y+height*.42,width*.54)
      sprite(a.kind,x,y,width)
    } else if (a.kind===2 || a.kind===3) {
      const width = unit*(78+size*38)*pop
      shadow(x,base-4*unit,width*.5)
      sprite(3,x,base-width*.30,width)
    } else {
      const lift = reduced ? 0 : Math.sin(limit(age/550,0,1)*Math.PI)*45*unit
      shadow(x,base,43*unit)
      sprite(a.kind,x,y-lift,86*unit*pop)
    }
    if ((a.kind===0 || a.kind===2) && size < 3 && a.kind===world.mode) {
      glint(x+40*unit,y-59*unit,12*unit)
    }
  }

  if (world.mode===4) {
    const t = world.treasure
    const r = u*(reduced ? 18 : 17+3*Math.sin(now/230))
    glint(X(t),Y(t),r*1.4)
    glint(X(t)+32*u,Y(t)-25*u,r*.66)
    glint(X(t)-28*u,Y(t)+17*u,r*.52)
  }
  if (world.ball) {
    const b = world.ball, r = b.radius*u
    shadow(X(b),Y(b)+r,r)
    sprite(1,X(b),Y(b),r*2)
  }
  for (const f of world.flights) {
    const t = limit((now-f.start)/f.duration,0,1)
    const x = X(f)+(X(f.target)-X(f))*t, y = Y(f)+(Y(f.target)-Y(f))*t
    const rise = 4*t*(1-t)*Math.min(165*u,y*.68)
    const r = u*f.radius*(1-t*.26)
    shadow(x,y+r,r*(1-t*(1-t)*2))
    sprite(1,x,y-rise,r*2)
  }
  for (const q of world.particles) {
    const t = (now-q.start)*.001
    const dy = q.vy*t+425*t*t
    if (dy>18) continue
    const r = q.r*u*(1-t/.65)
    const x = X(q)+q.vx*t*u,y = Y(q)+dy*u
    oval(x,y+r*.24,r*1.1,r*1.1,'#8fbdea')
    oval(x,y,r,r,'#fff')
  }
  if (cursor) {
    ctx.strokeStyle = '#1e5cae'
    ctx.lineWidth = 4*u
    ctx.beginPath()
    ctx.arc(X(cursor),Y(cursor),28*u,0,turn)
    ctx.stroke()
  }
}
