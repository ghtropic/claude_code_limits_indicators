import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'
import { formatLimits, parseOffset, SEP, windowsFromAppUsage } from './format'

const ORANGE = '#E07A2E'
const BLUE = '#5AA3F0'
// Inset from the input box's right edge, in character cells: lines up with the send button.
const RIGHT_INSET = 2.5
// Lift above the input box, in rows (0.25 of a row is about 4 px).
const LIFT = 0.25

const limits = atom({ plugin: 'plan-limits', key: 'limits' } as const, null)
const isRefreshing = atom({ plugin: 'plan-limits', key: 'isRefreshing' } as const, false)

// The computer's time zone offset: the module may run in UTC, so ask `date`.
let offsetMin: number | undefined

const localOffset = async ($: EngineInterface): Promise<number> => {
  if (offsetMin !== undefined) return offsetMin
  try {
    const r = await $.process.run(['date', '+%z'], { timeoutMs: 2000 })
    offsetMin = r.exitCode === 0 ? parseOffset(r.stdout) : undefined
  } catch {
    offsetMin = undefined
  }
  offsetMin ??= -new Date().getTimezoneOffset()
  return offsetMin
}

const remember = async ($: EngineInterface, windows: readonly SessionRateLimit[]) => {
  const next = formatLimits(windows, await $.clock.now(), await localOffset($))
  if (next !== null) await update($, limits, () => next)
}

// Fresh account limits come from the desktop app (the same as its usage card):
// they include usage in other sessions and on claude.ai. Outside the app, the session's own figures.
const refresh = async ($: EngineInterface) => {
  await update($, isRefreshing, () => true)
  try {
    const r = await $.mcp.call('ccd_session_mgmt', 'get_usage')
    const text = r.content.map(b => (b.type === 'text' ? b.text : '')).join('')
    const windows = r.isError ? [] : windowsFromAppUsage(text)
    await remember($, windows.length > 0 ? windows : (await $.session.usage()).rateLimits)
  } catch {
    await remember($, (await $.session.usage()).rateLimits)
  } finally {
    await update($, isRefreshing, () => false)
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    $.ui.status(undefined)
    await refresh($)
    return started
  })

  on('session.measure', async ($, e, next) => {
    await remember($, e.rateLimits)
    return next(e)
  })

  // A click on ⟳ in the line above the input box.
  on('ui.message', async ($, e, next) => {
    if (e.data === 'refresh' && !(await read($, isRefreshing))) await refresh($)
    return next(e)
  })

  // The line above the input box, at its right edge: no background, one row high.
  // A zero-width cell at the box's right edge takes no room; the line floats above the box.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    const l = await read($, limits)
    if (l === null || (e.surface !== 'desktop' && e.surface !== 'terminal')) return next(e)
    const { Box, Client } = $.ui.resolve(e)
    const props = {
      five: l.reset === undefined ? l.five : `${l.five}${SEP}${l.reset}`,
      sep: SEP,
      orange: ORANGE,
      blue: BLUE,
      // ⟳ fetches fresh limits from the desktop app only; the terminal has no such source.
      refresh: e.surface === 'desktop',
      ...(l.week === undefined ? {} : { week: l.week }),
    }

    return (
      <Box width={0}>
        <Box position="absolute" anchor="above" right={RIGHT_INSET} bottom={LIFT}>
          <Client key="limits" module="../surface/limits.tsx" props={props} />
        </Box>
      </Box>
    )
  })
}
