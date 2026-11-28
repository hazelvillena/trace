import type { Transcriber, Understander, Understanding } from '../types.ts'

/** Returns fixed text. For tests and offline demos; never calls anything. */
export class FakeTranscriber implements Transcriber {
  readonly processor = 'fake:stt'
  readonly version = '1'
  constructor(private readonly text = 'Remember to give Rascal a slower breath at night.') {}
  async transcribe() {
    return { text: this.text, language: 'en' }
  }
}

/** Derives a plausible understanding from the words alone. */
export class FakeUnderstander implements Understander {
  readonly processor = 'fake:llm'
  readonly version = '1'
  async understand({ transcript }: { transcript: string }): Promise<Understanding> {
    const words = transcript.replace(/[^\w\s]/g, '').split(/\s+/).filter(Boolean)
    const isTodo = /\b(remember|need to|todo|should)\b/i.test(transcript)
    return {
      title: words.slice(0, 8).join(' '),
      shortTitle: words.slice(0, 4).join(' '),
      summary: transcript,
      kind: isTodo ? 'todo' : /\?\s*$/.test(transcript) ? 'question' : 'note',
      topics: words.filter((w) => w.length > 5).slice(0, 3),
      todos: isTodo ? [transcript] : [],
      mood: { valence: 0.2, energy: 0.5, label: 'calm' },
    }
  }
}
