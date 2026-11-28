import { parse, type Capture, type CaptureAck, type Thought } from '@trace/contracts'
import { CAPTURE_HEADER, encodeCaptureHeader } from './protocol.ts'

/** Talks to an inbox. Used by the CLI now and the app later; every answer is checked against the contracts. */
export class InboxClient {
  constructor(
    private readonly baseUrl: string,
    private readonly token: string,
  ) {}

  private async request(path: string, init: RequestInit = {}): Promise<Response> {
    const res = await fetch(new URL(path, this.baseUrl), {
      ...init,
      headers: { ...init.headers, authorization: `Bearer ${this.token}` },
    })
    if (!res.ok && res.status !== 422) {
      const body = await res.text()
      throw new Error(`Inbox ${init.method ?? 'GET'} ${path} answered ${res.status}: ${body}`)
    }
    return res
  }

  /** Sends a capture and its audio. Resolves at once with `received` (or the known ack on a resend). */
  async send(capture: Capture, audio: Uint8Array<ArrayBuffer>): Promise<CaptureAck> {
    const res = await this.request('/v1/captures', {
      method: 'POST',
      headers: { [CAPTURE_HEADER]: encodeCaptureHeader(capture), 'content-type': 'application/octet-stream' },
      body: audio,
    })
    return parse('capture-ack', await res.json())
  }

  /** The current ack for a capture: received until it is ready or failed. */
  async ack(id: string): Promise<CaptureAck> {
    return parse('capture-ack', await (await this.request(`/v1/captures/${id}`)).json())
  }

  /** Asks for the ack until the thought is filed, as Rascal does. */
  async waitUntilFiled(id: string, { everyMs = 500, timeoutMs = 120_000 } = {}): Promise<CaptureAck> {
    const deadline = Date.now() + timeoutMs
    for (;;) {
      const ack = await this.ack(id)
      if (ack.status !== 'received') return ack
      if (Date.now() > deadline) throw new Error(`Capture ${id} was not filed within ${timeoutMs / 1000}s`)
      await new Promise((done) => setTimeout(done, everyMs))
    }
  }

  /** Thoughts ready to be collected, oldest first. */
  async held(): Promise<Thought[]> {
    const body = (await (await this.request('/v1/thoughts')).json()) as { thoughts: unknown[] }
    return body.thoughts.map((t) => parse('thought', t))
  }

  async audio(id: string): Promise<Uint8Array> {
    return new Uint8Array(await (await this.request(`/v1/thoughts/${id}/audio`)).arrayBuffer())
  }

  /** Tells the inbox the thought is safely in the vault, so it can let go of it. */
  async release(id: string): Promise<void> {
    await this.request(`/v1/thoughts/${id}`, { method: 'DELETE' })
  }
}
