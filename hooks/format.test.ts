import { expect, test } from 'claude-code/testing'
import { formatLimits, formatReset, limitsText, parseOffset, windowsFromAppUsage } from './format'

// Mon 2026-12-21 11:00 at UTC+3 = 08:00 UTC.
const NOW = Date.parse('2026-12-21T08:00:00Z')
const UTC3 = 180

test('reset today shows the time only, another day adds the weekday', async () => {
  expect(formatReset('2026-12-21T13:35:00Z', NOW, UTC3)).toBe('16:35')
  expect(formatReset('2026-12-25T09:00:00Z', NOW, UTC3)).toBe('Fri 12:00')
  // 22:30 UTC is already 01:30 the next day at UTC+3.
  expect(formatReset('2026-12-21T22:30:00Z', NOW, UTC3)).toBe('Tue 01:30')
})

test('line is "87% · 16:35 · 14%", without the weekly reset time', async () => {
  const l = formatLimits(
    [
      { kind: 'seven_day', percentUsed: 14, resetsAt: '2026-12-25T09:00:00Z' },
      { kind: 'five_hour', percentUsed: 87.4, resetsAt: '2026-12-21T13:35:00Z' },
      { kind: 'spend_limit', percentUsed: 50 },
    ],
    NOW,
    UTC3,
  )
  expect(l).toEqual({ five: '87%', reset: '16:35', week: '14%' })
  expect(limitsText(l!)).toBe('87% · 16:35 · 14%')
})

test('no 5-hour window means no line; no weekly window shows the 5-hour one only', async () => {
  expect(formatLimits([], NOW, UTC3)).toBeNull()
  expect(formatLimits([{ kind: 'seven_day', percentUsed: 14 }], NOW, UTC3)).toBeNull()
  expect(formatLimits([{ kind: 'five_hour', percentUsed: 9 }], NOW, UTC3)).toEqual({ five: '9%' })
})

test('time zone offset from date +%z', async () => {
  expect(parseOffset('+0300\n')).toBe(180)
  expect(parseOffset('-0530')).toBe(-330)
  expect(parseOffset('UTC')).toBeUndefined()
})

test("the app's get_usage result -> 5-hour and weekly windows", async () => {
  const text = JSON.stringify({
    plan: {
      status: 'ok',
      windows: [
        { label: '5-hour limit', percentUsed: 9, resetsAt: '2026-12-21T13:10:00.000Z' },
        { label: 'Weekly · all models', percentUsed: 14, resetsAt: '2026-12-25T08:00:00.000Z' },
        { label: 'Weekly · Fable', percentUsed: 0, resetsAt: '2026-12-25T08:00:00.000Z' },
      ],
    },
  })
  expect(windowsFromAppUsage(text)).toEqual([
    { kind: 'five_hour', percentUsed: 9, resetsAt: '2026-12-21T13:10:00.000Z' },
    { kind: 'seven_day', percentUsed: 14, resetsAt: '2026-12-25T08:00:00.000Z' },
  ])
  expect(limitsText(formatLimits(windowsFromAppUsage(text), NOW, UTC3)!)).toBe('9% · 16:10 · 14%')
  expect(windowsFromAppUsage('{"plan":{"status":"unavailable"}}')).toEqual([])
  expect(windowsFromAppUsage('not json')).toEqual([])
})
