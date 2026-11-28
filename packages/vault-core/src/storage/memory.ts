import type { Storage } from './storage.ts'

/** Keeps the vault in memory. For tests and previews. */
export class MemoryStorage implements Storage {
  readonly files = new Map<string, Uint8Array>()

  async read(path: string) {
    return this.files.get(path)
  }
  async write(path: string, data: Uint8Array) {
    this.files.set(path, data.slice())
  }
  async exists(path: string) {
    return this.files.has(path)
  }
  async remove(path: string) {
    this.files.delete(path)
  }
  async list() {
    return [...this.files.keys()]
  }
}
