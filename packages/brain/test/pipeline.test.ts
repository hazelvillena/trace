import { validate } from '@trace/contracts'
import { describe, expect, it } from 'vitest'
import { failedAck, FakeTranscriber, FakeUnderstander, NothingHeardError, processCapture } from '../src/index.ts'
import { audio, capture } from './fixtures.ts'

const brain = { transcriber: new FakeTranscriber(), understander: new FakeUnderstander() }
const now = () => new Date('2026-11-27T14:05:20.123Z')

describe('processCapture', () => {
  it('turns a capture into a ready thought and an ack', async () => {
    const { thought, ack } = await processCapture(brain, capture, audio, now)
    expect(validate('thought', thought).ok).toBe(true)
    expect(validate('capture-ack', ack).ok).toBe(true)
    expect(thought).toMatchObject({
      id: capture.id,
      createdAt: capture.capturedAt,
      status: 'ready',
      source: { kind: 'device', id: capture.deviceId },
      audio: { path: `${capture.id}.wav`, durationMs: 4000, format: 'wav' },
      kind: 'todo',
      timeOfDay: 'morning',
      motion: 'walking',
    })
    expect(thought.derived?.transcript).toEqual({ processor: 'fake:stt', version: '1', at: '2026-11-27T14:05:20Z' })
    expect(thought.derived?.kind?.processor).toBe('fake:llm')
    expect(ack).toMatchObject({ status: 'ready', kind: 'todo' })
    expect(ack.title!.length).toBeLessThanOrEqual(24)
  })

  it('fails gently when nothing was said', async () => {
    const silent = { ...brain, transcriber: new FakeTranscriber('   ') }
    const error = await processCapture(silent, capture, audio).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(NothingHeardError)
    expect(failedAck(capture, error)).toEqual({ id: capture.id, schemaVersion: 1, status: 'failed', error: 'nothing heard' })
  })
})
