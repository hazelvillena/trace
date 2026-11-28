import { resolve } from 'node:path'
import { ClaudeUnderstander, FakeTranscriber, FakeUnderstander, OllamaUnderstander, WhisperCppTranscriber, type Brain, type Understander } from '@trace/brain'

/** Everything the inbox reads from the environment (.env at the repo root), in one place. */
export type InboxConfig = { port: number; host: string; token: string; dir: string; brain: Brain }

const root = resolve(import.meta.dirname, '../../..')

export function loadConfig(env: NodeJS.ProcessEnv = process.env): InboxConfig {
  const token = env.TRACE_INBOX_TOKEN
  if (!token || token.length < 16) throw new Error('Set TRACE_INBOX_TOKEN (16+ characters) in .env')
  return {
    port: Number(env.TRACE_INBOX_PORT ?? 8787),
    // Listens on the local network so Rascal can reach it over Wi-Fi.
    host: env.TRACE_INBOX_HOST ?? '0.0.0.0',
    token,
    dir: resolve(root, env.TRACE_INBOX_DIR ?? '.inbox-data'),
    brain: makeBrain(env),
  }
}

/**
 * Default: everything on this machine. Whisper for speech, a local model through Ollama for
 * understanding (ADR 0013). TRACE_LLM=claude uses Claude instead; TRACE_STT=fake and
 * TRACE_LLM=fake swap a step for an offline stand-in.
 */
function makeBrain(env: NodeJS.ProcessEnv): Brain {
  const transcriber =
    env.TRACE_STT === 'fake'
      ? new FakeTranscriber()
      : new WhisperCppTranscriber({ model: resolve(root, env.WHISPER_MODEL ?? '.models/ggml-base.en.bin') })
  return { transcriber, understander: makeUnderstander(env) }
}

function makeUnderstander(env: NodeJS.ProcessEnv): Understander {
  switch (env.TRACE_LLM ?? 'ollama') {
    case 'ollama':
      return new OllamaUnderstander({
        ...(env.OLLAMA_URL && { url: env.OLLAMA_URL }),
        ...(env.TRACE_OLLAMA_MODEL && { model: env.TRACE_OLLAMA_MODEL }),
      })
    case 'claude':
      return new ClaudeUnderstander({ ...(env.TRACE_CLAUDE_MODEL && { model: env.TRACE_CLAUDE_MODEL }) })
    case 'fake':
      return new FakeUnderstander()
    default:
      throw new Error(`TRACE_LLM must be ollama, claude or fake, not ${env.TRACE_LLM}`)
  }
}
