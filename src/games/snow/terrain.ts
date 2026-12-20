// One cell spans 3.125 world units. Only the changed part of the snow is simulated.
const width = 320, height = 192
const scale = width / 1000
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

export class Terrain {
  private depth = new Float32Array(width * height)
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
        this.depth[index] = clamp(this.depth[index] + amount*shape, -12, 32)
      }
    }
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
          const slope = (z[i+1]-z[i-1])*.56 + (z[i+width]-z[i-width])*.72
          const light = slope + z[i]*.085
          const p = i*4
          pixels.data[p] = light < 0 ? 65 : 255
          pixels.data[p+1] = light < 0 ? 137 : 255
          pixels.data[p+2] = light < 0 ? 223 : 255
          pixels.data[p+3] = Math.min(190, Math.abs(light)*70)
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
