import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { FakeUnderstander, type Transcriber } from '@trace/brain'
import type { Capture } from '@trace/contracts'
import { MemoryStorage, Vault } from '@trace/vault-core'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createInbox, encodeCaptureHeader, InboxClient, type Inbox } from '../src/index.ts'

const token = 'test-token-0123456789'
const audio = new Uint8Array([82, 73, 70, 70, 1, 2, 3, 4])
const capture: Capture = {
  id: '01JDQ8F3K2M4N6P8R0S2T4V6W8',
  schemaVersion: 1,
  deviceId: 'dev_b81f3fd76000',
  firmware: '0.1.0',
  capturedAt: '2026-11-27T14:05:12Z',
  timezone: 'America/New_York',
  durationMs: 4000,
  trigger: 'hold',
  audio: { format: 'wav', sampleRateHz: 16000, channels: 1, bytes: audio.length },
}

let server: Server
let base: string
let held: Vault
let heard: string
let transcriptions: number
/** Filing waits for this, so a test can look at the inbox mid-filing. */
let gate: Promise<void>
let inbox: Inbox
let client: InboxClient

async function start(vault: Vault) {
  const transcriber: Transcriber = {
    processor: 'fake:stt',
    version: '1',
    transcribe: async () => {
      await gate
      transcriptions++
      return { text: heard, language: 'en' }
    },
  }
  inbox = createInbox({ held: vault, token, brain: { transcriber, understander: new FakeUnderstander() } })
  server = createServer((req, res) => void inbox.handle(req, res))
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  client = new InboxClient(base, token)
}

beforeEach(async () => {
  heard = 'Remember to back up the board.'
  transcriptions = 0
  gate = Promise.resolve()
  held = (await Vault.open(new MemoryStorage())).vault
  await start(held)
})
afterEach(() => new Promise<void>((done) => server.close(() => done())))

const auth = { authorization: `Bearer ${token}` }
const post = (meta: unknown = capture, body: Uint8Array<ArrayBuffer> = audio, headers: Record<string, string> = auth) =>
  fetch(`${base}/v1/captures`, { method: 'POST', headers: { ...headers, 'trace-capture': encodeCaptureHeader(meta) }, body })

describe('inbox', () => {
  it('answers health without a token, nothing else', async () => {
    expect((await fetch(`${base}/v1/health`)).status).toBe(200)
    expect((await fetch(`${base}/v1/thoughts`)).status).toBe(401)
    expect((await post(capture, audio, { authorization: 'Bearer wrong' })).status).toBe(401)
  })

  it('says received at once, then files in the background', async () => {
    const res = await post()
    expect(res.status).toBe(202)
    expect(await res.json()).toEqual({ id: capture.id, schemaVersion: 1, status: 'received' })
    await inbox.idle()
    expect(await client.ack(capture.id)).toMatchObject({ status: 'ready', kind: 'todo' })
    expect(await held.get(capture.id)).toMatchObject({ status: 'ready', transcript: { text: heard } })
  })

  it('lets the client wait until the thought is filed', async () => {
    expect(await client.send(capture, audio)).toMatchObject({ status: 'received' })
    expect(await client.waitUntilFiled(capture.id, { everyMs: 5 })).toMatchObject({ status: 'ready' })
  })

  it('answers a resend from what it knows, without filing twice', async () => {
    await post()
    await inbox.idle()
    const resend = await post()
    expect(resend.status).toBe(200)
    expect(await resend.json()).toMatchObject({ status: 'ready' })
    expect(transcriptions).toBe(1)
  })

  it('rejects broken captures with a reason', async () => {
    const bad = await post({ ...capture, id: 'nope' })
    expect(bad.status).toBe(400)
    expect((await bad.json()).error).toMatch(/invalid capture/)
    expect((await post(capture, new Uint8Array([1]))).status).toBe(400)
    const noHeader = await fetch(`${base}/v1/captures`, { method: 'POST', headers: auth, body: audio })
    expect(noHeader.status).toBe(400)
    expect((await fetch(`${base}/v1/captures/01JDQ9A0B1C2D3E4F5G6H7J8K9`, { headers: auth })).status).toBe(404)
  })

  it('tells Rascal gently when nothing was said, and keeps nothing', async () => {
    heard = ''
    await post()
    await inbox.idle()
    expect(await client.ack(capture.id)).toEqual({ id: capture.id, schemaVersion: 1, status: 'failed', error: 'nothing heard' })
    expect(held.list()).toHaveLength(0)
  })

  it('files captures that arrived before a restart', async () => {
    await held.save(
      { id: capture.id, schemaVersion: 1, createdAt: capture.capturedAt, timezone: capture.timezone, status: 'captured', source: { kind: 'device', id: capture.deviceId }, audio: { path: `${capture.id}.wav`, durationMs: 4000, format: 'wav' }, timeOfDay: 'morning', visibility: 'private' },
      audio,
    )
    await new Promise<void>((done) => server.close(() => done()))
    await start(held)
    inbox.resume()
    await inbox.idle()
    expect(await held.get(capture.id)).toMatchObject({ status: 'ready' })
  })

  it('hands only filed thoughts to the app, then lets go of them', async () => {
    let open!: () => void
    gate = new Promise((done) => (open = done))
    await post()
    expect(await client.held()).toEqual([])
    expect((await fetch(`${base}/v1/thoughts/${capture.id}`, { method: 'DELETE', headers: auth })).status).toBe(409)
    open()
    await inbox.idle()
    expect((await client.held()).map((t) => t.id)).toEqual([capture.id])
    expect(await client.audio(capture.id)).toEqual(audio)
    await client.release(capture.id)
    expect(await client.held()).toEqual([])
  })
})
