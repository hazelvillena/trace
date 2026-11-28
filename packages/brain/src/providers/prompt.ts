import type { ThoughtKind } from '@trace/contracts'
import type { UnderstandInput } from '../types.ts'

/** The instructions and answer shape every understanding provider shares, so they file thoughts alike. */
export const KINDS: ThoughtKind[] = ['idea', 'todo', 'question', 'feeling', 'memory', 'note']

/** Bump when the prompt or schema changes, so provenance says which version made each thought. */
export const PROMPT_VERSION = '1'

export const SYSTEM = `You read one short voice note that someone spoke to Rascal, their pocket companion, and file it in their personal vault.
Return only what the note supports. Never invent facts, names or tasks.

- title: a plain, specific title in the speaker's own terms, at most 8 words, no trailing period.
- shortTitle: at most 24 characters, for a small round screen.
- summary: one or two sentences, written as a note to self.
- kind: idea (something new to try or make), todo (something to do), question (something unresolved), feeling (how they feel), memory (something that happened), note (anything else).
- topics: 1 to 4 short topic phrases a person would reuse across notes (e.g. "rascal motion", "casing"), lowercase.
- todos: concrete actions the speaker said they want to do; empty if none.
- mood: valence from -1 (negative) to 1 (positive), energy from 0 (calm, tired) to 1 (excited, urgent), and a one-word label.`

export const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'shortTitle', 'summary', 'kind', 'topics', 'todos', 'mood'],
  properties: {
    title: { type: 'string' },
    shortTitle: { type: 'string' },
    summary: { type: 'string' },
    kind: { type: 'string', enum: KINDS },
    topics: { type: 'array', items: { type: 'string' } },
    todos: { type: 'array', items: { type: 'string' } },
    mood: {
      type: 'object',
      additionalProperties: false,
      required: ['valence', 'energy', 'label'],
      properties: {
        valence: { type: 'number', description: 'From -1 to 1.' },
        energy: { type: 'number', description: 'From 0 to 1.' },
        label: { type: 'string', description: 'One word.' },
      },
    },
  },
} as const

/** The user message: the note and the little context that helps classify it. */
export function noteMessage(input: UnderstandInput): string {
  return `Spoken in the ${input.timeOfDay}, language ${input.language}:\n\n<note>\n${input.transcript}\n</note>`
}
