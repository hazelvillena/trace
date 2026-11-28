import { colour, type EyeShape, type Form, type Shape } from './form.ts'

/**
 * Rascal's body as a soft field: shapes melt into each other (smooth union of signed distances),
 * the edge fades instead of ending, and colour flows from a mint core to lilac edges with a
 * jelly highlight. Pure math, so the browser and the firmware asset script render the same pixels.
 */

export type Frame = {
  size: number
  /** Straight (not premultiplied) RGBA, 0..255. */
  rgba: Uint8ClampedArray
  /** Where the eyes sit in this frame, in pixels from the frame's centre (the left eye mirrors dx). */
  eyes: { dx: number; dy: number }
}

/** One eye as its own image, so it can blink, squint and change shape. */
export type Sprite = { size: number; rgba: Uint8ClampedArray }

type Rgb = [number, number, number]

const hex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Rgb
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** Polynomial smooth minimum: two shapes flow into one within `k`. */
function smin(a: number, b: number, k: number): number {
  const h = clamp01(0.5 + (0.5 * (b - a)) / k)
  return b + (a - b) * h - k * h * (1 - h)
}

function ellipse(px: number, py: number, s: Shape, angle: number): number {
  const c = Math.cos(-angle)
  const n = Math.sin(-angle)
  const x = (px - s.x) * c - (py - s.y) * n
  const y = (px - s.x) * n + (py - s.y) * c
  return (Math.hypot(x / s.rx, y / s.ry) - 1) * Math.min(s.rx, s.ry)
}

/** Phase 0..1 through one breath: squash and arm sway for that moment. */
export function pose(form: Form, phase: number) {
  const wave = Math.sin(phase * Math.PI * 2)
  return { squash: wave * form.breath.squash, sway: wave * form.breath.sway }
}

export function renderFrame(form: Form, phase: number): Frame {
  const { size } = form
  const { squash, sway } = pose(form, phase)
  const [core, mid, edge, light] = [form.palette.core, form.palette.mid, form.palette.edge, form.palette.highlight].map(hex) as [Rgb, Rgb, Rgb, Rgb]
  // Feet stay on the ground: squash around the bottom of the body.
  const ground = 0.72
  const sx = 1 + squash * 0.6
  const sy = 1 - squash
  // The body spans -1..1 inside a margin that leaves room for the glow.
  const scale = 1 / (1 - form.glow.reach)
  const rgba = new Uint8ClampedArray(size * size * 4)

  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const ux = ((i + 0.5) / size) * 2 - 1
      const uy = ((j + 0.5) / size) * 2 - 1
      const px = (ux * scale) / sx
      const py = (uy * scale - ground) / sy + ground

      let d = Infinity
      for (const s of form.shapes) d = smin(d === Infinity ? 1e3 : d, ellipse(px, py, s, (s.angle ?? 0) + (s.sway ?? 0) * sway), form.blend)

      const body = 1 - smoothstep(-form.softness, form.softness, d)
      const halo = form.glow.opacity * Math.exp(-Math.max(d, 0) / (form.glow.reach * 0.45))
      const alpha = Math.max(body, d > 0 ? halo * (1 - body) + body : body)
      if (alpha < 0.004) continue

      const r = Math.hypot(px - form.coreCenter.x, py - form.coreCenter.y)
      let color = r < 0.45 ? mix(core, mid, smoothstep(0, 0.45, r)) : mix(mid, edge, smoothstep(0.45, 0.95, r))
      const hl = form.highlight.strength * (1 - smoothstep(0, form.highlight.radius, Math.hypot(px - form.highlight.x, py - form.highlight.y)))
      const rim = form.rim.strength * smoothstep(-form.rim.width, 0, d) * (d < 0 ? 1 : 0)
      color = mix(color, light, clamp01(hl + rim))
      if (d > 0) color = mix(color, edge, 0.6)

      const o = (j * size + i) * 4
      rgba[o] = color[0] * 255
      rgba[o + 1] = color[1] * 255
      rgba[o + 2] = color[2] * 255
      rgba[o + 3] = alpha * 255
    }
  }

  const half = size / 2
  const place = (x: number, y: number) => ({ dx: ((x * sx) / scale) * half, dy: (((y - ground) * sy + ground) / scale) * half })
  return { size, rgba, eyes: place(form.eyes.x, form.eyes.y) }
}

/** Signed distance (in eye radii) to an eye's shape: an upright oval, a closed line, or arcs. */
function eyeDistance(shape: EyeShape, x: number, y: number): number {
  switch (shape) {
    case 'open':
      return (Math.hypot(x / 0.62, y / 0.85) - 1) * 0.62
    case 'closed':
      return Math.hypot(Math.max(Math.abs(x) - 0.5, 0), y) - 0.13
    case 'happy': // ^
    case 'sad': {
      // A short arc: the top of a ring for happy, the bottom for sad, with round ends.
      const up = shape === 'happy'
      const cy = up ? 0.55 : -0.75
      const ring = Math.abs(Math.hypot(x, y - cy) - 0.75) - 0.13
      const inside = up ? y < cy - 0.15 : y > cy + 0.15
      return inside ? ring : Math.hypot(Math.max(Math.abs(x) - 0.55, 0), y - (up ? cy - 0.15 : cy + 0.15)) + Math.max(ring, 0)
    }
  }
}

/** An eye sprite in the body's pixel scale: crisp core, thin dark rim, small glow. */
export function renderEye(form: Form, shape: EyeShape): Sprite {
  const e = form.eyes
  const scale = 1 / (1 - form.glow.reach)
  const r = (e.radius / scale) * (form.size / 2)
  const size = Math.ceil(r * 3.2) | 1
  const [core, glow, rim] = [e.core, e.glow, e.rim].map((c) => hex(colour(form, c))) as [Rgb, Rgb, Rgb]
  const edge = 1.2 / r // about a pixel of anti-aliasing
  const rimWidth = 0.14
  const rgba = new Uint8ClampedArray(size * size * 4)
  const c = size / 2
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const d = eyeDistance(shape, (i + 0.5 - c) / r, (j + 0.5 - c) / r)
      const inCore = 1 - smoothstep(-edge, edge, d)
      const inRim = 1 - smoothstep(rimWidth - edge, rimWidth + edge, d)
      const halo = e.glowAmount * Math.exp(-((Math.max(d - rimWidth, 0) / 0.35) ** 2))
      let color: Rgb
      let alpha: number
      if (inCore > 0.001) {
        color = mix(rim, mix(core, glow, smoothstep(-0.5, 0, d) * 0.5), inCore)
        alpha = Math.max(inRim, inCore)
      } else if (inRim > 0.001) {
        color = rim
        alpha = Math.max(inRim * 0.85, halo)
      } else {
        color = glow
        alpha = halo
      }
      const o = (j * size + i) * 4
      rgba[o] = color[0] * 255
      rgba[o + 1] = color[1] * 255
      rgba[o + 2] = color[2] * 255
      rgba[o + 3] = alpha < 0.01 ? 0 : alpha * 255
    }
  }
  return { size, rgba }
}

export const EYE_SHAPES: EyeShape[] = ['open', 'closed', 'happy', 'sad']

/** Every eye shape Rascal uses. */
export function eyeSprites(form: Form): Record<EyeShape, Sprite> {
  return Object.fromEntries(EYE_SHAPES.map((shape) => [shape, renderEye(form, shape)])) as Record<EyeShape, Sprite>
}

/** One breath as frames, from phase 0 to just under 1; the board loops them. */
export function breathFrames(form: Form): Frame[] {
  return Array.from({ length: form.breath.frames }, (_, k) => renderFrame(form, k / form.breath.frames))
}
