import form from '../rascal.json' with { type: 'json' }

export type Shape = {
  part: string
  kind: 'ellipse'
  x: number
  y: number
  rx: number
  ry: number
  angle?: number
  /** Arms sway with breathing: +1 or -1 for the direction. */
  sway?: number
}

/**
 * Rascal's eyes: crisp bright shapes with a thin darker rim so they read as eyes on the light body,
 * and a small glow. Colours name palette entries (or #RRGGBB).
 */
export type Eyes = { x: number; y: number; radius: number; core: string; glow: string; rim: string; glowAmount: number }

export type EyeShape = 'open' | 'closed' | 'happy' | 'sad'
export type ExpressionName = 'neutral' | 'wide' | 'focused' | 'closed' | 'happy' | 'sad'
export type Expression = { eyes: EyeShape; eyeScale: number; eyeDrop: number }

export type StateName = 'idle' | 'listening' | 'sending' | 'gotIt' | 'failed'

/** How Rascal looks in a state, layered on the breathing frames (cheap on the board). */
export type Look = {
  periodMs: number
  tint: string
  /** 0..1, how much of the tint covers the body. */
  tintAmount: number
  opacity: number
  expression: ExpressionName
}

export type Motion = {
  screen: number
  /** Spring toward the next spot: stiffer is snappier; damping is a fraction of critical (below 1 overshoots a little). */
  stiffness: number
  damping: number
  /** How far the eyes shift to look somewhere, and how fast they turn. */
  gazePx: number
  gazeSpeed: number
  restMs: [number, number]
  lookMs: number
  crouchMs: number
  wallHoldMs: [number, number]
  /** Squash for the push-off, the landing and pressing into the wall (0..1), and how much 1 deforms. */
  hopSquash: number
  landSquash: number
  wallSquash: number
  squashAmount: number
  squashSpring: number
  /** Chances when choosing the next action. */
  chance: { wall: number; lookAround: number }
}

export type Form = {
  size: number
  shapes: Shape[]
  blend: number
  softness: number
  glow: { reach: number; opacity: number }
  palette: { core: string; mid: string; edge: string; highlight: string }
  coreCenter: { x: number; y: number }
  highlight: { x: number; y: number; radius: number; strength: number }
  rim: { width: number; strength: number }
  breath: { frames: number; squash: number; sway: number }
  eyes: Eyes
  expressions: Record<ExpressionName, Expression>
  states: Record<StateName, Look>
  mood: { warm: string; cool: string; maxTint: number; slowestMs: number; fastestMs: number; happyAbove: number; sadBelow: number }
  motion: Motion
}

export const RASCAL = form as unknown as Form

export type PaletteKey = keyof Form['palette']

/** A colour in the form: a palette entry's name, or a literal #RRGGBB. */
export function colour(form: Form, value: string): string {
  return value.startsWith('#') ? value : form.palette[value as PaletteKey]
}

/** The look for a filed thought: warm and happy when positive, cool and sad when negative, faster with energy. */
export function moodLook(form: Form, valence: number, energy: number): Look {
  const v = Math.max(-1, Math.min(1, valence))
  const e = Math.max(0, Math.min(1, energy))
  return {
    ...form.states.idle,
    periodMs: Math.round(form.mood.slowestMs - e * (form.mood.slowestMs - form.mood.fastestMs)),
    tint: v >= 0 ? form.mood.warm : form.mood.cool,
    tintAmount: Math.abs(v) * form.mood.maxTint,
    expression: v >= form.mood.happyAbove ? 'happy' : v <= form.mood.sadBelow ? 'sad' : 'neutral',
  }
}
