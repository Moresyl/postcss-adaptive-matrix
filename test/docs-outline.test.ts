import { describe, expect, it, vi } from 'vitest'
import { currentHeading, revealHeading } from '../docs/.vitepress/theme/outline.js'

const heading = (id: string, top: number) => ({ id, getBoundingClientRect: () => ({ top }) })

describe('documentation outline', () => {
  it('tracks the same sticky bar offset as anchor navigation, allowing fractional pixels', () => {
    const headings = [heading('vite', -418), heading('nuxt', 81.53), heading('webpack', 290)]
    expect(currentHeading(headings, 81, false, '#nuxt')).toBe('nuxt')
    expect(currentHeading(headings, 73, false, '#nuxt')).toBe('vite')
    expect(currentHeading([], 81, false, '')).toBe('')
    expect(currentHeading([heading('start', 250)], 81, false, '')).toBe('start')
  })

  it('keeps the requested short section active at the bottom and ignores stale targets', () => {
    const headings = [heading('vite', -250), heading('集成', 122), heading('end', 300)]
    expect(currentHeading(headings, 81, true, '#' + encodeURIComponent('集成'))).toBe('集成')
    expect(currentHeading(headings, 81, true, '#vite')).toBe('end')
    expect(currentHeading(headings, 81, true, '#missing')).toBe('end')
    expect(currentHeading(headings, 81, true, '')).toBe('end')
  })

  it('avoids measuring every heading in a long reference on every scroll', () => {
    const measure = vi.fn((index: number) => ({ top: (index - 998) * 100 }))
    const headings = Array.from({ length: 1024 }, (_, index) => ({
      id: String(index),
      getBoundingClientRect: () => measure(index),
    }))
    expect(currentHeading(headings, 81, false, '')).toBe('998')
    expect(measure.mock.calls.length).toBeLessThanOrEqual(11)
  })

  it.each([
    [75, 107, 25],
    [100, 132, 50],
    [268, 300, 50],
    [284, 340, 90],
  ])('scrolls only the outline to reveal a link spanning %i–%i', (top, bottom, expected) => {
    const outline = {
      clientHeight: 200,
      scrollTop: 50,
      getBoundingClientRect: () => ({ top: 100, bottom: 300 }),
      querySelector: () => ({ getBoundingClientRect: () => ({ top, bottom }) }),
    }
    revealHeading(outline as unknown as HTMLElement)
    expect(outline.scrollTop).toBe(expected)
  })
})
