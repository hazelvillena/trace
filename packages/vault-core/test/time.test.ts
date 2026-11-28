import { describe, expect, it } from 'vitest'
import { thoughtPath, timeOfDay } from '../src/index.ts'

describe('time', () => {
  it.each([
    ['2026-11-27T10:00:00Z', 'morning'], // 05:00 in New York
    ['2026-11-27T17:00:00Z', 'afternoon'], // 12:00
    ['2026-11-27T22:00:00Z', 'evening'], // 17:00
    ['2026-11-28T02:00:00Z', 'night'], // 21:00
    ['2026-11-28T09:59:00Z', 'night'], // 04:59
  ])('%s is %s in New York', (at, expected) => {
    expect(timeOfDay(at, 'America/New_York')).toBe(expected)
  })

  it('dates the folder by the local day, not UTC', () => {
    const late = { id: '01JDQ8F3K2M4N6P8R0S2T4V6W8', createdAt: '2026-11-28T03:00:00Z', timezone: 'America/New_York' }
    expect(thoughtPath(late)).toBe('2026/11/27/01JDQ8F3K2M4N6P8R0S2T4V6W8.md')
    expect(thoughtPath({ ...late, timezone: 'Europe/Berlin' })).toBe('2026/11/28/01JDQ8F3K2M4N6P8R0S2T4V6W8.md')
  })
})
