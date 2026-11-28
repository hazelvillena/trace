import { describe, expect, it } from 'vitest'
import { clip, normalise, slugify } from '../src/index.ts'

describe('normalise', () => {
  it('slugifies topics', () => {
    expect(slugify('  Rascal Motion! ')).toBe('rascal-motion')
    expect(slugify('Café déjà vu')).toBe('cafe-deja-vu')
    expect(slugify('!!!')).toBe('')
  })

  it('clips at a word boundary', () => {
    expect(clip('Pet breathes slower at night', 24)).toBe('Pet breathes slower at…')
    expect(clip('short', 24)).toBe('short')
  })

  it('fits any answer to the contract limits', () => {
    const out = normalise({
      title: 'x'.repeat(100),
      shortTitle: '',
      summary: 'ok',
      kind: 'idea',
      topics: ['Rascal Motion', 'rascal-motion', '???', ...Array.from({ length: 20 }, (_, i) => `t${i}`)],
      todos: ['  '],
      mood: { valence: 3, energy: -1, label: 'Very Happy' },
    })
    expect(out.title.length).toBeLessThanOrEqual(80)
    expect(out.shortTitle.length).toBeLessThanOrEqual(24)
    expect(out.title.startsWith('X')).toBe(true)
    expect(out.topics[0]).toBe('rascal-motion')
    expect(out.topics).toHaveLength(12)
    expect(out.todos).toEqual([])
    expect(out.mood).toEqual({ valence: 1, energy: 0, label: 'very-happy' })
  })
})
