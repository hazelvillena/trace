import type { TimeOfDay } from '@trace/contracts'

/** The calendar date and hour where it happened, not in UTC. */
export function localParts(at: string, timezone: string): { year: string; month: string; day: string; hour: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(at))
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? ''
  return { year: get('year'), month: get('month'), day: get('day'), hour: Number(get('hour')) }
}

/** Morning 5–12, afternoon 12–17, evening 17–21, night 21–5, in local time. */
export function timeOfDay(at: string, timezone: string): TimeOfDay {
  const { hour } = localParts(at, timezone)
  if (hour >= 5 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 17) return 'afternoon'
  if (hour >= 17 && hour < 21) return 'evening'
  return 'night'
}
