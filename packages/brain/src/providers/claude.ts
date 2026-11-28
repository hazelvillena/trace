import Anthropic from '@anthropic-ai/sdk'
import type { UnderstandInput, Understander, Understanding } from '../types.ts'
import { noteMessage, PROMPT_VERSION, SCHEMA, SYSTEM } from './prompt.ts'

export type ClaudeOptions = {
  client?: Anthropic
  model?: string
  effort?: 'low' | 'medium' | 'high'
}

/**
 * Understanding with Claude. Only the transcript is sent, never audio.
 * Structured outputs guarantee the shape; the pipeline still normalises and validates it.
 */
export class ClaudeUnderstander implements Understander {
  readonly processor: string
  readonly version = PROMPT_VERSION
  private readonly client: Anthropic
  private readonly model: string
  private readonly effort: 'low' | 'medium' | 'high'

  constructor(options: ClaudeOptions = {}) {
    this.client = options.client ?? new Anthropic()
    this.model = options.model ?? 'claude-opus-5-5'
    this.effort = options.effort ?? 'low'
    this.processor = `claude:${this.model}`
  }

  async understand(input: UnderstandInput): Promise<Understanding> {
    const response = await this.client.beta.messages.create({
      model: this.model,
      max_tokens: 4000,
      // A refused request is retried on a suitable model inside the same call.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM,
      output_config: { effort: this.effort, format: { type: 'json_schema', schema: SCHEMA } },
      messages: [
        {
          role: 'user',
          content: noteMessage(input),
        },
      ],
    })
    if (response.stop_reason === 'refusal') throw new Error('Claude declined to file this note')
    if (response.stop_reason === 'max_tokens') throw new Error('Claude ran out of tokens')
    const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
    return JSON.parse(text) as Understanding
  }
}
