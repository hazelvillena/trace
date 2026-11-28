import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cleanTranscript, WhisperCppTranscriber } from '../src/index.ts'

const model = new URL('../../../.models/ggml-base.en.bin', import.meta.url).pathname
const has = (bin: string) => {
  try {
    execFileSync('which', [bin])
    return true
  } catch {
    return false
  }
}
const canRun = existsSync(model) && has('whisper-cli') && has('ffmpeg') && has('say')

describe('whisper.cpp', () => {
  it('drops non-speech markers', () => {
    expect(cleanTranscript(' [BLANK_AUDIO]\n Hello there. (wind blowing)\n')).toBe('Hello there.')
  })

  // Real, local speech to text: macOS speaks a sentence, whisper.cpp hears it.
  it.runIf(canRun)('hears a spoken sentence', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'trace-say-'))
    try {
      execFileSync('say', ['-o', join(dir, 'speech.aiff'), 'Remember to back up the board before flashing.'])
      execFileSync('ffmpeg', ['-loglevel', 'error', '-i', join(dir, 'speech.aiff'), '-ar', '16000', '-ac', '1', join(dir, 'speech.wav')])
      const heard = await new WhisperCppTranscriber({ model }).transcribe(readFileSync(join(dir, 'speech.wav')), 'wav')
      expect(heard.language).toBe('en')
      expect(heard.text.toLowerCase()).toMatch(/back up the board/)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }, 60_000)
})
