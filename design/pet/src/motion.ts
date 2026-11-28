import type { Form } from './form.ts'

/*
 * Rascal moves with intent, not drift. It works through small actions:
 *   rest  → sits and breathes, eyes wander a little
 *   look  → turns its eyes toward where it wants to go
 *   crouch → squashes down to push off
 *   go    → scoots there on a spring, then squashes as it lands and settles
 *   wall  → sometimes the spot is the wall: it presses into it, looking out, then backs off
 * Held (mode 'centre'), it looks at you and comes to the middle.
 * Pure state + step(dt), so the browser and the board share the rules.
 */

export type MotionMode = 'wander' | 'centre'
type Action = 'rest' | 'look' | 'crouch' | 'go' | 'wall'

type Vec = { x: number; y: number }

export type Body = {
  x: number
  y: number
  vx: number
  vy: number
  /** Squash: amount (0..1) and the direction it is pressed from. */
  squash: number
  normal: Vec
  /** Where the eyes look, -1..1 on each axis. */
  gaze: Vec
  gazeTarget: Vec
  action: Action
  until: number
  target: Vec
  toWall: boolean
}

export function createBody(): Body {
  return {
    x: 0, y: 0, vx: 0, vy: 0, squash: 0, normal: { x: 0, y: 1 },
    gaze: { x: 0, y: 0 }, gazeTarget: { x: 0, y: 0 },
    action: 'rest', until: 0, target: { x: 0, y: 0 }, toWall: false,
  }
}

/** How far the body's centre may go from the screen's centre before it touches the wall. */
export const freeRadius = (form: Form) => form.motion.screen / 2 - (form.size / 2) * (1 - form.glow.reach) * 0.78

const between = ([a, b]: [number, number], rand: () => number) => a + rand() * (b - a)
const towards = (from: Vec, to: Vec): Vec => {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy) || 1
  return { x: dx / len, y: dy / len }
}

function press(body: Body, amount: number, normal: Vec) {
  if (amount > body.squash) {
    body.squash = amount
    body.normal = normal
  }
}

function choose(form: Form, body: Body, now: number, rand: () => number) {
  const m = form.motion
  switch (body.action) {
    case 'rest': {
      // Decide where to go next, and look there first.
      const limit = freeRadius(form)
      body.toWall = rand() < m.chance.wall
      const a = rand() * Math.PI * 2
      const r = body.toWall ? limit + 12 : limit * (0.25 + 0.65 * Math.sqrt(rand()))
      body.target = { x: Math.cos(a) * r, y: Math.sin(a) * r }
      body.gazeTarget = towards(body, body.target)
      body.action = 'look'
      body.until = now + m.lookMs
      break
    }
    case 'look':
      body.action = 'crouch'
      body.until = now + m.crouchMs
      press(body, m.hopSquash, { x: 0, y: 1 })
      break
    case 'crouch':
      body.action = 'go'
      body.until = now + 2500
      break
    case 'go':
    case 'wall':
      if (body.action === 'go' && body.toWall) {
        body.action = 'wall'
        body.until = now + between(m.wallHoldMs, rand)
        break
      }
      // Back to rest; after the wall, step back in and glance around.
      if (body.action === 'wall') body.target = { x: body.x * 0.6, y: body.y * 0.6 }
      body.action = 'rest'
      body.until = now + between(m.restMs, rand)
      body.gazeTarget = rand() < m.chance.lookAround ? { x: rand() * 2 - 1, y: (rand() * 2 - 1) * 0.5 } : { x: 0, y: 0 }
      break
  }
}

export function step(form: Form, body: Body, dt: number, now: number, mode: MotionMode, rand: () => number = Math.random): void {
  const m = form.motion
  const limit = freeRadius(form)

  if (mode === 'centre') {
    body.target = { x: 0, y: 0 }
    body.gazeTarget = { x: 0, y: 0 }
    body.action = 'go'
    body.toWall = false
    body.until = now + 600
  } else if (now >= body.until || (body.action === 'go' && Math.hypot(body.target.x - body.x, body.target.y - body.y) < 3 && Math.hypot(body.vx, body.vy) < 8)) {
    choose(form, body, now, rand)
  }

  // Moving: a spring toward the target (only while going, or settling after).
  const moving = body.action === 'go' || body.action === 'wall' || body.action === 'rest'
  if (moving) {
    const k = m.stiffness
    const c = 2 * Math.sqrt(k) * m.damping
    body.vx += ((body.target.x - body.x) * k - body.vx * c) * dt
    body.vy += ((body.target.y - body.y) * k - body.vy * c) * dt
  }
  body.x += body.vx * dt
  body.y += body.vy * dt

  // The wall: stay inside; meeting it squashes Rascal against it.
  const dist = Math.hypot(body.x, body.y)
  if (dist > limit) {
    const n = { x: body.x / dist, y: body.y / dist }
    const into = body.vx * n.x + body.vy * n.y
    body.x = n.x * limit
    body.y = n.y * limit
    if (into > 0) {
      body.vx -= into * n.x
      body.vy -= into * n.y
    }
    press(body, body.action === 'wall' ? m.wallSquash : Math.min(1, into / 120), n)
    if (body.action === 'wall') body.gazeTarget = n
  }

  // Landing: arriving fast at the spot squashes it into the ground.
  if (body.action === 'go' && Math.hypot(body.target.x - body.x, body.target.y - body.y) < 10 && Math.hypot(body.vx, body.vy) > 40) {
    press(body, m.landSquash * 0.6, { x: 0, y: 1 })
  }

  // Squash springs back unless it is still pressing the wall or crouching.
  const holding = (body.action === 'wall' && dist >= limit - 0.5) || body.action === 'crouch'
  if (!holding) body.squash -= body.squash * m.squashSpring * dt

  // Eyes turn smoothly toward what Rascal is paying attention to.
  const g = Math.min(1, m.gazeSpeed * dt)
  body.gaze.x += (body.gazeTarget.x - body.gaze.x) * g
  body.gaze.y += (body.gazeTarget.y - body.gaze.y) * g
}

/** The squash as a scale along and across the pressing direction, for the renderer to apply. */
export function squashScale(form: Form, body: Body) {
  const s = body.squash * form.motion.squashAmount
  return { along: 1 - s, across: 1 + s * 0.6, angle: Math.atan2(body.normal.y, body.normal.x) }
}

/** Where the eyes shift, in pixels, for the current gaze. */
export function gazeOffset(form: Form, body: Body): Vec {
  return { x: body.gaze.x * form.motion.gazePx, y: body.gaze.y * form.motion.gazePx * 0.7 }
}
