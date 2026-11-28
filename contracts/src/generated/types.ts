/* Generated from contracts/schemas by `npm run generate`. Do not edit: change the schema, then regenerate. */

/**
 * Time-sortable id, can be made offline (also on the device).
 */
export type Ulid = string
/**
 * ISO 8601 in UTC.
 */
export type Timestamp = string
/**
 * IANA zone where it happened, e.g. America/New_York.
 */
export type Timezone = string
/**
 * Lowercase words joined by hyphens, e.g. charm-casing.
 */
export type Slug = string
/**
 * Fixed set. Adding a kind needs an ADR (0004).
 */
export type ThoughtKind = 'idea' | 'todo' | 'question' | 'feeling' | 'memory' | 'note'
export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night'
/**
 * What the motion sensor saw while capturing.
 */
export type Motion = 'still' | 'walking' | 'moving'
export type AudioFormat = 'opus' | 'wav'
/**
 * Each type has its own thread colour on the map.
 */
export type LinkType = 'topic' | 'time' | 'place' | 'encounter' | 'followup' | 'mention'
/**
 * A coarse grid cell. The cell system is chosen in Stage E (ADR 0007).
 */
export type PlaceId = string
/**
 * A Rascal's public id, resolved in the app (never the rotating Bluetooth id).
 */
export type RascalId = string
/**
 * Fits the pet's round screen.
 */
export type ShortTitle = string
export type CaptureTrigger = 'tap' | 'hold' | 'gesture'
export type CaptureStatus = 'received' | 'ready' | 'failed'
export type ThoughtStatus = 'captured' | 'processing' | 'ready' | 'failed'
export type SourceKind = 'device' | 'app' | 'agent' | 'import'
export type Visibility = 'private' | 'shareable'

/**
 * Drives colour on the map and the pet's behaviour.
 */
export interface Mood {
  valence: number
  energy: number
  label: Slug
}
/**
 * Who produced a derived value. processor is 'user' for manual edits, which reprocessing never overwrites.
 */
export interface Provenance {
  processor: string
  version: string
  at: Timestamp
}
export interface Link {
  to: Ulid
  type: LinkType
  weight: number
}
export interface Point {
  x: number
  y: number
}
/**
 * Pet to inbox. Only what the device knows: no location, no meaning. The audio bytes travel next to this record; audio describes them.
 */
export interface Capture {
  id: Ulid
  schemaVersion: 1
  deviceId: string
  firmware: string
  capturedAt: Timestamp
  timezone: Timezone
  durationMs: number
  trigger: CaptureTrigger
  motion?: Motion
  /**
   * Anonymous, rotating Bluetooth ids of Rascals seen while capturing.
   *
   * @maxItems 32
   */
  nearby?: string[]
  battery?: number
  audio: CaptureAudio
}
export interface CaptureAudio {
  format: AudioFormat
  sampleRateHz: 8000 | 16000 | 24000 | 48000
  channels: 1 | 2
  bytes: number
}
/**
 * Inbox to pet. Enough for the pet to react to what you said.
 */
export interface CaptureAck {
  id: Ulid
  schemaVersion: 1
  status: CaptureStatus
  kind?: ThoughtKind
  mood?: Mood
  title?: ShortTitle
  error?: string
}
/**
 * The unit in the vault. Raw fields are written once; fields listed in derived were produced by a processor and can be redone (ADR 0002).
 */
export interface Thought {
  id: Ulid
  schemaVersion: 1
  createdAt: Timestamp
  timezone: Timezone
  status: ThoughtStatus
  source: ThoughtSource
  audio?: ThoughtAudio
  transcript?: Transcript
  title?: string
  shortTitle?: ShortTitle
  summary?: string
  kind?: ThoughtKind
  /**
   * @maxItems 12
   */
  topics?: Slug[]
  /**
   * @maxItems 20
   */
  todos?: Todo[]
  mood?: Mood
  timeOfDay: TimeOfDay
  motion?: Motion
  placeId?: PlaceId
  encounterIds?: Ulid[]
  themeIds?: Ulid[]
  links?: Link[]
  derived?: ThoughtDerived
  visibility: Visibility
}
export interface ThoughtSource {
  kind: SourceKind
  /**
   * Device id, app install, agent name or importer.
   */
  id: string
}
/**
 * Raw. Absent for typed or agent thoughts.
 */
export interface ThoughtAudio {
  /**
   * File name next to the thought's Markdown file.
   */
  path: string
  durationMs: number
  format: AudioFormat
}
/**
 * Speech to text when there is audio (derived, redoable); the raw text itself for typed or agent thoughts.
 */
export interface Transcript {
  text: string
  /**
   * BCP 47, e.g. en or en-US.
   */
  language: string
}
export interface Todo {
  text: string
  done: boolean
}
/**
 * Provenance for every field a processor produced.
 */
export interface ThoughtDerived {
  transcript?: Provenance
  title?: Provenance
  shortTitle?: Provenance
  summary?: Provenance
  kind?: Provenance
  topics?: Provenance
  todos?: Provenance
  mood?: Provenance
  placeId?: Provenance
  themeIds?: Provenance
  links?: Provenance
}
/**
 * A cluster of thoughts: a big node and colony on the map. Emerges from clustering, never assigned by hand.
 */
export interface Theme {
  id: Ulid
  schemaVersion: 1
  label: string
  count: number
  firstSeen: Timestamp
  lastSeen: Timestamp
  position: Point
  derived: Provenance
}
/**
 * A coarse cell you have been to. Raw coordinates never leave the phone (ADR 0007).
 */
export interface Place {
  id: PlaceId
  schemaVersion: 1
  firstVisit: Timestamp
  visits: number
  /**
   * Given by you.
   */
  name?: string
}
/**
 * Meeting a friend's Rascal in person. Games, if any, build on this later.
 */
export interface Encounter {
  id: Ulid
  schemaVersion: 1
  at: Timestamp
  rascalId: RascalId
  placeId?: PlaceId
}
/**
 * App to pet. What the pet shows when you ask it to remember.
 */
export interface Digest {
  schemaVersion: 1
  at: Timestamp
  /**
   * @maxItems 5
   */
  recent: DigestItem[]
  mood?: Mood
}
export interface DigestItem {
  id: Ulid
  title: ShortTitle
  kind: ThoughtKind
}
