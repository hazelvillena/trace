import type { AudioFormat, Mood, ThoughtKind, TimeOfDay } from '@trace/contracts'

/** Turns audio into text. One implementation per speech engine. */
export interface Transcriber {
  /** Recorded as the processor in provenance, e.g. "whisper.cpp:base.en". */
  readonly processor: string
  readonly version: string
  transcribe(audio: Uint8Array, format: AudioFormat): Promise<{ text: string; language: string }>
}

/** What the understanding step needs to know about a thought. */
export type UnderstandInput = {
  transcript: string
  language: string
  timeOfDay: TimeOfDay
}

/** What the understanding step returns. Normalised by the pipeline before it reaches a Thought. */
export type Understanding = {
  title: string
  /** For Rascal's round screen. */
  shortTitle: string
  summary: string
  kind: ThoughtKind
  topics: string[]
  todos: string[]
  mood: Mood
}

/** Turns a transcript into meaning. One implementation per model provider. */
export interface Understander {
  readonly processor: string
  readonly version: string
  understand(input: UnderstandInput): Promise<Understanding>
}

export type Brain = { transcriber: Transcriber; understander: Understander }

/** Nothing usable was said. Not an error in the system: the capture just fails gently. */
export class NothingHeardError extends Error {
  constructor() {
    super('nothing heard')
  }
}
