import { InboxClient } from '@trace/inbox'
import { Vault } from '@trace/vault-core'
import { NodeStorage } from '@trace/vault-core/node'
import type { CliConfig } from '../config.ts'

/** Moves every waiting thought from the inbox into the vault. The inbox lets go only after the vault has it. */
export async function collect(config: CliConfig): Promise<number> {
  const inbox = new InboxClient(config.inboxUrl, config.token)
  const { vault } = await Vault.open(new NodeStorage(config.vaultDir))
  let count = 0
  for (const thought of await inbox.held()) {
    const audio = thought.audio ? await inbox.audio(thought.id) : undefined
    await vault.save(thought, audio)
    await inbox.release(thought.id)
    console.log(`+ ${thought.title} (${thought.kind})`)
    count++
  }
  console.log(count ? `Collected ${count} into ${config.vaultDir}` : 'Nothing waiting')
  return count
}
