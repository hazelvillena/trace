import type { Thought } from '@trace/contracts'
import { localParts } from './time.ts'

/** Folder for things Trace rebuilds or keeps for itself. Never the source of truth (ADR 0001). */
export const TRACE_DIR = '.trace'

const THOUGHT_FILE = /^\d{4}\/\d{2}\/\d{2}\/[0-7][0-9A-HJKMNP-TV-Z]{25}\.md$/

/** YYYY/MM/DD/<id>.md, dated where the thought happened so folders match your days. */
export function thoughtPath(thought: Pick<Thought, 'id' | 'createdAt' | 'timezone'>): string {
  const { year, month, day } = localParts(thought.createdAt, thought.timezone)
  return `${year}/${month}/${day}/${thought.id}.md`
}

/** The audio file sits next to its thought. */
export function audioPath(thought: Pick<Thought, 'id' | 'createdAt' | 'timezone' | 'audio'>): string | undefined {
  if (!thought.audio) return undefined
  return thoughtPath(thought).replace(/[^/]+$/, thought.audio.path)
}

export function isThoughtFile(path: string): boolean {
  return THOUGHT_FILE.test(path)
}
