import type { ClientModule } from 'claude-code'

// The line above the input box: a gray ⟳ (click to refresh), then the figures.
type Props = { five: string; week?: string; sep: string; orange: string; blue: string }

// "⟳" renders larger than "↻" in the app's font, closer to the digits' height.
const REFRESH = '⟳'

const Limits: ClientModule<Props, true> = (p, surface) => {
  if (surface.state === undefined) {
    surface.onPointer(e => {
      if (e.type === 'down' && e.button === 'left' && e.x <= 1) surface.post('refresh')
    })
    surface.setState(true)
  }
  const { Box, Text } = surface.elements

  return (
    <Box flexDirection="row">
      <Text dimColor>{REFRESH} </Text>
      <Text color={p.orange}>{p.five}</Text>
      {p.week === undefined ? null : <Text dimColor>{p.sep}</Text>}
      {p.week === undefined ? null : <Text color={p.blue}>{p.week}</Text>}
    </Box>
  )
}

export default Limits
