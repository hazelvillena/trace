import { describe, expect, it } from 'vitest'
import { createBody, freeRadius, RASCAL, step } from '../src/index.ts'

describe('Rascal motion', () => {
  it('never leaves the screen, and squashes when it meets the wall', () => {
    const body = createBody()
    let seed = 7
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    let squashed = false
    for (let t = 0; t < 120_000; t += 16) {
      step(RASCAL, body, 0.016, t, 'wander', rand)
      expect(Math.hypot(body.x, body.y)).toBeLessThanOrEqual(freeRadius(RASCAL) + 1e-6)
      if (body.squash > 0.05) squashed = true
    }
    expect(squashed).toBe(true)
  })

  it('looks where it is going before it goes', () => {
    const body = createBody()
    let seed = 3
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    let t = 0
    while (body.action !== 'look') step(RASCAL, body, 0.016, (t += 16), 'wander', rand)
    const before = { x: body.x, y: body.y }
    while (body.action === 'look') step(RASCAL, body, 0.016, (t += 16), 'wander', rand)
    expect(Math.hypot(body.x - before.x, body.y - before.y)).toBeLessThan(1)
    const dir = { x: body.target.x - body.x, y: body.target.y - body.y }
    expect(body.gaze.x * dir.x + body.gaze.y * dir.y).toBeGreaterThan(0)
  })

  it('comes to the centre when called', () => {
    const body = { ...createBody(), x: 80, y: -60 }
    for (let t = 0; t < 4000; t += 16) step(RASCAL, body, 0.016, t, 'centre')
    expect(Math.hypot(body.x, body.y)).toBeLessThan(3)
  })
})
