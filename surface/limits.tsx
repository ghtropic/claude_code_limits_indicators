import type { ClientModule } from 'claude-code'

// The line above the input box: a gray ⟳ (click to refresh), then the figures.
// `refresh` is false where ⟳ cannot fetch fresh limits (the terminal): no ⟳ there.
type Props = { five: string; week?: string; sep: string; orange: string; blue: string; refresh: boolean }

// "⟳" renders larger than "↻" in the app's font, closer to the digits' height.
const REFRESH = '⟳'

const Limits: ClientModule<Props, true> = (p, surface) => {
  if (surface.state === undefined) {
    surface.onPointer(e => {
      if (e.type === 'down' && e.button === 'left' && e.x <= 1 && p.refresh) surface.post('refresh')
    })
    surface.setState(true)
  }
  const { Box, Text } = surface.elements

  return (
    <Box flexDirection="row">
      {p.refresh ? <Text dimColor>{REFRESH} </Text> : null}
      <Text color={p.orange}>{p.five}</Text>
      {p.week === undefined ? null : <Text dimColor>{p.sep}</Text>}
      {p.week === undefined ? null : <Text color={p.blue}>{p.week}</Text>}
    </Box>
  )
}

export default Limits
