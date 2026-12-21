import type { SessionRateLimit } from 'claude-code'
import type { Limits } from '../types'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const pad = (n: number) => String(n).padStart(2, '0')

// Reset time in the local time zone: "16:35" today, "Fri 12:00" on another day.
// offsetMin is the zone's offset from UTC in minutes (e.g. 180 for UTC+3).
export const formatReset = (iso: string, nowMs: number, offsetMin: number): string => {
  const shift = offsetMin * 60_000
  const at = new Date(Date.parse(iso) + shift)
  const now = new Date(nowMs + shift)
  const time = `${pad(at.getUTCHours())}:${pad(at.getUTCMinutes())}`
  const isToday =
    at.getUTCFullYear() === now.getUTCFullYear() &&
    at.getUTCMonth() === now.getUTCMonth() &&
    at.getUTCDate() === now.getUTCDate()

  return isToday ? time : `${DAYS[at.getUTCDay()]} ${time}`
}

const pct = (w: SessionRateLimit) => `${Math.round(w.percentUsed)}%`

// The 5-hour percentage, its reset time and the weekly percentage.
// null when there is no 5-hour window (not a subscription, or no model response yet).
export const formatLimits = (
  limits: readonly SessionRateLimit[],
  nowMs: number,
  offsetMin: number,
): Limits | null => {
  const five = limits.find(l => l.kind === 'five_hour')
  if (five === undefined) return null
  const week = limits.find(l => l.kind === 'seven_day')
  const l: Limits = { five: pct(five) }
  if (five.resetsAt !== undefined) l.reset = formatReset(five.resetsAt, nowMs, offsetMin)
  if (week !== undefined) l.week = pct(week)
  return l
}

export const SEP = ' · '

// The whole line as text: "87% · 16:35 · 14%".
export const limitsText = (l: Limits): string =>
  [l.five, l.reset, l.week].filter((p): p is string => p !== undefined).join(SEP)

// "+0300" -> 180; anything else -> undefined.
export const parseOffset = (text: string): number | undefined => {
  const m = /^([+-])(\d{2})(\d{2})$/.exec(text.trim())
  if (m === null) return undefined
  const minutes = Number(m[2]) * 60 + Number(m[3])
  return m[1] === '-' ? -minutes : minutes
}

// The desktop app's get_usage tool result (its usage card) -> windows in the session's shape.
// Windows are recognized by their labels: "5-hour limit" and "Weekly · all models".
export const windowsFromAppUsage = (text: string): SessionRateLimit[] => {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return []
  }
  const windows = (data as { plan?: { windows?: unknown } })?.plan?.windows
  if (!Array.isArray(windows)) return []
  const out: SessionRateLimit[] = []
  for (const w of windows as { label?: unknown; percentUsed?: unknown; resetsAt?: unknown }[]) {
    if (typeof w.label !== 'string' || typeof w.percentUsed !== 'number') continue
    const kind = /^5-hour/i.test(w.label) ? 'five_hour' : /^weekly\s*·\s*all models/i.test(w.label) ? 'seven_day' : undefined
    if (kind === undefined) continue
    out.push(typeof w.resetsAt === 'string' ? { kind, percentUsed: w.percentUsed, resetsAt: w.resetsAt } : { kind, percentUsed: w.percentUsed })
  }
  return out
}
