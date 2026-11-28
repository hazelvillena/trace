import { resolve } from 'node:path'

/** Everything the CLI reads from the environment (.env at the repo root), in one place. */
const root = resolve(import.meta.dirname, '../../..')

export type CliConfig = {
  inboxUrl: string
  token: string
  vaultDir: string
  deviceId: string
  timezone: string
  /** ffmpeg avfoundation input, ":0" is the default microphone. */
  mic: string
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): CliConfig {
  const token = env.TRACE_INBOX_TOKEN
  if (!token) throw new Error('Set TRACE_INBOX_TOKEN in .env (the same value the inbox uses)')
  return {
    inboxUrl: env.TRACE_INBOX_URL ?? 'http://127.0.0.1:8787',
    token,
    vaultDir: resolve(root, env.TRACE_VAULT_DIR ?? 'vault-data'),
    deviceId: env.TRACE_DEVICE_ID ?? 'dev_laptopmic',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    mic: env.TRACE_MIC ?? ':0',
  }
}
