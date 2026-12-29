import DefaultTheme from 'vitepress/theme-without-fonts'
import type { Theme } from 'vitepress'
import { defineAsyncComponent } from 'vue'
import Layout from './Layout.vue'
import './custom.css'
import './desktop.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    // Editors and the PostCSS worker stay out of ordinary reading sessions.
    app.component(
      'Playground',
      defineAsyncComponent(() => import('./Playground.vue')),
    )
  },
} satisfies Theme
