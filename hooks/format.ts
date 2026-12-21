import type { SessionRateLimit } from 'claude-code'
import type { Limits } from '../types'

const DAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']

const pad = (n: number) => String(n).padStart(2, '0')

// Время сброса в местном поясе: сегодня — «16:35», в другой день — «пт 12:00».
// offsetMin — смещение пояса от UTC в минутах (Москва: 180).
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

// 5-часовой процент, время его сброса и недельный процент.
// null — 5-часового окна нет (не подписка или ответа модели ещё не было).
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

export const SEP_WIDE = ' · '
export const SEP_NARROW = '·'

const parts = (l: Limits) => [l.five, l.reset, l.week].filter((p): p is string => p !== undefined)

// Вся строка как текст: «87% · 16:35 · 14%» (узкая — «87%·16:35·14%»).
export const limitsText = (l: Limits, sep: string = SEP_WIDE): string => parts(l).join(sep)

// Разделитель, с которым строка помещается в maxColumns; undefined — не помещается никак.
export const fitSep = (l: Limits, maxColumns: number): string | undefined =>
  [SEP_WIDE, SEP_NARROW].find(sep => limitsText(l, sep).length <= maxColumns)

// «+0300» → 180; непонятное — undefined.
export const parseOffset = (text: string): number | undefined => {
  const m = /^([+-])(\d{2})(\d{2})$/.exec(text.trim())
  if (m === null) return undefined
  const minutes = Number(m[2]) * 60 + Number(m[3])
  return m[1] === '-' ? -minutes : minutes
}

// Ответ инструмента приложения get_usage (карточка лимитов) → окна в форме сессии.
// Окна узнаются по подписи: «5-hour limit» и «Weekly · all models».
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
