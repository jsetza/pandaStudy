import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5180, host: true, strictPort: true },
  build: {
    rollupOptions: {
      input: { main: 'index.html', app: 'app/index.html', notes: 'notes/index.html', ipad: 'notes/ipad.html', chrome: 'notes/chrome.html', chromedoc: 'notes/chrome-doc.html' },
    },
  },
})