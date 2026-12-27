import { trick } from '../../tricks'
import { remember, reward } from '../../room/store'
import { play } from '../../sound'
import { Terrain } from './terrain'
import { hillSize, structureShape } from './structures'

export const tools = [
  ['てぶくろ', 'ゆきに かいてみよう'],
  ['スコップ', 'おやまを ほってみよう'],
] as const
export type Point = { x: number, y: number }
type Kind = 'ball' | 'snowman' | 'cave' | 'hill' | 'star' | 'gem' | 'pudding'
export type Piece = Point & { kind: Kind, size: number, born: number }
export const treasureLife = 6000
export const treasureFade = 600
const isTreasure = (p: Piece) => p.kind === 'star' || p.kind === 'gem' || p.kind === 'pudding'
export const targets = [
  { x: 380, y: 166, color: '#ec5044', praise: 'すごい！' },
  { x: 600, y: 153, color: '#159788', praise: 'じょうず！' },
  { x: 820, y: 166, color: '#8870d5', praise: 'やったね！' },
]
type Target = typeof targets[number]
type Flight = Point & { radius: number, target: Point, hit?: Target, start: number, duration: number }
type Particle = Point & { vx: number, vy: number, r: number, start: number, chunk?: boolean }
type Stroke = {
  start: Point, last: Point, length: number, snow: number, moving?: Piece,
  carrying?: { piece: Piece, offset: Point },
  target?: Piece, rolled: boolean, dug: boolean, revealed: boolean, reach: number
}
type Snapshot = {
  depth: Float32Array, pieces: Piece[], treasure: Point & { depth: number }, found: number
}
const distance = (a: Point,b: Point) => Math.hypot(a.x-b.x, a.y-b.y)
export const limit = (v: number, a: number, b: number) => Math.min(b, Math.max(a,v))

export class SnowWorld {
  terrain = new Terrain()
  fieldAspect = 1
  mode = 0
  message: string = tools[0][1]
  pieces: Piece[] = []
  particles: Particle[] = []
  flights: Flight[] = []
  treasure = {x: 787, y: 327, depth: 0}
  found = 0
  joy = -5000
  hit?: { target: Target, time: number }
  selected?: Piece
  stroke?: Stroke
  history: Snapshot[] = []
  private lastNoise = -1000

  select(mode: number) {
    this.cancel()
    this.selected = undefined
    this.mode = mode
    this.message = tools[mode][1]
    play('press')
  }

  undo() {
    const prev = this.history.pop()
    if (!prev) return
    this.cancel()
    this.terrain.restore(prev.depth)
    this.pieces = prev.pieces
    this.treasure = prev.treasure
    this.found = prev.found
    this.particles = []
    this.flights = []
    this.selected = undefined
    this.joy = -5000
    this.hit = undefined
    this.message = tools[this.mode][1]
    play('press')
  }

  private burst(p: Point, n: number, now: number) {
    for (let i=0; i<n; i++) this.particles.push({
      x:p.x, y:p.y, vx: (Math.random()-.5)*310, vy: -40-Math.random()*170,
      r: 1+Math.random()*5, start:now,
    })
    if (this.particles.length > 150) this.particles.splice(0, this.particles.length - 150)
    if (now-this.lastNoise > 160) {
      play('snow')
      this.lastNoise = now
    }
  }

  private celebrate(message: string, now: number, event: 'snow' | 'snowBuild' = 'snow') {
    this.message = message
    this.joy = now
    reward(event)
    play('win')
  }

  private add(p: Point, kind: Kind, size: number, now: number) {
    const piece = {x:p.x, y:p.y, kind, size, born:now}
    this.pieces.push(piece)
    return piece
  }

  private near(p: Point, kind: Kind, radius: number, except?: Piece) {
    let closest: Piece | undefined
    for (const piece of this.pieces) {
      if (piece.kind !== kind || piece === except) continue
      const d = distance(piece,p)
      if (d < radius) {
        closest = piece
        radius = d
      }
    }
    return closest
  }

  private structureAt(p: Point) {
    let front: Piece | undefined
    for (const piece of this.pieces) {
      const shape = structureShape(piece)
      if (!shape || (front && front.y > piece.y)) continue
      const dx = (p.x - piece.x) * Math.max(1, this.fieldAspect)
      const dy = (p.y - piece.y) * Math.max(1, 1 / this.fieldAspect) - shape.center
      if (Math.hypot(dx / (shape.width / 2 + 10), dy / (shape.height / 2 + 10)) <= 1)
        front = piece
    }
    return front
  }

  private crumble(piece: Piece, now: number) {
    this.pieces.splice(this.pieces.indexOf(piece), 1)
    if (this.stroke?.carrying?.piece === piece) this.cancel()
    for (let i = 0; i < 12; i++) {
      this.particles.push({
        x: piece.x, y: piece.y, start: now, chunk: true,
        vx: (i % 2 ? 1 : -1) * (45 + Math.random() * 145),
        vy: -60 - Math.random() * 170, r: 9 + Math.random() * 12,
      })
    }
    // Leave loose powder that can be gathered again.
    this.terrain.stamp(piece.x - 32, piece.y + 12, 45, 9)
    this.terrain.stamp(piece.x + 29, piece.y + 6, 38, 12)
    this.message = 'ばさーっ！'
  }

  private dig(p: Point, now: number) {
    const s = this.stroke!
    if (this.mode && !s.dug) {
      const hill = this.near(p, 'hill', 70)
      if (hill && hill.size >= hillSize) {
        s.dug = true
        hill.kind = 'cave'
        hill.born = now
        this.burst(hill,24,now)
        this.celebrate('かまくら できた！',now,'snowBuild')
      }
    }
    if (s.revealed || distance(this.treasure,p) > 47) return
    this.treasure.depth += this.mode ? 2 : s.length ? .35 : 1
    if (this.treasure.depth < 2) {
      this.message = 'ここに なにか あるよ'
      return
    }
    s.revealed = true
    const i = this.found++ % 3
    this.add(this.treasure, (['star','gem','pudding'] as const)[i], 1, now)
    this.burst(this.treasure,30,now)
    this.celebrate(['おほしさま！','ほうせき！','プリンだ！'][i],now)
    this.treasure = {x:p.x > 600 ? 320+Math.random()*160 : 670+Math.random()*180,
      y:210+Math.random()*240, depth:0}
  }

  down(p: Point, now: number) {
    this.history.push({ depth: this.terrain.snapshot(), pieces: this.pieces.map(a=>({...a})),
      treasure: {...this.treasure}, found: this.found })
    if (this.history.length > 12) this.history.shift()
    const ball = this.mode ? undefined : this.near(p,'ball',58)
    const built = this.mode || ball || this.selected ? undefined :
      this.near(p,'snowman',68) ?? this.near(p,'cave',62)
    this.stroke = { start:p, last:p, length:0, snow:0, reach:0, moving:ball, target:this.selected,
      rolled:false, dug:false, revealed:false }
    this.selected = undefined
    if (built) {
      this.stroke.carrying = {piece:built, offset:{x:built.x-p.x,y:built.y-p.y}}
      return
    }
    if (ball || this.stroke.target) return
    this.dig(p,now)
    this.terrain.stamp(p.x,p.y,this.mode ? 44 : 26,this.mode ? -12 : -7)
    this.burst(p,5,now)
  }

  move(p: Point, now: number) {
    const s = this.stroke
    if (!s) return
    if (s.carrying) {
      const {piece,offset} = s.carrying
      piece.x = limit(p.x+offset.x,80,920)
      piece.y = limit(p.y+offset.y,196,525)
      return
    }
    const span = distance(s.last,p)
    const step = 6
    if (span < step) return
    const dx = (p.x-s.last.x)/span, dy = (p.y-s.last.y)/span
    // Fixed arc-length samples keep slow and fast strokes equally dense.
    for (let d=step; d<=span; d+=step) {
      const q = { x:s.last.x+dx*step, y:s.last.y+dy*step }
      s.last = q
      s.length += step
      const travel = distance(q,s.start)
      s.reach = Math.max(travel,s.reach)
      s.snow += this.terrain.sweep(q.x,q.y,dx,dy,!!this.mode)
      if (s.length % 24 === 0) this.burst(q,2,now)
      this.dig(q,now)
      // Let short lines stay lines. Rubbing in place packs a ball sooner
      // than a long straight roll across the field.
      const rolling = s.length >= 540 && travel > s.length * .89
      const rubbing = s.length >= 228 && s.reach < 185 && travel < 118
      if (!this.mode && !s.moving && s.snow > 850 && (rolling || rubbing)) {
        s.moving = this.add(q,'ball',30,now)
        s.rolled = true
        this.message = 'ゆきだまを かさねよう'
        this.burst(q,12,now)
      }
      if (s.moving) {
        s.moving.x = q.x
        s.moving.y = q.y
        if (s.moving.size < 53 && s.moving.size + .16 >= 53) trick('snowball')
        s.moving.size = Math.min(53,s.moving.size+.16)
      }
    }
  }

  private stack(top: Piece, bottom: Piece, now: number) {
    this.pieces = this.pieces.filter(a=>a!==top)
    bottom.kind = 'snowman'
    bottom.size = Math.max(top.size,bottom.size)
    bottom.born = now
    bottom.y = limit(bottom.y-34,196,525)
    bottom.x = limit(bottom.x,80,920)
    this.burst(bottom,36,now)
    void remember({ kind: 'snow', size: bottom.size })
    this.celebrate('ゆきだるま できた！',now,'snowBuild')
  }

  private deposit(p: Point, snow: number, now: number) {
    const amount = limit(snow / 1700, .18, 1.35)
    const hill = this.near(p,'hill',60)
    if (hill) {
      this.terrain.stamp(p.x,p.y,36+amount*18,amount*9)
        const wasSmall = hill.size < hillSize
        hill.size = Math.min(4, hill.size+amount)
      hill.born = now
        if (wasSmall && hill.size >= hillSize) this.celebrate('おやまを ほってみよう',now)
    } else {
      // A single stroke should leave a legible line all the way to its tip.
      this.terrain.stamp(p.x,p.y,30,amount*1.4)
      this.add(p,'hill',amount,now)
      this.message = this.mode ? 'ここに あつめよう' : 'こすると ゆきだまだよ'
    }
  }

  up(p: Point, now: number) {
    this.move(p,now)
    const s = this.stroke
    if (!s) return
    const tap = s.length < 18
    if (s.carrying) {
      s.carrying.piece.born = now
      this.burst(s.carrying.piece,10,now)
    } else if (s.target && tap && s.target !== s.moving) {
      if (s.moving) this.stack(s.target,s.moving,now)
      else {
        const ball = s.target
        this.pieces = this.pieces.filter(a=>a!==ball)
        const hit = this.structureAt(p) ? undefined : targets.find(t => distance(t,p) <= 58)
        const target = hit ?? p
        this.flights.push({...ball,radius:ball.size,target,hit,start:now,duration:350+distance(target,ball)*.5})
        play('throw')
      }
    } else if (s.moving) {
      const other = this.near(p,'ball',83,s.moving)
      if (other && !tap) this.stack(s.moving,other,now)
      else if (tap) {
        this.selected = s.moving
        this.message = 'どこに なげる？'
      } else if (!s.rolled) this.message = 'たまを おすと なげるよ'
    } else if (!s.dug && !s.revealed && s.length >= 54 && s.snow > 220 && distance(s.start,p) > 32) {
      this.deposit(p,s.snow,now)
    }
    this.cancel()
  }

  cancel() { this.stroke = undefined }

  assist(now: number) {
    if (this.mode) {
      const p = this.pieces.find(a=>a.kind==='hill' && a.size >= hillSize) ?? this.treasure
      this.down(p,now)
      this.up(p,now)
    } else {
      const x = 310 + Math.random()*160
      this.down({x,y:300},now)
      this.move({x:x+140,y:335},now)
      this.move({x,y:350},now)
      this.up({x,y:350},now)
    }
  }

  tick(now: number, reduced: boolean) {
    // Let the canvas sleep until the first treasure starts fading.
    let nextFade = Infinity
    for (let i = this.pieces.length - 1; i >= 0; i--) {
      const piece = this.pieces[i]
      if (!isTreasure(piece)) continue
      const remaining = piece.born + treasureLife - now
      if (remaining <= 0) {
        this.pieces.splice(i, 1)
        if (this.joy === piece.born && !this.selected && !this.stroke) this.message = tools[this.mode][1]
      } else nextFade = Math.min(nextFade, remaining - (reduced ? 0 : treasureFade))
    }
    this.flights = this.flights.filter(f => {
      if (!reduced && now-f.start < f.duration) return true
      this.burst(f.target,40,now)
      const piece = f.hit ? undefined : this.structureAt(f.target)
      const ground = piece ?? f.target
      this.terrain.stamp(ground.x,ground.y,f.radius*1.6,-10)
      if (f.hit) {
        this.hit = { target: f.hit, time: now }
        this.celebrate(f.hit.praise,now)
      } else if (piece) this.crumble(piece, now)
      else this.message = 'ぽふっ！'
      return false
    })
    this.particles = reduced ? [] : this.particles.filter(q => now-q.start < 650)
    return nextFade
  }
}
