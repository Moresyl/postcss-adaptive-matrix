import { expect, it } from 'vitest'
import { splitKey, splitPosition } from '../docs/.vitepress/theme/playground-split'

it('keeps equal columns until the container can fit two complete toolbars', () => {
  for (const width of [0, 320, 659, 660]) {
    expect(splitPosition(width, 90)).toEqual({ min: 50, max: 50, value: 50 })
  }
})

it('clamps percentages inward so a fractional width cannot clip either pane', () => {
  for (const width of [661, 749.25, 999.75, 1000, 1217.5, 1800]) {
    for (const requested of [-10, 0, 23, 50, 78, 100, 126]) {
      const { min, max, value } = splitPosition(width, requested)
      expect(min + max).toBe(100)
      expect((width * value) / 100).toBeGreaterThanOrEqual(330)
      expect((width * (100 - value)) / 100).toBeGreaterThanOrEqual(330)
    }
  }
})

it('can restore the preferred ratio after temporary constraints', () => {
  const preferred = splitPosition(1320, 69.75).value
  expect(preferred).toBe(70)
  expect(splitPosition(800, preferred).value).toBe(58)
  expect(splitPosition(1320, preferred).value).toBe(70)
})

it('supports small and large keyboard steps, limits, reset and focus traversal', () => {
  const current = splitPosition(1000, 60)
  expect(splitKey(current, 'ArrowLeft', false)).toBe(58)
  expect(splitKey(current, 'ArrowLeft', true)).toBe(50)
  expect(splitKey(current, 'ArrowRight', false)).toBe(62)
  expect(splitKey(current, 'ArrowRight', true)).toBe(67)
  expect(splitKey(current, 'Home', false)).toBe(33)
  expect(splitKey(current, 'End', false)).toBe(67)
  expect(splitKey(current, 'Enter', false)).toBe(50)
  expect(splitKey(current, 'Tab', false)).toBeUndefined()
  expect(splitKey(splitPosition(1000, 33), 'ArrowLeft', true)).toBe(33)
})
