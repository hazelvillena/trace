import { describe, expect, it, vi } from 'vitest'
import { normalise, OllamaUnderstander } from '../src/index.ts'

const input = { transcript: 'Remember to order the battery for Rascal tomorrow.', language: 'en', timeOfDay: 'evening' as const }
const answer = {
  title: 'Order the battery',
  shortTitle: 'Order battery',
  summary: 'Order the battery for Rascal tomorrow.',
  kind: 'todo',
  topics: ['rascal hardware'],
  todos: ['Order the battery'],
  mood: { valence: 0.1, energy: 0.4, label: 'focused' },
}

const ollamaUp = await fetch('http://127.0.0.1:11434/api/version').then((r) => r.ok, () => false)

describe('OllamaUnderstander', () => {
  it('asks the local model for the shared schema, without thinking', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: { content: JSON.stringify(answer) } })))
    const result = await new OllamaUnderstander({ fetch: fetchMock }).understand(input)
    expect(result).toEqual(answer)
    const body = JSON.parse(fetchMock.mock.calls[0]![1].body)
    expect(body).toMatchObject({ model: 'qwen3:4b', stream: false, think: false, format: { type: 'object' } })
    expect(body.messages[1].content).toContain(input.transcript)
  })

  it('says what went wrong when Ollama is unhappy', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('model not found', { status: 404 }))
    await expect(new OllamaUnderstander({ fetch: fetchMock }).understand(input)).rejects.toThrow(/404: model not found/)
  })

  // Real local model, when Ollama is running with the default model pulled.
  it.runIf(ollamaUp)('files a real note', async () => {
    const result = normalise(await new OllamaUnderstander().understand(input))
    expect(result.kind).toBe('todo')
    expect(result.shortTitle.length).toBeLessThanOrEqual(24)
    expect(result.todos.length).toBeGreaterThan(0)
  }, 120_000)
})
