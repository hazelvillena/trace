#!/usr/bin/env -S npx tsx
import { parseArgs } from 'node:util'
import { recordMic, toWav } from './audio.ts'
import { sendCapture } from './commands/capture.ts'
import { collect } from './commands/collect.ts'
import { list } from './commands/list.ts'
import { loadConfig } from './config.ts'

const HELP = `trace: voice to vault from the laptop, standing in for Rascal

  trace record            record the mic until Enter, send it to the inbox
  trace send <file>       send an audio file instead
  trace collect           move waiting thoughts from the inbox into the vault
  trace list [-n 20]      newest thoughts in the vault`

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { n: { type: 'string', short: 'n', default: '20' }, help: { type: 'boolean', short: 'h' } },
})
const [command, arg] = positionals

if (values.help || !command) {
  console.log(HELP)
} else {
  const config = loadConfig()
  switch (command) {
    case 'record':
      await sendCapture(config, await recordMic(config.mic), 'hold')
      break
    case 'send':
      if (!arg) throw new Error('trace send <file>')
      await sendCapture(config, await toWav(arg), 'hold')
      break
    case 'collect':
      await collect(config)
      break
    case 'list':
      await list(config, Number(values.n))
      break
    default:
      console.log(HELP)
      process.exitCode = 1
  }
}
