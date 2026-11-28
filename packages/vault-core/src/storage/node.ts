import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve, sep } from 'node:path'
import type { Storage } from './storage.ts'

/** A vault folder on disk. Writes are atomic: a temporary file, then a rename. */
export class NodeStorage implements Storage {
  readonly root: string

  constructor(root: string) {
    this.root = resolve(root)
  }

  private full(path: string): string {
    const full = resolve(this.root, path)
    if (full !== this.root && !full.startsWith(this.root + sep)) throw new Error(`Path leaves the vault: ${path}`)
    return full
  }

  async read(path: string) {
    try {
      return new Uint8Array(await readFile(this.full(path)))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
      throw error
    }
  }

  async write(path: string, data: Uint8Array) {
    const full = this.full(path)
    await mkdir(dirname(full), { recursive: true })
    const temp = `${full}.${process.pid}.${Date.now()}.tmp`
    await writeFile(temp, data)
    await rename(temp, full)
  }

  async exists(path: string) {
    try {
      return (await stat(this.full(path))).isFile()
    } catch {
      return false
    }
  }

  async remove(path: string) {
    await rm(this.full(path), { force: true })
  }

  async list() {
    const out: string[] = []
    const walk = async (dir: string): Promise<void> => {
      let entries
      try {
        entries = await readdir(dir, { withFileTypes: true })
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return
        throw error
      }
      for (const entry of entries) {
        const full = join(dir, entry.name)
        if (entry.isDirectory()) await walk(full)
        else if (entry.isFile()) out.push(relative(this.root, full).split(sep).join('/'))
      }
    }
    await walk(this.root)
    return out
  }
}
