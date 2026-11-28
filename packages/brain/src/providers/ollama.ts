import type { UnderstandInput, Understander, Understanding } from '../types.ts'
import { noteMessage, PROMPT_VERSION, SCHEMA, SYSTEM } from './prompt.ts'

export type OllamaOptions = {
  /** Where Ollama listens. */
  url?: string
  model?: string
  fetch?: typeof fetch
}

/**
 * Understanding with a local model through Ollama. Nothing leaves the machine.
 * Ollama constrains the answer to the same JSON schema Claude uses; the pipeline still normalises it.
 */
export class OllamaUnderstander implements Understander {
  readonly processor: string
  readonly version = PROMPT_VERSION
  private readonly url: string
  private readonly model: string
  private readonly fetch: typeof fetch

  constructor(options: OllamaOptions = {}) {
    this.url = options.url ?? 'http://127.0.0.1:11434'
    this.model = options.model ?? 'qwen3:4b'
    this.fetch = options.fetch ?? fetch
    this.processor = `ollama:${this.model}`
  }

  async understand(input: UnderstandInput): Promise<Understanding> {
    const res = await this.fetch(new URL('/api/chat', this.url), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        stream: false,
        // Short notes don't need reasoning; it only adds seconds.
        think: false,
        format: SCHEMA,
        options: { temperature: 0 },
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: noteMessage(input) },
        ],
      }),
    })
    if (!res.ok) throw new Error(`Ollama answered ${res.status}: ${await res.text()}`)
    const body = (await res.json()) as { message?: { content?: string } }
    if (!body.message?.content) throw new Error('Ollama returned no answer')
    return JSON.parse(body.message.content) as Understanding
  }
}
