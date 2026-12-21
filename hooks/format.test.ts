import { expect, test } from 'claude-code/testing'
import { fitSep, formatLimits, formatReset, limitsText, parseOffset, windowsFromAppUsage } from './format'

// 21.12.2026 (пн) 11:00 по Москве = 08:00 UTC.
const NOW = Date.parse('2026-12-21T08:00:00Z')
const MSK = 180

test('сброс сегодня — только время, в другой день — день недели', async () => {
  expect(formatReset('2026-12-21T13:35:00Z', NOW, MSK)).toBe('16:35')
  expect(formatReset('2026-12-25T09:00:00Z', NOW, MSK)).toBe('пт 12:00')
  expect(formatReset('2026-12-21T22:30:00Z', NOW, MSK)).toBe('вт 01:30')
})

test('строка: «87% · 16:35 · 14%», без времени недельного сброса', async () => {
  const l = formatLimits(
    [
      { kind: 'seven_day', percentUsed: 14, resetsAt: '2026-12-25T09:00:00Z' },
      { kind: 'five_hour', percentUsed: 87.4, resetsAt: '2026-12-21T13:35:00Z' },
      { kind: 'spend_limit', percentUsed: 50 },
    ],
    NOW,
    MSK,
  )
  expect(l).toEqual({ five: '87%', reset: '16:35', week: '14%' })
  expect(limitsText(l!)).toBe('87% · 16:35 · 14%')
})

test('узкое место: строка без пробелов, а если не влезает и так — ничего', async () => {
  const l = { five: '11%', reset: '17:10', week: '14%' }
  expect(fitSep(l, 17)).toBe(' · ')
  expect(fitSep(l, 16)).toBe('·')
  expect(limitsText(l, '·')).toBe('11%·17:10·14%')
  expect(fitSep({ five: '87%', reset: 'вт 01:30', week: '14%' }, 16)).toBe('·')
  expect(fitSep(l, 5)).toBeUndefined()
})

test('нет 5-часового окна — строки нет; нет недельного — только 5-часовой', async () => {
  expect(formatLimits([], NOW, MSK)).toBeNull()
  expect(formatLimits([{ kind: 'seven_day', percentUsed: 14 }], NOW, MSK)).toBeNull()
  expect(formatLimits([{ kind: 'five_hour', percentUsed: 9 }], NOW, MSK)).toEqual({ five: '9%' })
})

test('смещение пояса из date +%z', async () => {
  expect(parseOffset('+0300\n')).toBe(180)
  expect(parseOffset('-0530')).toBe(-330)
  expect(parseOffset('UTC')).toBeUndefined()
})

test('ответ приложения get_usage → окна 5 часов и недели', async () => {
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
  expect(limitsText(formatLimits(windowsFromAppUsage(text), NOW, MSK)!)).toBe('9% · 16:10 · 14%')
  expect(windowsFromAppUsage('{"plan":{"status":"unavailable"}}')).toEqual([])
  expect(windowsFromAppUsage('не json')).toEqual([])
})
