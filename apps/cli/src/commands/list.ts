import { Vault } from '@trace/vault-core'
import { NodeStorage } from '@trace/vault-core/node'
import type { CliConfig } from '../config.ts'

export async function list(config: CliConfig, limit: number): Promise<void> {
  const { vault, report } = await Vault.open(new NodeStorage(config.vaultDir))
  for (const e of vault.list({ limit })) {
    console.log(`${e.createdAt}  ${(e.kind ?? '').padEnd(8)}  ${e.title ?? '(untitled)'}${e.topics.length ? `  #${e.topics.join(' #')}` : ''}`)
  }
  if (!report.indexed) console.log(`Vault is empty (${config.vaultDir})`)
  for (const p of report.problems) console.warn(`skipped ${p.path}: ${p.errors.join('; ')}`)
}
