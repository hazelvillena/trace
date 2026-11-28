import { execFile } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { promisify } from 'node:util'
import type { AudioFormat } from '@trace/contracts'
import type { Transcriber } from '../types.ts'

const run = promisify(execFile)

export type WhisperOptions = {
  /** Path to a ggml model, e.g. .models/ggml-base.en.bin. */
  model: string
  /** Spoken language, or 'auto'. English-only models need 'en'. */
  language?: string
  whisperBin?: string
  ffmpegBin?: string
}

/**
 * Local speech to text with whisper.cpp. Audio never leaves the machine.
 * Any input is first converted to the 16 kHz mono WAV whisper.cpp expects.
 */
export class WhisperCppTranscriber implements Transcriber {
  readonly processor: string
  readonly version = '1'
  private readonly options: Required<WhisperOptions>

  constructor(options: WhisperOptions) {
    this.options = { language: 'en', whisperBin: 'whisper-cli', ffmpegBin: 'ffmpeg', ...options }
    this.processor = `whisper.cpp:${basename(options.model).replace(/^ggml-|\.bin$/g, '')}`
  }

  async transcribe(audio: Uint8Array, format: AudioFormat) {
    const dir = await mkdtemp(join(tmpdir(), 'trace-whisper-'))
    try {
      const input = join(dir, `input.${format}`)
      const wav = join(dir, 'speech.wav')
      await writeFile(input, audio)
      await run(this.options.ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-i', input, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wav])
      const { stdout } = await run(
        this.options.whisperBin,
        ['-m', this.options.model, '-f', wav, '-l', this.options.language, '-nt', '-np'],
        { maxBuffer: 16 * 1024 * 1024 },
      )
      return { text: cleanTranscript(stdout), language: this.options.language === 'auto' ? 'en' : this.options.language }
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  }
}

/** Joins whisper's lines and drops its non-speech markers like [BLANK_AUDIO] or (wind blowing). */
export function cleanTranscript(raw: string): string {
  return raw
    .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
