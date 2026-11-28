import { execFile, spawn } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { promisify } from 'node:util'

const run = promisify(execFile)

/** 16 kHz mono 16-bit WAV: what whisper.cpp wants, and what the board will send. */
export type Wav = { bytes: Uint8Array<ArrayBuffer>; durationMs: number }

async function inTempDir<T>(fn: (dir: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), 'trace-cli-'))
  try {
    return await fn(dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

async function durationMs(file: string): Promise<number> {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file])
  return Math.max(1, Math.round(Number(stdout.trim()) * 1000))
}

async function readWav(file: string): Promise<Wav> {
  return { bytes: new Uint8Array(await readFile(file)), durationMs: await durationMs(file) }
}

/** Converts any audio file ffmpeg understands. */
export function toWav(input: string): Promise<Wav> {
  return inTempDir(async (dir) => {
    const out = join(dir, 'speech.wav')
    await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', input, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', out])
    return readWav(out)
  })
}

/** Records the microphone until Enter is pressed (or maxSeconds pass). */
export function recordMic(mic: string, maxSeconds = 120): Promise<Wav> {
  return inTempDir(async (dir) => {
    const out = join(dir, 'speech.wav')
    const ffmpeg = spawn(
      'ffmpeg',
      ['-hide_banner', '-loglevel', 'error', '-f', 'avfoundation', '-i', mic, '-t', String(maxSeconds), '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', out],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    )
    const finished = new Promise<void>((done, fail) =>
      ffmpeg.on('exit', (code) => (code === 0 || code === 255 ? done() : fail(new Error(`ffmpeg exited with ${code}`)))),
    )
    const prompt = createInterface({ input: process.stdin, output: process.stdout })
    const enter = prompt.question('Listening. Press Enter to stop. ')
    await Promise.race([enter.then(() => ffmpeg.stdin.write('q')), finished])
    prompt.close()
    await finished
    return readWav(out)
  })
}
