import { expect, test } from 'claude-code/testing'

const CELL = {
  plugin: 'plan-limits',
  component: 'BesidePrompt',
  props: { maxColumns: 0, floatRows: 14, floatColumns: 120, isWorking: false, view: {} },
} as const

const LIMITS = { five: '11%', reset: '17:10', week: '14%' }

test('line above the box: ⟳ and "11% · 17:10 · 14%" with no label, even with no room beside it', async ($, on) => {
  on('state.get', (_, e) =>
    e.key === 'limits' ? { value: { value: LIMITS, version: 1 } } : { value: { value: false, version: 1 } },
  )
  const ui = await $.ui.mount({ ...CELL, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /⟳/, in: 'limits' }))?.text).toBe('⟳ ')
  expect((await ui.find({ type: 'Text', text: /11%/, in: 'limits' }))?.text).toBe('11% · 17:10')
  expect((await ui.find({ type: 'Text', text: /14%/, in: 'limits' }))?.text).toBe('14%')
  expect(await ui.find({ type: 'Text', text: /plan-limits/, in: 'limits' })).toBeUndefined()
  await ui.unmount()
})

test('the terminal shows the figures without ⟳', async ($, on) => {
  on('state.get', (_, e) =>
    e.key === 'limits' ? { value: { value: LIMITS, version: 1 } } : { value: { value: false, version: 1 } },
  )
  const ui = await $.ui.mount({ ...CELL, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /⟳/, in: 'limits' })).toBeUndefined()
  expect((await ui.find({ type: 'Text', text: /11%/, in: 'limits' }))?.text).toBe('11% · 17:10')
  expect((await ui.find({ type: 'Text', text: /14%/, in: 'limits' }))?.text).toBe('14%')
  await ui.unmount()
})

test('a click on ⟳ fetches fresh limits from the app, a click on the figures does not', async ($, on) => {
  let stored: unknown = LIMITS
  let calls = 0
  on('state.get', (_, e) => (e.key === 'limits' ? { value: { value: stored, version: 1 } } : { value: { value: false, version: 1 } }))
  on('state.set', (_, e) => {
    if (e.key === 'limits') stored = e.value
    return { value: { isSet: true, version: 2 } }
  })
  on('clock.now', () => ({ value: Date.parse('2026-12-21T08:00:00Z') }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: '+0300\n', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }))
  on('mcp.call', () => {
    calls += 1
    return {
      value: {
        isError: false,
        content: [{ type: 'text', text: JSON.stringify({ plan: { windows: [
          { label: '5-hour limit', percentUsed: 40, resetsAt: '2026-12-21T13:10:00.000Z' },
          { label: 'Weekly · all models', percentUsed: 20, resetsAt: '2026-12-25T08:00:00.000Z' },
        ] } }) }],
      },
    }
  })
  const ui = await $.ui.mount({ ...CELL, surface: 'desktop' })
  await ui.pointer({ type: 'down', x: 8, y: 0, button: 'left' })
  await ui.pointer({ type: 'up', x: 8, y: 0, button: 'left' })
  expect(calls).toBe(0)
  await ui.pointer({ type: 'down', x: 0, y: 0, button: 'left' })
  await ui.pointer({ type: 'up', x: 0, y: 0, button: 'left' })
  expect(calls).toBe(1)
  expect(stored).toEqual({ five: '40%', reset: '16:10', week: '20%' })
  await ui.unmount()
})
