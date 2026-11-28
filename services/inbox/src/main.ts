import { createServer } from 'node:http'
import { Vault } from '@trace/vault-core'
import { NodeStorage } from '@trace/vault-core/node'
import { createInbox } from './inbox.ts'
import { loadConfig } from './config.ts'

const config = loadConfig()
const { vault: held, report } = await Vault.open(new NodeStorage(config.dir))
for (const problem of report.problems) console.warn(`skipped ${problem.path}: ${problem.errors.join('; ')}`)

const inbox = createInbox({ held, brain: config.brain, token: config.token, log: (line) => console.log(line) })
inbox.resume()
createServer((req, res) => void inbox.handle(req, res)).listen(config.port, config.host, () => {
  console.log(`Trace inbox on http://${config.host}:${config.port} (${report.indexed} waiting, brain: ${config.brain.understander.processor})`)
})
