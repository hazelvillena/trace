import type { Thought } from '@trace/contracts'
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml'

/**
 * A thought on disk: YAML front matter holds the record, the body holds the transcript text,
 * so the file reads naturally in Obsidian or any editor. Round-trips exactly.
 */
export function toMarkdown(thought: Thought): string {
  const { transcript, ...rest } = thought
  const front = transcript ? { ...rest, transcript: { language: transcript.language } } : rest
  const yaml = stringifyYaml(front, { lineWidth: 0 })
  return `---\n${yaml}---\n${transcript ? `${transcript.text}\n` : ''}`
}

/** Reads a thought file back into a record. Not validated: callers check it against the contract. */
export function fromMarkdown(text: string): unknown {
  if (!text.startsWith('---\n')) throw new Error('Missing front matter')
  const end = text.indexOf('\n---\n', 3)
  if (end === -1) throw new Error('Front matter is not closed')
  const front: unknown = parseYaml(text.slice(4, end + 1))
  if (typeof front !== 'object' || front === null || Array.isArray(front)) throw new Error('Front matter is not a record')
  const body = text.slice(end + 5).replace(/\n$/, '')
  const record = front as Record<string, unknown>
  const transcript = record.transcript
  if (transcript && typeof transcript === 'object') return { ...record, transcript: { ...transcript, text: body } }
  if (body.trim() !== '') throw new Error('Body text without a transcript language in the front matter')
  return record
}
