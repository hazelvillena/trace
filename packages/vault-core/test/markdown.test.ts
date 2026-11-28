import { describe, expect, it } from 'vitest'
import { fromMarkdown, toMarkdown } from '../src/index.ts'
import { example, exampleThoughts } from './fixtures.ts'

describe('markdown', () => {
  it.each(exampleThoughts)('$name round-trips exactly', ({ thought }) => {
    expect(fromMarkdown(toMarkdown(thought))).toEqual(thought)
  })

  it('puts the record in front matter and the transcript in the body', () => {
    const thought = example('device-ready')
    const text = toMarkdown(thought)
    expect(text.startsWith('---\n')).toBe(true)
    expect(text.endsWith(`---\n${thought.transcript?.text}\n`)).toBe(true)
    expect(text.split('---\n')[1]).not.toContain(thought.transcript?.text)
  })

  it('keeps transcripts that contain front matter markers', () => {
    const thought = example('agent-note')
    thought.transcript = { text: 'line one\n---\nline two\n', language: 'en' }
    expect(fromMarkdown(toMarkdown(thought))).toEqual(thought)
  })

  it('rejects files without front matter', () => {
    expect(() => fromMarkdown('just text')).toThrow(/front matter/)
    expect(() => fromMarkdown('---\nid: x\n')).toThrow(/not closed/)
  })
})
