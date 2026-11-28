/**
 * Where vault files live. The vault only talks to this interface, so the same code runs on
 * Node (desktop, MCP, tests), and later on the phone or in the browser with another backend.
 * Paths are relative to the vault root and always use '/'.
 */
export interface Storage {
  read(path: string): Promise<Uint8Array | undefined>
  write(path: string, data: Uint8Array): Promise<void>
  exists(path: string): Promise<boolean>
  remove(path: string): Promise<void>
  /** Every file path in the vault, in no particular order. */
  list(): Promise<string[]>
}
