import { describe, expect, it } from 'vitest'
import { breathFrames, RASCAL, renderFrame } from '../src/index.ts'

const alphaAt = (f: { size: number; rgba: Uint8ClampedArray }, x: number, y: number) => f.rgba[(y * f.size + x) * 4 + 3]!

describe('Rascal renderer', () => {
  const frame = renderFrame(RASCAL, 0)

  it('is solid in the middle and fades to nothing at the corners', () => {
    expect(alphaAt(frame, frame.size / 2, frame.size / 2)).toBe(255)
    expect(alphaAt(frame, 0, 0)).toBe(0)
    expect(alphaAt(frame, frame.size - 1, frame.size - 1)).toBe(0)
  })

  it('has soft edges, not hard ones', () => {
    const row = frame.size / 2
    const alphas = Array.from({ length: frame.size }, (_, x) => alphaAt(frame, x, row))
    const partial = alphas.filter((a) => a > 10 && a < 245).length
    expect(partial).toBeGreaterThan(8)
  })

  it('renders the same pixels every time', () => {
    expect(renderFrame(RASCAL, 0.25).rgba).toEqual(renderFrame(RASCAL, 0.25).rgba)
  })

  it('breathes: frames differ and the eyes move with the body', () => {
    const frames = breathFrames(RASCAL)
    expect(frames).toHaveLength(RASCAL.breath.frames)
    expect(frames[0]!.rgba).not.toEqual(frames[4]!.rgba)
    expect(frames.map((f) => f.eyes.dy).some((dy) => dy !== frames[0]!.eyes.dy)).toBe(true)
  })
})
