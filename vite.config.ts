import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5180, host: true, strictPort: true },
  build: {
    rollupOptions: {
      input: { main: 'index.html', app: 'app/index.html' },
    },
  },
})