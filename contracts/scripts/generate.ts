import { writeFile } from 'node:fs/promises'
import { generateTypes } from './typegen.ts'

const target = new URL('../src/generated/types.ts', import.meta.url)
await writeFile(target, await generateTypes())
console.log('Wrote src/generated/types.ts')
