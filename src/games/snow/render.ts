import objects from '../../art/objects.webp'
import { frames, structureShape } from './structures'
import { SnowWorld, limit, targets, treasureFade, treasureLife, type Point } from './world'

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

  for (const target of targets) {
    const x = X(target), y = Y(target)
    const elapsed = world.hit?.target === target ? now - world.hit.time : Infinity
    shadow(x,y+51*u,43*u)
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(u,u)
    ctx.fillStyle = '#754223'
    ctx.fillRect(-7,20,14,32)
    ctx.fillStyle = '#e39b51'
    ctx.fillRect(-4,20,7,31)
    oval(0,52,25,6,'#afd5f0')
    oval(0,50,25,6,'#fff')
    if (!reduced && elapsed < 550) ctx.scale(1,1-.28*Math.sin(elapsed/550*Math.PI*2))
    oval(0,2,40,40,'#74391e')
    oval(0,0,37,37,'#fff9e9')
    oval(0,0,33,33,target.color)
    oval(0,0,24,24,'#fff9e9')
    oval(0,0,15,15,elapsed < 1100 ? '#ffb619' : target.color)
    oval(-4,-34,20,6,'#fff')
    oval(12,-33,10,5,'#fff')
    ctx.restore()
    if (elapsed < 1100) {
      glint(x,y,19*u)
      glint(x-42*u,y-30*u,11*u)
      glint(x+41*u,y-39*u,15*u)
    }
  }

  for (const a of [...world.pieces].sort((a,b)=>a.y-b.y)) {
    const age = now-a.born
    const x = X(a), y = Y(a)
    const unit = u*(.8+a.y/1400)
    const pop = reduced || age>380 ? 1 : 1+.09*Math.sin(age/380*Math.PI)
    if (a.kind === 'ball') {
      const r = a.size*u
      shadow(x,y+r*.92,r)
      sprite(1,x,y,r*2*pop)
      if (world.selected === a) glint(x+r*.65,y-r*.78,13*unit)
    } else if (a.kind === 'snowman' || a.kind === 'cave' || a.kind === 'hill') {
      const shape = structureShape(a)
      if (!shape) continue
      const scale = u * pop
      shadow(x,y+shape.base*scale,shape.width*scale*.51)
      sprite(shape.id,x,y+shape.center*scale,shape.width*scale)
    } else {
      const lift = reduced ? 0 : Math.sin(limit(age/550,0,1)*Math.PI)*45*unit
      ctx.save()
      if (!reduced) ctx.globalAlpha = limit((treasureLife-age)/treasureFade,0,1)
      shadow(x,y+33*unit,43*unit)
      sprite(a.kind === 'star' ? 5 : a.kind === 'gem' ? 6 : 7,x,y-lift,80*unit*pop)
      ctx.restore()
    }
  }

  const s = world.stroke
  if (s && !s.moving && s.length > 30 && !s.dug) {
    const width = u * Math.min(84,Math.sqrt(s.snow)*1.5)
    sprite(3,X(s.last),Y(s.last)-width*.23,width)
  }
  const t = world.treasure
  const r = u*(world.mode ? 17 : 11)
  glint(X(t),Y(t),r*1.4)
  glint(X(t)+25*u,Y(t)-20*u,r*.66)
  glint(X(t)-21*u,Y(t)+14*u,r*.52)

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
    if (q.chunk) {
      const r = q.r*u*limit((.65-t)/.32,0,1)
      const x = X(q)+q.vx*t*u
      shadow(x,Y(q)+20*u,r)
      sprite(1,x,Y(q)+Math.min(dy,20)*u-r,r*2)
      continue
    }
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
