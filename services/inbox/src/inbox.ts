import type { IncomingMessage, ServerResponse } from 'node:http'
import { timingSafeEqual } from 'node:crypto'
import { ackFor, capturedThought, failedAck, fileThought, type Brain } from '@trace/brain'
import { validate, type CaptureAck, type Thought } from '@trace/contracts'
import type { Vault } from '@trace/vault-core'
import { CAPTURE_HEADER, decodeCaptureHeader, MAX_AUDIO_BYTES } from './protocol.ts'

export type InboxOptions = {
  /** Where thoughts wait until the app collects them. Its own folder, never the user's vault. */
  held: Vault
  brain: Brain
  token: string
  log?: (line: string) => void
}

export type Inbox = {
  handle: (req: IncomingMessage, res: ServerResponse) => Promise<void>
  /** Files every capture that arrived but was not filed yet, e.g. before a restart. */
  resume: () => void
  /** Resolves when nothing is waiting to be filed. */
  idle: () => Promise<void>
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

/**
 * The inbox (ADR 0005, 0015): keeps a capture the moment it lands and answers `received`,
 * then files it in the background, one at a time. Rascal asks for the ack until it is ready.
 */
export function createInbox({ held, brain, token, log = () => {} }: InboxOptions): Inbox {
  const expected = Buffer.from(`Bearer ${token}`)
  const authorised = (req: IncomingMessage) => {
    const given = Buffer.from(req.headers.authorization ?? '')
    return given.length === expected.length && timingSafeEqual(given, expected)
  }

  // Captures that could not become thoughts. Kept in memory: Rascal only needs to hear it once.
  const failures = new Map<string, CaptureAck>()
  let queue: Promise<void> = Promise.resolve()

  async function file(id: string) {
    const captured = await held.get(id)
    if (!captured || captured.status !== 'captured') return
    try {
      const audio = await held.audio(id)
      if (!audio) throw new Error('audio is missing')
      const { thought } = await fileThought(brain, captured, audio)
      await held.save(thought)
      log(`filed ${id} "${thought.title}" (${thought.kind})`)
    } catch (error) {
      failures.set(id, failedAck(captured, error))
      await held.remove(id)
      log(`could not file ${id}: ${(error as Error).message}`)
    }
  }

  const enqueue = (id: string) => {
    queue = queue.then(() => file(id))
  }

  async function ackOf(id: string): Promise<CaptureAck | undefined> {
    const thought = await held.get(id)
    return thought ? ackFor(thought) : failures.get(id)
  }

  async function receive(req: IncomingMessage): Promise<CaptureAck> {
    const header = req.headers[CAPTURE_HEADER]
    if (typeof header !== 'string') throw new HttpError(400, `missing ${CAPTURE_HEADER} header`)
    let raw: unknown
    try {
      raw = decodeCaptureHeader(header)
    } catch {
      throw new HttpError(400, `${CAPTURE_HEADER} is not base64url JSON`)
    }
    const checked = validate('capture', raw)
    if (!checked.ok) throw new HttpError(400, `invalid capture: ${checked.errors.join('; ')}`)
    const capture = checked.value

    const audio = await readBody(req, MAX_AUDIO_BYTES)
    if (audio.length !== capture.audio.bytes) throw new HttpError(400, `expected ${capture.audio.bytes} audio bytes, got ${audio.length}`)

    // Rascal resends until it hears back: answer from what is already known.
    const known = await ackOf(capture.id)
    if (known) return known

    await held.save(capturedThought(capture), audio)
    log(`received ${capture.id} (${capture.durationMs} ms)`)
    enqueue(capture.id)
    return ackFor(await held.get(capture.id).then((t) => t!))
  }

  async function route(req: IncomingMessage, res: ServerResponse) {
    const url = new URL(req.url ?? '/', 'http://inbox')
    const parts = url.pathname.split('/').filter(Boolean)
    if (req.method === 'GET' && url.pathname === '/v1/health') return send(res, 200, { ok: true })
    if (!authorised(req)) throw new HttpError(401, 'unauthorised')

    if (req.method === 'POST' && url.pathname === '/v1/captures') {
      const ack = await receive(req)
      return send(res, ack.status === 'received' ? 202 : ack.status === 'failed' ? 422 : 200, ack)
    }
    if (req.method === 'GET' && parts[0] === 'v1' && parts[1] === 'captures' && parts[2] && parts.length === 3) {
      const ack = await ackOf(parts[2])
      if (!ack) throw new HttpError(404, 'unknown capture')
      return send(res, 200, ack)
    }
    if (req.method === 'GET' && url.pathname === '/v1/thoughts') {
      const ready = held.list().reverse().filter((e) => e.status === 'ready')
      const thoughts = (await Promise.all(ready.map((e) => held.get(e.id)))).filter((t): t is Thought => !!t)
      return send(res, 200, { thoughts })
    }
    if (parts[0] === 'v1' && parts[1] === 'thoughts' && parts[2]) {
      const id = parts[2]
      if (req.method === 'GET' && parts[3] === 'audio' && parts.length === 4) {
        const audio = await held.audio(id)
        if (!audio) throw new HttpError(404, 'no audio')
        res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': audio.length })
        return res.end(audio)
      }
      if (req.method === 'DELETE' && parts.length === 3) {
        const thought = await held.get(id)
        if (thought && thought.status !== 'ready') throw new HttpError(409, 'not filed yet')
        await held.remove(id)
        log(`collected ${id}`)
        res.writeHead(204)
        return res.end()
      }
    }
    throw new HttpError(404, 'not found')
  }

  return {
    async handle(req, res) {
      try {
        await route(req, res)
      } catch (error) {
        const status = error instanceof HttpError ? error.status : 500
        if (status === 500) log(`error: ${(error as Error).stack ?? error}`)
        if (!res.headersSent) send(res, status, { error: status === 500 ? 'internal error' : (error as Error).message })
      }
    },
    resume() {
      for (const entry of held.list().reverse()) if (entry.status === 'captured') enqueue(entry.id)
    },
    idle: () => queue,
  }
}

function send(res: ServerResponse, status: number, body: unknown) {
  const json = JSON.stringify(body)
  res.writeHead(status, { 'content-type': 'application/json', 'content-length': Buffer.byteLength(json) })
  res.end(json)
}

async function readBody(req: IncomingMessage, limit: number): Promise<Uint8Array> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += (chunk as Buffer).length
    if (size > limit) throw new HttpError(413, 'audio too large')
    chunks.push(chunk as Buffer)
  }
  return new Uint8Array(Buffer.concat(chunks))
}
