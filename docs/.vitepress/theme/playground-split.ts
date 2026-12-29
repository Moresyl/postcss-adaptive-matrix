// Both panes must fit the editor toolbar, even at the ends of a drag.
// Keep the requested ratio separate so a temporary resize never overwrites it.
const minPanePx = 330

export function splitPosition(width: number, requested: number) {
  const min = width <= 2 * minPanePx ? 50 : Math.ceil((minPanePx * 100) / width)
  const max = 100 - min
  const value = Math.max(min, Math.min(max, Math.round(requested)))
  return { min, max, value }
}

export function splitKey(position: ReturnType<typeof splitPosition>, key: string, shift: boolean) {
  const step = shift ? 10 : 2
  switch (key) {
    case 'ArrowLeft':
      return Math.max(position.min, position.value - step)
    case 'ArrowRight':
      return Math.min(position.max, position.value + step)
    case 'Home':
      return position.min
    case 'End':
      return position.max
    case 'Enter':
      return 50
    default:
      return undefined
  }
}
