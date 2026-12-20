// Simulate the changed area only. Two world units span one cell.
const width = 500, height = 300
const scale = width / 1000
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

export class Terrain {
  private depth = new Float32Array(width * height)
  private grain = Float32Array.from({length: width * height}, () => Math.random() - .5)
  private surface = document.createElement('canvas')
  private ctx = this.surface.getContext('2d')!
  private pixels = this.ctx.createImageData(width, height)
  private left = width
  private right = 0
  private top = height
  private bottom = 0
  private steps = 0

  constructor() {
    this.surface.width = width
    this.surface.height = height
  }

  snapshot() { return this.depth.slice() }

  restore(depth: Float32Array) {
    this.depth.set(depth)
    this.left = this.top = 1
    this.right = width - 2
    this.bottom = height - 2
    this.steps = 1
  }

  // Sweep a fingertip along a unit vector. Push powder out of the groove
  // onto its two banks, retaining a fraction in front of the moving hand.
  sweep(x: number, y: number, dx: number, dy: number, shovel: boolean) {
    const cx = x * scale, cy = y * scale
    const r = shovel ? 11 : 6.6
    const floor = shovel ? -16 : -10
    let carried = 0
    for (let j = Math.floor(cy - r); j <= cy + r; j++) {
      if (j < 2 || j >= height - 2) continue
      for (let i = Math.floor(cx - r); i <= cx + r; i++) {
        if (i < 2 || i >= width - 2) continue
        const along = (i - cx) * dx + (j - cy) * dy
        const across = (j - cy) * dx - (i - cx) * dy
        const weight = 1 - (along * along + across * across) / (r * r)
        if (weight <= 0) continue
        const index = j * width + i
        const snow = Math.max(0, Math.min(this.depth[index] - floor, weight * (shovel ? 5 : 3.6)))
        this.depth[index] -= snow
        const side = (across < 0 ? -1 : 1) * (r + Math.abs(across) * .7 + this.grain[index]*2)
        const row = clamp(Math.round(cy + along * dy + side * dx), 2, height - 3)
        const col = clamp(Math.round(cx + along * dx - side * dy), 2, width - 3)
        const bank = row * width + col
        const displaced = Math.min(32 - this.depth[bank], snow * (shovel ? .3 : .6))
        this.depth[bank] += displaced
        carried += snow - displaced
      }
    }
    this.dirty(Math.floor(cx) - 16, Math.floor(cy) - 16, Math.ceil(cx) + 16, Math.ceil(cy) + 16)
    return carried * .58
  }

  stamp(x: number, y: number, radius: number, amount: number) {
    const cx = x * scale, cy = y * scale, r = radius * scale
    const x0 = Math.max(2, Math.floor(cx-r)), x1 = Math.min(width-2, Math.ceil(cx+r))
    const y0 = Math.max(2, Math.floor(cy-r)), y1 = Math.min(height-2, Math.ceil(cy+r))
    for (let j = y0; j < y1; j++) {
      for (let i = x0; i < x1; i++) {
        const d = ((i-cx)**2 + ((j-cy)*1.4)**2) / (r*r)
        if (d >= 1) continue
        const index = j*width+i
        // Pressing a hollow displaces some powder into a raised rim.
        const shape = amount < 0 ? (1-d)**2 * (1-2.7*d) : (1-d)**2
        this.depth[index] = clamp(this.depth[index] + amount*shape, -16, 32)
      }
    }
    this.dirty(x0, y0, x1, y1)
  }

  private dirty(x0: number, y0: number, x1: number, y1: number) {
    this.left = Math.max(1, Math.min(this.left, x0-12))
    this.top = Math.max(1, Math.min(this.top, y0-12))
    this.right = Math.min(width-2, Math.max(this.right, x1+12))
    this.bottom = Math.min(height-2, Math.max(this.bottom, y1+12))
    this.steps = 18
  }

  private slide(a: number, b: number) {
    const d = this.depth[a]-this.depth[b]
    if (Math.abs(d) <= 1.08) return
    const flow = (d-Math.sign(d)*1.08)*0.22
    this.depth[a] -= flow
    this.depth[b] += flow
  }

  get settling() { return this.steps > 0 }

  render(ctx: CanvasRenderingContext2D, w: number, h: number) {
    if (this.steps) {
      const {left, right, top, bottom, depth: z, pixels} = this
      for (let y = top; y < bottom; y++) {
        for (let x = left; x < right; x++) {
          const i = y*width+x
          this.slide(i, i+1)
          this.slide(i, i+width)
          const slope = (z[i+1]-z[i-1])*.34 + (z[i+width]-z[i-width])*.42
          // Keep a blue occlusion shadow in the trough even on its sunlit wall.
          const light = slope + Math.min(0,z[i])*.31 + Math.max(0,z[i])*.075
          const p = i*4
          pixels.data[p] = light < 0 ? 54 : 255
          pixels.data[p+1] = light < 0 ? 120 : 255
          pixels.data[p+2] = light < 0 ? 204 : 255
          pixels.data[p+3] = Math.min(164, Math.abs(light)*60) * (1+this.grain[i]*.42)
        }
      }
      this.ctx.putImageData(pixels, 0, 0, left, top, right-left, bottom-top)
      if (!--this.steps) {
        this.left = width
        this.top = height
        this.right = this.bottom = 0
      }
    }
    ctx.drawImage(this.surface, 0, 0, w, h)
  }
}
