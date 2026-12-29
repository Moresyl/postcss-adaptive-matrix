/**
 * Files the site serves that are not pages.
 *
 * Four kinds, all produced from the same sources the site is built from:
 *
 *  - `llms.txt` and `llms-full.txt`, the entry points a coding agent fetches;
 *  - the raw Markdown of every page, at the page's own URL plus `.md`, so that
 *    "copy this page for an LLM" is a fetch rather than a scrape of rendered
 *    HTML with a sidebar and a search box in it;
 *  - `schema/options.json`, the same options as data rather than as prose;
 *  - the favicon, which is small enough to be worth generating rather than
 *    committing a binary for.
 *
 * They are produced by one function and served two ways — by a dev middleware
 * while writing, and written into `outDir` at the end of a build. A file that
 * works in `vitepress dev` and 404s in production is exactly the failure this
 * shape rules out.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
// From `vitepress`, not from `vite`: VitePress bundles its own copy of Vite, so
// the two declarations of `Plugin` are structurally the same interface from
// different files and do not assign to one another.
import type { Plugin } from 'vitepress'
import { llmsFullTxt, llmsTxt } from './llms'
import { isPublished, rewrite, SRC_DIR } from './paths'
import { optionsSchema } from './schema'
import { siteUrl } from './site-url'

/** Where the site is deployed. Agents need an absolute URL; readers do not. */
export const SITE_URL = siteUrl(process.env.SITE_URL)

/** Directories with no publishable Markdown in them. */
const SKIP = new Set([
  'node_modules',
  'dist',
  'coverage',
  'bench',
  'test',
  'cases',
  '.git',
  '.firecrawl',
  '.libcheck',
  '.github',
])

function markdownFiles(directory = SRC_DIR): string[] {
  const found: string[] = []
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || SKIP.has(entry.name)) continue
    const full = path.join(directory, entry.name)
    if (entry.isDirectory()) found.push(...markdownFiles(full))
    else if (entry.name.endsWith('.md')) found.push(full)
  }
  return found
}

/** The same stacked canvases as the application sidebar. */
const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="8" fill="#171717"/>
  <g fill="none" stroke="white" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <path d="m16 5 11 6-11 6L5 11 16 5Z"/>
    <path d="m5 16 11 6 11-6M5 21l11 6 11-6"/>
  </g>
</svg>
`

/**
 * Every generated file, keyed by the path it is served at, without a leading
 * slash so it can be joined onto `outDir` as-is.
 */
export function generatedAssetMap(): Map<string, string> {
  const files = new Map<string, string>()
  files.set('favicon.svg', FAVICON)
  files.set('llms.txt', llmsTxt(SITE_URL, false))
  files.set('llms-full.txt', llmsFullTxt(SITE_URL, false))
  files.set('zh/llms.txt', llmsTxt(SITE_URL, true))
  files.set('zh/llms-full.txt', llmsFullTxt(SITE_URL, true))
  // One document, not one per language: a schema is a type, and the Chinese
  // half of every description travels inside it as `x-description-zh`.
  files.set('schema/options.json', optionsSchema(SITE_URL))

  for (const file of markdownFiles()) {
    const source = path.relative(SRC_DIR, file).split(path.sep).join('/')
    if (!isPublished(source)) continue
    files.set(rewrite(source), readFileSync(file, 'utf8').replace(/\r\n/g, '\n'))
  }
  return files
}

const MIME: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
}

/** Serves the generated files during `vitepress dev`. */
export function generatedAssets(): Plugin {
  return {
    name: 'adaptive-matrix:generated',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.method !== 'GET' && request.method !== 'HEAD') return next()
        // The dev router imports .md?import as a Vue module. Only a direct
        // request for the Markdown should bypass Vite's transformation.
        const query = new URLSearchParams(request.url?.split('?')[1])
        if (query.has('import') || query.has('vue')) return next()
        let url: string
        try {
          url = decodeURIComponent((request.url ?? '').split('?')[0] ?? '')
        } catch {
          // Malformed external URLs are not generated asset paths. Let the
          // host server apply its normal invalid-request handling.
          return next()
        }
        const base = server.config.base
        const wanted = url.startsWith(base) ? url.slice(base.length) : url.replace(/^\//, '')
        const contentType = MIME[path.extname(wanted)]
        // JS, CSS and Vite internals do not need a repository scan or schema
        // generation. Relevant requests still regenerate to avoid stale docs.
        if (!contentType) return next()
        const body = generatedAssetMap().get(wanted)
        if (body === undefined) return next()
        response.setHeader('Content-Type', contentType)
        if (request.method === 'HEAD') response.end()
        else response.end(body)
      })
    },
  }
}

/** Writes the generated files into a finished build. */
export async function writeGeneratedAssets(outDir: string): Promise<void> {
  for (const [name, body] of generatedAssetMap()) {
    const target = path.resolve(outDir, name)
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, body, 'utf8')
  }
}
