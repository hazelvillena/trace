import type { Form } from './form.ts'

/*
 * Rascal moves around its round screen like something living in a bowl: it drifts to a spot,
 * rests, drifts again; when it meets the wall it squashes against it and bounces back.
 * Pure state + step(dt), so the browser and the board can share the rules.
 */

export type MotionMode = 'wander' | 'centre'

export type Body = {
  x: number
  y: number
  vx: number
  vy: number
  /** Squash against the wall: amount (0..1) and the wall's direction. */
  squash: number
  normal: { x: number; y: number }
  target: { x: number; y: number }
  restUntil: number
}

export function createBody(): Body {
  return { x: 0, y: 0, vx: 0, vy: 0, squash: 0, normal: { x: 0, y: 1 }, target: { x: 0, y: 0 }, restUntil: 0 }
}

/** How far the body's centre may go from the screen's centre before it touches the wall. */
export const freeRadius = (form: Form) => form.motion.screen / 2 - (form.size / 2) * (1 - form.glow.reach) * 0.78

function pickTarget(form: Form, rand: () => number) {
  // Aim a little past the free radius sometimes, so it meets the wall now and then.
  const r = freeRadius(form) * Math.sqrt(rand()) * 1.25
  const a = rand() * Math.PI * 2
  return { x: Math.cos(a) * r, y: Math.sin(a) * r }
}

export function step(form: Form, body: Body, dt: number, now: number, mode: MotionMode, rand: () => number = Math.random): void {
  const m = form.motion
  if (mode === 'centre') {
    body.target = { x: 0, y: 0 }
  } else if (now > body.restUntil && Math.hypot(body.target.x - body.x, body.target.y - body.y) < 6) {
    body.target = pickTarget(form, rand)
    body.restUntil = now + m.pauseMs[0] + rand() * (m.pauseMs[1] - m.pauseMs[0])
  }

  // A soft spring toward the target, capped to a calm wandering speed.
  const resting = mode === 'wander' && now < body.restUntil
  const pull = resting ? 0 : m.stiffness
  body.vx += ((body.target.x - body.x) * pull - body.vx * m.damping) * dt
  body.vy += ((body.target.y - body.y) * pull - body.vy * m.damping) * dt
  const speed = Math.hypot(body.vx, body.vy)
  const cap = mode === 'centre' ? m.wanderSpeed * 6 : m.wanderSpeed * 2.5
  if (speed > cap) {
    body.vx *= cap / speed
    body.vy *= cap / speed
  }
  body.x += body.vx * dt
  body.y += body.vy * dt

  // The wall: stay inside, squash into it, bounce back.
  const limit = freeRadius(form)
  const dist = Math.hypot(body.x, body.y)
  if (dist > limit) {
    const nx = body.x / dist
    const ny = body.y / dist
    const into = body.vx * nx + body.vy * ny
    body.x = nx * limit
    body.y = ny * limit
    if (into > 0) {
      body.vx -= (1 + m.wallBounce) * into * nx
      body.vy -= (1 + m.wallBounce) * into * ny
      body.squash = Math.min(1, body.squash + into / (m.wanderSpeed * 2))
      body.normal = { x: nx, y: ny }
      body.target = { x: body.x * 0.4, y: body.y * 0.4 }
    }
  }
  body.squash = Math.max(0, body.squash - body.squash * m.squashSpring * dt)
}

/** The squash as a scale along and across the wall's direction, for the renderer to apply. */
export function squashScale(form: Form, body: Body) {
  const s = body.squash * form.motion.wallSquash
  return { along: 1 - s, across: 1 + s * 0.6, angle: Math.atan2(body.normal.y, body.normal.x) }
}
