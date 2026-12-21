import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'
import { formatLimits, parseOffset, SEP_WIDE, windowsFromAppUsage } from './format'

const ORANGE = '#E07A2E'
const BLUE = '#5AA3F0'
// Отступ от правого края поля ввода, в символах: по правому краю кнопки отправки.
const RIGHT_INSET = 2.5
// Подъём над полем ввода, в строках (0,25 строки — около 4 px).
const LIFT = 0.25

const limits = atom({ plugin: 'plan-limits', key: 'limits' } as const, null)
const isRefreshing = atom({ plugin: 'plan-limits', key: 'isRefreshing' } as const, false)

// Смещение пояса компьютера: модуль может работать в UTC, поэтому спрашиваем `date`.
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

// Свежие лимиты аккаунта — у приложения (те же, что в его карточке лимитов):
// учитывают траты в других сессиях и в claude.ai. Вне приложения — то, что есть в сессии.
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

  // Нажатие ⟳ в строке над полем ввода.
  on('ui.message', async ($, e, next) => {
    if (e.data === 'refresh' && !(await read($, isRefreshing))) await refresh($)
    return next(e)
  })

  // Строка над полем ввода, прижатая к его правому краю: без фона, высотой в строку.
  // Ячейка шириной 0 у правого края поля не занимает места; строка «плавает» над полем.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    const l = await read($, limits)
    if (l === null || (e.surface !== 'desktop' && e.surface !== 'terminal')) return next(e)
    const { Box, Client } = $.ui.resolve(e)
    const props = {
      five: l.reset === undefined ? l.five : `${l.five}${SEP_WIDE}${l.reset}`,
      sep: SEP_WIDE,
      orange: ORANGE,
      blue: BLUE,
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
