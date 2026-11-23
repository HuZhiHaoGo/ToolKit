import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    plugins: [
      react(),
      {
        name: 'toolkit-dev-csp',
        apply: 'serve',
        transformIndexHtml: (html) => html.replace(
          "script-src 'self'; style-src 'self'",
          "script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self' ws:"
        )
      }
    ]
  }
})
