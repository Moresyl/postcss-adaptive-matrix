---
aside: false
outline: false
---

# Playground

**English** · [简体中文](./playground.zh-CN.md)

<ClientOnly>
  <Playground />
</ClientOnly>

<details class="workspace-guide vp-doc">
<summary>Compiled locally in your browser · How it works</summary>

## Using the playground

Choose a sample or edit **Input CSS**. Use **+** to import a CSS file up to 512 KB. Each edit starts a new compilation after a short pause. Press Ctrl + Enter (⌘ + Enter on Mac) to run immediately. Use Ctrl + Space for completions and Ctrl + F to search the focused editor. The sample name reflects both the CSS and the options. **Reset** restores the last example you chose.

**Options** accepts a JavaScript expression. Try `appPcPreset({ appDesignWidth: 375, pcDesignWidth: 1440 })`. Return an object or `undefined` synchronously. Regular expressions and callbacks inside the object work. Promises and configuration factories such as `() => appPcPreset()` do not.

**Only run JavaScript you trust.** The compiler runs in a fresh browser Worker using the package source. This page does not upload your work. JavaScript options can make their own network requests. A Worker keeps the interface responsive but does not sandbox your code.

Compilation stops after five seconds. **Compile again** retries a timed-out or failed run. During compilation or after an error, the last successful output appears dimmed and cannot be copied or downloaded with the toolbar. The timer covers options evaluation and compilation, excluding Worker startup and diagnostics.

## Reading the output

- **Compiled CSS** shows the actual stylesheet. A 24px gap on a 375px canvas scales to `6.4vw` before bounds. Two bounds produce `clamp()`, a single bound produces `min()` or `max()`. A 1px hairline stays sharp.
- **Preview** applies the output to one sample element. Choose a viewport width and enter a class name without a dot. Expand the preview and increase the root font from 16px to 32px to check how lines wrap. The isolated frame blocks scripts and external assets. Complex selectors and your application's DOM may need a separate test.
- **Diagnostics** lists changed declarations, warnings, size drops at breakpoints and browser feature requirements. Click a location to return to the source line. Text can mix rem and viewport units. Check resizing with the reader's real font settings as well.

## Sharing a result

**Share** puts the CSS, a built-in preset, viewport width, preview class and root font setting in the URL fragment. Anyone who receives the link can read the CSS. Custom JavaScript is omitted and replaced by default options. The page remembers edits during navigation within this tab. Reloading discards unsaved changes.

## Where to go next

- [Getting started](./getting-started.md)
- [Configuration reference](./configuration.md)
- [Architecture and formulas](./architecture.md)

</details>
