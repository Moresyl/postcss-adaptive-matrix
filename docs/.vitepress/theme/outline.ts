interface Heading {
  id: string
  getBoundingClientRect(): { top: number }
}

/** Headings in the article are ordered vertically. Read only the boxes needed
 * to find the current section, even on a long configuration reference. */
export function currentHeading(
  headings: readonly Heading[],
  offset: number,
  atBottom: boolean,
  hash: string,
): string {
  if (!headings.length) return ''
  if (atBottom) {
    // Multiple links near the end of a page can land at the same scroll position.
    const target = hash && headings.find((h) => '#' + encodeURIComponent(h.id) === hash)
    if (target && target.getBoundingClientRect().top >= offset - 1) return target.id
    return headings[headings.length - 1]!.id
  }
  let start = 0
  let end = headings.length
  while (start < end) {
    const index = (start + end) >>> 1
    // Scrolling rounds to device pixels, while the heading may sit on a fraction.
    if (headings[index]!.getBoundingClientRect().top <= offset + 1) start = index + 1
    else end = index
  }
  return headings[Math.max(0, start - 1)]!.id
}

/** Only scroll the outline. scrollIntoView can also move the article. */
export function revealHeading(outline: HTMLElement) {
  const current = outline.querySelector<HTMLElement>('[aria-current="location"]')
  if (!current || !outline.clientHeight) return
  const box = outline.getBoundingClientRect()
  const link = current.getBoundingClientRect()
  if (link.top < box.top) outline.scrollTop += link.top - box.top
  else if (link.bottom > box.bottom) outline.scrollTop += link.bottom - box.bottom
}
