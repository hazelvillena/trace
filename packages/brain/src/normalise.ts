import type { Mood } from '@trace/contracts'
import type { Understanding } from './types.ts'

/** Lowercase words joined by hyphens, at most 48 characters. Empty if nothing is left. */
export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/, '')
}

/** Cuts at a word boundary and adds an ellipsis when it had to cut. */
export function clip(value: string, max: number): string {
  const text = value.replace(/\s+/g, ' ').trim()
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  const space = cut.lastIndexOf(' ')
  return `${(space > max / 2 ? cut.slice(0, space) : cut).replace(/[\s,.;:-]+$/, '')}…`
}

/** Titles start with a capital, whatever the model returned. */
const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const clamp = (n: number, lo: number, hi: number) => (Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : 0)

/** Makes any model's answer fit the contract's limits, so providers stay simple. */
export function normalise(u: Understanding): Understanding {
  const mood: Mood = {
    valence: Math.round(clamp(u.mood.valence, -1, 1) * 100) / 100,
    energy: Math.round(clamp(u.mood.energy, 0, 1) * 100) / 100,
    label: slugify(u.mood.label) || 'neutral',
  }
  return {
    title: capitalise(clip(u.title, 80)),
    shortTitle: capitalise(clip(u.shortTitle || u.title, 24)),
    summary: clip(u.summary, 400),
    kind: u.kind,
    topics: [...new Set(u.topics.map(slugify).filter(Boolean))].slice(0, 12),
    todos: u.todos.map((t) => clip(t, 200)).filter(Boolean).slice(0, 20),
    mood,
  }
}
