/**
 * The inbox's HTTP surface. Kept in one place so the firmware, the CLI and the app agree.
 *
 *   POST   /v1/captures              body: audio bytes; header Trace-Capture: base64url(Capture JSON)
 *                                    -> 202 CaptureAck (received), filed in the background (ADR 0015)
 *                                       resends answer with the current ack: 200 ready | 422 failed
 *   GET    /v1/captures/:id          -> 200 CaptureAck: received until ready or failed; 404 unknown
 *   GET    /v1/thoughts              -> 200 { thoughts: Thought[] } ready to be collected, oldest first
 *   GET    /v1/thoughts/:id/audio    -> 200 audio bytes
 *   DELETE /v1/thoughts/:id          -> 204 once the app has saved it (ADR 0005)
 *   GET    /v1/health                -> 200 { ok: true } (no auth)
 *
 * Every route except health needs Authorization: Bearer <TRACE_INBOX_TOKEN>.
 */
export const CAPTURE_HEADER = 'trace-capture'
export const MAX_AUDIO_BYTES = 20 * 1024 * 1024

export function encodeCaptureHeader(capture: unknown): string {
  return Buffer.from(JSON.stringify(capture)).toString('base64url')
}

export function decodeCaptureHeader(value: string): unknown {
  return JSON.parse(Buffer.from(value, 'base64url').toString('utf8'))
}
