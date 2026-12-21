import type { ClientModule } from 'claude-code'

// Строка над полем ввода: серая ⟳ (нажатие — обновить), затем цифры.
type Props = { five: string; week?: string; sep: string; orange: string; blue: string }

// «⟳» в шрифте приложения крупнее «↻» и ближе к высоте цифр.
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
