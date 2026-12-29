import { SAMPLES } from './playground-samples'
import { fontSizes, validClass } from './preview'

export interface Draft {
  css: string
  options: string
  sample: string
  width: number
  previewClass?: string
  rootSize?: number
}

// Session memory only. Moving to a guide and back should retain a draft, but a
// reload must never execute a JavaScript expression restored from storage.
let lastDraft: Draft | undefined
export function remember(draft: Draft) {
  lastDraft = { ...draft }
}
export function initialDraft(): Draft {
  const sample = SAMPLES[0]!
  return lastDraft ?? { css: sample.css, options: sample.options, sample: sample.id, width: 375 }
}

export const sharedPrefix = '#matrix-'
const maxFragmentLength = 24000
const fallback = SAMPLES[0]!

// A link can only select a built-in preset. No URL or stored text is ever
// treated as an options expression, even if it looks like a JavaScript object.
export function shareDraft(draft: Draft) {
  const preset =
    SAMPLES.find((item) => item.id === draft.sample && item.options === draft.options) ??
    SAMPLES.find((item) => item.options === draft.options)
  if (draft.css.length > maxFragmentLength) return null
  const payload = JSON.stringify([
    1,
    (preset ?? fallback).id,
    draft.css,
    draft.width,
    validClass(draft.previewClass) ? draft.previewClass : null,
    draft.rootSize ?? 16,
  ])
  const bytes = new TextEncoder().encode(payload)
  if (bytes.length > maxFragmentLength) return null
  const encoded = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
  if (encoded.length > maxFragmentLength) return null
  return { hash: sharedPrefix + encoded, custom: !preset }
}

export function readDraft(hash: string): Draft | null {
  if (!hash.startsWith(sharedPrefix)) return null
  const data = hash.slice(sharedPrefix.length)
  if (data.length > maxFragmentLength || !/^[\w-]+$/.test(data)) return null
  try {
    const bytes = atob(data.replace(/-/g, '+').replace(/_/g, '/'))
    const json = new TextDecoder('utf-8', { fatal: true }).decode(
      Uint8Array.from(bytes, (character) => character.charCodeAt(0)),
    )
    const values: unknown = JSON.parse(json)
    if (!Array.isArray(values) || values.length !== 6 || values[0] !== 1) return null
    const [, id, css, width, previewClass, rootSize] = values as unknown[]
    const sample = SAMPLES.find((item) => item.id === id)
    if (
      !sample ||
      (previewClass !== null && !validClass(previewClass)) ||
      typeof rootSize !== 'number' ||
      !fontSizes.includes(rootSize) ||
      typeof css !== 'string' ||
      typeof width !== 'number' ||
      !Number.isInteger(width) ||
      width < 240 ||
      width > 1920
    )
      return null
    return {
      sample: sample.id,
      css,
      options: sample.options,
      width,
      ...(previewClass ? { previewClass } : {}),
      ...(rootSize === 16 ? {} : { rootSize }),
    }
  } catch {
    return null
  }
}

export function validFile(file: Pick<File, 'name' | 'size'>) {
  return /\.css$/i.test(file.name) && file.size <= 512 * 1024
}
