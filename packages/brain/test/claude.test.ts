import type Anthropic from '@anthropic-ai/sdk'
import { describe, expect, it, vi } from 'vitest'
import { ClaudeUnderstander } from '../src/index.ts'

const answer = {
  title: 'Slower breathing at night',
  shortTitle: 'Slower breath',
  summary: 'Rascal should breathe slower at night.',
  kind: 'idea',
  topics: ['rascal motion'],
  todos: [],
  mood: { valence: 0.5, energy: 0.3, label: 'calm' },
}

function clientReturning(response: object) {
  const create = vi.fn().mockResolvedValue(response)
  return { client: { beta: { messages: { create } } } as unknown as Anthropic, create }
}

const input = { transcript: 'Rascal should breathe slower at night.', language: 'en', timeOfDay: 'night' as const }

describe('ClaudeUnderstander', () => {
  it('sends only the transcript, with the schema, low effort and fallbacks', async () => {
    const { client, create } = clientReturning({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(answer) }] })
    const result = await new ClaudeUnderstander({ client }).understand(input)
    expect(result).toEqual(answer)
    const request = create.mock.calls[0]![0]
    expect(request).toMatchObject({
      model: 'claude-opus-5-5',
      fallbacks: 'default',
      betas: ['server-side-fallback-2026-07-01'],
      output_config: { effort: 'low', format: { type: 'json_schema' } },
    })
    expect(JSON.stringify(request.messages)).toContain(input.transcript)
  })

  it('names itself in provenance', () => {
    const { client } = clientReturning({})
    expect(new ClaudeUnderstander({ client }).processor).toBe('claude:claude-opus-5-5')
  })

  it('throws on a refusal instead of filing nothing', async () => {
    const { client } = clientReturning({ stop_reason: 'refusal', content: [] })
    await expect(new ClaudeUnderstander({ client }).understand(input)).rejects.toThrow(/declined/)
  })
})
