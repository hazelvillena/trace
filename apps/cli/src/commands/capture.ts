import type { Capture, CaptureAck } from '@trace/contracts'
import { InboxClient } from '@trace/inbox'
import { newId } from '@trace/vault-core'
import type { Wav } from '../audio.ts'
import type { CliConfig } from '../config.ts'

/** Sends a recording to the inbox exactly as Rascal will (ADR 0015), and prints what Rascal would show. */
export async function sendCapture(config: CliConfig, wav: Wav, trigger: Capture['trigger']): Promise<CaptureAck> {
  const capturedAt = new Date()
  const capture: Capture = {
    id: newId(capturedAt),
    schemaVersion: 1,
    deviceId: config.deviceId,
    firmware: 'cli',
    capturedAt: capturedAt.toISOString().replace(/\.\d{3}Z$/, 'Z'),
    timezone: config.timezone,
    durationMs: wav.durationMs,
    trigger,
    motion: 'still',
    audio: { format: 'wav', sampleRateHz: 16000, channels: 1, bytes: wav.bytes.length },
  }
  const inbox = new InboxClient(config.inboxUrl, config.token)
  const received = await inbox.send(capture, wav.bytes)
  if (received.status === 'received') console.log('Rascal: got it')
  const ack = received.status === 'received' ? await inbox.waitUntilFiled(capture.id) : received
  if (ack.status === 'ready') console.log(`Rascal: "${ack.title}" · ${ack.kind} · ${ack.mood?.label}`)
  else console.log(`Rascal: couldn't keep that (${ack.error})`)
  return ack
}
