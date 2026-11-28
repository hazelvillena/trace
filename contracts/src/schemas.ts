/** Every schema in one registry. Add a record here and in RecordTypes (validate.ts) when you add a schema file. */
import common from '../schemas/common.schema.json' with { type: 'json' }
import capture from '../schemas/capture.schema.json' with { type: 'json' }
import captureAck from '../schemas/capture-ack.schema.json' with { type: 'json' }
import thought from '../schemas/thought.schema.json' with { type: 'json' }
import theme from '../schemas/theme.schema.json' with { type: 'json' }
import place from '../schemas/place.schema.json' with { type: 'json' }
import encounter from '../schemas/encounter.schema.json' with { type: 'json' }
import digest from '../schemas/digest.schema.json' with { type: 'json' }

export const COMMON_SCHEMA = common

/** Record name (also the schema file's stem) to schema. */
export const RECORD_SCHEMAS = {
  capture,
  'capture-ack': captureAck,
  thought,
  theme,
  place,
  encounter,
  digest,
} as const

export type RecordName = keyof typeof RECORD_SCHEMAS
export const RECORD_NAMES = Object.keys(RECORD_SCHEMAS) as RecordName[]
