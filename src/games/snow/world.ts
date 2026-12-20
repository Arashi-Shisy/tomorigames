import { play } from '../../sound'
import { Terrain } from './terrain'

export const tools = [
  ['ゆきだるま', 'ゆきを さわってね'],
  ['ゆきだま', 'ゆきを まるめよう'],
  ['かまくら', 'ゆきを あつめよう'],
  ['おやま', 'ゆきを つもう'],
  ['おたから', 'きらきらを ほろう'],
] as const
export type Point = { x: number, y: number }
export type Piece = Point & { kind: number, size: number, born: number }
type Ball = Point & { radius: number }
type Flight = Ball & { target: Point, start: number, duration: number }
type Particle = Point & { vx: number, vy: number, r: number, start: number }
const distance = (a: Point,b: Point) => Math.hypot(a.x-b.x, a.y-b.y)
export const limit = (v: number, a: number, b: number) => Math.min(b, Math.max(a,v))

export class SnowWorld {
  terrain = new Terrain()
  mode = 0
  message: string = tools[0][1]
  pieces: Piece[] = []
  particles: Particle[] = []
  flights: Flight[] = []
  ball?: Ball
  treasure = {x: 640, y: 380, depth: 0}
  found = 0
  joy = -5000
  private lastNoise = -1000
  private building?: Piece
  private start?: Point
  private last?: Point
  private travel = 0
  private aiming = false
  private moving?: Piece

  constructor(examples = false) {
    if (examples) {
      this.pieces.push({kind:0,x:490,y:307,size:3,born:-5000},
        {kind:2,x:800,y:317,size:3,born:-5000})
    }
  }

  select(mode: number) {
    this.cancel()
    this.mode = mode
    this.ball = undefined
    this.message = tools[mode][1]
    play('press')
  }

  private burst(p: Point, n: number, now: number) {
    for (let i=0; i<n; i++) this.particles.push({
      ...p, vx: (Math.random()-.5)*370, vy: -60-Math.random()*205,
      r: 2+Math.random()*6, start:now,
    })
    if (this.particles.length > 180) this.particles.splice(0, this.particles.length - 180)
    if (now-this.lastNoise > 115) {
      play('snow')
      this.lastNoise = now
    }
  }

  celebrate(message: string, now: number) {
    this.message = message
    this.joy = now
    play('win')
  }

  private add(p: Point, kind: number, size: number, now: number) {
    const piece = {x:p.x, y:p.y, kind, size, born:now}
    this.pieces.push(piece)
    if (this.pieces.length > 60) this.pieces.shift()
    return piece
  }

  private build(p: Point, now: number, amount: number) {
    let piece = this.building
    if (!piece) {
      piece = this.pieces.find(a => a.kind === this.mode && a.size < 3 && distance(p,a) < 112)
      if (!piece) {
        const existing = this.pieces.find(a => a.kind===this.mode && distance(p,a)<86)
        if (existing) {
          this.moving = existing
          existing.born = now
          this.burst(p,15,now)
          this.celebrate('いっしょに あそぼう', now)
          return
        }
        piece = this.add(p,this.mode,0,now)
      }
      this.building = piece
    }
    if (piece.size >= 3) return
    this.terrain.stamp(p.x,p.y,48,-3)
    this.burst(p,7,now)
    if (this.travel > 10 && this.mode === 0) Object.assign(piece, {x:p.x,y:p.y})
    piece.size = Math.min(3, piece.size + amount)
    piece.born = now
    if (piece.size >= 3) {
      this.burst(piece,30,now)
      this.celebrate('できたね！',now)
    } else if (piece.size >= 2) {
      this.message = this.mode === 0 ? 'おかおを つけよう' : 'いりぐちを ほろう'
    } else this.message = 'もういちど さわってね'
  }

  private shovel(p: Point, now: number, tap: boolean) {
    const hill = this.mode === 3
    this.terrain.stamp(p.x,p.y,hill ? 78 : 53,hill ? (tap ? 11 : 4) : -9)
    this.burst(p, tap ? 16 : 5, now)
    if (hill) {
      const mound = this.pieces.find(a => a.kind === 3 && distance(p,a)<58)
      if (mound) {
        const before = mound.size
        mound.size = Math.min(4,mound.size + (tap ? 1 : .26))
        if (before < 3 && mound.size >= 3) this.celebrate('おおきな おやま！',now)
      } else this.add(p,3,1,now)
      return
    }
    const mound = this.pieces.find(a => a.kind === 3 && distance(p,a)<65)
    if (mound) {
      mound.size -= tap ? 1 : .4
      if (mound.size <= 0) this.pieces.splice(this.pieces.indexOf(mound),1)
    }
    // Every patch can hide something. The sparkles guarantee a quick discovery.
    const t = this.treasure
    if (distance(p,t) < 90) t.depth += tap ? 1 : .45
    else t.depth += tap ? .5 : .18
    if (t.depth < 2) {
      this.message = 'もっと ほろう'
      return
    }
    const item = this.found++ % 3
    this.add(p,5+item,1,now)
    this.burst(p,34,now)
    this.celebrate(['おほしさま！','ほうせき！','プリンだ！'][item],now)
    this.treasure = {x:p.x > 630 ? 370+Math.random()*145 : 710+Math.random()*160,
      y:240+Math.random()*148, depth:0}
  }

  down(p: Point, now: number) {
    this.start = this.last = p
    this.travel = 0
    if (this.mode === 1) {
      this.aiming = !!this.ball
      if (!this.ball) {
        this.ball = {...p,radius:31}
        this.terrain.stamp(p.x,p.y,52,-7)
        this.burst(p,14,now)
        this.message = 'なげたい とこを タッチ'
      }
    } else if (this.mode >= 3) this.shovel(p,now,true)
    else this.build(p, now, 1)
  }

  move(p: Point, now: number) {
    if (!this.last || !this.start || this.aiming) return
    const from = this.last
    const length = distance(from,p)
    const step = 13
    for (let d = step; d <= length; d += step) {
      const q = {x:from.x+(p.x-from.x)*d/length,y:from.y+(p.y-from.y)*d/length}
      this.travel += step
      this.last = q
      if (this.moving) {
        this.moving.x = q.x
        this.moving.y = q.y
        this.terrain.stamp(q.x,q.y,60,-2)
        this.burst(q,4,now)
      } else if (this.mode === 1 && this.ball) {
        this.ball.x = this.start.x+(q.x-this.start.x)*.36
        this.ball.y = this.start.y+(q.y-this.start.y)*.36
        this.ball.radius = Math.min(53,this.ball.radius+1.6)
        this.terrain.stamp(q.x,q.y,this.ball.radius,-3)
        this.burst(q,3,now)
      } else if (this.mode >= 3) this.shovel(q,now,false)
      else this.build(q,now,step/50)
    }
  }

  up(p: Point, now: number) {
    if (!this.start) return
    this.move(p,now)
    if (this.mode === 1 && this.ball && (this.aiming || this.travel >= 26)) {
      this.flights.push({...this.ball,target:p,start:now,duration:420+distance(p,this.ball)*.45})
      this.ball = undefined
      this.message = tools[1][1]
      play('throw')
    }
    this.cancel()
  }

  cancel() {
    this.start = this.last = this.building = this.moving = undefined
    this.aiming = false
  }

  assist(now: number) {
    const p = this.mode===4 ? this.treasure : {x:345, y:375}
    if (this.mode === 1) {
      this.ball = {x:120,y:287,radius:36}
      this.down({x:690,y:310},now)
      this.up({x:690,y:310},now)
    } else {
      this.down(p,now)
      this.up(p,now)
    }
  }

  tick(now: number, reduced: boolean) {
    this.flights = this.flights.filter(f => {
      if (!reduced && now-f.start < f.duration) return true
      this.burst(f.target,40,now)
      this.terrain.stamp(f.target.x,f.target.y,f.radius*1.6,-10)
      if (this.mode === 1 && !this.ball) this.celebrate('ぽふっ！',now)
      return false
    })
    this.particles = reduced ? [] : this.particles.filter(q => now-q.start < 650)
  }
}
