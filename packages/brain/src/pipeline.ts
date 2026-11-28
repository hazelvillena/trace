import { parse, type Capture, type CaptureAck, type Provenance, type Thought } from '@trace/contracts'
import { timeOfDay } from '@trace/vault-core'
import { normalise } from './normalise.ts'
import { NothingHeardError, type Brain } from './types.ts'

export type Processed = { thought: Thought; ack: CaptureAck }

/** The file name the audio gets next to its thought. */
export function audioFileName(capture: Capture): string {
  return `${capture.id}.${capture.audio.format}`
}

/** What is known the moment a capture arrives: raw fields only, status `captured`. */
export function capturedThought(capture: Capture): Thought {
  return parse('thought', {
    id: capture.id,
    schemaVersion: 1,
    createdAt: capture.capturedAt,
    timezone: capture.timezone,
    status: 'captured',
    source: { kind: 'device', id: capture.deviceId },
    audio: { path: audioFileName(capture), durationMs: capture.durationMs, format: capture.audio.format },
    timeOfDay: timeOfDay(capture.capturedAt, capture.timezone),
    ...(capture.motion && { motion: capture.motion }),
    visibility: 'private',
  })
}

const stamp = (date: Date) => date.toISOString().replace(/\.\d{3}Z$/, 'Z')

/**
 * Files a captured thought: transcribe → understand → normalise → a validated ready Thought,
 * plus the ack Rascal reacts to. Raw fields are kept as they are (ADR 0002).
 * Throws NothingHeardError when the audio holds no words.
 */
export async function fileThought(brain: Brain, captured: Thought, audio: Uint8Array, now = () => new Date()): Promise<Processed> {
  if (!captured.audio) throw new Error('Only thoughts with audio can be filed from speech')
  const heard = await brain.transcriber.transcribe(audio, captured.audio.format)
  if (!heard.text.trim()) throw new NothingHeardError()
  const stt: Provenance = { processor: brain.transcriber.processor, version: brain.transcriber.version, at: stamp(now()) }

  const meaning = normalise(
    await brain.understander.understand({ transcript: heard.text, language: heard.language, timeOfDay: captured.timeOfDay }),
  )
  const llm: Provenance = { processor: brain.understander.processor, version: brain.understander.version, at: stamp(now()) }

  const thought = parse('thought', {
    ...captured,
    status: 'ready',
    transcript: { text: heard.text.trim(), language: heard.language },
    title: meaning.title,
    shortTitle: meaning.shortTitle,
    summary: meaning.summary,
    kind: meaning.kind,
    ...(meaning.topics.length && { topics: meaning.topics }),
    ...(meaning.todos.length && { todos: meaning.todos.map((text) => ({ text, done: false })) }),
    mood: meaning.mood,
    derived: {
      ...captured.derived,
      transcript: stt,
      title: llm,
      shortTitle: llm,
      summary: llm,
      kind: llm,
      mood: llm,
      ...(meaning.topics.length && { topics: llm }),
      ...(meaning.todos.length && { todos: llm }),
    },
  })
  return { thought, ack: ackFor(thought) }
}

/** A Capture and its audio in, a ready Thought and its ack out, in one step. */
export function processCapture(brain: Brain, capture: Capture, audio: Uint8Array, now = () => new Date()): Promise<Processed> {
  return fileThought(brain, capturedThought(capture), audio, now)
}

/** What Rascal is told about a thought: received until it is ready. */
export function ackFor(thought: Thought): CaptureAck {
  if (thought.status !== 'ready') return parse('capture-ack', { id: thought.id, schemaVersion: 1, status: 'received' })
  return parse('capture-ack', {
    id: thought.id,
    schemaVersion: 1,
    status: 'ready',
    kind: thought.kind,
    mood: thought.mood,
    title: thought.shortTitle ?? [...(thought.title ?? '')].slice(0, 24).join(''),
  })
}

/** The ack Rascal gets when a capture could not become a thought. */
export function failedAck(capture: Pick<Capture, 'id'>, error: unknown): CaptureAck {
  const message = error instanceof NothingHeardError ? 'nothing heard' : 'could not process'
  return parse('capture-ack', { id: capture.id, schemaVersion: 1, status: 'failed', error: message })
}
